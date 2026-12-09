// A play session: top bar (progress stones + streak lanterns), streak celebrations,
// and the adventure planner that strings games together.
import { said, el, mochi, petals, icon, wait, toast, overlay, keepAwake } from './ui.js';
import { safeScreen } from './update.js';
import { countAnswer, addCoins, EARN, balance } from './wardrobe.js';
import { kobanPill } from './ui.js';
import * as A from './audio.js';
import { introduced, updateTrophies, playableWords, onStepUp, stepOf, S, STEPS, MASTERED, isIntroduced, ensureUnits, currentUnit, nextUnit, unitLevel, rowUnits, reviewChars, units, hasSound, plainOf, reviewDue } from './learn.js';
import { save } from './store.js';
import { arrivalDue, rowsLabel, unitsAt, openBooks } from './journey.js';
import { BOOKS } from './books.js';

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export class Session {
  constructor({ profile, root, steps = 1, onExit }) {
    this.p = profile;
    // The streak counts finished mini-games (writing, listening, goldfish, memory, a painting …),
    // kept per player across adventures; a lantern lights for each, and every 5th is celebrated.
    this.streak = profile.gameStreak || 0;
    // Time spent, for the grown-ups' page: counted only while the app is on screen.
    this.clock = setInterval(() => {
      if (this.exited || document.hidden) return;
      logDay(this.p, { s: 5 });
      if ((this.ticks = (this.ticks || 0) + 1) % 6 === 0) save();
    }, 5000);
    this.correctCount = 0;
    this.missCount = 0;
    this.practiced = {};
    this.exited = false;
    this.onExit = onExit;
    this.steps = steps;
    this.step = 0;
    this.climbed = [];   // path steps climbed this session: { h, from, to }
    onStepUp((e) => this.stepUp(e));

    this.mini = mochi('idle', 'sm');
    this.stones = el('div', { class: 'stones' });
    this.lanternBar = el('div', { class: 'lantern-bar', 'aria-label': 'streak lanterns' });
    for (let i = 0; i < 5; i++) this.lanternBar.append(el('span', { class: 'lamp' }));
    const homeBtn = el('button', { class: 'icon-btn', 'aria-label': 'Leave', html: icon('home') });
    homeBtn.addEventListener('click', () => this.askExit());
    this.coinsEarned = 0;
    this.coinPill = kobanPill(balance(profile), 'game');
    this.top = el('header', { class: 'game-top' }, homeBtn, this.stones, this.coinPill, this.lanternBar, this.mini);
    this.stage = el('main', { class: 'stage' });
    this.node = el('div', { class: 'screen game-screen' }, this.top, this.stage);
    root.replaceChildren(this.node);
    this.renderStones();
    this.renderLanterns();
    keepAwake(true);
    safeScreen(false); // never update in the middle of a game
  }

  renderStones() {
    this.stones.replaceChildren(
      ...Array.from({ length: this.steps }, (_, i) =>
        el('span', { class: 'stone' + (i < this.step ? ' done' : i === this.step ? ' here' : '') })),
    );
  }
  nextStep() { this.step++; this.renderStones(); }
  addSteps(n) { this.steps += n; this.renderStones(); }

  // Clear the stage and put a fresh game view into it.
  view(cls, ...children) {
    const v = el('div', { class: `view ${cls}` }, ...children);
    this.stage.replaceChildren(v);
    return v;
  }

  // A koban was earned: the counter in the top bar gives a small bump and a soft clink.
  earned(n) {
    if (!n) return;
    this.coinsEarned += n;
    this.coinPill.querySelector('b').textContent = balance(this.p);
    this.coinPill.classList.remove('bump'); void this.coinPill.offsetWidth; this.coinPill.classList.add('bump');
    setTimeout(() => A.clink(), 250);
  }
  // Koban paid (a hint): the counter goes down with a soft bump.
  spent() {
    this.coinPill.querySelector('b').textContent = balance(this.p);
    this.coinPill.classList.remove('bump'); void this.coinPill.offsetWidth; this.coinPill.classList.add('bump');
  }
  // prof: who answered (two-player Karuta credits the winner; a guest earns nothing).
  correct(h, prof = this.p) {
    if (prof) { const n = countAnswer(prof); if (prof === this.p) this.earned(n); }
    this.correctCount++;
    logDay(this.p, { right: 1 });
    if (this.review && h) this.review.seen.add(h);
    if (h) this.practiced[h] = (this.practiced[h] || 0) + 1;
    A.chime(0);
  }
  // Lanterns show the way to the next 5: 1–4 lit, all 5 at a milestone.
  renderLanterns(glowNew = false) {
    const n = this.streak > 0 && this.streak % 5 === 0 ? 5 : this.streak % 5;
    [...this.lanternBar.children].forEach((l, i) => l.classList.toggle('lit', i < n));
    const lamp = this.lanternBar.children[n - 1];
    if (glowNew && lamp) { lamp.classList.remove('glow'); void lamp.offsetWidth; lamp.classList.add('glow'); }
  }
  // A mini-game was finished. Milestones (5, 10, 15 …) are celebrated at the next calm moment,
  // once Mochi has finished talking about the game.
  cleared() {
    logDay(this.p, { games: 1 });
    this.streak++;
    this.p.gameStreak = this.streak;
    if (this.streak > (this.p.bestStreak || 0)) this.p.bestStreak = this.streak;
    save();
    this.renderLanterns(true);
    if (this.streak % 5 === 0) this.pendingStreak = this.streak;
  }
  async celebrateStreak(n) {
    const big = n % 10 === 0;
    A.chime(big ? 2 : 1);
    petals(big ? 18 : 12);
    this.mini.setMood('happy');
    this.mini.hop();
    const close = toast(el('span', { class: 'streak-toast said' }, ...said(big ? 'streak10' : 'streak5', `${n} in a row!`)), 0);
    await A.say(big ? 'streak10' : 'streak5', { lead: 500 });
    await A.idle();
    await wait(700);
    close();
    this.mini.setMood('idle');
  }
  // The calm moment between one thing and the next: wait until Mochi has finished talking,
  // celebrate a streak if one is due, then a short pause before the view changes.
  async calm(pause = 700) {
    guard(this);
    await A.idle();
    if (this.pendingStreak) { const n = this.pendingStreak; this.pendingStreak = 0; await this.celebrateStreak(n); }
    await wait(pause);
    guard(this);
  }
  // A character moved one stone along its path: a small, calm moment.
  stepUp({ h, from, to }) {
    this.climbed.push({ h, from, to });
    this.earned(addCoins(this.p, to >= MASTERED ? EARN.master : EARN.step));
    const st = STEPS[to];
    const label = to >= MASTERED ? 'Mastered!' : `${st.icon} ${st.name}`;
    setTimeout(() => {
      A.chime(1);
      toast(el('span', { class: 'step-toast' }, el('span', { class: 'kana' }, h), ' → ', label), 2200);
      this.mini.setMood('happy'); this.mini.hop();
      setTimeout(() => this.mini.setMood('idle'), 1600);
    }, 700);
  }
  end() { onStepUp(null); clearInterval(this.clock); save(); }
  // Remember which hiragana a child mixes up (wanted ぬ, picked め) for the grown-ups' page.
  mixup(h, picked) {
    if (!h || !picked || h === picked) return;
    const m = (this.p.mixups = this.p.mixups || {});
    const k = [h, picked].sort().join('|');
    m[k] = { n: ((m[k] && m[k].n) || 0) + 1, last: Date.now() };
  }
  // Practice that doesn't count as an answer (Memory matches): no streak change, no koban.
  practise(h) {
    if (h) this.practiced[h] = (this.practiced[h] || 0) + 1;
    A.chime(0);
  }
  miss(h, picked = null) {
    // No sad sounds. (A slip doesn't break the streak: the streak counts finished games.)
    this.missCount++;
    logDay(this.p, { slips: 1 });
    if (this.review && h) { this.review.seen.add(h); this.review.bad.add(h); }
    if (h && picked && picked !== h && isIntroduced(this.p, picked)) this.mixup(h, picked);   // (not met yet: a miss, not a mix-up)
    if (h) this.practiced[h] = (this.practiced[h] || 0) + 1;
    A.tok();
  }

  askExit() {
    const box = el('div', { class: 'modal-back' },
      el('div', { class: 'modal' },
        mochi('idle', 'md'),
        el('p', { class: 'modal-text' }, 'Want to stop here?'),
        el('div', { class: 'row-btns' },
          el('button', { class: 'btn soft', onclick: () => box.remove() }, 'Keep playing'),
          el('button', { class: 'btn', onclick: () => { box.remove(); this.exited = true; this.end(); this.onExit && this.onExit(); } }, 'Stop'),
        )));
    overlay().append(box);
  }
}

