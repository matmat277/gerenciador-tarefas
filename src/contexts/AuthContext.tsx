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

import { setApiAuthToken, USE_MOCK_API } from '@/src/services/api';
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
  const [isSimulatedAuth, setIsSimulatedAuth] = useState(USE_MOCK_API);

  useEffect(() => {
    let isMounted = true;

    async function loadStoredSession() {
      try {
        const storedToken = await AsyncStorage.getItem(AUTH_TOKEN_KEY);

        if (!storedToken || storedToken.trim().length === 0) {
          return;
        }

        const restoredSession = await authService.restoreSession(storedToken);

        await AsyncStorage.setItem(AUTH_TOKEN_KEY, restoredSession.token);
        setApiAuthToken(restoredSession.token);

        if (isMounted) {
          setToken(restoredSession.token);
          setUser(restoredSession.user);
          setIsSimulatedAuth(restoredSession.isSimulated ?? USE_MOCK_API);
        }
      } catch {
        // Token ausente, expirado ou inválido: limpa o armazenamento local e o Axios.
        await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
        authService.logout();
        setApiAuthToken(null);
        if (isMounted) {
          setToken(null);
          setUser(null);
          setIsSimulatedAuth(USE_MOCK_API);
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
      setApiAuthToken(session.token);
      setToken(session.token);
      setUser(session.user);
      setIsSimulatedAuth(session.isSimulated ?? USE_MOCK_API);
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    authService.logout();
    setApiAuthToken(null);
    setToken(null);
    setUser(null);
    setIsSimulatedAuth(USE_MOCK_API);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isRestoringSession,
      isAuthenticating,
      isSimulatedAuth,
      signIn,
      signOut,
    }),
    [
      user,
      token,
      isRestoringSession,
      isAuthenticating,
      isSimulatedAuth,
      signIn,
      signOut,
    ]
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
