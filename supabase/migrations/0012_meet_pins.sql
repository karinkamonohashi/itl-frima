-- 0012: 受け渡し場所は、出品のときではなく、取引のチャットで「ピン」を送って決める
--   ・listings.meet_place は使わなくなるので、空でも出品できるようにする（今のデータは残す）
--   ・チャットに kind = 'place'（地図のピン）を足す。pin_x / pin_y は1階マップ上の位置

alter table public.listings alter column meet_place drop not null;

alter table public.messages add column if not exists pin_x real;
alter table public.messages add column if not exists pin_y real;

-- 種類に 'place' を足す
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages
  add constraint messages_kind_check check (kind in ('user', 'system', 'place'));

-- ピンは「place のときだけ・マップの中」
alter table public.messages drop constraint if exists messages_pin_check;
alter table public.messages
  add constraint messages_pin_check check (
    case when kind = 'place'
      then coalesce(pin_x between 0 and 100 and pin_y between 0 and 170, false)
      else pin_x is null and pin_y is null
    end
  );

-- 人が送れるのは、ふつうのメッセージとピン（お知らせは送れない）
drop policy if exists "messages: 当事者だけ送れる" on public.messages;
create policy "messages: 当事者だけ送れる" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and kind in ('user', 'place')
    and exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and auth.uid() in (t.buyer_id, t.seller_id)
        and t.status in ('accepted', 'completed')
    )
  );

-- 承認のお知らせから、出品のときの場所をはずす
create or replace function public.post_trade_notice()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_body text;
begin
  if tg_op = 'INSERT' then
    v_body := '📩 リクエストが送られました。ゆずる人が承認すると、取引が始まります。';
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      v_body := '🤝 取引が始まりました。チャットで日時と場所を決めましょう。📍 で1階の地図にピンを置いて送れます。';
    elsif new.status = 'completed' then
      v_body := '✅ 受け渡しが終わりました。取引完了です！';
    elsif new.status = 'declined' then
      v_body := '今回は見送りになりました。';
    elsif new.status = 'cancelled' then
      v_body := 'この取引は中止されました。';
    end if;
  elsif new.status = 'accepted' and new.buyer_done and not old.buyer_done then
    v_body := '📦 受け取る人が「受け渡し完了」を押しました。';
  elsif new.status = 'accepted' and new.seller_done and not old.seller_done then
    v_body := '📦 ゆずる人が「受け渡し完了」を押しました。';
  end if;

  if v_body is not null then
    insert into public.messages (transaction_id, sender_id, body, kind)
    values (new.id, coalesce(auth.uid(), new.buyer_id), v_body, 'system');
  end if;
  return null;
end;
$$;

revoke execute on function public.post_trade_notice() from public, anon, authenticated;
