-- =====================================================================
-- 0020: アプリへのご意見・不具合の報告（フィードバック）
-- ・送れるのはログインしている学内アカウントの人だけ
-- ・送った内容は、アプリからは誰も読めない（他の学生にも見えない）。
--   読むのは運営（開発者）だけで、Supabase の管理画面（Table Editor）から見る
-- ・いたずら対策で、1人1日10件まで
-- 何度実行しても壊れないように書いてある。
-- =====================================================================

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  -- 送った人。アカウントが消えても、意見そのものは残す
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  kind text not null check (kind in ('bug', 'idea', 'other')),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  -- 不具合を直すときの手がかり（どの画面から、どの機種のブラウザで）
  page text check (char_length(page) <= 200),
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists feedback_created_at_idx on public.feedback (created_at desc);
create index if not exists feedback_user_idx on public.feedback (user_id, created_at);

alter table public.feedback enable row level security;

-- 自分が今日（24時間以内に）送った数。ルールの中で同じ表を数えるので、関数に分ける
create or replace function public.my_feedback_count_today()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.feedback
  where user_id = auth.uid() and created_at > now() - interval '24 hours';
$$;

revoke all on function public.my_feedback_count_today() from public, anon;
grant execute on function public.my_feedback_count_today() to authenticated;

-- 送る：本人として、1日10件まで
drop policy if exists "feedback: 本人として送れる" on public.feedback;
create policy "feedback: 本人として送れる" on public.feedback
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_university_email(auth.jwt() ->> 'email')
    and public.my_feedback_count_today() < 10
  );

-- 読む・書き換える・消すルールは作らない（＝アプリからは誰もできない）。送ることだけ許可する
grant insert on public.feedback to authenticated;
