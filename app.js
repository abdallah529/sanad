import { createFlow, isNight } from './flow.js';
import { createFavorite } from './favorite.js';
import { createGarden, current, TREE } from './garden.js';
import { treeScene } from './tree.js';
import { orchardScene } from './orchard.js';
import { ADHKAR } from './adhkar.js';
import { POOL } from './verses.js';
import { createDeck } from './deck.js';
import { REMINDERS, ISTIGHFAR, CLOSING_DUA, SITUATIONS } from './content.js';
import { el, button, link, icon } from './ui.js';

// Earlier versions saved notes and a phone number. Remove them.
try { for (const key of ['companion.v1', 'sanad.contact']) window.localStorage.removeItem(key); } catch { /* nothing to remove */ }
// Reading window.localStorage itself can throw when storage is blocked.
let storage = null;
try { storage = window.localStorage; } catch { /* help works without it */ }
const favorite = createFavorite(storage);
const garden = createGarden(storage);
const AYAT = POOL.filter(v => v.url.startsWith('https://quran.com/'));
const deck = createDeck(storage, AYAT);

const screen = document.getElementById('screen');
let timers = [];
let flow = null;

function show(main, ...below) {
  timers.forEach(clearTimeout);
  timers = [];
  const center = el('div', 'center', ...main.filter(Boolean));
  center.setAttribute('tabindex', '-1');
  screen.replaceChildren(center, el('div', 'actions', ...below.filter(Boolean)));
  window.scrollTo(0, 0);
  // Screen readers start reading at the new screen.
  center.focus({ preventScroll: true });
}

const title = text => el('h2', 'title', text);
const soft = text => el('p', 'soft', text);
const sacred = r => el('div', 'card verse', el('p', 'sacred', r.text), el('p', 'source', `${r.source} · ${r.reference}`));
const homeLink = () => link('رجوع', '#home', 'quiet');
const badge = (name, tint) => el('span', `badge ${tint}`, icon(name));
const tile = (text, href, name, tint, hint) => link('', href, `tile ${tint}`, badge(name, tint), el('strong', '', text), hint ? el('small', '', hint) : null);

function greeting(hour) {
  if (hour >= 5 && hour < 12) return 'صباح الخير';
  if (hour >= 12 && hour < 22) return 'مساء الخير';
  return 'ليلة هادئة';
}

const wide = (href, name, tint, heading, hint) => link('', href, 'wide card', badge(name, tint), el('span', 'wide-text', el('strong', '', heading), el('small', '', hint)));

function home() {
  const hour = new Date().getHours();
  const morningTime = hour >= 4 && hour < 15;
  show([
    el('header', 'hello', el('p', 'soft', greeting(hour)), el('h1', '', 'لست وحدك')),
    link('', '#help', 'orb', el('span', 'orb-core', 'ساعدني')),
    el('div', 'tiles',
      tile('تعثّرت', '#slip', 'heart', 'peach', 'الباب مفتوح'),
      tile('رحلتي مع الله', '#journey', 'book', 'lilac', 'أذكار وآيات')),
    morningTime ? wide('#morning', 'sun', 'sand', 'أذكار الصباح', 'ابدأ يومك بذكر الله') : wide('#evening', 'moon', 'lilac', 'أذكار المساء', 'اختم يومك بذكر الله'),
    wide('#garden', 'leaf', 'mint', 'حديقتي', 'خيرٌ ينمو بهدوء'),
  ]);
}

const newFlow = quick => createFlow(Math.floor(Math.random() * 1000), { night: isNight(new Date()), quick, favorite: favorite.load() });

// For a shortcut or bookmark: start at the choice, without the breathing screen.
function sos() {
  flow = newFlow(true);
  help();
}

const STEPS = ['breathe', 'situation', 'action', 'reminder', 'better'];
function dots(step) {
  const row = el('div', 'dots', ...STEPS.map(s => el('span', s === step ? 'dot on' : 'dot')));
  row.setAttribute('aria-hidden', 'true');
  return row;
}
const LOOKS = { urge: ['wave', 'mint'], searching: ['search', 'sky'], bypass: ['lock', 'peach'] };
const closing = () => [title('ثبّتك الله'), sacred(CLOSING_DUA)];

