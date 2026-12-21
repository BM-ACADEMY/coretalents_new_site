import crypto from 'node:crypto';
import { env } from '../config/env.js';

const DEFAULT_TTL_SECONDS = 15 * 60;

function signPayload(data) {
  return crypto.createHmac('sha256', env.jwtSecret).update(data).digest('hex');
}

export function createSignedResumeLink(resumeKey, ttlSeconds = DEFAULT_TTL_SECONDS) {
  if (!resumeKey) return '';
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = signPayload(`${resumeKey}:${exp}`);
  const params = new URLSearchParams({ key: resumeKey, exp: String(exp), sig });
  return `/api/admin/applications/resume?${params.toString()}`;
}

export function verifySignedResumeParams({ key, exp, sig }) {
  if (!key || !exp || !sig) return false;
  const expiresAt = Number(exp);
  if (!Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) return false;
  const expected = signPayload(`${key}:${expiresAt}`);
  const actualBuf = Buffer.from(String(sig));
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
