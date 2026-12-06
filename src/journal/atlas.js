// Orthographic projection. Coastlines are simplified Natural Earth data from ligo.skymap.
(() => {
  const atlas = document.querySelector("[data-atlas]");
  const canvas = atlas.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { coastlines, journeys } = JSON.parse(atlas.dataset.atlas);
  atlas.querySelector(".map").hidden = false;
  const rad = Math.PI / 180;
  const unit = ([lon, lat]) => [
    Math.cos(lat * rad) * Math.cos(lon * rad),
    Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad),
  ];
  const coasts = coastlines.map(line => line.map(unit));
  const grid = [];
  for (let lon = -180; lon < 180; lon += 30) {
    grid.push(Array.from({length:91}, (_, i) => unit([lon, -90 + 2*i])));
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    grid.push(Array.from({length:181}, (_, i) => unit([-180 + 2*i, lat])));
  }
  const vector = point => unit([point.lng, point.lat]);
  // Each journey has its own clock. Short excursions get enough time to read.
  const flights = journeys.filter(trip => trip.routes.length).map(trip => {
    let duration = 0;
    const legs = trip.routes.map(({start, end}) => {
      const a = vector(start), b = vector(end);
      const dot = a.reduce((sum, value, j) => sum + value*b[j], 0);
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      const seconds = Math.max(1.65, Math.min(11, angle*6.875));
      // Equal angular steps give the plane a steady speed on each arc.
      const sinAngle = Math.sin(angle);
      const line = Array.from({length:101}, (_, i) => {
        if (angle < 1e-8) return a;
        const t = i / 100;
        const startWeight = Math.sin((1-t)*angle) / sinAngle;
        const endWeight = Math.sin(t*angle) / sinAngle;
        return a.map((value,j) => startWeight*value + endWeight*b[j]);
      });
      const begins = duration;
      duration += seconds;
      return {line, begins, ends:duration, colors:trip.arcColors};
    });
    return {legs, duration};
  });
  const routes = flights.flatMap(flight => flight.legs);
  // A nose, swept wings and tail, drawn facing right in local coordinates.
  const aeroplane = new Path2D([
    "M7.5 0 Q7 -.8 3.4 -.85 L1 -.85 -2.9 -5.25 Q-3.3 -5.55 -3.8 -5.3",
    "L-2 -1 -4.75 -.75 -6.3 -2.05 -6.9 -2 -6.15 0",
    "L-6.9 2 -6.3 2.05 -4.75 .75 -2 1 -3.8 5.3 Q-3.3 5.55 -2.9 5.25",
    "L1 .85 3.4 .85 Q7 .8 7.5 0 Z",
  ].join(" "));
  let longitude = 58, latitude = 40, frame = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false, last = 0, elapsed = 0, drag;
  function draw(time) {
    frame = 0;
    const moving = visible && !document.hidden && !reduced.matches;
    if (moving && last && time - last < 33) { requestDraw(); return; }
    const dt = moving && last ? Math.min(time - last, 100) / 1000 : 0;
    last = moving ? time : 0;
    elapsed += dt;
    if (!drag) longitude = (longitude + 3 * dt) % 360;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w*scale)) canvas.width = Math.round(w*scale);
    if (canvas.height !== Math.round(h*scale)) canvas.height = Math.round(h*scale);
    ctx.clearRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineWidth=1;
    const r = .485*Math.min(w,h), cx = w/2, cy = h/2;
    const sinL = Math.sin(longitude*rad), cosL = Math.cos(longitude*rad);
    const sinB = Math.sin(latitude*rad), cosB = Math.cos(latitude*rad);
    const project = ([x,y,z]) => {
      const meridian = cosL*x + sinL*y;
      return [cx + r*(-sinL*x + cosL*y), cy - r*(cosB*z - sinB*meridian), cosB*meridian + sinB*z];
    };
    // End a line at the limb when its depth changes sign.
    function trace(points) {
      let last;
      for (const point of points) {
        const p = project(point);
        if (last && ((last[2] >= 0) !== (p[2] >= 0))) {
          const t = last[2] / (last[2] - p[2]);
          const x = last[0] + t*(p[0]-last[0]), y = last[1] + t*(p[1]-last[1]);
          if (last[2] >= 0) ctx.lineTo(x,y);
          else ctx.moveTo(x,y);
        }
        if (p[2] >= 0) {
          if (last) ctx.lineTo(p[0],p[1]);
          else ctx.moveTo(p[0],p[1]);
        }
        last = p;
      }
    }
    const css = getComputedStyle(atlas);
    const ink = css.color;
    ctx.strokeStyle = ink; ctx.globalAlpha = .18;
    ctx.beginPath(); ctx.arc(cx,cy,r,0,2*Math.PI); ctx.stroke();
    ctx.beginPath(); grid.forEach(trace); ctx.globalAlpha=.10; ctx.stroke();
    ctx.beginPath(); coasts.forEach(trace); ctx.globalAlpha=.62; ctx.stroke();
    ctx.globalAlpha=1;
    for (const route of routes) {
      const a=project(route.line[0]), b=project(route.line.at(-1));
      const gradient=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);
      gradient.addColorStop(0,route.colors[0]); gradient.addColorStop(1,route.colors[1]);
      ctx.strokeStyle=gradient; ctx.lineWidth=2; ctx.beginPath(); trace(route.line); ctx.stroke();
    }
    for (const {legs, duration} of flights) {
      const timeInTrip = elapsed % duration;
      const leg = legs.find(leg => timeInTrip < leg.ends);
      const step = (timeInTrip-leg.begins)/(leg.ends-leg.begins)*(leg.line.length-1);
      const i = Math.min(Math.floor(step), leg.line.length-2);
      const a = leg.line[i], b = leg.line[i+1];
      const [x,y,depth] = project(a.map((v,j) => v+(b[j]-v)*(step-i)));
      if (depth <= 0) continue;
      const from = project(a), to = project(b);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(to[1]-from[1],to[0]-from[0]));
      ctx.globalAlpha = Math.min(1,depth*12);
      ctx.fillStyle = leg.colors[0];
      ctx.strokeStyle = "rgb(" + css.getPropertyValue("--bg-color").trim() + ")";
      ctx.lineJoin = "round";
      ctx.lineWidth = 1;
      ctx.stroke(aeroplane);
      ctx.fill(aeroplane);
      ctx.restore();
    }
    if (moving) requestDraw();
  }
  function requestDraw() { if (!frame) frame=requestAnimationFrame(draw); }
  function rotate(dx,dy) {
    longitude+=dx; latitude=Math.max(-89,Math.min(89,latitude+dy)); requestDraw();
  }
  canvas.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{
    if (!drag) return;
    rotate((drag[0]-e.clientX)*.4,(e.clientY-drag[1])*.4);
    drag=[e.clientX,e.clientY];
  });
  canvas.addEventListener("lostpointercapture",()=>{drag=null;});
  canvas.addEventListener("keydown",e=>{
    const step={ArrowRight:[12,0],ArrowLeft:[-12,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[e.key];
    if(step){e.preventDefault();rotate(...step);}
  });
  new ResizeObserver(requestDraw).observe(canvas);
  new MutationObserver(requestDraw).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
  function restart() { last=0; requestDraw(); }
  new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; restart(); }).observe(atlas);
  reduced.addEventListener("change",restart);
  document.addEventListener("visibilitychange",restart);
  requestDraw();
})();
