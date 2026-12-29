'use client';

import { apiFetch } from '@/lib/apiFetch';
import { ReactNode, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { OkrItem } from '@/types';
import { TYPE_COLORS, TYPE_LABELS, STATUS_DOT } from '@/lib/constants';
import { Badge } from '@/components/ui/badge';
import { ChevronRight, ChevronDown, Trash2 } from 'lucide-react';
import { SortableChildren } from './SortableChildren';
import { useTreeContext } from '@/context/TreeContext';
import { isOverdue } from '@/lib/dateUtils';
import { nextStatus } from '@/lib/statusUtils';
import { useAuth } from '@/context/AuthContext';

interface Props {
  item: OkrItem;
  onItemClick: (id: string) => void;
  dragHandle?: ReactNode;
}

export function KeyResultNode({ item, onItemClick, dragHandle }: Props) {
  const [expanded, setExpanded] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const { compact } = useTreeContext();
  const hasChildren = item.children && item.children.length > 0;
  const overdue = isOverdue(item.endDate, item.status, item.completedAt);

  return (
    <div className="border-b border-[#e0e0e0] last:border-0">
      <div className="group flex items-center gap-2 py-3 px-5 hover:bg-[#f8f9fa] border-l-[3px] border-slate-500">
        {dragHandle}
        <button
          className="text-[#5f6368] w-4 flex-shrink-0"
          onClick={() => hasChildren && setExpanded((e) => !e)}
        >
          {hasChildren ? (
            expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />
          ) : (
            <span className="block w-3 h-px bg-[#e0e0e0]" />
          )}
        </button>

        <Badge className={`text-[9px] px-1.5 py-0 flex-shrink-0 ${TYPE_COLORS[item.type]}`}>
          {TYPE_LABELS[item.type]}
        </Badge>
        {overdue && <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-200 flex-shrink-0" title="Trễ hạn" />}

        {/* Clickable title */}
        <button
          className="flex-1 text-sm text-[#202124] text-left hover:text-blue-600 cursor-pointer pl-1 truncate"
          onClick={() => onItemClick(item.id)}
        >
          {item.code && <span className="font-bold text-gray-400 mr-1.5 text-xs">{item.code}</span>}
          {item.title}
        </button>

        <div className="flex items-center gap-2 flex-shrink-0">
          {isAdmin ? (
            <button
              className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${STATUS_DOT[item.status] || 'bg-[#5f6368]'} hover:scale-125 transition-transform cursor-pointer`}
              title={`${item.status} → nhấn để đổi`}
              onClick={async (e) => {
                e.stopPropagation();
                const res = await apiFetch(`/api/items/${item.id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ status: nextStatus(item.status) }),
                });
                if (res.ok) router.refresh();
              }}
            />
          ) : (
            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${STATUS_DOT[item.status] || 'bg-[#5f6368]'}`} title={item.status} />
          )}
          {isAdmin && (
            <button
              className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 border border-red-100 flex-shrink-0"
              title="Xóa"
              onClick={async (e) => {
                e.stopPropagation();
                if (!confirm(`Xóa "${item.title}"?\nHành động này không thể hoàn tác.`)) return;
                const res = await apiFetch(`/api/items/${item.id}`, { method: 'DELETE' });
                if (res.ok) { queryClient.invalidateQueries({ queryKey: ['objectives'] }); router.refresh(); }
              }}
            >
              <Trash2 size={11} /> Xóa
            </button>
          )}
        </div>
        {!compact && (
          <div className="flex items-center gap-1.5 flex-shrink-0 w-28">
            <div className="flex-1 h-1 bg-[#e8f0fe] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${item.progressPct > 100 ? 'bg-gradient-to-r from-violet-500 to-amber-400' : 'bg-[#1a73e8]'}`}
                style={{ width: `${Math.min(Math.round(item.progressPct), 100)}%` }}
              />
            </div>
            <span className={`text-xs w-7 text-right font-semibold ${item.progressPct > 100 ? 'text-violet-600' : 'text-[#5f6368]'}`}>
              {Math.round(item.progressPct)}%
            </span>
          </div>
        )}
      </div>

      {expanded && hasChildren && (
        <div className="border-t border-[#f1f3f4]">
          <SortableChildren items={item.children!} depth={1} onItemClick={onItemClick} />
        </div>
      )}
    </div>
  );
}
