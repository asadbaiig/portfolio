// A small version of the LUT generator: a 3D lookup table built with inverse distance weighting,
// then applied to colours with trilinear interpolation.

// Each look is a few colour pairs: "this colour should become that one". The table works out every other colour.
export const grades = {
  // Two greens change. Sky, shaded rock, sunlit rock, red roofs, black and white are told to stay.
  'Autumn': [
    [[45, 75, 35], [120, 58, 22]], [[110, 140, 50], [222, 128, 28]],
    [[110, 160, 225], [110, 160, 225]], [[116, 116, 124], [116, 116, 124]], [[156, 150, 144], [156, 150, 144]],
    [[225, 80, 60], [225, 80, 60]], [[0, 0, 0], [0, 0, 0]], [[255, 255, 255], [255, 255, 255]],
  ],
  'Golden hour': [
    [[0, 0, 0], [14, 6, 0]], [[50, 50, 55], [70, 52, 38]], [[90, 120, 70], [128, 132, 52]],
    [[120, 160, 220], [176, 172, 196]], [[200, 200, 200], [248, 216, 160]], [[255, 255, 255], [255, 244, 222]],
  ],
  'Teal and orange': [
    [[0, 0, 0], [0, 10, 20]], [[40, 45, 40], [12, 48, 58]], [[95, 120, 60], [58, 106, 92]],
    [[110, 160, 225], [40, 150, 182]], [[165, 140, 120], [206, 142, 92]], [[255, 255, 255], [255, 247, 234]],
  ],
  'Cool film': [
    [[0, 0, 0], [14, 24, 44]], [[40, 45, 40], [24, 48, 70]], [[95, 120, 60], [66, 112, 112]],
    [[110, 160, 225], [104, 166, 226]], [[165, 140, 120], [134, 146, 162]], [[255, 255, 255], [234, 245, 252]],
  ],
};

// `size` is the number of grid points along each colour axis. Red moves fastest, as in a .cube file.
export function buildLut(pairs, size = 17) {
  const lut = new Float32Array(size ** 3 * 3), step = 255 / (size - 1);
  for (let b = 0, i = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++, i += 3) {
    const x = r * step, y = g * step, z = b * step;
    let total = 0, dr = 0, dg = 0, db = 0;
    for (let p = 0; p < pairs.length; p++) {
      const from = pairs[p][0], to = pairs[p][1];
      const u = x - from[0], v = y - from[1], w = z - from[2];
      const weight = 1 / Math.max(u * u + v * v + w * w, 1e-6); // the closer the colour, the more its pair counts
      total += weight;
      dr += weight * (to[0] - from[0]); dg += weight * (to[1] - from[1]); db += weight * (to[2] - from[2]);
    }
    lut[i] = x + dr / total; lut[i + 1] = y + dg / total; lut[i + 2] = z + db / total;
  }
  return lut;
}

export function applyLut(src, dst, lut) {
  const N = Math.round(Math.cbrt(lut.length / 3)), s = (N - 1) / 255, row = N * 3, slab = N * N * 3;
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

// The table as a .cube file, the format video editors such as Premiere Pro and DaVinci Resolve load.
export function cubeFile(name, pairs, size = 33) {
  const lut = buildLut(pairs, size), lines = [`TITLE "${name}"`, `LUT_3D_SIZE ${size}`, 'DOMAIN_MIN 0.0 0.0 0.0', 'DOMAIN_MAX 1.0 1.0 1.0'];
  const value = v => Math.min(1, Math.max(0, v / 255)).toFixed(6);
  for (let i = 0; i < lut.length; i += 3) lines.push(`${value(lut[i])} ${value(lut[i + 1])} ${value(lut[i + 2])}`);
  return lines.join('\n') + '\n';
}
