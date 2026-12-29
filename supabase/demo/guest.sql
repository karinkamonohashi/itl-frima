-- =====================================================================
-- デモのゲスト（テスト用の Supabase プロジェクトだけで使う）
--
-- デモのサイト（NEXT_PUBLIC_DEMO=1）に、大学のアカウントなしで入れるようにする。
-- 入り口は Supabase の「匿名ログイン」。メールも名前も聞かない。
--
--   1. 入った人（ゲスト）ごとに、見本のデータ（seed.sql）をコピーして、さわれる状態を作る
--      ・自分の出品に、購入リクエストが1件届いている
--      ・別の無料の本の取引が進んでいて、チャットに会話がある
--      ・いいね3件、お知らせ4件
--   2. ゲストに見えるのは、自分のデータと、自分用にコピーした見本だけ（ほかのゲストの物は見えない）
--   3. ゲストは写真のファイルを置けない。ご意見も送れない。書ける数にも上限がある
--   4. 3日たったゲストは、データごと自動で消す
--   5.「最初からやり直す」：demo_restart()
--
-- ・本番のデータベースでは絶対に実行しない（下の安全装置で止まる）。migrations には入れない
-- ・大学のメールの決まりはそのまま。ふつうのメールでの登録は、今までどおり断る
-- ・ゲストではない人（大学アカウント・テスト用の名簿の人）の見え方は、今までどおり
--   （ゲストの物が見えないことだけが変わる）
--
-- 実行の順番：bot.sql → seed.sql → guest.sql（どれも何度実行しても壊れない）。
-- このあと、Supabase の画面で匿名ログインをオンにする（docs/SETUP_DEV.md）。
-- 外すときは、このファイルのいちばん下を見る。
-- =====================================================================

begin;

-- 0. 安全装置：本番にだけある関数（メールを送る仕組み）があったら止める
do $$
begin
  if exists (
    select 1 from pg_proc
    where pronamespace = 'public'::regnamespace and proname = 'claim_notifications'
  ) then
    raise exception '本番のデータベースのようです。デモのゲストは入れません';
  end if;
  if not exists (
    select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'demo_is_bot'
  ) then
    raise exception '先に supabase/demo/bot.sql を実行してください';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. ゲストの名簿と、「だれのための見本か」の印
-- ---------------------------------------------------------------------
create table if not exists public.demo_guests (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  started_at timestamptz not null default now(), -- 最後に「最初から」にした時刻
  restarts integer not null default 0
);
create index if not exists demo_guests_created_idx on public.demo_guests (created_at);
alter table public.demo_guests enable row level security;
-- ルールを1つも作らない＝アプリからは読めない・書けない
revoke all on public.demo_guests from anon, authenticated;

-- demo_for = その見本を見せる相手。空ならふつうの出品（または見本の元）。ゲストが消えたら一緒に消える
alter table public.listings add column if not exists demo_for uuid references auth.users (id) on delete cascade;
alter table public.wanted_posts add column if not exists demo_for uuid references auth.users (id) on delete cascade;
create index if not exists listings_demo_for_idx on public.listings (demo_for) where demo_for is not null;
create index if not exists wanted_posts_demo_for_idx on public.wanted_posts (demo_for) where demo_for is not null;

create or replace function public.demo_is_guest(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.demo_guests g where g.user_id = p_user);
$$;

-- 自分はゲストか（下のルールの中で使う）。
-- 名簿だけで見ると、退会や片づけで名簿から消えた人が、ログインの期限が切れるまで「ゲストではない人」になる。
-- そうならないように、ログイン情報（JWT）の「匿名」の印も見る
create or replace function public.demo_am_guest()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) or public.demo_is_guest(auth.uid());
$$;

