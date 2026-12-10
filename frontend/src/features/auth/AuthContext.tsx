
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { authService } from './authService';
import { authStorage } from './authStorage';

import type {
  AuthUser,
  LoginRequest,
} from './types';

import {
  SESSION_EXPIRED_EVENT,
} from '../../services/api';

interface AuthContextData {
  user: AuthUser | null;

  isAuthenticated: boolean;

  isLoading: boolean;

  login: (data: LoginRequest) => Promise<void>;

  logout: () => void;
}

const AuthContext = createContext<
  AuthContextData | undefined
>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const queryClient = useQueryClient();

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  // Encerramento da sessão

  const logout = useCallback(() => {
    authStorage.clearToken();

    setUser(null);

    queryClient.clear();
  }, [queryClient]);

  // Autenticação

  const login = useCallback(
    async (data: LoginRequest) => {
      const response =
        await authService.login(data);

      queryClient.clear();

      authStorage.setToken(response.token);

      setUser(response.user);
    },
    [queryClient],
  );

  // Monitoramento de sessão expirada

  useEffect(() => {
    function handleSessionExpired() {
      logout();
    }

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired,
    );

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired,
      );
    };
  }, [logout]);

  // Restauração da sessão

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const token = authStorage.getToken();

      if (!token) {
        if (!cancelled) {
          setIsLoading(false);
        }

        return;
      }

      try {
        const currentUser =
          await authService.getCurrentUser();

        if (
          !cancelled &&
          authStorage.getToken() === token
        ) {
          setUser(currentUser);
        }
      } catch {
        if (
          !cancelled &&
          authStorage.getToken() === token
        ) {
          logout();
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [logout]);

  const value: AuthContextData = {
    user,

    isAuthenticated: user !== null,

    isLoading,

    login,

    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextData {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth deve ser utilizado dentro de AuthProvider.',
    );
  }

  return context;
}
