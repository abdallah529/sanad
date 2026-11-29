import { createStore, localDate } from './store.js';
import { summarize } from './insights.js';
import { REMINDERS, CLOSING_DUA } from './content.js';
import { createFlow } from './flow.js';

// Reading window.localStorage itself can throw when storage is blocked.
let storage = null;
try { storage = window.localStorage; } catch { /* the help flow works without it */ }
const store = createStore(storage);
const screen = document.getElementById('screen');
const notice = document.getElementById('notice');
const MOODS = [['good', 'بخير'], ['soso', 'بين بين'], ['low', 'متعب']];
const PLACE_NAMES = { room: 'غرفتي', bathroom: 'الحمّام', work: 'العمل', outside: 'خارج البيت', other: 'مكان آخر' };
const FEELING_NAMES = { lonely: 'وحدة', bored: 'ملل', stressed: 'توتر', sad: 'حزن', tired: 'تعب' };
const TIME_NAMES = { morning: 'الصباح', afternoon: 'بعد الظهر', evening: 'المساء', night: 'الليل' };
let timers = [];
let flow = null;
let shownDate = '';
let noticeTimer;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter(Boolean));
  return node;
}
const button = (text, onclick, cls = '') => el('button', { type: 'button', className: cls, onclick }, text);
const link = (text, href, cls = '') => el('a', { href, className: `button ${cls}` }, text);
const homeLink = () => link('الرئيسية', '#home');

const say = (ok, okText = 'تم الحفظ') => notify(ok ? okText : 'تعذّر الحفظ');

function notify(text) {
  clearTimeout(noticeTimer);
  notice.textContent = text;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2500);
}

function show(...nodes) {
  timers.forEach(clearTimeout);
  timers = [];
  screen.replaceChildren(...nodes.filter(Boolean));
  window.scrollTo(0, 0);
}

function home() {
  const data = store.load();
  shownDate = localDate(new Date());
  const today = data.checkins.find(c => c.date === shownDate);
  let mood = today?.mood ?? '';
  const note = el('textarea', { rows: 2, value: today?.note ?? (data.draft.date === shownDate ? data.draft.note : ''), placeholder: 'ملاحظة (اختياري)', 'aria-label': 'ملاحظة' });
  const offer = link('تعال نمرّ بها معًا', '#help', 'primary');
  offer.hidden = mood !== 'low';
  const moodButtons = MOODS.map(([id, label]) => button(label, e => {
    mood = id;
    moodButtons.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    offer.hidden = id !== 'low';
    say(store.saveCheckin(mood, note.value, new Date()));
  }));
  moodButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(MOODS[i][0] === mood)));
  // Saved while typing, because iOS can close the app at any time.
  note.addEventListener('input', () => {
    const now = new Date();
    if (localDate(now) !== shownDate) { store.saveDraft(note.value, now); home(); return; }
    if (!(mood ? store.saveCheckin(mood, note.value, now) : store.saveDraft(note.value, now))) say(false);
  });
  const label = Object.fromEntries(MOODS);

  show(
    el('h1', {}, 'سَنَد'),
    link('ساعدني الآن', '#help', 'primary help center'),
    el('section', { className: 'card' }, el('h2', {}, 'كيف حالك اليوم؟'), el('div', { className: 'row' }, ...moodButtons), note, offer),
    data.wins ? el('p', { className: 'card big' }, `مرّات تجاوزتها: ${data.wins}`) : null,
    link('تعثّرت', '#slip'),
    el('div', { className: 'row' }, link('خططي', '#plans'), link('محفزاتي', '#triggers')),
    data.checkins.length ? el('section', { className: 'card' }, el('h2', {}, 'الأيام الأخيرة'),
      ...data.checkins.slice(0, 7).map(c => el('p', { className: 'user' }, `${c.date} · ${label[c.mood]}${c.note ? ' — ' + c.note : ''}`))) : null,
    el('div', { className: 'row' }, link('أسبابي', '#reasons'), link('الإعدادات', '#settings')),
  );
}

