import {delays, masses, snrs, injection, evidenceValues} from './charts.js';

// Oblique projection. The three axes are linear in the injected quantities.
function project(mass, snr, delay) {
  const depth = (mass-.5)/1.5;
  return [50+252*(delay+100)/200+78*depth, 225-102*(snr-.5)/.5-83*depth];
}
function line(a,b) {
  return '<path class="gridline" d="M'+a.join(' ')+'L'+b.join(' ')+'"/>';
}
function label(x,y,text,anchor='middle') {
  return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+text+'</text>';
}
export function evidence(model, selected) {
  const values = evidenceValues(model);
  const lo = Math.min(0,...values), hi = Math.max(0,...values);
  let grid = '';
  for (const m of masses) {
    for (const r of snrs) grid += line(project(m,r,-100),project(m,r,100));
    for (const d of [-100,100]) grid += line(project(m,.5,d),project(m,1,d));
    const [x,y] = project(m,.5,100);
    grid += label(x+9,y+4,m,'start');
  }
  for (const d of [-100,0,100]) {
    for (const r of snrs) grid += line(project(.5,r,d),project(2,r,d));
    const [x,y] = project(.5,.5,d);
    grid += label(x,y+20,d);
  }
  for (const r of snrs) {
    const [x,y] = project(.5,r,-100);
    grid += label(x-9,y+4,r,'end');
  }
  const dots = values.map((v,i) => {
    const run = injection(i,model);
    const m=masses[run.mass], r=snrs[run.snr], d=delays[run.delay];
    const [x,y] = project(m,r,d);
    const amount = 100*(v<0 ? v/lo : v/hi);
    const fill = 'color-mix(in srgb,var(--neutral),var(--'+(v<0?'a':'lens')+') '+amount.toFixed(2)+'%)';
    const description = 'Chirp-mass ratio '+m+', SNR ratio '+r+', offset '+d+' ms, log Bayes factor '+v.toFixed(2);
    return '<g role="button" tabindex="'+(i===selected?0:-1)+'" aria-pressed="'+(i===selected)+'" aria-label="'+description+
      '" data-point="'+i+'" transform="translate('+x+' '+y+')"><title>'+description+'</title>'+
      '<circle r="6.3" fill="transparent"/><circle class="dot" r="4.2" fill="'+fill+'"/>'+
      (i===selected?'<circle class="point-ring" r="7.3"/>':'')+'</g>';
  }).join('');
  return '<svg viewBox="0 10 416 259" role="group" aria-label="Select an injection in the three-dimensional evidence plot. Use the arrow keys to browse injections.">'+grid+
    label(27,168,'ρ<tspan baseline-shift="sub" font-size="9">B</tspan>/ρ<tspan baseline-shift="sub" font-size="9">A</tspan>')+
    label(367,206,'ℳ<tspan baseline-shift="sub" font-size="9">B</tspan>/ℳ<tspan baseline-shift="sub" font-size="9">A</tspan>')+
    label(177,265,'Δt<tspan baseline-shift="sub" font-size="9">c</tspan> (ms)')+dots+'</svg>';
}
