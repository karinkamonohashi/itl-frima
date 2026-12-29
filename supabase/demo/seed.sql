-- =====================================================================
-- デモの見本データ（テスト用の Supabase プロジェクトだけで使う）
--
-- ・「デモの出品者」5人と、その人たちの出品・探しています・いいね・コメントを入れる
-- ・これは「見本の元」。デモのサイトに入ったゲストには、1人ずつこれをコピーした物が見える（guest.sql）
--   だから、だれかが「欲しい！」を押しても、ほかの人の画面は変わらない
-- ・本番のデータベースでは絶対に実行しない（下の安全装置で止まる）
-- ・何度実行しても壊れない（同じ ID の行があれば、中身だけ最新にする。取引の状態は変えない）
-- ・全部消すときは supabase/demo/reset.sql。まっさらに戻したいときは reset.sql → seed.sql の順に実行する
--
-- デモの人の見分け方：メールアドレスが「@demo.invalid」で終わる人
--   .invalid は「絶対に存在しないドメイン」として決められている（RFC 2606）。
--   メールは届かないし、Google でログインすることもできない。
--   さらに banned_until を遠い未来にして、パスワードも空にしてあるので、ログインは絶対にできない。
--
-- 写真：サイトの public/demo/ に置いた画像を使う。DB には「demo/python.jpg」のように入れて、
--   画面では /demo/python.jpg を出す（lib/photos.ts。デモ版のサイトだけ）。
-- =====================================================================

begin;

-- 0. 安全装置：本番にだけある関数（メールを送る仕組み）があったら止める
do $$
begin
  if exists (
    select 1 from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'claim_notifications'
  ) then
    raise exception '本番のデータベースのようです。デモのデータは入れません';
  end if;
end $$;

-- 0-2. 写真の場所のルール（0011）に、見本の写真「demo/◯◯.jpg」だけを足す（このデータベースだけ）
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
        and p !~ '^demo/[a-z0-9-]{1,40}\.jpg$'
    );
$$;

-- 1. デモの人のメールを「テスト用の名簿」に入れる
--    登録の前のチェック（handle_new_user）は「大学のメールか、名簿にあるか」を見ているので、
--    決まりを弱めずに通すために、名簿に入れる（.invalid なのでログインには使えない）
insert into public.test_emails (email, note) values
  ('demo1@demo.invalid', 'デモの出品者（ログイン不可）'),
  ('demo2@demo.invalid', 'デモの出品者（ログイン不可）'),
  ('demo3@demo.invalid', 'デモの出品者（ログイン不可）'),
  ('demo4@demo.invalid', 'デモの出品者（ログイン不可）'),
  ('demo5@demo.invalid', 'デモの出品者（ログイン不可）')
on conflict (email) do nothing;

-- 2. デモの人のアカウント（ログインの記録）。プロフィールの行は、登録の直後に自動でできる
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, banned_until,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000'::uuid, d.id, 'authenticated', 'authenticated', d.email, '', now(),
  '{"provider":"email","providers":["email"],"demo":true}'::jsonb,
  jsonb_build_object('demo', true, 'name', d.nickname),
  now(), now(), '2999-12-31'::timestamptz,
  '', '', '', ''
from (values
  ('de000000-0000-4000-8000-000000000001'::uuid, 'demo1@demo.invalid', 'みかん'),
  ('de000000-0000-4000-8000-000000000002'::uuid, 'demo2@demo.invalid', 'しろくま'),
  ('de000000-0000-4000-8000-000000000003'::uuid, 'demo3@demo.invalid', 'そらまめ'),
  ('de000000-0000-4000-8000-000000000004'::uuid, 'demo4@demo.invalid', 'よもぎ餅'),
  ('de000000-0000-4000-8000-000000000005'::uuid, 'demo5@demo.invalid', 'ペンギン')
) as d (id, email, nickname)
on conflict (id) do nothing;

