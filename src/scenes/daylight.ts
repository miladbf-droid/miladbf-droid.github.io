/** Seconds of visible, unpaused time. The scene opens just before sunrise. */
export const cycleSeconds = 36;

function ease(from: number, to: number, x: number) {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

export function sunlight(seconds: number) {
  const angle = 2 * Math.PI * (seconds / cycleSeconds - 1 / 12);
  const height = Math.sin(angle);
  // Warm light crosses the valley twice. The sun moves behind the mountains
  // during the night, while the sky still scatters some light near the horizon.
  const day = ease(-0.5, 0.76, height);
  const warm = ease(-0.5, 0.12, height) * (1 - ease(0.12, 0.78, height));
  // A low arc through the gap between the ridges, then a higher pass above it.
  const x = 0.022 - (0.019 + 0.48 * height ** 2) * Math.cos(angle);
  const y = height * (0.32 + 0.26 * Math.abs(height));
  return {day, warm, x, y, z: -1};
}
