export type Activity = { state: "active"; last: number } | { state: "inactive" | "unknown" };
export type Sample = { complete: boolean; timestamps: number[] };
export function classify(samples: Sample[], cutoff: number): Activity {
  const dates = samples.flatMap(s => s.timestamps).filter(t => t >= cutoff);
  if (dates.length) return { state: "active", last: Math.max(...dates) };
  return { state: samples.length && samples.every(s => s.complete) ? "inactive" : "unknown" };
}
