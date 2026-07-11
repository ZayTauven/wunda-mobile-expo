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
// Origine du serveur (sans le suffixe /api) pour résoudre les médias relatifs
const ORIGIN = BASE.replace(/\/api\/?$/, '');
if (__DEV__) console.log('[Wunda API] BASE =', BASE);

/** Résout une URL média (preuve) en URL absolue joignable depuis l'appareil. */
export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) {
    // DRF renvoie parfois une URL absolue pointant sur localhost/127.0.0.1 :
    // on la réécrit vers l'hôte réel du serveur (IP LAN) pour l'appareil physique.
    return path.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i, ORIGIN);
  }
  return `${ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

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

export const register = (data: object) =>
  api.post('/auth/register/', data).then((r) => r.data);

export const getProfile = () => api.get('/auth/profile/').then((r) => r.data);

export const updateProfile = (data: object | FormData) =>
  api.patch('/auth/profile/', data, formCfg(data)).then((r) => r.data);

// ── KYC — documents d'identité ─────────────────────────────────────────────────
export const getKycDocuments    = (params?: object) => api.get('/auth/kyc/documents/', { params }).then((r) => r.data);
export const uploadKycDocument  = (data: FormData)   => api.post('/auth/kyc/documents/', data, formCfg(data)).then((r) => r.data);

// ── Initiatives ───────────────────────────────────────────────────────────────
const isForm = (d: any) => typeof FormData !== 'undefined' && d instanceof FormData;
const formCfg = (d: any) => (isForm(d) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined);

export const getInitiatives   = (params?: object)            => api.get('/initiatives/', { params }).then((r) => r.data);
export const getInitiative    = (id: number)                 => api.get(`/initiatives/${id}/`).then((r) => r.data);
export const createInitiative = (data: object | FormData)    => api.post('/initiatives/', data, formCfg(data)).then((r) => r.data);
export const updateInitiative = (id: number, data: object | FormData) => api.patch(`/initiatives/${id}/`, data, formCfg(data)).then((r) => r.data);
export const submitForReview  = (id: number)                 => api.post(`/initiatives/${id}/submit_for_review/`).then((r) => r.data);
export const startExecution   = (id: number)                 => api.post(`/initiatives/${id}/start_execution/`).then((r) => r.data);
export const getInitiativeReviews = (id: number)             => api.get(`/initiatives/${id}/reviews/`).then((r) => r.data);

// ── Milestones ────────────────────────────────────────────────────────────────
export const createMilestone = (data: object) => api.post('/initiatives/milestones/', data).then((r) => r.data);
export const updateMilestone = (id: number, data: object) => api.patch(`/initiatives/milestones/${id}/`, data).then((r) => r.data);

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

// ── Contestations ─────────────────────────────────────────────────────────────
export const getContests = (params?: object) => api.get('/contests/', { params }).then((r) => r.data);
export const fileContest = (task: number, reason: string) =>
  api.post('/contests/', { task, reason }).then((r) => r.data);
export const resolveContest = (id: number, decision: 'UPHELD' | 'DISMISSED', note: string) =>
  api.post(`/contests/${id}/resolve/`, { decision, note }).then((r) => r.data);

// ── Réputation ────────────────────────────────────────────────────────────────
export const getReputations  = (params?: object) => api.get('/reputation/', { params }).then((r) => r.data);
export const getMyReputation = ()                => api.get('/reputation/me/').then((r) => r.data);

// ── Notifications ─────────────────────────────────────────────────────────────
export const getNotifications     = () => api.get('/comms/notifications/').then((r) => r.data);
export const markNotificationRead = (id: number) =>
  api.patch(`/comms/notifications/${id}/`, { is_read: true }).then((r) => r.data);
export const markAllNotificationsRead = () =>
  api.post('/comms/notifications/mark-all-read/').then((r) => r.data);

// ── Salon de discussion ───────────────────────────────────────────────────────
export const getInitiativeChat = (initiative: number) =>
  api.get('/comms/for-initiative/', { params: { initiative } }).then((r) => r.data);
export const getMessages = (chat: number) =>
  api.get('/comms/messages/', { params: { chat } }).then((r) => r.data);
export const sendMessage = (chat: number, content: string) =>
  api.post('/comms/messages/', { chat, content }).then((r) => r.data);

export default api;
