/**
 * Overall OKR progress: plain average of the Objectives that count toward it.
 * Objectives with isOptional = true are tracked but left out of the average.
 */
export function averageObjectives(
  objectives: { progressPct: number; isOptional: boolean }[]
): { pct: number; counted: number } {
  const included = objectives.filter((o) => !o.isOptional);
  if (included.length === 0) return { pct: 0, counted: 0 };
  const sum = included.reduce((s, o) => s + o.progressPct, 0);
  return { pct: parseFloat((sum / included.length).toFixed(1)), counted: included.length };
}
