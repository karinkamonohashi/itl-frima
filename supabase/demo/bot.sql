-- =====================================================================
-- デモのボット（テスト用の Supabase プロジェクトだけで使う）
--
-- 友だちがひとりでデモをさわっても、取引の流れを最後まで体験できるように、
-- 「相手がデモの人（メールが @demo.invalid の人）」のときだけ、デモの人のかわりに自動で動く。
-- 本物のユーザーどうしの取引・コメントには、何もしない。
--
--   1. デモの出品に「購入リクエスト」が来たら → すぐ承認して、あいさつと待ち合わせ場所（地図）を送る
--   2. デモの人との取引チャットでメッセージが来たら → 短い返事を1つ返す（ボット自身の発言には返さない）
--   3. 友だちが「受け渡し済み」を押したら → デモの人も押して、取引を完了にする
--   4. 友だちが出品したら → デモの人がいいねして、コメントで「まだ購入できますか？」と聞く
--   5. 友だちがそのコメントに出品者として返事をしたら → デモの人が購入リクエストを送る
--      （友だちは「承認する／お断りする」を試せる。承認したら、デモの人があいさつを送る）
--   6. デモの出品に友だちがコメントしたら → デモの出品者が返事のコメントをする
--   （「探しています」に書いたときの返事は guest.sql にある）
--
-- ・お知らせ（🔔）や取引のお知らせ（灰色の文）は、今までの仕組み（0010〜0026 のトリガー）がそのまま作る
-- ・ボットの変更は、取引の関数（accept_request など）と同じ「security definer」の中で行う。
--   0029 の guard_listing_update は current_user = 'authenticated' のときだけ確かめるので、
--   関数の持ち主（postgres）として動くここでは、取引の関数と同じく通る
-- ・同じ時刻のメッセージは並び順が決まらないので、ボットが入れるもの・ボットの操作で入るお知らせは
--   clock_timestamp()（実際の時刻）にして、必ず後ろに並ぶようにする
--
-- 実行の順番：bot.sql → seed.sql → guest.sql（どれも何度実行しても壊れない）。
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
    raise exception '本番のデータベースのようです。デモのボットは入れません';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. 小さな道具
-- ---------------------------------------------------------------------

-- デモの人かどうか（メールが @demo.invalid で終わる人）
create or replace function public.demo_is_bot(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = p_user and u.email like '%@demo.invalid'
  );
$$;

-- デモの人の一覧（決まった順番）
create or replace function public.demo_bot_users()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(u.id order by u.id), '{}')
  from auth.users u
  where u.email like '%@demo.invalid';
$$;

