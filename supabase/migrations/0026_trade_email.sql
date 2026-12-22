-- 0026：購入リクエストなど、取引の動きでもお知らせメールを送る
-- いままでメールが出るのは「メッセージ」と「コメント」だけで、
-- 購入リクエスト・承認・お断り・受け渡し・完了・中止ではメールが出なかった。
-- お知らせ一覧に入れるとき（add_notification）に、取引のものならメールの順番待ちにも入れる。
-- メールは今までどおり「その取引を開くまで1通だけ」（enqueue_notification が重ならないようにする）。
-- 何度実行しても壊れないように書いてある。

create or replace function public.add_notification(p_user uuid, p_kind text, p_listing uuid, p_trade uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_user = p_actor then return; end if;
  -- 取引の動き（メッセージ以外）はメールも。メッセージは前からある仕組み（messages_notify）で送る
  if p_trade is not null and p_kind <> 'message' then
    perform public.enqueue_notification(p_user, 'trade', p_trade);
  end if;
  if p_kind in ('message', 'comment', 'reply') then
    update public.notifications
    set count = count + 1, created_at = now(), actor_id = p_actor
    where user_id = p_user and kind = p_kind and read_at is null
      and listing_id = p_listing and trade_id is not distinct from p_trade;
    if found then return; end if;
  end if;
  insert into public.notifications (user_id, kind, listing_id, trade_id, actor_id)
  values (p_user, p_kind, p_listing, p_trade, p_actor);
  delete from public.notifications
  where user_id = p_user and read_at is not null and read_at < now() - interval '90 days';
end;
$$;

revoke all on function public.add_notification(uuid, text, uuid, uuid, uuid) from public, anon, authenticated;
