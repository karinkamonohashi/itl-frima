-- 0008: 無料の本を受け取った人が「お礼」を送れるようにする（任意）
-- ・言い出すのは受け取る人だけ。出品者がお礼を求める仕組みはない
-- ・お金はアプリを通らない（PayPay で直接送る）。アプリは「お礼を送った」という記録と、
--   チャットへのひとことを残すだけ
-- ・1つの取引につき1回だけ。金額 0 は「ありがとうだけ伝える」
-- 何度実行しても同じ結果になるように書いてある。

alter table public.transactions
  add column if not exists thanks_amount integer
    constraint transactions_thanks_amount_check check (thanks_amount between 0 and 5000);
-- null = まだ何もしていない / 0 = ありがとうだけ / 1以上 = その金額を PayPay で送る

alter table public.transactions
  add column if not exists thanks_at timestamptz;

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
    raise exception 'お礼を送れるのは、受け取る人だけです';
  end if;
  if v_tx.status not in ('accepted', 'completed') then
    raise exception '承認された取引だけ、お礼を送れます';
  end if;
  if v_tx.thanks_amount is not null then
    raise exception 'お礼はもう送っています';
  end if;

  select price into v_price from public.listings where id = v_tx.listing_id;
  if v_price is distinct from 0 then
    raise exception 'お礼は無料の本のときだけ送れます';
  end if;

  if p_amount is null or p_amount < 0 or p_amount > 5000 then
    raise exception 'お礼の金額は 0〜5,000 円にしてください';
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
      when p_amount = 0 then '🙏 ゆずってくれて、ありがとうございました！とても助かります。'
      else '🎁 ゆずってくれてありがとうございます！' || v_label || '（¥' || to_char(p_amount, 'FM999,999')
           || '）を PayPay で送ります。'
    end
  );
end;
$$;

revoke all on function public.send_thanks(uuid, integer) from public, anon;
grant execute on function public.send_thanks(uuid, integer) to authenticated;
