import fs from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { env, isProd, serverRoot } from "../env.ts";
import { Notification } from "../models.ts";

const transport = env.smtp ? nodemailer.createTransport(env.smtp) : null;
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function layout(title: string, body: string, cta?: { label: string; href: string }) {
  return `<!doctype html><body style="margin:0;background:#f7f1e8;font-family:Georgia,serif;color:#2c2326"><table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px"><table width="560" style="max-width:560px;background:#fffdf9;border-top:3px solid #c19a56"><tr><td style="padding:36px 40px"><div style="letter-spacing:.4em;font-size:18px;color:#5b1022">Rajani Jewels</div><h1 style="font-weight:400;font-size:26px;margin:28px 0 14px">${esc(title)}</h1><div style="font:15px/1.7 Helvetica,Arial,sans-serif;color:#55484b">${body}</div>${cta ? `<p style="margin:28px 0 0"><a href="${esc(cta.href)}" style="background:#5b1022;color:#fff;text-decoration:none;padding:14px 26px;font:13px Helvetica,Arial,sans-serif;letter-spacing:.12em">${esc(cta.label)}</a></p>` : ""}</td></tr></table></td></tr></table></body>`;
}

/** Sends through SMTP when configured. Otherwise, in development, saves the message to backend/.outbox. Never throws. */
export async function sendMail(to: string, subject: string, bodyHtml: string, cta?: { label: string; href: string }) {
  const html = layout(subject, bodyHtml, cta);
  try {
    if (transport) return void (await transport.sendMail({ from: env.mailFrom, to, subject, html }));
    if (isProd) return void console.warn(`[mail] SMTP_URL is not set; "${subject}" was not sent.`);
    const dir = path.join(serverRoot, ".outbox");
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${Date.now()}-${subject.replace(/\W+/g, "-").slice(0, 50)}.html`);
    await fs.writeFile(file, `<!-- to: ${to} -->\n${html}`);
    if (process.env.NODE_ENV !== "test") console.log(`[mail] saved ${file}`);
  } catch (err) {
    console.error("[mail] failed", err);
  }
}

export async function notify(user: { _id: any; email: string }, title: string, body: string, link = "") {
  await Notification.create({ user: user._id, title, body, link });
  await sendMail(user.email, title, `<p>${esc(body)}</p>`, link ? { label: "VIEW DETAILS", href: env.site + link } : undefined);
}
