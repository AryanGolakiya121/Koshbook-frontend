export interface Admin {
  id: string;
  email: string;
  status: 'active' | 'disabled';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}
