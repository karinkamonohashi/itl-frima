-- =====================================================================
-- 0002: 取引（「欲しい！」リクエスト）とチャット
-- Supabase の SQL Editor に全部貼って Run する。0001 を実行したあとに使う。
-- 何度実行しても壊れないように書いてある。
--
-- 取引の流れ：
--   requested（欲しい！）→ accepted（出品者が承認）→ completed（2人とも受け渡し済み）
--        └→ declined（断る）      └→ cancelled（どちらかが中止）
--
-- 状態を変える操作は、すべて下の「関数」を通して行う。
-- アプリから取引の表を直接書き換えることはできないようにしてある（ずるを防ぐため）。
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 取引
-- ---------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null,
  buyer_id uuid not null,
  seller_id uuid not null,
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'declined', 'cancelled', 'completed')),
  buyer_done boolean not null default false,
  seller_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_listing_fk foreign key (listing_id) references public.listings (id) on delete cascade,
  constraint transactions_buyer_fk foreign key (buyer_id) references public.profiles (id) on delete cascade,
  constraint transactions_seller_fk foreign key (seller_id) references public.profiles (id) on delete cascade,
  constraint transactions_not_self check (buyer_id <> seller_id)
);

-- 同じ人が同じ出品に、進行中のリクエストを2つ作れないようにする
create unique index if not exists transactions_one_active_per_buyer
  on public.transactions (listing_id, buyer_id)
  where status in ('requested', 'accepted');

create index if not exists transactions_buyer_idx on public.transactions (buyer_id, updated_at desc);
create index if not exists transactions_seller_idx on public.transactions (seller_id, updated_at desc);

alter table public.transactions enable row level security;

-- 読めるのは、その取引の買い手と売り手だけ
drop policy if exists "transactions: 当事者だけ読める" on public.transactions;
create policy "transactions: 当事者だけ読める" on public.transactions
  for select to authenticated
  using (auth.uid() in (buyer_id, seller_id));

drop trigger if exists transactions_touch_updated_at on public.transactions;
create trigger transactions_touch_updated_at
  before update on public.transactions
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 2. チャットのメッセージ
-- ---------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists messages_tx_idx on public.messages (transaction_id, created_at);

alter table public.messages enable row level security;

-- 読めるのは、その取引の当事者だけ
drop policy if exists "messages: 当事者だけ読める" on public.messages;
create policy "messages: 当事者だけ読める" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.transactions t
      where t.id = transaction_id and auth.uid() in (t.buyer_id, t.seller_id)
    )
  );

-- 送れるのは、承認後〜完了後の取引の当事者が、自分の名前で送るときだけ
drop policy if exists "messages: 当事者だけ送れる" on public.messages;
create policy "messages: 当事者だけ送れる" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and auth.uid() in (t.buyer_id, t.seller_id)
        and t.status in ('accepted', 'completed')
    )
  );

-- ---------------------------------------------------------------------
-- 3. 取引を進める関数
--    security definer = この関数の中だけ、表を書き換える権限を持つ。
--    そのぶん、関数の中で「誰が・何をしていいか」を必ず確かめる。
-- ---------------------------------------------------------------------

-- 欲しい！（買い手が呼ぶ）
create or replace function public.request_listing(p_listing_id uuid)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_listing public.listings;
  v_id uuid;
begin
  if auth.uid() is null or not public.is_university_email(auth.jwt() ->> 'email') then
    raise exception 'ログインしてください';
  end if;

  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found or v_listing.status <> 'open' then
    raise exception 'この出品は現在リクエストできません';
  end if;
  if v_listing.seller_id = auth.uid() then
    raise exception '自分の出品にはリクエストできません';
  end if;

  -- すでに進行中のリクエストがあれば、それを返す
  select id into v_id from public.transactions
  where listing_id = p_listing_id and buyer_id = auth.uid() and status in ('requested', 'accepted');
  if found then
    return v_id;
  end if;

  insert into public.transactions (listing_id, buyer_id, seller_id)
  values (p_listing_id, auth.uid(), v_listing.seller_id)
  returning id into v_id;
  return v_id;
