import type {
  AuthSession,
  PocketBaseAuthResponse,
  PocketBaseUserRecord,
  PocketBaseUserRole,
  User,
  UserRole,
} from '@/src/types';

import {
  api,
  extractApiErrorMessage,
  setApiAuthToken,
  USE_MOCK_API,
} from './api';
import { mockRepository } from './mockRepository';

function mapPocketBaseRole(role: PocketBaseUserRole): UserRole {
  if (role === 'gerente') {
    return 'gerente';
  }
  if (role === 'funcionaria') {
    return 'funcionario';
  }
  throw new Error('Perfil de usuário inválido retornado pelo servidor.');
}

function mapPocketBaseUser(record: PocketBaseUserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: mapPocketBaseRole(record.role),
  };
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    if (USE_MOCK_API) {
      const session = await mockRepository.login(email, password);
      setApiAuthToken(session.token);
      return session;
    }

    try {
      const { data } = await api.post<PocketBaseAuthResponse>(
        '/api/collections/users/auth-with-password',
        {
          identity: email.trim(),
          password,
        }
      );

      setApiAuthToken(data.token);

      return {
        token: data.token,
        user: mapPocketBaseUser(data.record),
        isSimulated: false,
      };
    } catch (error) {
      setApiAuthToken(null);
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async restoreSession(token: string): Promise<AuthSession> {
    setApiAuthToken(token);

    if (USE_MOCK_API) {
      const user = await mockRepository.getSessionUser(token);
      return {
        token,
        user,
        isSimulated: true,
      };
    }

    try {
      const { data } = await api.post<PocketBaseAuthResponse>(
        '/api/collections/users/auth-refresh',
        undefined,
        {
          headers: {
            Authorization: token,
          },
        }
      );

      setApiAuthToken(data.token);

      return {
        token: data.token,
        user: mapPocketBaseUser(data.record),
        isSimulated: false,
      };
    } catch (error) {
      setApiAuthToken(null);
      throw new Error(extractApiErrorMessage(error));
    }
  },

  logout(): void {
    setApiAuthToken(null);
  },
};
