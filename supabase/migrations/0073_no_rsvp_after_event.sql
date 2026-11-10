-- No replies to an event that's over: its end, or two hours after the start when it
-- has none (the app's rule, and the calendar invites' length). The event page already
-- hides the RSVP chips then; this stops a direct API call too. Only for people using
-- the app (auth.uid() set): seeding and admin work as the service role are untouched.
create or replace function public.reject_rsvp_after_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is not null and exists (
    select 1 from public.circle_events e
    where e.id = new.event_id
      and coalesce(e.ends_at, e.starts_at + interval '2 hours') < now()
  ) then
    raise exception 'This event has ended' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.reject_rsvp_after_event() from public, anon;

create trigger event_rsvps_not_after_event
  before insert or update on public.event_rsvps
  for each row execute function public.reject_rsvp_after_event();
