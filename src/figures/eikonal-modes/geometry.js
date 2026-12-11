import { atTime, horizonRadius, photonRadius } from "./plunge.js";
// The logarithmic display scale separates the near-horizon landmarks.
// Only the radial coordinate and azimuth encode physical positions.
const scale = 1.6 / Math.log1p((photonRadius-horizonRadius)/0.42);
export const drawingRadius = r => 0.85 + scale*Math.log1p((r-horizonRadius)/0.42);
const tau = 2 * Math.PI;
export const horizon = 0.85;
export const lightRing = 2.45;
export const outer = 5.6;
export const ergoEdge = drawingRadius(2);
export const barrier = [1.82, 3.26];
export const height = r => 2.5 - 4 / r ** 0.8;
const surface = (r, a) => [r * Math.cos(a), r * Math.sin(a), height(r)];
const samples = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));

export function project([x, y, z]) {
  return [330 + 47 * x, 203 + 47 * (0.36*y - Math.sqrt(1 - 0.36**2)*z)];
}
export function path(points) {
  return points.map((p, i) => {
    const [x, y] = project(p);
    return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join(' ');
}
export const rim = r => path(samples(120, u => surface(r, tau*u))) + 'Z';
export function band(inner, outerEdge, side) {
  const edge = (r, reverse) => samples(60, u => surface(r, Math.PI*(side + (reverse ? 1-u : u))));
  return path([...edge(inner, false), ...edge(outerEdge, true)]) + 'Z';
}
export const spokes=Array.from({length:24}, (_, i) => path(samples(48,u =>
  surface(horizon+(outer-horizon)*u,tau*i/24))));
export const onFunnel = ({r,phi}) => surface(drawingRadius(r),phi);
export const screenPoint = point => project(onFunnel(point));
export function trail(points,start,end,count) {
  return path(samples(count,u=>onFunnel(atTime(points,start+(end-start)*u))));
}
// Decorate the interior of each ray in the image plane as in the TikZ figure.
// Both ends lie on the null geodesic; the tip advances in Kerr-Schild time.
export function wavePath(points,t) {
  const launch=points[0].t, exit=points.at(-1).t;
  if(t<=launch || t>=exit) return '';
  const start=Math.max(launch,t-4.5);
  const axis=samples(48,u=>screenPoint(atTime(points,start+(t-start)*u)));
  const distance=[0];
  for(let i=1;i<axis.length;i++) {
    distance.push(distance[i-1]+Math.hypot(axis[i][0]-axis[i-1][0],axis[i][1]-axis[i-1][1]));
  }
  const length=distance.at(-1);
  return axis.map(([x,y],i)=>{
    const a=axis[Math.max(0,i-1)], b=axis[Math.min(i+1,48)];
    const dx=b[0]-a[0],dy=b[1]-a[1],norm=Math.hypot(dx,dy)||1;
    const behind=length-distance[i];
    // Taper to a straight segment at the head so its arrow follows the ray tangent.
    const envelope=Math.min(1,distance[i]/8,Math.max(0,(behind-4)/8));
    const offset=2.1*envelope*Math.sin(2*Math.PI*behind/16);
    return (i?'L':'M')+(x-dy*offset/norm).toFixed(2)+' '+(y+dx*offset/norm).toFixed(2);
  }).join(' ');
}
