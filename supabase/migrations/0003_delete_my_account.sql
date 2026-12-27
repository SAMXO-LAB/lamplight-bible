-- Lets people delete their own account from the phone app, which Apple and Google both ask for.
-- Everything personal goes with it: those tables refer to auth.users with "on delete cascade".
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
