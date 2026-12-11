// Boyer–Lindquist radii in units of the black-hole mass.
const spin = 0.7;
const horizonRadius = 1 + Math.sqrt(1-spin**2);
const photonRadius = 2*(1+Math.cos(2*Math.acos(-spin)/3));
const scale = 1.6 / Math.log1p((photonRadius-horizonRadius)/0.42);
const drawingRadius = r => 0.85 + scale*Math.log1p((r-horizonRadius)/0.42);
export const horizon = drawingRadius(horizonRadius);
export const lightRing = drawingRadius(photonRadius);
const outer = 5.25;
const turn = 2*Math.PI;

// Both height and radial spacing are for illustration.
function point(radius, angle) {
  const z = 2.5 - 4/radius**0.8;
  const x = 330 + 47*radius*Math.cos(angle);
  const y = 203 - 47*(0.36*radius*Math.sin(angle) + Math.sqrt(1-0.36**2)*z);
  return [x.toFixed(2), y.toFixed(2)].join(' ');
}
function path(count, sample) {
  return 'M'+Array.from({length:count+1}, (_,i)=>sample(i/count)).join('L');
}
export const rim = radius => path(120, u=>point(radius, turn*u))+'Z';
export const rings = [1.12,1.42,1.82,2.13,2.78,3.26,3.78,4.45,outer];
export const spokes = Array.from({length:24}, (_,i)=>
  path(48, u=>point(horizon+(outer-horizon)*u, turn*i/24)));
export const orbitArrow = path(18, u=>point(lightRing, turn*(0.69+0.09*u)));
