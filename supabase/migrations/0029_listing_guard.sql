-- =====================================================================
-- 0029：出品を、取引の途中で消したり書きかえたりできないようにする
--
-- 今まで：出品の「消す」「書きかえる」の決まりは「出品者本人か」しか見ていなかった。
--   - 取引中・取引済みの出品を消すと、相手の取引とチャットまで一緒に消えていた
--   - アプリの画面を通さずに直接書きかえると、承認のあとで値段を変えたり、
--     取引中の出品を「販売中」に戻して2人目に売ったりできた
-- これから：
--   1. リクエスト中・取引中・取引済みの出品は、消せない
--   2. 取引中（reserved）・取引済み（sold）の出品は、書きかえられない
--   3. 出品者が自分で変えられる状態は「販売中（open）」と「非公開（hidden）」だけ
--   4. リクエストが来ている間は、値段・支払いの方法・状態を変えられない
-- 取引の関数（承認・キャンセル・受け渡し）は security definer なので、関数の中からの変更は今までどおりできる。
-- =====================================================================

-- 1. 消す：リクエスト中・取引中・取引済みの取引がある出品は消せない
drop policy if exists "listings: 本人だけ削除できる" on public.listings;
create policy "listings: 本人だけ削除できる" on public.listings
  for delete to authenticated
  using (
    seller_id = auth.uid()
    and status in ('open', 'hidden')
    and not exists (
      select 1 from public.transactions t
      where t.listing_id = listings.id
        and t.status in ('requested', 'accepted', 'completed')
    )
  );

-- 2〜4. 書きかえ：アプリや API から（authenticated として）書きかえる時だけ確かめる
create or replace function public.guard_listing_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- 取引の関数（security definer）の中では current_user が関数の持ち主になるので、ここは通らない
  if current_user = 'authenticated' then
    if old.status in ('reserved', 'sold') then
      raise exception '取引中・取引済みの出品は変更できません';
    end if;
    if new.status is distinct from old.status and new.status not in ('open', 'hidden') then
      raise exception 'この状態には変更できません';
    end if;
    if exists (
      select 1 from public.transactions t
      where t.listing_id = old.id and t.status = 'requested'
    ) and (new.price, new.pay_method, new.status) is distinct from (old.price, old.pay_method, old.status) then
      raise exception 'リクエストが来ている間は、値段・支払い方法・公開の設定を変えられません';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_guard_update on public.listings;
create trigger listings_guard_update
  before update on public.listings
  for each row execute function public.guard_listing_update();
