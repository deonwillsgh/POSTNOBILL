DROP POLICY IF EXISTS "read reserved" ON public.reserved_usernames;
REVOKE SELECT ON public.reserved_usernames FROM anon, authenticated;