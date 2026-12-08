import data from "./sxs.json";

const left = 45, right = 625;
const end = data.first + (data.strain.length - 1)*data.step;
export const starts = data.starts;
export const duration = data.duration;
export const x = time => left + (right-left)*(time-data.first)/(end-data.first);
export const y = strain => 109 - 39*strain; // strain is in units of 1e-21

function trace(values, start) {
  return Array.from(values,(v,i) =>
    (i ? 'L' : 'M') + x(start+i*data.step).toFixed(2) + ' ' + y(v).toFixed(2)
  ).join(' ');
}
export const observed = trace(data.strain,data.first);
export function comparison(start, mask) {
  if (!mask) return '';
  const coeff = data.fits[start][mask];
  const modes = data.omega.filter((_,k) => mask & (1 << k));
  const count = Math.round(duration/data.step)+1;
  const model = Array.from({length:count},(_,i)=>{
    const t=i*data.step;
    let value=data.baseline;
    modes.forEach(([w,gamma],k)=>{
      value += Math.exp(gamma*t)*(coeff[2*k]*Math.cos(w*t)+coeff[2*k+1]*Math.sin(w*t));
    });
    return value;
  });
  return trace(model,start);
}
