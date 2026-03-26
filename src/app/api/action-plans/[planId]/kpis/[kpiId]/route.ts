import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logFieldChange, logDeleted } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string; kpiId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId, kpiId } = await params;
  const before = await prisma.kpiItem.findUnique({ where: { id: kpiId } });
  if (!before || before.planId !== planId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const { metric, target, actual, note } = await req.json();

  const kpi = await prisma.kpiItem.update({
    where: { id: kpiId },
    data: {
      ...(metric !== undefined && { metric }),
      ...(target !== undefined && { target: target || null }),
      ...(actual !== undefined && { actual: actual || null }),
      ...(note !== undefined && { note: note || null }),
    },
  });
  const meta = { id: kpi.id, title: kpi.metric, type: 'KpiItem' };
  if (metric !== undefined) await logFieldChange(meta, 'metric', before.metric, kpi.metric);
  if (target !== undefined) await logFieldChange(meta, 'target', before.target, kpi.target);
  if (actual !== undefined) await logFieldChange(meta, 'actual', before.actual, kpi.actual);
  if (note !== undefined)   await logFieldChange(meta, 'note', before.note, kpi.note);
  return NextResponse.json(kpi);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId, kpiId } = await params;
  const kpi = await prisma.kpiItem.findUnique({ where: { id: kpiId } });
  if (!kpi || kpi.planId !== planId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  await logDeleted({ id: kpi.id, title: kpi.metric, type: 'KpiItem' });
  await prisma.kpiItem.delete({ where: { id: kpiId } });
  return NextResponse.json({ ok: true });
}
