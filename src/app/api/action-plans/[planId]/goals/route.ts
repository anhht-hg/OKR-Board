import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logCreated } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId } = await params;
  const { title, okrLinkage, expectedResult } = await req.json();

  if (!title) return NextResponse.json({ error: 'title là bắt buộc' }, { status: 400 });

  const max = await prisma.monthlyGoal.findFirst({
    where: { planId },
    orderBy: { sortOrder: 'desc' },
    select: { sortOrder: true },
  });

  const goal = await prisma.monthlyGoal.create({
    data: {
      planId,
      title,
      okrLinkage: okrLinkage || null,
      expectedResult: expectedResult || null,
      sortOrder: (max?.sortOrder ?? -1) + 1,
    },
    include: { actionItems: true },
  });
  await logCreated({ id: goal.id, title: goal.title, type: 'MonthlyGoal' });
  return NextResponse.json(goal, { status: 201 });
}
