import { googleCalendarUrl, icsFile, outlookCalendarUrl } from "../../supabase/functions/_shared/calendar";

const event = {
  id: "3f1c2a4e-0000-4000-8000-000000000001",
  title: "Çay, simit; and chat",
  startsAt: new Date("2026-11-19T17:00:00Z"),
  endsAt: new Date("2026-11-19T19:30:00Z"),
  location: "Apex Community Park, Apex, NC",
  description: "Bring a blanket.\nKids welcome.",
  url: "https://joinhalka.com/circles/c1/events/e1",
};

describe("icsFile", () => {
  const ics = icsFile(event, { now: new Date("2026-11-08T12:00:00Z") });
  const unfolded = ics.replace(/\r\n /g, "");

  it("is one event with CRLF line endings", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
    expect(unfolded.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });

  it("writes the times in UTC and a stable id", () => {
    expect(unfolded).toContain("DTSTART:20261119T170000Z");
    expect(unfolded).toContain("DTEND:20261119T193000Z");
    expect(unfolded).toContain("DTSTAMP:20261108T120000Z");
    expect(unfolded).toContain(`UID:${event.id}@joinhalka.com`);
  });

  it("escapes commas, semicolons and newlines", () => {
    expect(unfolded).toContain("SUMMARY:Çay\\, simit\\; and chat");
    expect(unfolded).toContain("LOCATION:Apex Community Park\\, Apex\\, NC");
    expect(unfolded).toContain("DESCRIPTION:Bring a blanket.\\nKids welcome.\\n\\nhttps://joinhalka.com/circles/c1/events/e1");
  });

  it("folds long lines at 75 bytes without splitting a character", () => {
    const long = icsFile({ ...event, title: "Встреча ".repeat(20) });
    const encoder = new TextEncoder();
    for (const line of long.split("\r\n")) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
      expect(line).not.toContain("�");
    }
    expect(long.replace(/\r\n /g, "")).toContain(`SUMMARY:${"Встреча ".repeat(20)}`);
  });

  it("marks a cancelled copy with the same UID and a higher SEQUENCE", () => {
    expect(unfolded).toContain("SEQUENCE:0");
    expect(unfolded).not.toContain("STATUS:CANCELLED");
    const cancelled = icsFile(event, { cancelled: true }).replace(/\r\n /g, "");
    expect(cancelled).toContain(`UID:${event.id}@joinhalka.com`);
    expect(cancelled).toContain("SEQUENCE:1");
    expect(cancelled).toContain("STATUS:CANCELLED");
    expect(cancelled).toContain("METHOD:PUBLISH");
  });

  it("leaves out LOCATION when there's none", () => {
    expect(icsFile({ ...event, location: null })).not.toContain("LOCATION:");
  });
});

describe("calendar links", () => {
  it("prefills Google Calendar", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe(event.title);
    expect(url.searchParams.get("dates")).toBe("20261119T170000Z/20261119T193000Z");
    expect(url.searchParams.get("location")).toBe(event.location);
  });

  it("prefills Outlook", () => {
    const url = new URL(outlookCalendarUrl(event));
    expect(url.searchParams.get("subject")).toBe(event.title);
    expect(url.searchParams.get("startdt")).toBe("2026-11-19T17:00:00.000Z");
    expect(url.searchParams.get("enddt")).toBe("2026-11-19T19:30:00.000Z");
  });
});
