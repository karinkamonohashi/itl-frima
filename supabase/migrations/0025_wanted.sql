-- 0025：「探しています」リスト
-- ・欲しい教科書（授業名か教科書名）を書いておくと、ログインしている学生みんなに見える
-- ・持っている人は、そこから名前が入った状態で出品できる
-- ・60日たつと自動的に見えなくなる。見つかったら、書いた人が閉じる
-- ・1人が同時に出せるのは10件まで

create table if not exists public.wanted_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  course text check (char_length(btrim(course)) between 1 and 60),
  title text check (char_length(btrim(title)) between 1 and 100),
  note text check (char_length(note) <= 200),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '60 days',
  constraint wanted_posts_what check (course is not null or title is not null) -- どちらかは必ず書く
);
create index if not exists wanted_posts_open_idx on public.wanted_posts (created_at desc) where status = 'open';
create index if not exists wanted_posts_author_idx on public.wanted_posts (author_id);

alter table public.wanted_posts enable row level security;

-- 自分が出している（まだ見えている）件数
create or replace function public.my_open_wanted_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.wanted_posts
  where author_id = auth.uid() and status = 'open' and expires_at > now();
$$;
revoke all on function public.my_open_wanted_count() from public, anon;
grant execute on function public.my_open_wanted_count() to authenticated;

drop policy if exists "wanted_posts: 見えるものは読める" on public.wanted_posts;
create policy "wanted_posts: 見えるものは読める" on public.wanted_posts
  for select to authenticated
  using ((status = 'open' and expires_at > now()) or author_id = (select auth.uid()));

drop policy if exists "wanted_posts: 本人として書ける" on public.wanted_posts;
create policy "wanted_posts: 本人として書ける" on public.wanted_posts
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and status = 'open'
    and public.is_university_email(auth.jwt() ->> 'email')
    and public.my_open_wanted_count() < 10
  );

-- 閉じる（status を変える）のは本人だけ。中身の書きかえはできない
drop policy if exists "wanted_posts: 本人だけ閉じられる" on public.wanted_posts;
create policy "wanted_posts: 本人だけ閉じられる" on public.wanted_posts
  for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

drop policy if exists "wanted_posts: 本人だけ消せる" on public.wanted_posts;
create policy "wanted_posts: 本人だけ消せる" on public.wanted_posts
  for delete to authenticated
  using (author_id = (select auth.uid()));

revoke all on public.wanted_posts from anon, authenticated;
grant select, delete on public.wanted_posts to authenticated;
-- 書けるのは中身だけ（書いた人・期限・状態は自動で決まる）
grant insert (course, title, note) on public.wanted_posts to authenticated;
grant update (status) on public.wanted_posts to authenticated;
