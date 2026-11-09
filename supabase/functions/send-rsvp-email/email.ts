// The "You're going" email (send-rsvp-email): the event's details, a button to open it,
// and add-to-calendar links, with the .ics invite attached by index.ts. The frame is
// _shared/emailLayout.ts.

import { buttons, details, emailPage, escapeHtml, fill, label, paragraph } from "../_shared/emailLayout.ts";

type Copy = {
  subject: string;
  intro: string;
  when: string;
  where: string;
  open: string;
  addToCalendar: string;
  other: string;
  note: string;
};

// {event} and {circle} are filled in (and HTML-escaped) per email.
const COPY: Record<string, Copy> = {
  en: {
    subject: "You're going to {event}",
    intro: "See you there! Here are the details for {event} with {circle}.",
    when: "When",
    where: "Where",
    open: "Open the event",
    addToCalendar: "Add it to your calendar",
    other: "Apple Calendar or another app: open the invite attached to this email.",
    note: "You're getting this because you replied Going in Halka. If your plans change, update your reply on the event's page.",
  },
  tr: {
    subject: "{event} etkinliğine katılıyorsun",
    intro: "Orada görüşürüz! {circle} çemberinin {event} etkinliğinin ayrıntıları burada.",
    when: "Ne zaman",
    where: "Nerede",
    open: "Etkinliği aç",
    addToCalendar: "Takvimine ekle",
    other: "Apple Takvim veya başka bir uygulama: bu e-postadaki davet dosyasını aç.",
    note: "Bu e-postayı Halka'da Katılıyorum yanıtını verdiğin için alıyorsun. Planların değişirse etkinlik sayfasından yanıtını güncelle.",
  },
  de: {
    subject: "Du bist bei {event} dabei",
    intro: "Bis dann! Hier sind die Details zu {event} von {circle}.",
    when: "Wann",
    where: "Wo",
    open: "Event öffnen",
    addToCalendar: "In deinen Kalender",
    other: "Apple Kalender oder eine andere App: Öffne die angehängte Einladung.",
    note: "Du bekommst diese E-Mail, weil du in Halka mit „Ich komme“ geantwortet hast. Wenn sich deine Pläne ändern, passe deine Antwort auf der Seite des Events an.",
  },
  ru: {
    subject: "Вы идёте на «{event}»",
    intro: "До встречи! Вот подробности события «{event}» круга «{circle}».",
    when: "Когда",
    where: "Где",
    open: "Открыть событие",
    addToCalendar: "Добавить в календарь",
    other: "Apple Календарь или другое приложение: откройте приглашение во вложении.",
    note: "Вы получили это письмо, потому что ответили «Пойду» в Halka. Если планы изменятся, поменяйте ответ на странице события.",
  },
};

export const subjectFor = (locale: string, eventTitle: string) =>
  fill((COPY[locale] ?? COPY.en).subject, { event: eventTitle });

export function goingEmail({
  locale,
  eventTitle,
  circleName,
  when,
  location,
  eventUrl,
  googleUrl,
  outlookUrl,
}: {
  locale: string;
  eventTitle: string;
  circleName: string;
  when: string;
  location: string | null;
  eventUrl: string;
  googleUrl: string;
  outlookUrl: string;
}): { subject: string; html: string; text: string } {
  const copy = COPY[locale] ?? COPY.en;
  const subject = subjectFor(locale, eventTitle);
  const plain = { event: eventTitle, circle: circleName };
  const safe = { event: `<strong>${escapeHtml(eventTitle)}</strong>`, circle: escapeHtml(circleName) };

  const html = emailPage({
    locale,
    subject,
    preheader: fill(copy.intro, plain),
    body:
      paragraph(fill(copy.intro, safe)) +
      details([
        { label: copy.when, html: escapeHtml(when) },
        ...(location ? [{ label: copy.where, html: escapeHtml(location) }] : []),
      ]) +
      buttons([{ label: copy.open, url: eventUrl }]) +
      label(copy.addToCalendar) +
      buttons([
        { label: "Google Calendar", url: googleUrl, secondary: true },
        { label: "Outlook", url: outlookUrl, secondary: true },
      ]) +
      `<p style="margin:2px 0 0;font-size:13px;line-height:20px;color:#8A7C76;font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">${escapeHtml(copy.other)}</p>`,
    note: copy.note,
  });

  const text = [
    subject,
    "",
    fill(copy.intro, plain),
    "",
    `${copy.when}: ${when}`,
    ...(location ? [`${copy.where}: ${location}`] : []),
    "",
    `${copy.open}: ${eventUrl}`,
    "",
    `${copy.addToCalendar}:`,
    `Google Calendar: ${googleUrl}`,
    `Outlook: ${outlookUrl}`,
    copy.other,
    "",
    copy.note,
    "",
    "Halka · joinhalka.com",
  ].join("\n");
  return { subject, html, text };
}
