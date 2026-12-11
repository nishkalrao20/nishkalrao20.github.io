// Geometrized units M=1. Equatorial Kerr, prograde ISCO plunge.
// Coordinates are T=v-r and psi=phi_BL+integral(a/Delta dr), regular at r+.
export const spin = 0.7;
export const horizonRadius = 1 + Math.sqrt(1-spin**2);
export const photonRadius = 2*(1+Math.cos(2*Math.acos(-spin)/3));
const z1 = 1 + Math.cbrt(1-spin**2)*(Math.cbrt(1+spin)+Math.cbrt(1-spin));
const z2 = Math.sqrt(3*spin**2+z1**2);
export const isco = 3+z2-Math.sqrt((3-z1)*(3+z1+2*z2));
const energy = Math.sqrt(1-2/(3*isco));
const angularMomentum = 2*(1+2*Math.sqrt(3*isco-2))/(3*Math.sqrt(3));
const l = angularMomentum-spin*energy;
const startRadius = 0.952*isco;
const endRadius = startRadius + 0.58;

// Forward dT and dpsi per unit radial distance traversed.
function particleRates(r) {
  const inward = Math.sqrt(2/(3*isco))*(isco/r-1)**1.5;
  const p = energy*(r*r+spin**2)-spin*angularMomentum;
  // (P-sqrt(R))/Delta, rationalized to avoid cancellation at the horizon.
  const regular = (r*r+l*l)/(p+r*r*inward);
  return [((spin*l+(r*r+spin**2)*regular)/(r*r)+inward)/inward,
          (l+spin*regular)/(r*r*inward)];
}
function outgoingRates(r) {
  // Outgoing equatorial principal null geodesic, Q=0 and Lz/E=a.
  const delta = r*r-2*r+spin**2;
  return [2*(r*r+spin**2)/delta-1, 2*spin/delta];
}
function track(start,end,rates,count) {
  const points=[start];
  const dr=(end-start.r)/count, h=Math.abs(dr);
  let {t,phi}=start;
  for (let i=0;i<count;i++) {
    const r=start.r+i*dr;
    const a=rates(r), b=rates(r+dr/2), c=rates(r+dr);
    t+=h*(a[0]+4*b[0]+c[0])/6;
    phi+=h*(a[1]+4*b[1]+c[1])/6;
    points.push({t,r:start.r+(i+1)*dr,phi});
  }
  return points;
}
export const particle = track({t:0,r:startRadius,phi:0.45},horizonRadius,particleRates,1200);
export const crossing = particle.at(-1).t;
export function atTime(points,t) {
  if(t<=points[0].t) return points[0];
  if(t>=points.at(-1).t) return points.at(-1);
  let lo=0, hi=points.length-1;
  while(hi-lo>1) {
    const mid=(lo+hi)>>1;
    if(points[mid].t<=t) lo=mid; else hi=mid;
  }
  const a=points[lo], b=points[hi], u=(t-a.t)/(b.t-a.t);
  return {t,r:a.r+(b.r-a.r)*u,phi:a.phi+(b.phi-a.phi)*u};
}
// Launch events lie on the same worldline. Reintegrate the final fractional
// radial interval so a launch at the photon orbit has precisely its radius.
const launchRadii=[0.945*isco,3.06,2.88,2.65,2.45,2.22,photonRadius,1.95,1.85];
export const pulses=launchRadii.map(r=>{
  const index=Math.floor((startRadius-r)/(startRadius-horizonRadius)*(particle.length-1));
  const launch=track(particle[index],r,particleRates,1).at(-1);
  return track(launch,endRadius,outgoingRates,240);
});
export const cycleEnd = Math.max(crossing,...pulses.map(p=>p.at(-1).t))+4;
