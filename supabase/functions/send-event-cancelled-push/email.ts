// The cancellation email (send-event-cancelled-push), for people a push couldn't reach
// and for anyone with Email notifications on. The frame is _shared/emailLayout.ts.

import { buttons, emailPage, escapeHtml, fill, paragraph, SITE_URL } from "../_shared/emailLayout.ts";

export type Kind = "event" | "circle";
// Why this email came: a push couldn't reach them, or they asked for emails.
export type Reason = "unreached" | "optedIn";

type Copy = {
  intro: Record<Kind, string>;
  why: string;
  button: Record<Kind, string>;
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
    note: {
      unreached: "We emailed you because a notification couldn't reach you.",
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
    note: {
      unreached: "Bildirim sana ulaşamadığı için e-posta gönderdik.",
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
    note: {
      unreached: "Wir schreiben dir per E-Mail, weil dich keine Benachrichtigung erreicht hat.",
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
    note: {
      unreached: "Мы написали по почте, потому что уведомление до вас не дошло.",
      optedIn: "Вы получаете такие письма, потому что в настройках Halka включены уведомления по email.",
    },
  },
};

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
      `<div style="margin-top:28px;">${buttons([{ label: copy.button[kind], url }])}</div>`,
    note: copy.note[reason],
  });

  const text = [subject, "", fill(copy.intro[kind], plain), "", copy.why, "", `${copy.button[kind]}: ${url}`, "", copy.note[reason], "", "Halka · joinhalka.com"].join("\n");
  return { html, text };
}
