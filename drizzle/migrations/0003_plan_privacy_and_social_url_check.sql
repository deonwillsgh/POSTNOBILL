create or replace function public.my_plan()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select plan from public.subscriptions where user_id = auth.uid()), 'free')
$$;
revoke execute on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated, service_role;

drop policy if exists "owner stats within plan" on public.daily_stats;
create policy "owner stats within plan" on public.daily_stats for select to authenticated
  using (public.owns_profile(profile_id) and day >= current_date - public.plan_days((select public.my_plan())));

revoke execute on function public.plan_of(uuid) from public, anon, authenticated;
grant execute on function public.plan_of(uuid) to service_role;

revoke execute on function public.owner_analytics(uuid, integer) from public, anon;
grant execute on function public.owner_analytics(uuid, integer) to authenticated, service_role;
revoke execute on function public.link_click_counts(uuid) from public, anon;
grant execute on function public.link_click_counts(uuid) to authenticated, service_role;

alter table public.social_icons add constraint social_icons_url_scheme check (url ~* '^(https?://|mailto:|tel:)');