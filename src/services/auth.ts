import { AUTH_ENDPOINTS } from '@/constants/auth';
import { api } from '@/lib/api';
import type { Admin, ApiResponse, LoginCredentials } from '@/types/auth';

export async function login(credentials: LoginCredentials): Promise<void> {
  // The backend sets the HTTP-only session cookie. Discard its response token.
  await api.post(AUTH_ENDPOINTS.login, credentials);
}

export async function getProfile(signal?: AbortSignal): Promise<Admin> {
  const { data } = await api.get<ApiResponse<Admin>>(AUTH_ENDPOINTS.profile, {
    ...(signal ? { signal } : {}),
  });
  return data.data;
}

export async function logout(): Promise<void> {
  await api.post<ApiResponse<null>>(AUTH_ENDPOINTS.logout);
}
