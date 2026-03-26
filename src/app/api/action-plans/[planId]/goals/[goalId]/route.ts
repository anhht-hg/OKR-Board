import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logFieldChange, logDeleted } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string; goalId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId, goalId } = await params;
  const before = await prisma.monthlyGoal.findUnique({ where: { id: goalId } });
  if (!before || before.planId !== planId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const { title, okrLinkage, expectedResult, sortOrder } = await req.json();

  const goal = await prisma.monthlyGoal.update({
    where: { id: goalId },
    data: {
      ...(title !== undefined && { title }),
      ...(okrLinkage !== undefined && { okrLinkage: okrLinkage || null }),
      ...(expectedResult !== undefined && { expectedResult: expectedResult || null }),
      ...(sortOrder !== undefined && { sortOrder }),
    },
    include: { actionItems: { orderBy: { sortOrder: 'asc' } } },
  });
  const meta = { id: goal.id, title: goal.title, type: 'MonthlyGoal' };
  if (title !== undefined) await logFieldChange(meta, 'title', before.title, goal.title);
  if (okrLinkage !== undefined) await logFieldChange(meta, 'okrLinkage', before.okrLinkage, goal.okrLinkage);
  if (expectedResult !== undefined) await logFieldChange(meta, 'expectedResult', before.expectedResult, goal.expectedResult);
  return NextResponse.json(goal);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId, goalId } = await params;
  const goal = await prisma.monthlyGoal.findUnique({ where: { id: goalId } });
  if (!goal || goal.planId !== planId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  await logDeleted({ id: goal.id, title: goal.title, type: 'MonthlyGoal' });
  await prisma.monthlyGoal.delete({ where: { id: goalId } });
  return NextResponse.json({ ok: true });
}
