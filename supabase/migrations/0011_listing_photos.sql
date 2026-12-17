-- 0011: 出品に写真（最大4枚）をつける
--   写真のファイルは Supabase Storage の listing-photos バケットに入れ、
--   listings.photos にはファイルの場所（パス）だけを順番に並べて保存する。
--   パスは「出品者のユーザーID/ランダムな名前.jpg」。他人のフォルダは使えない。

-- 1) 写真の場所のリストが正しいか調べる（最大4枚・全部自分のフォルダの中）
create or replace function public.listing_photos_ok(p_photos text[], p_owner uuid)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(cardinality(p_photos), 0) <= 4
    and not exists (
      select 1 from unnest(p_photos) as p
      where p !~ ('^' || p_owner::text || '/[0-9a-f-]{36}\.(jpg|webp)$')
    );
$$;

alter table public.listings
  add column if not exists photos text[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'listings_photos_check') then
    alter table public.listings
      add constraint listings_photos_check check (public.listing_photos_ok(photos, seller_id));
  end if;
end $$;

-- 2) 写真置き場（バケット）。見るのは URL を知っていれば誰でも（URL はランダムなので推測できない）
--    1枚 2MB まで・JPEG と WebP だけ（画面側で小さくしてから送る）
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 2097152, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3) 置けるのは、ログイン中の人が「自分のユーザーID」のフォルダにだけ。消せるのも自分のだけ
drop policy if exists "listing-photos: 自分のフォルダに置ける" on storage.objects;
create policy "listing-photos: 自分のフォルダに置ける" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "listing-photos: 自分のを消せる" on storage.objects;
create policy "listing-photos: 自分のを消せる" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 消すときに対象を探すため、自分のファイルだけ読める（公開 URL での表示にはこれは関係ない）
drop policy if exists "listing-photos: 自分のを読める" on storage.objects;
create policy "listing-photos: 自分のを読める" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
