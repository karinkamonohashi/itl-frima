-- 0005: いいねの「数」だけをみんなに見せる
-- likes テーブルは本人しか読めない（だれが押したかは秘密）のままにして、
-- 「この本は何人にいいねされたか」という数だけを返す関数を用意する。
-- 何度実行しても同じ結果になるように書いてある。

create or replace function public.like_counts(ids uuid[])
returns table (listing_id uuid, n integer)
language sql
stable
security definer -- この関数の中だけ、全員ぶんの likes を数えられる（中身は返さない）
set search_path = ''
as $$
  select l.listing_id, count(*)::integer
  from public.likes l
  join public.listings x on x.id = l.listing_id
  where auth.uid() is not null                                  -- ログインしている人だけ
    and l.listing_id = any (ids)
    and (x.status <> 'hidden' or x.seller_id = auth.uid())     -- 非公開の本は出品者本人にだけ
  group by l.listing_id;
$$;

revoke all on function public.like_counts(uuid[]) from public, anon;
grant execute on function public.like_counts(uuid[]) to authenticated;
