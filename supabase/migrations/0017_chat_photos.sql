-- 0017: 取引チャットで写真を送れるようにする
--   ・messages に kind = 'photo' を足す。photo にはファイルの場所（パス）だけを入れる
--   ・写真は chat-photos バケット（非公開）に「取引ID/送った人のID/ランダム.jpg」で置く
--   ・見られるのも置けるのも、その取引の2人だけ（出品写真と違って URL を知っていても見られない）

alter table public.messages add column if not exists photo text;

-- 種類に 'photo' を足す
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages
  add constraint messages_kind_check check (kind in ('user', 'system', 'place', 'photo'));

-- 写真のパスは「photo のときだけ・この取引の・送った人のフォルダ」
alter table public.messages drop constraint if exists messages_photo_check;
alter table public.messages
  add constraint messages_photo_check check (
    case when kind = 'photo'
      then coalesce(
        photo ~ ('^' || transaction_id::text || '/' || sender_id::text || '/[0-9a-f-]{36}\.jpg$'),
        false)
      else photo is null
    end
  );

-- 取引の写真の枚数（ポリシーの中で messages を直接数えると、自分自身のルールを呼んで無限ループになるので関数にする）
create or replace function public.trade_photo_count(p_tx uuid)
returns bigint
language sql
stable
security definer set search_path = ''
as $$
  select count(*) from public.messages where transaction_id = p_tx and kind = 'photo';
$$;
revoke execute on function public.trade_photo_count(uuid) from public, anon;
grant execute on function public.trade_photo_count(uuid) to authenticated;

-- 人が送れるのは、ふつうのメッセージ・ピン・写真（お知らせは送れない）。
-- 写真は1つの取引で30枚まで（無料の保存容量を使い切らないように）
drop policy if exists "messages: 当事者だけ送れる" on public.messages;
create policy "messages: 当事者だけ送れる" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and kind in ('user', 'place', 'photo')
    and exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and auth.uid() in (t.buyer_id, t.seller_id)
        and t.status in ('accepted', 'completed')
    )
    and (kind <> 'photo' or public.trade_photo_count(transaction_id) < 30)
  );

-- 写真置き場（非公開）。1枚 2MB まで・JPEG だけ（画面側で小さくしてから送る）
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-photos', 'chat-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- その取引の当事者かどうか（フォルダ名の1つ目＝取引ID）
create or replace function public.is_trade_member(p_tx text, p_open_only boolean)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.transactions t
    where t.id::text = p_tx
      and auth.uid() in (t.buyer_id, t.seller_id)
      and (not p_open_only or t.status in ('accepted', 'completed'))
  );
$$;
revoke execute on function public.is_trade_member(text, boolean) from public, anon;
grant execute on function public.is_trade_member(text, boolean) to authenticated;

-- 置けるのは、承認後の取引の当事者が「取引ID/自分のID/」の中にだけ
drop policy if exists "chat-photos: 当事者が置ける" on storage.objects;
create policy "chat-photos: 当事者が置ける" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.is_trade_member((storage.foldername(name))[1], true)
  );

-- 見られるのは、その取引の2人だけ
drop policy if exists "chat-photos: 当事者だけ見られる" on storage.objects;
create policy "chat-photos: 当事者だけ見られる" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-photos'
    and public.is_trade_member((storage.foldername(name))[1], false)
  );

-- 消せるのは自分が置いたものだけ（送るのに失敗したときの後片付け用）
drop policy if exists "chat-photos: 自分のを消せる" on storage.objects;
create policy "chat-photos: 自分のを消せる" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-photos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
