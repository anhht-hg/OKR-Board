import { apiFetch } from '@/lib/apiFetch';
import { useQuery } from '@tanstack/react-query';
import { DashboardStats } from '@/types';

export function useDashboard() {
  return useQuery<DashboardStats>({
    queryKey: ['dashboard'],
    queryFn: () => apiFetch('/api/dashboard').then((r) => r.json()),
  });
}
