// A small version of the LUT generator: a 3D lookup table built with inverse distance weighting,
// then applied to an image with trilinear interpolation.
const N = 17; // grid points per colour axis

// Each grade is a few colour pairs: "this colour should become that one".
export const grades = {
  'Teal and orange': [
    [[0, 0, 0], [0, 8, 14]], [[35, 35, 40], [18, 48, 58]], [[90, 120, 70], [62, 112, 102]],
    [[120, 160, 220], [80, 150, 190]], [[200, 150, 120], [238, 158, 104]], [[255, 255, 255], [255, 248, 238]],
  ],
  'Golden hour': [
    [[0, 0, 0], [14, 6, 0]], [[50, 50, 55], [70, 52, 38]], [[90, 120, 70], [128, 132, 52]],
    [[120, 160, 220], [176, 172, 196]], [[200, 200, 200], [248, 216, 160]], [[255, 255, 255], [255, 244, 222]],
  ],
  'Cool film': [
    [[0, 0, 0], [22, 26, 36]], [[40, 40, 40], [32, 44, 58]], [[90, 120, 70], [84, 118, 112]],
    [[200, 150, 120], [196, 166, 154]], [[220, 220, 220], [214, 228, 236]], [[255, 255, 255], [238, 244, 248]],
  ],
};

export function buildLut(pairs, power = 2) {
  const lut = new Float32Array(N * N * N * 3);
  for (let b = 0, i = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++, i += 3) {
    const at = [r, g, b].map(v => v * 255 / (N - 1));
    let w = 0; const shift = [0, 0, 0];
    for (const [from, to] of pairs) {
      const d2 = (at[0] - from[0]) ** 2 + (at[1] - from[1]) ** 2 + (at[2] - from[2]) ** 2;
      const k = 1 / Math.max(d2, 1e-6) ** (power / 2);
      w += k; for (let c = 0; c < 3; c++) shift[c] += k * (to[c] - from[c]);
    }
    for (let c = 0; c < 3; c++) lut[i + c] = at[c] + shift[c] / w;
  }
  return lut;
}

export function applyLut(src, dst, lut) {
  const s = (N - 1) / 255, row = N * 3, slab = N * N * 3;
  for (let p = 0; p < src.length; p += 4) {
    const x = src[p] * s, y = src[p + 1] * s, z = src[p + 2] * s;
    const x0 = Math.min(x | 0, N - 2), y0 = Math.min(y | 0, N - 2), z0 = Math.min(z | 0, N - 2);
    const fx = x - x0, fy = y - y0, fz = z - z0;
    const base = z0 * slab + y0 * row + x0 * 3;
    for (let c = 0; c < 3; c++) {
      const i = base + c;
      const c00 = lut[i] + (lut[i + 3] - lut[i]) * fx, c10 = lut[i + row] + (lut[i + row + 3] - lut[i + row]) * fx;
      const c01 = lut[i + slab] + (lut[i + slab + 3] - lut[i + slab]) * fx, c11 = lut[i + slab + row] + (lut[i + slab + row + 3] - lut[i + slab + row]) * fx;
      const c0 = c00 + (c10 - c00) * fy, c1 = c01 + (c11 - c01) * fy;
      dst[p + c] = c0 + (c1 - c0) * fz;
    }
    dst[p + 3] = 255;
  }
}
