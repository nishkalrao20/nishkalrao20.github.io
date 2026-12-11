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

// The evidence panel compares the overtone and quadratic models on one scale.
export const evidenceX = t => 37 + 237*t/times.at(-1);
export const evidenceZero = 45;
const evidenceModels = [1, 2];
const magnitude = Math.max(...evidenceModels.flatMap(model => rows[model].map(row => Math.abs(row.logB))));
export const evidenceTrends = evidenceModels.map(model => {
  const heights = rows[model].map(row => evidenceZero - 36*row.logB/magnitude);
  const path = heights.map((y,j) =>
    (j ? 'L' : 'M') + evidenceX(times[j]).toFixed(2) + ' ' + y.toFixed(2)
  ).join('');
  return {model, heights, path};
});
