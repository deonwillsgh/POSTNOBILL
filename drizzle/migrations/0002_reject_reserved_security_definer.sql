CREATE OR REPLACE FUNCTION public.reject_reserved()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  new.username := lower(new.username);
  if exists (select 1 from public.reserved_usernames where name = new.username) then
    raise exception 'This username is reserved' using errcode = '23514';
  end if;
  return new;
end $function$;

ALTER TABLE public.reserved_usernames ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reserved_usernames FROM anon, authenticated;