-- デモの人としてチャットに1つ送る（時刻は実際の時刻にして、直前のメッセージより必ず後ろに並べる）
create or replace function public.demo_say(
  p_tx uuid, p_sender uuid, p_body text, p_kind text default 'user', p_x real default null, p_y real default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.messages (transaction_id, sender_id, body, kind, pin_x, pin_y, created_at)
  values (p_tx, p_sender, p_body, p_kind, p_x, p_y, clock_timestamp());
$$;

-- ボットの操作で入った取引のお知らせ（灰色の文）を、実際の時刻にする。
-- p_before = 操作の前からあったメッセージ。これ以外の、今入ったものだけ動かす
create or replace function public.demo_bump_notices(p_tx uuid, p_before uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.messages
  set created_at = clock_timestamp()
  where transaction_id = p_tx
    and kind = 'system'
    and not (id = any (coalesce(p_before, '{}')));
$$;

-- ---------------------------------------------------------------------
-- 2. デモの出品にリクエストが来たら、すぐ承認して、あいさつと待ち合わせ場所を送る
--    （中身は accept_request と同じ：出品を「取引中」に、取引を「承認」に、ほかのリクエストは「お断り」に）
-- ---------------------------------------------------------------------
create or replace function public.demo_bot_on_trade_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before uuid[];
  v_listing record;
  v_pay text;
  v_pick integer;
begin
  if pg_trigger_depth() > 5 then return null; end if; -- 念のため（トリガーがぐるぐる回らないように）
  if coalesce(current_setting('demo.setup', true), '') = '1' then return null; end if; -- ゲストの準備中（guest.sql）は動かない
  -- 出品者がデモの人で、リクエストしたのが本物のユーザーのときだけ
  if not public.demo_is_bot(new.seller_id) or public.demo_is_bot(new.buyer_id) then
    return null;
  end if;

  select array_agg(id) into v_before from public.messages where transaction_id = new.id;

  update public.listings set status = 'reserved'
  where id = new.listing_id and status = 'open';
  if not found then
    return null; -- もう取引中などのときは、リクエストのまま置いておく
  end if;
  update public.transactions set status = 'accepted' where id = new.id;
  update public.transactions set status = 'declined'
  where listing_id = new.listing_id and id <> new.id and status = 'requested';

  perform public.demo_bump_notices(new.id, v_before);

  select title, price, pay_method into v_listing from public.listings where id = new.listing_id;
  v_pay := case
    when v_listing.price = 0 then '無料ですので、お支払いは不要です。'
    when v_listing.pay_method = 'paypay' then 'お支払いは、当日 PayPay でお願いいたします。'
    when v_listing.pay_method = 'cash' then 'お支払いは、当日現金でお願いいたします。'
    else 'お支払いは、現金・PayPay のどちらでも大丈夫です。'
  end;

  perform public.demo_say(
    new.id, new.seller_id,
    'リクエストありがとうございます！「' || v_listing.title || '」をお譲りします。' || chr(10)
      || '受け渡しは、市ヶ谷田町キャンパスの1階でいかがでしょうか？地図で場所をお送りします。'
      || '平日の昼休みや授業の空き時間でしたら、だいたい大丈夫です。' || chr(10)
      || v_pay
  );

  -- 待ち合わせ場所（1階の地図のピン）。取引ごとに3か所から選ぶ
  -- 文は日本語の決まり文句（英語の画面では「Let's meet here」と表示される）
  v_pick := get_byte(uuid_send(new.id), 15) % 3;
  perform public.demo_say(
    new.id, new.seller_id, '📍 ここで待ち合わせ', 'place',
    (array[47, 20, 35])[v_pick + 1]::real,   -- エントランスホール／コミュニケーションホール／C's shop の前
    (array[146, 40, 92])[v_pick + 1]::real
  );
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. 取引が動いたとき
--    ・友だちの出品へのデモの人のリクエストを、友だちが承認した → デモの人があいさつを送る
--    ・友だちが「受け渡し済み」を押した → デモの人も押して、取引を完了にする（mark_handed_over と同じ中身）
-- ---------------------------------------------------------------------
create or replace function public.demo_bot_on_trade_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bot uuid;
  v_real uuid;
  v_before uuid[];
begin
  if pg_trigger_depth() > 5 then return null; end if;
  if coalesce(current_setting('demo.setup', true), '') = '1' then return null; end if; -- ゲストの準備中（guest.sql）は動かない

  -- 友だちが、デモの人のリクエストを承認した
  if old.status = 'requested' and new.status = 'accepted'
     and public.demo_is_bot(new.buyer_id) and not public.demo_is_bot(new.seller_id) then
    perform public.demo_say(
      new.id, new.buyer_id,
      '承認ありがとうございます！受け渡しの日時と場所は、いかがいたしましょうか？' || chr(10)
        || '平日の昼休みでしたら、1階でお受け取りできます。'
        || '「📍 地図で場所を送る」から場所を送っていただけると助かります。'
    );
    return null;
  end if;

  -- 友だちが「受け渡し済み」を押した（デモの人はまだ押していない）
  if new.status = 'accepted' then
    if public.demo_is_bot(new.seller_id) and not public.demo_is_bot(new.buyer_id)
       and new.buyer_done and not old.buyer_done and not new.seller_done then
      v_bot := new.seller_id;
      v_real := new.buyer_id;
    elsif public.demo_is_bot(new.buyer_id) and not public.demo_is_bot(new.seller_id)
       and new.seller_done and not old.seller_done and not new.buyer_done then
      v_bot := new.buyer_id;
      v_real := new.seller_id;
    else
      return null;
    end if;

    select array_agg(id) into v_before from public.messages where transaction_id = new.id;

    update public.transactions
    set buyer_done = true, seller_done = true, status = 'completed'
    where id = new.id and status = 'accepted';
    update public.listings set status = 'sold' where id = new.listing_id;

    perform public.demo_bump_notices(new.id, v_before);

    -- ふつうは「あとから押した相手」から完了のお知らせが届くので、同じように友だちに届ける
    -- （今の操作は友だちの名前で動いているので、いつもの仕組みでは友だちに届かない）
    perform public.add_notification(v_real, 'completed', new.listing_id, new.id, v_bot);

    perform public.demo_say(
      new.id, v_bot,
      case when v_bot = new.seller_id
        then 'こちらも受け渡し済みにしました。この度はありがとうございました！大切に使っていただけたらうれしいです。'
        else 'こちらも受け取りました！この度はありがとうございました。大切に使わせていただきます。'
      end
    );
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. デモの人との取引チャットにメッセージが来たら、短い返事を1つ返す
--    ・ボット自身の発言（送った人がデモの人）には返さない → 返事に返事をして止まらなくなることはない
--    ・灰色のお知らせ（system）には返さない
--    ・1つの取引でボットが話すのは30回まで
-- ---------------------------------------------------------------------
create or replace function public.demo_bot_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx public.transactions;
  v_bot uuid;
  v_n integer;
  v_reply text;
begin
  if pg_trigger_depth() > 5 then return null; end if;
  if coalesce(current_setting('demo.setup', true), '') = '1' then return null; end if; -- ゲストの準備中（guest.sql）は動かない
  if new.kind = 'system' or public.demo_is_bot(new.sender_id) then return null; end if;

  select * into v_tx from public.transactions where id = new.transaction_id;
  if not found or v_tx.status not in ('accepted', 'completed') then return null; end if;
  v_bot := case when new.sender_id = v_tx.buyer_id then v_tx.seller_id
                when new.sender_id = v_tx.seller_id then v_tx.buyer_id end;
  if v_bot is null or not public.demo_is_bot(v_bot) then return null; end if;

  select count(*) into v_n from public.messages
  where transaction_id = new.transaction_id and sender_id = v_bot and kind <> 'system';
  if v_n >= 30 then return null; end if;

  v_reply := case
    when v_tx.status = 'completed' then
      'この度はありがとうございました！またご縁があれば、よろしくお願いいたします。'
    when new.kind = 'place' then
      '場所を送っていただき、ありがとうございます！そちらで大丈夫です📍 着いたら、このチャットでご連絡しますね。'
    when new.kind = 'photo' then
      '写真ありがとうございます！確認しました。'
    when left(new.body, 1) in ('🙏', '🎁') then
      'ご丁寧にありがとうございます！お役に立てたらうれしいです😊'
    when new.body ~ '(時|曜|明日|今日|あした|きょう)' then
      'その日時で大丈夫です！当日はよろしくお願いいたします。'
    when new.body ~ '[?？]' then
      'ご質問ありがとうございます！はい、大丈夫です。'
    else (array[
      'ありがとうございます！承知しました。',
      '了解です。当日はよろしくお願いいたします🙇',
      'お会いして受け渡しが終わったら、このチャットのいちばん上のボタンを押していただければ大丈夫です。',
      '大丈夫です！何かあれば、いつでもご連絡ください。'
    ])[v_n % 4 + 1]
  end;

  perform public.demo_say(new.transaction_id, v_bot, v_reply);
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. 友だちが出品したら、デモの人がいいねして、コメントで質問する
-- ---------------------------------------------------------------------
create or replace function public.demo_bot_on_listing_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_users uuid[] := public.demo_bot_users();
  v_n integer := cardinality(public.demo_bot_users());
  v_k integer;
begin
  if pg_trigger_depth() > 5 then return null; end if;
  if coalesce(current_setting('demo.setup', true), '') = '1' then return null; end if; -- ゲストの準備中（guest.sql）は動かない
  if v_n = 0 or public.demo_is_bot(new.seller_id) then return null; end if;

  v_k := get_byte(uuid_send(new.id), 15); -- 出品ごとに、だれが反応するかを変える
  insert into public.likes (user_id, listing_id)
  values (v_users[v_k % v_n + 1], new.id), (v_users[(v_k + 1) % v_n + 1], new.id)
  on conflict do nothing;

  insert into public.listing_comments (listing_id, author_id, body, created_at)
  values (new.id, v_users[(v_k + 1) % v_n + 1],
          'はじめまして！こちらの出品、まだ購入できますか？', clock_timestamp());
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. コメントが書かれたとき
--    ・友だちの出品で、友だち（出品者）がデモの人の質問に返事をした → デモの人が購入リクエストを送る（1回だけ）
--    ・デモの出品に友だちがコメントした → デモの出品者が返事をする
-- ---------------------------------------------------------------------
create or replace function public.demo_bot_on_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_l record;
  v_bot uuid;
  v_n integer;
begin
  if pg_trigger_depth() > 5 then return null; end if;
  if coalesce(current_setting('demo.setup', true), '') = '1' then return null; end if; -- ゲストの準備中（guest.sql）は動かない
  if public.demo_is_bot(new.author_id) then return null; end if; -- ボット自身のコメントには反応しない

  select id, seller_id, status into v_l from public.listings where id = new.listing_id;
  if not found then return null; end if;

  if public.demo_is_bot(v_l.seller_id) then
    -- デモの出品への、友だちのコメント → デモの出品者が答える（1つの出品で20回まで）
    select count(*) into v_n from public.listing_comments
    where listing_id = new.listing_id and author_id = v_l.seller_id;
    if v_n >= 20 or v_l.status not in ('open', 'reserved') then return null; end if;
    insert into public.listing_comments (listing_id, author_id, body, created_at)
    values (new.listing_id, v_l.seller_id,
            case when v_l.status = 'open'
              then 'コメントありがとうございます！はい、まだ大丈夫です。よろしければ「欲しい！」から購入リクエストをお送りください。'
              else 'コメントありがとうございます！申し訳ありません、こちらは現在取引中です。'
            end,
            clock_timestamp());
    return null;
  end if;

  -- 友だちの出品で、友だち（出品者）が返事をした
  if new.author_id <> v_l.seller_id or v_l.status <> 'open' then return null; end if;
  select c.author_id into v_bot
  from public.listing_comments c
  where c.listing_id = new.listing_id and public.demo_is_bot(c.author_id)
  order by c.created_at, c.id
  limit 1;
  if v_bot is null then return null; end if;
  -- もうリクエストしたことがあれば、何もしない（お断りされたあとに何度も送らない）
  if exists (select 1 from public.transactions where listing_id = new.listing_id and buyer_id = v_bot) then
    return null;
  end if;

  insert into public.listing_comments (listing_id, author_id, body, created_at)
  values (new.listing_id, v_bot,
          'お返事ありがとうございます！購入リクエストをお送りしました。よろしくお願いいたします。',
          clock_timestamp());
  insert into public.transactions (listing_id, buyer_id, seller_id)
  values (new.listing_id, v_bot, v_l.seller_id);
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. アプリからは呼べないようにする（トリガーの中で使うだけ）
-- ---------------------------------------------------------------------
revoke all on function public.demo_is_bot(uuid) from public, anon, authenticated;
revoke all on function public.demo_bot_users() from public, anon, authenticated;
revoke all on function public.demo_say(uuid, uuid, text, text, real, real) from public, anon, authenticated;
revoke all on function public.demo_bump_notices(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.demo_bot_on_trade_insert() from public, anon, authenticated;
revoke all on function public.demo_bot_on_trade_update() from public, anon, authenticated;
revoke all on function public.demo_bot_on_message() from public, anon, authenticated;
revoke all on function public.demo_bot_on_listing_insert() from public, anon, authenticated;
revoke all on function public.demo_bot_on_comment() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 8. トリガー（名前に zz_ をつけて、今までのトリガーのあとに動くようにする。
--    同じ場面のトリガーは名前の順に動くので、取引のお知らせが先に入ってから、ボットが動く）
-- ---------------------------------------------------------------------
drop trigger if exists transactions_zz_demo_bot_insert on public.transactions;
create trigger transactions_zz_demo_bot_insert
  after insert on public.transactions
  for each row when (new.status = 'requested')
  execute function public.demo_bot_on_trade_insert();

drop trigger if exists transactions_zz_demo_bot_update on public.transactions;
create trigger transactions_zz_demo_bot_update
  after update on public.transactions
  for each row execute function public.demo_bot_on_trade_update();

drop trigger if exists messages_zz_demo_bot on public.messages;
create trigger messages_zz_demo_bot
  after insert on public.messages
  for each row when (new.kind <> 'system')
  execute function public.demo_bot_on_message();

drop trigger if exists listings_zz_demo_bot on public.listings;
create trigger listings_zz_demo_bot
  after insert on public.listings
  for each row when (new.status = 'open')
  execute function public.demo_bot_on_listing_insert();

drop trigger if exists listing_comments_zz_demo_bot on public.listing_comments;
create trigger listing_comments_zz_demo_bot
  after insert on public.listing_comments
  for each row execute function public.demo_bot_on_comment();

commit;

-- =====================================================================
-- ボットを外すとき（SQL Editor で、下の行の「-- 」を消して実行する）
-- =====================================================================
-- drop trigger if exists transactions_zz_demo_bot_insert on public.transactions;
-- drop trigger if exists transactions_zz_demo_bot_update on public.transactions;
-- drop trigger if exists messages_zz_demo_bot on public.messages;
-- drop trigger if exists listings_zz_demo_bot on public.listings;
-- drop trigger if exists listing_comments_zz_demo_bot on public.listing_comments;
-- drop function if exists public.demo_bot_on_trade_insert();
-- drop function if exists public.demo_bot_on_trade_update();
-- drop function if exists public.demo_bot_on_message();
-- drop function if exists public.demo_bot_on_listing_insert();
-- drop function if exists public.demo_bot_on_comment();
-- drop function if exists public.demo_say(uuid, uuid, text, text, real, real);
-- drop function if exists public.demo_bump_notices(uuid, uuid[]);
-- drop function if exists public.demo_bot_users();
-- drop function if exists public.demo_is_bot(uuid);
