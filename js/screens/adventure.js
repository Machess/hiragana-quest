// An Adventure from start to stamp, Mochi's Journey screens, good night and the play-time clock.
import { el, mochi, wait, holdButton, lanternSVG, petals, kobanPill, said, toast } from '../ui.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import * as L from '../learn.js';
import { ROW_CHARS, introduced, isIntroduced, hasSound, reviewed } from '../learn.js';
import { Session, ExitError, planAdventure, planLevel, finishSession, logDay, dayKey } from '../session.js';
import { levelCheck } from '../games/check.js';
import { hidden } from '../games/hidden.js';
import { tsu } from '../games/tsu.js';
import { meet, trace, listen, picwrite, dictation } from '../games/core.js';
import { goldfish, memory, karuta } from '../games/extra.js';
import { detective, spot, sushi, river, readmatch } from '../games/more.js';
import * as J from '../journey.js';
import { showRoom } from '../room.js';
import * as B from '../bedtime.js';
import { readBook } from '../reader.js';
import { app, profile, screen, backBtn } from '../app.js';
import { showProfiles, showHome, pathStones } from './home.js';
import { SOUND_GAMES, runDojo } from './dojo.js';
import { showDressingRoom } from './dressing.js';
import { openBook } from './collections.js';

// ================= Adventure =================
export let busy = false;          // an Adventure's ending is showing (the play limit waits for it)
export async function runAdventure() {
  const p = profile;
  const city = J.currentCity(p);              // where on the Journey this Adventure happens
  const plan = planAdventure(p);
  A.preloadChars(plan.pool);
  const s = new Session({ profile: p, root: app, steps: plan.steps.length, onExit: () => showHome() });
  s.cityScene = plan.arrival ? null : J.cityScene(p);
  try {
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      if (i > 0) await s.calm(900);   // let the last game finish talking, then a breath
      const r = await runStep(s, step, plan.pool);
      if (s.exited) return;
      if (!['meet', 'review-start', 'review-end', 'arrive', 'rowday'].includes(step.type)) s.cleared();
      s.nextStep();
      // Nearly everything right first try: offer the next level straight away (once per adventure).
      const answered = s.correctCount + s.missCount;
      // (Level 3 is the row day, so a pair is only offered Level 2; a row that is one unit, like
      // the marks rows, can go on to its row challenge.)
      const offerU = step.unitId && L.UNITS.find((x) => x.id === step.unitId);
      const offerOK = offerU && (step.level + 1 < 3 || L.rowUnits(offerU.row).length === 1);
      if (step.type === 'check' && offerOK && r && r.passed && step.level < 3 && !s.bonusOffered && answered && s.correctCount / answered >= 0.9) {
        s.bonusOffered = true;
        if (await offerNextLevel(s, step.level + 1)) {
          const u = L.UNITS.find((x) => x.id === step.unitId);
          const more = planLevel(p, u, step.level + 1).steps;
          plan.steps.push(...more);
          s.addSteps(more.length);
        }
      }
    }
    await s.calm(900);
  } catch (e) {
    if (e instanceof ExitError) return;
    throw e;
  }
  if (plan.arrival) J.markArrived(p, plan.arrival.stop.id);
  const result = finishSession(p, s, plan.fresh, city ? city.stop.id : null);
  busy = true;
  try {
  await stepsSummary(result.climbed);
  await trophyCeremony(result);
  await journeyTravel();
  } finally { busy = false; }
  await stampEnd(s);
}

