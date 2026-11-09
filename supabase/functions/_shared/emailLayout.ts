// The frame every email sent from an Edge Function shares (cancellations, Going
// confirmations). Same look as the account emails (scripts/build_email_templates.py):
// cream page, white card, logo and wordmark, teal buttons, a quiet footer. Email-safe on
// purpose: table layout, inline styles, Georgia standing in for Fraunces.

const LOGO_URL = "https://joinhalka.com/email/logo.png";
export const SITE_URL = "https://joinhalka.com";
const INK = "#2B2320";
const BODY = "#4A3F3A";
const MUTED = "#8A7C76";
const PAGE = "#FEF6EC";
const TEAL = "#127A87";
const TEAL_TINT = "#E6F2F3";
const DIVIDER = "#F3E3D2";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

const TAGLINE: Record<string, string> = {
  en: "Find your people, near you",
  tr: "İnsanlarını bul, yakınında",
  de: "Finde deine Leute, in deiner Nähe",
  ru: "Найдите своих людей рядом",
};

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");

// A body paragraph; `html` is already escaped.
export const paragraph = (html: string) =>
  `<p style="margin:0 0 14px;font-family:${SANS};font-size:16px;line-height:25px;color:${BODY};">${html}</p>`;

// A row of label / value lines (an event's when and where); values already escaped.
export const details = (rows: { label: string; html: string }[]) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 18px;">${rows
    .map(
      (row) =>
        `<tr><td valign="top" style="padding:3px 14px 3px 0;font-family:${SANS};font-size:14px;line-height:22px;color:${MUTED};white-space:nowrap;">${escapeHtml(row.label)}</td>` +
        `<td valign="top" style="padding:3px 0;font-family:${SANS};font-size:15px;line-height:22px;color:${INK};">${row.html}</td></tr>`,
    )
    .join("")}</table>`;

// A heading over a group of buttons.
export const label = (text: string) =>
  `<p style="margin:22px 0 10px;font-family:${SANS};font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${MUTED};">${escapeHtml(text)}</p>`;

export type Button = { label: string; url: string; secondary?: boolean };

// Buttons side by side, wrapping on a narrow screen. The first solid teal unless
// marked secondary; secondary ones a pale teal.
export const buttons = (list: Button[]) =>
  `<div style="margin:0 0 8px;">${list
    .map(({ label, url, secondary }) => {
      const colors = secondary ? `background:${TEAL_TINT};color:${TEAL};` : `background:${TEAL};color:#FFFFFF;`;
      return `<a href="${escapeHtml(url)}" target="_blank" style="display:inline-block;margin:0 8px 10px 0;padding:${secondary ? "11px 18px" : "14px 28px"};font-family:${SANS};font-size:${secondary ? 14 : 16}px;font-weight:600;text-decoration:none;border-radius:14px;${colors}">${escapeHtml(label)}</a>`;
    })
    .join("")}</div>`;

export function emailPage({
  locale,
  subject,
  preheader,
  body,
  note,
}: {
  locale: string;
  subject: string;
  preheader: string; // plain text, the inbox preview line
  body: string; // html, already escaped
  note: string; // plain text, under the divider
}): string {
  return `<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAGE};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAGE}" style="background:${PAGE};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
          <tr>
            <td align="center" style="padding:0 0 24px;">
              <img src="${LOGO_URL}" width="48" height="48" alt="" style="display:block;border:0;">
              <div style="margin-top:10px;font-family:${SERIF};font-size:22px;font-weight:bold;color:${INK};">Halka</div>
            </td>
          </tr>
          <tr>
            <td bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:22px;padding:36px 36px 32px;">
              <h1 style="margin:0 0 16px;font-family:${SERIF};font-size:26px;line-height:32px;font-weight:bold;color:${INK};">${escapeHtml(subject)}</h1>
              ${body}
              <div style="height:1px;background:${DIVIDER};margin:28px 0 18px;line-height:1px;font-size:1px;">&nbsp;</div>
              <p style="margin:0;font-family:${SANS};font-size:13px;line-height:20px;color:${MUTED};">${escapeHtml(note)}</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:24px 16px 0;font-family:${SANS};font-size:12px;line-height:18px;color:${MUTED};">
              Halka &middot; ${escapeHtml(TAGLINE[locale] ?? TAGLINE.en)}<br>
              <a href="${SITE_URL}" style="color:${MUTED};">joinhalka.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}
