import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logCreated } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId } = await params;
  const { metric, target, actual, note } = await req.json();

  if (!metric) return NextResponse.json({ error: 'metric là bắt buộc' }, { status: 400 });

  const max = await prisma.kpiItem.findFirst({
    where: { planId },
    orderBy: { sortOrder: 'desc' },
    select: { sortOrder: true },
  });

  const kpi = await prisma.kpiItem.create({
    data: {
      planId,
      metric,
      target: target || null,
      actual: actual || null,
      note: note || null,
      sortOrder: (max?.sortOrder ?? -1) + 1,
    },
  });
  await logCreated({ id: kpi.id, title: kpi.metric, type: 'KpiItem' });
  return NextResponse.json(kpi, { status: 201 });
}
