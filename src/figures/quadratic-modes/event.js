import data from './event.json';
export const times=data.times;
export const massX=m=>37+237*(m-40)/60;
export const spinY=a=>156-143*a;

function interval([lo,med,hi],digits) {
  return [med.toFixed(digits),lo.toFixed(digits)+'–'+hi.toFixed(digits)];
}
export function result(model,index) {
  const row=data.rows[model][index];
  const bf=Math.exp(row.logB);
  const contour=row.contour.map(line=>line.map(([m,a],i)=>
    (i?'L':'M')+massX(m).toFixed(2)+' '+spinY(a).toFixed(2)).join('')+'Z').join('');
  let histogram='';
  if(row.histogram) {
    const peak=Math.max(...row.histogram);
    histogram='M0 37'+row.histogram.map((v,i)=>'V'+(37-34*v/peak).toFixed(2)+'H'+((i+1)*6)).join('')+'V37Z';
  }
  return {contour, x:massX(row.mass[1]),y:spinY(row.spin[1]),mass:interval(row.mass,1),spin:interval(row.spin,3),
    ratio:row.ratio?interval(row.ratio,3):null,histogram,
    bf:bf<.001?bf.toExponential(2):bf.toLocaleString('en-US',{maximumSignificantDigits:3}),
    logB:model===1?'0 (reference)':row.logB.toFixed(2)+' ± '+row.error.toFixed(2)};
}
