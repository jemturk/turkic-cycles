-- A cancelled event also reaches the calendars it was added to. Whoever had the Going
-- email (0071) may have the event in their calendar, so they get the cancellation by
-- email too, whatever their settings, with a cancelled copy of the calendar invite.
--
-- The notice keeps who had that email (calendar_recipients) -- event_rsvp_emails rows go
-- with the event -- and the event's id and end, which the invite needs. Only people who
-- had the email are added: someone who changed their reply to Not going since still
-- gets it, as they may still have the entry. As in 0070, never the person deleting.

alter table public.event_cancellation_notices
  add column event_id uuid,
  add column ends_at timestamptz,
  add column calendar_recipients uuid[] not null default '{}';

create or replace function public.queue_event_cancellation(p_event_id uuid, p_kind text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  notice_id uuid;
  replied uuid[];
  calendared uuid[];
begin
  select coalesce(array_agg(r.user_id), '{}') into replied
  from public.event_rsvps r
  where r.event_id = p_event_id
    and r.status in ('going', 'interested')
    and r.user_id is distinct from auth.uid();

  select coalesce(array_agg(s.user_id), '{}') into calendared
  from public.event_rsvp_emails s
  where s.event_id = p_event_id
    and s.user_id is distinct from auth.uid();

  if cardinality(replied) = 0 and cardinality(calendared) = 0 then
    return;
  end if;

  insert into public.event_cancellation_notices
    (kind, event_id, event_title, starts_at, ends_at, circle_id, circle_name, recipients, calendar_recipients)
  select p_kind, e.id, e.title, e.starts_at, e.ends_at, c.id, c.name, replied, calendared
  from public.circle_events e
  join public.circles c on c.id = e.circle_id
  where e.id = p_event_id
    and e.starts_at > now()
  returning id into notice_id;

  if notice_id is not null then
    perform net.http_post(
      url := 'https://mpcfakrdgqzcofscnwvu.supabase.co/functions/v1/send-event-cancelled-push',
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := jsonb_build_object('notice_id', notice_id),
      timeout_milliseconds := 5000
    );
  end if;
end;
$$;

revoke execute on function public.queue_event_cancellation(uuid, text) from public, anon, authenticated;
