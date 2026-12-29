import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getActiveYear } from '@/lib/activeYear';

export async function GET() {
  const objectives = await prisma.okrItem.findMany({
    where: { type: 'Objective', year: await getActiveYear() },
    orderBy: { sortOrder: 'asc' },
    include: {
      children: {
        orderBy: { sortOrder: 'asc' },
        include: {
          children: {
            orderBy: { sortOrder: 'asc' },
            include: {
              children: {
                orderBy: { sortOrder: 'asc' },
                include: {
                  children: { orderBy: { sortOrder: 'asc' } },
                },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json(objectives);
}
