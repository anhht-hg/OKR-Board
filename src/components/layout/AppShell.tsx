'use client';
import { usePathname } from 'next/navigation';
import { YearProvider } from '@/context/YearContext';
import { Sidebar } from './Sidebar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === '/login';
  if (isLogin) return <>{children}</>;
  return (
    <YearProvider>
      <Sidebar />
      <div className="ml-56 min-h-screen">{children}</div>
    </YearProvider>
  );
}