// ---------------- Mochi's Journey ----------------
// Every gold row is a stop on a trip across Japan; each stop opens a painting in Hidden Hiragana.
export function journeyCtx(onBack) {
  const p = profile;
  return {
    profile: p, screen, backBtn, onBack, canPlay: introduced(p).length > 0,
    read: (id) => openBook(id, () => showJourney()),
    known: (c) => isIntroduced(p, c),
    // Play Hidden Hiragana in that painting with the hiragana that need it most.
    play: (scene) => {
      const known = introduced(p);
      const weak = [...known].sort((a, b) => L.mastery(p, a) - L.mastery(p, b));
      const pick = [...new Set([...weak.slice(0, 4), ...known.slice(-3)])].slice(0, 6);
      runDojo('hidden', pick, () => showJourney(), { scene });
    },
  };
}
// Mochi travels to every stop reached since the map was last seen (only the latest hop the
// first time, for a player who was already on the way when the Journey came).
// Each move starts with a ticket. Normal play moves one stop at a time; the end of the first trip
// is two (home to Tokyo, then the bullet train to the first station).
export async function journeyTravel(onBack = () => showHome()) {
  const p = profile;
  const n = J.position(p).linear;
  const seen = p.journeySeen == null ? Math.max(0, n - 1) : p.journeySeen;
  if (n <= seen) { if (p.journeySeen == null) { p.journeySeen = n; S.save(); } return false; }
  const from = seen >= n - 2 ? seen : n - 1;
  p.journeySeen = n;
  S.save();
  const ctx = journeyCtx(onBack);
  // The ticket sits on the map, slides away by itself, and the trip starts.
  for (const leg of J.legsBetween(from, n)) await J.showJourney(ctx, { trip: leg.trip, travel: [leg.from, leg.to], ticket: true });
  return true;
}
export async function showJourney() {
  if (await journeyTravel()) { showJourney(); return; }
  J.showJourney(journeyCtx(() => showHome()));
}
// Mochi's room: furniture bought with koban; the wardrobe is in there too.
export function openRoom() {
  showRoom({ profile, screen, backBtn, onBack: () => showHome(), dress: () => showDressingRoom('color', undefined, openRoom),
    known: (c) => isIntroduced(profile, c) });
}

// ---------------- Mochi's daily review ----------------
// The first Adventure of the day opens with the hiragana that are due again (spaced review).
export function greetingLine() { const h = new Date().getHours(); return h < 11 ? 'ohayou' : h < 18 ? 'konnichiwa' : 'konbanwa'; }
// Row day: the whole row goes for gold together, ending with the row challenge.
export function rowDayCard(s, { row }) {
  const r = ROW_CHARS[row];
  const chars = L.rowUnits(row).flatMap((u) => u.chars);
  const city = J.currentCity(s.p);
  return new Promise((res) => {
    const go = A.afterSpeech(el('button', { class: 'btn big' }, 'Let’s go for gold!'));
    s.view('check-card rowday',
      el('h2', {}, `🏮 Row day: the ${r.label} row`),
      el('div', { class: 'check-kana kana many' }, ...chars.map((h) => el('span', {}, h))),
      el('div', { class: 'check-side' }, mochi('stars', 'lg'), el('div', { class: 'bubble' }, ...said('zenbu'),
        el('span', { class: 'arrive-what' }, 'Practise the whole row, then the row challenge. Pass it and the row turns gold', city && city.trip === 1 && row < L.BASIC_ROWS - 1 ? ' and Mochi travels on!' : '!'))),
      el('div', { class: 'center' }, go));
    A.say('zenbu', { lead: 300 });
    go.addEventListener('click', res, { once: true });
  });
}

// Arrival day: Mochi has just arrived in a new city on the Journey.
export function arriveCard(s, { city, label }) {
  const st = J.cityById(city);
  const sc = st.scene && J.sceneOf(st.scene);
  const what = ['No new hiragana today. Let’s look around and wake up ', el('b', {}, label), '.'];
  return new Promise((res) => {
    const go = A.afterSpeech(el('button', { class: 'btn big' }, 'Let’s look around!'));
    s.view('check-card arrive',
      el('h2', {}, `🎒 Arrival day: ${st.en}`),
      sc ? el('img', { class: 'arrive-pic', src: sc.img, alt: sc.name }) : el('div', { class: 'arrive-pic empty' }, '🗾'),
      el('div', { class: 'check-side' }, mochi('stars', 'lg'), el('div', { class: 'bubble' }, ...said(`yokoso_${city}`), el('span', { class: 'arrive-what' }, ...what))),
      el('div', { class: 'center' }, go));
    A.say(`yokoso_${city}`, { lead: 300 });
    go.addEventListener('click', res, { once: true });
  });
}

