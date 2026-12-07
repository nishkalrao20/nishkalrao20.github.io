import simulation from "./sxs3994.json";
import { modelSamples } from "./model.js";

// Sample the slider's sRGB gradient so a given time has the same hue in every panel.
function timeColors(stops) {
  const rgb = stops.map(hex => hex.slice(1).match(/../g).map(pair => parseInt(pair, 16)));
  return Array.from({length: 128}, (_, i) => {
    const position = i / 127 * (rgb.length - 1);
    const left = Math.min(Math.floor(position), rgb.length - 2);
    const fraction = position - left;
    const channels = rgb[left].map((value, j) => Math.round(value + fraction * (rgb[left + 1][j] - value)));
    return `rgb(${channels.join(",")})`;
  });
}

// Overview and inset limits from the Figure 1 plotting cell in sxs.ipynb.
// Each view stores the horizontal limits and the symmetric vertical half-range.
const overview = [-0.65, 1.95, 0.2];
const ringdown = [0.935, 1.065, 0.025];
const tail = [-0.065, 0.065, 0.025];
const cameraStops = [
  [0, overview], [.09, overview],
  [.22, ringdown], [.34, ringdown],
  [.48, overview], [.75, overview],
  [.89, tail], [.92, tail],
  [.99, overview], [1, overview],
];

function phaseView(progress) {
  const next = cameraStops.findIndex(([time]) => time >= progress);
  if (next === 0) return overview;
  const [start, from] = cameraStops[next - 1];
  const [end, to] = cameraStops[next];
  if (from === to || progress === end) return to;

  const u = (progress - start) / (end - start);
  const ease = u * u * (3 - 2 * u);
  // Change magnification at the same perceptual pace in either direction.
  const width = from[1] - from[0], targetWidth = to[1] - to[0];
  const factor = (targetWidth / width) ** ease;
  const blend = width * (factor - 1) / (targetWidth - width);
  const left = from[0] + blend * (to[0] - from[0]);
  return [left, left + width * factor, from[2] * (to[2] / from[2]) ** ease];
}

function ticks(lo, hi, count) {
  const rough = (hi - lo) / count;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = base * [1, 2, 5, 10].find(n => n * base >= rough);
  const first = Math.ceil(lo / step);
  const last = Math.floor(hi / step);
  return Array.from({length: last - first + 1}, (_, i) => Number(((first + i) * step).toPrecision(6)));
}

