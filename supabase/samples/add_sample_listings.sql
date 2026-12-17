-- 見本（サンプル）の出品を12冊入れる。アプリを人に見せるときの「にぎやかし」用。
-- ・出品者は「いちばん最初にログインした人」（＝たぶんあなた）になる
-- ・説明文の先頭に【サンプル】と付くので、本物と区別できる
-- ・消すときは remove_sample_listings.sql を実行する
-- ・書名・先生の名前はすべて架空です
-- 何度実行しても、サンプルが二重に増えないようにしてある（先に古いサンプルを消す）

delete from public.listings where description like '【サンプル】%';

with me as (
  select id from public.profiles order by created_at asc limit 1
)
insert into public.listings
  (seller_id, title, author, course, professor, category, condition, price, meet_place, description, status, created_at)
select me.id, v.title, v.author, v.course, v.professor, v.category, v.condition, v.price, v.meet_place,
       '【サンプル】これは見本の出品です。' || v.note, v.status, now() - v.ago
from me, (values
  ('はじめてのプログラミング（Python編）', '青木 一郎',   'プログラミング基礎',   '架空 太郎', '情報技術',   '書き込み少し', 800,  'C''s shop前',               '大事なところに線を引いています。', 'open',     interval '2 hours'),
  ('データサイエンス入門',                 '森 花子',     'データサイエンス概論', '見本 花子', '情報技術',   '新品同様',     1500, 'エントランスホール',        'ほぼ開いていません。',             'open',     interval '5 hours'),
  ('情報法のきほん',                       '川村 誠',     '情報法',               '仮名 次郎', '法・政策',   '書き込み多め', 0,    'コミュニケーションホール',  '書き込み多めなので無料で！',       'open',     interval '1 day'),
  ('憲法講義ノート',                       '山田 修',     '憲法',                 '架空 三郎', '法・政策',   '書き込み少し', 1200, 'エレベーター前',            '試験前に使いました。',             'reserved', interval '1 day 3 hours'),
  ('国際関係論のエッセンス',               '佐々木 美咲', '国際関係論',           '見本 四郎', '国際・社会', '新品同様',     1000, 'エントランスホール',        'カバー付きです。',                 'open',     interval '2 days'),
  ('グローバル社会とメディア',             '中島 涼',     'メディア論',           '仮名 五郎', '国際・社会', '書き込み少し', 600,  'C''s shop前',               '付箋が少し残っています。',         'open',     interval '3 days'),
  ('Academic English Reading',             'J. Smith',    '英語リーディング',     'Sample T.', '英語・語学', '新品同様',     900,  'コミュニケーションホール',  'CD付き（未開封）。',               'open',     interval '4 days'),
  ('TOEIC 単語 1200',                      '英語研究会',  '英語演習',             '架空 六子', '英語・語学', '書き込み多め', 0,    'エレベーター前',            'チェック入りです。',               'open',     interval '5 days'),
  ('線形代数 15 講',                       '小林 翔',     '線形代数',             '見本 七海', '数理・教養', '書き込み少し', 700,  'エントランスホール',        '演習の答えのメモあり。',           'sold',     interval '6 days'),
  ('統計学がわかる本',                     '高田 恵',     '統計学',               '仮名 八郎', '数理・教養', '新品同様',     1300, 'C''s shop前',               '一度だけ読みました。',             'open',     interval '8 days'),
  ('ネットワークのしくみ',                 '石井 健',     'コンピュータネットワーク', '架空 九平', '情報技術', '書き込み少し', 1000, 'コミュニケーションホール',  '図にマーカーあり。',               'open',     interval '10 days'),
  ('知的財産法入門',                       '松本 葵',     '知的財産法',           '見本 十和', '法・政策',   '新品同様',     1800, 'エレベーター前',            '新しい版です。',                   'open',     interval '12 days')
) as v(title, author, course, professor, category, condition, price, meet_place, note, status, ago);

-- 0006（お気持ち・支払い方法）を実行済みなら、見本の一部を「お気持ち」「PayPayのみ」「現金のみ」にする
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'listings' and column_name = 'price_type') then
    update public.listings set price_type = 'thanks', price = 300 where description like '【サンプル】%' and title = 'グローバル社会とメディア';
    update public.listings set price_type = 'thanks', price = 0   where description like '【サンプル】%' and title = 'TOEIC 単語 1200';
    update public.listings set pay_method = 'paypay' where description like '【サンプル】%' and title in ('データサイエンス入門', 'グローバル社会とメディア');
    update public.listings set pay_method = 'cash'   where description like '【サンプル】%' and title = '憲法講義ノート';
  end if;
end $$;

select count(*) as "入ったサンプルの数" from public.listings where description like '【サンプル】%';
