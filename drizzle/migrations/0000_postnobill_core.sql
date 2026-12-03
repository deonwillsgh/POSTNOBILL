
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

create table public.subscriptions (
  user_id uuid primary key,
  plan text not null default 'free' check (plan in ('free','starter','pro','premium')),
  created_at timestamptz not null default now()
);
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy "own subscription" on public.subscriptions for select to authenticated using (user_id = auth.uid());

create or replace function public.plan_of(_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce((select plan from public.subscriptions where user_id = _user), 'free')
$$;
create or replace function public.plan_days(_plan text) returns int language sql immutable set search_path = public as $$
  select case _plan when 'free' then 28 when 'starter' then 90 when 'pro' then 365 else 730 end
$$;

create table public.reserved_usernames (name text primary key);
grant select on public.reserved_usernames to anon, authenticated;
grant all on public.reserved_usernames to service_role;
alter table public.reserved_usernames enable row level security;
create policy "read reserved" on public.reserved_usernames for select to anon, authenticated using (true);
insert into public.reserved_usernames(name) values
('admin'),('api'),('login'),('signup'),('register'),('settings'),('analytics'),('pricing'),('help'),('support'),('about'),('blog'),('terms'),('privacy'),('www'),('mail'),('billing'),('dashboard'),('onboarding'),('l'),('go');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text check (char_length(display_name) <= 60),
  bio text check (char_length(bio) <= 160),
  avatar_path text,
  social_placement text not null default 'top' check (social_placement in ('top','bottom')),
  is_private boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (
    username ~ '^[a-z0-9._]{2,30}$'
    and username !~ '^[._]' and username !~ '[._]$'
    and position('..' in username) = 0)
);
create index on public.profiles(user_id);
grant select on public.profiles to anon;
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "public profiles readable" on public.profiles for select to anon, authenticated using (not is_private or user_id = auth.uid());
create policy "owner insert" on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy "owner update" on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner delete" on public.profiles for delete to authenticated using (user_id = auth.uid());
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.reject_reserved() returns trigger language plpgsql set search_path = public as $$
begin
  new.username := lower(new.username);
  if exists (select 1 from public.reserved_usernames where name = new.username) then
    raise exception 'This username is reserved' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger profiles_reserved before insert or update of username on public.profiles for each row execute function public.reject_reserved();

create or replace function public.owns_profile(_profile uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = _profile and user_id = auth.uid())
$$;
create or replace function public.profile_is_public(_profile uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = _profile and not is_private)
$$;

create or replace function public.username_status(_name text) returns text language plpgsql stable security definer set search_path = public as $$
declare n text := lower(trim(_name));
begin
  if n !~ '^[a-z0-9._]{2,30}$' or n ~ '^[._]' or n ~ '[._]$' or position('..' in n) > 0 then return 'invalid'; end if;
  if exists (select 1 from public.reserved_usernames where name = n) then return 'taken'; end if;
  if exists (select 1 from public.profiles where username = n) then return 'taken'; end if;
  return 'available';
end $$;
grant execute on function public.username_status(text) to anon, authenticated;

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  preset text not null default 'dusk' check (preset in ('dusk','navy','paper','mint','coral','night')),
  button_fill text not null default 'fill' check (button_fill in ('fill','outline','hard','soft')),
  button_shape text not null default 'pill' check (button_shape in ('square','rounded','pill')),
  hide_branding boolean not null default false,
  updated_at timestamptz not null default now()
);
grant select on public.themes to anon;
grant select, insert, update on public.themes to authenticated;
grant all on public.themes to service_role;
alter table public.themes enable row level security;
create policy "public themes" on public.themes for select to anon, authenticated using (public.profile_is_public(profile_id) or public.owns_profile(profile_id));
create policy "owner insert themes" on public.themes for insert to authenticated with check (public.owns_profile(profile_id));
create policy "owner update themes" on public.themes for update to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));

create or replace function public.enforce_theme_plan() returns trigger language plpgsql security definer set search_path = public as $$
declare p text;
begin
  select public.plan_of(user_id) into p from public.profiles where id = new.profile_id;
  if new.preset in ('coral','night') and p = 'free' then
    raise exception 'This theme needs a Pro plan' using errcode = '42501';
  end if;
  if new.hide_branding and p = 'free' then new.hide_branding := false; end if;
  new.updated_at := now();
  return new;