function plot(panel, samples, model, colors, view) {
  const kind = panel.dataset.panel;
  const canvas = panel.querySelector("canvas");
  const marker = panel.querySelector(".marker");
  const {width, height} = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const wave = kind === "wave";
  const left = wave ? 54 : 51, right = width - 12, top = 7, bottom = height - 19;
  const end = samples.at(-1)[0];
  const xlim = wave ? [0,end] : [view[0], view[1]];
  const magnitudes = wave ? samples.map(row => Math.log10(row[1])) : [];
  const ylim = wave ? [Math.floor(Math.min(...magnitudes) - 1), Math.ceil(Math.max(...magnitudes))]
    : [-view[2], view[2]];
  const x = value => left + (value-xlim[0]) / (xlim[1]-xlim[0]) * (right-left);
  const y = value => bottom - (value-ylim[0]) / (ylim[1]-ylim[0]) * (bottom-top);
  function line(x1,y1,x2,y2) {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  }
  ctx.font = '12px KaTeX_Main, serif';
  ctx.fillStyle = colors.ink;
  ctx.strokeStyle = colors.axis;
  ctx.lineWidth = .8;
  ctx.strokeRect(left,top,right-left,bottom-top);
  const xticks = wave ? (model ? [0,100,200,300] : [0,50,100,150])
    : ticks(...xlim, Math.max(3, Math.floor((right-left)/62)));
  const yticks = wave ? Array.from({length:ylim[1]-ylim[0]+1}, (_,i)=>ylim[0]+i).filter(n=>n%2===0)
    : ticks(...ylim, 6);
  for (const value of xticks) {
    ctx.textAlign = "center";
    ctx.fillText(String(value),x(value),bottom+14);
    line(x(value),bottom,x(value),bottom-4); line(x(value),top,x(value),top+4);
  }
  for (const value of yticks) {
    ctx.textAlign = "right";
    if (wave) {
      const exponent = String(value).replace("-","−");
      ctx.font = '9px KaTeX_Main, serif';
      const offset = ctx.measureText(exponent).width;
      ctx.fillText(exponent,left-4,y(value));
      ctx.font = '12px KaTeX_Main, serif';
      ctx.fillText("10",left-4-offset,y(value)+4);
    } else ctx.fillText(String(value),left-4,y(value)+4);
    line(left,y(value),left+4,y(value)); line(right,y(value),right-4,y(value));
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(left,top,right-left,bottom-top); ctx.clip();
  if (!wave) {
    ctx.strokeStyle = colors.guide; ctx.lineWidth = .65; ctx.setLineDash([3,3]);
    line(left,y(0),right,y(0));
    for (const f of [0,.5,1]) line(x(f),top,x(f),bottom);
    ctx.setLineDash([]);
  }
  function point(row, realPart=false) {
    return wave ? [x(row[0]),y(Math.log10(row[realPart ? 2 : 1]))] : [x(row[3]),y(row[4])];
  }
  function curve(realPart) {
    const last = samples.length-1;
    ctx.lineWidth = realPart ? .65 : 1.55;
    for (let bin=0; bin<colors.time.length; bin++) {
      ctx.beginPath(); ctx.strokeStyle=colors.time[bin];
      const first = Math.floor(bin*last/colors.time.length);
      const stop = Math.floor((bin+1)*last/colors.time.length);
      let pen = false;
      for (let i=first;i<=stop;i++) {
        const [px,py] = point(samples[i],realPart);
        if (!Number.isFinite(px+py)) { pen=false; continue; }
        if (pen) ctx.lineTo(px,py); else ctx.moveTo(px,py);
        pen=true;
      }
      ctx.stroke();
    }
  }
  if (wave) curve(true);
  curve(false);
  if (!wave) {
    // Place arrows by visible arc length, leaving the densely wound foci legible.
    let distance=0;
    for (let i=1;i<samples.length;i++) {
      const [ax,ay]=point(samples[i-1]), [bx,by]=point(samples[i]);
      if (bx<left+5 || bx>right-5 || by<top+5 || by>bottom-5) continue;
      const length=Math.hypot(bx-ax,by-ay);
      if (length<.1 || length>30) continue;
      distance+=length;
      if (distance<75) continue;
      distance=0;
      const dx=(bx-ax)/length, dy=(by-ay)/length;
      ctx.fillStyle=colors.time[Math.min(colors.time.length-1,Math.floor(i/(samples.length-1)*colors.time.length))];
      ctx.beginPath(); ctx.moveTo(bx+3*dx,by+3*dy);
      ctx.lineTo(bx-4*dx-3*dy,by-4*dy+3*dx);
      ctx.lineTo(bx-4*dx+3*dy,by-4*dy-3*dx); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  return row => {
    const [px,py]=point(row);
    marker.hidden=!(px>=left && px<=right && py>=top && py<=bottom);
    marker.style.left=px+"px"; marker.style.top=py+"px";
  };
}

function mount(root) {
  const get = selector => root.querySelector(selector);
  const timeline = get("[data-time]");
  const play = get("[data-play]");
  const params = [...root.querySelectorAll("[data-param]")];
  const wavePanel = get('[data-panel="wave"]');
  const phasePanel = get('[data-panel="phase"]');
  let model=false, samples=simulation.samples, frame=0;
  let colors, markWave, markPhase, previousView;
  function position(index) {
    timeline.value=index;
    const row=samples[index];
    const value=row[0].toFixed(1);
    timeline.setAttribute("aria-valuetext",value+" mass units after reference");
    get("[data-readout]").textContent=value;
    markWave(row);
    const view = phaseView(row[0] / samples.at(-1)[0]);
    if (!previousView || view.some((bound, i) => bound !== previousView[i])) {
      markPhase = plot(phasePanel, samples, model, colors, view);
      previousView = view;
    }
    markPhase(row);
  }
  function paint() {
    const style = getComputedStyle(root);
    colors = {
      ink: style.color,
      axis: `rgb(${style.getPropertyValue("--muted-text-color")})`,
      guide: style.getPropertyValue("--rule").trim(),
      time: timeColors(style.getPropertyValue("--spiral-time").split(",").map(color => color.trim())),
    };
    markWave = plot(wavePanel, samples, model, colors);
    previousView = null;
    position(Number(timeline.value));
  }
  function pause() {
    cancelAnimationFrame(frame); frame=0; play.textContent="Play";
  }
  function refresh(resetTime) {
    pause();
    if (model) {
      const values=Object.fromEntries(params.map(p=>[p.dataset.param,Number(p.value)]));
      samples=modelSamples(values,simulation.omega,simulation.tau);
    } else samples=simulation.samples;
    params.forEach(p=>p.previousElementSibling.value=p.value);
    timeline.max=samples.length-1;
    if (resetTime) timeline.value=0;
    paint();
  }
  for (const button of root.querySelectorAll("[data-view]")) {
    button.addEventListener("click",()=>{
      model=button.dataset.view==="model";
      for (const other of root.querySelectorAll("[data-view]")) other.setAttribute("aria-pressed",String(other===button));
      get("[data-settings]").hidden=!model;
      get("[data-sim-caption]").hidden=model;
      get("[data-model-caption]").hidden=!model;
      refresh(true);
    });
  }
  params.forEach(p=>p.addEventListener("input",()=>refresh(false)));
  get("[data-reset]")?.addEventListener("click",()=>{
    params.forEach(p=>p.value=p.defaultValue); refresh(true);
  });
  timeline.addEventListener("input",()=>{pause();position(Number(timeline.value));});
  play.addEventListener("click",()=>{
    if (frame) {pause();return;}
    if (Number(timeline.value)===samples.length-1) position(0);
    const start=performance.now(), initial=Number(timeline.value);
    play.textContent="Pause";
    function tick(now) {
      const index=Math.min(samples.length-1,initial+Math.floor((now-start)/24000*(samples.length-1)));
      position(index);
      if (index===samples.length-1) pause(); else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden) pause();});
  get("[data-interactive]").hidden=false;
  refresh(true);
  get("[data-fallback]").hidden=true;
  window.addEventListener("theme-toggle", paint);
  new ResizeObserver(paint).observe(get(".plots"));
  document.fonts.ready.then(paint);
}
document.querySelectorAll("[data-spirals]").forEach(mount);
