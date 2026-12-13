export const initial = '1479';

export function catalogGroups(data) {
  const groups = new Map();
  for (const [id, row] of Object.entries(data)) {
    if (!groups.has(row.q)) groups.set(row.q, []);
    groups.get(row.q).push(id);
  }
  return [...groups.entries()].sort(([a],[b])=>a-b).map(([q,ids])=>({
    q, ids: ids.sort((a,b)=>data[a].e0-data[b].e0 || Number(a)-Number(b))
  }));
}

const x = t => 48 + 540*(t+15)/75;

// Keep the strain scale fixed across all catalog selections.
export function chart(id, row, residual) {
  const {time, nr, start} = row;
  const largestError = Math.max(...row.RatExp.map((h,i) => Math.max(
    Math.abs(h - nr[start+i]), Math.abs(row.HypTan[i] - nr[start+i]))));
  const unit = 10 ** Math.floor(Math.log10(largestError || .001));
  const errorLimit = Number((unit * [1,2,5,10].find(n => n*unit >= largestError)).toPrecision(2));
  const center = residual ? 31 : 102;
  const limit = residual ? errorLimit : .48;
  const y = h => center-(center-12)*h/limit;
  const bottom = 2*center-10;
  const ticks = residual ? [-errorLimit,0,errorLimit] : [-.4,-.2,0,.2,.4];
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
  return `<svg viewBox="0 0 604 ${bottom+(residual?23:4)}" role="img" aria-label="${title} for RIT:${id}, local fits">${guides}${merger}${residual?'':curve('nr',nr,0)}${curve('hyp',row.HypTan,start)}${curve('rat',row.RatExp,start)}${labels}</svg>`;
}
