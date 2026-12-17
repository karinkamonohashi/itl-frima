-- 見本（サンプル）の出品をすべて消す。説明文が【サンプル】で始まるものだけが消える。
-- サンプルへの「欲しい！」やいいねも一緒に消える（on delete cascade）
delete from public.listings where description like '【サンプル】%';
