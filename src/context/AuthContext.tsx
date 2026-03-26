'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Role = 'admin' | 'viewer';
interface AuthCtx {
  role: Role;
  isAdmin: boolean;
  username: string | null;
  refetch: () => Promise<void>;
  logout: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>({
  role: 'viewer',
  isAdmin: false,
  username: null,
  refetch: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('viewer');
  const [username, setUsername] = useState<string | null>(null);
  const router = useRouter();

  async function refetch() {
    try {
      const r = await fetch('/api/auth/me');
      if (!r.ok) return;
      const d = await r.json();
      if (d.role === 'admin' || d.role === 'viewer') setRole(d.role);
      setUsername(d.username ?? null);
    } catch {
      // network error — keep current state
    }
  }

  useEffect(() => { refetch(); }, []);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setRole('viewer');
    setUsername(null);
    router.push('/login');
  }

  return (
    <Ctx.Provider value={{ role, isAdmin: role === 'admin', username, refetch, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() { return useContext(Ctx); }
