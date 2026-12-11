import data from './injections.json';

export const {masses, snrs, delays} = data;
export const initial = {mass:1, snr:1, delay:6, model:3};
export const models = ['Unlensed', 'Type II', 'Free Morse phase', 'Point lens'];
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

function trace(x,y,abscissae,values) {
  return values.map((v,i) => (i ? 'L' : 'M') + x(abscissae[i]).toFixed(2) + ' ' + y(v).toFixed(2)).join('');
}

const sampleTimes = data.cases[0].wave[0].map((_,i) => 1000*(data.first+i)/data.fs);
const extremes = data.cases.map(({wave:[a,b]}) => Math.max(...a.map((v,i) => Math.max(Math.abs(v),Math.abs(b[i]),Math.abs(v+b[i])))));
const strainLimit = Math.ceil(10*Math.max(...extremes))/10;

export function waveform(state) {
  const [a,b] = caseAt(state).wave;
  const {x,y,markup} = axes(640,215,[sampleTimes[0],sampleTimes.at(-1)],[-strainLimit,strainLimit],
    [-200,-150,-100,-50,0,50,100,150],[-strainLimit,0,strainLimit]);
  const paths = [a,b,a.map((v,i) => v+b[i])].map((values,i) =>
    `<path class="trace ${['source-a','source-b','total'][i]}" d="${trace(x,y,sampleTimes,values)}"/>`).join('');
  return svg(640,215,'Simulated Hanford strain from source A, source B, and their sum',markup+paths);
}

export function evidence(state) {
  const values = delays.map((_,delay) => caseAt({...state,delay}).logB[state.model]);
  const lo = Math.min(-1,Math.floor(Math.min(...values))), hi = Math.max(1,Math.ceil(Math.max(...values)));
  // Keep the equal-evidence tick legible when a large Bayes factor fills the scale.
  const ticks = [lo,0,hi].filter(v => v===0 || Math.abs(v)/(hi-lo) > .14);
  const {x,y,markup} = axes(330,140,[-100,100],[lo,hi],[-100,-50,0,50,100],ticks);
  const dots = values.map((v,i) => `<circle class="selected" cx="${x(delays[i])}" cy="${y(v)}" r="${i===state.delay?4.5:2}"/>`).join('');
  return svg(330,140,'Log base ten Bayes factor against the unlensed recovery across the simulated delays',
    markup + `<path class="trace fit" d="${trace(x,y,delays,values)}"/>` + dots);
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
    logB:run.logB[state.model].toFixed(2)
  };
}
