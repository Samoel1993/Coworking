
import type {
  AuthResponse,
  AuthUser,
} from '../../features/auth/types';

export const authUserFixture: AuthUser = {
  id: '44444444-4444-4444-8444-444444444444',
  fullName: 'Administrador de Teste',
  email: 'admin@example.test',
  role: 'ADMIN',
};

export const authTokenFixture = 'fake-test-token';

export const authResponseFixture: AuthResponse = {
  token: authTokenFixture,
  tokenType: 'Bearer',
  expiresIn: 3600000,
  user: authUserFixture,
};