-- その人が見えるか：自分・見本の人・（どちらもゲストでないなら）今までどおり
create or replace function public.demo_can_see_user(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user = auth.uid()
      or public.demo_is_bot(p_user)
      or not (public.demo_am_guest() or public.demo_is_guest(p_user));
$$;

-- ---------------------------------------------------------------------
-- 2. 登録のチェック（0001 と 0004 の関数に、匿名のゲストの分だけを足す）
-- ---------------------------------------------------------------------

-- 登録の直前。ゲスト（匿名・メールなし）は、混みすぎていないときだけ通す。ほかは今までどおり大学のメールだけ
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_anonymous and coalesce(new.email, '') = '' and coalesce(new.phone, '') = '' then
    -- 続けてたくさん登録されたとき用の上限（無料のデータベースをいっぱいにしない。ゲスト1人で約25KB）
    if (select count(*) from public.demo_guests where created_at > now() - interval '1 hour') >= 200 then
      raise exception 'デモが混み合っています';
    end if;
    if (select count(*) from public.demo_guests) >= 500 then
      perform public.demo_cleanup(interval '3 hours', 50); -- いっぱいのときは、古い順に少し早く片づける
      if (select count(*) from public.demo_guests) >= 500 then
        raise exception 'デモが混み合っています';
      end if;
    end if;
    new.raw_user_meta_data := '{}'::jsonb; -- 好きな文を入れておけないようにする
    return new;
  end if;

  if not public.is_university_email(new.email) then
    raise exception '大学アカウント（@g.chuo-u.ac.jp）以外は登録できません';
  end if;
  return new;
end;
$$;

-- 出品・コメント・「欲しい！」などのルールで使う「入ってよい人か」。メールのないゲスト本人だけ足す
create or replace function public.is_university_email(email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    lower($1) like '%@g.chuo-u.ac.jp'
    or exists (select 1 from public.test_emails t where t.email = lower($1))
    or (coalesce($1, '') = '' and public.demo_is_guest(auth.uid())),
    false
  );
$$;
revoke all on function public.is_university_email(text) from public, anon;
grant execute on function public.is_university_email(text) to authenticated;

-- ゲストは、あとからメールや電話番号をつけられない（他人のアドレスに確認メールを送らせない）
create or replace function public.demo_lock_guest_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.demo_is_guest(old.id) then return new; end if;
  if coalesce(new.email, '') <> '' or coalesce(new.phone, '') <> ''
     or coalesce(new.email_change, '') <> '' or coalesce(new.phone_change, '') <> '' then
    raise exception 'デモのゲストは、メールや電話番号を登録できません';
  end if;
  new.raw_user_meta_data := old.raw_user_meta_data;
  return new;
end;
$$;
drop trigger if exists on_auth_user_updated_demo on auth.users;
create trigger on_auth_user_updated_demo
  before update on auth.users
  for each row execute function public.demo_lock_guest_account();

-- ---------------------------------------------------------------------
-- 3. 見える範囲（restrictive = 今までのルールに「さらにこれも」を足す）
--    取引・メッセージ・いいね・お知らせは、もともと本人（当事者）にしか見えない。
--    Realtime で届くのもメッセージだけで、同じルールに従う。
--    コメントは「その出品が見える人」だけなので、出品のルールで一緒に隠れる。
-- ---------------------------------------------------------------------
drop policy if exists "demo: 自分のまわりだけ見える" on public.profiles;
create policy "demo: 自分のまわりだけ見える" on public.profiles
  as restrictive for select to authenticated
  using (public.demo_can_see_user(id));

drop policy if exists "demo: 自分のまわりだけ見える" on public.listings;
create policy "demo: 自分のまわりだけ見える" on public.listings
  as restrictive for select to authenticated
  using (
    seller_id = (select auth.uid())
    or demo_for = (select auth.uid())
    or (demo_for is null and not (select public.demo_am_guest()) and public.demo_can_see_user(seller_id))
  );

drop policy if exists "demo: 自分のまわりだけ見える" on public.wanted_posts;
create policy "demo: 自分のまわりだけ見える" on public.wanted_posts
  as restrictive for select to authenticated
  using (
    author_id = (select auth.uid())
    or demo_for = (select auth.uid())
    or (demo_for is null and not (select public.demo_am_guest()) and public.demo_can_see_user(author_id))
  );

-- 自分の出品に、ほかの人の印をつけて見せることはできない
drop policy if exists "demo: 印はつけられない（出品）" on public.listings;
create policy "demo: 印はつけられない（出品）" on public.listings
  as restrictive for insert to authenticated with check (demo_for is null);
drop policy if exists "demo: 印はつけられない（更新）" on public.listings;
create policy "demo: 印はつけられない（更新）" on public.listings
  as restrictive for update to authenticated using (true) with check (demo_for is null);

-- ---------------------------------------------------------------------
-- 4. ゲストにさせないこと
-- ---------------------------------------------------------------------

-- 写真のファイルは置けない（ファイル置き場として使われないように）。画面では見本の写真から選ぶ
drop policy if exists "demo: ゲストは置けない" on storage.objects;
create policy "demo: ゲストは置けない" on storage.objects
  as restrictive for insert to authenticated
  with check (not (select public.demo_am_guest()));

-- ご意見は送れない（運営が読む欄に、だれでも書けてしまうため）
drop policy if exists "demo: ゲストは送れない" on public.feedback;
create policy "demo: ゲストは送れない" on public.feedback
  as restrictive for insert to authenticated
  with check (not (select public.demo_am_guest()));

-- 書ける数の上限（1人のゲストが、データベースをいっぱいにしないように）
create or replace function public.demo_guest_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
  v_max integer;
begin
  if tg_table_name = 'listings' then
    if not public.demo_is_guest(new.seller_id) then return new; end if;
    v_max := 10;
    select count(*) into v_n from public.listings where seller_id = new.seller_id;
  elsif tg_table_name = 'messages' then
    if new.kind = 'system' or not public.demo_is_guest(new.sender_id) then return new; end if;
    v_max := 100;
    select count(*) into v_n from public.messages m
    join public.transactions t on t.id = m.transaction_id
    where m.sender_id = new.sender_id and new.sender_id in (t.buyer_id, t.seller_id);
  elsif tg_table_name = 'listing_comments' then
    if not public.demo_is_guest(new.author_id) then return new; end if;
    v_max := 60;
    select count(*) into v_n from public.listing_comments where author_id = new.author_id;
  elsif tg_table_name = 'wanted_posts' then
    if not public.demo_is_guest(new.author_id) then return new; end if;
    v_max := 20;
    select count(*) into v_n from public.wanted_posts where author_id = new.author_id;
  end if;
  if v_n >= v_max then
    raise exception 'デモ版で書ける数の上限です。「最初からやり直す」を押すと、また書けます';
  end if;
  return new;
end;
$$;
drop trigger if exists listings_demo_limits on public.listings;
create trigger listings_demo_limits before insert on public.listings
  for each row execute function public.demo_guest_limits();
drop trigger if exists messages_demo_limits on public.messages;
create trigger messages_demo_limits before insert on public.messages
  for each row execute function public.demo_guest_limits();
drop trigger if exists listing_comments_demo_limits on public.listing_comments;
create trigger listing_comments_demo_limits before insert on public.listing_comments
  for each row execute function public.demo_guest_limits();
drop trigger if exists wanted_posts_demo_limits on public.wanted_posts;
create trigger wanted_posts_demo_limits before insert on public.wanted_posts
  for each row execute function public.demo_guest_limits();

-- 取引できるのは、見えている物だけ。
-- request_listing（0002）は出品の ID だけで動くので、見本の元やほかのゲストの物に手を出せないようにする
create or replace function public.demo_guard_trade()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_for uuid;
begin
  if public.demo_is_bot(new.buyer_id) then return new; end if;
  select demo_for into v_for from public.listings where id = new.listing_id;
  if (v_for is not null and v_for <> new.buyer_id)
     or (v_for is null and (public.demo_is_guest(new.buyer_id) or public.demo_is_guest(new.seller_id))) then
    raise exception 'この出品は現在リクエストできません';
  end if;
  if public.demo_is_guest(new.buyer_id)
     and (select count(*) from public.transactions where buyer_id = new.buyer_id) >= 60 then
    raise exception 'この出品は現在リクエストできません';
  end if;
  return new;
end;
$$;
drop trigger if exists transactions_demo_guard on public.transactions;
create trigger transactions_demo_guard before insert on public.transactions
  for each row execute function public.demo_guard_trade();

-- ---------------------------------------------------------------------
-- 5. さわれる状態を作る（見本の元をコピーして、取引・いいね・お知らせを足す）
-- ---------------------------------------------------------------------
create or replace function public.demo_prepare(p_guest uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 見本の元（seed.sql）
  c_mine constant uuid := 'de100000-0000-4000-8000-000000000006';  -- 自分の出品にする本
  c_free constant uuid := 'de100000-0000-4000-8000-000000000004';  -- 取引中にする無料の本
  c_shirokuma constant uuid := 'de000000-0000-4000-8000-000000000002';
  c_yomogi constant uuid := 'de000000-0000-4000-8000-000000000004';
  c_penguin constant uuid := 'de000000-0000-4000-8000-000000000005';
  v_now constant timestamptz := now();
  v_newest timestamptz;
  v_map jsonb := '{}'; -- 見本の元の ID → コピーの ID
  l record;
  v_id uuid;
  v_mine uuid;
  v_free uuid;
  v_chat uuid;
  v_request uuid;
begin
  perform set_config('demo.setup', '1', true); -- 準備のあいだは、ボットを止める

  update public.profiles
  set nickname = 'ゲスト', grade = '2年', email_notify = false, onboarded_at = v_now
  where id = p_guest;

  -- 出品：1件はゲストの出品、1件は取引中、残りは見本の人の出品のまま。
  -- 出品の時刻は、いちばん新しい物が「3時間前」になるようにずらす。
  -- ID は書く人が選べるので、ID の始まりだけでなく、見本の人が書いた物かも見る（にせの見本を配らないため）
  select max(created_at) into v_newest from public.listings
  where id::text like 'de100000-%' and demo_for is null and public.demo_is_bot(seller_id);
  for l in
    select * from public.listings
    where id::text like 'de100000-%' and demo_for is null and public.demo_is_bot(seller_id)
    order by id
  loop
    v_id := gen_random_uuid();
    v_map := v_map || jsonb_build_object(l.id::text, v_id);
    insert into public.listings (
      id, seller_id, demo_for, title, course, professor, category, condition, price, pay_method, book_role,
      photos, description, status, created_at
    ) values (
      v_id,
      case when l.id = c_mine then p_guest else l.seller_id end,
      case when l.id = c_mine then null else p_guest end,
      l.title, l.course, l.professor, l.category, l.condition, l.price, l.pay_method, l.book_role,
      l.photos, l.description,
      case
        when l.id = c_free then 'reserved'
        -- 見本の人どうしで取引が終わっている物だけ、売り切れにする（見本の元の今の状態は見ない）
        when exists (
          select 1 from public.transactions t
          where t.listing_id = l.id and t.status = 'completed'
            and public.demo_is_bot(t.buyer_id) and public.demo_is_bot(t.seller_id)
        ) then 'sold'
        else 'open'
      end,
      v_now - interval '3 hours' - (v_newest - l.created_at)
    );

    insert into public.likes (user_id, listing_id, created_at)
    select k.user_id, v_id, k.created_at from public.likes k
    where k.listing_id = l.id and public.demo_is_bot(k.user_id);

    insert into public.listing_comments (listing_id, author_id, body, created_at)
    select v_id, c.author_id, c.body, v_now - interval '3 hours' - (v_newest - c.created_at)
    from public.listing_comments c
    where c.listing_id = l.id and c.id::text like 'de300000-%' and public.demo_is_bot(c.author_id);
  end loop;

  insert into public.wanted_posts (author_id, demo_for, course, title, note, created_at, expires_at)
  select w.author_id, p_guest, w.course, w.title, w.note,
         v_now - interval '4 hours' - (max(w.created_at) over () - w.created_at),
         v_now + interval '50 days'
  from public.wanted_posts w
  where w.id::text like 'de200000-%' and w.demo_for is null;

  v_mine := (v_map ->> c_mine::text)::uuid;
  v_free := (v_map ->> c_free::text)::uuid;

  -- 自分の出品：質問が1つと、購入リクエストが1件
  if v_mine is not null then
    insert into public.likes (user_id, listing_id) values (c_shirokuma, v_mine), (c_penguin, v_mine)
    on conflict do nothing;
    insert into public.listing_comments (listing_id, author_id, body, created_at)
    values (v_mine, c_shirokuma, 'はじめまして。練習問題の答えはついていますか？', v_now - interval '2 hours');
    insert into public.transactions (listing_id, buyer_id, seller_id, created_at, updated_at)
    values (v_mine, c_penguin, p_guest, v_now - interval '25 minutes', v_now - interval '25 minutes')
    returning id into v_request;
    update public.messages set created_at = v_now - interval '25 minutes' where transaction_id = v_request;
  end if;

  -- 無料の本：さっき承認されて、これから受け渡しをするところ
  if v_free is not null then
    insert into public.transactions (listing_id, buyer_id, seller_id, created_at)
    values (v_free, p_guest, c_yomogi, v_now - interval '80 minutes')
    returning id into v_chat;
    update public.transactions set status = 'accepted' where id = v_chat;
    -- 灰色のお知らせ（📩 と 🤝）は、いつもの仕組みが入れた文をそのまま使い、時刻だけ直す
    update public.messages
    set created_at = v_now - case when body like '📩%' then interval '80 minutes' else interval '70 minutes' end
    where transaction_id = v_chat;
    insert into public.messages (transaction_id, sender_id, body, kind, pin_x, pin_y, created_at) values
      (v_chat, c_yomogi, 'リクエストありがとうございます！無料ですので、お支払いは不要です。', 'user', null, null, v_now - interval '68 minutes'),
      (v_chat, p_guest, 'ありがとうございます。とても助かります！このあとお会いできますか？', 'user', null, null, v_now - interval '55 minutes'),
      (v_chat, c_yomogi, '大丈夫です。こちらでお渡ししますね。', 'user', null, null, v_now - interval '46 minutes'),
      (v_chat, c_yomogi, '📍 ここで待ち合わせ', 'place', 47, 146, v_now - interval '45 minutes'),
      (v_chat, p_guest, '分かりました。よろしくお願いいたします。', 'user', null, null, v_now - interval '40 minutes'),
      (v_chat, c_yomogi, '教科書を持ってきました。受け取ったら、このチャットのいちばん上の「受け取りました」を押してください。', 'user', null, null, v_now - interval '10 minutes');
  end if;

  -- いいね（自分用にコピーした物に）
  insert into public.likes (user_id, listing_id, created_at)
  select p_guest, (v_map ->> k.id)::uuid, v_now - k.ago
  from (values
    ('de100000-0000-4000-8000-000000000001', interval '1 hour'),
    ('de100000-0000-4000-8000-000000000009', interval '5 hours'),
    ('de100000-0000-4000-8000-000000000005', interval '1 day')
  ) as k (id, ago)
  where v_map ? k.id
  on conflict do nothing;

  -- お知らせ：準備中に自動で入った物を消して、時刻のそろった物を入れる
  delete from public.notifications where user_id = p_guest;
  delete from public.notifications where user_id = any (public.demo_bot_users()) and actor_id = p_guest;
  insert into public.notifications (user_id, kind, listing_id, trade_id, actor_id, count, created_at, read_at)
  select p_guest, n.kind, n.listing_id, n.trade_id, n.actor_id, 1, v_now - n.ago,
         case when n.is_read then v_now - interval '60 minutes' end
  from (values
    ('message', v_free, v_chat, c_yomogi, interval '10 minutes', false),
    ('request', v_mine, v_request, c_penguin, interval '25 minutes', false),
    ('comment', v_mine, null::uuid, c_shirokuma, interval '2 hours', false),
    ('accepted', v_free, v_chat, c_yomogi, interval '70 minutes', true)
  ) as n (kind, listing_id, trade_id, actor_id, ago, is_read)
  where n.listing_id is not null;

  perform set_config('demo.setup', '', true);
end;
$$;

-- 登録の直後：名簿に入れて、さわれる状態を作る
-- （名前に zz をつけて、プロフィールの行を作るトリガー〔0001〕のあとに動くようにする）
create or replace function public.demo_on_guest_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.demo_guests (user_id) values (new.id);
  perform public.demo_prepare(new.id);
  return null;
end;
$$;
drop trigger if exists on_auth_user_created_zz_demo on auth.users;
create trigger on_auth_user_created_zz_demo
  after insert on auth.users
  for each row when (new.is_anonymous)
  execute function public.demo_on_guest_created();

-- 「最初からやり直す」：自分のデータだけを消して、もう一度作る（ゲストだけ）
create or replace function public.demo_restart()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  -- 続けて押されても、作り直すのは3秒に1回まで
  update public.demo_guests set started_at = now(), restarts = restarts + 1
  where user_id = v_me and started_at < now() - interval '3 seconds' and restarts < 200;
  if not found then
    if public.demo_is_guest(v_me) and exists (
      select 1 from public.demo_guests where user_id = v_me and restarts < 200
    ) then return; end if;
    raise exception 'この操作はできません';
  end if;
  -- 取引・メッセージ・コメント・お知らせは、出品と一緒に消える
  delete from public.listings where seller_id = v_me or demo_for = v_me;
  delete from public.wanted_posts where author_id = v_me or demo_for = v_me;
  delete from public.likes where user_id = v_me;
  perform public.demo_prepare(v_me);
end;
$$;

-- ---------------------------------------------------------------------
-- 6. 「探しています」に書いたら、見本の人が、その本を出品してコメントする
--    （書いた人にだけ見える。1人5回まで）
-- ---------------------------------------------------------------------
create or replace function public.demo_bot_on_wanted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_users uuid[] := public.demo_bot_users();
  v_bot uuid;
  v_id uuid;
  c_text constant text := '「探しています」を見て出品しました。1学期だけ使った物です。よろしければどうぞ。';
begin
  if coalesce(current_setting('demo.setup', true), '') = '1' then return null; end if;
  if cardinality(v_users) = 0 or public.demo_is_bot(new.author_id) then return null; end if;
  if (select count(*) from public.listings where demo_for = new.author_id and description = c_text) >= 5 then
    return null;
  end if;
  v_bot := v_users[get_byte(uuid_send(new.id), 15) % cardinality(v_users) + 1];
  insert into public.listings (seller_id, demo_for, title, course, condition, price, pay_method, description)
  values (v_bot, new.author_id, coalesce(new.title, new.course || 'の教科書'), new.course, '書き込み少し', 500, 'any', c_text)
  returning id into v_id;
  insert into public.listing_comments (listing_id, author_id, body, created_at)
  values (v_id, v_bot, '「探しています」を拝見しました。まだお探しでしたら、「欲しい！」からお送りください。', clock_timestamp());
  perform public.add_notification(new.author_id, 'comment', v_id, null, v_bot);
  return null;
end;
$$;
drop trigger if exists wanted_posts_zz_demo_bot on public.wanted_posts;
create trigger wanted_posts_zz_demo_bot
  after insert on public.wanted_posts
  for each row execute function public.demo_bot_on_wanted();

-- ---------------------------------------------------------------------
-- 7. 古いゲストを消す（つながっているデータも一緒に消える）
-- ---------------------------------------------------------------------
create or replace function public.demo_cleanup(p_older_than interval default interval '3 days', p_limit integer default 500)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  delete from auth.users
  where id in (
    select user_id from public.demo_guests
    where created_at < now() - p_older_than
    order by created_at limit p_limit
  );
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. アプリから呼べるのは、やり直しと、ルールの中で使う2つだけ
-- ---------------------------------------------------------------------
revoke all on function public.demo_is_guest(uuid) from public, anon, authenticated;
revoke all on function public.demo_lock_guest_account() from public, anon, authenticated;
revoke all on function public.demo_guest_limits() from public, anon, authenticated;
revoke all on function public.demo_guard_trade() from public, anon, authenticated;
revoke all on function public.demo_prepare(uuid) from public, anon, authenticated;
revoke all on function public.demo_on_guest_created() from public, anon, authenticated;
revoke all on function public.demo_bot_on_wanted() from public, anon, authenticated;
revoke all on function public.demo_cleanup(interval, integer) from public, anon, authenticated;
revoke all on function public.demo_am_guest() from public, anon;
revoke all on function public.demo_can_see_user(uuid) from public, anon;
revoke all on function public.demo_restart() from public, anon;
grant execute on function public.demo_am_guest() to authenticated;
grant execute on function public.demo_can_see_user(uuid) to authenticated;
grant execute on function public.demo_restart() to authenticated;

commit;

-- ---------------------------------------------------------------------
-- 9. 片づけのタイマー（毎時17分）。pg_cron が使えないときは、お知らせだけ出して終わる
--    （そのときは、ときどき SQL Editor で select public.demo_cleanup(); を実行する）
-- ---------------------------------------------------------------------
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('demo-cleanup', '17 * * * *', 'select public.demo_cleanup()');
exception when others then
  raise notice 'pg_cron を使えませんでした（%）。ときどき select public.demo_cleanup(); を実行してください', sqlerrm;
end $$;

-- =====================================================================
-- 外すとき（SQL Editor で、下の行の「-- 」を消して実行する）
-- 先に、Supabase の画面で匿名ログインをオフにする
-- =====================================================================
-- select cron.unschedule('demo-cleanup');
-- delete from auth.users where id in (select user_id from public.demo_guests);
-- drop trigger if exists on_auth_user_updated_demo on auth.users;
-- drop trigger if exists on_auth_user_created_zz_demo on auth.users;
-- drop policy if exists "demo: 自分のまわりだけ見える" on public.profiles;
-- drop policy if exists "demo: 自分のまわりだけ見える" on public.listings;
-- drop policy if exists "demo: 自分のまわりだけ見える" on public.wanted_posts;
-- drop policy if exists "demo: 印はつけられない（出品）" on public.listings;
-- drop policy if exists "demo: 印はつけられない（更新）" on public.listings;
-- drop policy if exists "demo: ゲストは置けない" on storage.objects;
-- drop policy if exists "demo: ゲストは送れない" on public.feedback;
-- drop trigger if exists listings_demo_limits on public.listings;
-- drop trigger if exists messages_demo_limits on public.messages;
-- drop trigger if exists listing_comments_demo_limits on public.listing_comments;
-- drop trigger if exists wanted_posts_demo_limits on public.wanted_posts;
-- drop trigger if exists transactions_demo_guard on public.transactions;
-- drop trigger if exists wanted_posts_zz_demo_bot on public.wanted_posts;
-- このあと、0001 の handle_new_user と 0004 の is_university_email をもう一度実行して、元の決まりに戻す。
-- drop function if exists public.demo_restart();
-- drop function if exists public.demo_on_guest_created();
-- drop function if exists public.demo_prepare(uuid);
-- drop function if exists public.demo_bot_on_wanted();
-- drop function if exists public.demo_guard_trade();
-- drop function if exists public.demo_guest_limits();
-- drop function if exists public.demo_lock_guest_account();
-- drop function if exists public.demo_cleanup(interval, integer);
-- drop function if exists public.demo_can_see_user(uuid);
-- drop function if exists public.demo_am_guest();
-- drop function if exists public.demo_is_guest(uuid);
-- alter table public.listings drop column if exists demo_for;
-- alter table public.wanted_posts drop column if exists demo_for;
-- drop table if exists public.demo_guests;
