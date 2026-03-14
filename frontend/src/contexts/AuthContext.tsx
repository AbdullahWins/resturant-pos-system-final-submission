import React, { createContext, useContext, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { User } from '../types';
import { authApi } from '../api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
}

function readStoredAuth(): AuthState {
  try {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
      const parsedUser = JSON.parse(storedUser) as User;
      return { user: parsedUser, token: storedToken, isLoading: false };
    }
  } catch {
    // Corrupted auth state — clear it and start fresh.
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  return { user: null, token: null, isLoading: false };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Lazily initialize from localStorage without effects — avoids cascading renders.
  const [auth, setAuth] = useState<AuthState>(readStoredAuth);
  const queryClient = useQueryClient();

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    const { token: t, user: u } = res.data.data;

    await queryClient.cancelQueries();
    queryClient.clear();

    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setAuth({ user: u, token: t, isLoading: false });
    return u;
  }, [queryClient]);

  const logout = useCallback(() => {
    void queryClient.cancelQueries();
    queryClient.clear();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth({ user: null, token: null, isLoading: false });
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
