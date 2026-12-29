import { describe, it, expect } from 'vitest';
import { collectTree, currentYear, nextYear, resolveYear } from '@/lib/year';
import { buildProgressTrend } from '@/lib/progressTrend';

describe('currentYear', () => {
  it('follows Vietnam time, not UTC', () => {
    expect(currentYear(new Date('2026-12-31T16:59:00Z'))).toBe(2026);
    expect(currentYear(new Date('2026-12-31T17:00:00Z'))).toBe(2027);
  });
});

describe('resolveYear', () => {
  it('uses the chosen year only if it exists', () => {
    expect(resolveYear([2026, 2027], 2027, 2026)).toBe(2027);
    expect(resolveYear([2026, 2027], 2030, 2026)).toBe(2026);
    expect(resolveYear([2026, 2027], NaN, 2026)).toBe(2026);
  });
  it('defaults to the current year, or the latest started one', () => {
    expect(resolveYear([2026, 2027], undefined, 2026)).toBe(2026);
    expect(resolveYear([2026, 2027], undefined, 2027)).toBe(2027);
    expect(resolveYear([2026], undefined, 2027)).toBe(2026);
  });
});

describe('nextYear', () => {
  it('allows one year ahead at most', () => {
    expect(nextYear([2026], 2026)).toBe(2027);
    expect(nextYear([2026, 2027], 2026)).toBeNull();
    expect(nextYear([2026, 2027], 2027)).toBe(2028);
  });
});

describe('collectTree', () => {
  const items = [
    { id: 'uc', parentId: 'kr' }, { id: 'kr', parentId: 'a' },
    { id: 'a', parentId: null }, { id: 'b', parentId: null }, { id: 'b1', parentId: 'b' },
  ];
  it('takes only the chosen subtree, parents first', () => {
    expect(collectTree(items, ['a']).map((i) => i.id)).toEqual(['a', 'kr', 'uc']);
    expect(collectTree(items, [])).toEqual([]);
  });
});

describe('buildProgressTrend', () => {
  const objective = { id: 'o', code: '01', title: 'O', progressPct: 80, startDate: null };
  it('stops at the end of a past year with the final progress', () => {
    const { points } = buildProgressTrend([objective], 2026, new Date('2027-03-01'));
    expect(points[points.length - 1].date.slice(0, 10)).toBe('2026-12-31');
    expect(points[points.length - 1].o).toBe(80);
  });
  it('has a single starting point for a year that has not begun', () => {
    expect(buildProgressTrend([objective], 2027, new Date('2026-12-29')).points).toHaveLength(1);
  });
});
