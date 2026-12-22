-- 0024：取引チャットに自動で出る灰色のお知らせを短くする
-- ・取引画面から消した注意書き（連絡先の交換はしない）は、取引が始まったときのお知らせに入れる
-- ・ボタンの名前（渡しました／受け取りました）に言い方をそろえる
-- ・すでにチャットに出ているお知らせは変わらない（これから出るものだけ）
create or replace function public.post_trade_notice()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_body text;
begin
  if tg_op = 'INSERT' then
    v_body := '📩 リクエストが送信されました';
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      v_body := '🤝 取引が始まりました。日時と場所を決めましょう（LINE などの連絡先の交換はお控えください）';
    elsif new.status = 'completed' then
      v_body := '✅ 取引が完了しました';
    elsif new.status = 'declined' then
      v_body := 'リクエストは承認されませんでした';
    elsif new.status = 'cancelled' then
      v_body := '取引は中止されました';
    end if;
  elsif new.status = 'accepted' and new.buyer_done and not old.buyer_done then
    v_body := '📦 購入者が受け取り済みにしました';
  elsif new.status = 'accepted' and new.seller_done and not old.seller_done then
    v_body := '📦 出品者が渡し済みにしました';
  end if;
  if v_body is not null then
    insert into public.messages (transaction_id, sender_id, body, kind)
    values (new.id, coalesce(auth.uid(), new.buyer_id), v_body, 'system');
  end if;
  return null;
end;
$$;
revoke execute on function public.post_trade_notice() from public, anon, authenticated;
