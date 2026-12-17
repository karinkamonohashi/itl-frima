-- 0003: いいね（あとで見たい教科書を保存する）
-- 何度実行しても同じ結果になるように書いてある。

create table if not exists public.likes (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id) -- 同じ本に2回いいねはできない
);

create index if not exists likes_user_created_idx on public.likes (user_id, created_at desc);

alter table public.likes enable row level security;

-- だれが何にいいねしたかは本人にしか見えない（数も公開しない）
drop policy if exists "likes: 本人だけ読める" on public.likes;
create policy "likes: 本人だけ読める" on public.likes
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 自分としてだけいいねできる。見えている（非公開でない）出品にだけ
drop policy if exists "likes: 本人としていいねできる" on public.likes;
create policy "likes: 本人としていいねできる" on public.likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.listings l where l.id = listing_id and l.status <> 'hidden')
  );

drop policy if exists "likes: 本人だけ取り消せる" on public.likes;
create policy "likes: 本人だけ取り消せる" on public.likes
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.likes from anon;
grant select, insert, delete on public.likes to authenticated;
