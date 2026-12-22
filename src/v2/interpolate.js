import { HEIGHT, WIDTH, cities } from './map-data.js';

const ASPECT = WIDTH / HEIGHT;
const RAMP = [[32, [60, 138, 146]], [35, [128, 182, 152]], [38, [240, 212, 118]], [41, [235, 138, 66]], [44.2, [196, 48, 36]]];
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Temperature to [r, g, b], 0 to 255.
export const colour = t => {
  let i = 1;
  while (i < RAMP.length - 1 && t > RAMP[i][0]) i++;
  const [a, from] = RAMP[i - 1], [b, to] = RAMP[i];
  const k = clamp((t - a) / (b - a), 0, 1);
  return from.map((c, j) => c + (to[j] - c) * k);
};

// Inverse distance weighting: the temperature at (x, y), each 0 to 1, from the cities that are on.
export const estimate = (x, y, power, on) => {
  let sum = 0, weights = 0;
  cities.forEach((c, i) => {
    if (!on[i]) return;
    const w = 1 / Math.max(Math.hypot((x - c.x) * ASPECT, y - c.y), 1e-4) ** power;
    sum += w * c.t;
    weights += w;
  });
  return sum / weights;
};
