-- 0030: 教科書ではない物も出品できるように、物の状態「使用感あり」「傷や汚れあり」を足す
-- （今までの「新品同様」「書き込み少し」「書き込み多め」は、そのまま使える。今あるデータは変わらない）
alter table public.listings drop constraint if exists listings_condition_check;
alter table public.listings
  add constraint listings_condition_check
  check (condition in ('新品同様', '書き込み少し', '書き込み多め', '使用感あり', '傷や汚れあり'));
