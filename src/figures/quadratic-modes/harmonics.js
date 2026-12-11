// Scalar sectoral spherical harmonics for an angular schematic: after peak
// normalization Re(Y_ll) = sin(theta)^l cos(l phi), for even l = 2, 4.
// Rotation by Re(omega_l)*t/l supplies the time-dependent phase. Each lobe
// surface has its own fixed display scale; damping is shown in the strain.
export const duration = 24;
export const waveX = t => 9+622*t/duration;
export const waveY = h => 44-36*h;
export const strain = (t,n,[w,g]) => Math.exp(n*g*t)*Math.cos(n*w*t);
export function signal(n,omega) {
  return Array.from({length:361},(_,i)=>{
    const t=duration*i/360;
    return (i?'L':'M')+waveX(t).toFixed(2)+' '+waveY(strain(t,n,omega)).toFixed(2);
  }).join('');
}
function vertex(theta,phi,l) {
  const s=Math.sin(theta), value=s**l*Math.cos(l*phi);
  const r=.16+.84*Math.abs(value);
  return [r*s*Math.cos(phi),r*s*Math.sin(phi),r*Math.cos(theta)];
}
export function lobes(l) {
  const faces=[], rings=18, sectors=48;
  for(let i=0;i<rings;i++) for(let j=0;j<sectors;j++) {
    const theta=i*Math.PI/rings, phi=j*2*Math.PI/sectors;
    const dt=Math.PI/rings, dp=2*Math.PI/sectors;
    faces.push({points:[vertex(theta,phi,l),vertex(theta+dt,phi,l),vertex(theta+dt,phi+dp,l),vertex(theta,phi+dp,l)],
      positive:Math.cos(l*(phi+dp/2))>=0});
  }
  return faces;
}
export function surface(faces,angle) {
  const c=Math.cos(angle), s=Math.sin(angle), tilt=.66, ct=Math.cos(tilt), st=Math.sin(tilt);
  return faces.map(face=>{
    const points=face.points.map(([x,y,z])=>{
      const a=x*c-y*s,b=x*s+y*c;
      return [100+87*a,72-87*(ct*z-st*b),ct*b+st*z];
    });
    const depth=points.reduce((sum,p)=>sum+p[2],0)/4;
    return {points,depth,positive:face.positive,shade:0.45+0.34*depth+0.1*(72-points[0][1])/87};
  }).sort((a,b)=>a.depth-b.depth);
}
