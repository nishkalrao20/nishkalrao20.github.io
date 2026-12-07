// Drawing coordinates for a schematic equatorial Kerr funnel, not Boyer–Lindquist radii.
const tau = 2 * Math.PI;
export const horizon = 0.85;
export const lightRing = 2.45;
export const outer = 5.25;
export const ergoEdge = 1.6;
export const barrier = [1.82, 3.26];
const sourceAngle = 0.45;
const sourceRadius = 3.6;
export const height = r => 2.5 - 4 / r ** 0.8;
const surface = (r, a) => [r * Math.cos(a), r * Math.sin(a), height(r)];
const samples = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));

export function project([x, y, z], cos, sin) {
  return [330 + 47 * (x*cos - y*sin), 203 + 47 * (0.36*(x*sin + y*cos) - Math.sqrt(1 - 0.36**2)*z)];
}
export function path(points, cos = 1, sin = 0) {
  return points.map((p, i) => {
    const [x, y] = project(p, cos, sin);
    return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join(' ');
}
export const rim = r => path(samples(120, u => surface(r, tau*u))) + 'Z';
export function band(inner, outerEdge, side) {
  const edge = (r, reverse) => samples(60, u => surface(r, Math.PI*(side + (reverse ? 1-u : u))));
  return path([...edge(inner, false), ...edge(outerEdge, true)]) + 'Z';
}
const curve = (kind, points) => ({kind, points});
const spokes = Array.from({length:24}, (_, i) => curve('mesh', samples(40, u =>
  surface(horizon + (outer-horizon)*u, i*tau/24))));

// All wave glyphs are stationary in the scene. Their origins lie on the surface.
// Transverse oscillations and arrow lengths are illustrative.
function wave(kind, r0, angle, r1) {
  const start = surface(r0,angle), end = surface(r1,angle);
  end[2] += 0.24;
  return curve(kind, [start,end]);
}
const emissions = [
  [1.94, 3.85, 4.55], [2.15, 1.45, 4.35],
  [lightRing, 2.63, 5.18], [lightRing, 5.35, 5.4],
  [2.84, 0.98, 5.03], [3.13, 4.64, 5.82]
].map(([r,a,end]) => wave('scattered',r,a,end));
const inspiral = curve('inspiral', samples(140, u =>
  surface(outer + (sourceRadius-outer)*u, sourceAngle - 1.44*tau*(1-u))));
const plunge = curve('plunge', samples(64, u =>
  surface(sourceRadius - (sourceRadius-horizon)*u, sourceAngle + 2.5*u)));
export const drawing = [...spokes, inspiral, plunge, ...emissions,
  wave('direct',sourceRadius,sourceAngle,6.35)];
export const source = surface(sourceRadius,sourceAngle);

// TikZ snake decorations are drawn in the image plane. Keep each wave legible
// under foreshortening while its two physical anchors rotate with the funnel.
export function curvePath(line, cos = 1, sin = 0) {
  if (line.kind !== 'scattered' && line.kind !== 'direct') return path(line.points,cos,sin);
  const [start,end] = line.points.map(p => project(p,cos,sin));
  const dx = end[0]-start[0], dy = end[1]-start[1], length = Math.hypot(dx,dy);
  const amplitude = Math.min(3.25,length/28);
  return samples(64,u => {
    const offset = amplitude*Math.sin(8*Math.PI*u)*Math.min(1, 10*u, 10*(1-u));
    const x = start[0] + u*dx - dy*offset/(length || 1);
    const y = start[1] + u*dy + dx*offset/(length || 1);
    return (u ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join(' ');
}
