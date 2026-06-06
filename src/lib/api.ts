import axios from 'axios';
import Constants from 'expo-constants';
import { getAccessToken, getRefreshToken, saveTokens, clearTokens } from './auth';

function getApiBase(): string {
  // Priorité 1 : variable d'env explicite (prod ou config .env)
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  // Priorité 2 : même IP que le serveur Expo Go (ex: "192.168.1.42:8081" → "192.168.1.42:8000")
  const hostUri = Constants.expoConfig?.hostUri ?? (Constants as any).manifest?.debuggerHost;
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:8000/api`;
  // Fallback simulateur iOS / web
  return 'http://localhost:8000/api';
}

const BASE = getApiBase();
if (__DEV__) console.log('[Wunda API] BASE =', BASE);

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      if (!refreshing) {
        refreshing = axios
          .post(`${BASE}/auth/refresh/`, { refresh: await getRefreshToken() })
          .then((r) => { saveTokens(r.data); return r.data.access as string; })
          .catch(async () => { await clearTokens(); return ''; })
          .finally(() => { refreshing = null; });
      }
      const newToken = await refreshing;
      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (email: string, password: string) =>
  api.post('/auth/login/', { email, password }).then((r) => r.data);

export const getProfile = () => api.get('/auth/profile/').then((r) => r.data);

// ── Initiatives ───────────────────────────────────────────────────────────────
export const getInitiatives   = (params?: object) => api.get('/initiatives/', { params }).then((r) => r.data);
export const getInitiative    = (id: number)      => api.get(`/initiatives/${id}/`).then((r) => r.data);
export const createInitiative = (data: object)    => api.post('/initiatives/', data).then((r) => r.data);
export const submitForReview  = (id: number)      => api.post(`/initiatives/${id}/submit_for_review/`).then((r) => r.data);

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const getTasks       = (params?: object)             => api.get('/tasks/', { params }).then((r) => r.data);
export const getTask        = (id: number)                  => api.get(`/tasks/${id}/`).then((r) => r.data);
export const createTask     = (data: object)                => api.post('/tasks/', data).then((r) => r.data);
export const updateTask     = (id: number, data: object)    => api.patch(`/tasks/${id}/`, data).then((r) => r.data);
export const transitionTask = (id: number, status: string) => api.post(`/tasks/${id}/transition/`, { status }).then((r) => r.data);

// ── Proofs ────────────────────────────────────────────────────────────────────
export const getProofs    = (params?: object) => api.get('/proofs/', { params }).then((r) => r.data);
export const uploadProof  = (data: FormData)  => api.post('/proofs/', data, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data);
export const validateProof = (id: number)    => api.post(`/proofs/${id}/validate/`).then((r) => r.data);
export const rejectProof   = (id: number)    => api.post(`/proofs/${id}/reject/`).then((r) => r.data);

// ── Validations ───────────────────────────────────────────────────────────────
export const createValidation = (data: object) => api.post('/validations/', data).then((r) => r.data);

// ── Localities ────────────────────────────────────────────────────────────────
export const getLocalities = (params?: object) => api.get('/localities/', { params }).then((r) => r.data);

// ── Contributions ─────────────────────────────────────────────────────────────
export const getContributions  = (params?: object) => api.get('/contributions/', { params }).then((r) => r.data);
export const createContribution = (data: object)   => api.post('/contributions/', data).then((r) => r.data);

// ── Activity logs ─────────────────────────────────────────────────────────────
export const getActivityLogs = (params?: object) => api.get('/activity-logs/', { params }).then((r) => r.data);

export default api;
