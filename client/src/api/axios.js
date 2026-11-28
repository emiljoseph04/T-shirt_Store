import axios from 'axios';

export function normalizeApiBaseUrl(rawValue) {
  const fallback = 'http://localhost:5000/api';
  if (!rawValue || typeof rawValue !== 'string') {
    return fallback;
  }

  let cleaned = rawValue.trim().replace(/^['"]|['"]$/g, '').trim();

  // Recover plain URL if pasted as a Markdown link: [label](https://...)
  const mdLinkMatch = cleaned.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i);
  if (mdLinkMatch) {
    cleaned = mdLinkMatch[1];
  }

  cleaned = cleaned.replace(/\/+$/, '');
  if (!cleaned) {
    return fallback;
  }

  if (!/^https?:\/\//i.test(cleaned)) {
    return fallback;
  }

  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
