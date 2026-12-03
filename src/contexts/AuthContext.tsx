import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { USE_MOCK_API } from '@/src/services/api';
import { authService } from '@/src/services/authService';
import type { User } from '@/src/types';

const AUTH_TOKEN_KEY = '@sorveteria:auth_token';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isRestoringSession: boolean;
  isAuthenticating: boolean;
  isSimulatedAuth: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadStoredSession() {
      try {
        const storedToken = await AsyncStorage.getItem(AUTH_TOKEN_KEY);

        if (!storedToken || storedToken.trim().length === 0) {
          return;
        }

        const restoredUser = await authService.restoreSession(storedToken);

        if (isMounted) {
          setToken(storedToken);
          setUser(restoredUser);
        }
      } catch {
        // Token ausente, expirado ou inválido: limpa o armazenamento local.
        await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
        authService.logout();
        if (isMounted) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsRestoringSession(false);
        }
      }
    }

    loadStoredSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      const session = await authService.login(email, password);
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, session.token);
      setToken(session.token);
      setUser(session.user);
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    authService.logout();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isRestoringSession,
      isAuthenticating,
      isSimulatedAuth: USE_MOCK_API,
      signIn,
      signOut,
    }),
    [user, token, isRestoringSession, isAuthenticating, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.');
  }
  return context;
}
