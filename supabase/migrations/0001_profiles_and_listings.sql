-- =====================================================================
-- 0001: プロフィールと出品のテーブル
-- Supabase の SQL Editor に全部貼って Run する。
-- 何度実行しても壊れないように書いてある（if not exists / or replace）。
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 大学アカウントかどうかを判定する関数
-- ---------------------------------------------------------------------
create or replace function public.is_university_email(email text)
returns boolean
language sql
immutable
as $$
  select coalesce(lower(email) like '%@g.chuo-u.ac.jp', false);
$$;

-- ---------------------------------------------------------------------
-- 2. プロフィール（ログインした人1人につき1行）
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text check (char_length(nickname) between 1 and 20),
  grade text check (grade in ('1年', '2年', '3年', '4年', 'その他')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ログインしている人は、全員のプロフィールを見られる（出品者名の表示用）
drop policy if exists "profiles: ログイン中なら読める" on public.profiles;
create policy "profiles: ログイン中なら読める" on public.profiles
  for select to authenticated
  using (true);

-- 自分のプロフィールだけ書き換えられる
drop policy if exists "profiles: 本人だけ更新できる" on public.profiles;
create policy "profiles: 本人だけ更新できる" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------
-- 3. 新しくユーザーが登録されたときの処理
--    ・登録の直前：大学アカウント以外なら、登録そのものを拒否する
--    ・登録の直後：プロフィールの行を自動で作る
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_university_email(new.email) then
    raise exception '大学アカウント（@g.chuo-u.ac.jp）以外は登録できません';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  before insert on auth.users
  for each row execute function public.handle_new_user();

-- 登録の直後にプロフィールを作る
-- （登録の直前の時点では、まだ auth.users に行がないので、プロフィールは作れない）
create or replace function public.ensure_profile()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.ensure_profile();

-- すでにログインしたことがある人の分のプロフィールも作っておく
insert into public.profiles (id)
select id from auth.users where public.is_university_email(email)
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 4. 出品
-- ---------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  author text check (char_length(author) <= 100),
  isbn text check (isbn ~ '^[0-9X-]{10,17}$'),
  course text check (char_length(course) <= 60),
  professor text check (char_length(professor) <= 40),
  category text check (category in ('情報技術', '法・政策', '国際・社会', '英語・語学', '数理・教養')),
  condition text not null check (condition in ('新品同様', '書き込み少し', '書き込み多め')),
  price integer not null check (price between 0 and 100000),
  meet_place text not null check (char_length(meet_place) <= 40),
  description text check (char_length(description) <= 1000),
  status text not null default 'open' check (status in ('open', 'reserved', 'sold', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_created_at_idx on public.listings (created_at desc);
create index if not exists listings_seller_idx on public.listings (seller_id);

alter table public.listings enable row level security;

-- 読む：ログイン中なら読める。ただし非公開(hidden)は本人だけ
drop policy if exists "listings: ログイン中なら読める" on public.listings;
create policy "listings: ログイン中なら読める" on public.listings
  for select to authenticated
  using (status <> 'hidden' or seller_id = auth.uid());

-- 出品する：大学アカウントの本人として出品できる
drop policy if exists "listings: 本人として出品できる" on public.listings;
create policy "listings: 本人として出品できる" on public.listings
  for insert to authenticated
  with check (
    seller_id = auth.uid()
    and public.is_university_email(auth.jwt() ->> 'email')
  );

-- 書き換える・消す：出品者本人だけ
drop policy if exists "listings: 本人だけ更新できる" on public.listings;
create policy "listings: 本人だけ更新できる" on public.listings
  for update to authenticated
  using (seller_id = auth.uid())
  with check (seller_id = auth.uid());

drop policy if exists "listings: 本人だけ削除できる" on public.listings;
create policy "listings: 本人だけ削除できる" on public.listings
  for delete to authenticated
  using (seller_id = auth.uid());

-- 更新日時を自動で入れる
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists listings_touch_updated_at on public.listings;
create trigger listings_touch_updated_at
  before update on public.listings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 5. Data API（窓口）からの利用を許可する
--    「新しいテーブルを自動で API に出す」をオフにしたので、ここで1つずつ許可する。
--    ログインしていない人（anon）には何も許可しない。
-- ---------------------------------------------------------------------
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
