-- 0024：お知らせ一覧
-- ・取引やコメントで何かあったら、相手の「お知らせ」に1行ふえる（🔔 から見られる）
-- ・同じ取引のメッセージや、同じ本へのコメントは、読むまで1行にまとめる（件数だけふえる）
-- ・その取引や本のページを開いたら既読。お知らせ一覧を開いたら、全部既読
-- ・メールは今までどおり notification_queue が担当（中身は「お知らせがあります」とリンクだけ）

create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,   -- 受け取る人
  kind text not null check (kind in (
    'request', 'accepted', 'declined', 'message', 'handed', 'completed', 'cancelled', 'comment', 'reply'
  )),
  listing_id uuid not null references public.listings (id) on delete cascade,
  trade_id uuid references public.transactions (id) on delete cascade,        -- 取引のお知らせのときだけ
  actor_id uuid references public.profiles (id) on delete set null,          -- だれがしたか
  count integer not null default 1,                                          -- まとめた件数
  created_at timestamptz not null default now(),
  read_at timestamptz                                                        -- 読んだ時刻（まだなら空）
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
drop policy if exists "notifications: 本人だけ読める" on public.notifications;
create policy "notifications: 本人だけ読める" on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;

-- お知らせを1行足す（中で使うだけ。アプリからは呼べない）
create or replace function public.add_notification(
  p_user uuid, p_kind text, p_listing uuid, p_trade uuid, p_actor uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_user = p_actor then return; end if;
  -- メッセージ・コメントは、まだ読んでいない行があれば、そこにまとめる
  if p_kind in ('message', 'comment', 'reply') then
    update public.notifications
    set count = count + 1, created_at = now(), actor_id = p_actor
    where user_id = p_user and kind = p_kind and read_at is null
      and listing_id = p_listing and trade_id is not distinct from p_trade;
    if found then return; end if;
  end if;
  insert into public.notifications (user_id, kind, listing_id, trade_id, actor_id)
  values (p_user, p_kind, p_listing, p_trade, p_actor);
  -- 古い既読のお知らせは片づける（90日）
  delete from public.notifications
  where user_id = p_user and read_at is not null and read_at < now() - interval '90 days';
end;
$$;
revoke all on function public.add_notification(uuid, text, uuid, uuid, uuid) from public, anon, authenticated;

-- 取引：リクエスト・承認・お断り・受け渡し済み・完了・中止
create or replace function public.notify_list_on_trade()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_other uuid;
begin
  if tg_op = 'INSERT' then
    perform public.add_notification(new.seller_id, 'request', new.listing_id, new.id, new.buyer_id);
    return null;
  end if;
  -- 押した人の相手（押した人がわからないときは両方に）
  v_other := case when v_me = new.buyer_id then new.seller_id
                  when v_me = new.seller_id then new.buyer_id end;
  if new.status is distinct from old.status then
    if new.status = 'accepted' then
      perform public.add_notification(new.buyer_id, 'accepted', new.listing_id, new.id, new.seller_id);
    elsif new.status = 'declined' then
      perform public.add_notification(new.buyer_id, 'declined', new.listing_id, new.id, new.seller_id);
    elsif new.status in ('completed', 'cancelled') then
      if v_other is not null then
        perform public.add_notification(v_other, new.status, new.listing_id, new.id, v_me);
      else
        perform public.add_notification(new.buyer_id, new.status, new.listing_id, new.id, null);
        perform public.add_notification(new.seller_id, new.status, new.listing_id, new.id, null);
      end if;
    end if;
  elsif new.status = 'accepted' and new.buyer_done and not old.buyer_done then
    perform public.add_notification(new.seller_id, 'handed', new.listing_id, new.id, new.buyer_id);
  elsif new.status = 'accepted' and new.seller_done and not old.seller_done then
    perform public.add_notification(new.buyer_id, 'handed', new.listing_id, new.id, new.seller_id);
  end if;
  return null;
end;
$$;
revoke all on function public.notify_list_on_trade() from public, anon, authenticated;
drop trigger if exists transactions_notify_list on public.transactions;
create trigger transactions_notify_list
  after insert or update on public.transactions
  for each row execute function public.notify_list_on_trade();

-- チャット：人が送ったメッセージ・地図・写真（灰色の自動のお知らせはのぞく）
create or replace function public.notify_list_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
begin
  if new.kind = 'system' then return null; end if;
  select buyer_id, seller_id, listing_id into t from public.transactions where id = new.transaction_id;
  if t is null then return null; end if;
  perform public.add_notification(
    case when new.sender_id = t.buyer_id then t.seller_id else t.buyer_id end,
    'message', t.listing_id, new.transaction_id, new.sender_id
  );
  return null;
end;
$$;
revoke all on function public.notify_list_on_message() from public, anon, authenticated;
drop trigger if exists messages_notify_list on public.messages;
create trigger messages_notify_list
  after insert on public.messages
  for each row execute function public.notify_list_on_message();

-- コメント：ほかの人のコメント → 出品者へ。出品者のコメント → それまでにコメントした人へ
create or replace function public.notify_list_on_comment()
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
    perform public.add_notification(v_seller, 'comment', new.listing_id, null, new.author_id);
  else
    for v_who in
      select distinct author_id from public.listing_comments
      where listing_id = new.listing_id and author_id <> v_seller
    loop
      perform public.add_notification(v_who, 'reply', new.listing_id, null, v_seller);
    end loop;
  end if;
  return null;
end;
$$;
revoke all on function public.notify_list_on_comment() from public, anon, authenticated;
drop trigger if exists listing_comments_notify_list on public.listing_comments;
create trigger listing_comments_notify_list
  after insert on public.listing_comments
  for each row execute function public.notify_list_on_comment();

-- 取引や本のページを開いたとき：メールの予定を消して、その分のお知らせを既読にする
create or replace function public.mark_notifications_seen(p_kind text, p_ref uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.notification_queue
  where recipient_id = auth.uid() and kind = p_kind and ref_id = p_ref;
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null
    and ((p_kind = 'trade' and trade_id = p_ref)
      or (p_kind = 'comment' and listing_id = p_ref and kind in ('comment', 'reply')));
$$;
revoke all on function public.mark_notifications_seen(text, uuid) from public, anon;
grant execute on function public.mark_notifications_seen(text, uuid) to authenticated;

-- お知らせ一覧を開いたとき：全部既読にして、メールの予定も消す（もう見たので）
create or replace function public.mark_all_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null;
  delete from public.notification_queue
  where recipient_id = auth.uid() and sent_at is null;
$$;
revoke all on function public.mark_all_notifications_read() from public, anon;
grant execute on function public.mark_all_notifications_read() to authenticated;
