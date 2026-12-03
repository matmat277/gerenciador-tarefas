import type { AuthSession, User } from '@/src/types';

import {
  api,
  extractApiErrorMessage,
  setApiAuthToken,
  USE_MOCK_API,
} from './api';
import { mockRepository } from './mockRepository';

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    if (USE_MOCK_API) {
      const session = await mockRepository.login(email, password);
      setApiAuthToken(session.token);
      return session;
    }

    try {
      const { data } = await api.post<AuthSession>('/auth/login', {
        email,
        password,
      });
      setApiAuthToken(data.token);
      return { ...data, isSimulated: false };
    } catch (error) {
      throw new Error(extractApiErrorMessage(error));
    }
  },

  async restoreSession(token: string): Promise<User> {
    setApiAuthToken(token);

    if (USE_MOCK_API) {
      return mockRepository.getSessionUser(token);
    }

    try {
      const { data } = await api.get<User>('/auth/me');
      return data;
    } catch (error) {
      setApiAuthToken(null);
      throw new Error(extractApiErrorMessage(error));
    }
  },

  logout(): void {
    setApiAuthToken(null);
  },
};
