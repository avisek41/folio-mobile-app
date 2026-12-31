import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import * as authApi from '@/api/auth';
import { onSessionExpired } from '@/api/client';
import { tokenStorage } from '@/api/tokenStorage';
import type { UserProfile } from '@/api/types';
import * as usersApi from '@/api/users';

type AuthContextValue = {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, confirmPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<number>;
  refreshProfile: () => Promise<void>;
  clearSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(async () => {
    await tokenStorage.clear();
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const accessToken = await tokenStorage.getAccessToken();
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!accessToken && !refreshToken) {
      setUser(null);
      return;
    }
    const profile = await usersApi.getMe();
    setUser(profile);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        await refreshProfile();
      } catch {
        if (!cancelled) {
          await tokenStorage.clear();
          setUser(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    const unsubscribe = onSessionExpired(() => {
      setUser(null);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [refreshProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await authApi.login(email, password);
    await tokenStorage.setTokens(tokens);
    const profile = await usersApi.getMe();
    setUser(profile);
  }, []);

  const signup = useCallback(
    async (email: string, password: string, confirmPassword: string) => {
      const result = await usersApi.signup(email, password, confirmPassword);
      await tokenStorage.setTokens({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
      const profile = await usersApi.getMe();
      setUser(profile);
    },
    [],
  );

  const logout = useCallback(async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    try {
      await authApi.logout(refreshToken);
    } catch {
      // Local sign-out still proceeds if the access token is already invalid.
    }
    await clearSession();
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    const result = await authApi.logoutAll();
    await clearSession();
    return result.revokedSessions;
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      signup,
      logout,
      logoutAll,
      refreshProfile,
      clearSession,
    }),
    [user, isLoading, login, signup, logout, logoutAll, refreshProfile, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return value;
}
