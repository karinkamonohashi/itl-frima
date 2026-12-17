-- 0006: 「お気持ち（お礼）」の値段と、支払い方法
-- ・price_type
--     fixed  … 値段を決めて売る（price が 0 なら「無料」）
--     thanks … お気持ち。買う人が払う金額を自由に決める。price は「目安」（0 なら目安なし）
-- ・pay_method … 受け渡しのときの払い方（any = どちらでもOK / paypay / cash）
--   お金はアプリを通らない。会ったその場で、現金か PayPay の「送る」で払う。
-- 何度実行しても同じ結果になるように書いてある。

alter table public.listings
  add column if not exists price_type text not null default 'fixed'
    constraint listings_price_type_check check (price_type in ('fixed', 'thanks'));

alter table public.listings
  add column if not exists pay_method text not null default 'any'
    constraint listings_pay_method_check check (pay_method in ('any', 'paypay', 'cash'));
