import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logFieldChange, logDeleted } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { planId } = await params;
  const plan = await prisma.actionPlan.findUnique({
    where: { id: planId },
    include: {
      goals: {
        orderBy: { sortOrder: 'asc' },
        include: { actionItems: { orderBy: { sortOrder: 'asc' } } },
      },
      kpis: { orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(plan);
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId } = await params;
  const { title, notes } = await req.json();

  const before = await prisma.actionPlan.findUnique({ where: { id: planId } });
  if (!before) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const plan = await prisma.actionPlan.update({
    where: { id: planId },
    data: {
      ...(title !== undefined && { title }),
      ...(notes !== undefined && { notes: notes || null }),
    },
  });
  const meta = { id: plan.id, title: plan.title, type: 'ActionPlan' };
  if (title !== undefined) await logFieldChange(meta, 'title', before.title, plan.title);
  if (notes !== undefined) await logFieldChange(meta, 'notes', before.notes, plan.notes);
  return NextResponse.json(plan);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId } = await params;
  const plan = await prisma.actionPlan.findUnique({ where: { id: planId } });
  if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await logDeleted({ id: plan.id, title: plan.title, type: 'ActionPlan' });
  await prisma.actionPlan.delete({ where: { id: planId } });
  return NextResponse.json({ ok: true });
}
