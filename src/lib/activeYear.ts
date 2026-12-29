import 'server-only';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { YEAR_COOKIE, currentYear, resolveYear } from '@/lib/year';

export async function listYears(): Promise<number[]> {
  const rows = await prisma.okrYear.findMany({ orderBy: { year: 'asc' }, select: { year: true } });
  return rows.map((r) => r.year);
}

/** The year this visitor is looking at. */
export async function getActiveYear(): Promise<number> {
  const [years, jar] = await Promise.all([listYears(), cookies()]);
  const cookie = jar.get(YEAR_COOKIE)?.value;
  return resolveYear(years, cookie ? Number(cookie) : undefined, currentYear());
}
