import waveform from "./filtered-waveform.json";
import { atTime, crossing, horizonRadius, particle, photonRadius, pulses } from "./plunge.js";

export const startTime = -60, endTime = 10;
export const peakTime = waveform.directStart, directEnd = waveform.directEnd;
export const plotX = u => 49 + 595*(u-startTime)/(endTime-startTime);
export const plotY = amplitude => 180 - 166*(Math.log10(amplitude)+4)/(4+Math.log10(20));
const { first, step } = waveform;
function valueAt(u, {real, imaginary}) {
  const index = (u-first)/step;
  const i = Math.min(real.length-2, Math.max(0, Math.floor(index)));
  const fraction = index-i;
  return [real[i]+fraction*(real[i+1]-real[i]), imaginary[i]+fraction*(imaginary[i+1]-imaginary[i])];
}

export function curve(realPart, source = "full") {
  const series = waveform[source];
  const points = [];
  function add(u, amplitude) {
    // Keep exact zeroes below the visible log range. The SVG clips at 1e-4.
    points.push(plotX(u).toFixed(2)+' '+plotY(Math.max(amplitude,1e-8)).toFixed(2));
  }
  let previous;
  const times = [startTime];
  for(let i=0;i<series.real.length;i++) {
    const u = first+i*step;
    if(u>startTime && u<endTime) times.push(u);
  }
  times.push(endTime);
  for(const u of times) {
    const [re,im] = valueAt(u,series);
    if(realPart && previous && previous.re*re<0) {
      const zero = previous.u + (u-previous.u)*previous.re/(previous.re-re);
      add(zero,0);
    }
    add(u,realPart ? Math.abs(re) : Math.hypot(re,im));
    previous = {u,re};
  }
  return 'M'+points.join('L');
}

// Along the outgoing principal ray u = t_BL - r* = T + r - 2r*.
// Subtraction at the light ring removes the arbitrary tortoise-coordinate constant.
const innerHorizon = 2-horizonRadius;
const ring = pulses.find(ray=>ray[0].r===photonRadius)[0];
function retardedTime({t,r}) {
  const dr = r-photonRadius;
  const tortoiseDifference = dr + 2/(horizonRadius-innerHorizon)*(
    horizonRadius*Math.log((r-horizonRadius)/(photonRadius-horizonRadius))
    - innerHorizon*Math.log((r-innerHorizon)/(photonRadius-innerHorizon))
  );
  return t-ring.t+dr-2*tortoiseDifference;
}
// The orbit advances in Kerr–Schild time. Invert its monotone retarded time
// so each pass begins at the first point on the waveform axis.
function initialPlungeTime() {
  let lo = particle[0].t, hi = ring.t;
  for (let i=0;i<52;i++) {
    const mid = (lo+hi)/2;
    if(retardedTime(atTime(particle,mid)) < startTime) lo=mid;
    else hi=mid;
  }
  return hi;
}
export const plungeStart = initialPlungeTime();
export function marker(time) {
  if(time>=crossing) return null;
  const u = retardedTime(atTime(particle,time));
  if(u<startTime || u>endTime) return null;
  const amplitude = Math.hypot(...valueAt(u,waveform.full));
  return amplitude>=1e-4 ? {x:plotX(u), y:plotY(amplitude)} : null;
}
