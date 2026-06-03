const API_URL = import.meta.env.VITE_API_URL || '';
const API_PREFIX = '/api';

const defaultHeaders = {
  'Content-Type': 'application/json',
};

const requestJson = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { ...defaultHeaders, ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { error: data.error || `Request failed with status ${response.status}` };
  }
  return data;
};

export const login = (email, password) =>
  requestJson(`${API_PREFIX}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const logout = () => requestJson(`${API_PREFIX}/auth/logout`, { method: 'POST' });

export const me = () => requestJson(`${API_PREFIX}/auth/me`);

export const createAnnouncement = (data) =>
  requestJson(`${API_PREFIX}/announcements`, {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const fetchHistory = () => requestJson(`${API_PREFIX}/announcements`);

export const fetchSettings = () => requestJson(`${API_PREFIX}/settings`);

export const updateSettings = (updates) =>
  requestJson(`${API_PREFIX}/settings`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
