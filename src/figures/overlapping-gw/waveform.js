import grid from './strain-grid.json';
import initialTraces from './initial-strains.json';

export const initialWave = {mass:1, snr:1, delay:20};
const firstSample = -880, lastSample = 640;
const yScale = 88 / (2 * 32767 * grid.scale);
const xs = Array.from({length:lastSample-firstSample+1}, (_,i) =>
  (10 + 620*i/(lastSample-firstSample)).toFixed(2));

export const arrivalX = ms => Number(xs[Math.round(ms*grid.fs/1000)-firstSample]);

export function waveform({mass,snr,delay}, bank) {
  const row = 1 + Math.round((mass-grid.massMin)/grid.massStep);
  const offset = Math.round(delay*grid.fs/1000);
  const a = bank ?? initialTraces[0], b = bank ?? initialTraces[1];
  const bStart = (bank ? row*grid.length : 0) - offset;
  const paths = [[],[],[]];
  for (let i=0; i<xs.length; i++) {
    const j = firstSample+i-grid.first;
    const hA = a[j]*grid.scale, hB = b[bStart+j]*grid.scale*snr;
    [hA,hB,hA+hB].forEach((h,k) => paths[k].push((i?'L':'M')+xs[i]+' '+(100-h*yScale).toFixed(2)));
  }
  const ticks = [-200,-150,-100,-50,0,50,100,150].map(t =>
    '<text x="'+xs[t*grid.fs/1000-firstSample]+'" y="207" text-anchor="middle">'+t+'</text>').join('');
  return '<svg viewBox="0 0 640 212" role="img" aria-label="Hanford strain from two simulated signals and their sum">'+
    paths.map((p,i)=>'<path class="trace '+['source-a','source-b','total'][i]+'" d="'+p.join('')+'"/>').join('')+ticks+'</svg>';
}
