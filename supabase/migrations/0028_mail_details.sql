-- 0028：お知らせメールに「だれが・何をしたか」を書けるようにする
-- リンクだけの短いメールは迷惑メールに入りやすいので、
-- メールの順番待ちから取り出すときに、いちばん新しいお知らせ（種類と相手のニックネーム）も一緒に渡す。
-- 渡すものの形（ids, email, items）は変えない。items の中に what（種類）と who（相手）が増えるだけ。
-- 本番だけにある関数（テスト用には、送る仕組みそのものがない）。何度実行しても壊れないように書いてある。

create or replace function public.claim_notifications(p_secret text)
returns table (ids bigint[], email text, items jsonb)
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
        'title', coalesce(l.course, l.title, l2.course, l2.title, ''),
        'what', last.kind,
        'who', last.nickname
      ) as item
    from picked pk
    left join public.transactions t on pk.kind = 'trade' and t.id = pk.ref_id
    left join public.listings l on l.id = t.listing_id
    left join public.listings l2 on pk.kind = 'comment' and l2.id = pk.ref_id
    -- その取引（または出品へのコメント）について、いちばん新しいお知らせ
    left join lateral (
      select n.kind, pr.nickname
      from public.notifications n
      left join public.profiles pr on pr.id = n.actor_id
      where n.user_id = pk.recipient_id
        and ((pk.kind = 'trade' and n.trade_id = pk.ref_id)
          or (pk.kind = 'comment' and n.listing_id = pk.ref_id and n.trade_id is null))
      order by n.created_at desc
      limit 1
    ) last on true
  )
  select array_agg(d.id), u.email::text, jsonb_agg(d.item)
  from described d
  join auth.users u on u.id = d.recipient_id
  group by u.email;
end;
$$;

revoke all on function public.claim_notifications(text) from public, anon, authenticated;
grant execute on function public.claim_notifications(text) to service_role;
