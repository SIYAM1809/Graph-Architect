export type Sample = {
  task: string;
  source: string;
  ms: number;
  outcome: 'accepted' | 'invalid' | 'unavailable' | 'cancelled';
};
let samples: Sample[] = [];
const listeners = new Set<() => void>();
export const readSamples = () => samples;
export const listen = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
function update(next: Sample[]) {
  samples = next;
  for (const fn of listeners) fn();
}
export function clearSamples() {
  update([]);
}
export function measure(task: string, source: string) {
  const start = performance.now();
  return (outcome: Sample['outcome']) =>
    update([
      { task, source, ms: Math.round(performance.now() - start), outcome },
      ...samples.slice(0, 99),
    ]);
}
export function metrics(data: Sample[]) {
  const attempts = data.filter((s) => s.outcome !== 'cancelled');
  const latencies = attempts.map((s) => s.ms).sort((a, b) => a - b);
  return {
    count: attempts.length,
    accepted: attempts.filter((s) => s.outcome === 'accepted').length,
    p95: latencies[Math.ceil(latencies.length * 0.95) - 1] ?? 0,
  };
}
