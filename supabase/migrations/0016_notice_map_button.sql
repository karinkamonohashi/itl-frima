-- 0016: チャットの地図ボタンを小さくし、名前を「📍 地図で場所を送る」にしたので、承認のお知らせの文も合わせる

create or replace function public.post_trade_notice()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_body text;
begin
  if tg_op = 'INSERT' then
    v_body := '📩 リクエストが送信されました。出品者が承認すると、取引が始まります。';
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      v_body := '🤝 出品者がリクエストを承認しました。チャットで受け渡しの日時と場所を決めてください。入力欄の上の「📍 地図で場所を送る」から、1階の地図で場所を送れます。';
    elsif new.status = 'completed' then
      v_body := '✅ 取引が完了しました。';
    elsif new.status = 'declined' then
      v_body := 'このリクエストは承認されませんでした。';
    elsif new.status = 'cancelled' then
      v_body := 'この取引は中止されました。';
    end if;
  elsif new.status = 'accepted' and new.buyer_done and not old.buyer_done then
    v_body := '📦 購入者が受け渡し済みにしました。';
  elsif new.status = 'accepted' and new.seller_done and not old.seller_done then
    v_body := '📦 出品者が受け渡し済みにしました。';
  end if;

  if v_body is not null then
    insert into public.messages (transaction_id, sender_id, body, kind)
    values (new.id, coalesce(auth.uid(), new.buyer_id), v_body, 'system');
  end if;
  return null;
end;
$$;

revoke execute on function public.post_trade_notice() from public, anon, authenticated;
