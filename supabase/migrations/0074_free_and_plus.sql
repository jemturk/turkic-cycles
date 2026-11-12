-- Free and Plus (store-submission discussion, Nov 2026): what each membership includes.
-- Premium stays a valid tier in the database (has_plus counts it) but nothing sells it.
--
--   1. plus_limits_on() -- the one switch. Off until Plus and the verification fee can be
--      bought; while it's off, Free gets everything Plus does, so nobody hits a limit
--      they can't pay to lift. likes_are_free() (0067) now follows it, for installed apps.
--   2. Hosting: a verified ID is enough. Free members run 1 circle, Plus up to 5 (5 for
--      everyone while the switch is off). Events: any verified owner or moderator.
--   3. Likes: 20 a day on Free (rolling 24 hours), unlimited on Plus.
--   4. Distance: Free sees up to 100 miles; "Anywhere" and further are Plus.
--   5. Verification: included with Plus, or a one-time fee (subscriptions.
--      verification_purchased, written by sync-subscription from RevenueCat). Every
--      check is recorded in verification_checks; after 3 failed checks, support.
--      create-verification-session and stripe-identity-webhook do the rest.

-- 1 -------------------------------------------------------------------------------
create or replace function public.plus_limits_on()
returns boolean
language sql
stable
as $$
  select false;
$$;

revoke execute on function public.plus_limits_on() from public, anon;
grant execute on function public.plus_limits_on() to authenticated, service_role;

create or replace function public.likes_are_free()
returns boolean
language sql
stable
as $$
  select not public.plus_limits_on();
$$;