// Throw this to abort a game when the player leaves mid-way.
export class ExitError extends Error {}
// One entry per day played: seconds on screen, games finished, right answers, slips.
// Kept for 120 days.
export function dayKey(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function logDay(p, add) {
  const days = (p.days = p.days || {});
  const k = dayKey();
  const d = (days[k] = days[k] || { s: 0, games: 0, right: 0, slips: 0 });
  for (const [x, n] of Object.entries(add)) d[x] = (d[x] || 0) + n;
  const keys = Object.keys(days);
  if (keys.length > 120) keys.sort().slice(0, keys.length - 120).forEach((x) => delete days[x]);
}

export function guard(s) { if (s.exited) throw new ExitError(); }
export const calm = (s, pause) => s.calm(pause);

// ---------------- Adventure planning ----------------
// One pair at a time (あい, うえ, お …), one row at a time. An adventure works on the current
// pair's level, opens with a short warm-up from earlier pairs, and ends with the level check
// when the level's practice is done. Later levels mix in more hiragana:
//   Level 1 · Meet & Write — only the new pair: meet, trace, copy, hear it (2 choices)
//   Level 2 · Hear & Read  — the pair among the row so far: listen, goldfish, detective, spot, memory
//   Level 3 · Use & Mix    — write from memory, words, and earlier rows mixed in (about a third)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function planAdventure(p) {
  ensureUnits(p);
  const arrive = arrivalDue(p);
  if (arrive) return planArrival(p, arrive);
  // (A grown-up may have set the tutor's pace: then the next pair can wait, or come sooner.)
  const next = nextUnit(p);
  if (next.rowDay) {
    const rd = planRowDay(p, next.rowDay);
    const rv0 = dailyReview(p, rd.rowChars);
    return rv0 ? { ...rd, steps: [...rv0, ...rd.steps] } : rd;
  }
  const u = next.unit;
  const rv = dailyReview(p, u ? u.chars : []);
  if (!u) {
    const r = planReview(p);
    // Waiting for the tutor: a practice day, with a couple of pages from a book read before.
    const books = openBooks(p).filter((id) => p.books && p.books[id]);
    if (next.hold && books.length) {
      const id = pick(books);
      r.steps.push({ type: 'book', book: id, pages: shuffle(BOOKS[id].pages.map((_, i) => i)).slice(0, 2).sort() });
    }
    r.hold = !!next.hold;
    return rv ? { ...r, steps: [...rv, ...r.steps] } : r;
  }
  const target = unitLevel(p, u) + 1;
  const plan = planLevel(p, u, target, { warmup: !rv });       // the review replaces the warm-up
  // Now and then (Levels 2 and 3, no review that day) two pages from a book read before.
  const books = openBooks(p).filter((id) => p.books && p.books[id]);
  if (!rv && target >= 2 && books.length && Math.random() < 0.4) {
    const id = pick(books);
    const pages = shuffle(BOOKS[id].pages.map((_, i) => i)).slice(0, 2).sort();
    plan.steps.push({ type: 'book', book: id, pages });
  }
  return { ...plan, steps: rv ? [...rv, ...plan.steps] : plan.steps, unit: u, target };
}

