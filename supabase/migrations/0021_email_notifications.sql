-- =====================================================================
-- 0021: メールでのお知らせ（通知）
--
-- しくみ（郵便にたとえると）
--   1. 新しいチャット・コメントが来たら、「送るお知らせの箱」(notification_queue) に1枚入れる
--   2. 5分ごとに郵便屋さん（Edge Function: send-notifications）が箱を見に来て、
--      2分以上たったものを、人ごとに1通のメールにまとめて大学のメールに送る
--   3. そのあいだにアプリで読んだら、その人の分は箱から取り出す（読んだものはメールしない）
--
-- ・メールを受け取るかどうかは、プロフィールで本人が選べる（最初は「受け取る」）
-- ・箱の中身は、アプリからは誰も読めない（郵便屋さんだけが読む）
-- 何度実行しても壊れないように書いてある。
-- =====================================================================

-- 1) 受け取るかどうかの設定
alter table public.profiles
  add column if not exists email_notify boolean not null default true;

-- 2) 送るお知らせの箱
create table if not exists public.notification_queue (
  id bigint generated always as identity primary key,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('trade', 'comment')),
  ref_id uuid not null, -- trade なら取引の id、comment なら出品の id
  created_at timestamptz not null default now(),
  sent_at timestamptz,          -- メールにした時刻（まだなら空）
  attempts integer not null default 0 -- 送るのに失敗した回数（何度も失敗したらあきらめる）
);

create index if not exists notification_queue_pending_idx
  on public.notification_queue (created_at) where sent_at is null;
create index if not exists notification_queue_recipient_idx
  on public.notification_queue (recipient_id, kind, ref_id) where sent_at is null;

alter table public.notification_queue enable row level security;
-- ルールを1つも作らない＝アプリ（ログイン中の人）からは読めない・書けない

-- 箱に1枚入れる（同じ人・同じ取引の、まだ送っていないお知らせがあれば、まとめて1枚にする）
create or replace function public.enqueue_notification(p_recipient uuid, p_kind text, p_ref uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_recipient is null then return; end if;
  if not exists (select 1 from public.profiles where id = p_recipient and email_notify) then return; end if;
  if exists (
    select 1 from public.notification_queue
    where recipient_id = p_recipient and kind = p_kind and ref_id = p_ref and sent_at is null
  ) then return; end if;
  insert into public.notification_queue (recipient_id, kind, ref_id) values (p_recipient, p_kind, p_ref);
end;
$$;

revoke all on function public.enqueue_notification(uuid, text, uuid) from public, anon, authenticated;

-- 3) 取引のチャットにメッセージが入ったら、相手にお知らせ
--    （「承認しました」「受け渡し完了」などのアプリからのお知らせも、押した人ではない方に届く）
create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
begin
  select buyer_id, seller_id into t from public.transactions where id = new.transaction_id;
  if t is null then return null; end if;
  if new.sender_id = t.buyer_id then
    perform public.enqueue_notification(t.seller_id, 'trade', new.transaction_id);
  elsif new.sender_id = t.seller_id then
    perform public.enqueue_notification(t.buyer_id, 'trade', new.transaction_id);
  end if;
  return null;
end;
$$;

revoke all on function public.notify_on_message() from public, anon, authenticated;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_on_message();

-- 4) 出品にコメントが来たら
--    ・ほかの人が書いた → 出品者にお知らせ
--    ・出品者が書いた（答えた） → その本にコメントしたことがある人たちにお知らせ
create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seller uuid;
  v_who uuid;
begin
  select seller_id into v_seller from public.listings where id = new.listing_id;
  if v_seller is null then return null; end if;
  if new.author_id <> v_seller then
    perform public.enqueue_notification(v_seller, 'comment', new.listing_id);
  else
    for v_who in
      select distinct author_id from public.listing_comments
      where listing_id = new.listing_id and author_id <> v_seller
    loop
      perform public.enqueue_notification(v_who, 'comment', new.listing_id);
    end loop;
  end if;
  return null;
end;
$$;

revoke all on function public.notify_on_comment() from public, anon, authenticated;

