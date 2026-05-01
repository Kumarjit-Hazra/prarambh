/**
 * API Service
 *
 * Centralized HTTP client for all admin panel → backend communication.
 * Uses axios with base URL configuration and error handling.
 */

import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Response interceptor for error normalization ──────
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      'An unexpected error occurred';
    console.error('[API Error]', message);
    return Promise.reject(new Error(message));
  }
);

// ─── Sources ───────────────────────────────────────────
export const sourceApi = {
  getAll: (params = {}) => api.get('/sources', { params }),
  getById: (id) => api.get(`/sources/${id}`),
  create: (data) => api.post('/sources', data),
  update: (id, data) => api.put(`/sources/${id}`, data),
  delete: (id) => api.delete(`/sources/${id}`),
};

// ─── Opportunities ─────────────────────────────────────
export const opportunityApi = {
  getAll: (params = {}) => api.get('/opportunities', { params }),
  getById: (id) => api.get(`/opportunities/${id}`),
  verify: (id) => api.patch(`/opportunities/${id}/verify`),
  reject: (id, reason) => api.patch(`/opportunities/${id}/reject`, { reason }),
  delete: (id) => api.delete(`/opportunities/${id}`),
};

// ─── Users ─────────────────────────────────────────────
export const userApi = {
  getAll: (params = {}) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  updatePreferences: (id, data) => api.put(`/users/${id}/preferences`, data),
};

// ─── Scraper ───────────────────────────────────────────
export const scraperApi = {
  runAll: (wait = false) => api.post(`/scraper/run?wait=${wait}`),
  runOne: (sourceId) => api.post(`/scraper/run/${sourceId}`),
};

export default api;
