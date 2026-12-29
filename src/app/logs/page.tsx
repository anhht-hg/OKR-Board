'use client';

import { apiFetch } from '@/lib/apiFetch';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ALL_TYPES, TYPE_LABELS, TYPE_COLORS, STATUS_BADGE_COLORS, AUDIT_FIELD_LABELS,
  PLAN_TYPES, PLAN_TYPE_LABELS, PLAN_TYPE_COLORS, PLAN_FIELD_LABELS,
} from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Search, RefreshCw, ChevronLeft, ChevronRight, History, ClipboardList } from 'lucide-react';

interface AuditLog {
  id: string;
  createdAt: string;
  changedBy: string | null;
  itemId: string;
  itemTitle: string;
  itemType: string;
  itemCode: string | null;
  action: 'CREATED' | 'UPDATED' | 'DELETED';
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
}

const ACTION_STYLES = {
  CREATED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  UPDATED: 'bg-blue-100 text-blue-700 border-blue-200',
  DELETED: 'bg-red-100 text-red-700 border-red-200',
};

const ACTION_LABELS = {
  CREATED: 'Tạo mới',
  UPDATED: 'Cập nhật',
  DELETED: 'Xóa',
};

const OKR_FIELDS = Object.keys(AUDIT_FIELD_LABELS);
const PLAN_FIELDS = Object.keys(PLAN_FIELD_LABELS);

// ─── Shared helpers ───────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

function formatValue(val: string | null, field?: string | null, dim?: boolean) {
  if (!val) return <span className="text-gray-300 text-xs">—</span>;
  if (field === 'status' && STATUS_BADGE_COLORS[val]) {
    return (
      <span className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border',
        STATUS_BADGE_COLORS[val],
        dim && 'opacity-50 line-through'
      )}>
        {val}
      </span>
    );
  }
  if (field === 'isOptional') val = val === 'true' ? 'Có' : 'Không';
  if (/^\d{4}-\d{2}-\d{2}T/.test(val)) {
    return <span className={cn('text-xs', dim ? 'text-gray-400 line-through' : 'text-gray-700')}>{new Date(val).toLocaleDateString('vi-VN')}</span>;
  }
  return <span className={cn('text-xs', dim ? 'text-gray-400 line-through' : 'text-gray-800 font-medium')}>{val}</span>;
}

// ─── Log table ────────────────────────────────────────────────────────────────

