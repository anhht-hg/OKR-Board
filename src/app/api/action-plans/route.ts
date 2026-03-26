import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logCreated } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

export async function GET() {
  const plans = await prisma.actionPlan.findMany({
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
    include: { _count: { select: { goals: true, kpis: true } } },
  });
  return NextResponse.json(plans);
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { month, year, title, notes } = await req.json();

  if (!month || !year || !title) {
    return NextResponse.json({ error: 'month, year và title là bắt buộc' }, { status: 400 });
  }
  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'Tháng phải từ 1 đến 12' }, { status: 400 });
  }

  const existing = await prisma.actionPlan.findFirst({ where: { month, year } });
  if (existing) {
    return NextResponse.json({ error: `Đã có kế hoạch tháng ${month}/${year}` }, { status: 400 });
  }

  const plan = await prisma.actionPlan.create({
    data: { month, year, title, notes: notes || null },
  });
  await logCreated({ id: plan.id, title: plan.title, type: 'ActionPlan' });
  return NextResponse.json(plan, { status: 201 });
}
