-- 0013: 承認のお知らせの言い方を変える（「ピン」だと何のことかわかりにくいため）
--   0012 の post_trade_notice のうち、承認のときの文だけを変えたもの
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
      v_body := '🤝 取引が始まりました。チャットで日時と場所を決めましょう。下の「📍 待ち合わせ場所を地図で送る」から、1階の地図で場所を送れます。';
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
