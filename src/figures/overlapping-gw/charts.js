import data from './injections.json';

export const {masses, snrs, delays} = data;
export function injection(index, model) {
  return {mass:Math.floor(index/(snrs.length*delays.length)), snr:Math.floor(index/delays.length)%snrs.length,
    delay:index%delays.length, model};
}
export const initialPoint = data.cases.reduce((best,row,i) =>
  row.logB[3] > data.cases[best].logB[3] ? i : best, 0);
export const initial = injection(initialPoint,3);
export const evidenceValues = model => data.cases.map(row => row.logB[model]);
// Keys are column indices in the archived evidence and chirp-mass arrays.
export const recoveries = [
  {index:2, name:'Strong Lensing'},
  {index:3, name:'Microlensing'}
];
const format = value => Number(value.toPrecision(3)).toString();
const signed = value => value > 0 ? '+' + value : String(value);
export const delayLabel = index => signed(delays[index]) + ' ms';

function caseAt({mass, snr, delay}) {
  return data.cases[(mass*snrs.length + snr)*delays.length + delay];
}

function axes(width, height, xlim, ylim, xticks, yticks) {
  const left = 37, right = width-14, top = 9, bottom = height-22;
  const x = value => left + (right-left)*(value-xlim[0])/(xlim[1]-xlim[0]);
  const y = value => bottom - (bottom-top)*(value-ylim[0])/(ylim[1]-ylim[0]);
  const guides = yticks.map(v =>
    `<path class="gridline" d="M${left} ${y(v)}H${right}"/><text x="${left-5}" y="${y(v)+4}" text-anchor="end">${format(v)}</text>`).join('');
  const ticks = xticks.map(v =>
    `<text x="${x(v)}" y="${bottom+16}" text-anchor="middle">${format(v)}</text>`).join('');
  return {x,y,bottom,markup:guides+ticks};
}

function svg(width,height,label,content) {
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${content}</svg>`;
}

function histogram(counts, lower, upper) {
  const width = (upper-lower)/counts.length;
  const norm = counts.reduce((sum,n) => sum+n,0)*width;
  return counts.map(n => n/norm);
}

function posteriorChart(label,bounds,counts,truth=[]) {
  const [lo,hi] = bounds;
  const densities = counts.map(bins => histogram(bins,lo,hi));
  const peak = Math.max(...densities.flat());
  const limit = Math.ceil(peak / 10**Math.floor(Math.log10(peak)) * 2) * 10**Math.floor(Math.log10(peak)) / 2;
  const {x,y,bottom,markup} = axes(330,140,bounds,[0,limit],[lo,(lo+hi)/2,hi],[0,limit]);
  const layers = densities.map((bins,k) => {
    let path = `M${x(lo)} ${bottom}`;
    bins.forEach((v,i) => { path += `V${y(v).toFixed(2)}H${x(lo+(hi-lo)*(i+1)/bins.length).toFixed(2)}`; });
    return `<path class="density ${counts.length===2 && k===0?'reference':'fit'}" d="${path}V${bottom}Z"/>`;
  }).join('');
  const guides = [...new Set(truth)].map(v =>
    `<path class="truth" d="M${x(v)} 8V${bottom}"/>`).join('');
  return svg(330,140,label,markup+layers+guides);
}

export function posteriors(state) {
  const run = caseAt(state);
  return {
    mass:posteriorChart('Detector-frame chirp mass posterior densities with injected masses marked',run.bounds,
      [run.mass[0],run.mass[state.model]],run.truth),
    morse:state.model===2 ? posteriorChart('Posterior density of the Morse index',[0,1],[run.morse]) : '',
    lensMass:state.model===3 ? posteriorChart('Posterior density of log redshifted lens mass',[-1,5],[run.lensMass]) : '',
    impact:state.model===3 ? posteriorChart('Posterior density of the dimensionless lens impact parameter',[0,5],[run.impact]) : '',
    logB:run.logB[state.model]
  };
}
