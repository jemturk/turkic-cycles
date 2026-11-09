// "Add to calendar" for an event: an .ics invite (Apple Calendar, Outlook, and most
// others open it) and links that prefill a new event in Google Calendar and
// Outlook.com. When the event is cancelled, the same invite with `cancelled` set: same
// UID, a higher SEQUENCE and STATUS:CANCELLED, which marks the entry an earlier invite
// made as cancelled (or removes it). Still METHOD:PUBLISH -- METHOD:CANCEL is for
// invites with an organizer and attendees, which these aren't. Times go out in UTC, so
// every calendar shows them in its own time zone. Plain TypeScript with no Deno or app
// imports, so the app's Jest tests can use it (src/lib/calendar.test.ts).

export type CalendarEvent = {
  id: string; // the event's id: a calendar that imports it twice updates one entry
  title: string;
  startsAt: Date;
  endsAt: Date;
  location: string | null;
  description: string; // plain text
  url: string;
};

// Events without an end time: assume two hours.
export const DEFAULT_LENGTH_MS = 2 * 60 * 60 * 1000;

// 20261119T170000Z
const utcStamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// RFC 5545 text: backslash, semicolon, comma and newlines escaped.
const icsText = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Lines longer than 75 octets continue on the next line after a space. Cut by bytes,
// never inside a character (titles can be Turkish or Russian).
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function icsFile(event: CalendarEvent, { cancelled = false, now = new Date() }: { cancelled?: boolean; now?: Date } = {}): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Halka//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@joinhalka.com`,
    `SEQUENCE:${cancelled ? 1 : 0}`,
    ...(cancelled ? ["STATUS:CANCELLED"] : []),
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${utcStamp(event.startsAt)}`,
    `DTEND:${utcStamp(event.endsAt)}`,
    `SUMMARY:${icsText(event.title)}`,
    ...(event.location ? [`LOCATION:${icsText(event.location)}`] : []),
    `DESCRIPTION:${icsText(`${event.description}\n\n${event.url}`)}`,
    `URL:${event.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${utcStamp(event.startsAt)}/${utcStamp(event.endsAt)}`,
    details: `${event.description}\n\n${event.url}`,
    ...(event.location ? { location: event.location } : {}),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function outlookCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title,
    startdt: event.startsAt.toISOString(),
    enddt: event.endsAt.toISOString(),
    body: `${event.description}\n\n${event.url}`,
    ...(event.location ? { location: event.location } : {}),
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
}
