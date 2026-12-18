-- 0018: 分野に「その他」を足す（どの分野にも当てはまらない教科書用）
alter table public.listings drop constraint if exists listings_category_check;
alter table public.listings
  add constraint listings_category_check
  check (category in ('情報技術', '法・政策', '国際・社会', '英語・語学', '数理・教養', 'その他'));
