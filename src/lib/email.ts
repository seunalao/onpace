// Sends email through your Gmail account (the same one Supabase uses for
// sign-in links), using an app password. Free, no domain needed, and it can
// email anyone. Gmail allows about 500 emails a day, plenty for a family.
import nodemailer from "nodemailer";

export function emailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

export async function sendEmail(to: string, subject: string, html: string, text: string) {
  transport ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER,
      // Google shows app passwords with spaces; Gmail accepts it either way.
      pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ""),
    },
  });
  await transport.sendMail({
    from: { name: "Onpace", address: process.env.GMAIL_USER! },
    to,
    subject,
    html,
    text,
  });
}

/** Makes text safe to put inside an email's HTML. */
export function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** The shared look of every Onpace email. */
export function emailLayout(title: string, body: string, appUrl: string) {
  return `<!doctype html><html><body style="margin:0;background:#F4F5FA;font-family:Inter,Arial,sans-serif;color:#1E2540">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="font-weight:700;font-size:18px;margin:0 0 16px">Onpace</p>
<div style="background:#fff;border-radius:18px;padding:24px">
<h1 style="font-size:22px;margin:0 0 16px">${esc(title)}</h1>
${body}
</div>
<p style="text-align:center;margin:20px 0"><a href="${appUrl}" style="background:#5B5BD6;color:#fff;text-decoration:none;padding:12px 20px;border-radius:14px;font-weight:700">Open Onpace</a></p>
<p style="color:#6B7280;font-size:12px;text-align:center">You can change these emails in Onpace under Settings.</p>
</div></body></html>`;
}
