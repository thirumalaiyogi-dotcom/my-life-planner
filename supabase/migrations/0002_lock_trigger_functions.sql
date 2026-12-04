-- Trigger functions must not be callable through the public API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_flags() from public, anon, authenticated;