// The first Adventure of the day opens with Mochi's review: the hiragana that are due
// (see reviewDue), weakest first, about three minutes. Hearing and reading, then writing.
const isToday = (t) => new Date(t).toDateString() === new Date().toDateString();
export function dailyReview(p, skip = []) {
  if ((p.stamps || []).some((s) => isToday(s.date))) return null;
  if (p.reviewDay === new Date().toDateString()) return null;
  const due = reviewDue(p, skip).slice(0, 8);
  if (due.length < 2) return null;
  const heard = due.filter(hasSound);
  const known = introduced(p);
  const steps = [{ type: 'review-start', chars: due }];
  if (heard.length >= 2) steps.push({ type: pick(['listen', 'detective', 'goldfish']), only: heard.slice(0, 6), pool: known.filter(hasSound), count: Math.min(6, heard.length), review: true });
  steps.push({ type: pick(['picwrite', 'dictation']), only: due.slice(0, 3), pool: known, count: Math.min(3, due.length), review: true });
  steps.push({ type: 'review-end', chars: due });
  return steps;
}

// The games for one level of one pair (also used when a child earns a second level in one go).
export function planLevel(p, u, target, { warmup = false } = {}) {
  const fresh = u.chars.filter((h) => !isIntroduced(p, h));
  const known = [...new Set([...introduced(p), ...fresh])];
  const rowSoFar = rowUnits(u.row).flatMap((x) => x.chars).filter((h) => known.includes(h));
  const others = known.filter((h) => !u.chars.includes(h));
  const sounds = known.filter(hasSound);                       // for hear-and-pick games
  // Extra marks: practise beside the plain kana (か が, は ば ぱ, き きゃ), which is the
  // difference that matters.
  const plain = u.group === 'basic' ? [] : u.chars.map((h) => plainOf(h) || (h.length > 1 ? h[0] : null)).filter((h) => h && known.includes(h));
  const near = [...new Set([...rowSoFar, ...plain])].length >= 2 ? [...new Set([...rowSoFar, ...plain])] : known;
  const steps = [];

  // Warm-up: a minute with earlier hiragana (the か row keeps the あ row fresh).
  const warm = others.filter(hasSound);
  if (warmup && warm.length >= 2) {
    const r = reviewChars(p, warm, Math.min(4, warm.length));
    steps.push({ type: pick(['listen', 'detective']), only: r, pool: sounds, count: r.length });
  }
  fresh.forEach((h) => steps.push({ type: 'meet', h }));

  // The little っ: its own listening game (ねこ or ねっこ?) instead of hear-and-pick.
  if (u.chars.length === 1 && u.chars[0] === 'っ') {
    const tsu = ['っ', 'つ'];
    if (target === 1) {
      steps.push({ type: 'trace', only: ['っ'], pool: ['っ'], count: 2 });
      steps.push({ type: 'tsu', count: 5 });
    } else if (target === 2) {
      steps.push({ type: 'tsu', count: 6 });
      steps.push({ type: 'spot', only: ['っ'], pool: tsu, count: 4 });
      steps.push({ type: 'hidden', only: ['っ', 'つ'], pool: tsu, count: 2 });
      steps.push({ type: 'trace', only: ['っ'], pool: ['っ'], count: 1 });
    } else {
      steps.push({ type: 'tsu', count: 6 });
      steps.push({ type: 'picwrite', only: ['っ'], pool: known, count: 1 });
      steps.push({ type: 'dictation', only: ['っ'], pool: known, count: 2 });
      if (playableWords(known, { max: 4 }).some((w) => units(w.w).includes('っ'))) steps.push({ type: 'sushi', only: ['っ'], pool: known, count: 3 });
    }
    steps.push({ type: 'check', unitId: u.id, level: target });
    return { fresh, pool: known, steps };
  }

  if (target === 1) {
    // Writing rounds still needed for Trace (3) + Copy (2) per character, meeting gives 2.
    const left = u.chars.reduce((a, h) => {
      const c = p.chars[h] || {}; const cnt = (c.cnt || {});
      const tr = fresh.includes(h) ? 2 : (cnt.trace || 0);
      return a + Math.max(0, 3 - tr) + Math.max(0, 2 - (cnt.copy || 0));
    }, 0);
    // Marks rows have more characters but known shapes: more writing rounds per adventure.
    steps.push({ type: 'trace', only: u.chars, pool: u.chars, count: Math.max(2, Math.min(u.group === 'basic' ? 6 : 10, left)) });
    steps.push({ type: 'listen', only: u.chars, pool: u.chars.length > 1 ? u.chars : near, count: 6 });
    if (!fresh.length) steps.push({ type: 'goldfish', only: u.chars, pool: near, count: 6 });
  } else if (target === 2) {
    steps.push({ type: pick(['listen', 'goldfish']), boost: u.chars, pool: near, count: 6 });
    steps.push({ type: pick(['detective', 'spot']), boost: u.chars, pool: near, count: 5 });
    steps.push({ type: 'trace', only: u.chars, pool: u.chars, count: u.chars.length });
    steps.push(near.length >= 3 ? { type: pick(['memory', 'detective', 'goldfish', 'hidden', 'hidden']), boost: u.chars, pool: near, count: 5 } : { type: 'listen', boost: u.chars, pool: near, count: 5 });
  } else {
    const words = playableWords(known, { max: 4 }).filter((w) => u.chars.some((h) => units(w.w).includes(h)));
    steps.push({ type: pick(['picwrite', 'dictation']), only: u.chars, pool: known, count: 3 });
    if (words.length) steps.push({ type: pick(words.length >= 3 ? ['sushi', 'readmatch', 'river'] : ['sushi']), only: u.chars, pool: known, count: 3 });
    // Mix: the pair together with earlier hiragana (about a third of the questions).
    const mix = [...u.chars, ...reviewChars(p, warm, 3)];
    steps.push({ type: pick(sounds.length >= 4 ? ['spot', 'detective', 'karuta', 'goldfish'] : ['detective', 'listen']), only: mix, pool: sounds, count: Math.min(10, mix.length + 1) });
    if (words.length >= 3) steps.push({ type: pick(['readmatch', 'river']), only: u.chars, pool: known, count: 3 });
    else steps.push({ type: 'dictation', only: u.chars, pool: known, count: 2 });
  }
  steps.push({ type: 'check', unitId: u.id, level: target });
  return { fresh, pool: known, steps };
}

