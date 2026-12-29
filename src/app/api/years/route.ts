import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/apiAuth';
import { getActiveYear, listYears } from '@/lib/activeYear';
import { logCreated } from '@/lib/audit';
import { collectTree, currentYear, nextYear } from '@/lib/year';

export async function GET() {
  const [years, active] = await Promise.all([listYears(), getActiveYear()]);
  return NextResponse.json({ years, active, next: nextYear(years, currentYear()) });
}

// POST /api/years
// Body: { year: number, objectiveIds: string[] }
// Opens a new year, copying the chosen objectives of the latest year with their whole subtree.
export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { year, objectiveIds = [] } = await req.json();
  if (!Array.isArray(objectiveIds) || objectiveIds.some((id) => typeof id !== 'string')) {
    return NextResponse.json({ error: 'Danh sách mục tiêu không hợp lệ.' }, { status: 400 });
  }

  const years = await listYears();
  if (years.includes(year)) {
    return NextResponse.json({ error: `Năm ${year} đã tồn tại.` }, { status: 409 });
  }
  if (typeof year !== 'number' || year !== nextYear(years, currentYear())) {
    return NextResponse.json({ error: 'Chỉ có thể tạo năm kế tiếp.' }, { status: 400 });
  }

  const source = objectiveIds.length
    ? await prisma.okrItem.findMany({ where: { year: Math.max(...years) }, orderBy: { sortOrder: 'asc' } })
    : [];
  const roots = source.filter((i) => i.type === 'Objective' && objectiveIds.includes(i.id));
  if (roots.length !== new Set(objectiveIds).size) {
    return NextResponse.json({ error: 'Có mục tiêu không còn tồn tại. Vui lòng tải lại trang.' }, { status: 400 });
  }

  const tree = collectTree(source, objectiveIds);
  const newIds = new Map(tree.map((i) => [i.id, randomUUID() as string]));
  const copies = tree.map((item) => ({
    id: newIds.get(item.id)!,
    parentId: item.parentId ? newIds.get(item.parentId) ?? null : null,
    year,
    code: item.code,
    title: item.title,
    type: item.type,
    sortOrder: item.sortOrder,
    project: item.project,
    owner: item.owner,
    stakeholder: item.stakeholder,
    chotFlag: item.chotFlag,
    strategicPillar: item.strategicPillar,
    pic: item.pic,
    scope: item.scope,
    description: item.description,
    successMetric: item.successMetric,
    targetValue: item.targetValue,
    measureFormula: item.measureFormula,
    corporateKRLinkage: item.corporateKRLinkage,
    notes: item.notes,
    // status, progressPct, dates, deadline and isOptional start fresh from the schema defaults
  }));

  try {
    // All or nothing: a failed copy must not leave a half-filled year behind
    await prisma.$transaction([
      prisma.okrYear.create({ data: { year } }),
      ...(copies.length ? [prisma.okrItem.createMany({ data: copies })] : []),
    ]);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return NextResponse.json({ error: `Năm ${year} đã tồn tại.` }, { status: 409 });
    }
    throw e;
  }

  await Promise.all(
    roots.map((o) => logCreated({ id: newIds.get(o.id)!, title: o.title, type: o.type, code: o.code }))
  );

  return NextResponse.json({ year, copied: copies.length }, { status: 201 });
}
