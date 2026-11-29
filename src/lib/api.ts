import axios from 'axios';

import { env } from '@/lib/env';
import { normalizeApiError } from '@/lib/api-error';

export const api = axios.create({
  baseURL: env.NEXT_BACKEND_API_URL.replace(/\/$/, ''),
  withCredentials: true,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) =>
    Promise.reject(axios.isCancel(error) ? error : normalizeApiError(error)),
);
