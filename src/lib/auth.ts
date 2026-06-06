import * as SecureStore from 'expo-secure-store';

const ACCESS_KEY  = 'wunda_access';
const REFRESH_KEY = 'wunda_refresh';
const USER_KEY    = 'wunda_user';

export interface AuthUser {
  id?: number;
  role: string;
  first_name: string;
  last_name: string;
  is_diaspora: boolean;
  locality_name?: string;
}

export async function saveTokens(tokens: {
  access: string; refresh: string;
  role: string; first_name: string; last_name: string; is_diaspora: boolean;
  id?: number; locality_name?: string;
}) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY,  tokens.access),
    SecureStore.setItemAsync(REFRESH_KEY, tokens.refresh),
    SecureStore.setItemAsync(USER_KEY, JSON.stringify({
      id: tokens.id,
      role: tokens.role,
      first_name: tokens.first_name,
      last_name: tokens.last_name,
      is_diaspora: tokens.is_diaspora,
      locality_name: tokens.locality_name,
    })),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_KEY);
}

export async function getStoredUser(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearTokens() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
}

export async function isAuthenticated(): Promise<boolean> {
  const t = await getAccessToken();
  return !!t;
}
