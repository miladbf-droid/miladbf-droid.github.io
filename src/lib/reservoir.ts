/** A teaching model. All internal time steps are in seconds and storage is in m³. */
export const DT = 900;
export const DURATION = 96;
export const STEPS = DURATION * 3600 / DT;

export interface Interval {
  inflow: number;   // m³/s, sampled at the middle of the interval
  outflow: number;  // m³/s, mean over the interval
  storage: number;  // m³, at the end of the interval
}

/** Route a triangular pulse through a reservoir with instantaneous discharge S/K. */
export function simulate(hours = 6) {
  if (!Number.isFinite(hours) || hours < 1 || hours > 24) {
    throw new RangeError('Use a storage time constant between 1 and 24 hours.');
  }

  const k = hours * 3600;
  const response = -Math.expm1(-DT / k); // 1 − exp(−dt / K)
  const steps: Interval[] = [];
  let storage = 0;
  let inflowPeak = 0;
  let outflowPeak = 0;

  for (let i = 0; i < STEPS; i++) {
    const t = (i + 0.5) * DT / 3600;
    const inflow = Math.max(0, 12 - Math.abs(t - 12)) * 100 / 12;
    const next = storage + (inflow * k - storage) * response;
    const outflow = inflow - (next - storage) / DT;
    storage = next;
    steps.push({ inflow, outflow, storage });
    // Keep the first of any tied maxima, including the two intervals around hour 12.
    if (inflow > steps[inflowPeak]!.inflow) inflowPeak = i;
    if (outflow > steps[outflowPeak]!.outflow) outflowPeak = i;
  }

  const peakFlow = steps[outflowPeak]!.outflow;
  const reduction = 100 * (1 - peakFlow / steps[inflowPeak]!.inflow);
  const lagMinutes = (outflowPeak - inflowPeak) * DT / 60;
  return { hours, steps, inflowPeak, outflowPeak, peakFlow, reduction, lagMinutes };
}

export type Run = ReturnType<typeof simulate>;

/** Shared 0–96 h by 0–100 m³/s axes. Center both series on the same intervals. */
export function curve(run: Run, key: 'inflow' | 'outflow') {
  return 'M' + run.steps.map((s, i) => `${2 * i + 1},${(100 - s[key]).toFixed(2)}`).join(' ');
}

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ') || '0 h';
}

export function describeChange(run: Run) {
  return `${run.reduction.toFixed(1)}% lower and ${duration(run.lagMinutes)} later than peak inflow.`;
}

const volume = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function describeBalance(run: Run) {
  const remaining = run.steps[STEPS - 1]!.storage;
  const released = run.steps.reduce((sum, step) => sum + step.outflow * DT, 0);
  return `K = ${run.hours} h · ${volume.format(released)} m³ released, ${volume.format(remaining)} m³ stored (nearest m³).`;
}
