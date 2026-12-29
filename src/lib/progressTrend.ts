const TREND_COLORS = ['#3b82f6', '#10b981', '#f97316', '#8b5cf6', '#ec4899', '#06b6d4'];

interface TrendObjective {
  id: string;
  code: string | null;
  title: string;
  progressPct: number;
  startDate: Date | string | null;
}

/** Simulated weekly growth up to each objective's current progress, within the given year. */
export function buildProgressTrend(objectives: TrendObjective[], year: number, now = new Date()) {
  const rangeStart = new Date(`${year}-01-01`);
  const yearEnd = new Date(`${year}-12-31`);
  const rangeEnd = now < rangeStart ? rangeStart : now > yearEnd ? yearEnd : now;

  const weeks: Date[] = [];
  const cur = new Date(rangeStart);
  while (cur <= rangeEnd) { weeks.push(new Date(cur)); cur.setDate(cur.getDate() + 7); }
  if (weeks[weeks.length - 1] < rangeEnd) weeks.push(new Date(rangeEnd));

  const series = objectives.map((o, i) => ({
    id: o.id, code: o.code, title: o.title,
    color: TREND_COLORS[i % TREND_COLORS.length],
    currentPct: Math.round(o.progressPct),
  }));

  const points = weeks.map((weekDate) => {
    const point: { week: string; date: string; [key: string]: number | string } = {
      week: `${weekDate.getDate()}/${weekDate.getMonth() + 1}`,
      date: weekDate.toISOString(),
    };
    for (const o of objectives) {
      const objStart = o.startDate ? new Date(o.startDate) : rangeStart;
      const totalMs = rangeEnd.getTime() - objStart.getTime();
      const elapsedMs = weekDate.getTime() - objStart.getTime();
      point[o.id] = elapsedMs <= 0 || totalMs <= 0
        ? 0
        : Math.round(Math.round(o.progressPct) * Math.pow(Math.min(elapsedMs / totalMs, 1), 1.4));
    }
    return point;
  });

  return { series, points };
}
