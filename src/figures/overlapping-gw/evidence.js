import {delays, masses, snrs, injection, evidenceValues} from './charts.js';

export const initialView = {yaw:0.51, pitch:0.48};
// A common color scale keeps a given log Bayes factor the same color across recoveries.
// asinh is linear near zero and spreads out small values of either sign.
export function colorPosition(value) {
  return 100*(Math.asinh(value)-Math.asinh(-10))/(Math.asinh(100)-Math.asinh(-10));
}
export const colorStops = [
  [-10,'#30577e'], [-1,'#6c9da7'], [0,'#e3ddc9'],
  [1,'#d9ae61'], [10,'#ad6350'], [100,'#66334f']
].map(([value,color]) => ({value,color,position:colorPosition(value)}));

function evidenceColor(value) {
  const index = colorStops.findIndex(stop => stop.value >= value);
  if (index < 0) return colorStops.at(-1).color;
  if (!index) return colorStops[0].color;
  const lower = colorStops[index-1], upper = colorStops[index];
  const fraction = (colorPosition(value)-lower.position)/(upper.position-lower.position);
  return `color-mix(in srgb,${lower.color},${upper.color} ${100*fraction}%)`;
}

export function evidence(model, selected, {yaw,pitch}=initialView) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const side = 158;
  const minM=masses[0], maxM=masses.at(-1), minR=snrs[0], maxR=snrs.at(-1);
  const minT=delays[0], maxT=delays.at(-1);
  const coordinate = (value,min,max) => side*((value-min)/(max-min)-.5);
  function project(mass,snr,delay) {
    const x = coordinate(mass,minM,maxM), z = coordinate(snr,minR,maxR);
    const depth = z*cos-x*sin, y = coordinate(delay,minT,maxT);
    return {x:216+x*cos+z*sin, y:142-y*Math.cos(pitch)+depth*Math.sin(pitch),
      depth:depth*Math.cos(pitch)+y*Math.sin(pitch)};
  }
  const line = (a,b) => `<path class="gridline" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
  const tick = (p,dx,dy,text,align='middle') =>
    `<text x="${p.x+dx}" y="${p.y+dy}" text-anchor="${align}">${text}</text>`;
  const leftM=cos>=0?minM:maxM, rightM=cos>=0?maxM:minM;
  const leftR=sin>=0?minR:maxR, frontR=cos>=0?maxR:minR;
  // Tint the base plane behind the injection grid to make its depth easier to read.
  const floor=[[minM,minR],[maxM,minR],[maxM,maxR],[minM,maxR]].map(([m,r])=>{
    const p=project(m,r,minT);
    return p.x+','+p.y;
  });
  let grid=`<polygon class="cube-floor" points="${floor.join(' ')}"/>`;
  for (const m of masses) {
    for (const r of snrs) grid+=line(project(m,r,-100),project(m,r,100));
    for (const t of [-100,100]) grid+=line(project(m,minR,t),project(m,maxR,t));
    grid+=tick(project(m,frontR,-100),0,17,m);
  }
  for (const r of snrs) {
    for (const t of [-100,100]) grid+=line(project(minM,r,t),project(maxM,r,t));
    grid+=tick(project(rightM,r,-100),10,1,r,'start');
  }
  for (const t of [-100,-50,0,50,100]) grid+=tick(project(leftM,leftR,t),-10,4,t,'end');
  const vertical = project(leftM,leftR,100);
  const base = masses.flatMap(m=>snrs.map(r=>project(m,r,-100)));
  const mass = project(1.25,frontR,-100), snr = project(rightM,.75,-100);
  const labels = [
    {x:vertical.x-22,y:vertical.y-22},
    {x:mass.x,y:Math.max(...base.map(p=>p.y))+32},
    {x:Math.max(...base.map(p=>p.x))+39,y:snr.y+4}
  ];

  const points=evidenceValues(model).map((value,index)=>{
    const run=injection(index,model);
    const m=masses[run.mass],r=snrs[run.snr],d=delays[run.delay];
    return {...project(m,r,d),index,value,m,r,d};
  }).sort((a,b)=>a.depth-b.depth);
  const dots=points.map(({x,y,index,value,m,r,d})=>{
    const description=`Chirp-mass ratio ${m}, SNR ratio ${r}, offset ${d} ms, log Bayes factor ${value.toFixed(2)}`;
    return `<g role="button" tabindex="${index===selected?0:-1}" aria-pressed="${index===selected}" aria-label="${description}" data-point="${index}" transform="translate(${x} ${y})"><title>${description}</title><circle r="6" fill="transparent"/><circle class="dot" r="4.2" fill="${evidenceColor(value)}"/></g>`;
  }).join('');
  const active=points.find(p=>p.index===selected);
  const ring=`<circle class="point-ring" cx="${active.x}" cy="${active.y}" r="7.1" pointer-events="none"/>`;
  return {scene:grid+dots+ring,labels};
}