const sacred = r => el('div', { className: 'card' }, el('p', { className: 'sacred' }, r.text), el('p', { className: 'source' }, `${r.source} · ${r.reference}`));
const nextButton = (text = 'التالي') => button(text, () => { flow.next(); help(); }, 'primary');

function help() {
  const data = store.load();
  flow ??= createFlow({ ...data, startIndex: Math.floor(Math.random() * 1000) });
  const { step, reminder, action } = flow.current();
  let body;
  if (step === 'breathe') {
    const cue = el('p', { className: 'big' }, 'شهيق');
    const cycle = () => {
      cue.textContent = 'شهيق';
      timers.push(setTimeout(() => { cue.textContent = 'زفير'; }, 4000), setTimeout(cycle, 10000));
    };
    body = [el('h2', { className: 'big' }, 'تنفّس بهدوء'), el('div', { className: 'breath' }), cue, button('تخطّي', () => { flow.next(); help(); })];
    show(el('div', { className: 'center' }, ...body), homeLink());
    cycle();
    timers.push(setTimeout(() => { flow.next(); help(); }, 60000));
    return;
  }
  if (step === 'reasons') body = [el('h2', { className: 'big' }, 'تذكّر لماذا بدأت'), el('div', { className: 'card' }, el('p', { className: 'user' }, data.reasons)), nextButton()];
  if (step === 'protect') body = [el('h2', { className: 'big' }, 'الحمد لله. هذا ما تريد أن تحافظ عليه'), el('div', { className: 'card' }, el('p', { className: 'user' }, data.protect)), el('p', { className: 'big' }, 'اللهم احفظه لي'), nextButton()];
  if (step === 'warning') body = [el('h2', { className: 'big' }, 'النِّعَم تُحفَظ بالشكر'), sacred(reminder), nextButton('وباب الرجوع مفتوح')];
  if (step === 'reminder') body = [sacred(reminder), nextButton()];
  if (step === 'action') body = [el('h2', { className: 'big' }, 'افعل هذا الآن'), el('p', { className: 'big' }, action.text),
    action.id === 'call' ? link('اتصل الآن', `tel:${data.phone}`) : null, nextButton('تم')];
  if (step === 'plans') body = [el('h2', { className: 'big' }, 'خطتك لهذه اللحظة'), ...data.plans.map(planCard), nextButton('سأفعل')];
  if (step === 'urge') { urge(); return; }
  if (step === 'better') body = [el('h2', { className: 'big' }, 'هل أنت أفضل؟'),
    button('نعم، الحمد لله', () => { flow.answer(true); const ok = store.addWin(); help(); if (!ok) say(false); }, 'primary'),
    button('ليس بعد', () => { flow.answer(false); help(); })];
  if (step === 'closing') body = [el('h2', { className: 'big' }, 'ثبّتك الله'), sacred(reminder), button('آمين', () => { location.hash = '#home'; }, 'primary')];
  show(el('div', { className: 'center' }, ...body.filter(Boolean)), step === 'closing' ? null : homeLink());
}

const planCard = p => el('div', { className: 'card' }, el('p', { className: 'user' }, `إذا ${p.when}`), el('p', { className: 'user' }, `فسوف ${p.then}`));

function planForm(done) {
  const when = el('input', { 'aria-label': 'إذا', placeholder: 'مثل: كنت وحدي ليلًا وأردت فتح أوبرا' });
  const then = el('input', { 'aria-label': 'فسوف', placeholder: 'مثل: أضع الهاتف في المطبخ وأتوضأ' });
  return el('section', { className: 'card' }, el('h2', {}, 'إذا حدث…'), when, el('h2', {}, 'فسوف…'), then,
    button('أضف الخطة', () => {
      if (!when.value.trim() || !then.value.trim()) { notify('اكتب الجزأين أولًا'); return; }
      const ok = store.addPlan(when.value, then.value);
      if (ok) done();
      say(ok);
    }, 'primary'));
}

function plans() {
  show(el('h1', {}, 'خططي'), el('p', { className: 'soft' }, 'سمِّ الموقف الحقيقي، ثم فعلًا بديلًا تقوم به.'),
    ...store.load().plans.map((p, i) => {
      const card = planCard(p);
      card.append(button('حذف', () => { const ok = store.removePlan(i); plans(); say(ok, 'تم الحذف'); }));
      return card;
    }),
    planForm(plans), homeLink());
}