function LogTable({
  logs, loading, typeLabels, typeColors, fieldLabels, isPlan,
}: {
  logs: AuditLog[];
  loading: boolean;
  typeLabels: Record<string, string>;
  typeColors: Record<string, string>;
  fieldLabels: Record<string, string>;
  isPlan: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <colgroup>
          <col className="w-[130px]" />
          <col className="w-[100px]" />
          <col className="w-[140px]" />
          <col />
          <col className="w-[100px]" />
          <col className="w-[120px]" />
          <col className="w-[150px]" />
          <col className="w-[150px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50/60">
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Thời gian</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Người thực hiện</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Loại</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tên {isPlan ? 'mục' : 'item'}</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">Hành động</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Trường</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Giá trị cũ</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Giá trị mới</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {loading && (
            <tr>
              <td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">
                <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-400" />
                Đang tải...
              </td>
            </tr>
          )}
          {!loading && logs.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">
                Không có bản ghi nào phù hợp
              </td>
            </tr>
          )}
          {!loading && logs.map(log => (
            <tr key={log.id} className="hover:bg-gray-50/50 transition-colors align-middle">
              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500 font-mono">
                {formatDate(log.createdAt)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {log.changedBy ? (
                  <div className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                      <span className="text-white text-[9px] font-bold uppercase">{log.changedBy.slice(0, 2)}</span>
                    </div>
                    <span className="text-xs font-medium text-gray-700">{log.changedBy}</span>
                  </div>
                ) : (
                  <span className="text-gray-300 text-xs">—</span>
                )}
              </td>
              <td className="px-4 py-3">
                <span className={cn(
                  'text-[10px] font-bold px-2 py-1 rounded whitespace-nowrap',
                  typeColors[log.itemType] ?? 'bg-slate-100 text-slate-600'
                )}>
                  {typeLabels[log.itemType] ?? log.itemType}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="min-w-0">
                  {log.itemCode && (
                    <span className="text-[10px] text-gray-400 font-mono block leading-tight mb-0.5">{log.itemCode}</span>
                  )}
                  <span className="text-sm text-gray-800 font-medium line-clamp-2 leading-snug">
                    {log.itemTitle}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <Badge className={cn('text-xs border font-semibold', ACTION_STYLES[log.action])}>
                  {ACTION_LABELS[log.action]}
                </Badge>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-600">
                {log.field ? (fieldLabels[log.field] ?? log.field) : (
                  <span className="text-gray-300">—</span>
                )}
              </td>
              <td className="px-4 py-3 max-w-[160px]">
                <div className="line-clamp-2">{formatValue(log.oldValue, log.field, true)}</div>
              </td>
              <td className="px-4 py-3 max-w-[160px]">
                <div className="line-clamp-2">{formatValue(log.newValue, log.field, false)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

type Tab = 'okr' | 'plan';

export default function LogsPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('okr');

  // Shared filters
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [itemType, setItemType] = useState('');
  const [field, setField] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Data
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const limit = 50;

  const fetchLogs = useCallback(async (p = 1, overrides?: {
    search?: string; action?: string; itemType?: string; field?: string; dateFrom?: string; dateTo?: string; tab?: Tab;
  }) => {
    setLoading(true);
    const s   = overrides?.search    ?? search;
    const a   = overrides?.action    ?? action;
    const it  = overrides?.itemType  ?? itemType;
    const f   = overrides?.field     ?? field;
    const df  = overrides?.dateFrom  ?? dateFrom;
    const dt  = overrides?.dateTo    ?? dateTo;
    const tb  = overrides?.tab       ?? tab;

    const activeTypes = tb === 'okr' ? ALL_TYPES : [...PLAN_TYPES];

    const params = new URLSearchParams({ page: String(p), limit: String(limit) });
    if (s.trim()) params.set('search', s.trim());
    if (a) params.set('action', a);
    // If user picked a specific type filter use it, otherwise filter by tab group
    if (it) {
      params.set('itemType', it);
    } else {
      params.set('itemTypes', activeTypes.join(','));
    }
    if (f) params.set('field', f);
    if (df) params.set('dateFrom', df);
    if (dt) params.set('dateTo', dt);

    try {
      const res = await apiFetch(`/api/audit-logs?${params}`);
      if (res.status === 403) { router.push('/login'); return; }
      const data = await res.json();
      setLogs(data.logs ?? []);
      setTotal(data.total ?? 0);
      setPage(p);
    } finally {
      setLoading(false);
    }
  }, [search, action, itemType, field, dateFrom, dateTo, tab, router]);

  useEffect(() => {
    if (isAdmin === false) { router.push('/'); return; }
    if (isAdmin) fetchLogs(1);
  }, [isAdmin, router, fetchLogs]);

  // Re-fetch when tab changes, reset filters
  function switchTab(t: Tab) {
    setTab(t);
    setSearch(''); setAction(''); setItemType(''); setField('');
    setDateFrom(''); setDateTo('');
    fetchLogs(1, { search: '', action: '', itemType: '', field: '', dateFrom: '', dateTo: '', tab: t });
  }

  const totalPages = Math.ceil(total / limit);

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault();
    fetchLogs(1);
  }

  function clearFilters() {
    setSearch(''); setAction(''); setItemType(''); setField('');
    setDateFrom(''); setDateTo('');
    fetchLogs(1, { search: '', action: '', itemType: '', field: '', dateFrom: '', dateTo: '' });
  }

  const isPlan = tab === 'plan';
  const currentTypeLabels = isPlan ? PLAN_TYPE_LABELS : TYPE_LABELS;
  const currentTypeColors = isPlan ? PLAN_TYPE_COLORS : TYPE_COLORS;
  const currentFieldLabels = isPlan ? PLAN_FIELD_LABELS : AUDIT_FIELD_LABELS;
  const currentTypes = isPlan ? [...PLAN_TYPES] : ALL_TYPES;
  const currentFields = isPlan ? PLAN_FIELDS : OKR_FIELDS;

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
            <History size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Nhật ký thay đổi</h1>
            <p className="text-xs text-gray-400 mt-0.5">Lịch sử toàn bộ thay đổi trong hệ thống</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">{total.toLocaleString()} bản ghi</span>
          <Button variant="outline" size="sm" onClick={() => fetchLogs(page)} disabled={loading}>
            <RefreshCw size={13} className={cn('mr-1.5', loading && 'animate-spin')} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        <button
          onClick={() => switchTab('okr')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all',
            tab === 'okr'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          )}
        >
          <History size={14} />
          OKR Items
        </button>
        <button
          onClick={() => switchTab('plan')}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all',
            tab === 'plan'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          )}
        >
          <ClipboardList size={14} />
          Kế hoạch tháng
        </button>
      </div>

      {/* Filter bar */}
      <form onSubmit={handleFilterSubmit} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder={isPlan ? 'Tìm tên công việc / mục tiêu...' : 'Tìm tên item...'}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-9 text-sm"
            />
          </div>

          <Select value={action} onValueChange={setAction}>
            <SelectTrigger className="h-9 w-36 text-sm">
              <SelectValue placeholder="Loại thay đổi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CREATED">Tạo mới</SelectItem>
              <SelectItem value="UPDATED">Cập nhật</SelectItem>
              <SelectItem value="DELETED">Xóa</SelectItem>
            </SelectContent>
          </Select>

          <Select value={itemType} onValueChange={setItemType}>
            <SelectTrigger className="h-9 w-44 text-sm">
              <SelectValue placeholder="Loại mục" />
            </SelectTrigger>
            <SelectContent>
              {currentTypes.map(t => (
                <SelectItem key={t} value={t}>{currentTypeLabels[t] ?? t}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={field} onValueChange={setField}>
            <SelectTrigger className="h-9 w-44 text-sm">
              <SelectValue placeholder="Trường thay đổi" />
            </SelectTrigger>
            <SelectContent>
              {currentFields.map(f => (
                <SelectItem key={f} value={f}>{currentFieldLabels[f] ?? f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500 whitespace-nowrap">Từ ngày</label>
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9 text-sm w-36" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500 whitespace-nowrap">Đến ngày</label>
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9 text-sm w-36" />
          </div>
          <div className="flex gap-2 ml-auto">
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-sm">
              Xóa bộ lọc
            </Button>
            <Button type="submit" size="sm" className="h-9 text-sm bg-indigo-600 hover:bg-indigo-700">
              <Search size={13} className="mr-1.5" />
              Lọc
            </Button>
          </div>
        </div>
      </form>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <LogTable
          logs={logs}
          loading={loading}
          typeLabels={currentTypeLabels}
          typeColors={currentTypeColors}
          fieldLabels={currentFieldLabels}
          isPlan={isPlan}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/40">
            <span className="text-xs text-gray-400">
              Trang {page} / {totalPages} ({total} bản ghi)
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => fetchLogs(page - 1)} disabled={page <= 1 || loading} className="h-7 w-7 p-0">
                <ChevronLeft size={14} />
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                const p = start + i;
                return (
                  <Button key={p} variant={p === page ? 'default' : 'outline'} size="sm" onClick={() => fetchLogs(p)} disabled={loading}
                    className={cn('h-7 w-7 p-0 text-xs', p === page && 'bg-indigo-600 hover:bg-indigo-700')}>
                    {p}
                  </Button>
                );
              })}
              <Button variant="outline" size="sm" onClick={() => fetchLogs(page + 1)} disabled={page >= totalPages || loading} className="h-7 w-7 p-0">
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
