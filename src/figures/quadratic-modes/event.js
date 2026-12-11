import data from './event.json';

export const {times, upper, rows} = data;
export const parameters = ['amp220', 'amp221', 'ratio_quad'];
export const massX = m => 37 + 237*(m-40)/60;
export const spinY = a => 156-143*a;

export function contour(model, index) {
  return rows[model][index].contour.map(line => line.map(([m,a],i) =>
    (i ? 'L' : 'M') + massX(m).toFixed(2) + ' ' + spinY(a).toFixed(2)
  ).join('') + 'Z').join('');
}

function density(model, index, key) {
  const counts = rows[model][index].histograms[key];
  if (!counts) return [];
  const binWidth = upper[key]/counts.length;
  const normalization = binWidth * counts.reduce((total,n) => total+n, 0);
  return counts.map(count => count/normalization);
}

// A common vertical scale for each marginal keeps its model overlays comparable.
export function marginal(index, key) {
  const densities = rows.map((_,model) => density(model,index,key));
  const peak = Math.max(...densities.flat());
  const increment = 10 ** Math.floor(Math.log10(peak)) / 2;
  const ceiling = Math.ceil(peak/increment)*increment;
  const paths = densities.map(bins => {
    if (!bins.length) return '';
    const steps = bins.map((value,i) =>
      'V' + (45-38*value/ceiling).toFixed(2) + 'H' + (33+222*(i+1)/bins.length).toFixed(2));
    return 'M33 45' + steps.join('') + 'V45Z';
  });
  return {paths, ceiling:Number(ceiling.toPrecision(3))};
}

export const evidenceX = t => 42 + 550*t/times.at(-1);
export function evidenceScale(active) {
  const selected = rows.filter((_,i) => active[i]).flat();
  const lo = Math.min(0,...selected.map(r => r.logB-r.error));
  const hi = Math.max(0,...selected.map(r => r.logB+r.error));
  const span = Math.max(2, hi-lo);
  const base = 10 ** Math.floor(Math.log10(span/6));
  const step = base*[1,2,5,10].find(v => v*base >= span/6);
  const min = Math.min(-step, Math.floor(lo/step)*step);
  const max = Math.max(step, Math.ceil(hi/step)*step);
  const ticks = Array.from({length:1+Math.round((max-min)/step)}, (_,i) => min+i*step);
  return {ticks, y:value => 110-99*(value-min)/(max-min)};
}