// Rate the urge, watch it without acting on it, then rate it again.
function urge() {
  const step = (...nodes) => show(el('div', { className: 'center' }, ...nodes), homeLink());
  const rate = (title, pick) => step(el('h2', { className: 'big' }, title),
    el('p', { className: 'soft' }, '٠ لا شيء · ١٠ أقوى ما يكون'),
    el('div', { className: 'scale' }, ...Array.from({ length: 11 }, (_, n) => button(String(n), () => pick(n)))),
    button('تخطّي', () => { flow.next(); help(); }));
  rate('ما قوة الرغبة الآن؟', before => {
    const again = () => rate('وما قوتها الآن؟', after => step(
      el('p', { className: 'big' }, `كانت ${before} وصارت ${after}`),
      el('p', { className: 'big' }, after < before ? 'لقد خفّت، وأنت صبرت.' : 'ما زالت قوية، وهذا يحدث. صبرك هذه الدقائق له قيمة.'),
      nextButton()));
    step(el('h2', { className: 'big' }, 'راقب الرغبة كأنها موجة'), el('div', { className: 'breath' }),
      el('p', { className: 'big' }, 'لا تصارعها ولا تتبعها. لاحظ أين تشعر بها في جسدك، وتنفّس.'),
      el('p', { className: 'soft' }, 'ثلاث دقائق'), button('انتهيت', again, 'primary'));
    timers.push(setTimeout(again, 180000));
  });
}

function triggerPicker(done) {
  let place = '';
  const placeButtons = Object.entries(PLACE_NAMES).map(([id, text]) => button(text, e => {
    place = id;
    placeButtons.forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
  }));
  const feelingButtons = Object.entries(FEELING_NAMES).map(([feeling, text]) => button(text, () => {
    if (!place) { notify('اختر المكان أولًا'); return; }
    const ok = store.addTrigger(place, feeling, new Date());
    if (ok) done();
    say(ok);
  }));
  return el('section', { className: 'card' }, el('h2', {}, 'أين كنت؟'), el('div', { className: 'chips' }, ...placeButtons),
    el('h2', {}, 'وماذا كنت تشعر؟'), el('div', { className: 'chips' }, ...feelingButtons));
}

function slip() {
  const verse = id => sacred(REMINDERS.find(r => r.id === id));
  const planStep = () => show(el('h1', {}, 'خطوة واحدة الآن'),
    el('p', { className: 'big' }, 'قم وتوضأ، ثم صلِّ ركعتين.'),
    el('p', { className: 'soft' }, 'ثم جهّز خطة للمرة القادمة (اختياري)'),
    planForm(() => show(el('div', { className: 'center' }, sacred(CLOSING_DUA), link('آمين', '#home', 'primary')))),
    homeLink());
  const record = () => show(el('h1', {}, 'لنفهم ما حدث'), el('p', { className: 'soft' }, 'لتعرف لحظاتك الصعبة، لا لتلوم نفسك.'),
    triggerPicker(planStep), button('تخطّي', planStep), homeLink());
  show(el('h1', {}, 'تعثّرت، والباب مفتوح'), verse('q39-53'),
    el('p', { className: 'soft' }, 'ما تجاوزته من قبل لم يضِع.'), verse('b6306'),
    button('أستغفر الله', record, 'primary'), homeLink());
}

function triggers() {
  const s = summarize(store.load().triggers);
  show(el('h1', {}, 'محفزاتي'),
    s ? el('section', { className: 'card' }, el('p', {}, `عدد المرات المسجّلة: ${s.count}`),
      el('p', {}, `أكثر مكان: ${PLACE_NAMES[s.place]}`), el('p', {}, `أكثر شعور: ${FEELING_NAMES[s.feeling]}`),
      el('p', {}, `أكثر وقت: ${TIME_NAMES[s.time]}`), link('ضع خطة لهذا', '#plans', 'primary'))
      : el('p', { className: 'soft' }, 'لا يوجد شيء بعد. سجّل لحظة صعبة عندما تمرّ بها.'),
    triggerPicker(triggers), homeLink());
}

