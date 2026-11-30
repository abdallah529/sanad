// The garden picture. Everything is drawn here from fixed seeds, so the same garden always looks the same.
const SVG = 'http://www.w3.org/2000/svg';
export const LIMIT = { leaves: 120, blooms: 60 };
const BASE = { x: 180, y: 372 };

// A small seeded random number generator.
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const r1 = n => Math.round(n * 10) / 10;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function draw(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}
export const path = (d, attrs = {}) => draw('path', { d, ...attrs });
export const group = (className, ...children) => draw('g', { class: className }, ...children);
export const at = (x, y, angle, scale, ...children) => draw('g', { transform: `translate(${r1(x)} ${r1(y)}) rotate(${r1(angle)}) scale(${r1(scale)})` }, ...children);

// Branches: [start, bend, end, start width, end width, depth]
function skeleton() {
  const rnd = random(11), out = [];
  const grow = (x, y, angle, length, width, depth) => {
    const rad = angle * Math.PI / 180, bend = (rnd() - 0.5) * length * 0.35;
    const end = { x: x + Math.cos(rad) * length, y: y + Math.sin(rad) * length };
    const mid = { x: (x + end.x) / 2 - Math.sin(rad) * bend, y: (y + end.y) / 2 + Math.cos(rad) * bend };
    const tip = width * (depth === 4 ? 0.2 : 0.62);
    out.push({ from: { x, y }, mid, to: end, w1: width, w2: tip, depth });
    if (depth === 4) return;
    const turns = depth === 0 ? [-44, -4, 38] : [-30 - rnd() * 12, 24 + rnd() * 14];
    for (const turn of turns) {
      // Branches lean back towards the light.
      const next = angle + turn + (-90 - angle) * 0.12;
      grow(end.x, end.y, next, length * (0.7 + rnd() * 0.12), tip * 0.92, depth + 1);
    }
  };
  grow(BASE.x, BASE.y, -91, 96, 27, 0);
  return out;
}
const BRANCHES = skeleton();
const onCurve = ({ from, mid, to }, t) => ({
  x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * mid.x + t ** 2 * to.x,
  y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * mid.y + t ** 2 * to.y,
});

