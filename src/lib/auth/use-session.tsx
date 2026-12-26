'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authClient } from './client';

export interface ClientUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  createdAt?: string | null;
}

interface SessionContextValue {
  user: ClientUser | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue>({
  user: null,
  isLoading: true,
  refresh: async () => {},
  signOut: async () => {},
});

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await authClient.getSession();
      const u = res?.data?.user;
      if (u?.id) {
        setUser({
          id: u.id,
          email: u.email || '',
          name: u.name || null,
          image: u.image || null,
          createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
        });
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    setUser(null);
  }, []);

  return (
    <SessionContext.Provider value={{ user, isLoading, refresh, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSessionUser() {
  return useContext(SessionContext);
}