end;
$$;

-- 承認する（売り手が呼ぶ）。ほかの人のリクエストは自動で断る
create or replace function public.accept_request(p_tx_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_tx public.transactions;
begin
  select * into v_tx from public.transactions where id = p_tx_id for update;
  if not found or v_tx.seller_id <> auth.uid() then
    raise exception 'この操作はできません';
  end if;
  if v_tx.status <> 'requested' then
    raise exception 'このリクエストはすでに処理されています';
  end if;

  update public.listings set status = 'reserved'
  where id = v_tx.listing_id and status = 'open';
  if not found then
    raise exception 'この出品はすでに取引中です';
  end if;

  update public.transactions set status = 'accepted' where id = p_tx_id;
  update public.transactions set status = 'declined'
  where listing_id = v_tx.listing_id and id <> p_tx_id and status = 'requested';
end;
$$;

-- 断る（売り手が呼ぶ）
create or replace function public.decline_request(p_tx_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.transactions set status = 'declined'
  where id = p_tx_id and seller_id = auth.uid() and status = 'requested';
  if not found then
    raise exception 'この操作はできません';
  end if;
end;
$$;

-- 中止する（買い手・売り手のどちらでも）。承認後なら出品を公開中に戻す
create or replace function public.cancel_transaction(p_tx_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_tx public.transactions;
begin
  select * into v_tx from public.transactions where id = p_tx_id for update;
  if not found or auth.uid() not in (v_tx.buyer_id, v_tx.seller_id) then
    raise exception 'この操作はできません';
  end if;
  if v_tx.status not in ('requested', 'accepted') then
    raise exception 'この取引はもう中止できません';
  end if;

  update public.transactions set status = 'cancelled' where id = p_tx_id;
  if v_tx.status = 'accepted' then
    update public.listings set status = 'open'
    where id = v_tx.listing_id and status = 'reserved';
  end if;
end;
$$;

-- 受け渡し済みにする（買い手・売り手がそれぞれ押す）。2人とも押したら完了
create or replace function public.mark_handed_over(p_tx_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_tx public.transactions;
begin
  select * into v_tx from public.transactions where id = p_tx_id for update;
  if not found or auth.uid() not in (v_tx.buyer_id, v_tx.seller_id) then
    raise exception 'この操作はできません';
  end if;
  if v_tx.status <> 'accepted' then
    raise exception '承認された取引だけ、受け渡し済みにできます';
  end if;

  if auth.uid() = v_tx.buyer_id then
    v_tx.buyer_done := true;
  else
    v_tx.seller_done := true;
  end if;

  update public.transactions
  set buyer_done = v_tx.buyer_done,
      seller_done = v_tx.seller_done,
      status = case when v_tx.buyer_done and v_tx.seller_done then 'completed' else status end
  where id = p_tx_id;

  if v_tx.buyer_done and v_tx.seller_done then
    update public.listings set status = 'sold' where id = v_tx.listing_id;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. 窓口（Data API）からの利用の許可
--    取引の表は「読む」だけ。書き換えは上の関数からしかできない。
-- ---------------------------------------------------------------------
grant select on public.transactions to authenticated;
grant select, insert on public.messages to authenticated;

revoke all on function public.request_listing(uuid) from public, anon;
revoke all on function public.accept_request(uuid) from public, anon;
revoke all on function public.decline_request(uuid) from public, anon;
revoke all on function public.cancel_transaction(uuid) from public, anon;
revoke all on function public.mark_handed_over(uuid) from public, anon;
grant execute on function public.request_listing(uuid) to authenticated;
grant execute on function public.accept_request(uuid) to authenticated;
grant execute on function public.decline_request(uuid) to authenticated;
grant execute on function public.cancel_transaction(uuid) to authenticated;
grant execute on function public.mark_handed_over(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 5. チャットをリアルタイムで届ける（Supabase Realtime）
--    messages に新しい行が入ったら、画面を開いている当事者に即座に届く。
--    届くかどうかも、上の「読める」ルール（RLS）に従う。
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
