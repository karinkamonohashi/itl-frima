-- 0010: 取引チャットに「お知らせ」を自動で出す
--   リクエスト・承認・受け渡し完了・完了・見送り・中止のときに、アプリからのひとことが入る。
--   人の名前で勝手に送るのではなく、kind = 'system'（お知らせ）として、画面では灰色で真ん中に出す。

-- 1) メッセージに種類をつける。今あるメッセージは全部 'user'（人が書いたもの）になる
alter table public.messages
  add column if not exists kind text not null default 'user';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'messages_kind_check') then
    alter table public.messages
      add constraint messages_kind_check check (kind in ('user', 'system'));
  end if;
end $$;

-- 2) 人が送れるのは 'user' だけ（お知らせのふりはできない）
drop policy if exists "messages: 当事者だけ送れる" on public.messages;
create policy "messages: 当事者だけ送れる" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and kind = 'user'
    and exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and auth.uid() in (t.buyer_id, t.seller_id)
        and t.status in ('accepted', 'completed')
    )
  );

-- 3) 取引が動いたら、お知らせを入れる
create or replace function public.post_trade_notice()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_body text;
  v_place text;
begin
  if tg_op = 'INSERT' then
    v_body := '📩 リクエストが送られました。ゆずる人が承認すると、取引が始まります。';
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      select meet_place into v_place from public.listings where id = new.listing_id;
      v_body := '🤝 取引が始まりました。受け渡し場所の希望は「' || coalesce(v_place, '未定') || '」です。チャットで日時を決めましょう。';
    elsif new.status = 'completed' then
      v_body := '✅ 受け渡しが終わりました。取引完了です！';
    elsif new.status = 'declined' then
      v_body := '今回は見送りになりました。';
    elsif new.status = 'cancelled' then
      v_body := 'この取引は中止されました。';
    end if;
  elsif new.status = 'accepted' and new.buyer_done and not old.buyer_done then
    v_body := '📦 受け取る人が「受け渡し完了」を押しました。';
  elsif new.status = 'accepted' and new.seller_done and not old.seller_done then
    v_body := '📦 ゆずる人が「受け渡し完了」を押しました。';
  end if;

  if v_body is not null then
    insert into public.messages (transaction_id, sender_id, body, kind)
    values (new.id, coalesce(auth.uid(), new.buyer_id), v_body, 'system');
  end if;
  return null;
end;
$$;

revoke execute on function public.post_trade_notice() from public, anon, authenticated;

drop trigger if exists transactions_post_notice on public.transactions;
create trigger transactions_post_notice
  after insert or update on public.transactions
  for each row execute function public.post_trade_notice();
