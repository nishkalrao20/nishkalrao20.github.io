// Time is measured in remnant-mass units. Divide each mode by its complex
// amplitude at t=0 so that the independent excitation constants cancel.
export const duration = 30;
export function mode(t, harmonic, [frequency, damping]) {
  const amplitude = Math.exp(harmonic*damping*t);
  const phase = -harmonic*frequency*t;
  return [amplitude*Math.cos(phase), amplitude*Math.sin(phase)];
}

export function inverseStereo([re, im]) {
  const r2 = re*re + im*im;
  return [2*re/(1+r2), 2*im/(1+r2), (r2-1)/(1+r2)];
}

// View the south pole at a small inclination. Positive depth faces the viewer.
const tilt = 0.32, sin = Math.sin(tilt), cos = Math.cos(tilt);
export function project([x,y,z]) {
  return [100+84*y, 94-84*(cos*x+sin*z), sin*x-cos*z];
}
export function spherePoint(t, harmonic, omega) {
  return project(inverseStereo(mode(t,harmonic,omega)));
}
export const waveX = t=>42+572*t/duration;
export const waveY = re=>67-48*re;

export function path(start, end, count, sample, frontOnly=false) {
  let drawing=false, result='';
  for(let i=0;i<=count;i++) {
    const [x,y,depth]=sample(start+(end-start)*i/count);
    if(frontOnly && depth<0) {drawing=false;continue;}
    result+=(drawing?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
    drawing=true;
  }
  return result;
}
export function gridLines() {
  function surface(latitude,longitude) {
    return project([Math.cos(latitude)*Math.cos(longitude),Math.cos(latitude)*Math.sin(longitude),Math.sin(latitude)]);
  }
  const meridians=Array.from({length:12},(_,i)=>path(-Math.PI/2,Math.PI/2,96,a=>surface(a,i*Math.PI/6),true));
  const parallels=[-60,-30,0,30,60].map(deg=>path(0,2*Math.PI,180,a=>surface(deg*Math.PI/180,a),true));
  return [...meridians,...parallels];
}
