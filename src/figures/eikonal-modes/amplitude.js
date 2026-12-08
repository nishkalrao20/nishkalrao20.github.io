// Leading mass quadrupole of the existing orbit in an auxiliary flat space.
// Ingoing Kerr-Schild Cartesian X+iY=(r+ia)exp(i psi); T is the KS clock.
// For a sightline at i=pi/3, p=(cos i,0,-sin i), q=(0,1,0).
import {atTime, particle, spin, crossing} from "./plunge.js";
import {drawingRadius, barrier, ergoEdge, lightRing} from "./geometry.js";

// For x and T in units of the central mass, the TT projected quadrupole
// strain has prefactor G*mu/(c^2*D_L). mu is the detector-frame particle mass.
const strainScale = 10 * 1476.6250380501247 / (1e9 * 3.085677581491367e16);
function quadrupole({r,phi}) {
  const x=(r*Math.cos(phi)-spin*Math.sin(phi))*0.5;
  const y=r*Math.sin(phi)+spin*Math.cos(phi);
  return [x*x-y*y,-2*x*y];
}
const moments=particle.map(quadrupole);
// Differentiate the local cubic interpolant at each worldline sample,
// including one-sided endpoint stencils on the nonuniform time grid.
const samples=particle.map((point,i)=>{
  const first=Math.min(Math.max(i-1,0),particle.length-4);
  const offsets=particle.slice(first,first+4).map(p=>p.t-point.t);
  const second=[0,0];
  for(let j=0;j<4;j++) {
    const other=offsets.filter((_,k)=>k!==j);
    const weight=-2*other.reduce((a,b)=>a+b,0)/other.reduce((p,v)=>p*(offsets[j]-v),1);
    for(let k=0;k<2;k++) second[k]+=weight*(moments[first+j][k]-moments[i][k]);
  }
  return {t:point.t,r:point.r,amplitude:strainScale*Math.hypot(...second)};
});
const xpos=t=>82+530*t/crossing;
const lower=2e-22, upper=5e-22;
const ypos=a=>98-82*Math.log(a/lower)/Math.log(upper/lower);
export const amplitudeTicks=[2,3,4,5].map(m=>({m,y:ypos(m*1e-22)}));
function region(r) {
  const d=drawingRadius(r);
  if(d<=ergoEdge) return 'ergo-wave';
  if(d>=barrier[0] && d<=barrier[1]) return 'belt-wave';
  return 'outer-wave';
}
export function marker(t) {
  const point=atTime(particle,t);
  // The worldline grid is uniform in r.
  const index=(particle[0].r-point.r)/(particle[0].r-particle.at(-1).r)*(samples.length-1);
  const i=Math.max(0,Math.min(samples.length-2,Math.floor(index)));
  const fraction=Math.min(1,Math.max(0,index-i));
  const amp=samples[i].amplitude+(samples[i+1].amplitude-samples[i].amplitude)*fraction;
  return {x:xpos(point.t),y:ypos(amp),color:region(point.r)};
}
export const traces=[];
for(let i=0;i<samples.length;i++){
  const p=samples[i], color=region(p.r), xy=xpos(p.t).toFixed(2)+' '+ypos(p.amplitude).toFixed(2);
  let trace=traces.at(-1);
  if(!trace || trace.color!==color) {
    if(trace) trace.d+='L'+xy;
    trace={color,d:'M'+xy}; traces.push(trace);
  } else trace.d+='L'+xy;
}
const ringIndex=samples.findIndex(s=>drawingRadius(s.r)<=lightRing);
const before=samples[ringIndex-1], after=samples[ringIndex];
const fraction=(lightRing-drawingRadius(before.r))/(drawingRadius(after.r)-drawingRadius(before.r));
export const ringMark=marker(before.t+fraction*(after.t-before.t));
export const timeTicks=[0,10,20,30,40].map(t=>({t,x:xpos(t)}));
