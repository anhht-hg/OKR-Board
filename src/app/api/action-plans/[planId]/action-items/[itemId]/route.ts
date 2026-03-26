import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logFieldChange, logDeleted } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string; itemId: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId, itemId } = await params;
  const before = await prisma.actionItem.findUnique({
    where: { id: itemId },
    include: { goal: { select: { planId: true } } },
  });
  if (!before || before.goal.planId !== planId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const body = await req.json();
  const { task, expectedResult, pic, startDate, endDate, status, budget, okrLinkage } = body;

  const item = await prisma.actionItem.update({
    where: { id: itemId },
    data: {
      ...(task !== undefined && { task }),
      ...(expectedResult !== undefined && { expectedResult: expectedResult || null }),
      ...(pic !== undefined && { pic: pic || null }),
      ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(status !== undefined && { status }),
      ...(budget !== undefined && { budget: budget || null }),
      ...(okrLinkage !== undefined && { okrLinkage: okrLinkage || null }),
    },
  });
  const meta = { id: item.id, title: item.task, type: 'ActionItem' };
  if (task !== undefined)           await logFieldChange(meta, 'task', before.task, item.task);
  if (expectedResult !== undefined) await logFieldChange(meta, 'expectedResult', before.expectedResult, item.expectedResult);
  if (pic !== undefined)            await logFieldChange(meta, 'pic', before.pic, item.pic);
  if (startDate !== undefined)      await logFieldChange(meta, 'startDate', before.startDate, item.startDate);
  if (endDate !== undefined)        await logFieldChange(meta, 'endDate', before.endDate, item.endDate);
  if (status !== undefined)         await logFieldChange(meta, 'status', before.status, item.status);
  if (budget !== undefined)         await logFieldChange(meta, 'budget', before.budget, item.budget);
  if (okrLinkage !== undefined)     await logFieldChange(meta, 'okrLinkage', before.okrLinkage, item.okrLinkage);
  return NextResponse.json(item);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId, itemId } = await params;
  const item = await prisma.actionItem.findUnique({
    where: { id: itemId },
    include: { goal: { select: { planId: true } } },
  });
  if (!item || item.goal.planId !== planId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  await logDeleted({ id: item.id, title: item.task, type: 'ActionItem' });
  await prisma.actionItem.delete({ where: { id: itemId } });
  return NextResponse.json({ ok: true });
}
