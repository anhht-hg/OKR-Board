import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { logFieldChange } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';

type Params = { params: Promise<{ planId: string }> };

/**
 * POST /api/action-plans/[planId]/close
 *
 * Closes the current month's plan and rolls over all unfinished action items
 * (status !== 'Hoàn thành') to the next month's plan.
 *
 * - If the next month plan doesn't exist, it's created automatically.
 * - Goals are matched by title in the target plan; if a matching goal exists,
 *   items are appended to it. Otherwise a new goal is created.
 * - Returns { rolledOver, nextPlanId }
 */
/**
 * GET /api/action-plans/[planId]/close
 *
 * Dry-run preview: returns what would be carried over without mutating anything.
 * Returns { nextMonth, nextYear, goals: Array<{ title, itemCount }>, totalItems }
 */
export async function GET(_req: NextRequest, { params }: Params) {
  const { planId } = await params;
  const plan = await prisma.actionPlan.findUnique({
    where: { id: planId },
    include: {
      goals: {
        orderBy: { sortOrder: 'asc' },
        include: { actionItems: { orderBy: { sortOrder: 'asc' } } },
      },
    },
  });
  if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (plan.closedAt) return NextResponse.json({ error: 'Kế hoạch đã được kết thúc.' }, { status: 400 });

  const nextMonth = plan.month === 12 ? 1 : plan.month + 1;
  const nextYear  = plan.month === 12 ? plan.year + 1 : plan.year;

  const unfinishedGoals = plan.goals
    .map(g => ({
      title: g.title,
      itemCount: g.actionItems.filter(i => i.status !== 'Hoàn thành' && i.status !== 'Không làm').length,
    }))
    .filter(g => g.itemCount > 0);

  return NextResponse.json({
    nextMonth,
    nextYear,
    goals: unfinishedGoals,
    totalItems: unfinishedGoals.reduce((s, g) => s + g.itemCount, 0),
  });
}

export async function POST(_req: NextRequest, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { planId } = await params;
  try {

  // Load current plan with all goals + action items
  const plan = await prisma.actionPlan.findUnique({
    where: { id: planId },
    include: {
      goals: {
        orderBy: { sortOrder: 'asc' },
        include: { actionItems: { orderBy: { sortOrder: 'asc' } } },
      },
    },
  });
  if (!plan) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (plan.closedAt) return NextResponse.json({ error: 'Kế hoạch đã được kết thúc trước đó.' }, { status: 400 });

  // Calculate next month/year
  const nextMonth = plan.month === 12 ? 1 : plan.month + 1;
  const nextYear = plan.month === 12 ? plan.year + 1 : plan.year;

  // Collect unfinished items grouped by goal
  const unfinishedGoals = plan.goals
    .map(g => ({
      ...g,
      actionItems: g.actionItems.filter(i => i.status !== 'Hoàn thành' && i.status !== 'Không làm'),
    }))
    .filter(g => g.actionItems.length > 0);

  const rolledOver = unfinishedGoals.reduce((sum, g) => sum + g.actionItems.length, 0);

  // Find or create the next month's plan
  let nextPlan = await prisma.actionPlan.findFirst({ where: { month: nextMonth, year: nextYear } });
  if (!nextPlan) {
    nextPlan = await prisma.actionPlan.create({
      data: {
        month: nextMonth,
        year: nextYear,
        title: `Kế hoạch tháng ${nextMonth}/${nextYear}`,
      },
    });
  }

  // Roll over unfinished items into the next plan
  for (const srcGoal of unfinishedGoals) {
    // Match goal by title in target plan, or create it
    let targetGoal = await prisma.monthlyGoal.findFirst({
      where: { planId: nextPlan.id, title: srcGoal.title },
    });
    if (!targetGoal) {
      const maxOrder = await prisma.monthlyGoal.findFirst({
        where: { planId: nextPlan.id },
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      });
      targetGoal = await prisma.monthlyGoal.create({
        data: {
          planId: nextPlan.id,
          title: srcGoal.title,
          okrLinkage: srcGoal.okrLinkage,
          expectedResult: srcGoal.expectedResult,
          sortOrder: (maxOrder?.sortOrder ?? -1) + 1,
        },
      });
    }

    // Append action items to the target goal
    const maxItemOrder = await prisma.actionItem.findFirst({
      where: { goalId: targetGoal.id },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });
    let nextOrder = (maxItemOrder?.sortOrder ?? -1) + 1;

    for (const item of srcGoal.actionItems) {
      await prisma.actionItem.create({
        data: {
          goalId: targetGoal.id,
          task: item.task,
          expectedResult: item.expectedResult,
          pic: item.pic,
          startDate: null,   // reset dates — they're from the old month
          endDate: null,
          status: 'Chưa triển khai',  // reset status to not started
          budget: item.budget,
          okrLinkage: item.okrLinkage,
          carriedOver: true,
          sortOrder: nextOrder++,
        },
      });
    }
  }

  // Mark current plan as closed
  const closedPlan = await prisma.actionPlan.update({
    where: { id: planId },
    data: { closedAt: new Date() },
  });
  await logFieldChange(
    { id: closedPlan.id, title: closedPlan.title, type: 'ActionPlan' },
    'closedAt',
    null,
    `Đóng tháng — ${rolledOver} việc chuyển sang tháng ${nextMonth}/${nextYear}`,
  );

    return NextResponse.json({ rolledOver, nextPlanId: nextPlan.id });
  } catch (err) {
    console.error('[close plan]', err);
    return NextResponse.json({ error: 'Lỗi hệ thống khi kết thúc tháng.' }, { status: 500 });
  }
}
