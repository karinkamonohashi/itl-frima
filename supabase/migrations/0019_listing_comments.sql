-- =====================================================================
-- 0019: 出品へのコメント（質問）
-- 商品ページの下に、ログインしている人みんなが読めるコメント欄をつくる。
-- ・書けるのは学内アカウント（とテスト用の名簿）の人だけ
-- ・書けるのは「出品中」「取引中」の本だけ（取引が終わった本は読むだけ）
-- ・消せるのは書いた本人と、その本の出品者だけ
-- 何度実行しても壊れないように書いてある。
-- =====================================================================

create table if not exists public.listing_comments (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists listing_comments_listing_idx on public.listing_comments (listing_id, created_at);
create index if not exists listing_comments_author_idx on public.listing_comments (author_id);

alter table public.listing_comments enable row level security;

-- 1つの本につけられるコメントの数（荒らし対策で上限を決めるため）。
-- コメントのルールの中でコメントの表を数えると「自分で自分を呼ぶ」ことになるので、関数に分けて数える
create or replace function public.listing_comment_count(p_listing_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.listing_comments where listing_id = p_listing_id;
$$;

revoke all on function public.listing_comment_count(uuid) from public, anon;
grant execute on function public.listing_comment_count(uuid) to authenticated;

-- 読む：その本が見られる人なら読める（非公開の本のコメントは出品者だけ）
drop policy if exists "listing_comments: 本が見られる人は読める" on public.listing_comments;
create policy "listing_comments: 本が見られる人は読める" on public.listing_comments
  for select to authenticated
  using (
    exists (select 1 from public.listings l where l.id = listing_id)
  );

-- 書く：本人として、出品中・取引中の本にだけ。1つの本につき 200 件まで
drop policy if exists "listing_comments: 本人として書ける" on public.listing_comments;
create policy "listing_comments: 本人として書ける" on public.listing_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.is_university_email(auth.jwt() ->> 'email')
    and exists (
      select 1 from public.listings l
      where l.id = listing_id and l.status in ('open', 'reserved')
    )
    and public.listing_comment_count(listing_id) < 200
  );

-- 消す：書いた本人か、その本の出品者
drop policy if exists "listing_comments: 本人か出品者が消せる" on public.listing_comments;
create policy "listing_comments: 本人か出品者が消せる" on public.listing_comments
  for delete to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.seller_id = auth.uid()
    )
  );

-- 書き換えはできない（あとから中身を変えられると、答えとずれるため。直したいときは消して書き直す）
grant select, insert, delete on public.listing_comments to authenticated;
