'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { createApiClient } from '@worktime/api-client';
import type { UserRole } from '@worktime/shared-types';

interface AuthUser {
  id: string;
  role: UserRole;
  locationId: string | null;
  adminUsername: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('worktime_auth');
    if (stored) {
      try {
        const { token, user: storedUser } = JSON.parse(stored);
        setAccessToken(token);
        setUser(storedUser);
      } catch {}
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    const api = createApiClient();
    const tokens = await api.login({ username, password });
    const payload = parseJwt(tokens.accessToken);
    const authUser: AuthUser = {
      id: payload.sub,
      role: payload.role,
      locationId: payload.locationId,
      adminUsername: payload.username,
    };
    setAccessToken(tokens.accessToken);
    setUser(authUser);
    localStorage.setItem('worktime_auth', JSON.stringify({ token: tokens.accessToken, user: authUser }));
  };

  const logout = () => {
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem('worktime_auth');
  };

  return (
    <AuthContext.Provider value={{ user, accessToken, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

function parseJwt(token: string) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));
}
