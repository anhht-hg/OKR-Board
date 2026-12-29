import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { recalcAncestors } from '@/lib/progress';
import { STATUS_WEIGHT } from '@/lib/constants';
import { logCreated } from '@/lib/audit';
import { requireAdmin } from '@/lib/apiAuth';
import { getActiveYear, listYears } from '@/lib/activeYear';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const type = searchParams.get('type') || undefined;
  const project = searchParams.get('project') || undefined;
  const status = searchParams.get('status') || undefined;
  const search = searchParams.get('search') || undefined;
  const parentId = searchParams.get('parentId') || undefined;

  const where: Record<string, unknown> = {
    year: Number(searchParams.get('year')) || (await getActiveYear()),
  };
  if (type) where.type = type;
  if (project) where.project = project;
  if (status) where.status = status;
  if (parentId) where.parentId = parentId;
  if (search)
    where.title = { contains: search };

  const items = await prisma.okrItem.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }],
    include: { children: { orderBy: { sortOrder: 'asc' } } },
  });

  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await req.json();
  const {
    title,
    type,
    parentId,
    project,
    status = 'Chưa bắt đầu',
    startDate,
    endDate,
    owner,
    stakeholder,
    code,
    description,
    successMetric,
    targetValue,
    measureFormula,
    corporateKRLinkage,
    notes,
    strategicPillar,
    deadline,
    pic,
    scope,
    chotFlag,
    year: requestedYear,
  } = body;

  if (!title || !type) {
    return NextResponse.json({ error: 'title and type are required' }, { status: 400 });
  }

  const parent = parentId
    ? await prisma.okrItem.findUnique({ where: { id: parentId }, select: { project: true, year: true } })
    : null;
  if (parentId && !parent) {
    return NextResponse.json({ error: 'Mục cha không còn tồn tại.' }, { status: 400 });
  }

  // Children follow their parent; top-level items go to the year shown on the page that created them
  let year = parent?.year;
  if (year === undefined) {
    if (requestedYear !== undefined && !(await listYears()).includes(requestedYear)) {
      return NextResponse.json({ error: `Năm ${requestedYear} chưa được tạo.` }, { status: 400 });
    }
    year = (requestedYear as number | undefined) ?? (await getActiveYear());
  }

  // Get max sortOrder for same parent
  const maxOrder = await prisma.okrItem.findFirst({
    where: { parentId: parentId || null, year },
    orderBy: { sortOrder: 'desc' },
    select: { sortOrder: true },
  });

  // Auto-inherit project from parent if not explicitly provided
  const resolvedProject = project || parent?.project || null;

  const item = await prisma.okrItem.create({
    data: {
      title,
      type,
      year,
      parentId: parentId || null,
      project: resolvedProject,
      status,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      owner: owner || null,
      stakeholder: stakeholder || null,
      code: code || null,
      description: description || null,
      successMetric: successMetric || null,
      targetValue: targetValue || null,
      measureFormula: measureFormula || null,
      corporateKRLinkage: corporateKRLinkage || null,
      notes: notes || null,
      strategicPillar: strategicPillar || null,
      deadline: deadline || null,
      pic: pic || null,
      scope: scope || null,
      chotFlag: chotFlag || null,
      sortOrder: (maxOrder?.sortOrder ?? -1) + 1,
      progressPct: STATUS_WEIGHT[status as string] ?? 0,
    },
  });

  // Cascade progress up
  if (parentId) await recalcAncestors(item.id);

  // Audit log
  await logCreated({ id: item.id, title: item.title, type: item.type, code: item.code });

  return NextResponse.json(item, { status: 201 });
}
