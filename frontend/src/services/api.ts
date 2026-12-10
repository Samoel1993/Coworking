
import axios from 'axios';

import { authStorage } from '../features/auth/authStorage';

export const SESSION_EXPIRED_EVENT =
  'coworking:session-expired';

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:8080/api',

  headers: {
    'Content-Type': 'application/json',
  },

  timeout: 15000,
});

// Interceptor de requisições

api.interceptors.request.use((config) => {
  const token = authStorage.getToken();

  const isLoginRequest =
    config.url === '/auth/login';

  if (token && !isLoginRequest) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Interceptor de respostas

api.interceptors.response.use(
  (response) => response,

  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;

      const isLoginRequest =
        error.config?.url === '/auth/login';

      const currentToken =
        authStorage.getToken();

      const requestAuthorization =
        error.config?.headers?.Authorization;

      const isCurrentSession =
        Boolean(currentToken) &&
        requestAuthorization ===
          `Bearer ${currentToken}`;

      if (
        status === 401 &&
        !isLoginRequest &&
        isCurrentSession
      ) {
        authStorage.clearToken();

        window.dispatchEvent(
          new Event(SESSION_EXPIRED_EVENT),
        );
      }
    }

    return Promise.reject(error);
  },
);
