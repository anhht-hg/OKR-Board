'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { switchYear, useYear } from '@/context/YearContext';
import { CreateYearDialog } from './CreateYearDialog';

export function YearSwitcher() {
  const { isAdmin } = useAuth();
  const { years, active, next } = useYear();
  const [createOpen, setCreateOpen] = useState(false);

  if (active === null) return <div className="h-[60px]" />; // keeps the menu from jumping while loading

  return (
    <div className="px-3 pt-4 space-y-1.5">
      <Select value={String(active)} onValueChange={(v) => switchYear(Number(v))}>
        <SelectTrigger aria-label="Chọn năm OKR" className="w-full h-10 bg-white text-sm font-semibold text-gray-800">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[...years].reverse().map((y) => (
            <SelectItem key={y} value={String(y)}>Năm {y}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isAdmin && next !== null && (
        <>
          <button
            onClick={() => setCreateOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 transition-colors"
          >
            <Plus size={14} />
            Tạo năm mới
          </button>
          <CreateYearDialog open={createOpen} onOpenChange={setCreateOpen} year={next} sourceYear={Math.max(...years)} />
        </>
      )}
    </div>
  );
}