export function reviewStart(s, { chars }) {
  s.review = { chars: new Set(chars), seen: new Set(), bad: new Set() };
  return new Promise((res) => {
    const go = A.afterSpeech(el('button', { class: 'btn big' }, 'Let’s go!'));
    const hello = greetingLine();
    s.view('check-card review',
      el('h2', {}, '☀️ Review time'),
      el('div', { class: 'check-kana kana' + (chars.length > 4 || chars.some((h) => h.length > 1) ? ' many' : '') }, ...chars.map((h) => el('span', {}, h))),
      el('div', { class: 'check-side' }, mochi('happy', 'lg'), el('div', { class: 'bubble' }, ...said(hello), ...said('fukushuu', 'Let’s wake up the hiragana you learned before. A few minutes, then the Adventure!'))),
      el('div', { class: 'center' }, go));
    A.say(hello, { lead: 300 });
    A.say('fukushuu');
    go.addEventListener('click', res, { once: true });
  });
}
export function reviewEnd(s, { chars }) {
  const p = s.p;
  const rv = s.review || { seen: new Set(), bad: new Set() };
  chars.forEach((h) => { if (rv.seen.has(h)) reviewed(p, h, !rv.bad.has(h)); });
  p.reviewDay = S.todayStr();
  S.save();
  s.review = null;
  const good = chars.filter((h) => rv.seen.has(h) && !rv.bad.has(h));
  return new Promise((res) => {
    const go = A.afterSpeech(el('button', { class: 'btn big' }, 'On to the Adventure!'));
    s.view('check-card review-end',
      el('h2', {}, good.length === chars.filter((h) => rv.seen.has(h)).length ? 'All awake! ☀️' : 'Review done!'),
      el('div', { class: 'review-list kana' }, ...chars.filter((h) => rv.seen.has(h)).map((h) => el('span', { class: rv.bad.has(h) ? 'again' : 'ok' }, h))),
      el('p', { class: 'small center' }, 'Green ones come back in a few days. Orange ones come back tomorrow.'),
      el('div', { class: 'check-side' }, mochi('happy', 'md'), el('div', { class: 'bubble' }, ...said('oboeteta'))),
      el('div', { class: 'center' }, go));
    A.say('oboeteta', { lead: 300 });
    go.addEventListener('click', res, { once: true });
  });
}

// "You're doing great — try Level 2 now?" Yes adds the next level's games to this adventure.
export function offerNextLevel(s, level) {
  return new Promise((res) => {
    const later = A.afterSpeech(el('button', { class: 'btn soft big' }, 'Next time'));
    const yes = A.afterSpeech(el('button', { class: 'btn big' }, 'Yes!'));
    later.onclick = () => res(false);
    yes.onclick = () => res(true);
    s.view('check-card offer', el('h2', {}, `So good! Try Level ${level} now?`),
      el('div', { class: 'check-side' }, mochi('happy', 'lg'), el('div', { class: 'bubble' }, `${L.LEVELS[level].icon} ${L.LEVELS[level].name}`)),
      el('div', { class: 'row-btns center' }, later, yes));
  });
}

export const COUNTS = { trace: 3, listen: 6, goldfish: 6, detective: 5, spot: 4, picwrite: 3, dictation: 3, sushi: 3, readmatch: 4, river: 2 };
export async function runStep(s, step, pool) {
  const o = { pool: step.pool || pool, boost: step.boost || [], only: step.only || null, count: step.count || COUNTS[step.type], scene: step.scene || null };
  if (SOUND_GAMES.has(step.type)) {                // never ask to hear the little っ
    o.pool = o.pool.filter(hasSound);
    if (o.only) o.only = o.only.filter(hasSound);
    if (o.only && !o.only.length) o.only = null;
  }
  switch (step.type) {
    case 'check': return levelCheck(s, step);
    case 'review-start': return reviewStart(s, step);
    case 'arrive': return arriveCard(s, step);
    case 'rowday': return rowDayCard(s, step);
    case 'book': return readBook(s.p, step.book, { view: (cls, ...c) => s.view(cls, ...c), pages: step.pages || null });
    case 'review-end': return reviewEnd(s, step);
    case 'meet': return meet(s, step.h);
    case 'trace': return trace(s, o);
    case 'listen': return listen(s, o);
    case 'goldfish': return goldfish(s, o);
    case 'picwrite': return picwrite(s, o);
    case 'dictation': return dictation(s, o);
    case 'memory': return memory(s, o);
    case 'hidden': return hidden(s, o);
    case 'tsu': return tsu(s, o);
    case 'karuta': return karuta(s, { ...o, players: step.players || [{ profile: s.p, name: s.p.name, avatar: s.p.avatar }] });
    case 'detective': return detective(s, o);
    case 'spot': return spot(s, o);
    case 'sushi': return sushi(s, o);
    case 'river': return river(s, o);
    case 'readmatch': return readmatch(s, o);
  }
}