end $$;
create trigger themes_plan before insert or update on public.themes for each row execute function public.enforce_theme_plan();

create or replace function public.create_default_theme() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.themes(profile_id) values (new.id) on conflict do nothing; return new; end $$;
create trigger profiles_default_theme after insert on public.profiles for each row execute function public.create_default_theme();

create table public.links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'link' check (kind in ('link','header')),
  title text not null check (char_length(title) between 1 and 100),
  url text check (url is null or url ~ '^https?://'),
  position int not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint link_needs_url check (kind = 'header' or url is not null),
  constraint links_position_unique unique (profile_id, position) deferrable initially deferred
);
grant select on public.links to anon;
grant select, insert, update, delete on public.links to authenticated;
grant all on public.links to service_role;
alter table public.links enable row level security;
create policy "public links" on public.links for select to anon, authenticated using ((is_enabled and public.profile_is_public(profile_id)) or public.owns_profile(profile_id));
create policy "owner insert links" on public.links for insert to authenticated with check (public.owns_profile(profile_id));
create policy "owner update links" on public.links for update to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "owner delete links" on public.links for delete to authenticated using (public.owns_profile(profile_id));
create trigger links_touch before update on public.links for each row execute function public.touch_updated_at();

create or replace function public.reorder_links(_profile_id uuid, _ids uuid[]) returns void language plpgsql security invoker set search_path = public as $$
begin
  if not public.owns_profile(_profile_id) then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.links l set position = t.ord - 1
  from unnest(_ids) with ordinality as t(id, ord)
  where l.id = t.id and l.profile_id = _profile_id;
end $$;
grant execute on function public.reorder_links(uuid, uuid[]) to authenticated;

create table public.social_icons (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null,
  url text not null,
  position int not null default 0,
  placement text not null default 'top' check (placement in ('top','bottom')),
  unique (profile_id, platform)
);
grant select on public.social_icons to anon;
grant select, insert, update, delete on public.social_icons to authenticated;
grant all on public.social_icons to service_role;
alter table public.social_icons enable row level security;
create policy "public socials" on public.social_icons for select to anon, authenticated using (public.profile_is_public(profile_id) or public.owns_profile(profile_id));
create policy "owner insert socials" on public.social_icons for insert to authenticated with check (public.owns_profile(profile_id));
create policy "owner update socials" on public.social_icons for update to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "owner delete socials" on public.social_icons for delete to authenticated using (public.owns_profile(profile_id));

create table public.events (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  link_id uuid references public.links(id) on delete set null,
  type text not null check (type in ('view','click')),
  occurred_at timestamptz not null default now(),
  visitor_hash text not null,
  referrer_host text,
  country text,
  device text,
  is_bot boolean not null default false
);
create index on public.events(profile_id, occurred_at);
grant all on public.events to service_role;
alter table public.events enable row level security;

create table public.daily_salts (day date primary key, salt text not null default encode(extensions.gen_random_bytes(32),'hex'));
grant all on public.daily_salts to service_role;
alter table public.daily_salts enable row level security;

create table public.rate_buckets (bucket text primary key, hits int not null default 0, window_start timestamptz not null default now());
grant all on public.rate_buckets to service_role;
alter table public.rate_buckets enable row level security;

create or replace function public.hit_rate_limit(_bucket text, _max int) returns boolean language plpgsql security definer set search_path = public as $$
declare h int;
begin
  insert into public.rate_buckets(bucket, hits, window_start) values (_bucket, 1, now())
  on conflict (bucket) do update set
    hits = case when rate_buckets.window_start < now() - interval '1 minute' then 1 else rate_buckets.hits + 1 end,
    window_start = case when rate_buckets.window_start < now() - interval '1 minute' then now() else rate_buckets.window_start end
  returning hits into h;
  delete from public.rate_buckets where window_start < now() - interval '10 minutes';
  return h <= _max;
end $$;
revoke execute on function public.hit_rate_limit(text,int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text,int) to service_role;

create or replace function public.salt_for_today() returns text language plpgsql security definer set search_path = public as $$
declare s text;
begin
  insert into public.daily_salts(day) values (current_date) on conflict do nothing;
  delete from public.daily_salts where day < current_date - 2;
  select salt into s from public.daily_salts where day = current_date;
  return s;
