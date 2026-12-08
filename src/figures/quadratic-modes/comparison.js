import data from "./sxs.json";
export const starts = data.starts;
const samples = Math.round(data.duration / data.step) + 1;
export function comparison(start) {
  const offset = Math.round(start / data.step);
  const strain = data.strain.slice(offset, offset + samples);
  const stages = data.fits[start].map(({coeff, error}) => {
    const model = strain.map((_, i) => {
      const t = i * data.step;
      let y = data.baseline;
      for (let k = 0; k < coeff.length / 2; k++) {
        const [w, gamma] = data.omega[k];
        y += Math.exp(gamma*t) * (coeff[2*k]*Math.cos(w*t) + coeff[2*k+1]*Math.sin(w*t));
      }
      return y;
    });
    return {model, residual:strain.map((y,i)=>y-model[i]), error};
  });
  const maxAbs = arrays => Math.max(...arrays.flat().map(Math.abs));
  const nice = x => Math.ceil(x*10**(1-Math.floor(Math.log10(x))))/10**(1-Math.floor(Math.log10(x)));
  const limit = nice(maxAbs([strain,...stages.map(s=>s.model)]));
  const residualLimit = nice(maxAbs(stages.map(s=>s.residual)));
  function line(values,width,scale) {
    return values.map((v,i)=>(i?'L':'M')+(2+(width-4)*i/(samples-1)).toFixed(2)+' '+(42-39*v/scale).toFixed(2)).join(' ');
  }
  return {limit,residualLimit,observed:line(strain,400,limit),
    stages:stages.map(s=>({model:line(s.model,400,limit),residual:line(s.residual,196,residualLimit),
      percent:(100*s.error).toFixed(2)+'%'}))};
}
