-- 0031：プロフィールにアイコンの写真をつけられるようにする
-- ・profiles.avatar に、写真の場所（パス）だけを入れる。null なら、名前の1文字目の丸を出す
-- ・ファイルは、出品の写真と同じ置き場（listing-photos）の自分のフォルダに入れる。
--   置く・消すの決まり（自分のフォルダだけ）は 0011 のものがそのまま効く
-- ・場所が「自分のフォルダの、アプリが作った名前」かは、0011 の listing_photos_ok で確かめる
-- 今ある行は null のままで、何も変わらない。何度実行しても壊れないように書いてある。

alter table public.profiles add column if not exists avatar text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_avatar_check') then
    alter table public.profiles
      add constraint profiles_avatar_check check (avatar is null or public.listing_photos_ok(array[avatar], id));
  end if;
end $$;