// "Today's steps": every character that moved along its path this session.
export async function stepsSummary(climbed) {
  if (!climbed || !climbed.length) return;
  const p = profile;
  const byChar = new Map();
  for (const c of climbed) {
    const e = byChar.get(c.h) || { h: c.h, steps: [] };
    e.steps.push(c.from);
    byChar.set(c.h, e);
  }
  const rows = [...byChar.values()].slice(0, 6).map((e) =>
    el('div', { class: 'sum-row' }, el('span', { class: 'sum-kana kana' }, e.h), pathStones(p, e.h, { compact: true, lit: e.steps })));
  const next = A.afterSpeech(el('button', { class: 'btn big' }, 'Next'));
  screen('summary', el('h2', {}, 'Steps you climbed today'), el('div', { class: 'sum-list' }, ...rows),
    el('div', { class: 'center' }, mochi('happy', 'md'), next));
  A.chime(1);
  await new Promise((r) => next.addEventListener('click', r, { once: true }));
}

// Celebrations are about rows: a row's lantern moving up a stage (bronze, silver, gold).
export async function trophyCeremony({ stages = [] }) {
  if (!stages.length) return;
  const shelf = el('div', { class: 'ceremony-shelf' });
  const gold = stages.some((x) => x.stage === 3);
  const v = screen('ceremony',
    el('h2', { class: 'said' }, ...said('trophy', gold ? 'A row is gold!' : 'Your row lantern grew!')),
    shelf,
    el('div', { class: 'center' }, mochi('happy', 'md')));
  A.say('trophy', { lead: 300 });
  // At most a handful at once (a restored save can move many): the rest wait in the Trophy room.
  for (const { row, stage } of stages.slice(0, 6)) {
    shelf.append(el('div', { class: 'cer-item row' }, el('div', { html: lanternSVG(row.label, stage) }),
      el('div', { class: 'cer-label' }, ['', 'Bronze · all met', 'Silver · heard & read', 'Gold · row complete!'][stage])));
    A.chime(stage >= 2 ? 2 : 1);
    if (stage === 3) petals(16);
    await wait(1100);
  }
  const next = A.afterSpeech(el('button', { class: 'btn big' }, 'Next'));
  v.append(el('div', { class: 'center' }, next));
  await new Promise((r) => next.addEventListener('click', r, { once: true }));
}

export async function stampEnd(s) {
  const p = profile;
  const card = stampCard(p, true);
  const m = mochi('sleepy', 'md');
  // A natural place to stop: "Done for today" is the big button. With a daily limit that has
  // been reached it is the only one.
  const sleepy = B.reached(p);
  const done = el('button', { class: 'btn big done-today', disabled: true }, sleepy ? '🌙 Good night' : '🌙 Done for today');
  const keep = sleepy ? null : el('button', { class: 'btn soft keep-playing', disabled: true }, 'Keep playing');
  screen('stamp-end',
    el('div', { class: 'stamp-end-top' }, m, el('div', { class: 'bubble' }, el('span', { class: 'said-ja kana' }, A.line('ganbatta').ja), `Great work today! You got ${s.correctCount} right`,
      s.coinsEarned ? el('span', { class: 'earned' }, ' and earned ', kobanPill(s.coinsEarned)) : '', '.')),
    card,
    el('div', { class: 'center row-btns' }, keep, done));
  await wait(700);
  A.stampThunk();
  card.querySelector('.stamp.new')?.classList.add('land');
  A.say('ganbatta', { lead: 700 });
  A.afterSpeech(done);
  done.onclick = () => showGoodnight(sleepy);
  if (keep) { A.afterSpeech(keep); keep.onclick = () => showHome(); }
}

