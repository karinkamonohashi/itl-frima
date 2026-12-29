-- =====================================================================
-- デモのデータだけを消す（テスト用の Supabase プロジェクトだけで使う）
--
-- 消えるもの（デモの人 = メールが「@demo.invalid」の人 につながるものだけ）
--   ・デモの人のアカウント・プロフィール・出品・探しています・いいね・コメント
--   ・デモの人との取引とそのチャット（友だちがデモの出品にリクエストした取引も含む）
--   ・デモの出品についたいいね・コメント・お知らせ
--   ・デモの人がしたことのお知らせ（友だちのお知らせ一覧からも消える）
--   ・テスト用の名簿（test_emails）に入れたデモのメール
--   ・デモのサイトに入ったゲスト全員と、そのデータ（guest.sql で作られたもの）
-- 消えないもの
--   ・友だち（本物のユーザー）のアカウント・自分の出品・自分どうしの取引
--   ・デモのしくみ（自動の返事・ゲスト）。外すときは bot.sql と guest.sql のいちばん下を見る
--
-- まっさらなデモに戻したいときは、このあと supabase/demo/seed.sql を実行する。
-- 何度実行しても壊れない。
-- =====================================================================

begin;

-- 0. 安全装置：本番にだけある関数（メールを送る仕組み）があったら止める
do $$
begin
  if exists (
    select 1 from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'claim_notifications'
  ) then
    raise exception '本番のデータベースのようです。ここでは実行しません';
  end if;
end $$;

-- 0-2. ゲストを全員消す（guest.sql を入れてあるときだけ）
do $$
begin
  if to_regclass('public.demo_guests') is not null then
    delete from auth.users where id in (select user_id from public.demo_guests);
  end if;
end $$;

-- 1. デモの人がしたことのお知らせ（友だちあて）を消す
--    （そのままだと、アカウントを消したときに「だれが」だけ空になって残ってしまうため）
delete from public.notifications
where actor_id in (select id from auth.users where email like '%@demo.invalid');

-- 2. デモの人との取引・デモの出品についての「メールの順番待ち」を消す（つながりの決まりがないので、自動では消えない）
delete from public.notification_queue q
where q.ref_id in (
        select t.id from public.transactions t
        where t.buyer_id in (select id from auth.users where email like '%@demo.invalid')
           or t.seller_id in (select id from auth.users where email like '%@demo.invalid')
      )
   or q.ref_id in (
        select l.id from public.listings l
        where l.seller_id in (select id from auth.users where email like '%@demo.invalid')
      );

-- 3. 友だちの出品で、デモの人と取引中・取引済みになっていたものは「出品中」に戻す
--    （取引が消えると、だれにも売っていないのに SOLD のまま残ってしまうため）
update public.listings l
set status = 'open'
where l.status in ('reserved', 'sold')
  and l.seller_id not in (select id from auth.users where email like '%@demo.invalid')
  and exists (
    select 1 from public.transactions t
    where t.listing_id = l.id
      and t.status in ('accepted', 'completed')
      and t.buyer_id in (select id from auth.users where email like '%@demo.invalid')
  );

-- 4. デモの人のアカウントを消す。つながっているもの（プロフィール・出品・取引・チャット・
--    いいね・コメント・探しています・お知らせ）は、決めてある「一緒に消す」ルールで消える
delete from auth.users where email like '%@demo.invalid';

-- 5. テスト用の名簿からデモのメールを消す
delete from public.test_emails where email like '%@demo.invalid';

commit;
