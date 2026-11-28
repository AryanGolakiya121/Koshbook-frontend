export const AUTH_QUERY_KEY = ['auth', 'profile'] as const;
export const LOGIN_MUTATION_KEY = ['auth', 'login'] as const;

// These paths match the existing Express route mounts, not the proposed /auth aliases.
export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  profile: '/account/profile',
  logout: '/account/logout',
} as const;
