import axios from 'axios';

/**
 * Central Axios instance for StockSmart.
 * - attaches the JWT automatically
 * - normalises every server error into a friendly { message, details } shape
 * - broadcasts a global event on 401 so the auth context can log out once
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050/api';

const TOKEN_KEY = 'stocksmart-token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function normaliseError(error) {
  const fallback = 'Something went wrong. Please try again.';
  const payload = error?.response?.data;
  const message = payload?.error?.message || payload?.message || error?.message || fallback;
  const err = new Error(message);
  err.status = error?.response?.status || 0;
  err.details = payload?.error?.details || null;
  err.isNetwork = !error?.response;
  return err;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalised = normaliseError(error);

    if (normalised.status === 401 && getToken()) {
      // Session expired / token rejected - let AuthContext handle the redirect once.
      window.dispatchEvent(new CustomEvent('auth:expired'));
    }

    return Promise.reject(normalised);
  }
);

/**
 * Convenience helpers that unwrap the `{ success, data }` envelope.
 */
async function request(method, path, { params, data, signal } = {}) {
  const res = await api.request({ method, url: path, params, data, signal });
  return res.data?.data ?? res.data;
}

export const http = {
  get: (path, params, options) => request('GET', path, { params, ...options }),
  post: (path, data, options) => request('POST', path, { data, ...options }),
  patch: (path, data, options) => request('PATCH', path, { data, ...options }),
  put: (path, data, options) => request('PUT', path, { data, ...options }),
  delete: (path, options) => request('DELETE', path, options),
};

export { BASE_URL };