function help() {
  flow ??= newFlow(false);
  const { step, action, verse } = flow.current();
  const forward = () => { flow.next(); help(); };
  if (step === 'breathe') {
    const circle = el('div', 'breath', el('span', 'ring'), el('span', 'ring'), el('span', 'ring'));
    circle.setAttribute('aria-hidden', 'true');
    const cue = el('p', 'title', 'شهيق');
    show([dots(step), circle, cue, soft('تنفّس بهدوء، وانتقل متى شئت.')], button('التالي', forward), homeLink());
    const cycle = () => {
      cue.textContent = 'شهيق';
      timers.push(setTimeout(() => { cue.textContent = 'زفير'; }, 4000), setTimeout(cycle, 10000));
    };
    cycle();
  } else if (step === 'situation') {
    show([dots(step), title('ما الذي يحدث الآن؟'),
      el('div', 'list', ...SITUATIONS.map(s => button(s.label, () => { flow.choose(s.id); help(); }, `row ${LOOKS[s.id][1]}`, LOOKS[s.id][0])))],
    homeLink());
  } else if (step === 'action') {
    show([dots(step), el('div', 'card focus', badge('leaf', 'mint'), soft('خطوة واحدة'), title(action.text))], button('فعلت', forward), homeLink());
  } else if (step === 'reminder') {
    show([dots(step), sacred(verse)], button('التالي', forward), homeLink());
  } else if (step === 'better') {
    show([dots(step), badge('heart', 'peach'), title('هل أنت أفضل قليلًا؟')], button('نعم، الحمد لله', () => { flow.answer(true); help(); }),
      button('ليس بعد', () => { flow.answer(false); help(); }, 'secondary'), homeLink());
  } else if (step === 'rest') {
    show([badge('moon', 'lilac'), title('خذ وقتك. لا بأس إن بقيت الرغبة قليلًا.'), soft('ضع الأجهزة بعيدًا، واسترح، وادعُ الله بما في قلبك.'), sacred(CLOSING_DUA)],
      link('الرئيسية', '#home', 'primary'));
  } else {
    show([badge('heart', 'mint'), ...closing()], link('آمين', '#home', 'primary'));
  }
}

function slip() {
  const mercy = REMINDERS.find(r => r.id === 'q39-53');
  // No timer and no counting: only an invitation to step away.
  const quiet = () => show([badge('moon', 'lilac'), title('ابتعد عن الأجهزة ربع ساعة'), soft('ضع الهاتف بعيدًا، واجلس في مكان هادئ.')],
    link('سأبتعد الآن', '#home', 'primary'));
  const done = () => show([badge('heart', 'mint'), ...closing()], button('آمين', quiet));
  const step = () => show([badge('leaf', 'mint'), title('قم وتوضأ، وابدأ من جديد الآن.'), soft('خطوة صغيرة تكفي الآن.')], button('سأفعل', done), homeLink());
  const forgive = () => show([sacred(ISTIGHFAR)], button('استغفرت', step), homeLink());
  show([badge('heart', 'peach'), title('الباب مفتوح'), sacred(mercy)], button('التالي', forgive), homeLink());
}

function journey() {
  show([title('رحلتي مع الله'), soft('خطوة صغيرة، متى شئت.'),
    el('div', 'tiles',
      tile('أذكار الصباح', '#morning', 'sun', 'sand'),
      tile('أذكار المساء', '#evening', 'moon', 'lilac'),
      tile('الاستغفار', '#istighfar', 'heart', 'mint'),
      tile('أذكار أخرى', '#more', 'leaf', 'sand'),
      tile('آية للتأمل', '#reflect', 'book', 'sky'),
      tile('آية قريبة من قلبي', '#verses', 'heart', 'peach'))], homeLink());
}

const MORE = [
  ['tasbih', 'التسبيح والصلاة على النبي ﷺ', 'leaf', 'mint'],
  ['worry', 'عند الهم والكرب', 'wave', 'sky'],
  ['heart', 'العفاف وثبات القلب', 'heart', 'peach'],
  ['prayer', 'بعد الصلاة', 'sun', 'sand'],
  ['sleep', 'النوم والاستيقاظ', 'moon', 'lilac'],
];
function more() {
  show([title('أذكار أخرى'), el('div', 'list', ...MORE.map(([key, label, name, tint]) => link('', `#${key}`, `row ${tint}`, icon(name), el('span', '', label))))], backToJourney());
}

const TIMES = { 3: 'ثلاث مرات', 33: 'ثلاثًا وثلاثين مرة', 70: 'سبعين مرة', 100: 'مئة مرة' };
const arabic = n => n.toLocaleString('ar-EG');

// A tap counter, so nothing has to be kept in mind. Moving on never waits for it.
function counter(times) {
  let done = 0;
  const tap = button('', () => {
    if (done < times) done++;
    paint();
  }, 'counter');
  function paint() {
    tap.textContent = `${arabic(done)} من ${arabic(times)}${done === times ? ' ✓' : ''}`;
    tap.className = done === times ? 'counter done' : 'counter';
  }
  paint();
  return tap;
}
const backToJourney = () => link('رجوع', '#journey', 'quiet');

const darkSky = () => { const hour = new Date().getHours(); return hour >= 18 || hour < 6; };
const picture = (counts, fresh) => treeScene(counts, { night: darkSky(), fresh });
const NEWS = { leaves: 'ورقة جديدة في حديقتك', blooms: 'زهرة جديدة في حديقتك' };

