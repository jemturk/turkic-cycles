// The cancellation email (send-event-cancelled-push), for people a push couldn't reach,
// anyone with Email notifications on, and anyone who had the Going email (they may have
// the event in their calendar: index.ts attaches a cancelled copy of the invite, and
// the email says to delete the entry). The frame is _shared/emailLayout.ts.

import { buttons, emailPage, escapeHtml, fill, paragraph, SITE_URL } from "../_shared/emailLayout.ts";

export type Kind = "event" | "circle";
// Why this email came: a push couldn't reach them, they had the Going email (and so
// maybe a calendar entry), or they asked for emails.
export type Reason = "unreached" | "calendar" | "optedIn";

type Copy = {
  intro: Record<Kind, string>;
  why: string;
  button: Record<Kind, string>;
  calendar: string;
  // Put before the title in the cancelled calendar entry.
  cancelledPrefix: string;
  note: Record<Reason, string>;
};

// {event}, {circle} and {when} are filled in (and HTML-escaped) per email.
const COPY: Record<string, Copy> = {
  en: {
    intro: {
      event: "{circle} has cancelled {event}, which was planned for {when}.",
      circle: "{circle} has closed, so {event}, planned for {when}, won't go ahead.",
    },
    why: "You're getting this because you replied Going or Interested. Nothing else changes for you.",
    button: { event: "Open the circle", circle: "See other circles" },
    calendar:
      "If you added it to your calendar, you can delete it now. Apple Calendar or Outlook: open the attached file and it's marked as cancelled.",
    cancelledPrefix: "Cancelled: ",
    note: {
      unreached: "We emailed you because a notification couldn't reach you.",
      calendar: "We emailed you because you had this event's details by email, for your calendar.",
      optedIn: "You get emails like this because Email notifications is on in Halka's settings.",
    },
  },
  tr: {
    intro: {
      event: "{circle}, {when} için planlanan {event} etkinliğini iptal etti.",
      circle: "{circle} kapandı, bu yüzden {when} için planlanan {event} yapılmayacak.",
    },
    why: "Bu e-postayı, Katılıyorum veya İlgileniyorum yanıtını verdiğin için alıyorsun. Senin için başka bir şey değişmiyor.",
    button: { event: "Çembere git", circle: "Diğer çemberleri gör" },
    calendar:
      "Takvimine eklediysen şimdi silebilirsin. Apple Takvim veya Outlook: ekteki dosyayı açınca iptal olarak işaretlenir.",
    cancelledPrefix: "İptal: ",
    note: {
      unreached: "Bildirim sana ulaşamadığı için e-posta gönderdik.",
      calendar: "Bu etkinliğin ayrıntılarını takvimin için e-postayla aldığın için sana yazdık.",
      optedIn: "Halka ayarlarında E-posta bildirimleri açık olduğu için bu tür e-postaları alıyorsun.",
    },
  },
  de: {
    intro: {
      event: "{circle} hat {event} abgesagt, geplant für {when}.",
      circle: "{circle} wurde geschlossen, daher findet {event} am {when} nicht statt.",
    },
    why: "Du bekommst diese E-Mail, weil du mit „Ich komme“ oder „Interessiert“ geantwortet hast. Sonst ändert sich für dich nichts.",
    button: { event: "Zum Kreis", circle: "Andere Kreise ansehen" },
    calendar:
      "Wenn du es in deinen Kalender eingetragen hast, kannst du den Eintrag jetzt löschen. Apple Kalender oder Outlook: Öffne die angehängte Datei, dann wird es als abgesagt markiert.",
    cancelledPrefix: "Abgesagt: ",
    note: {
      unreached: "Wir schreiben dir per E-Mail, weil dich keine Benachrichtigung erreicht hat.",
      calendar: "Wir schreiben dir, weil du die Details dieses Events für deinen Kalender per E-Mail bekommen hast.",
      optedIn: "Du bekommst solche E-Mails, weil E-Mail-Benachrichtigungen in den Halka-Einstellungen an sind.",
    },
  },
  ru: {
    intro: {
      event: "Круг «{circle}» отменил событие «{event}», запланированное на {when}.",
      circle: "Круг «{circle}» закрыт, поэтому «{event}» ({when}) не состоится.",
    },
    why: "Вы получили это письмо, потому что ответили «Пойду» или «Интересно». Больше для вас ничего не меняется.",
    button: { event: "Открыть круг", circle: "Другие круги" },
    calendar:
      "Если вы добавили событие в календарь, его можно удалить. Apple Календарь или Outlook: откройте приложенный файл, и событие будет отмечено как отменённое.",
    cancelledPrefix: "Отменено: ",
    note: {
      unreached: "Мы написали по почте, потому что уведомление до вас не дошло.",
      calendar: "Мы написали вам, потому что вы получили подробности этого события по почте для календаря.",
      optedIn: "Вы получаете такие письма, потому что в настройках Halka включены уведомления по email.",
    },
  },
};

export const cancelledPrefix = (locale: string) => (COPY[locale] ?? COPY.en).cancelledPrefix;

export function cancellationEmail({
  locale,
  kind,
  reason,
  subject,
  eventTitle,
  circleName,
  circleId,
  when,
}: {
  locale: string;
  kind: Kind;
  reason: Reason;
  subject: string;
  eventTitle: string;
  circleName: string;
  circleId: string | null;
  when: string;
}): { html: string; text: string } {
  const copy = COPY[locale] ?? COPY.en;
  const url = kind === "event" && circleId ? `${SITE_URL}/circles/${circleId}` : `${SITE_URL}/circles`;
  const plain = { event: eventTitle, circle: circleName, when };
  const safe = { event: `<strong>${escapeHtml(eventTitle)}</strong>`, circle: escapeHtml(circleName), when: escapeHtml(when) };

  const html = emailPage({
    locale,
    subject,
    preheader: fill(copy.intro[kind], plain),
    body:
      paragraph(fill(copy.intro[kind], safe)) +
      paragraph(escapeHtml(copy.why)) +
      (reason === "calendar" ? paragraph(escapeHtml(copy.calendar)) : "") +
      `<div style="margin-top:28px;">${buttons([{ label: copy.button[kind], url }])}</div>`,
    note: copy.note[reason],
  });

  const text = [
    subject,
    "",
    fill(copy.intro[kind], plain),
    "",
    copy.why,
    ...(reason === "calendar" ? ["", copy.calendar] : []),
    "",
    `${copy.button[kind]}: ${url}`,
    "",
    copy.note[reason],
    "",
    "Halka · joinhalka.com",
  ].join("\n");
  return { html, text };
}