-- 3. プロフィール（ニックネームと学年）。お知らせメールは送らない（届かないアドレスなので）
insert into public.profiles (id, nickname, grade, email_notify) values
  ('de000000-0000-4000-8000-000000000001', 'みかん', '2年', false),
  ('de000000-0000-4000-8000-000000000002', 'しろくま', '3年', false),
  ('de000000-0000-4000-8000-000000000003', 'そらまめ', '1年', false),
  ('de000000-0000-4000-8000-000000000004', 'よもぎ餅', '4年', false),
  ('de000000-0000-4000-8000-000000000005', 'ペンギン', '2年', false)
on conflict (id) do update
  set nickname = excluded.nickname, grade = excluded.grade, email_notify = false;

-- 4. 出品（12件は出品中、1件は売り切れ）
--    もう一度実行したときは、文や値段だけ最新にする。状態（出品中・取引中・売り切れ）は変えない
insert into public.listings (
  id, seller_id, title, course, category, condition, price, pay_method, book_role, photos, description, status, created_at
)
select l.id, l.seller_id, l.title, l.course, l.category, l.condition, l.price, l.pay_method, l.book_role,
       l.photos, l.description, l.status, now() - l.ago
from (values
  ('de100000-0000-4000-8000-000000000001'::uuid, 'de000000-0000-4000-8000-000000000001'::uuid,
   'Pythonではじめるプログラミング入門', 'プログラミング基礎', '情報技術', '書き込み少し', 1200, 'paypay', 'required',
   array['demo/python.jpg','demo/python-2.jpg'],
   E'1年前期の授業で使用しました。\n5章に、線引きとペンのメモが少しあります（写真の2枚目です）。ほかのページはきれいです。\n目立った汚れや破れはありません。市ヶ谷田町キャンパスで手渡しできます。',
   'open', interval '3 hours'),
  ('de100000-0000-4000-8000-000000000002', 'de000000-0000-4000-8000-000000000002',
   '情報法概論', '情報法', '法・政策', '新品同様', 1800, 'any', 'required',
   array['demo/infolaw.jpg','demo/infolaw-2.jpg'],
   E'授業のために購入しましたが、ほとんど開かないまま終わってしまいました。\n書き込み・線引きはありません。カバーにも目立つ傷はなく、きれいな状態だと思います。',
   'open', interval '5 hours'),
  ('de100000-0000-4000-8000-000000000003', 'de000000-0000-4000-8000-000000000003',
   '統計学の基礎', '統計学', '数理・教養', '書き込み多め', 500, 'cash', 'reference',
   array['demo/statistics.jpg','demo/statistics-2.jpg'],
   E'蛍光ペンでの線引きと、余白への書き込みがかなりあります。そのぶんお安くしています。\nテスト前の復習には、かえって役立つかもしれません。気にならない方にお譲りしたいです。',
   'open', interval '1 day'),
  ('de100000-0000-4000-8000-000000000004', 'de000000-0000-4000-8000-000000000004',
   'Academic English', '英語（リーディング）', '英語・語学', '新品同様', 0, 'any', 'required',
   array['demo/english.jpg'],
   E'卒業するので、無料でお譲りします。書き込みはありません。\n付属の音声ダウンロードのコードは使用済みですので、ご了承ください。',
   'open', interval '30 hours'),
  ('de100000-0000-4000-8000-000000000005', 'de000000-0000-4000-8000-000000000005',
   '関数電卓（統計計算モード付き）', null, 'その他', '新品同様', 800, 'paypay', null,
   array['demo/calculator.jpg'],
   E'統計の授業用に買ったものです。動作確認済みで、電池もまだ十分残っています。\nケースもお付けします。',
   'open', interval '2 days'),
  ('de100000-0000-4000-8000-000000000006', 'de000000-0000-4000-8000-000000000001',
   'やさしい線形代数', '線形代数', '数理・教養', '書き込み少し', 900, 'any', 'required',
   array['demo/linear-algebra.jpg'],
   E'練習問題のページにだけ、シャーペンで計算の跡があります。解説のページはきれいです。',
   'open', interval '2 days 5 hours'),
  ('de100000-0000-4000-8000-000000000007', 'de000000-0000-4000-8000-000000000002',
   '国際関係論入門', '国際関係論', '国際・社会', '書き込み少し', 700, 'cash', 'reference',
   array['demo/international.jpg'],
   E'参考図書として購入しました。数ページに線を引いています。\nレポートを書くときにとても役立ちました。',
   'open', interval '3 days'),
  ('de100000-0000-4000-8000-000000000008', 'de000000-0000-4000-8000-000000000003',
   '著作権法ハンドブック', '知的財産法', '法・政策', '書き込み多め', 0, 'any', 'reference',
   array['demo/copyright.jpg'],
   E'少し古い版ですが、基本的な考え方を学ぶには十分だと思います。\n書き込みが多いので無料にしました。お気軽にどうぞ。',
   'open', interval '3 days 8 hours'),
  ('de100000-0000-4000-8000-000000000009', 'de000000-0000-4000-8000-000000000004',
   'データベース設計の教科書', 'データベース', '情報技術', '新品同様', 1500, 'paypay', 'required',
   array['demo/database.jpg'],
   E'2年後期の授業で使いました。書き込みはなく、きれいな状態です。\nSQLの練習問題が多く、課題にも役立ちました。',
   'open', interval '4 days'),
  ('de100000-0000-4000-8000-000000000010', 'de000000-0000-4000-8000-000000000005',
   '英単語1000', null, '英語・語学', '書き込み少し', 300, 'any', null,
   array['demo/vocab.jpg'],
   E'チェック欄に少し印をつけていますが、本文はきれいです。\n赤シートはなくしてしまいました。ご了承ください。',
   'open', interval '5 days'),
  ('de100000-0000-4000-8000-000000000011', 'de000000-0000-4000-8000-000000000001',
   'ネットワークとセキュリティの基礎', '情報ネットワーク', '情報技術', '書き込み少し', 1000, 'any', 'required',
   array['demo/network.jpg'],
   E'重要なところにだけ線を引いています。\n図が多くて分かりやすい本でした。',
   'open', interval '6 days'),
  ('de100000-0000-4000-8000-000000000012', 'de000000-0000-4000-8000-000000000002',
   'ノートパソコン用スタンド（折りたたみ式）', null, 'その他', '新品同様', 500, 'cash', null,
   array['demo/stand.jpg'],
   E'図書館やラウンジでの作業用に使っていました。軽くて持ち運びしやすいです。\n目立つ傷はありません。',
   'open', interval '7 days'),
  ('de100000-0000-4000-8000-000000000013', 'de000000-0000-4000-8000-000000000003',
   '経済学入門', '経済学', '国際・社会', '書き込み少し', 600, 'any', 'required',
   array['demo/economics.jpg'],
   E'1年次の必修で使いました。数ページに線引きがあります。',
   'sold', interval '8 days')
) as l (id, seller_id, title, course, category, condition, price, pay_method, book_role, photos, description, status, ago)
on conflict (id) do update
  set title = excluded.title, course = excluded.course, category = excluded.category,
      condition = excluded.condition, price = excluded.price, pay_method = excluded.pay_method,
      book_role = excluded.book_role, photos = excluded.photos, description = excluded.description;

