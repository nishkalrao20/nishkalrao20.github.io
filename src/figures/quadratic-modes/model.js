// Strain amplitudes are in 1e-21. The data and both detector quadratures
// receive the same finite-window Cholesky whitening before the fit.
const dot = (a,b) => a.reduce((sum,value,i) => sum + value*b[i], 0);

export function fitWindow(event,detector,startM) {
  const data=event.detectors[detector], step=1000/event.rate, start=startM*event.massMs;
  const offset=Math.ceil((start-data.firstMs)/step);
  const strain=data.strain.slice(offset,offset+event.samples);
  const times=strain.map((_,i)=>data.firstMs+(offset+i)*step-start);
  const basis=event.modes.flatMap(({hz,tauMs})=>
    [Math.cos,Math.sin].map(fn=>times.map(t=>Math.exp(-t/tauMs)*fn(2*Math.PI*hz*t/1000))));
  const whiteBasis=event.modes.flatMap(({hz,tauMs},j)=>{
    const angle=2*Math.PI*hz*times[0]/1000, decay=Math.exp(-times[0]/tauMs);
    const c=decay*Math.cos(angle), s=decay*Math.sin(angle);
    const [real,imag]=data.whiteBasis.slice(2*j,2*j+2);
    return [real.map((v,i)=>c*v-s*imag[i]),imag.map((v,i)=>c*v+s*real[i])];
  });
  return {times,strain,white:data.whiteData[event.starts.indexOf(startM)],basis,whiteBasis};
}
// Twice-orthogonalized modified Gram-Schmidt avoids forming the normal
// equations when the cubic tone and first overtone are selected together.
export function fitAmplitudes(window,enabled) {
  const indices=window.whiteBasis.map((_,j)=>j).filter(j=>enabled[Math.floor(j/2)]);
  const q=[], r=indices.map(()=>new Float64Array(indices.length));
  for (let j=0;j<indices.length;j++) {
    const v=window.whiteBasis[indices[j]].slice();
    for (let pass=0;pass<2;pass++) {
      for (let k=0;k<j;k++) {
        const projection=dot(q[k],v);
        r[k][j]+=projection;
        for (let i=0;i<v.length;i++) v[i]-=projection*q[k][i];
      }
    }
    r[j][j]=Math.sqrt(dot(v,v));
    if (!(r[j][j]>1e-10)) throw Error('Selected modes cannot be separated in this window.');
    q.push(v.map(x=>x/r[j][j]));
  }
  const x=q.map(column=>dot(column,window.white));
  for (let j=x.length-1;j>=0;j--) {
    for (let k=j+1;k<x.length;k++) x[j]-=r[j][k]*x[k];
    x[j]/=r[j][j];
  }
  const coeffs=new Float64Array(enabled.length*2);
  indices.forEach((index,i)=>{ coeffs[index]=x[i]; });
  return enabled.map((_,i)=>({amp:Math.hypot(coeffs[2*i],coeffs[2*i+1]),
    phase:Math.atan2(coeffs[2*i+1],coeffs[2*i])*180/Math.PI}));
}
export function predict(basis,parameters) {
  const model=new Float64Array(basis[0].length);
  parameters.forEach(({amp,phase},j)=>{
    const a=amp*Math.cos(phase*Math.PI/180), b=amp*Math.sin(phase*Math.PI/180);
    for (let i=0;i<model.length;i++) model[i]+=a*basis[2*j][i]+b*basis[2*j+1][i];
  });
  return model;
}
export function frame(window,parameters,raw) {
  const fitted=predict(window.whiteBasis,parameters);
  const rms=Math.sqrt(window.white.reduce((sum,y,i)=>sum+(y-fitted[i])**2,0)/fitted.length);
  const data=raw?window.strain:window.white, model=raw?predict(window.basis,parameters):fitted;
  const residual=data.map((v,i)=>v-model[i]);
  const peak=Math.max(1,...[...data,...model,...residual].map(Math.abs));
  const scale=10**Math.floor(Math.log10(peak)),limit=Math.ceil(peak/scale)*scale;
  function line(samples) {
    return Array.from(samples,(v,i)=>(i?'L':'M')+(41+552*window.times[i]/31.25).toFixed(2)+' '+(91-72*v/limit).toFixed(2)).join(' ');
  }
  return {data:line(data),model:line(model),residual:line(residual),limit,rms};
}
