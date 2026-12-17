-- 0015: 自動で入る文を、です・ます調の短い文にそろえる（メルカリのような丁寧な文体）
--   ・取引のお知らせ（post_trade_notice）：「ゆずる人／受け取る人」→「出品者／購入者」
--   ・お礼の文（send_thanks）：「ゆずってくれて」→「お譲りいただき」
--   どちらも 0008・0014 と同じ関数で、文だけを変えたもの

create or replace function public.send_thanks(p_tx_id uuid, p_amount integer)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_tx public.transactions;
  v_price integer;
  v_label text;
begin
  select * into v_tx from public.transactions where id = p_tx_id for update;
  if not found or auth.uid() is distinct from v_tx.buyer_id then
    raise exception 'お礼を送れるのは購入者だけです';
  end if;
  if v_tx.status not in ('accepted', 'completed') then
    raise exception 'お礼は、承認された取引でのみ送れます';
  end if;
  if v_tx.thanks_amount is not null then
    raise exception 'お礼はすでに送信済みです';
  end if;

  select price into v_price from public.listings where id = v_tx.listing_id;
  if v_price is distinct from 0 then
    raise exception 'お礼は、無料の教科書の取引でのみ送れます';
  end if;

  if p_amount is null or p_amount < 0 or p_amount > 5000 then
    raise exception 'お礼の金額は 0〜5,000 円で入力してください';
  end if;

  update public.transactions
  set thanks_amount = p_amount, thanks_at = now()
  where id = p_tx_id;

  -- チャットにひとことを入れる（話すのが苦手でもボタン1つで伝わるように）
  v_label := case p_amount when 150 then 'ジュース代' when 500 then 'お昼代' else 'お礼' end;
  insert into public.messages (transaction_id, sender_id, body)
  values (
    p_tx_id,
    v_tx.buyer_id,
    case
      when p_amount = 0 then '🙏 お譲りいただき、ありがとうございました。大切に使わせていただきます。'
      else '🎁 お譲りいただき、ありがとうございます。お礼に' || v_label || '（¥' || to_char(p_amount, 'FM999,999')
           || '）を PayPay でお送りします。'
    end
  );
end;
$$;

revoke all on function public.send_thanks(uuid, integer) from public, anon;
grant execute on function public.send_thanks(uuid, integer) to authenticated;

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
      v_body := '🤝 出品者がリクエストを承認しました。チャットで受け渡しの日時と場所を決めてください。「📍 1階の地図で待ち合わせ場所を送る」から、地図で場所を送れます。';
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