// Row day: every pair of the row has reached Level 2, so the whole row goes for gold together.
// Use & Mix with the whole row (weakest hiragana first, so a slip last time gets practised
// first), then the row challenge. Passing turns the row gold and Mochi travels on.
export function planRowDay(p, { row, units: us }) {
  const known = introduced(p);
  const rowChars = us.flatMap((u) => u.chars).filter((h) => known.includes(h));
  const heard = rowChars.filter(hasSound);
  const weak = reviewChars(p, rowChars, rowChars.length);
  const sounds = known.filter(hasSound);
  const words = playableWords(known, { max: 4 }).filter((w) => rowChars.some((h) => units(w.w).includes(h)));
  const steps = [{ type: 'rowday', row }];
  steps.push({ type: pick(['picwrite', 'dictation']), only: weak.slice(0, 3), pool: known, count: Math.min(3, weak.length) });
  if (words.length) steps.push({ type: pick(words.length >= 3 ? ['sushi', 'readmatch', 'river'] : ['sushi']), only: rowChars, pool: known, count: 3 });
  if (heard.length) steps.push({ type: pick(['goldfish', 'detective', 'karuta', 'spot']), only: weak.filter(hasSound).slice(0, 5), pool: sounds, count: Math.min(5, heard.length) });
  if (words.length >= 3) steps.push({ type: pick(['readmatch', 'river']), only: rowChars, pool: known, count: 3 });
  else steps.push({ type: 'dictation', only: weak.slice(0, 2), pool: known, count: Math.min(2, weak.length) });
  steps.push({ type: 'check', row, level: 3 });
  return { fresh: [], pool: known, steps, rowDay: row, rowChars };
}