-- 5. 売り切れの1件は、デモの人どうしで取引が終わったことにする（一覧に SOLD が出る）
insert into public.transactions (id, listing_id, buyer_id, seller_id, status, buyer_done, seller_done, created_at)
values (
  'de400000-0000-4000-8000-000000000001',
  'de100000-0000-4000-8000-000000000013',
  'de000000-0000-4000-8000-000000000005',
  'de000000-0000-4000-8000-000000000003',
  'completed', true, true, now() - interval '7 days'
)
on conflict (id) do nothing;

-- 6. いいね（デモの人どうし）。一覧のハートの数に出る
insert into public.likes (user_id, listing_id)
select u::uuid, l::uuid from (values
  ('de000000-0000-4000-8000-000000000003', 'de100000-0000-4000-8000-000000000001'),
  ('de000000-0000-4000-8000-000000000005', 'de100000-0000-4000-8000-000000000001'),
  ('de000000-0000-4000-8000-000000000002', 'de100000-0000-4000-8000-000000000001'),
  ('de000000-0000-4000-8000-000000000001', 'de100000-0000-4000-8000-000000000002'),
  ('de000000-0000-4000-8000-000000000004', 'de100000-0000-4000-8000-000000000003'),
  ('de000000-0000-4000-8000-000000000005', 'de100000-0000-4000-8000-000000000004'),
  ('de000000-0000-4000-8000-000000000001', 'de100000-0000-4000-8000-000000000004'),
  ('de000000-0000-4000-8000-000000000003', 'de100000-0000-4000-8000-000000000004'),
  ('de000000-0000-4000-8000-000000000002', 'de100000-0000-4000-8000-000000000009'),
  ('de000000-0000-4000-8000-000000000003', 'de100000-0000-4000-8000-000000000009'),
  ('de000000-0000-4000-8000-000000000001', 'de100000-0000-4000-8000-000000000012'),
  ('de000000-0000-4000-8000-000000000004', 'de100000-0000-4000-8000-000000000006')
) as x (u, l)
on conflict do nothing;