function shortcutSteps() {
  const url = new URL('#help', location.href).href;
  const manual = () => notify('انسخه يدويًا');
  return el('section', { className: 'card' }, el('h2', {}, 'افتح المساعدة عند فتح أوبرا'),
    el('p', {}, '١. انسخ هذا الرابط:'), el('input', { value: url, readOnly: true, dir: 'ltr', 'aria-label': 'رابط المساعدة' }),
    button('نسخ الرابط', () => {
      const copied = navigator.clipboard?.writeText(url);
      if (copied) copied.then(() => notify('تم النسخ'), manual); else manual();
    }),
    el('p', {}, '٢. افتح تطبيق «الاختصارات»، ثم «الأتمتة»، وأضف أتمتة جديدة.'),
    el('p', {}, '٣. اختر «التطبيق»، ثم أوبرا أو أي تطبيق آخر، و«عند الفتح»، و«التشغيل فورًا».'),
    el('p', {}, '٤. أضف الإجراء «فتح عناوين URL» والصق الرابط.'),
    el('p', { className: 'soft' }, 'سيُفتح في Safari، وقد لا تظهر هناك كتاباتك المحفوظة في تطبيق الشاشة الرئيسية. إن لم تظهر، افتح الرابط في Safari وأضف خططك هناك أيضًا.'));
}

function reasons() {
  const data = store.load();
  const field = (title, hint, value, save) => {
    const box = el('textarea', { rows: 6, value, 'aria-label': title, oninput: () => { if (!save(box.value)) say(false); } });
    return el('section', { className: 'card' }, el('h2', {}, title), el('p', { className: 'soft' }, hint), box,
      button('حفظ', () => say(save(box.value)), 'primary'));
  };
  show(el('h1', {}, 'أسبابي'),
    field('لماذا أريد أن أثبت', 'اكتبها في يوم هادئ، وستراها وقت الشدة.', data.reasons, store.saveReasons),
    field('ما أريد أن أحافظ عليه', 'مثل: عملي، أهلي، راحة قلبي.', data.protect, store.saveProtect),
    homeLink());
}

function settings() {
  const phone = el('input', { type: 'tel', value: store.load().phone, dir: 'ltr', 'aria-label': 'رقم الشخص الموثوق',
    oninput: () => { if (!store.savePhone(phone.value)) say(false); } });
  show(el('h1', {}, 'الإعدادات'),
    el('section', { className: 'card' }, el('h2', {}, 'شخص تثق به'), el('p', { className: 'soft' }, 'رقم هاتفه (اختياري)'), phone,
      button('حفظ', () => { const ok = store.savePhone(phone.value); phone.value = store.load().phone || phone.value; say(ok); }, 'primary')),
    el('section', { className: 'card' }, el('h2', {}, 'تذكير يومي'),
      el('p', {}, '١. افتح تطبيق «التذكيرات» في الآيفون.'), el('p', {}, '٢. أضف تذكيرًا جديدًا، مثل: «كيف حال قلبك اليوم؟»'),
      el('p', {}, '٣. اضغط على (i) واختر الوقت، ثم التكرار «يوميًا».')),
    shortcutSteps(),
    button('حذف كل بياناتي', () => {
      if (!confirm('سيتم حذف كل ما كتبته من هذا الهاتف. هل أنت متأكد؟')) return;
      const ok = store.clear(); settings(); say(ok, 'تم الحذف');
    }),
    homeLink());
}

function route() {
  const name = location.hash.slice(1);
  if (name !== 'help') flow = null;
  ({ help, reasons, settings, plans, slip, triggers }[name] ?? home)();
}
window.addEventListener('hashchange', route);
// The app can stay in memory overnight: show the new day when it comes back.
function refreshDay() {
  const onHome = ['', '#', '#home'].includes(location.hash);
  if (onHome && document.visibilityState === 'visible' && shownDate !== localDate(new Date())) home();
}
document.addEventListener('visibilitychange', refreshDay);
window.addEventListener('pageshow', refreshDay);
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