// Everything is gold: mixed review, weakest hiragana first.
// Arrival day in a new city: no new hiragana. A look around, then the city before is reviewed
// (the row just turned gold), with Hidden Hiragana in the new city's painting. New hiragana
// start on the next Adventure.
function planArrival(p, city) {
  const known = introduced(p);
  const sounds = known.filter(hasSound);
  let prev = city.prev.filter((h) => known.includes(h));
  if (prev.length < 3) prev = reviewChars(p, sounds, 6);          // the first bullet-train station
  const heard = prev.filter(hasSound);
  const weak = reviewChars(p, prev, Math.min(4, prev.length));
  const label = city.trip === 1 || city.i > 1 ? rowsLabel(unitsAt(city.trip, city.i - 1)) : 'the hiragana from your first trip';
  const steps = [{ type: 'arrive', city: city.stop.id, label }];
  if (heard.length >= 2) steps.push({ type: pick(['listen', 'detective', 'goldfish']), only: heard.slice(0, 6), pool: sounds, count: Math.min(6, Math.max(4, heard.length)) });
  steps.push({ type: 'hidden', only: prev.slice(0, 6), pool: known, count: Math.min(6, prev.length), scene: city.stop.scene || null });
  steps.push({ type: pick(['picwrite', 'dictation']), only: weak.slice(0, 3), pool: known, count: Math.min(3, weak.length) });
  // The city's picture book, read with what the child knows so far.
  if (BOOKS[city.stop.id]) steps.push({ type: 'book', book: city.stop.id });
  else steps.push({ type: pick(['sushi', 'readmatch', 'karuta', 'spot']), boost: prev, pool: known, count: 4 });
  return { fresh: [], pool: known, steps, arrival: city };
}

