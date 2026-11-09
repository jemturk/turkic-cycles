// Emails a member who just replied Going to an upcoming event: the details, a link to
// the event, and add-to-calendar links with an .ics invite attached (email.ts,
// _shared/calendar.ts). The notify_rsvp_going trigger (migration 0071) calls this
// through pg_net when an RSVP becomes Going.
//
// It's a confirmation of the member's own action, like a booking confirmation, so it
// goes out whatever the notification settings say. Once per member and event: the
// event_rsvp_emails row claimed below means changing your reply and coming back to
// Going doesn't send it again.
//
// Deployed without JWT verification (Postgres calls it, not a signed-in user), so the
// payload is only trusted for the two ids: it only sends while the RSVP really is
// Going, was set in the last few minutes, and the event is still to come.
//
// Deploy with: supabase functions deploy send-rsvp-email --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2";
import { DEFAULT_LENGTH_MS, googleCalendarUrl, icsFile, outlookCalendarUrl } from "../_shared/calendar.ts";
import { SITE_URL } from "../_shared/emailLayout.ts";
import { goingEmail } from "./email.ts";

const RESEND_URL = "https://api.resend.com/emails";
const EMAIL_FROM = "Halka <hello@joinhalka.com>";
const FRESH_MS = 10 * 60 * 1000;
// Every circle so far is in US Eastern; events don't store a time zone (as in
// send-event-cancelled-push). The .ics and calendar links use UTC, so calendars get it
// right whatever this says.
const EVENT_TIME_ZONE = "America/New_York";
const DATE_LOCALE: Record<string, string> = { en: "en-US", tr: "tr-TR", de: "de-DE", ru: "ru-RU" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "Thursday, Nov 19, 12:00 – 3:00 PM", in the circle's time zone.
function whenText(locale: string, startsAt: Date, endsAt: Date | null): string {
  const format = new Intl.DateTimeFormat(DATE_LOCALE[locale] ?? "en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: EVENT_TIME_ZONE,
  });
  return endsAt ? format.formatRange(startsAt, endsAt) : format.format(startsAt);
}

function base64(text: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const eventId = payload?.event_id;
    const userId = payload?.user_id;
    if (!UUID.test(eventId) || !UUID.test(userId)) return new Response("ignored", { status: 200 });

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) {
      console.error("send-rsvp-email: RESEND_API_KEY isn't set; skipped");
      return new Response("no email key", { status: 200 });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const [{ data: rsvp }, { data: event }, { data: profile }] = await Promise.all([
      supabase.from("event_rsvps").select("status, updated_at").eq("event_id", eventId).eq("user_id", userId).maybeSingle(),
      supabase
        .from("circle_events")
        .select("id, title, description, location, starts_at, ends_at, circle_id, circles(name)")
        .eq("id", eventId)
        .maybeSingle(),
      supabase.from("profiles").select("app_locale").eq("id", userId).maybeSingle(),
    ]);
    if (!rsvp || rsvp.status !== "going") return new Response("not going", { status: 200 });
    if (Date.now() - new Date(rsvp.updated_at).getTime() > FRESH_MS) return new Response("stale", { status: 200 });
    if (!event || new Date(event.starts_at).getTime() <= Date.now()) return new Response("no upcoming event", { status: 200 });

    const { data: user } = await supabase.auth.admin.getUserById(userId);
    const email = user?.user?.email;
    // Sample members' addresses (…@turek-mock.invalid) can't receive mail.
    if (!email || email.endsWith(".invalid")) return new Response("no address", { status: 200 });

    // Claim it: a second call for the same member and event finds the row and stops.
    const { data: claimed } = await supabase
      .from("event_rsvp_emails")
      .upsert({ event_id: eventId, user_id: userId }, { onConflict: "event_id,user_id", ignoreDuplicates: true })
      .select("event_id");
    if (!claimed || claimed.length === 0) return new Response("already sent", { status: 200 });

    const locale = profile?.app_locale ?? "en";
    // circles(name) comes back as an object for a to-one join.
    const circle = event.circles as unknown as { name: string } | null;
    const circleName = circle?.name ?? "Halka";
    const startsAt = new Date(event.starts_at);
    const endsAt = event.ends_at ? new Date(event.ends_at) : null;
    const eventUrl = `${SITE_URL}/circles/${event.circle_id}/events/${event.id}`;
    const calendarEvent = {
      id: event.id,
      title: event.title,
      startsAt,
      endsAt: endsAt ?? new Date(startsAt.getTime() + DEFAULT_LENGTH_MS),
      location: event.location,
      description: [event.description?.trim(), `${circleName} · Halka`].filter(Boolean).join("\n\n"),
      url: eventUrl,
    };

    const { subject, html, text } = goingEmail({
      locale,
      eventTitle: event.title,
      circleName,
      when: whenText(locale, startsAt, endsAt),
      location: event.location,
      eventUrl,
      googleUrl: googleCalendarUrl(calendarEvent),
      outlookUrl: outlookCalendarUrl(calendarEvent),
    });

    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [email],
        subject,
        html,
        text,
        attachments: [{ filename: "event.ics", content: base64(icsFile(calendarEvent)), content_type: "text/calendar" }],
      }),
    });
    if (!response.ok) {
      console.error("send-rsvp-email: Resend rejected the email", response.status, await response.text());
      // Let a later Going try again.
      await supabase.from("event_rsvp_emails").delete().eq("event_id", eventId).eq("user_id", userId);
    }

    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("send-rsvp-email error", error);
    // Always 200: pg_net doesn't retry or read the response.
    return new Response("error", { status: 200 });
  }
});
