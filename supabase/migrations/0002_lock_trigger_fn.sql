-- The sign-up trigger function should only run from the auth.users trigger, never through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