// Practice (everything gold, or waiting for the tutor): every learned hiragana gets its turn,
// weakest first, rotating through them over the steps, with Hidden Hiragana and a mix of games.
function planReview(p) {
  const known = introduced(p);
  const order = reviewChars(p, known.filter(hasSound), known.length);
  const rot = (k, n) => (order.length ? Array.from({ length: Math.min(n, order.length) }, (_, i) => order[(k + i) % order.length]) : []);
  const steps = [
    { type: pick(['listen', 'detective']), only: rot(0, 5), count: Math.min(5, order.length) },
    { type: 'goldfish', only: rot(5, 5), count: Math.min(5, order.length) },
    { type: pick(['picwrite', 'dictation']), only: rot(2, 3), count: Math.min(3, order.length) },
    { type: 'hidden', only: rot(4, 6), count: Math.min(6, known.length) },
    { type: pick(['sushi', 'readmatch', 'river', 'spot', 'memory', 'karuta']), boost: order.slice(0, 4), count: 4 },
  ];
  return { fresh: [], pool: known, steps };
}

export function finishSession(p, s, fresh, city = null) {
  const { earned, rows, stages } = updateTrophies(p);
  const top = Object.entries(s.practiced).sort((a, b) => b[1] - a[1]).map(([h]) => h);
  const stampChar = fresh[0] || top[0] || 'あ';
  // The stamp is the city's own (stamp rally) when the Adventure happened on the Journey.
  p.stamps.push({ date: Date.now(), h: stampChar, chars: [...new Set([...fresh, ...top.slice(0, 4)])], ...(city ? { city } : {}) });
  save();
  s.earned(addCoins(p, EARN.adventure + rows.length * EARN.row));
  s.end();
  return { earned, rows, stages, stampChar, climbed: s.climbed, coins: s.coinsEarned };
}

export { wait };