// Places along the outer branches, in a fixed mixed order, so earlier ones never move.
function places(seed, count) {
  const rnd = random(seed), outer = BRANCHES.filter(b => b.depth >= 2);
  const order = outer.map(b => [rnd(), b]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  return Array.from({ length: count }, (_, i) => {
    const b = order[i % order.length], p = onCurve(b, 0.45 + rnd() * 0.65);
    return {
      x: r1(clamp(p.x + (rnd() - 0.5) * 30, 30, 330)), y: r1(clamp(p.y + (rnd() - 0.5) * 28, 40, 330)),
      angle: Math.round(rnd() * 360), size: r1(0.85 + rnd() * 0.35),
    };
  });
}
const PLACES = { leaves: places(23, LIMIT.leaves), blooms: places(57, LIMIT.blooms) };
export const spots = (kind, n) => PLACES[kind].slice(0, Math.max(0, n));

const LEAF = 'M0 0C4-7 14-8 22 0C14 8 4 7 0 0Z';
const leafShape = shade => [path(LEAF, { fill: `url(#leaf${shade})` }), path('M1 0Q11-1 19 0', { fill: 'none', stroke: '#e4f5d6', 'stroke-opacity': 0.45, 'stroke-width': 0.7 })];
function sprig(spot, index) {
  const rnd = random(1000 + index);
  const leaves = Array.from({ length: 7 }, (_, i) => at((rnd() - 0.5) * 17, (rnd() - 0.5) * 15, spot.angle + i * 51 + rnd() * 30, 0.62 + rnd() * 0.42,
    ...leafShape(1 + Math.floor(rnd() * 3))));
  return group('sprig', ...leaves);
}

const PETAL = 'M0 0C-7-4-8-13 0-13C8-13 7-4 0 0Z';
export function flower(className = 'flower') {
  return group(className,
    ...[0, 72, 144, 216, 288].map(a => path(PETAL, { transform: `rotate(${a})`, fill: 'url(#petal)', stroke: '#e79aa6', 'stroke-width': 0.4 })),
    draw('circle', { r: 3, fill: '#f3b945' }),
    ...[20, 92, 164, 236, 308].map(a => draw('circle', { cx: 0, cy: -4.6, r: 0.8, fill: '#d98b2b', transform: `rotate(${a})` })));
}

// A branch as a filled shape that narrows towards its end.
function limb({ from, mid, to, w1, w2 }) {
  const side = (a, b, w) => {
    const angle = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
    return { x: Math.cos(angle) * w / 2, y: Math.sin(angle) * w / 2 };
  };
  const s = side(from, mid, w1), m = side(from, to, (w1 + w2) / 2), e = side(mid, to, w2);
  const p = (q, o, sign) => `${r1(q.x + sign * o.x)} ${r1(q.y + sign * o.y)}`;
  return `M${p(from, s, 1)}Q${p(mid, m, 1)} ${p(to, e, 1)}A${r1(w2 / 2)} ${r1(w2 / 2)} 0 0 0 ${p(to, e, -1)}Q${p(mid, m, -1)} ${p(from, s, -1)}Z`;
}
function trunk() {
  const roots = 'M170 366C166 378 152 380 140 384C158 383 170 386 180 379C190 386 204 383 222 385C208 379 196 378 191 366Z';
  const bark = [[175, 366, 172, 330, 178, 292], [183, 360, 188, 336, 183, 306], [179, 340, 176, 322, 181, 300]];
  return group('wood',
    path(roots + BRANCHES.map(limb).join(''), { fill: 'url(#bark)' }),
    ...bark.map(([a, b, c, d, e, f]) => path(`M${a} ${b}Q${c} ${d} ${e} ${f}`, { fill: 'none', stroke: '#3f2c1f', 'stroke-opacity': 0.35, 'stroke-width': 1.4, 'stroke-linecap': 'round' })));
}
function sapling() {
  return group('sapling',
    path('M178 373C180 354 176 338 181 316', { fill: 'none', stroke: 'url(#bark)', 'stroke-width': 4.5, 'stroke-linecap': 'round' }),
    at(180, 318, -150, 1.7, ...leafShape(1)), at(181, 318, -35, 1.8, ...leafShape(2)), at(179, 340, -165, 1.1, ...leafShape(3)), at(180, 346, -15, 1, ...leafShape(1)));
}

function gradient(id, from, to, extra = { x1: 0, y1: 0, x2: 0, y2: 1 }, tag = 'linearGradient') {
  return draw(tag, { id, ...extra }, draw('stop', { offset: 0, 'stop-color': from }), draw('stop', { offset: 1, 'stop-color': to }));
}
const timeOf = night => (night ? 'night' : 'day');
export function definitions(night) {
  // Day and night colours have their own names, so two pictures never borrow from each other.
  const when = timeOf(night);
  const across = { x1: 0, y1: 0, x2: 1, y2: 0 };
  return draw('defs', {},
    gradient(`sky-${when}`, ...(night ? ['#0d1b36', '#2d4763'] : ['#a9d6ee', '#fdeedb'])),
    gradient(`far-${when}`, ...(night ? ['#274a52', '#1c3a40'] : ['#bcdcc3', '#9fcbaa'])),
    gradient(`near-${when}`, ...(night ? ['#1d4535', '#102b22'] : ['#7fbd7c', '#4f9460'])),
    gradient('bark', '#9a7556', '#4f3826', across),
    gradient('leaf1', '#8fce6b', '#3f8f4e', across),
    gradient('leaf2', '#6dbb68', '#2c6f46', across),
    gradient('leaf3', '#b7dc74', '#5a9e4a', across),
    gradient('petal', '#fff8f7', '#f6a9b8', { cx: '50%', cy: '85%', r: '85%' }, 'radialGradient'),
    draw('radialGradient', { id: `glow-${when}` }, draw('stop', { offset: 0, 'stop-color': night ? '#dfe9ff' : '#fff3c4', 'stop-opacity': 0.85 }),
      draw('stop', { offset: 1, 'stop-color': night ? '#dfe9ff' : '#fff3c4', 'stop-opacity': 0 })));
}

export function sky(night) {
  const rnd = random(5);
  const stars = night ? Array.from({ length: 34 }, (_, i) => draw('circle', { class: `star t${i % 3}`, cx: r1(rnd() * 360), cy: r1(rnd() * 230), r: r1(0.5 + rnd()), fill: '#fdfbf0' })) : [];
  return [
    draw('rect', { width: 360, height: 440, fill: `url(#sky-${timeOf(night)})` }), ...stars,
    draw('circle', { cx: 292, cy: 70, r: 52, fill: `url(#glow-${timeOf(night)})` }),
    night ? path('M300 52A20 20 0 1 0 310 84A16 16 0 0 1 300 52Z', { fill: '#f4f1dc' }) : draw('circle', { cx: 292, cy: 70, r: 19, fill: '#ffe39a' }),
    ...(night ? [] : [path('M42 92q8-16 26-11q10-14 28-5q18-3 20 14q-40 7-74 2Z', { class: 'cloud', fill: '#ffffff', 'fill-opacity': 0.75 })]),
    path('M0 330C60 296 112 322 170 312C240 296 292 292 360 322V440H0Z', { fill: `url(#far-${timeOf(night)})` }),
  ];
}

function ground(flowers, night) {
  const rnd = random(9);
  const tufts = Array.from({ length: 46 }, () => {
    const x = r1(8 + rnd() * 344), y = r1(366 + rnd() * 66), h = r1(5 + rnd() * 9);
    return path(`M${x} ${y}q-1-${h} -4-${h}M${x} ${y}q0-${h} 1-${r1(h * 1.25)}M${x} ${y}q2-${h} 5-${r1(h * 0.8)}`,
      { fill: 'none', stroke: night ? '#3d7458' : '#3c7d4c', 'stroke-width': 1.3, 'stroke-linecap': 'round' });
  });
  const spot = random(31);
  // A few small flowers appear in the grass as blossoms are earned.
  const meadow = Array.from({ length: Math.min(flowers, 18) }, () => {
    const x = 18 + spot() * 324, y = 384 + spot() * 40;
    return at(x, y, spot() * 70, 0.42 + spot() * 0.22, flower('meadow'));
  });
  return [
    path('M0 372C70 348 130 362 180 366C250 372 300 350 360 366V440H0Z', { fill: `url(#near-${timeOf(night)})` }),
    draw('ellipse', { cx: 182, cy: 378, rx: 78, ry: 9, fill: '#0d2a1a', 'fill-opacity': 0.22 }),
    path('M62 405q7-12 20-8q11 3 9 10q-15 5-29-2Z', { fill: night ? '#43545a' : '#b9b3a4' }),
    ...tufts, ...meadow,
  ];
}

function fallen(blooms) {
  const rnd = random(71);
  return Array.from({ length: Math.min(blooms * 2, 26) }, () => at(95 + rnd() * 175, 373 + rnd() * 30, rnd() * 360, 0.45, path(PETAL, { fill: '#f6b6c2' })));
}
function drifting(blooms) {
  const rnd = random(83);
  return Array.from({ length: blooms ? 7 : 0 }, (_, i) => at(80 + rnd() * 200, 110 + rnd() * 110, rnd() * 360, 0.55, path(PETAL, { class: `fall f${i}`, fill: '#f8bcc8' })));
}

export function treeScene({ leaves, blooms }, { night = false, fresh } = {}) {
  const total = leaves + blooms;
  // Three layers sway a little differently.
  const layers = [[], [], []];
  const newest = [];
  const place = (spot, index, kind, shape) => {
    const isNew = fresh === kind && index === Math.min(kind === 'leaves' ? leaves : blooms, LIMIT[kind]) - 1;
    const content = isNew
      ? [draw('circle', { class: 'ring-new', r: 20, fill: 'none', stroke: '#fff6c9', 'stroke-width': 2.5 }), group('fresh', shape)]
      : [shape];
    const node = at(spot.x, spot.y, kind === 'blooms' ? spot.angle : 0, kind === 'blooms' ? spot.size : spot.size * 1.05, ...content);
    (isNew ? newest : layers[index % 3]).push(node);
  };
  spots('leaves', leaves).forEach((s, i) => place(s, i, 'leaves', sprig(s, i)));
  spots('blooms', blooms).forEach((s, i) => place(s, i, 'blooms', flower()));

  // The tree gets taller as it is cared for.
  const size = r1(0.66 + 0.34 * Math.min(total, 30) / 30);
  const plant = total
    ? draw('g', { transform: `translate(${BASE.x} ${BASE.y}) scale(${size}) translate(${-BASE.x} ${-BASE.y})` },
      trunk(), ...layers.map((l, i) => group(`sway s${i}`, ...l)), group('sway s0', ...newest))
    : group('sway s0', sapling());

  const svg = draw('svg', { class: 'scene', viewBox: '0 0 360 440', role: 'img', 'aria-label': total ? 'شجرتك تنمو' : 'غرسة صغيرة' },
    definitions(night), ...sky(night), ...ground(blooms, night), ...fallen(blooms), plant, ...drifting(blooms));
  // A touch sends a breeze through the tree.
  svg.addEventListener('click', () => {
    svg.setAttribute('class', 'scene gust');
    setTimeout(() => svg.setAttribute('class', 'scene'), 2400);
  });
  return svg;
}