-- Plus, or everyone while the limits are off. Only called from security-definer code.
create or replace function public.gets_plus(uid uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select not public.plus_limits_on() or public.has_plus(uid);
$$;

revoke execute on function public.gets_plus(uuid) from public, anon, authenticated;

-- 2 -------------------------------------------------------------------------------
-- Hosting needs a verified ID; how many circles you can run depends on Plus.
create or replace function public.can_host()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select auth.uid() is not null
    and exists (select 1 from public.verification_status where user_id = auth.uid() and status = 'verified');
$$;

-- The circles you own and how many you may: what the app shows before Create circle.
create or replace function public.my_circle_allowance()
returns table (owned int, max_circles int)
language sql
stable
security definer set search_path = public
as $$
  select
    (select count(*)::int from public.circle_members where user_id = auth.uid() and role = 'owner'),
    case when public.gets_plus(auth.uid()) then 5 else 1 end
  where auth.uid() is not null;
$$;

revoke execute on function public.my_circle_allowance() from public, anon;
grant execute on function public.my_circle_allowance() to authenticated;

-- 0064's create_circle, with the new rule and the circle count.
create or replace function public.create_circle(p_name text, p_description text, p_topic text, p_city text, p_state text, p_country text, p_latitude double precision, p_longitude double precision)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  new_id uuid;
  base_slug text;
  allowance record;
begin
  if not public.can_host() then
    raise exception 'Creating circles needs a verified ID.' using errcode = 'insufficient_privilege';
  end if;
  select * into allowance from public.my_circle_allowance();
  if allowance.owned >= allowance.max_circles then
    raise exception 'circle_limit' using errcode = 'insufficient_privilege',
      hint = 'You already run as many circles as your membership allows.';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'A circle needs a name.' using errcode = 'check_violation';
  end if;

  -- "Tampa Turkic Professionals" -> "tampa-turkic-professionals-3f9a1c": readable,
  -- and the random tail keeps it unique even for two circles with the same name.
  base_slug := trim(both '-' from lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g')));
  if base_slug = '' then base_slug := 'circle'; end if;

  insert into public.circles (name, slug, description, topic, city, state, country, latitude, longitude)
  values (
    trim(p_name),
    base_slug || '-' || substr(md5(random()::text || clock_timestamp()::text), 1, 6),
    nullif(trim(p_description), ''),
    p_topic,
    nullif(trim(p_city), ''),
    nullif(trim(p_state), ''),
    nullif(trim(p_country), ''),
    p_latitude,
    p_longitude
  )
  returning id into new_id;

  -- Runs as the function owner, so it isn't bound by the member-only join policy.
  insert into public.circle_members (circle_id, user_id, role) values (new_id, auth.uid(), 'owner');

  return new_id;
end;
$function$;

-- 3 -------------------------------------------------------------------------------
-- Likes in the last 24 hours (an undone like gives it back: the row is gone).
create or replace function public.likes_left_today()
returns int
language sql
stable
security definer set search_path = public
as $$
  select case
    when public.gets_plus(auth.uid()) then null
    else greatest(0, 20 - (
      select count(*)::int from public.swipes
      where actor_id = auth.uid() and action = 'like' and updated_at > now() - interval '24 hours'
    ))
  end
  where auth.uid() is not null;
$$;

revoke execute on function public.likes_left_today() from public, anon;
grant execute on function public.likes_left_today() to authenticated;

-- A new like (or a pass or save turned into one) past the day's 20 is refused. Only
-- for people using the app: seeding and admin work as the service role are untouched.
create or replace function public.enforce_daily_likes()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.action <> 'like' or (tg_op = 'UPDATE' and old.action = 'like') or auth.uid() is null then
    return new;
  end if;
  if public.likes_left_today() = 0 then
    raise exception 'daily_like_limit' using errcode = 'check_violation',
      hint = 'You''ve used today''s likes. More tomorrow, or unlimited with Plus.';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_daily_likes() from public, anon;

create trigger swipes_daily_like_limit
  before insert or update on public.swipes
  for each row execute function public.enforce_daily_likes();

-- 4 -------------------------------------------------------------------------------
-- 0059's version, with Free's 100-mile cap on each side's distance.
create or replace function public.passes_discover_filters(viewer uuid, target uuid)
returns boolean
language sql
security definer set search_path = public
stable
as $$
  with people as (
    select
      p.id,
      case when coalesce(cardinality(mp.languages), 0) > 0 then mp.languages else p.languages end as wanted_languages,
      p.languages,
      extract(year from age(p.birthdate))::int as age,
      mp.age_min,
      mp.age_max,
      case
        when public.gets_plus(p.id) then mp.max_distance_miles
        else least(coalesce(mp.max_distance_miles, 100), 100)
      end as max_distance_miles,
      pl.latitude,
      pl.longitude
    from public.profiles p
    left join public.matching_preferences mp on mp.user_id = p.id
    left join public.profile_locations pl on pl.user_id = p.id
    where p.id in (viewer, target)
  ),
  v as (select * from people where id = viewer),
  t as (select * from people where id = target)
  select
    exists (
      select 1
      from public.user_connection_types a
      join public.user_connection_types b on b.connection_type = a.connection_type
      where a.user_id = viewer and b.user_id = target
    )
    and (select t.languages && v.wanted_languages and v.languages && t.wanted_languages from v, t)
    and (select
           (t.age is null or ((v.age_min is null or t.age >= v.age_min) and (v.age_max is null or t.age <= v.age_max)))
           and (v.age is null or ((t.age_min is null or v.age >= t.age_min) and (t.age_max is null or v.age <= t.age_max)))
         from v, t)
    and (select
           v.latitude is null or t.latitude is null
           or (
             (v.max_distance_miles is null or public.miles_between(v.latitude, v.longitude, t.latitude, t.longitude) <= v.max_distance_miles)
             and (t.max_distance_miles is null or public.miles_between(v.latitude, v.longitude, t.latitude, t.longitude) <= t.max_distance_miles)
           )
         from v, t)
    and not exists (
      select 1 from public.reports r
      where (r.reporter_id = viewer and r.reported_user_id = target)
         or (r.reporter_id = target and r.reported_user_id = viewer)
    );
$$;

-- 5 -------------------------------------------------------------------------------
-- The one-time verification fee, from RevenueCat (sync-subscription). Server-written,
-- like the rest of subscriptions.
alter table public.subscriptions
  add column verification_purchased boolean not null default false;

-- Every Stripe Identity check started: how it was paid for, and how it ended
-- (stripe-identity-webhook). Written only by those two functions; members read their own,
-- so the app can say how many tries are left.
create table public.verification_checks (
  session_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  paid_with text not null check (paid_with in ('plus', 'fee', 'free')),
  outcome text check (outcome in ('verified', 'failed', 'pending', 'unverified')),
  created_at timestamptz not null default now()
);

create index verification_checks_user_id_idx on public.verification_checks (user_id);

alter table public.verification_checks enable row level security;

create policy "own verification checks are readable"
  on public.verification_checks for select
  to authenticated
  using (auth.uid() = user_id);
