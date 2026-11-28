import axios from 'axios';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!axios.isAxiosError<unknown>(error)) {
    return new ApiError('Something went wrong. Please try again.', null);
  }
  const status = error.response?.status ?? null;
  if (status === null) {
    return new ApiError(
      error.code === 'ECONNABORTED'
        ? 'The request timed out. Please try again.'
        : 'Unable to connect. Check your connection and try again.',
      null,
    );
  }
  if (status >= 500) {
    return new ApiError(
      'The service is temporarily unavailable. Please try again.',
      status,
    );
  }
  const data = error.response?.data;
  const message =
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof data.message === 'string'
      ? data.message
      : 'The request could not be completed. Please try again.';
  return new ApiError(message, status);
}

export function getErrorMessage(error: unknown): string {
  return normalizeApiError(error).message;
}
