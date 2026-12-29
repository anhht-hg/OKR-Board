'use client';

import { startTransition, useOptimistic, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardStats } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/apiFetch';
import { averageObjectives } from '@/lib/objectiveAverage';
import { ObjectiveCard } from './ObjectiveCard';

interface Props {
  stats: DashboardStats;
  selectedObjId: string | null;
  onSelect: (id: string | null) => void;
}

function getAvgProgressBarColor(pct: number) {
  if (pct >= 70) return 'bg-emerald-500';
  if (pct >= 40) return 'bg-blue-500';
  return 'bg-blue-600';
}

export function ObjectiveCardsPanel({ stats, selectedObjId, onSelect }: Props) {
  const router = useRouter();
  const { isAdmin } = useAuth();
  // Choices still being saved. React drops them once the refreshed server data arrives.
  const [saving, addSaving] = useOptimistic(
    {} as Record<string, boolean>,
    (prev, next: Record<string, boolean>) => ({ ...prev, ...next })
  );
  const [saveError, setSaveError] = useState<string | null>(null);

  const objectives = stats.objectivesWithChildren.map((o) => ({
    ...o,
    isOptional: saving[o.id] ?? o.isOptional,
  }));
  const { pct: avgPct, counted } = averageObjectives(objectives);

  function toggleCounted(id: string, isCounted: boolean) {
    setSaveError(null);
    startTransition(async () => {
      addSaving({ [id]: !isCounted });
      try {
        const res = await apiFetch(`/api/items/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isOptional: !isCounted }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        startTransition(() => router.refresh());
      } catch {
        setSaveError('Không lưu được lựa chọn. Vui lòng thử lại.');
      }
    });
  }

  if (objectives.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-12 text-center">
        <p className="text-base font-semibold text-gray-800">Năm {stats.year} chưa có mục tiêu nào</p>
        {isAdmin && (
          <Link href="/objectives" className="mt-2 inline-block text-sm font-medium text-blue-600 hover:underline">
            Thêm mục tiêu trong OKR Tree
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6 py-6">
      {/* Overall progress */}
      <div className="mb-4">
        <div className="flex items-end gap-3">
          <div className="text-5xl font-bold text-gray-900 tracking-tight">
            {avgPct}
            <span className="text-3xl">%</span>
          </div>
          <div className="mb-2 text-xs text-gray-400">
            {counted === 0
              ? 'chưa chọn mục tiêu nào để tính'
              : counted === objectives.length
                ? `trung bình ${counted} objectives`
                : `trung bình ${counted}/${objectives.length} objectives`}
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-1">Tiến độ trung bình toàn bộ OKR</p>
        {saveError && <p role="alert" className="text-sm text-rose-600 mt-1">{saveError}</p>}
      </div>

      {/* Overall progress bar */}
      <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden mb-6">
        <div
          className={`h-full rounded-full transition-all duration-700 ${getAvgProgressBarColor(avgPct)}`}
          style={{ width: `${Math.min(avgPct, 100)}%` }}
        />
      </div>

      {/* Filter hint */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs text-gray-400">Lọc theo mục tiêu:</span>
        <button
          onClick={() => onSelect(null)}
          className={`text-xs font-semibold px-3 py-1 rounded-full border transition-all ${
            selectedObjId === null
              ? 'bg-gray-800 text-white border-gray-800'
              : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'
          }`}
        >
          Tất cả
        </button>
      </div>

      {/* Objective cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {objectives.map((obj, i) => (
          <ObjectiveCard
            key={obj.id}
            objective={obj}
            isSelected={selectedObjId === obj.id}
            onClick={() => onSelect(selectedObjId === obj.id ? null : obj.id)}
            colorIndex={i}
            isSaving={obj.id in saving}
            onToggleCounted={isAdmin ? (isCounted) => toggleCounted(obj.id, isCounted) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
