-- Email a member who replies Going to an upcoming event: the details and
-- add-to-calendar links (send-rsvp-email). After the reply, pg_net calls the function
-- with only the event's and member's ids -- the request goes out only if the reply
-- commits -- and the function reads the rest from the database.
--
-- event_rsvp_emails remembers who already had the email for which event, so changing
-- your reply and coming back to Going doesn't send it again. RLS on, no policies: no
-- app user can read or write it; only send-rsvp-email (service role) does. Rows go
-- with the event or the account.

create table public.event_rsvp_emails (
  event_id uuid not null references public.circle_events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

alter table public.event_rsvp_emails enable row level security;
revoke all on public.event_rsvp_emails from anon, authenticated;

create or replace function public.notify_rsvp_going()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status != 'going' or (tg_op = 'UPDATE' and old.status = 'going') then
    return new;
  end if;
  if exists (select 1 from public.event_rsvp_emails where event_id = new.event_id and user_id = new.user_id) then
    return new;
  end if;

  perform net.http_post(
    url := 'https://mpcfakrdgqzcofscnwvu.supabase.co/functions/v1/send-rsvp-email',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('event_id', new.event_id, 'user_id', new.user_id),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

revoke execute on function public.notify_rsvp_going() from public, anon, authenticated;

create trigger on_rsvp_going_send_email
  after insert or update of status on public.event_rsvps
  for each row execute function public.notify_rsvp_going();
