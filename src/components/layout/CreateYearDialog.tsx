'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/apiFetch';
import { switchYear } from '@/context/YearContext';
import { OkrItem } from '@/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: number;
  sourceYear: number;
}

export function CreateYearDialog({ open, onOpenChange, year, sourceYear }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: objectives = [], isLoading, isError } = useQuery<OkrItem[]>({
    queryKey: ['year-source', sourceYear],
    queryFn: async () => {
      const res = await apiFetch(`/api/items?type=Objective&year=${sourceYear}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: open,
    staleTime: 0,
  });

  const allSelected = objectives.length > 0 && selected.length === objectives.length;

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleCreate() {
    setCreating(true);
    setError(null);
    try {
      const res = await apiFetch('/api/years', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, objectiveIds: selected }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Không tạo được năm mới. Vui lòng thử lại.');
      }
      switchYear(year); // loads the new year; keep the button disabled until then
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tạo được năm mới. Vui lòng thử lại.');
      setCreating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !creating && onOpenChange(o)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">Tạo năm {year}</DialogTitle>
          <DialogDescription>
            Chọn mục tiêu mang sang từ {sourceYear}. Các mục con được sao chép theo, trạng thái về
            &quot;Chưa bắt đầu&quot; và ngày để trống. Dữ liệu {sourceYear} không thay đổi.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p className="py-6 text-center text-sm text-gray-500">Đang tải mục tiêu...</p>
        ) : isError ? (
          <p role="alert" className="py-6 text-center text-sm text-red-600">Không tải được danh sách mục tiêu. Hãy đóng và mở lại.</p>
        ) : (
          <div className="space-y-2">
            {objectives.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected(allSelected ? [] : objectives.map((o) => o.id))}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
              </button>
            )}
            <div className="max-h-[45vh] overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100">
              {objectives.map((o) => (
                <label key={o.id} className="flex items-start gap-3 px-3 py-2.5 cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={selected.includes(o.id)}
                    onChange={() => toggle(o.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
                  />
                  <span className="flex-1 text-sm text-gray-800">{o.title}</span>
                  <span className="text-sm font-semibold text-gray-500 tabular-nums">{Math.round(o.progressPct)}%</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        <DialogFooter className="sm:items-center">
          <span className="text-xs text-gray-500 sm:mr-auto">
            {selected.length === 0 ? `Năm ${year} sẽ bắt đầu trống` : `Mang sang ${selected.length} mục tiêu`}
          </span>
          <Button variant="outline" size="sm" disabled={creating} onClick={() => onOpenChange(false)}>Huỷ</Button>
          <Button
            size="sm"
            onClick={handleCreate}
            disabled={creating || isLoading || isError}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {creating ? 'Đang tạo...' : `Tạo năm ${year}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
