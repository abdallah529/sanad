import { createFlow } from './flow.js';
import { REMINDERS, ISTIGHFAR, CLOSING_DUA } from './content.js';

// The earlier version saved notes on the phone. This one stores nothing, so remove them.
try { window.localStorage.removeItem('companion.v1'); } catch { /* nothing to remove */ }

const screen = document.getElementById('screen');
let timers = [];
let flow = null;

function el(tag, className = '', ...children) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children.filter(Boolean));
  return node;
}
function button(text, onclick, className = 'primary') {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onclick);
  return node;
}
function link(text, href, className) {
  const node = el('a', className, text);
  node.href = href;
  return node;
}
function show(main, ...below) {
  timers.forEach(clearTimeout);
  timers = [];
  screen.replaceChildren(el('div', 'center', ...main), el('div', 'actions', ...below.filter(Boolean)));
  window.scrollTo(0, 0);
}
const sacred = r => el('div', 'verse', el('p', 'sacred', r.text), el('p', 'source', `${r.source} · ${r.reference}`));
const homeLink = () => link('رجوع', '#home', 'quiet');

function home() {
  show([el('h1', '', 'سَنَد'), link('ساعدني', '#help', 'circle'), el('p', 'soft', 'أنا معك، خطوة خطوة')],
    link('تعثّرت', '#slip', 'quiet'));
}

function help() {
  flow ??= createFlow(Math.floor(Math.random() * 1000));
  const { step, verse, plan, reachOut } = flow.current();
  const forward = () => { flow.next(); help(); };
  if (step === 'breathe') {
    const cue = el('p', 'title', 'شهيق');
    show([el('div', 'breath'), cue, el('p', 'soft', 'لاحظ الرغبة دون أن تتبعها. هي كالموجة، ترتفع ثم تهدأ.')], button('التالي', forward), homeLink());
    const cycle = () => {
      cue.textContent = 'شهيق';
      timers.push(setTimeout(() => { cue.textContent = 'زفير'; }, 4000), setTimeout(cycle, 10000));
    };
    cycle();
    timers.push(setTimeout(forward, 40000));
  } else if (step === 'support') {
    show([sacred(verse), el('div', 'plan', el('p', 'soft', plan.when), el('p', 'title', plan.then)),
      reachOut ? el('p', 'soft', 'لا تبقَ وحدك. كلّم الآن شخصًا تثق به.') : null].filter(Boolean),
    button('فعلت', forward), homeLink());
  } else if (step === 'better') {
    show([el('p', 'title', 'هل أنت أفضل؟')], button('نعم، الحمد لله', () => { flow.answer(true); help(); }),
      button('ليس بعد', () => { flow.answer(false); help(); }, 'soft-button'), homeLink());
  } else {
    show([el('p', 'title', 'ثبّتك الله'), sacred(CLOSING_DUA)], link('آمين', '#home', 'primary'));
  }
}

function slip() {
  const mercy = REMINDERS.find(r => r.id === 'q39-53');
  const done = () => show([el('p', 'title', 'ثبّتك الله'), sacred(CLOSING_DUA)], link('آمين', '#home', 'primary'));
  const step = () => show([el('p', 'title', 'قم وتوضأ، وابدأ من جديد الآن.'), el('p', 'soft', 'وإن استطعت، كلّم شخصًا تثق به.')],
    button('سأفعل', done), homeLink());
  const forgive = () => show([sacred(ISTIGHFAR)], button('استغفرت', step), homeLink());
  show([el('p', 'title', 'الباب مفتوح'), sacred(mercy)], button('التالي', forgive), homeLink());
}

function route() {
  const name = location.hash.slice(1);
  if (name !== 'help') flow = null;
  ({ help, slip }[name] ?? home)();
}
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
