'use client';

import { ArrowRightCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { CarryOverPreview } from '@/hooks/useActionPlan';
import { MONTH_NAMES } from '@/lib/constants';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentMonth: number;
  currentYear: number;
  preview: CarryOverPreview | undefined;
  isLoadingPreview: boolean;
  isConfirming: boolean;
  onConfirm: () => void;
}

export function CloseMonthDialog({
  open,
  onOpenChange,
  currentMonth,
  currentYear,
  preview,
  isLoadingPreview,
  isConfirming,
  onConfirm,
}: Props) {
  const nextMonth = preview?.nextMonth ?? (currentMonth === 12 ? 1 : currentMonth + 1);
  const nextYear  = preview?.nextYear  ?? (currentMonth === 12 ? currentYear + 1 : currentYear);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md flex flex-col max-h-[80vh]">
        {/* Header — fixed */}
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-base font-bold">
            Kết thúc {MONTH_NAMES[currentMonth]}/{currentYear}
          </DialogTitle>
          <DialogDescription>
            {preview && preview.totalItems > 0
              ? `${preview.totalItems} công việc chưa hoàn thành sẽ được chuyển sang ${MONTH_NAMES[nextMonth]}/${nextYear}.`
              : !isLoadingPreview
              ? `Kế hoạch tháng hiện tại sẽ được đánh dấu "Đã kết thúc".`
              : null}
          </DialogDescription>
        </DialogHeader>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto py-2 min-h-0">
          {isLoadingPreview ? (
            <div className="flex items-center justify-center py-6">
              <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : preview && preview.goals.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Mục tiêu chuyển sang {MONTH_NAMES[nextMonth]}/{nextYear}
              </p>
              {preview.goals.map((g, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100"
                >
                  <span className="text-xs font-medium text-gray-700 truncate">{g.title}</span>
                  <span className="text-[11px] font-bold text-amber-600 shrink-0 bg-amber-100 px-2 py-0.5 rounded-full">
                    {g.itemCount} việc
                  </span>
                </div>
              ))}
            </div>
          ) : preview ? (
            <div className="flex items-center gap-2 px-3 py-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <span className="text-xs text-emerald-700 font-medium">
                Tất cả công việc đã hoàn thành — không có gì cần chuyển.
              </span>
            </div>
          ) : null}
        </div>

        {/* Footer — fixed */}
        <DialogFooter className="shrink-0 pt-2 border-t border-gray-100">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isConfirming}
          >
            Huỷ
          </Button>
          <Button
            size="sm"
            onClick={onConfirm}
            disabled={isLoadingPreview || isConfirming}
            className="gap-1.5 bg-orange-500 hover:bg-orange-600 text-white"
          >
            <ArrowRightCircle size={14} />
            {isConfirming ? 'Đang xử lý...' : 'Kết thúc tháng'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
