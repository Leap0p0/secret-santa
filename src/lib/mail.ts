import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export function mailConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transporter: Transporter | null = null;

function transport(): Transporter {
  if (transporter) return transporter;
  const port = Number(process.env.SMTP_PORT ?? 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendCodeEmail(opts: { to: string; name: string; code: string; siteUrl: string; minutes: number }) {
  const { to, name, code, siteUrl, minutes } = opts;
  const from = process.env.MAIL_FROM || `Secret Santa NDRC <${process.env.SMTP_USER}>`;
  const safeName = escapeHtml(name);
  const spaced = code.split("").join(" ");

  const text = [
    `Salut ${name} !`,
    "",
    `Ton code Secret Santa BTS NDRC 2026 : ${code}`,
    `Il est valable ${minutes} minutes et ne sert qu'une fois.`,
    "",
    `Retourne sur ${siteUrl}, saisis ce code et découvre ta mission.`,
    "",
    "Mission commerciale confidentielle : ne transfère pas ce mail 🤫",
    "Si tu n'as rien demandé, ignore simplement ce message.",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="fr"><body style="margin:0;padding:0;background:#04100c;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#04100c;padding:32px 12px;font-family:Helvetica,Arial,sans-serif;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#0a2a1f;border:1px solid #2a4a3c;border-radius:24px;overflow:hidden;">
    <tr><td style="height:6px;background:linear-gradient(90deg,#d0243e,#d8b062,#1d6249,#d0243e);background-color:#d0243e;"></td></tr>
    <tr><td style="padding:32px 28px 8px;text-align:center;">
      <div style="font-size:44px;line-height:1;">🎁</div>
      <p style="margin:16px 0 0;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d8b062;font-weight:bold;">Mission commerciale confidentielle</p>
      <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:28px;color:#f8f4ec;font-weight:600;">Salut ${safeName} !</h1>
      <p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:#c9d3cd;">Voici ton code pour découvrir ton prospect de Noël.</p>
    </td></tr>
    <tr><td style="padding:20px 28px;text-align:center;">
      <div style="display:inline-block;padding:16px 22px;border-radius:16px;background:#04100c;border:1px solid #d8b062;font-family:'Courier New',monospace;font-size:34px;font-weight:bold;letter-spacing:6px;color:#f5dfa4;">${spaced}</div>
      <p style="margin:12px 0 0;font-size:13px;color:#8fa39a;">Valable ${minutes} minutes · usage unique</p>
    </td></tr>
    <tr><td style="padding:4px 28px 28px;text-align:center;">
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:14px 26px;border-radius:14px;background:#d0243e;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">Découvrir ma mission</a>
      <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#6f8379;">Budget limité, négociation interdite.<br>Ne transfère pas ce mail 🤫 — si tu n'as rien demandé, ignore-le.</p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  await transport().sendMail({ from, to, subject: `🎁 ${code} — ton code Secret Santa BTS NDRC 2026`, text, html });
}
