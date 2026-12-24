import { API_URL } from '../lib/api';

const KEY = 'ct_admin_token';

export function getToken() {
  try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
}
export function setToken(token) {
  try { localStorage.setItem(KEY, token); } catch { /* storage blocked */ }
}
export function clearToken() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

// called when the server says the session is no longer valid
let onExpired = null;
export function setExpiredHandler(fn) { onExpired = fn; }

// JSON or FormData request to /api/admin. Throws an Error with a message fit to show.
async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_URL}/api/admin${path}`, { method, headers, body: payload });
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') { clearToken(); onExpired?.(); }
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export const login = (email, password) => request('/login', { method: 'POST', body: { email, password } });
export const me = () => request('/me');

export const listPopups = () => request('/popups').then((d) => d.popups);
export const getPopup = (id) => request(`/popups/${id}`).then((d) => d.popup);
export const createPopup = (form) => request('/popups', { method: 'POST', body: form }).then((d) => d.popup);
export const updatePopup = (id, form) => request(`/popups/${id}`, { method: 'PUT', body: form }).then((d) => d.popup);
export const setPopupActive = (id, active) => request(`/popups/${id}/active`, { method: 'PATCH', body: { active } }).then((d) => d.popup);
export const deletePopup = (id) => request(`/popups/${id}`, { method: 'DELETE' });

export const listRecruitment = () => request('/recruitment');
export const listRequirements = (params = {}) => {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') query.set(k, String(v).trim());
  }
  const qs = query.toString();
  return request(`/requirements${qs ? `?${qs}` : ''}`);
};
export const createRequirement = (body) => request('/requirements', { method: 'POST', body });
export const updateRequirement = (id, body) => request(`/requirements/${id}`, { method: 'PUT', body });
export const setRequirementStatus = (id, status) => request(`/requirements/${id}/status`, { method: 'PATCH', body: { status } });
export const listRequirementMatches = (id, params = {}) => {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') query.set(k, String(v).trim());
  }
  const qs = query.toString();
  return request(`/requirements/${id}/matches${qs ? `?${qs}` : ''}`);
};
export const listShortlist = (id) => request(`/requirements/${id}/shortlist`);
export const addToShortlist = (id, candidateId, note = '') => request(`/requirements/${id}/shortlist`, {
  method: 'POST',
  body: { candidateId, note },
});
export const removeFromShortlist = (id, candidateId) => request(`/requirements/${id}/shortlist/${candidateId}`, {
  method: 'DELETE',
});
export const listApplications = (params = {}) => {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') query.set(k, String(v).trim());
  }
  const qs = query.toString();
  return request(`/applications${qs ? `?${qs}` : ''}`);
};
