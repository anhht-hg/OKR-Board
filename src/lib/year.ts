/** Year rules shared by server and client. */
export const YEAR_COOKIE = 'okr_year';
export const YEAR_COOKIE_SECONDS = 60 * 60 * 8;

/** Calendar year in Vietnam (the server itself runs in UTC). */
export function currentYear(now = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(now));
}

/** The chosen year if it exists, otherwise the latest one that has already started. */
export function resolveYear(years: number[], wanted: number | undefined, thisYear: number): number {
  if (wanted !== undefined && years.includes(wanted)) return wanted;
  const started = years.filter((y) => y <= thisYear);
  if (started.length) return Math.max(...started);
  return years.length ? Math.min(...years) : thisYear;
}

/** The only year that may be created next, or null when next year already exists. */
export function nextYear(years: number[], thisYear: number): number | null {
  const next = years.length ? Math.max(...years) + 1 : thisYear;
  return next <= thisYear + 1 ? next : null;
}

interface CopyNode {
  id: string;
  parentId: string | null;
}

/** Selected roots plus all their descendants, parents always before children. */
export function collectTree<T extends CopyNode>(items: T[], rootIds: string[]): T[] {
  const byParent = new Map<string, T[]>();
  for (const item of items) {
    if (item.parentId) byParent.set(item.parentId, [...(byParent.get(item.parentId) ?? []), item]);
  }
  const result = items.filter((i) => rootIds.includes(i.id));
  const seen = new Set(result.map((i) => i.id));
  for (let i = 0; i < result.length; i++) {
    for (const child of byParent.get(result[i].id) ?? []) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      result.push(child);
    }
  }
  return result;
}
