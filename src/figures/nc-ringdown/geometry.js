// Schwarzschild units G = c = M = 1. Orthographic projection uses the same
// scale for the Euclidean embedding's three Cartesian coordinates.
const tilt = .38;
const scale = 18;
export function project(radius, phi) {
  const height = Math.sqrt(8 * (radius - 2));
  return [
    280 + scale * radius * Math.cos(phi),
    247 + scale * (tilt * radius * Math.sin(phi) - Math.sqrt(1 - tilt ** 2) * height),
  ];
}

export function path(points) {
  return points.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(2) + ',' + y.toFixed(2)).join('');
}

// Integrate a radial period in Darwin anomaly, retaining the accumulated
// azimuth so that the orbit precesses continuously on successive periods.
const p = 8, e = .36, samples = 720;
const step = 2 * Math.PI / samples;
const times = [0], angles = [0];
for (let i = 0; i < samples; i++) {
  const ecos = e * Math.cos((i + .5) * step);
  const radial = p - 6 - 2 * ecos;
  const dt = p ** 2 * Math.sqrt(((p - 2) ** 2 - 4 * e ** 2) / radial)
    / ((p - 2 - 2 * ecos) * (1 + ecos) ** 2);
  times.push(times[i] + dt * step);
  angles.push(angles[i] + Math.sqrt(p / radial) * step);
}

export const period = times[samples];
export function position(time) {
  const cycle = Math.floor(time / period);
  const t = time - cycle * period;
  let lo = 0, hi = samples;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const f = (t - times[lo]) / (times[hi] - times[lo]);
  const r = p / (1 + e * Math.cos((lo + f) * step));
  const phi = cycle * angles[samples] + angles[lo] + f * (angles[hi] - angles[lo]);
  return project(r, phi);
}

export function trail(time) {
  return path(Array.from({length: 88}, (_, i) => position(time - period * .19 * (1 - i / 87))));
}
