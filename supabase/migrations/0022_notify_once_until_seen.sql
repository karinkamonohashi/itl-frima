-- =====================================================================
-- 0022: 同じ取引（同じ本のコメント）のお知らせメールは、アプリで開くまで1通だけにする
--
-- ・1通送ったら、その人がアプリで開くまでは、同じ取引のメールは送らない
-- ・ただし、送ってから1日たっても開いていなくて、また新しいメッセージが来たら、もう1通送る
-- ・アプリで開いたら、記録を消してリセットする（次に来たら、また1通送る）
-- 何度実行しても壊れないように書いてある。
-- =====================================================================

create or replace function public.enqueue_notification(p_recipient uuid, p_kind text, p_ref uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_recipient is null then return; end if;
  if not exists (select 1 from public.profiles where id = p_recipient and email_notify) then return; end if;
  -- まだ送っていないお知らせがある（まとめて1通になる）か、
  -- 1日以内に送ったのに、まだ開いていない → 新しく入れない
  if exists (
    select 1 from public.notification_queue
    where recipient_id = p_recipient and kind = p_kind and ref_id = p_ref
      and (sent_at is null or sent_at > now() - interval '1 day')
  ) then return; end if;
  insert into public.notification_queue (recipient_id, kind, ref_id) values (p_recipient, p_kind, p_ref);
end;
$$;

revoke all on function public.enqueue_notification(uuid, text, uuid) from public, anon, authenticated;

-- アプリで開いたら、その取引の自分あての記録を全部消す（まだ送っていない分も、送った分も）
create or replace function public.mark_notifications_seen(p_kind text, p_ref uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.notification_queue
  where recipient_id = auth.uid() and kind = p_kind and ref_id = p_ref;
$$;

revoke all on function public.mark_notifications_seen(text, uuid) from public, anon;
grant execute on function public.mark_notifications_seen(text, uuid) to authenticated;
