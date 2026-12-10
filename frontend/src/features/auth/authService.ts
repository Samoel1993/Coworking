import { api } from '../../services/api';
import type {
  AuthResponse,
  AuthUser,
  LoginRequest,
} from './types';

export const authService = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>(
      '/auth/login',
      data,
    );

    return response.data;
  },

  async getCurrentUser(): Promise<AuthUser> {
    const response = await api.get<AuthUser>('/auth/me');

    return response.data;
  },
};