export const initial = '1479';

export function orderedRunIds(data) {
  return Object.keys(data).sort((a, b) =>
    data[a].e0 - data[b].e0 || data[a].q - data[b].q || Number(a) - Number(b)
  );
}

const x = t => 48 + 540*(t+15)/75;

// Keep the strain scale fixed across all catalog selections.
export function chart(id, row, residual) {
  const {time, nr, start} = row;
  // Strains are stored to seven decimal places. Use a common residual axis
  // from the smallest nonzero difference in the catalog to unit strain.
  const bottom = residual ? 66 : 194;
  const y = residual
    ? value => 8 - Math.log10(value) * (bottom - 8) / 7
    : value => 102 - 90 * value / .48;
  const ticks = residual ? [1e-1, 1e-4, 1e-7] : [-.4,-.2,0,.2,.4];

  function curve(css, values, offset) {
    let path = '', move = true;
    for (const [j, value] of values.entries()) {
      const i = j + offset;
      const amplitude = residual ? Math.abs(value - nr[i]) : value;
      if (residual && amplitude === 0) {
        move = true;
        continue;
      }
      path += (move ? 'M' : 'L') + x(time[i]).toFixed(2) + ' ' + y(amplitude).toFixed(2);
      move = false;
    }
    return `<path class="curve ${css}" d="${path}"/>`;
  }
  const guides = ticks.map(value => {
    const label = residual ? `10<tspan dy="-0.4em" font-size="0.78em">−${-Math.log10(value)}</tspan>` : value;
    return `<path class="guide" d="M48 ${y(value)}H588"/><text x="41" y="${y(value)+4}" text-anchor="end">${label}</text>`;
  }).join('');
  const merger=`<path class="merger" d="M${x(0)} 8V${bottom}"/>`;
  const labels=residual ? [-15,0,15,30,45,60].map(t=>`<text x="${x(t)}" y="${bottom+17}" text-anchor="middle">${t}</text>`).join('') : '';
  const title=residual?'Absolute real-strain residual on a logarithmic scale':'Real quadrupolar strain and two post-merger models';
  return `<svg viewBox="0 0 604 ${bottom+(residual?23:4)}" role="img" aria-label="${title} for RIT:${id}, local fits">${guides}${merger}${residual?'':curve('nr',nr,0)}${curve('hyp',row.HypTan,start)}${curve('rat',row.RatExp,start)}${labels}</svg>`;
}
