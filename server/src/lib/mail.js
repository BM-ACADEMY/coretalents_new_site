// Sends a plain-text copy of a website form to the CoreTalents inbox.
// n8n stays the main route for every lead; this is only a backup copy.
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transport;
function getTransport() {
  if (!env.smtp.pass) return null; // not configured on this server
  transport ||= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
  return transport;
}

const clean = (v) => String(Array.isArray(v) ? v.join(', ') : v).replace(/\r/g, '').slice(0, 2000);

export async function sendLeadCopy(data) {
  const t = getTransport();
  if (!t) return false;
  const type = clean(data.form_type || 'form');
  const lines = Object.entries(data)
    .filter(([k]) => k !== 'website_url' && /^[a-z0-9_]{1,40}$/i.test(k))
    .slice(0, 40)
    .map(([k, v]) => `${k}: ${typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : clean(v)}`);
  await t.sendMail({
    from: `"CoreTalents website" <${env.smtp.user}>`,
    to: env.smtp.copyTo,
    replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || '') ? data.email : undefined,
    subject: `New website form: ${type} - ${clean(data.company || data.name || data.contact_name || '')}`.slice(0, 150),
    text: lines.join('\n'),
  });
  return true;
}
