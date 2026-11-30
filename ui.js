// Small building blocks for the screens, and our own drawings.
const SVG = 'http://www.w3.org/2000/svg';

export function el(tag, className = '', ...children) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children.filter(Boolean));
  return node;
}
export function button(text, onclick, className = 'primary', iconName) {
  const node = el('button', className, iconName ? icon(iconName) : null, text);
  node.type = 'button';
  node.addEventListener('click', onclick);
  return node;
}
export function link(text, href, className, ...children) {
  const node = el('a', className, ...children, text);
  node.href = href;
  return node;
}

function draw(tag, attrs, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

const ICONS = {
  wave: 'M3 14c2.5-6 5-6 7.5 0s5 6 10.5-3',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 4.500 4.500',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  heart: 'M12 20s-8-4.800-8-10.500C4 6.400 6 5 8.200 5c1.600 0 3 .9 3.800 2.300C12.800 5.900 14.200 5 15.800 5 18 5 20 6.400 20 9.500 20 15.200 12 20 12 20Z',
  book: 'M12 6c-2-1.600-4.700-2-8-1.500v14c3.300-.500 6-.100 8 1.500 2-1.600 4.700-2 8-1.500v-14c-3.300-.500-6-.100-8 1.500Zm0 0v14',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z',
  leaf: 'M5 19C4 10 10 4 20 4c0 10-6 16-15 15Zm0 0 8-8',
};
export function icon(name) {
  return draw('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, draw('path', { d: ICONS[name] }));
}
