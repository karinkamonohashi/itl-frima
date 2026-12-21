-- =====================================================================
-- 0023: 初めての人向けの案内（はじめに）
-- ・案内を最後まで見た（またはスキップした）時刻を、プロフィールに記録する
-- ・お知らせメールは、案内の最後で「受け取る」を選んだ人にだけ送る
--   （案内をまだ見ていない人には、勝手にメールを送らない）
-- 何度実行しても壊れないように書いてある。
-- =====================================================================

alter table public.profiles
  add column if not exists onboarded_at timestamptz;

create or replace function public.enqueue_notification(p_recipient uuid, p_kind text, p_ref uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_recipient is null then return; end if;
  -- 案内でメールを受け取ると答えた人だけ
  if not exists (
    select 1 from public.profiles
    where id = p_recipient and email_notify and onboarded_at is not null
  ) then return; end if;
  if exists (
    select 1 from public.notification_queue
    where recipient_id = p_recipient and kind = p_kind and ref_id = p_ref
      and (sent_at is null or sent_at > now() - interval '1 day')
  ) then return; end if;
  insert into public.notification_queue (recipient_id, kind, ref_id) values (p_recipient, p_kind, p_ref);
end;
$$;

revoke all on function public.enqueue_notification(uuid, text, uuid) from public, anon, authenticated;