end $$;
revoke execute on function public.salt_for_today() from public, anon, authenticated;
grant execute on function public.salt_for_today() to service_role;

create table public.daily_stats (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  link_id uuid references public.links(id) on delete cascade,
  day date not null,
  views int not null default 0,
  unique_views int not null default 0,
  clicks int not null default 0,
  unique_clicks int not null default 0
);
create index on public.daily_stats(profile_id, day);
grant select on public.daily_stats to authenticated;
grant all on public.daily_stats to service_role;
alter table public.daily_stats enable row level security;
create policy "owner stats within plan" on public.daily_stats for select to authenticated using (
  public.owns_profile(profile_id) and day >= current_date - public.plan_days(public.plan_of(auth.uid())));

create or replace function public.rollup_day(_day date, _profile uuid default null) returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.daily_stats where day = _day and (_profile is null or profile_id = _profile);
  insert into public.daily_stats(profile_id, link_id, day, views, unique_views, clicks, unique_clicks)
  select profile_id, link_id, _day,
    count(*) filter (where type='view'), count(distinct visitor_hash) filter (where type='view'),
    count(*) filter (where type='click'), count(distinct visitor_hash) filter (where type='click')
  from public.events
  where occurred_at >= _day and occurred_at < _day + 1 and not is_bot
    and (_profile is null or profile_id = _profile)
  group by profile_id, link_id;
end $$;
revoke execute on function public.rollup_day(date, uuid) from public, anon, authenticated;
grant execute on function public.rollup_day(date, uuid) to service_role;

create or replace function public.owner_analytics(_profile uuid, _days int) returns jsonb language plpgsql security definer set search_path = public as $$
declare d int; owner uuid; since date; result jsonb;
begin
  select user_id into owner from public.profiles where id = _profile;
  if owner is null or owner <> auth.uid() then raise exception 'Not allowed' using errcode='42501'; end if;
  d := least(greatest(_days,1), public.plan_days(public.plan_of(owner)));
  since := current_date - (d - 1);
  perform public.rollup_day(current_date, _profile);
  perform public.rollup_day(current_date - 1, _profile);
  select jsonb_build_object(
    'days', d,
    'series', coalesce((select jsonb_agg(jsonb_build_object('day', g::date, 'views', coalesce(s.v,0), 'clicks', coalesce(s.c,0)) order by g)
       from generate_series(since::timestamp, current_date::timestamp, interval '1 day') g
       left join (select day, sum(views) v, sum(clicks) c from public.daily_stats where profile_id=_profile and day >= since group by day) s on s.day = g::date), '[]'::jsonb),
    'views', (select coalesce(sum(views),0) from public.daily_stats where profile_id=_profile and day >= since),
    'clicks', (select coalesce(sum(clicks),0) from public.daily_stats where profile_id=_profile and day >= since),
    'unique_visitors', (select count(distinct visitor_hash) from public.events where profile_id=_profile and not is_bot and occurred_at >= since and type='view'),
    'top_links', coalesce((select jsonb_agg(t) from (
        select l.id, l.title, l.url, coalesce(sum(s.clicks),0)::int clicks, coalesce(sum(s.unique_clicks),0)::int unique_clicks
        from public.links l left join public.daily_stats s on s.link_id = l.id and s.day >= since
        where l.profile_id=_profile and l.kind='link' group by l.id order by 4 desc limit 10) t), '[]'::jsonb)
  ) into result;
  return result;
end $$;
grant execute on function public.owner_analytics(uuid,int) to authenticated;

create or replace function public.link_click_counts(_profile uuid) returns table(link_id uuid, clicks bigint) language sql stable security definer set search_path = public as $$
  select s.link_id, sum(s.clicks) from public.daily_stats s
  where s.profile_id = _profile and s.link_id is not null and public.owns_profile(_profile)
    and s.day >= current_date - public.plan_days(public.plan_of(auth.uid()))
  group by s.link_id
$$;
grant execute on function public.link_click_counts(uuid) to authenticated;

create policy "avatar owner read" on storage.objects for select to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar owner insert" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar owner update" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar owner delete" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
