import { useEffect, useState, type ReactNode } from 'react';
import { authClient } from '../../api/client';
import type { Session } from '../../api/types';
import { AuthContext } from '../../hooks/useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    void authClient.getSession().then(
      (restored) => {
        if (active) {
          setSession(restored);
          setCheckingSession(false);
        }
      },
      () => {
        if (active) setCheckingSession(false);
      },
    );
    return () => { active = false; };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        checkingSession,
        session,
        async login(input) {
          setSession(await authClient.login(input));
        },
        async register(input) {
          setSession(await authClient.register(input));
        },
        async logout() {
          await authClient.logout();
          setSession(null);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
