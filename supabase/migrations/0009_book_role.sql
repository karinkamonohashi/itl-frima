-- 0009: シラバスの「指定教科書」か「参考図書」かを出品につける（任意）
-- null = 選ばなかった。追加するだけなので、今ある出品はそのまま動く。
alter table public.listings
  add column if not exists book_role text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'listings_book_role_check'
  ) then
    alter table public.listings
      add constraint listings_book_role_check check (book_role in ('required', 'reference'));
  end if;
end $$;
