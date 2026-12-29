import { apiFetch as authFetch } from '@/lib/apiFetch';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ActionPlan, ActionPlanSummary } from '@/types';

export interface CarryOverPreview {
  nextMonth: number;
  nextYear: number;
  goals: Array<{ title: string; itemCount: number }>;
  totalItems: number;
}

async function apiFetch(url: string, method: string, body?: unknown) {
  const res = await authFetch(url, {
    method,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Lỗi hệ thống');
  return json;
}

export function useActionPlans() {
  return useQuery<ActionPlanSummary[]>({
    queryKey: ['action-plans'],
    queryFn: () => authFetch('/api/action-plans').then(r => r.json()),
  });
}

export function useActionPlan(planId: string | null) {
  return useQuery<ActionPlan>({
    queryKey: ['action-plan', planId],
    queryFn: () => {
      if (!planId) throw new Error('planId is required');
      return authFetch(`/api/action-plans/${planId}`).then(r => r.json());
    },
    enabled: !!planId,
  });
}

export function useCreateActionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { month: number; year: number; title: string; notes?: string }) =>
      apiFetch('/api/action-plans', 'POST', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plans'] }),
  });
}

export function useDeleteActionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) =>
      authFetch(`/api/action-plans/${planId}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plans'] }),
  });
}

export function useClosePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) =>
      apiFetch(`/api/action-plans/${planId}/close`, 'POST') as Promise<{ rolledOver: number; nextPlanId: string }>,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plans'] }),
  });
}

export function useCreateGoal(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; okrLinkage?: string; expectedResult?: string }) =>
      apiFetch(`/api/action-plans/${planId}/goals`, 'POST', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useUpdateGoal(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, data }: { goalId: string; data: Partial<{ title: string; okrLinkage: string; expectedResult: string }> }) =>
      apiFetch(`/api/action-plans/${planId}/goals/${goalId}`, 'PATCH', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useDeleteGoal(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (goalId: string) =>
      apiFetch(`/api/action-plans/${planId}/goals/${goalId}`, 'DELETE'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useCreateActionItem(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, data }: { goalId: string; data: Partial<{ task: string; expectedResult: string; pic: string; startDate: string; endDate: string; status: string; budget: string; okrLinkage: string }> }) =>
      apiFetch(`/api/action-plans/${planId}/goals/${goalId}/action-items`, 'POST', { task: 'Công việc mới', ...data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useUpdateActionItem(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, data }: { itemId: string; data: Record<string, unknown> }) =>
      apiFetch(`/api/action-plans/${planId}/action-items/${itemId}`, 'PATCH', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useDeleteActionItem(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      apiFetch(`/api/action-plans/${planId}/action-items/${itemId}`, 'DELETE'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useCreateKpi(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { metric: string; target?: string; actual?: string; note?: string }) =>
      apiFetch(`/api/action-plans/${planId}/kpis`, 'POST', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useUpdateKpi(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kpiId, data }: { kpiId: string; data: Partial<{ metric: string; target: string; actual: string; note: string }> }) =>
      apiFetch(`/api/action-plans/${planId}/kpis/${kpiId}`, 'PATCH', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useDeleteKpi(planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (kpiId: string) =>
      apiFetch(`/api/action-plans/${planId}/kpis/${kpiId}`, 'DELETE'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-plan', planId] }),
  });
}

export function useCarryOverPreview(planId: string | null) {
  return useQuery<CarryOverPreview>({
    queryKey: ['carry-over-preview', planId],
    queryFn: () => {
      if (!planId) throw new Error('planId is required');
      return authFetch(`/api/action-plans/${planId}/close`).then(async r => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? 'Lỗi tải preview');
        return json;
      });
    },
    enabled: false,  // only fetch on manual refetch()
    staleTime: 0,
  });
}
