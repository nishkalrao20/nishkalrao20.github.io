import data from './waveforms.json';

export const examples = data;
export const initial = '1479';
const x = t => 48 + 540*(t+15)/75;

// Keep both axes fixed across simulations and fits.
export function chart(id,fit,residual) {
  const {time,nr,start,fits} = examples[id];
  const rows = fits[fit];
  const center = residual ? 56 : 102;
  const limit = residual ? .08 : .4;
  const y = h => center-(center-12)*h/limit;
  const bottom = 2*center-10;
  const ticks = residual ? [-.08,0,.08] : [-.4,-.2,0,.2,.4];
  function curve(css,values,offset) {
    const path = values.map((v,j) => {
      const i=j+offset;
      return (j?'L':'M')+x(time[i]).toFixed(2)+' '+y(residual?v-nr[i]:v).toFixed(2);
    }).join('');
    return `<path class="curve ${css}" d="${path}"/>`;
  }
  const guides=ticks.map(v=>`<path class="guide" d="M48 ${y(v)}H588"/><text x="41" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('');
  const merger=`<path class="merger" d="M${x(0)} 8V${bottom}"/>`;
  const labels=residual ? [-15,0,15,30,45,60].map(t=>`<text x="${x(t)}" y="${bottom+17}" text-anchor="middle">${t}</text>`).join('') : '';
  const title=residual?'Real strain residual, model minus numerical relativity':'Real quadrupolar strain and two post-merger models';
  return `<svg viewBox="0 0 604 ${bottom+(residual?23:4)}" role="img" aria-label="${title} for RIT:${id}, ${fit} fit">${guides}${merger}${residual?'':curve('nr',nr,0)}${curve('hyp',rows.HypTan,start)}${curve('rat',rows.RatExp,start)}${labels}</svg>`;
}
