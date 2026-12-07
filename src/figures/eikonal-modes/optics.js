// Lengths and Schwarzschild coordinate time in units of M (G=c=1).
export const bCritical = Math.sqrt(27);
export const omegaLR = 1 / bCritical;
export const endTime = 44;
const step = 0.025;
export const outerRadius = 7;

// Outgoing branch with b=b_c, outside the circular orbit. The factored radial
// velocity remains accurate as r approaches 3 from above.
export function velocity(r) {
  const f = 1 - 2 / r;
  return [f * (1 - 3 / r) * Math.sqrt(1 + 6 / r), f * bCritical / (r*r)];
}

export function escapeRay() {
  let r = 3.04, phi = -0.85;
  const points = [[r, phi]];
  for (let i = 1; i <= Math.round(endTime / step); i++) {
    const a = velocity(r);
    const b = velocity(r + step*a[0]/2);
    const c = velocity(r + step*b[0]/2);
    const d = velocity(r + step*c[0]);
    r += step*(a[0] + 2*b[0] + 2*c[0] + d[0])/6;
    phi += step*(a[1] + 2*b[1] + 2*c[1] + d[1])/6;
    points.push([r, phi]);
  }
  return points;
}

export function rayAt(points, time) {
  const index = Math.min(points.length - 1, Math.max(0, time / step));
  const i = Math.floor(index), a = points[i], b = points[Math.min(i+1,points.length-1)];
  return a.map((v,k) => v + (index-i)*(b[k]-v));
}

// Orthographic projection of the positive sheet of the equatorial spatial
// embedding z/M=sqrt(8(r/M-2)). Height is an embedding coordinate.
export function project(r, phi) {
  const sinTilt = 0.4, cosTilt = Math.sqrt(1 - sinTilt**2), scale = 26;
  return [208 + scale*r*Math.cos(phi),
    225 + scale*(sinTilt*r*Math.sin(phi) - cosTilt*Math.sqrt(8*(r-2)))];
}

export function path(points) {
  return points.map(([x,y],i) => (i ? 'L' : 'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
}

export function sample(count, fn) {
  return Array.from({length:count+1}, (_,i) => fn(i/count));
}

export function tone(ell, order, time) {
  const freq = order * (ell + 0.5) * omegaLR;
  const decay = order * omegaLR / 2;
  return Math.exp(-decay * time) * Math.cos(freq * time);
}

export const waveX = time => 45 + 550*time/endTime;
export const waveY = value => 79 - 53*value;
export function trace(ell, order) {
  return path(sample(1600, u => [waveX(u*endTime), waveY(tone(ell,order,u*endTime))]));
}
