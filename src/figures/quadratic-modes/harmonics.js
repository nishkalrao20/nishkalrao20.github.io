// Scalar sectoral spherical harmonics for an angular schematic: after peak
// normalization Re(Y_ll) = sin(theta)^l cos(l phi), for even l = 2, 4.
// Rotation by Re(omega_l)*t/l supplies the time-dependent phase. Each lobe
// surface has its own fixed display scale; damping is shown in the strain.
export const duration = 24;
export const waveX = t => 9+622*t/duration;
export const waveY = h => 107-95*h;
export const strain = (t,n,[w,g]) => Math.exp(n*g*t)*Math.cos(n*w*t);
export function signal(n,omega) {
  return Array.from({length:361},(_,i)=>{
    const t=duration*i/360;
    return (i?'L':'M')+waveX(t).toFixed(2)+' '+waveY(strain(t,n,omega)).toFixed(2);
  }).join('');
}
// All meridians at the sector boundaries and both poles have zero radius.
// Sharing that single vertex makes the triangulated lobe a closed surface.
export function lobeMesh(degree) {
  const rings = 36, sectors = 36, vertices = [[0, 0, 0]];
  for (let i = 1; i < rings; i++) {
    const theta = Math.PI * i / rings;
    for (let j = 1; j < sectors; j++) {
      const phi = (j / sectors - 0.5) * Math.PI / degree;
      const r = Math.sin(theta) ** degree * Math.cos(degree * phi);
      vertices.push([r * Math.sin(theta) * Math.cos(phi),
                     r * Math.sin(theta) * Math.sin(phi), r * Math.cos(theta)]);
    }
  }
  function index(i, j) {
    if (!i || !j || i === rings || j === sectors) return 0;
    return 1 + (i - 1) * (sectors - 1) + j - 1;
  }
  const normals = [], edges = new Map();
  function triangle(a, b, c) {
    if (a === b || b === c || c === a) return;
    const A = vertices[a], B = vertices[b], C = vertices[c];
    const u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const face = normals.length;
    normals.push([u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]);
    for (const [from, to] of [[a,b],[b,c],[c,a]]) {
      const key = Math.min(from,to) * vertices.length + Math.max(from,to);
      if (edges.has(key)) edges.get(key).back = face;
      else edges.set(key, {from, to, front:face, back:-1});
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sectors; j++) {
    const a = index(i,j), b = index(i+1,j), c = index(i+1,j+1), d = index(i,j+1);
    triangle(a,b,c);
    triangle(a,c,d);
  }
  return {vertices, normals, edges:[...edges.values()]};
}

// The boundary of the projected front-facing triangles gives the silhouette.
// Trace only these edges, so the drawing stays smooth at any display density.
export function outline(mesh, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const tilt = 0.66, up = Math.sin(tilt), forward = Math.cos(tilt);
  const facing = mesh.normals.map(([x,y,z]) => forward*(s*x+c*y) + up*z > 0);
  const next = new Map();
  for (const {from,to,front,back} of mesh.edges) {
    if (facing[front] === facing[back]) continue;
    const [a,b] = facing[front] ? [from,to] : [to,from];
    if (!next.has(a)) next.set(a, []);
    next.get(a).push(b);
  }
  let path = '';
  while (next.size) {
    const start = next.keys().next().value;
    let i = start, command = 'M';
    do {
      const [x,y,z] = mesh.vertices[i];
      const px = 100 + 87*(c*x-s*y);
      const py = 72 - 87*(forward*z-up*(s*x+c*y));
      path += command + px.toFixed(2) + ' ' + py.toFixed(2);
      command = 'L';
      const targets = next.get(i);
      const to = targets.pop();
      if (!targets.length) next.delete(i);
      i = to;
    } while (i !== start);
    path += 'Z';
  }
  return path;
}

export function lobes(mesh, degree, phase) {
  return Array.from({length:2*degree}, (_, id) => {
    const angle = phase + id*Math.PI/degree;
    return {id, depth:Math.sin(angle), path:outline(mesh, angle)};
  }).sort((a,b) => a.depth-b.depth);
}