-- 7. 出品へのコメント（質問と、出品者の答え）
insert into public.listing_comments (id, listing_id, author_id, body, created_at)
select c.id::uuid, c.listing_id::uuid, c.author_id::uuid, c.body, now() - c.ago
from (values
  ('de300000-0000-4000-8000-000000000001', 'de100000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000003',
   'はじめまして。書き込みはどのくらいありますか？', interval '2 hours'),
  ('de300000-0000-4000-8000-000000000002', 'de100000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000001',
   'コメントありがとうございます！5章に線引きとメモが少しある程度です。写真の2枚目をご覧ください。', interval '1 hour'),
  ('de300000-0000-4000-8000-000000000003', 'de100000-0000-4000-8000-000000000009', 'de000000-0000-4000-8000-000000000005',
   '火曜日の昼休みに受け取ることはできますか？', interval '3 days'),
  ('de300000-0000-4000-8000-000000000004', 'de100000-0000-4000-8000-000000000009', 'de000000-0000-4000-8000-000000000004',
   'はい、大丈夫です！購入リクエストをお待ちしております。', interval '2 days 20 hours'),
  ('de300000-0000-4000-8000-000000000005', 'de100000-0000-4000-8000-000000000004', 'de000000-0000-4000-8000-000000000002',
   '無料でよろしいのですか…！とても助かります。', interval '1 day')
) as c (id, listing_id, author_id, body, ago)
on conflict (id) do update set body = excluded.body;

-- 8. 探しています（もう一度実行したら、60日の期限を延ばして、また見えるようにする）
insert into public.wanted_posts (id, author_id, course, title, note, status, created_at, expires_at)
select w.id::uuid, w.author_id::uuid, w.course, w.title, w.note, 'open', now() - w.ago, now() - w.ago + interval '60 days'
from (values
  ('de200000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000003',
   '情報法', null, 'できれば書き込みが少ないものを探しています。', interval '4 hours'),
  ('de200000-0000-4000-8000-000000000002', 'de000000-0000-4000-8000-000000000005',
   'プログラミング応用', 'Javaプログラミング入門', '後期の授業で使う予定です。版は問いません。', interval '2 days'),
  ('de200000-0000-4000-8000-000000000003', 'de000000-0000-4000-8000-000000000004',
   null, '英語プレゼンテーションの教科書', '1冊だけで大丈夫です。', interval '5 days')
) as w (id, author_id, course, title, note, ago)
on conflict (id) do update
  set course = excluded.course, title = excluded.title, note = excluded.note,
      status = 'open', created_at = excluded.created_at, expires_at = excluded.expires_at;

commit;
