// The orchard: every finished tree is planted here, and the land grows to make room.
import { draw, path, group, at, random, r1, definitions, sky, flower } from './tree.js';

export const SHOWN = 80;
const PER_ROW = 4;
const ROW = 74;
const FIRST = 300;

// A tree's place depends only on its number, so earlier trees never move.
function place(index) {
  const rnd = random(400 + index);
  const row = Math.floor(index / PER_ROW), column = index % PER_ROW;
  return {
    x: r1(52 + column * 84 + (row % 2 ? -14 : 14) + (rnd() - 0.5) * 16),
    y: r1(FIRST + row * ROW + (rnd() - 0.5) * 14),
    size: r1(0.92 + rnd() * 0.2),
  };
}

const shadow = () => draw('ellipse', { cx: 0, cy: 1, rx: 24, ry: 5, fill: '#0d2a1a', 'fill-opacity': 0.25 });
const LEAVES = [['#8fce6b', '#3f8f4e'], ['#6dbb68', '#2c6f46'], ['#b7dc74', '#5a9e4a']];

function round(index, blooms) {
  const rnd = random(900 + index), [light, dark] = LEAVES[index % 3];
  const puffs = [[0, -46, 22], [-17, -36, 15], [18, -37, 16], [-8, -58, 15], [11, -57, 14]];
  const flowers = Array.from({ length: Math.min(blooms, 12) }, () => at((rnd() - 0.5) * 48, -46 + (rnd() - 0.5) * 34, rnd() * 72, 0.34 + rnd() * 0.12, flower('petals')));
  return [
    path('M-4 0C-2-10-3-20-2-30H2C3-20 2-10 5 0Z', { fill: 'url(#bark)' }),
    ...puffs.map(([x, y, r]) => draw('circle', { cx: x, cy: y, r, fill: dark })),
    ...puffs.map(([x, y, r]) => draw('circle', { cx: x - 3, cy: y - 4, r: r1(r * 0.72), fill: light, 'fill-opacity': 0.75 })),
    ...flowers,
  ];
}

const FROND = 'M0 0C8-13 24-15 34-4C22-8 12-6 0 0Z';
function palm(index, blooms) {
  const rnd = random(1300 + index);
  return [
    path('M-4 0C-1-20 -5-40 -1-62H4C0-40 4-20 5 0Z', { fill: 'url(#bark)' }),
    ...[-10, -20, -30, -40, -50].map(y => path(`M-3 ${y}q4 3 7 0`, { fill: 'none', stroke: '#3f2c1f', 'stroke-width': 1 })),
    ...[-168, -135, -100, -65, -25, 10].map((a, i) => at(1, -62, a, 1, path(FROND, { fill: LEAVES[(i + index) % 3][i % 2] }))),
    ...Array.from({ length: Math.min(blooms, 6) + 3 }, () => draw('circle', { cx: r1((rnd() - 0.5) * 14), cy: r1(-58 + rnd() * 7), r: 2.4, fill: '#c9792c' })),
  ];
}

function pond() {
  return group('pond',
    draw('ellipse', { cx: 82, cy: 254, rx: 54, ry: 15, fill: '#6fb7d6' }),
    draw('ellipse', { cx: 74, cy: 251, rx: 30, ry: 6, fill: '#c9ecf7', 'fill-opacity': 0.7 }),
    path('M118 252q3-14 1-22M126 254q5-11 8-17', { fill: 'none', stroke: '#3c7d4c', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
}
const WING = 'M0 0C-12-12-18 2-5 5C-12 14 0 14 0 3C0 14 12 14 5 5C18 2 12-12 0 0Z';
function butterfly(i) {
  const colour = ['#f4a64c', '#a98be0', '#ef7f9c'][i % 3];
  return at(70 + i * 105, 180 + (i % 2) * 60, i * 17 - 12, 0.7, group(`butterfly b${i % 3}`, path(WING, { fill: colour }), path('M0-2V9', { stroke: '#3f2c1f', 'stroke-width': 1.5 })));
}
function bird(i) {
  return at(70 + i * 46, 100 + (i % 2) * 22, 0, 1 - i * 0.1, group('bird', path('M-9 0q5-7 9 0q4-7 9 0', { fill: 'none', stroke: '#33506b', 'stroke-width': 2, 'stroke-linecap': 'round' })));
}

export function orchardScene(trees, { night = false } = {}) {
  const first = Math.max(0, trees.length - SHOWN);
  const shown = trees.slice(first);
  // Far rows first, so nearer trees stand in front of them.
  const planted = shown.map((blooms, i) => {
    const p = place(i), index = first + i;
    return draw('g', { class: 'orchard-tree', transform: `translate(${p.x} ${p.y}) scale(${p.size})` },
      shadow(), group(`sway-small s${index % 3}`, ...(index % 4 === 3 ? palm(index, blooms) : round(index, blooms))));
  });
  const height = Math.max(440, FIRST + Math.ceil(shown.length / PER_ROW) * ROW + 20);
  const rnd = random(19);
  const meadow = Array.from({ length: Math.min(trees.length * 5, Math.round(height / 5)) }, () =>
    at(10 + rnd() * 340, 236 + rnd() * (height - 246), rnd() * 70, 0.2 + rnd() * 0.18, flower('meadow')));

  return draw('svg', { class: 'orchard', viewBox: `0 0 360 ${height}`, role: 'img', 'aria-label': 'بستانك' },
    definitions(night), ...sky(night),
    path(`M0 232C80 206 150 238 220 220C280 206 320 214 360 226V${height}H0Z`, { fill: `url(#near-${night ? 'night' : 'day'})` }),
    ...(trees.length >= 3 ? [pond()] : []), ...meadow, ...planted,
    ...(trees.length ? Array.from({ length: Math.min(trees.length, 3) }, (_, i) => butterfly(i)) : []),
    ...(trees.length >= 5 ? [0, 1, 2].map(bird) : []));
}