drop trigger if exists listing_comments_notify on public.listing_comments;
create trigger listing_comments_notify
  after insert on public.listing_comments
  for each row execute function public.notify_on_comment();

-- 5) アプリで読んだら、自分あての「まだ送っていないお知らせ」を箱から取り出す（メールしない）
create or replace function public.mark_notifications_seen(p_kind text, p_ref uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.notification_queue
  where recipient_id = auth.uid() and kind = p_kind and ref_id = p_ref and sent_at is null;
$$;

revoke all on function public.mark_notifications_seen(text, uuid) from public, anon;
grant execute on function public.mark_notifications_seen(text, uuid) to authenticated;

-- 6) 郵便屋さん用：送るものを受け取る（合言葉が合わなければ何も渡さない）
--    2分以上たった、まだ送っていないお知らせを、人ごとにまとめて返し、「送った」印をつける
create or replace function public.claim_notifications(p_secret text)
returns table (
  ids bigint[],
  email text,
  items jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null or p_secret is distinct from (
    select decrypted_secret from vault.decrypted_secrets where name = 'notify_cron_secret'
  ) then
    return;
  end if;

  -- 古い記録のおそうじ（送ってから30日たったもの、5回失敗したもの、メールをオフにした人の分）
  delete from public.notification_queue q
  where (q.sent_at is not null and q.sent_at < now() - interval '30 days')
     or (q.sent_at is null and q.attempts >= 5)
     or (q.sent_at is null and not exists (
       select 1 from public.profiles p where p.id = q.recipient_id and p.email_notify
     ));

  return query
  with picked as (
    update public.notification_queue q
    set sent_at = now()
    where q.sent_at is null
      and q.created_at < now() - interval '2 minutes'
      and q.attempts < 5
    returning q.id, q.recipient_id, q.kind, q.ref_id
  ),
  described as (
    select
      pk.id,
      pk.recipient_id,
      jsonb_build_object(
        'kind', pk.kind,
        'ref', pk.ref_id,
        'title', coalesce(l.course, l.title, l2.course, l2.title, '')
      ) as item
    from picked pk
    left join public.transactions t on pk.kind = 'trade' and t.id = pk.ref_id
    left join public.listings l on l.id = t.listing_id
    left join public.listings l2 on pk.kind = 'comment' and l2.id = pk.ref_id
  )
  select array_agg(d.id), u.email::text, jsonb_agg(d.item)
  from described d
  join auth.users u on u.id = d.recipient_id
  group by u.email;
end;
$$;

revoke all on function public.claim_notifications(text) from public, anon, authenticated;
grant execute on function public.claim_notifications(text) to service_role;

-- 送るのに失敗したら、もう一度送れるように戻す（失敗した回数を1つ増やす）
create or replace function public.release_notifications(p_secret text, p_ids bigint[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null or p_secret is distinct from (
    select decrypted_secret from vault.decrypted_secrets where name = 'notify_cron_secret'
  ) then
    return;
  end if;
  update public.notification_queue
  set sent_at = null, attempts = attempts + 1
  where id = any (p_ids);
end;
$$;

revoke all on function public.release_notifications(text, bigint[]) from public, anon, authenticated;
grant execute on function public.release_notifications(text, bigint[]) to service_role;

-- 7) 郵便屋さんとの合言葉（ランダムな文字列を金庫 Vault にしまう。人が見ることはない）
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'notify_cron_secret') then
    perform vault.create_secret(gen_random_uuid()::text || gen_random_uuid()::text, 'notify_cron_secret');
  end if;
end $$;

-- 8) 5分ごとに郵便屋さんを呼ぶ
create extension if not exists pg_net;
create extension if not exists pg_cron;

select cron.unschedule('send-notifications')
where exists (select 1 from cron.job where jobname = 'send-notifications');

select cron.schedule(
  'send-notifications',
  '*/5 * * * *',
  $cron$
  select net.http_post(
    url := 'https://jfhrqwhnmrextgzmdaqq.supabase.co/functions/v1/send-notifications',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'secret', (select decrypted_secret from vault.decrypted_secrets where name = 'notify_cron_secret')
    ),
    timeout_milliseconds := 30000
  );
  $cron$
);