function grown(kind) {
  const before = garden.load().trees.length;
  const ok = garden.grow(kind);
  const now = garden.load();
  if (ok && now.trees.length > before) {
    // Show the finished tree once more, complete, before it moves to the orchard.
    const blooms = now.trees.at(-1);
    show([title('اكتملت شجرتك، الحمد لله'), picture({ leaves: TREE - blooms, blooms }, kind), soft('انتقلت إلى بستانك، وبدأت غرسة جديدة.')],
      link('شاهد بستانك', '#garden', 'primary'), link('الرئيسية', '#home', 'quiet'));
    return;
  }
  show([title('تقبّل الله'), picture(current(now), ok ? kind : undefined), soft(ok ? NEWS[kind] : 'تعذّر حفظ نمو الحديقة.')],
    link('الرئيسية', '#home', 'primary'), backToJourney());
}

// One remembrance per screen. Finishing the set grows one leaf.
function adhkar(list, index = 0) {
  const d = list[index];
  const bar = el('div', 'bar', el('span', ''));
  bar.setAttribute('aria-hidden', 'true');
  bar.children[0].style.width = `${Math.round((index + 1) / list.length * 100)}%`;
  show([bar, sacred(d), TIMES[d.times] ? el('p', 'chip', TIMES[d.times]) : null, TIMES[d.times] ? counter(d.times) : null],
    button('التالي', () => (index + 1 < list.length ? adhkar(list, index + 1) : grown('leaves'))), backToJourney());
}
const sets = Object.fromEntries(Object.keys(ADHKAR).map(key => [key, () => adhkar(ADHKAR[key])]));

// A new verse every time; none returns until all have been shown.
function reflect() {
  const read = verse => {
    const keep = button('', () => { if (favorite.toggle(verse.id)) paint(); else keep.textContent = 'تعذّر الحفظ'; }, 'quiet');
    const paint = () => { keep.textContent = favorite.load() === verse.id ? 'محفوظة قريبة من قلبي ✓' : 'احفظها قريبة من قلبي'; };
    paint();
    show([soft('اقرأ على مهل.'), sacred(verse)], button('قرأتها بتأمّل', () => grown('blooms')),
      button('آية أخرى', () => read(deck.next()), 'secondary'), keep, backToJourney());
  };
  read(deck.next());
}

function gardenScreen() {
  const saved = garden.load(), now = current(saved), grownSoFar = now.leaves + now.blooms;
  const meter = el('div', 'bar', el('span', ''));
  meter.setAttribute('aria-hidden', 'true');
  meter.children[0].style.width = `${Math.round(grownSoFar / TREE * 100)}%`;
  show([title('حديقتي'), picture(now), meter,
    soft(`شجرتك الآن: ${arabic(grownSoFar)} من ${arabic(TREE)}`),
    saved.trees.length ? title('بستانك') : null,
    saved.trees.length ? orchardScene(saved.trees, { night: darkSky() }) : null,
    el('div', 'counts', el('span', 'chip', `الأشجار: ${arabic(saved.trees.length)}`), el('span', 'chip', `الأوراق: ${arabic(saved.leaves)}`), el('span', 'chip', `الأزهار: ${arabic(saved.blooms)}`)),
    soft('ورقة مع كل أذكار تُتمّها، وزهرة مع كل آية تتأملها. وحين تكتمل الشجرة تنتقل إلى بستانك. لا تذبل أبدًا، وليست مقياسًا لإيمانك.')],
  link('زِدها خيرًا', '#journey', 'primary'),
  button('حذف حديقتي', () => { if (window.confirm('هل تريد حذف حديقتك من هذا الهاتف؟') && garden.clear()) gardenScreen(); }, 'quiet'),
  homeLink());
}

function verses(offered) {
  const chosen = favorite.load();
  const list = offered ?? Array.from({ length: 6 }, () => deck.next());
  // The kept verse stays at the top.
  const kept = POOL.find(v => v.id === chosen);
  const items = kept ? [kept, ...list.filter(v => v !== kept)] : list;
  const status = soft(chosen ? 'ستظهر لك أولًا وقت الحاجة. المسها مرة أخرى لإزالتها.' : 'المس ما تحب أن يظهر لك أولًا وقت الحاجة.');
  status.setAttribute('role', 'status');
  show([title('آية قريبة من قلبي'), status, ...items.map(r => {
    const choice = button(r.text, () => { if (favorite.toggle(r.id)) verses(items); else status.textContent = 'تعذّر الحفظ'; }, 'choice');
    choice.setAttribute('aria-pressed', String(r.id === chosen));
    return el('div', 'item', choice, el('p', 'source', `${r.source} · ${r.reference}`));
  })], button('آيات أخرى', () => verses(), 'secondary'), backToJourney());
}

function route() {
  const name = location.hash.slice(1);
  if (name !== 'help' && name !== 'sos') flow = null;
  ({ ...sets, help, sos, slip, journey, more, verses: () => verses(), reflect, garden: gardenScreen }[name] ?? home)();
}
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