// ---------------- Good night ----------------
// The end of the day: chosen by the child (Done for today) or the daily limit.
export function showGoodnight(limit = false) {
  const p = profile;
  const u = B.used(p);
  const bye = A.afterSpeech(el('button', { class: 'btn big' }, 'Bye! 👋'));
  bye.onclick = () => showProfiles();
  screen('goodnight', nightSky(),
    el('div', { class: 'gn-body' }, el('div', { class: 'gn-mochi' }, mochi('sleepy', 'lg'), el('div', { class: 'gn-z' }, 'z', el('span', {}, 'z'), el('span', {}, 'z'))),
      el('div', { class: 'bubble' }, ...said(limit ? 'goodnight' : 'oyasumi'), el('span', { class: 'gn-name' }, `See you tomorrow, ${p.name}!`))),
    el('div', { class: 'gn-today' }, `Today: 🔴 ${u.adv} ${u.adv === 1 ? 'Adventure' : 'Adventures'} · ⏱ ${Math.max(1, u.min)} min`),
    el('div', { class: 'center' }, bye));
  if (limit) { A.say('nemui', { interrupt: true, lead: 300 }); A.say('goodnight'); } else A.say('oyasumi', { interrupt: true, lead: 300 });
}
// Home while the daily limit is reached: Mochi sleeps until tomorrow.
export function showSleep() {
  const p = profile;
  const sw = el('button', { class: 'btn big' }, 'Change player');
  sw.onclick = () => showProfiles();
  screen('goodnight sleep', nightSky(),
    el('div', { class: 'topline' }, el('div', { class: 'who', style: { '--c': p.color } }, el('span', { class: 'avatar' }, p.avatar), p.name)),
    el('div', { class: 'gn-body' }, el('div', { class: 'gn-mochi' }, mochi('sleepy', 'lg'), el('div', { class: 'gn-z' }, 'z', el('span', {}, 'z'), el('span', {}, 'z'))),
      el('div', { class: 'bubble' }, el('b', {}, 'Mochi is asleep 💤'), el('span', { class: 'gn-name' }, 'Come back tomorrow for a new Adventure!'))),
    el('div', { class: 'center row-btns' }, sw),
    el('div', { class: 'gn-grown' }, holdButton(`Grown-ups (hold): ${B.extraLabel(p)}`, 2000, () => { B.addExtra(p); S.save(); showHome(); }, 'small')));
}
export function nightSky() {
  const stars = Array.from({ length: 34 }, (_, i) => el('i', { style: { left: `${(i * 37) % 100}%`, top: `${(i * 53) % 60}%`, '--d': `${(i % 7) * 0.4}s` } }));
  return el('div', { class: 'night-sky' }, el('div', { class: 'moon' }), ...stars);
}
// Counts time in the app for the daily limit (not on the player list or grown-up pages).
export let ticks = 0;
setInterval(() => {
  const p = profile;
  if (!p || document.hidden) return;
  const cur = app.firstElementChild;
  if (!cur || ['profiles', 'parent', 'progress', 'goodnight'].some((c) => cur.classList.contains(c))) return;
  logDay(p, { app: 10 });
  if (++ticks % 6 === 0) S.save();
  const lf = B.left(p);
  if (!lf || lf.kind !== 'min') return;
  const inGame = busy || cur.classList.contains('game-screen') || cur.classList.contains('stamp-end');
  const d = p.days[dayKey()];
  if (lf.n <= 5 && lf.n > 0 && !d.yawned) {           // nearly time: one yawn
    d.yawned = 1;
    A.say('nemui');
    toast(el('span', {}, '🥱 Mochi is getting sleepy… ', el('b', {}, inGame ? 'Let’s finish this game.' : 'Time for one more game.')), 3200);
  }
  if (lf.n <= 0 && !inGame) { S.save(); showGoodnight(true); }
}, 10000);

export function stampCard(p, animateLast = false) {
  const per = 20;
  const total = p.stamps.length;
  const cardIdx = Math.max(0, Math.floor((total - 1) / per));
  const slice = p.stamps.slice(cardIdx * per, cardIdx * per + per);
  const slots = Array.from({ length: per }, (_, i) => {
    const st = slice[i];
    if (!st) return el('div', { class: 'slot' }, el('span', { class: 'slot-n' }, i + 1));
    const isNew = animateLast && i === slice.length - 1;
    // Stamp rally: Adventures on the Journey get the city's own stamp.
    if (st.city) {
      return el('div', { class: 'slot' }, el('div', { class: 'stamp city' + (isNew ? ' new' : ''),
        style: { '--r': ((st.date % 17) - 8) + 'deg', color: J.inkOf(st.city), borderColor: J.inkOf(st.city) }, html: J.stampSVG(st.city) }));
    }
    return el('div', { class: 'slot' },
      el('div', { class: 'stamp' + (isNew ? ' new' : ''), style: { '--r': ((st.date % 17) - 8) + 'deg' } }, st.h));
  });
  return el('div', { class: 'stamp-card' },
    el('div', { class: 'stamp-card-title' }, `Stamp card ${cardIdx + 1}`, el('span', {}, `${total} ${total === 1 ? 'adventure' : 'adventures'}`)),
    el('div', { class: 'stamp-grid' }, ...slots));
}
