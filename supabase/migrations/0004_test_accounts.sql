-- 0004: テスト用アカウント（大学メール以外でも、名簿に入れたアドレスだけはログインできる）
-- 友達がいなくても、自分の普通の Gmail などで「2人目のユーザー」として動作確認するためのもの。
-- ・名簿（test_emails）は SQL Editor からしか読み書きできない（アプリからは見えない・変えられない）
-- ・テストが終わったら名簿から消せば、またすぐ大学メールだけに戻る
-- 何度実行しても同じ結果になるように書いてある。

create table if not exists public.test_emails (
  email      text primary key check (email = lower(email) and email like '%@%'),
  note       text,
  created_at timestamptz not null default now()
);

alter table public.test_emails enable row level security;
-- ポリシーを1つも作らない＝アプリ（anon / authenticated）からは一切読めない・書けない
revoke all on public.test_emails from anon, authenticated;

-- 「大学メールか？」の判定に「名簿に入っているか？」を足す。
-- この関数はログイン時の登録チェック・出品・「欲しい！」のすべてで使われているので、ここを変えるだけで全部に効く。
-- 名簿はアプリから読めないので、security definer（この関数の中だけ名簿を読める）にする。
create or replace function public.is_university_email(email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  -- $1 = 引数の email。中で email と書くと名簿の列の email と混ざるので、$1 と書く
  select coalesce(
    lower($1) like '%@g.chuo-u.ac.jp'
    or exists (select 1 from public.test_emails t where t.email = lower($1)),
    false
  );
$$;

-- ログインしていない人が「このアドレスは名簿にある？」と探れないようにする
revoke all on function public.is_university_email(text) from public, anon;
grant execute on function public.is_university_email(text) to authenticated;

-- ログイン直後にアプリが「今ログインした自分は入ってよい人か？」を聞くための関数。
-- 自分のことしか聞けない（他人のアドレスが名簿にあるかは調べられない）。
create or replace function public.am_i_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_university_email(auth.jwt() ->> 'email');
$$;

revoke all on function public.am_i_allowed() from public, anon;
grant execute on function public.am_i_allowed() to authenticated;

-- 名簿への入れ方（例）：
--   insert into public.test_emails (email, note) values ('example@gmail.com', '自分のテスト用');
-- 名簿からの消し方（例）：
--   delete from public.test_emails where email = 'example@gmail.com';
