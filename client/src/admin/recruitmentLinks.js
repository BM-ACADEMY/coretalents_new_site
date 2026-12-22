const SIGNED_RESUME_PATH = '/api/admin/applications/resume';

// Only the signed resume endpoint may be rendered. The server verifies authenticity and expiry.
export function signedResumeHref(value, apiUrl = '') {
  if (typeof value !== 'string' || !value.startsWith(SIGNED_RESUME_PATH + '?')) return '';
  try {
    const parsed = new URL(value, 'https://local.invalid');
    const params = parsed.searchParams;
    if (parsed.pathname !== SIGNED_RESUME_PATH || parsed.hash || !params.get('key') ||
        !/^\d+$/.test(params.get('exp') || '') || !/^[a-f0-9]{64}$/i.test(params.get('sig') || '')) return '';
    if (['key', 'exp', 'sig'].some((key) => params.getAll(key).length !== 1)) return '';
    return apiUrl.replace(/\/$/, '') + parsed.pathname + parsed.search;
  } catch {
    return '';
  }
}
