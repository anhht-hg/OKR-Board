import { describe, it, expect } from 'vitest';
import { averageObjectives } from '@/lib/objectiveAverage';

const make = (pcts: number[], excluded: number[] = []) =>
  pcts.map((progressPct, i) => ({ progressPct, isOptional: excluded.includes(i) }));

describe('averageObjectives', () => {
  const pcts = [72, 66, 0, 70, 0, 80, 52];

  it('averages every objective when none is excluded', () => {
    expect(averageObjectives(make(pcts))).toEqual({ pct: 48.6, counted: 7 });
  });

  it('leaves excluded objectives out of both sum and count', () => {
    expect(averageObjectives(make(pcts, [2, 4]))).toEqual({ pct: 68, counted: 5 });
  });

  it('returns 0 when nothing is included', () => {
    expect(averageObjectives(make([50], [0]))).toEqual({ pct: 0, counted: 0 });
    expect(averageObjectives([])).toEqual({ pct: 0, counted: 0 });
  });
});
