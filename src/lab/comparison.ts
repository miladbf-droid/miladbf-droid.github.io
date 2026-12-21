import { simulate } from '../lib/reservoir'

// Compare the same synthetic pulse and time grid as the hydrograph. Storage is
// the largest end-of-interval volume. Peak flow is a 15-minute interval mean.
function setting(hours: number) {
  const { peakFlow, lagMinutes, steps } = simulate(hours)
  const volume = Math.max(...steps.map(s => s.storage))
  return { hours, peakFlow, volume, lagMinutes }
}

/** Minimize both objectives using full precision, before rounding for display. */
export function compareSettings() {
  const runs = Array.from({ length: 24 }, (_, i) => setting(i + 1))
  return runs.map(run => ({
    ...run,
    efficient: !runs.some(other =>
      other.volume <= run.volume && other.peakFlow <= run.peakFlow &&
      (other.volume < run.volume || other.peakFlow < run.peakFlow)),
  }))
}

export type Setting = ReturnType<typeof compareSettings>[number]
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
export const volumeText = (r: Setting) => formatter.format(r.volume) + ' m³'
export const peakText = (r: Setting) => r.peakFlow.toFixed(1) + ' m³/s'

// Fixed axes for this pulse only. Horizontal values are in millions of m³.
export const x = (volume: number) => +(52 + 526 * volume / 3_000_000).toFixed(2)
export const y = (peak: number) => +(302 - 254 * (peak - 30) / 70).toFixed(2)
export function front(runs: Setting[]) {
  return runs.filter(r => r.efficient).sort((a, b) => a.volume - b.volume)
    .map(r => x(r.volume) + ',' + y(r.peakFlow)).join(' ')
}
