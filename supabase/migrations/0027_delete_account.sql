-- 0027：退会（自分のアカウントを消す）
-- ・取引中（リクエスト中・承認後）のものがあると退会できない（相手が困るので）。'ongoing' を返す
-- ・それ以外なら、ログインの記録（auth.users）を消す。つながっているものは、決めてあるルールで一緒に消える
--   プロフィール・出品・いいね・コメント・探しています・お知らせ・メールの順番待ち・
--   終わった取引とそのメッセージ（相手の一覧からも消える）
--   ご意見（feedback）は、だれが送ったかだけ消して、中身は残る
-- ・写真（Storage）はデータベースの外にあるので、アプリ側（app/mypage/delete/actions.ts）で先に消す
-- 何度実行しても壊れないように書いてある。

create or replace function public.delete_my_account()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not logged in'; end if;
  if exists (
    select 1 from public.transactions
    where (buyer_id = v_me or seller_id = v_me) and status in ('requested', 'accepted')
  ) then
    return 'ongoing';
  end if;
  delete from auth.users where id = v_me;
  return 'ok';
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
