import { el, mochi, wait, icon, holdButton, trophySVG, lanternSVG, petals, onTap, keepAwake, speakerIcon, setLook, kobanPill, kobanSVG, overlay, said, toast, watchYoon } from './ui.js';
import * as W from './wardrobe.js';
import * as A from './audio.js';
import * as S from './store.js';
import { KANA } from './data.js';
import * as L from './learn.js';
import {
  ROW_CHARS, introduced, mastery, rowUnlocked, rowComplete, kana, updateTrophies, playableWords,
  STEPS, MASTERED, stepOf, isIntroduced, charState, lookalikePairs, writingMode, introduce, units, BASIC_ROWS, hasSound, reviewed, reviewDue,
} from './learn.js';
import { Session, ExitError, planAdventure, planLevel, finishSession, dailyReview, logDay, dayKey } from './session.js';
import { levelCheck } from './games/check.js';
import { hidden } from './games/hidden.js';
import { tsu } from './games/tsu.js';
import { SCENES } from './games/scenes.js';
import { showTown, townOpen, townReadyNow } from './town/town.js';
import { meet, trace, listen, picwrite, dictation, writeOne } from './games/core.js';
import { goldfish, memory, karuta } from './games/extra.js';
import { detective, spot, sushi, river, readmatch } from './games/more.js';
import { animatedKanaSVG } from './trace.js';
import * as U from './update.js';
import * as J from './journey.js';
import { showRoom } from './room.js';
import * as B from './bedtime.js';
import { BOOKS } from './books.js';
import { readBook } from './reader.js';

const app = document.getElementById('app');
const AVATARS = ['🦊', '🐼', '🐸', '🐱', '🐰', '🐻', '🐧', '🐯', '🐨', '🦉', '🐙', '🦄'];
const COLORS = ['#e4572e', '#f3a712', '#7fb069', '#2a9d8f', '#5b7bd5', '#a26fc4'];

let profile = null;

function screen(cls, ...children) {
  const n = el('div', { class: `screen ${cls}` }, ...children);
  app.replaceChildren(n);
  keepAwake(false);
  U.safeScreen(cls === 'home' || cls === 'profiles');
  return n;
}

// ---- 1280x800 stage, scaled evenly to fit the screen (1.5x on a 1920x1200 tablet) ----
const DESIGN_W = 1280, DESIGN_H = 800;
function fitStage() {
  const s = Math.min(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H);
  document.documentElement.style.setProperty('--scale', s);
}
fitStage();
window.addEventListener('resize', fitStage);
window.addEventListener('orientationchange', () => setTimeout(fitStage, 200));
// No long-press menus or accidental text selection on the tablet.
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, .screen.parent')) e.preventDefault(); });
function backBtn(fn, label = 'Back') {
  const b = el('button', { class: 'icon-btn back', 'aria-label': label, html: icon('back') });
  b.addEventListener('click', fn);
  return b;
}

// First tap anywhere unlocks audio on mobile browsers.
document.addEventListener('pointerdown', () => A.unlockAudio(), { once: true, capture: true });

// ================= Profiles =================
function showProfiles() {
  profile = null;
  setLook(null);
  const list = el('div', { class: 'profile-list' });
  for (const p of S.profiles()) {
    const t = el('button', { class: 'profile-tile', style: { '--c': p.color } },
      el('span', { class: 'avatar' }, p.avatar, mochi('happy', 'xs', W.lookOf(p))), el('span', { class: 'pname' }, p.name),
      el('span', { class: 'pmeta' }, `${introduced(p).length} hiragana`));
    t.addEventListener('click', () => { A.unlockAudio(); profile = p; A.setEchoProfile(p); setLook(W.lookOf(p)); S.setLastProfile(p.id); showHome(true); });
    list.append(t);
  }
  const add = el('button', { class: 'profile-tile add' }, el('span', { class: 'avatar' }, '＋'), el('span', { class: 'pname' }, 'New player'));
  add.addEventListener('click', showNewProfile);
  list.append(add);
  screen('profiles',
    el('div', { class: 'title-row' }, mochi('idle', 'md'),
      el('div', {}, el('h1', {}, 'Hiragana Quest'), el('p', { class: 'sub' }, 'ひらがな クエスト'))),
    el('h2', {}, 'Who’s playing?'),
    list,
    el('div', { class: 'parent-corner' }, holdButton('Grown-ups (hold)', 2000, showParent, 'small')),
  );
}

function showNewProfile() {
  let avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
  let color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const name = el('input', { class: 'name-input', maxlength: 16, placeholder: 'Your name', autocomplete: 'off' });
  const preview = el('div', { class: 'avatar big' }, avatar);
  const avs = el('div', { class: 'pick-grid' }, ...AVATARS.map((a) => {
    const b = el('button', { class: 'pick' + (a === avatar ? ' on' : '') }, a);
    b.onclick = () => { avatar = a; preview.textContent = a; [...avs.children].forEach((x) => x.classList.toggle('on', x === b)); };
    return b;
  }));
  const cols = el('div', { class: 'pick-row' }, ...COLORS.map((c) => {
    const b = el('button', { class: 'swatch' + (c === color ? ' on' : ''), style: { background: c }, 'aria-label': 'color' });
    b.onclick = () => { color = c; preview.style.background = c; [...cols.children].forEach((x) => x.classList.toggle('on', x === b)); };
    return b;
  }));
  preview.style.background = color;
  const create = el('button', { class: 'btn big' }, 'Start!');
  create.onclick = () => {
    if (!name.value.trim()) { name.focus(); name.classList.add('need'); return; }
    profile = S.createProfile(name.value, avatar, color); A.setEchoProfile(profile);
    setLook(W.lookOf(profile));
    S.setLastProfile(profile.id);
    A.unlockAudio();
    showHome(true);
  };
  screen('new-profile',
    el('div', { class: 'topline' }, backBtn(showProfiles), el('h2', {}, 'New player')),
    el('div', { class: 'np-body' },
      el('div', { class: 'np-left' }, preview, name, cols),
      el('div', { class: 'np-right' }, el('p', { class: 'label' }, 'Pick your animal'), avs)),
    el('div', { class: 'center' }, create),
  );
}

// ================= Home =================
function rowStrip(p) {
  // The 46 first; once they are all gold, the extra marks rows.
  const later = L.basicDone(p);
  return el('div', { class: 'row-strip' + (later ? ' marks' : '') }, ...ROW_CHARS.map((r, i) => {
    if ((i >= BASIC_ROWS) !== later) return null;
    const unlocked = rowUnlocked(p, i);
    const done = rowComplete(p, i);
    const stage = L.rowStage(p, i);
    // the ring fills in thirds: bronze, silver, gold (with a little extra for pairs on the way)
    const part = L.rowUnits(i).reduce((a, u) => a + L.unitLevel(p, u), 0) / (L.rowUnits(i).length * 3);
    return el('div', { class: `row-dot stage-${stage} ${unlocked ? '' : 'locked'} ${done ? 'done' : ''}`, style: { '--prog': Math.max(stage / 3, part) } },
      el('span', {}, r.label));
  }));
}

// Mochi's Town: opens when all 46 hiragana are gold; each day after that day's adventure.
const townCtx = () => ({ profile, app, screen, backBtn, showHome });
function townTile(p) {
  const open = townOpen(p);
  const b = el('button', { class: 'home-tile town-tile' + (open ? '' : ' locked') },
    el('span', { class: 'emoji' }, open ? '🏘️' : '🔒'), 'Town');
  b.onclick = () => {
    if (townReadyNow(p)) { showTown(townCtx()); return; }
    A.tok();
    const msg = open ? 'The town opens after today’s Adventure!' : 'Mochi’s Town opens when all 46 hiragana are gold!';
    const bub = app.querySelector('.home-mochi .bubble');
    if (bub) bub.replaceChildren(msg);
  };
  return b;
}

// What the next adventure is about: the current pair and its level, and the pairs of this row.
function adventurePreview(p) {
  const next = L.nextUnit(p);          // (follows the tutor's pace when a grown-up has set it)
  const u = next.unit;
  if (next.hold) {
    const rvh = dailyReview(p, []);
    return el('div', { class: 'adv-preview quest' }, cityLine(p, null),
      rvh ? el('div', { class: 'review-note' }, '☀️ First a short review: ', el('span', { class: 'kana' }, rvh[0].chars.join(' '))) : null,
      el('div', { class: 'quest-now' }, '🎈 Practice day: games with all the hiragana you know.'));
  }
  if (next.rowDay) {
    const r = ROW_CHARS[next.rowDay.row];
    const rvd = dailyReview(p, L.rowUnits(next.rowDay.row).flatMap((x) => x.chars));
    return el('div', { class: 'adv-preview quest' }, cityLine(p, null),
      rvd ? el('div', { class: 'review-note' }, '☀️ First a short review: ', el('span', { class: 'kana' }, rvd[0].chars.join(' '))) : null,
      el('div', { class: 'quest-now' }, '🏮 Row day: the whole ', el('b', { class: 'kana' }, r.label), ' row goes for gold!'),
      el('div', { class: 'quest-units' }, ...L.rowUnits(next.rowDay.row).map((x) => el('div', { class: 'unit now' },
        el('span', { class: 'unit-kana kana' }, x.chars.join('')),
        el('span', { class: 'unit-stones' }, ...[1, 2, 3].map((n) => el('i', { class: n <= L.unitLevel(p, x) ? `on m${n}` : '' })))))));
  }
  if (!u) return el('div', { class: 'adv-preview' }, el('span', {}, 'Every pair is gold! Adventures now mix everything up.'));
  const lv = L.unitLevel(p, u);
  const fresh = L.newCharsForSession(p);
  const units = L.rowUnits(u.row);
  const at = units.indexOf(u);
  const arrive = J.arrivalDue(p);
  const rv = arrive ? null : dailyReview(p, u.chars);
  return el('div', { class: 'adv-preview quest' },
    cityLine(p, arrive),
    rv ? el('div', { class: 'review-note' }, '☀️ First a short review: ', el('span', { class: 'kana' }, rv[0].chars.join(' '))) : null,
    arrive
      ? el('div', { class: 'quest-now' }, '🎒 Arrival day: a look around and a review. New hiragana next time.')
      : el('div', { class: 'quest-now' }, fresh.length ? 'New: ' : 'Now: ', el('b', { class: 'kana' }, u.chars.join(' ')),
        el('span', {}, ` · Level ${lv + 1} · ${L.LEVELS[lv + 1].icon} ${L.LEVELS[lv + 1].name}`)),
    el('div', { class: 'quest-units' }, ...units.map((x, i) => {
      const l = L.unitLevel(p, x);
      return el('div', { class: `unit ${i === at ? 'now' : i > at ? 'later' : ''}` },
        el('span', { class: 'unit-kana kana' }, x.chars.join('')),
        el('span', { class: 'unit-stones' }, ...[1, 2, 3].map((n) => el('i', { class: n <= l ? `on m${n}` : '' }))));
    })));
}

// The postcard line above the Adventure: which city Mochi is in.
function cityLine(p, arrive) {
  const c = J.currentCity(p);
  if (!c) return null;
  const sc = c.stop.scene && J.sceneOf(c.stop.scene) && J.sceneOpen(p, c.stop.scene) ? J.sceneOf(c.stop.scene) : null;
  const where = c.trip === 1 ? `Stop ${c.i + 1} of ${L.BASIC_ROWS}` : `🚄 Station ${c.i} of ${J.STATIONS.length - 1}`;
  const line = el('button', { class: 'adv-city', 'aria-label': 'Mochi’s Journey' },
    sc ? el('img', { src: sc.img, alt: '' }) : el('span', { class: 'adv-city-pic' }, c.trip === 2 ? '🚄' : '🗾'),
    el('span', { class: 'adv-city-name' }, el('span', {}, `📍 ${arrive ? 'Just arrived ' : ''}${/^Mount /.test(c.stop.en) ? (arrive ? 'at ' : 'At ') : (arrive ? 'in ' : 'In ')}`), el('b', {}, c.stop.en),
      el('span', { class: 'kana adv-city-kana' }, ...[...c.stop.kana].map((h) => el('span', { class: isIntroduced(p, h) || 'ゃゅょ'.includes(h) ? '' : 'dim' }, h)))),
    el('span', { class: 'adv-city-where' }, where));
  line.onclick = () => showJourney();
  return line;
}

function showHome(greet = false) {
  const p = profile;
  if (B.reached(p)) { showSleep(); return; }        // the daily play limit: Mochi is asleep
  const m = mochi('idle', 'lg');
  const n = introduced(p).length;
  const greeting = n === 0 ? `Hi ${p.name}! Ready to learn your first hiragana?` : `Welcome back, ${p.name}!`;
  // In a costume, Mochi says hello in character (にんにん！, みごと！, へい、らっしゃい！).
  const k = W.lookOf(p).costume;
  const hello = (k && W.item(k).line) || 'konnichiwa';
  // "▶ Adventure" with where it happens underneath (in Kyoto).
  const city = J.currentCity(p);
  const adv = el('button', { class: 'btn huge adventure' + (city ? ' with-city' : '') }, el('span', { html: icon('play') }),
    el('span', { class: 'adv-label' }, 'Adventure', city ? el('small', { class: 'adv-in' }, `${/^Mount /.test(city.stop.en) ? 'at' : 'in'} ${city.stop.en}`) : null));
  adv.onclick = () => runAdventure();
  const tile = (label, emoji, fn, disabled) => {
    const b = el('button', { class: 'home-tile', disabled }, el('span', { class: 'emoji' }, emoji), label);
    b.onclick = fn;
    return b;
  };
  screen('home',
    el('div', { class: 'topline' }, backBtn(showProfiles, 'Change player'),
      el('div', { class: 'who', style: { '--c': p.color } }, el('span', { class: 'avatar' }, p.avatar), p.name)),
    el('div', { class: 'home-body' },
      el('div', { class: 'home-mochi' }, m, el('div', { class: 'bubble' }, ...(greet ? said(hello, greeting) : [greeting]))),
      el('div', { class: 'home-actions' }, adv, adventurePreview(p),
        el('div', { class: 'home-tiles' },
          tile('Dojo', '🥋', showDojo, n < 1 && !S.settings().openAll),
          tile('My Hiragana', 'あ', showChart),
          tile('Journey', '🗾', () => showJourney()),
          tile('Mochi’s Room', '🏠', () => openRoom()),
          tile('Collections', '🏆', () => showCollections()),
          townTile(p)))),
    rowStrip(p),
  );
  app.querySelector('.topline').append(kobanPill(W.balance(p), 'home'));
  const wish = p.wish && W.item(p.wish);
  if (wish && !W.owns(p, wish.id)) {
    const have = Math.min(W.balance(p), wish.price);
    const goal = el('button', { class: 'wish-goal' },
      el('span', {}, 'Saving for '), el('b', { class: 'kana' }, wish.name),
      el('span', { class: 'wish-bar' }, el('i', { style: { transform: `scaleX(${have / wish.price})` } })),
      el('span', {}, `${have} / ${wish.price}`));
    goal.onclick = () => showDressingRoom(wish.cat, wish.id);
    app.querySelector('.home-mochi').append(goal);
  }
  app.querySelector('.home-tile:nth-child(2) .emoji').classList.add('kana-tile');
  if (greet) A.say(hello, { lead: 300 });
  if (!k) m.hop();
  // With a daily limit: how much is left today, and a yawn when it's nearly time.
  const lf = B.left(p);
  if (lf) {
    const txt = lf.kind === 'adv' ? (lf.n === 1 ? '🌙 Last Adventure for today' : `🌙 ${lf.n} Adventures left today`) : `🌙 ${lf.n} min left today`;
    app.querySelector('.home-mochi').append(el('div', { class: 'limit-note' + (lf.n <= (lf.kind === 'adv' ? 1 : 5) ? ' soon' : '') }, txt));
  }
}

// ================= Path display =================
function pathStones(p, h, { compact = false, lit = null } = {}) {
  const c = isIntroduced(p, h) ? charState(p, h) : { step: 0, prog: 0 };
  return el('div', { class: `path ${compact ? 'compact' : ''}` }, ...STEPS.map((st, i) => {
    const state = c.step > i ? 'done' : c.step === i ? 'here' : 'todo';
    const fresh = lit && lit.includes(i);
    const dots = state === 'here' && !compact && st.need > 1
      ? el('span', { class: 'path-dots' }, ...Array.from({ length: st.need }, (_, k) => el('i', { class: k < c.prog ? 'on' : '' })))
      : null;
    return el('div', { class: `path-stone ${state} ${fresh ? 'fresh' : ''}`, style: { '--d': `${i * 0.12}s` } },
      el('span', { class: 'path-icon emoji' }, st.icon),
      compact ? null : el('span', { class: 'path-name' }, st.name), dots);
  }));
}

// ================= Adventure =================
let busy = false;          // an Adventure's ending is showing (the play limit waits for it)
async function runAdventure() {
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
function journeyCtx(onBack) {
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
async function journeyTravel(onBack = () => showHome()) {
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
async function showJourney() {
  if (await journeyTravel()) { showJourney(); return; }
  J.showJourney(journeyCtx(() => showHome()));
}
// Mochi's room: furniture bought with koban; the wardrobe is in there too.
function openRoom() {
  showRoom({ profile, screen, backBtn, onBack: () => showHome(), dress: () => showDressingRoom('color', undefined, openRoom),
    known: (c) => isIntroduced(profile, c) });
}

// ---------------- Mochi's daily review ----------------
// The first Adventure of the day opens with the hiragana that are due again (spaced review).
function greetingLine() { const h = new Date().getHours(); return h < 11 ? 'ohayou' : h < 18 ? 'konnichiwa' : 'konbanwa'; }
// Row day: the whole row goes for gold together, ending with the row challenge.
function rowDayCard(s, { row }) {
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
function arriveCard(s, { city, label }) {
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

function reviewStart(s, { chars }) {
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
function reviewEnd(s, { chars }) {
  const p = s.p;
  const rv = s.review || { seen: new Set(), bad: new Set() };
  chars.forEach((h) => { if (rv.seen.has(h)) reviewed(p, h, !rv.bad.has(h)); });
  p.reviewDay = new Date().toDateString();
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
function offerNextLevel(s, level) {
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

const COUNTS = { trace: 3, listen: 6, goldfish: 6, detective: 5, spot: 4, picwrite: 3, dictation: 3, sushi: 3, readmatch: 4, river: 2 };
async function runStep(s, step, pool) {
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
async function stepsSummary(climbed) {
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
async function trophyCeremony({ stages = [] }) {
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

async function stampEnd(s) {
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
function showGoodnight(limit = false) {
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
function showSleep() {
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
function nightSky() {
  const stars = Array.from({ length: 34 }, (_, i) => el('i', { style: { left: `${(i * 37) % 100}%`, top: `${(i * 53) % 60}%`, '--d': `${(i % 7) * 0.4}s` } }));
  return el('div', { class: 'night-sky' }, el('div', { class: 'moon' }), ...stars);
}
// Counts time in the app for the daily limit (not on the player list or grown-up pages).
let ticks = 0;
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

function stampCard(p, animateLast = false) {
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

// ================= Hiragana chart (五十音) =================
// Columns are the rows あ か さ …, top to bottom the vowels a i u e o.
const VOWEL = { a: 0, i: 1, u: 2, e: 3, o: 4 };
function chartPos(h) {
  const r = kana(h).r;
  if (h === 'ん') return 2;
  if (h === 'を') return 4;
  return VOWEL[r[r.length - 1]];
}
const canPractise = (p, h) => isIntroduced(p, h) || S.settings().openAll;

// The chart has three pages once the extra marks path is open: the 46, ゛ ゜ and っ,
// and the combined sounds (きゃ …).
const CHART_SETS = [['basic', 'あいう'], ['marks', 'が ぱ っ'], ['yoon', 'きゃ']];
const marksOpen = (p) => S.settings().openAll || L.basicDone(p) || introduced(p).some((h) => !L.BASIC.has(h));
function chartTabs(p, cur, onPick) {
  if (!marksOpen(p)) return null;
  return el('div', { class: 'tabs chart-tabs' }, ...CHART_SETS.map(([id, label]) => {
    const b = el('button', { class: 'tab chart-tab kana' + (id === cur ? ' on' : '') }, label);
    b.onclick = () => onPick(id);
    return b;
  }));
}
function chartGrid(p, { cell = 'lg', selected = null, onCell, onColumn, set = 'basic' } = {}) {
  const grid = el('div', { class: `chart chart-${cell} chart-${set}` });
  ROW_CHARS.forEach((r, ci) => {
    if ((r.group === 'basic' ? 'basic' : r.group === 'yoon' ? 'yoon' : 'marks') !== set) return;
    const col = el('div', { class: 'chart-col' });
    const head = el('button', { class: 'chart-head kana' + (rowUnlocked(p, ci) ? '' : ' locked') }, r.label);
    if (onColumn) head.onclick = () => onColumn(r, ci);
    col.append(head);
    // Combined sounds only come with a, u, o: three cells instead of five.
    const slots = Array(set === 'yoon' ? 3 : 5).fill(null);
    r.chars.forEach((h) => { slots[set === 'yoon' ? chartPos(h) / 2 : chartPos(h)] = h; });
    slots.forEach((h) => {
      if (!h) { col.append(el('div', { class: 'chart-cell empty' })); return; }
      const met = isIntroduced(p, h);
      const st = stepOf(p, h);
      const cls = ['chart-cell', met ? 'met' : 'unmet', st >= MASTERED ? 'mastered' : '', selected && selected.has(h) ? 'sel' : '',
        !canPractise(p, h) ? 'locked' : ''].join(' ');
      const b = el('button', { class: cls, 'data-h': h, style: { '--prog': mastery(p, h) } },
        el('span', { class: 'kana' }, h), met && st >= MASTERED ? el('span', { class: 'chart-star' }, '⭐') : null);
      onTap(b, () => onCell && onCell(h, b));
      col.append(b);
    });
    grid.append(col);
  });
  return grid;
}

let chartSet = 'basic';
function showChart() {
  const p = profile;
  const met = introduced(p).length;
  const mastered = introduced(p).filter((h) => stepOf(p, h) >= MASTERED).length;
  if (!marksOpen(p)) chartSet = 'basic';
  screen('chart',
    el('div', { class: 'topline' }, backBtn(() => showHome()), el('h2', {}, 'My Hiragana'),
      chartTabs(p, chartSet, (id) => { chartSet = id; showChart(); }),
      el('div', { class: 'chart-count' }, `${met} met · ${mastered} ⭐`)),
    chartGrid(p, { set: chartSet, onCell: (h) => showCharCard(h, showChart) }),
    el('p', { class: 'hint-text center' }, 'Tap a hiragana to see its path and practise it.'));
}

// ================= Character card =================
function showCharCard(h, back) {
  const p = profile;
  const k = kana(h);
  const met = isIntroduced(p, h);
  const big = el('div', { class: 'cc-big', html: animatedKanaSVG(h, { perStroke: 0.9 }) });
  onTap(big, () => { big.innerHTML = animatedKanaSVG(h, { perStroke: 0.9 }); A.tapKana(h); });
  const sp = el('button', { class: 'speaker lg', html: speakerIcon(), 'aria-label': 'Play sound' });
  onTap(sp, () => A.tapKana(h));
  const word = el('button', { class: 'cc-word' }, el('span', { class: 'emoji' }, k.emoji),
    el('span', { class: 'jp' }, ...units(k.word || '').map((c, i) => el('span', { class: i === k.idx ? 'hl' : '' }, c))));
  if (k.word) onTap(word, () => A.tapWord(h)); else word.style.visibility = 'hidden';
  const lvl = p.trophies[h] || 0;
  const actions = el('div', { class: 'cc-actions' });
  if (canPractise(p, h)) {
    const go = el('button', { class: 'btn big' }, `Practise ${h}`);
    go.onclick = () => runDojo('mixed', [h], () => showCharCard(h, back));
    const tr = el('button', { class: 'btn soft' }, '✍️ Writing practice');
    tr.onclick = () => runDojo('trace', [h], () => showCharCard(h, back));
    actions.append(go, tr);
  } else {
    actions.append(el('p', { class: 'hint-text' }, 'You’ll meet this one on an adventure soon!'));
  }
  const st = met ? stepOf(p, h) : -1;
  const now = st >= MASTERED ? 'Mastered! ⭐' : st >= 0 ? `Now: ${STEPS[st].icon} ${STEPS[st].name}` : 'Not met yet';
  screen('charcard',
    el('div', { class: 'topline' }, backBtn(back), el('h2', {}, el('span', { class: 'kana' }, h), S.settings().romaji ? ` (${k.r})` : '')),
    el('div', { class: 'cc-body' },
      el('div', { class: 'cc-left' }, big, sp),
      el('div', { class: 'cc-right' },
        el('div', { class: 'cc-top' }, word, el('div', { class: 'cc-trophy', html: trophySVG(h, lvl, undefined, met) })),
        el('div', { class: 'cc-now' }, now),
        pathStones(p, h),
        actions)));
  A.sayKana(h, { lead: 300 });
}

// ================= Dojo: practise your own pick =================
const DOJO_GAMES = [
  { id: 'mixed', name: 'Mixed', emoji: '🎲' },
  { id: 'trace', name: 'Write it', emoji: '✍️' },
  { id: 'listen', name: 'Listen & Pick', emoji: '👂', pool: 2 },
  { id: 'goldfish', name: 'Goldfish', emoji: '🐟', pool: 2 },
  { id: 'detective', name: 'Sound Detective', emoji: '🔍', pool: 2 },
  { id: 'spot', name: 'Spot the Different', emoji: '👀', pool: 2 },
  { id: 'picwrite', name: 'Picture Write', emoji: '🖼️' },
  { id: 'dictation', name: 'Dictation', emoji: '📝' },
  { id: 'readmatch', name: 'Read & Match', emoji: '📖', words: 1 },
  { id: 'sushi', name: 'Sushi Train', emoji: '🍣', words: 1 },
  { id: 'river', name: 'Stepping Stones', emoji: '🪨', words: 1 },
  { id: 'memory', name: 'Memory', emoji: '🃏', pool: 2 },
  { id: 'hidden', name: 'Hidden Hiragana', emoji: '🏮', pool: 2 },
  { id: 'tsu', name: 'Little っ', emoji: '🤫' },
  { id: 'karuta', name: 'Karuta', emoji: '🎴', pool: 2 },   // (the table is filled up with hiragana not met yet)
];
function dojoPool(p, sel) { return [...new Set([...introduced(p), ...sel])]; }
// Hear-and-pick games skip the little っ (it has no sound of its own); it has its own game.
const SOUND_GAMES = new Set(['listen', 'goldfish', 'detective', 'karuta', 'memory']);
function wordsFor(pool, sel) {
  return playableWords(pool, { max: 4 }).filter((w) => units(w.w).some((c) => sel.includes(c)));
}
function gameOK(g, p, sel) {
  if (g.id === 'tsu') return sel.includes('っ');
  if (SOUND_GAMES.has(g.id)) sel = sel.filter(hasSound);
  if (!sel.length) return false;
  const pool = dojoPool(p, sel);
  if (g.pool && pool.length < g.pool) return false;
  if (g.words && wordsFor(pool, sel).length < g.words) return false;
  return true;
}

function showDojo() {
  const p = profile;
  const known = introduced(p);
  let sel = new Set((p.dojoSel || []).filter((h) => canPractise(p, h)));
  if (!sel.size && known.length) sel = new Set(known.slice(-Math.min(3, known.length)));
  const info = el('div', { class: 'dojo-sel' });
  const tiles = el('div', { class: 'dojo-games' });
  let grid;
  const refresh = () => {
    p.dojoSel = [...sel];
    S.save();
    grid.querySelectorAll('.chart-cell[data-h]').forEach((c) => c.classList.toggle('sel', sel.has(c.dataset.h)));
    info.replaceChildren(sel.size ? el('span', {}, 'Practising: ', el('b', { class: 'kana' }, [...sel].join(' '))) : el('span', {}, 'Tap the hiragana you want to practise'));
    const s = [...sel];
    tiles.replaceChildren(...DOJO_GAMES.map((g) => {
      const ok = gameOK(g, p, s);
      const b = el('button', { class: 'dojo-tile' + (ok ? '' : ' off'), disabled: !ok }, el('span', { class: 'emoji' }, g.emoji), el('span', {}, g.name));
      b.onclick = () => (g.id === 'karuta' ? showKarutaSetup(s) : runDojo(g.id, s, showDojo));
      return b;
    }));
  };
  if (!marksOpen(p)) chartSet = 'basic';
  const makeGrid = () => chartGrid(p, {
    set: chartSet,
    cell: 'sm',
    selected: sel,
    onCell: (h) => {
      if (!canPractise(p, h)) { A.tok(); return; }
      if (sel.has(h)) sel.delete(h); else sel.add(h);
      A.tapKana(h);
      refresh();
    },
    onColumn: (r) => {
      const ok = r.chars.filter((h) => canPractise(p, h));
      if (!ok.length) return;
      const all = ok.every((h) => sel.has(h));
      ok.forEach((h) => (all ? sel.delete(h) : sel.add(h)));
      refresh();
    },
  });
  grid = makeGrid();
  const tabs = chartTabs(p, chartSet, (id) => {
    chartSet = id;
    const g = makeGrid(); grid.replaceWith(g); grid = g;
    tabs.querySelectorAll('.chart-tab').forEach((b, i) => b.classList.toggle('on', CHART_SETS[i][0] === id));
    refresh();
  });
  const chip = (label, fn) => { const b = el('button', { class: 'chip' }, label); b.onclick = () => { fn(); refresh(); }; return b; };
  const chips = el('div', { class: 'dojo-chips' },
    chip('😵 My tricky ones', () => { sel = new Set([...known].sort((a, b) => mastery(p, a) - mastery(p, b)).slice(0, 5)); }),
    chip('🌈 Everything I know', () => { sel = new Set(known); }),
    chip('🧹 Clear', () => { sel = new Set(); }),
    el('p', { class: 'small' }, 'Tip: tap a column letter (あ, か…) to pick a whole row.'));
  screen('dojo',
    el('div', { class: 'topline' }, backBtn(() => showHome()), el('h2', {}, 'Dojo 道場'), tabs, info),
    el('div', { class: 'dojo-top' }, grid, chips),
    tiles);
  refresh();
}

// Games that ask about one character per round: in the Dojo they grow to cover every chosen one.
const PER_CHAR = new Set(['trace', 'listen', 'goldfish', 'detective', 'spot', 'picwrite', 'dictation']);
const DOJO_MAX = 12;
// Which chosen characters the last Dojo game showed, so "Again!" starts with the others.
let dojoLast = { key: '', shown: new Set() };

// Run one Dojo game (or a short mix) on the chosen characters.
async function runDojo(type, chosen, back, extra = {}) {
  const p = profile;
  const key = [...chosen].sort().join('');
  const seen = dojoLast.key === key ? dojoLast.shown : new Set();
  const shuffled = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  // Not-yet-shown first, each group shuffled: across "Again!" rounds every chosen one comes up.
  const usable = SOUND_GAMES.has(type) ? chosen.filter(hasSound) : chosen;
  const sel = [...shuffled(usable.filter((h) => !seen.has(h))), ...shuffled(usable.filter((h) => seen.has(h)))];
  const pool = dojoPool(p, sel);
  A.preloadChars(pool);
  const steps = [];
  // With "Open all hiragana", a character that hasn't been met yet is met first.
  sel.filter((h) => !isIntroduced(p, h)).slice(0, 3).forEach((h) => steps.push({ type: 'meet', h }));
  if (type === 'mixed') steps.push(...mixFor(p, pool, sel));
  else steps.push({ type, only: sel, count: PER_CHAR.has(type) ? Math.min(DOJO_MAX, Math.max(COUNTS[type] || 6, sel.length)) : (COUNTS[type] || 6), ...extra });
  const s = new Session({ profile: p, root: app, steps: steps.length, onExit: back });
  try {
    for (const [k, st] of steps.entries()) {
      if (st.type !== 'meet' && st.only) st.only = st.only.filter((h) => isIntroduced(p, h) || sel.includes(h));
      if (k > 0) await s.calm(900);
      await runStep(s, st, pool);
      if (st.type !== 'meet') s.cleared();
      if (s.exited) return;
      s.nextStep();
    }
  } catch (e) {
    if (e instanceof ExitError) return;
    throw e;
  }
  await s.calm(900);
  s.end();
  const shown = new Set([...seen, ...Object.keys(s.practiced).filter((h) => chosen.includes(h))]);
  dojoLast = { key, shown: shown.size >= chosen.length ? new Set() : shown };
  await stepsSummary(s.climbed);
  await trophyCeremony(updateTrophies(p));
  dojoEnd(type, chosen, back, extra);
}

// A short mix that fits where the chosen characters are on their paths.
function mixFor(p, pool, sel) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const lo = Math.min(...sel.map((h) => (isIntroduced(p, h) ? stepOf(p, h) : 1)));
  const out = [];
  // Each game in the mix starts further along the chosen list, so together they cover all of it.
  let at = 0;
  const slice = (n) => { const r = [...sel.slice(at), ...sel.slice(0, at)]; at = (at + n) % Math.max(1, sel.length); return r; };
  const many = Math.min(8, Math.max(4, Math.ceil(sel.length / 2)));
  if (lo <= L.S.copy) out.push({ type: 'trace', only: slice(3), count: Math.min(3, sel.length + 1) });
  const heard = sel.filter(hasSound);
  if (pool.length >= 2 && heard.length) out.push({ type: pick(['listen', 'goldfish']), only: slice(many).filter(hasSound), count: many });
  if (pool.length >= 2 && heard.length) out.push({ type: pick(['detective', 'spot']), only: slice(many).filter(hasSound), count: many });
  if (sel.includes('っ')) out.unshift({ type: 'tsu', count: 4 });
  if (lo > L.S.copy) out.push({ type: pick(['picwrite', 'dictation']), only: slice(2), count: 2 });
  if (wordsFor(pool, sel).length) out.push({ type: pick(['readmatch', 'sushi']), only: sel, count: 3 });
  if (!out.length) out.push({ type: 'trace', only: sel, count: 2 });
  return out.slice(0, 4);
}

function dojoEnd(type, sel, back, extra = {}) {
  const again = A.afterSpeech(el('button', { class: 'btn big' }, 'Again!'));
  again.onclick = () => runDojo(type, sel, back, extra);
  const other = A.afterSpeech(el('button', { class: 'btn soft' }, 'Back'));
  other.onclick = back;
  screen('dojo-end', mochi('happy', 'lg'), el('div', { class: 'bubble' }, ...said('yokudekimashita', 'Nice practice!')),
    el('div', { class: 'row-btns center' }, other, again));
  A.say('yokudekimashita', { lead: 300 });
}

function showKarutaSetup(sel) {
  const p = profile;
  const others = S.profiles().filter((x) => x.id !== p.id);
  const start = (players) => runDojoKaruta(players, sel);
  const me = { profile: p, name: p.name, avatar: p.avatar };
  const opts = el('div', { class: 'karuta-opts' },
    (() => { const b = el('button', { class: 'game-tile' }, el('span', { class: 'emoji' }, '🐰'), el('span', { class: 'gname' }, 'Play against Mochi')); b.onclick = () => start([me]); return b; })(),
    ...others.map((o) => { const b = el('button', { class: 'game-tile' }, el('span', { class: 'emoji' }, o.avatar), el('span', { class: 'gname' }, `Play with ${o.name}`)); b.onclick = () => start([me, { profile: o, name: o.name, avatar: o.avatar }]); return b; }),
    (() => { const b = el('button', { class: 'game-tile' }, el('span', { class: 'emoji' }, '🧑'), el('span', { class: 'gname' }, 'Play with a grown-up')); b.onclick = () => start([me, { profile: null, name: 'Grown-up', avatar: '🧑' }]); return b; })(),
  );
  screen('karuta-setup', el('div', { class: 'topline' }, backBtn(showDojo), el('h2', {}, 'Karuta かるた')),
    el('p', { class: 'hint-text' }, 'Listen to the reader, then grab the right card first! Two players: sit opposite each other with the tablet flat between you.'),
    opts);
}
async function runDojoKaruta(players, sel) {
  const p = profile;
  const pool = dojoPool(p, sel);
  A.preloadChars(pool);
  const s = new Session({ profile: p, root: app, steps: 1, onExit: showDojo });
  try {
    await karuta(s, { pool, boost: [], only: sel, players });
    s.cleared();
    await s.calm(900);
  } catch (e) {
    if (e instanceof ExitError) return;
    throw e;
  }
  s.end();
  for (const pl of players) if (pl.profile && pl.profile !== p) updateTrophies(pl.profile);
  await trophyCeremony(updateTrophies(p));
  showDojo();
}

// ================= Mochi's Dressing Room =================
// Earn koban by learning, spend them on anything. Trying on is always free.
const DEFAULTS = {
  costume: { name: 'なし', en: 'no costume' },
  color: { name: 'しろ', en: 'classic' }, hat: { name: 'なし', en: 'no hat' }, item: { name: 'なし', en: 'nothing' },
  reaction: { name: 'ぴょこ', en: 'hop' }, celebration: { name: 'さくら', en: 'sakura petals' },
};
// Hiragana name with characters the child hasn't met yet shown dimmed.
function kanaName(p, name) {
  return el('span', { class: `kana iname ${name.length > 6 ? 'long' : ''}` }, ...[...name].map((c) =>
    (c === ' ' ? ' ' : el('span', { class: isIntroduced(p, c) ? '' : 'dim' }, c))));
}

function showDressingRoom(startCat = 'color', startId, back = () => showHome()) {
  const p = profile;
  let cat = startCat;
  let selected = startId || W.lookOf(p)[cat] || null;
  const stageMochi = mochi('happy', 'xl', W.lookOf(p));
  const nameRow = el('div', { class: 'dr-name' });
  const actions = el('div', { class: 'dr-actions' });
  const tabs = el('div', { class: 'tabs dr-tabs' });
  const grid = el('div', { class: 'dr-grid' });
  const purse = kobanPill(W.balance(p), 'big');
  // Plain Mochi: everything off in one tap; all bought things stay in the wardrobe.
  const plainBtn = el('button', { class: 'btn soft dr-plain' }, '🔄 Plain Mochi');
  plainBtn.onclick = () => {
    W.plain(p);
    setLook(W.lookOf(p));
    selected = null;
    stageMochi.react('r-hop');
    toast(el('span', {}, 'Back to plain Mochi. Everything you bought is still yours!'), 2200);
    render();
  };

  const preview = () => ({ ...W.lookOf(p), [cat]: selected });
  const sayName = (id) => (id ? A.play(`audio/wardrobe/${id}.mp3`, { interrupt: true }) : null);

  function renderStage() {
    stageMochi.setLook(preview());
    const it = selected ? W.item(selected) : null;
    const d = it || DEFAULTS[cat];
    const sp = el('button', { class: 'speaker', 'aria-label': 'Say the name', html: speakerIcon() });
    onTap(sp, () => sayName(selected));
    nameRow.replaceChildren(kanaName(p, d.name), it ? sp : '', el('span', { class: 'iname-en' }, d.en));
    const worn = W.lookOf(p)[cat] === selected;
    const ownedIt = !it || W.owns(p, it.id);
    actions.replaceChildren();
    if (ownedIt) {
      if (worn) {
        actions.append(el('span', { class: 'dr-wearing' }, '✓ Mochi is wearing this'));
      } else {
        const wearBtn = el('button', { class: 'btn big' }, it ? 'Wear it' : 'Choose this');
        wearBtn.onclick = () => {
          if (it) W.wear(p, it.id); else W.takeOff(p, cat);
          setLook(W.lookOf(p));
          const line = (it && it.line) || 'niau';
          stageMochi.react(); A.say(line, { interrupt: true }); toast(el('span', {}, ...said(line)), 1800);
          render();
        };
        actions.append(wearBtn);
      }
    } else if (W.balance(p) >= it.price) {
      const buyBtn = el('button', { class: 'btn big buy' }, 'Buy for ', kobanPill(it.price));
      buyBtn.onclick = () => confirmBuy(it);
      actions.append(buyBtn);
    } else {
      const need = it.price - W.balance(p);
      actions.append(el('div', { class: 'dr-need' },
        el('span', { class: 'wish-bar wide' }, el('i', { style: { transform: `scaleX(${W.balance(p) / it.price})` } })),
        el('span', {}, `${W.balance(p)} / ${it.price} koban · ${need} more to go`)));
      const wishBtn = el('button', { class: 'btn soft' }, p.wish === it.id ? '⭐ Saving for this' : '⭐ Save for this');
      wishBtn.onclick = () => { p.wish = p.wish === it.id ? null : it.id; S.save(); renderStage(); };
      actions.append(wishBtn);
    }
  }

  function confirmBuy(it) {
    const box = el('div', { class: 'modal-back' }, el('div', { class: 'modal' },
      mochi('happy', 'md', { ...W.lookOf(p), [it.cat]: it.id }),
      el('p', { class: 'modal-text' }, 'Buy ', kanaName(p, it.name), ' for ', kobanPill(it.price), '?'),
      el('p', { class: 'small' }, `You'll have ${W.balance(p) - it.price} koban left.`),
      el('div', { class: 'row-btns' },
        el('button', { class: 'btn soft', onclick: () => box.remove() }, 'Not now'),
        el('button', { class: 'btn', onclick: () => {
          box.remove();
          if (!W.buy(p, it.id)) return;
          setLook(W.lookOf(p));
          A.clink(); A.chime(1); petals(16, it.cat === 'celebration' ? it.id : null);
          const line = it.line || 'kawaii';
          stageMochi.react(); A.say(line, { interrupt: true }); toast(el('span', {}, ...said(line)), 1800);
          render();
        } }, 'Buy!'))));
    overlay().append(box);
  }

  function card(id) {
    const it = id ? W.item(id) : null;
    const d = it || DEFAULTS[cat];
    const look = { ...W.lookOf(p), [cat]: id };
    let pic;
    if (cat === 'celebration') {
      pic = el('div', { class: 'dr-cele' }, ...Array.from({ length: 5 }, (_, i) =>
        el('span', { class: `petal ${id || 'e-sakura'} still`, style: { left: `${12 + i * 17}%`, top: `${[20, 55, 10, 45, 25][i]}%`, '--c': ['#f6b7c4', '#9cc8e8', '#ffe08a', '#b9dca0', '#f6b7c4'][i] } })));
    } else {
      pic = mochi(cat === 'reaction' && (id === 'r-wink' || id === 'r-sparkle') ? (id === 'r-wink' ? 'wink' : 'stars') : 'idle', 'card', look);
    }
    const worn = W.lookOf(p)[cat] === id;
    const status = !it ? (worn ? el('span', { class: 'tag on' }, '✓ Wearing') : el('span', { class: 'tag' }, 'Free'))
      : W.owns(p, id) ? el('span', { class: `tag ${worn ? 'on' : 'own'}` }, worn ? '✓ Wearing' : 'Yours')
        : el('span', { class: 'tag price' }, kobanPill(it.price), p.wish === id ? ' ⭐' : '');
    const b = el('button', { class: `dr-card ${selected === id ? 'sel' : ''} ${it && !W.owns(p, id) ? 'shop' : ''}`, 'data-id': id || '' },
      pic, kanaName(p, d.name), status);
    onTap(b, () => {
      selected = id;
      grid.querySelectorAll('.dr-card').forEach((x) => x.classList.toggle('sel', x === b));
      renderStage();
      if (cat === 'reaction') stageMochi.react(id || 'r-hop');
      else if (cat === 'celebration') petals(12, id || 'e-sakura');
      sayName(id);
      // Costumes show off: their own move, their line and their celebration.
      if (cat === 'costume' && it) { stageMochi.react(); A.say(it.line); petals(10, W.celebrationOf({ costume: id })); }
    });
    return b;
  }

  function render() {
    purse.querySelector('b').textContent = W.balance(p);
    tabs.replaceChildren(...W.CATS.map((c) => {
      const t = el('button', { class: `tab dr-tab ${c.id === cat ? 'on' : ''}` }, el('span', { class: 'emoji' }, c.icon), c.name);
      t.onclick = () => { cat = c.id; selected = W.lookOf(p)[cat] || null; render(); };
      return t;
    }));
    grid.replaceChildren(card(null), ...W.ITEMS.filter((x) => x.cat === cat).map((x) => card(x.id)));
    const lk = W.lookOf(p);
    plainBtn.style.visibility = Object.values(lk).some(Boolean) ? 'visible' : 'hidden';
    renderStage();
  }

  screen('dressing',
    el('div', { class: 'topline' }, backBtn(back), el('h2', {}, 'Mochi’s Dressing Room'), purse),
    el('div', { class: 'dr-body' },
      el('div', { class: 'dr-stage' }, el('div', { class: 'dr-rug' }), stageMochi, nameRow, actions, plainBtn),
      el('div', { class: 'dr-shop' }, tabs, grid,
        el('p', { class: 'small dr-how' }, 'Earn koban: 1 for every 5 right answers · 3 for each adventure · 1 for each path step · 5 for each ⭐ · 10 for a gold row'))));
  render();
}

// ================= Trophy room =================
function showTrophies() {
  const p = profile;
  const shelves = ROW_CHARS.map((r, i) => {
    const unlocked = rowUnlocked(p, i);
    return el('div', { class: 'shelf' + (unlocked ? '' : ' locked') },
      el('div', { class: 'shelf-lantern', html: lanternSVG(r.label, L.rowStage(p, i)) }),
      el('div', { class: 'shelf-items' }, ...r.chars.map((h) => {
        // each hiragana: its level as three little dots (the row lantern is the trophy)
        const lvl = isIntroduced(p, h) ? L.unitLevel(p, L.unitOf(h)) : 0;
        const met = isIntroduced(p, h);
        const t = el('button', { class: 'kana-chip' + (met ? '' : ' unmet'), 'aria-label': h },
          el('span', { class: 'kana' }, h),
          el('span', { class: 'chip-dots' }, ...[1, 2, 3].map((n) => el('i', { class: lvl >= n ? `on l${n}` : '' }))));
        if (S.settings().romaji && met) t.append(el('span', { class: 'romaji' }, kana(h).r));
        if (met) onTap(t, () => showCharCard(h, () => showCollections('trophies')));
        return t;
      })));
  });
  const counts = [1, 2, 3].map((l) => ROW_CHARS.filter((r, i) => L.rowStage(p, i) === l).length);
  screen('trophies collections',
    el('div', { class: 'topline' }, backBtn(() => showHome()), collTabs('trophies'),
      el('div', { class: 'tcount' },
        el('span', { class: 'b' }, `● ${counts[0]}`), el('span', { class: 's' }, `● ${counts[1]}`), el('span', { class: 'g' }, `● ${counts[2]}`))),
    el('p', { class: 'hint-text' }, 'Row lanterns: bronze when every hiragana in the row is met · silver when the whole row is heard & read · gold when the row challenge is passed'),
    el('div', { class: 'shelves' }, ...shelves));
}

// The paintings from Hidden Hiragana: ones played show in colour, with the hiragana found there.
function showGallery() {
  const p = profile;
  const g = p.gallery || {};
  const frames = SCENES.map((sc) => {
    const got = g[sc.id];
    const f = el('button', { class: 'gallery-frame' + (got ? '' : ' unseen') },
      el('img', { src: sc.img, alt: sc.name, loading: 'lazy' }),
      el('span', { class: 'gallery-name' }, got ? sc.name : '?'),
      got ? el('span', { class: 'gallery-found kana' }, got.found.join(' ')) : null);
    if (got) f.onclick = () => {
      const back = el('button', { class: 'btn big' }, 'Back');
      back.onclick = () => showCollections('gallery');
      screen('gallery-big', el('img', { class: 'gallery-big-img', src: sc.img, alt: sc.name }),
        el('div', { class: 'gallery-caption' }, el('b', {}, sc.name), ` · found ${got.times} time${got.times > 1 ? 's' : ''} · `, el('span', { class: 'kana' }, got.found.join(' ')), back));
    };
    return f;
  });
  const n = SCENES.filter((sc) => g[sc.id]).length;
  screen('gallery collections',
    el('div', { class: 'topline' }, backBtn(() => showHome()), collTabs('gallery'), el('span', { class: 'hint-text' }, `${n} of ${SCENES.length}`)),
    el('p', { class: 'hint-text' }, 'Find the hidden hiragana in a painting and it joins your gallery. New paintings open on Mochi’s Journey.'),
    el('div', { class: 'gallery-grid' }, ...frames));
}

// Collections: trophies, stamps, the stamp rally, the gallery and the picture books, as tabs.
const COLL = [['trophies', '🏆 Trophies'], ['stamps', '🔴 Stamps'], ['rally', '🗾 Rally'], ['gallery', '🖼️ Gallery'], ['books', '📚 Books']];
function collTabs(active) {
  return el('div', { class: 'tabs coll-tabs' }, ...COLL.map(([id, label]) => {
    const b = el('button', { class: `tab ${active === id ? 'on' : ''}` }, label);
    b.onclick = () => { if (active !== id) { A.tok(); showCollections(id); } };
    return b;
  }));
}
function showCollections(tab = 'trophies') {
  if (tab === 'gallery') return showGallery();
  if (tab === 'books') return showBooks();
  if (tab === 'stamps' || tab === 'rally') return showStamps(tab === 'rally' ? 'rally' : 'card');
  return showTrophies();
}

function showStamps(page = 'card') {
  const p = profile;
  const tabs = collTabs(page === 'rally' ? 'rally' : 'stamps');
  if (page === 'rally') {
    screen('stamps collections', el('div', { class: 'topline' }, backBtn(() => showHome()), tabs),
      stampRally(p),
      el('p', { class: 'hint-text' }, 'Every city on Mochi’s Journey has its own stamp. Do an Adventure there to collect it!'));
    return;
  }
  screen('stamps collections', el('div', { class: 'topline' }, backBtn(() => showHome()), tabs),
    stampCard(p),
    el('p', { class: 'hint-text' }, 'Finish an Adventure to get a stamp!'));
}
// The picture books: one per city, opened on arrival there, to read again any time.
function showBooks() {
  const p = profile;
  const covers = J.BOOK_ORDER.map((id) => {
    const bk = BOOKS[id], st = J.cityById(id);
    const open = J.bookOpen(p, id);
    const reads = (p.books && p.books[id] && p.books[id].reads) || 0;
    const c = el('button', { class: 'bk-cover' + (open ? '' : ' locked'), style: { '--c': J.inkOf(id) } },
      el('span', { class: 'bk-cover-pic' }, open ? bk.pages[0].pic : '🔒'),
      el('span', { class: 'bk-cover-title kana' }, ...[...bk.title].map((h) => el('span', { class: open && (isIntroduced(p, h) || 'ゃゅょ'.includes(h)) ? '' : 'dim' }, h))),
      el('span', { class: 'bk-cover-en' }, open ? st.en : `Opens in ${st.en}`),
      reads ? el('span', { class: 'bk-cover-reads' }, '⭐'.repeat(Math.min(3, reads))) : null);
    if (open) c.onclick = () => openBook(id, showBooks);
    return c;
  });
  const n = J.openBooks(p).length;
  screen('books collections',
    el('div', { class: 'topline' }, backBtn(() => showHome()), collTabs('books'), el('span', { class: 'hint-text' }, `${n} of ${J.BOOK_ORDER.length}`)),
    el('p', { class: 'hint-text' }, 'Every city on Mochi’s Journey has a little picture book. Read it on arrival day, and again here any time!'),
    el('div', { class: 'bk-shelf' }, ...covers));
}
// Read a book outside an Adventure (from the shelf or a Journey postcard).
function openBook(id, back) {
  const view = (cls, ...c) => screen(`${cls} bk-screen`, el('div', { class: 'topline' }, backBtn(back)), ...c);
  readBook(profile, id, { view, again: true }).then(back);
}

// One stamp per city, like the station stamp rallies in Japan. Cities Mochi has already
// travelled through count as collected.
function stampRally(p) {
  const pos = J.position(p);
  const row = (title, list, open) => el('div', { class: 'rally-trip' + (open ? '' : ' later') },
    el('h3', {}, title),
    el('div', { class: 'rally-grid' }, ...list.map((st) => {
      const n = J.rallyCount(p, st.id);
      const got = n > 0 || J.passed(p, st.id);
      return el('div', { class: 'rally-city' },
        el('div', { class: 'slot' }, got
          ? el('div', { class: 'stamp city', style: { '--r': (((st.id.length * 7) % 13) - 6) + 'deg', color: J.inkOf(st.id), borderColor: J.inkOf(st.id) }, html: J.stampSVG(st.id) })
          : el('span', { class: 'slot-n kana' }, st.kana[0])),
        el('span', { class: 'rally-name' }, st.en),
        el('span', { class: 'rally-n' }, n ? `× ${n}` : got ? '✓' : ''));
    })));
  const [t1, t2] = J.RALLY;
  return el('div', { class: 'rally' },
    row('Trip 1 · all around Japan', t1, true),
    row('Trip 2 · by bullet train', t2, pos.trip === 2));
}

// ================= Parent area =================
// Mochi speaks Japanese, then the same in English while the child is still learning the phrase.
function echoSetting(st) {
  const opts = [['fade', 'Fade out as they learn (English stops once a phrase is familiar)'], ['always', 'Always'], ['off', 'Off (Japanese only)']];
  const cur = st.echo || 'fade';
  return el('div', { class: 'echo-set' }, el('div', { class: 'echo-title' }, 'Mochi says it in English too'),
    ...opts.map(([v, label]) => {
      const r = el('input', { type: 'radio', name: 'echo', value: v });
      r.checked = cur === v;
      r.onchange = () => { S.setSetting('echo', v); if (v !== 'off') A.say('sugoi', { interrupt: true }); };
      return el('label', { class: 'toggle' }, r, label);
    }));
}

function showParent() {
  const st = S.settings();
  const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st.volume });
  vol.oninput = () => S.setSetting('volume', +vol.value);
  vol.onchange = () => A.tapKana('あ');
  // Separate volumes for Mochi's voice and for sound effects, and how fast Mochi talks.
  const slider = (key, onDone) => {
    const r = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st[key] ?? 1 });
    r.oninput = () => S.setSetting(key, +r.value);
    r.onchange = onDone;
    return r;
  };
  const voiceVol = slider('voiceVol', () => A.say('sugoi', { interrupt: true }));
  const sfxVol = slider('sfxVol', () => A.chime(1));
  const speed = el('div', { class: 'echo-set' }, el('div', { class: 'echo-title' }, 'How fast Mochi talks'),
    ...[['normal', 'Normal'], ['slow', 'A bit slower'], ['slower', 'Slower']].map(([v, label]) => {
      const r = el('input', { type: 'radio', name: 'speechRate', value: v });
      r.checked = (st.speechRate || 'normal') === v;
      r.onchange = () => { S.setSetting('speechRate', v); A.say('fukushuu', { interrupt: true }); };
      return el('label', { class: 'toggle' }, r, label);
    }));
  const toggle = (key, label) => {
    const c = el('input', { type: 'checkbox' });
    c.checked = !!st[key];
    c.onchange = () => S.setSetting(key, c.checked);
    return el('label', { class: 'toggle' }, c, label);
  };
  const pc = (x) => Math.round((x || 0) * 100) + '%';
  const plist = el('div', { class: 'parent-profiles' }, ...S.profiles().map((p) => {
    const table = el('table', { class: 'progress-table' },
      el('tr', {}, el('th', {}, ''), el('th', {}, 'Sound'), el('th', {}, 'Path step'), el('th', {}, 'Hear'), el('th', {}, 'Read'), el('th', {}, 'Write')),
      ...KANA.filter((k) => isIntroduced(p, k.h)).map((k) => {
        const c = charState(p, k.h);
        const stepTxt = c.step >= MASTERED ? '⭐ Mastered' : `${STEPS[c.step].icon} ${STEPS[c.step].name} (${c.prog}/${STEPS[c.step].need})`;
        return el('tr', {}, el('td', { class: 'kana' }, k.h), el('td', {}, k.r), el('td', {}, stepTxt),
          el('td', {}, pc(c.hear)), el('td', {}, pc(c.read)), el('td', {}, pc(c.write)));
      }));
    const locked = ROW_CHARS.findIndex((r, i) => !rowUnlocked(p, i));
    return el('details', { class: 'pp' },
      el('summary', {}, el('span', { class: 'avatar' }, p.avatar), `${p.name} — ${introduced(p).length} hiragana, ${p.stamps.length} adventures, best streak ${p.bestStreak || 0}, ${W.balance(p)} koban, ${(p.owned || []).length} of ${W.ITEMS.length} wardrobe items, on the Journey: ${(J.currentCity(p) || { stop: { en: 'trip complete' } }).stop.en} `,
        (() => { const b = el('button', { class: 'btn soft pp-progress' }, '📈 Progress'); b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); showProgress(p); }; return b; })()),
      L.nextUnit(p).hold ? el('p', { class: 'small' }, 'No new hiragana for now: waiting for the tutor (see Tutor pace below).') :
      L.nextUnit(p).rowDay ? el('p', { class: 'small' }, `Next: the row day for the ${ROW_CHARS[L.nextUnit(p).rowDay.row].label} row (every pair is at Level 2; passing the row challenge turns the row gold).`) :
      (() => { const u = L.nextUnit(p).unit; return u ? el('p', { class: 'small' }, `Now learning ${u.chars.join(' ')}: Level ${L.unitLevel(p, u) + 1} of 3 (${L.LEVELS[L.unitLevel(p, u) + 1].name}).`) : null; })(),
      locked > 0 ? el('p', { class: 'small' }, `Next row (${ROW_CHARS[locked].label}) opens when every pair in the ${ROW_CHARS[locked - 1].label} row has reached Level 3.`) : null,
      tutorPace(p),
      table,
      el('div', { class: 'row-btns' },
        holdButton('Hold to reset progress', 2500, () => { S.resetProfile(p.id); showParent(); }, 'warn'),
        holdButton('Hold to delete player', 2500, () => { S.deleteProfile(p.id); showParent(); }, 'warn')));
  }));
  screen('parent',
    el('div', { class: 'topline' }, backBtn(showProfiles), el('h2', {}, 'Grown-ups')),
    el('section', { class: 'card-sec' }, el('h3', {}, 'Settings'),
      el('label', { class: 'slider' }, 'Volume (everything)', vol),
      el('label', { class: 'slider' }, 'Mochi’s voice', voiceVol),
      el('label', { class: 'slider' }, 'Sound effects', sfxVol),
      speed,
      echoSetting(st),
      toggle('romaji', 'Show romaji hints to kids'),
      toggle('townFirst', 'Mochi’s Town opens only after that day’s Adventure'),
      toggle('openAll', 'Open everything: all hiragana in the Dojo, and Mochi’s Town (for kids who already know hiragana)'),
      toggle('reducedMotion', 'Calmer animations')),
    el('section', { class: 'card-sec' }, el('h3', {}, 'Players'), plist),
    dailyPlaySection(),
    backupSection(),
    versionSection(),
    el('section', { class: 'card-sec small' }, el('h3', {}, 'How it works'),
      el('p', {}, 'Hiragana are learned two at a time (あい, うえ, お…), one row at a time. Each pair climbs three levels: 1 · Meet & Write (tracing, then copying with a model, and hearing it among two), 2 · Hear & Read (recognising it by sound and by sight among the pairs learned so far in the row), 3 · Use & Mix (writing from memory, words, and earlier rows mixed in, so the か row keeps the あ row fresh). A level ends with a short check; one slip is fine, otherwise the check comes back next adventure. The next pair starts when this one reaches Level 3, and the next row when the whole row is gold, ending with a row challenge.'),
      el('p', {}, 'After the 46: the extra marks path. ゛ and ゜ turn known hiragana into new sounds (か → が, は → ば → ぱ), the little っ is a tiny stop (ねこ / ねっこ), and combined sounds join a hiragana with a small ゃ ゅ ょ (き + ゃ → きゃ). Marks rows are learned a whole row at a time (the shapes are already known), combined sounds two rows at a time, always next to the plain hiragana so the difference sticks. Mochi’s Town opens after the 46; town words with marks become readable as the marks are learned.'),
      el('p', {}, 'Behind the levels every hiragana still walks its own path (👀 Meet → ✍️ Trace → 🖍️ Copy → 👂 Hear it → 🔍 Read it → ✏️ Write it → 🍣 Use it → ⭐ Master); ⭐ needs correct answers on 3 separate days, because spaced practice is what makes it stick. Each adventure (8–10 min) starts with a short warm-up from earlier pairs. A child who gets nearly everything right can try the next level in the same adventure. The Dojo lets children practise any hiragana they choose.')),
    el('section', { class: 'card-sec small' }, el('h3', {}, 'Credits'),
      el('p', {}, 'Voices: VOICEVOX:四国めたん, VOICEVOX:春日部つむぎ. Stroke data: KanjiVG © Ulrich Apel (CC BY-SA 3.0). Fonts: Klee One (Fontworks), M PLUS Rounded 1c (OFL).')),
  );
}

// Tutor pace (optional): the row the child's tutor has reached. Ahead of it, no new hiragana;
// behind it, new pairs come a little sooner. Not set: the app keeps its own pace.
function tutorPace(p) {
  const sel = el('select', { class: 'limit-select' },
    el('option', { value: '' }, 'Not set (the app’s own pace)'),
    ...ROW_CHARS.map((r, i) => el('option', { value: String(i) }, `Up to the ${r.label} row`)));
  sel.value = L.tutorRow(p) == null ? '' : String(L.tutorRow(p));
  const status = el('p', { class: 'small tutor-status' });
  const refresh = () => { const st = L.tutorStatus(p); status.textContent = st.text; status.dataset.kind = st.kind; };
  sel.onchange = () => { if (sel.value === '') delete p.tutorRow; else p.tutorRow = +sel.value; S.save(); refresh(); };
  refresh();
  return el('div', { class: 'tutor-pace' }, el('div', { class: 'limit-row' }, el('b', {}, '👩‍🏫 Tutor pace'), sel), status);
}

// Daily play limit, per player: after N Adventures or N minutes Mochi says good night.
function dailyPlaySection() {
  const rows = S.profiles().map((p) => {
    const sel = el('select', { class: 'limit-select' }, ...B.LIMITS.map((l) => el('option', { value: l.id }, l.label)));
    sel.value = B.limitOf(p).id;
    const info = el('span', { class: 'small' });
    const extra = el('button', { class: 'btn soft small-btn' }, B.extraLabel(p));
    const refresh = () => {
      const u = B.used(p), lf = B.left(p);
      info.textContent = `Today: ${u.adv} ${u.adv === 1 ? 'Adventure' : 'Adventures'}, ${u.min} min` + (lf ? (lf.n > 0 ? ` · ${lf.n} ${lf.kind === 'adv' ? (lf.n === 1 ? 'Adventure' : 'Adventures') : 'min'} left` : ' · asleep until tomorrow') : '');
      extra.textContent = B.extraLabel(p);
      extra.style.display = lf ? '' : 'none';
    };
    sel.onchange = () => { p.limit = sel.value === 'off' ? undefined : sel.value; S.save(); refresh(); };
    extra.onclick = () => { B.addExtra(p); S.save(); refresh(); };
    refresh();
    return el('div', { class: 'limit-row' }, el('span', { class: 'avatar' }, p.avatar), el('b', {}, p.name), sel, info, extra);
  });
  return el('section', { class: 'card-sec' }, el('h3', {}, '🌙 Daily play'),
    el('p', { class: 'small' }, 'When the limit is reached, Mochi gets sleepy and says good night, and that player’s home sleeps until tomorrow. A game that has started is always allowed to finish. Minutes count all time in the app (not this page). Every Adventure also ends with a “Done for today” button.'),
    ...rows);
}

// ---------------- Progress page (grown-ups) ----------------
// For one player: hiragana per row, the weakest five and what they get mixed up with,
// the days played lately and time spent, and a button to practise the weak ones.
const fmtMin = (sec) => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function weakest(p, n = 5) {
  return introduced(p).filter((h) => stepOf(p, h) < MASTERED || mastery(p, h) < 0.9 || mixupsOf(p, h).some((x) => x.n >= 2))
    .map((h) => [mastery(p, h) - Math.min(0.3, mixupsOf(p, h).reduce((a, x) => a + x.n, 0) * 0.04), h])
    .sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}
function mixupsOf(p, h) {
  return Object.entries(p.mixups || {}).map(([k, v]) => ({ pair: k.split('|'), n: v.n }))
    .filter((x) => x.pair.includes(h)).sort((a, b) => b.n - a.n)
    .map((x) => ({ other: x.pair[0] === h ? x.pair[1] : x.pair[0], n: x.n }));
}
function showProgress(p) {
  const days = p.days || {};
  const today = new Date();
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() - (13 - i)); return d; });
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const week = last14.slice(7).map((d) => days[keyOf(d)]).filter(Boolean);
  const weekSec = week.reduce((a, d) => a + d.s, 0);
  const allSec = Object.values(days).reduce((a, d) => a + d.s, 0);
  const maxSec = Math.max(600, ...last14.map((d) => (days[keyOf(d)] || {}).s || 0));
  const met = introduced(p);
  const mastered = met.filter((h) => stepOf(p, h) >= MASTERED).length;

  // Rows: the 46, then any marks rows that have been started.
  const rows = ROW_CHARS.map((r, ri) => ({ r, ri, met: r.chars.filter((h) => isIntroduced(p, h)).length, star: r.chars.filter((h) => stepOf(p, h) >= MASTERED).length }))
    .filter((x) => x.ri < BASIC_ROWS || x.met > 0);
  const rowEl = el('div', { class: 'pg-rows' }, ...rows.map(({ r, ri, met: m, star }) => el('div', { class: 'pg-row' + (rowComplete(p, ri) ? ' gold' : '') },
    el('span', { class: 'pg-row-label kana' }, r.label),
    el('span', { class: 'pg-row-chars kana' }, ...r.chars.map((h) => el('span', { class: stepOf(p, h) >= MASTERED ? 'star' : isIntroduced(p, h) ? 'met' : '' }, h))),
    el('span', { class: 'pg-row-bar' }, el('i', { style: { width: `${(m / r.chars.length) * 100}%` } }), el('b', { style: { width: `${(star / r.chars.length) * 100}%` } })),
    el('span', { class: 'pg-row-n' }, `${m}/${r.chars.length}`))));

  const weak = weakest(p);
  const weakEl = weak.length ? el('div', { class: 'pg-weak' }, ...weak.map((h) => {
    const mix = mixupsOf(p, h)[0];
    return el('div', { class: 'pg-weak-card' },
      el('span', { class: 'pg-weak-kana kana' }, h),
      el('span', { class: 'pg-weak-ring', style: { '--prog': mastery(p, h) } }),
      el('span', { class: 'pg-weak-step' }, `${STEPS[Math.min(stepOf(p, h), STEPS.length - 1)].icon} ${STEPS[Math.min(stepOf(p, h), STEPS.length - 1)].name}`),
      mix ? el('span', { class: 'pg-mix kana' }, `mixes up ${h} / ${mix.other}`, el('small', {}, ` ×${mix.n}`)) : el('span', { class: 'pg-mix none' }, 'no mix-ups'));
  })) : el('p', { class: 'small' }, 'Nothing weak yet. Keep going!');

  const topMix = Object.entries(p.mixups || {}).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  const mixEl = topMix.length ? el('div', { class: 'pg-mixlist' }, ...topMix.map(([k, v]) => el('span', { class: 'pg-mixpill kana' }, k.replace('|', ' / '), el('small', {}, ` ×${v.n}`)))) : null;

  const bars = el('div', { class: 'pg-days' }, ...last14.map((d) => {
    const x = days[keyOf(d)];
    const isToday = keyOf(d) === keyOf(today);
    return el('div', { class: 'pg-day' + (x ? ' on' : '') + (isToday ? ' today' : '') },
      el('span', { class: 'pg-day-min' }, x ? `${Math.max(1, Math.round(x.s / 60))}′` : ''),
      el('span', { class: 'pg-day-bar' }, el('i', { style: { height: `${x ? Math.max(6, (x.s / maxSec) * 100) : 0}%` } })),
      el('span', { class: 'pg-day-name' }, isToday ? 'today' : d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)));
  }));

  const practise = el('button', { class: 'btn big' }, '🎯 Practise these in the Dojo');
  practise.disabled = !weak.length;
  practise.onclick = () => {
    const pick = [...new Set([...weak, ...weak.map((h) => (mixupsOf(p, h)[0] || {}).other).filter((h) => h && isIntroduced(p, h))])].slice(0, 8);
    p.dojoSel = pick; S.save();
    profile = p; A.setEchoProfile(p); setLook(W.lookOf(p)); S.setLastProfile(p.id);
    showDojo();
  };
  screen('progress',
    el('div', { class: 'topline' }, backBtn(showParent), el('span', { class: 'pg-avatar' }, p.avatar), el('h2', {}, `${p.name}’s progress`)),
    el('div', { class: 'pg-stats' },
      el('div', { class: 'pg-stat' }, el('b', {}, String(met.length)), 'hiragana met'),
      el('div', { class: 'pg-stat' }, el('b', {}, String(mastered)), '⭐ mastered'),
      el('div', { class: 'pg-stat' }, el('b', {}, String(p.stamps.length)), 'adventures'),
      el('div', { class: 'pg-stat' }, el('b', {}, fmtMin(weekSec)), `this week · ${week.length} day${week.length === 1 ? '' : 's'}`),
      el('div', { class: 'pg-stat' }, el('b', {}, fmtMin(allSec)), 'in total')),
    el('div', { class: 'pg-grid' },
      el('section', { class: 'card-sec pg-sec' }, el('h3', {}, 'Hiragana per row'), el('p', { class: 'small' }, 'Light: met · dark: ⭐ mastered'), rowEl,
        L.tutorRow(p) != null ? el('p', { class: 'small tutor-status', 'data-kind': L.tutorStatus(p).kind }, '👩‍🏫 ', L.tutorStatus(p).text) : null),
      el('div', { class: 'pg-col' },
        el('section', { class: 'card-sec pg-sec' }, el('h3', {}, 'Needs practice'), weakEl, mixEl ? el('p', { class: 'small' }, 'Most mixed-up pairs:') : null, mixEl, el('div', { class: 'center' }, practise)),
        el('section', { class: 'card-sec pg-sec' }, el('h3', {}, 'Last two weeks'), bars,
          el('p', { class: 'small' }, 'Minutes on screen per day (Adventures, Dojo and Town). Short, regular days work best.')))));
}

// ---------------- Backup and restore ----------------
// Everything lives on this tablet only, so a backup file is the way to keep progress safe
// (cleared browser data, a new tablet, moving to the app version).
function backupSection() {
  const when = S.lastBackup();
  const days = when ? Math.floor((Date.now() - when) / 864e5) : null;
  const last = el('p', { class: days === null || days > 14 ? 'backup-due' : '' },
    days === null ? 'No backup made yet.' : days === 0 ? 'Last backup: today.' : `Last backup: ${days} day${days > 1 ? 's' : ''} ago.`);
  const status = el('span', { class: 'small' });
  const save = el('button', { class: 'btn' }, '💾 Back up now');
  save.onclick = async () => {
    const data = JSON.stringify(S.backupData(), null, 1);
    const name = `hiragana-quest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    // In the Android app the file goes straight into Downloads/Hiragana Quest.
    if (window.HQAndroid) {
      const where = window.HQAndroid.saveFile(name, data);
      status.textContent = where ? `Saved as ${name} in ${where}.` : 'The backup could not be saved.';
      if (where) { last.textContent = 'Last backup: today.'; last.className = ''; }
      return;
    }
    const file = new File([data], name, { type: 'application/json' });
    // On a tablet the share sheet lets you save it to Drive, email it, etc.
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Hiragana Quest backup' });
        status.textContent = 'Backup shared. Keep it somewhere safe!';
        last.textContent = 'Last backup: today.'; last.className = '';
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') { status.textContent = 'Backup not shared.'; return; } }
    const a = el('a', { href: URL.createObjectURL(file), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status.textContent = `Saved as ${name} (in Downloads).`;
    last.textContent = 'Last backup: today.'; last.className = '';
  };
  const input = el('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
  const load = el('button', { class: 'btn soft' }, '📂 Restore from a backup');
  load.onclick = () => input.click();
  input.onchange = async () => {
    const f = input.files && input.files[0];
    input.value = '';
    if (!f) return;
    let r;
    try { r = S.readBackup(JSON.parse(await f.text())); } catch (e) { r = { ok: false, why: 'This file could not be read.' }; }
    if (!r.ok) { status.textContent = r.why; return; }
    restoreChooser(r);
  };
  return el('section', { class: 'card-sec small' }, el('h3', {}, 'Backup'), last,
    el('p', {}, 'Progress is saved only on this tablet. Make a backup now and then, and before clearing the browser, changing tablets or installing the app version. Restoring brings back the players you choose from the file.'),
    el('div', { class: 'row-btns' }, save, load, status), input);
}

function restoreChooser(r) {
  const picks = new Map(r.players.map((p) => [p.id, true]));
  const settingsBox = el('input', { type: 'checkbox' });
  const rows = r.players.map((p) => {
    const here = S.getProfile(p.id);
    const box = el('input', { type: 'checkbox', checked: true });
    box.onchange = () => picks.set(p.id, box.checked);
    const known = Object.values(p.chars || {}).filter((c) => c.intro).length;
    return el('label', { class: 'restore-row' }, box,
      el('span', { class: 'avatar' }, p.avatar || '🙂'),
      el('span', { class: 'restore-who' }, el('b', {}, p.name), el('small', {}, `${known} hiragana · ${(p.stamps || []).length} adventures · ${p.coins || 0} koban`)),
      el('span', { class: 'restore-note' + (here ? ' replace' : '') }, here ? `replaces ${here.name} on this tablet` : 'new on this tablet'));
  });
  const saved = r.saved ? new Date(r.saved).toLocaleDateString() : 'unknown date';
  const box = el('div', { class: 'modal-back' }, el('div', { class: 'modal restore-modal' },
    el('h3', {}, 'Restore players'),
    el('p', { class: 'small' }, `Backup from ${saved}. Choose who to bring back:`),
    el('div', { class: 'restore-list' }, ...rows),
    r.settings ? el('label', { class: 'restore-row slim' }, settingsBox, 'Also restore the grown-up settings') : null,
    el('div', { class: 'row-btns' },
      el('button', { class: 'btn soft', onclick: () => box.remove() }, 'Cancel'),
      holdButton('Hold to restore', 1500, () => {
        const chosen = r.players.filter((p) => picks.get(p.id));
        if (!chosen.length) { box.remove(); return; }
        S.restorePlayers(chosen, settingsBox.checked ? r.settings : null);
        location.reload();      // start fresh with the restored players
      }))));
  app.append(box);
}

function versionSection() {
  if (window.HQAndroid) return apkVersionSection();
  const info = el('p', {}, 'Version: …');
  const status = el('span', { class: 'small' });
  const btn = el('button', { class: 'btn soft' }, 'Check for updates');
  btn.onclick = async () => {
    status.textContent = 'Checking…';
    const r = await U.checkNow();
    status.textContent = { latest: 'You have the newest version.', offline: 'No internet right now.', failed: 'The download didn’t finish. It will try again next time.', unsupported: 'Updates aren’t available here.', updating: 'Updating…' }[r] || '';
  };
  U.currentVersion().then((v) => {
    info.textContent = v ? `Version ${v.version} · built ${v.built}${v.notes ? ` · ${v.notes}` : ''}` : 'Version: development copy';
  });
  return el('section', { class: 'card-sec small' }, el('h3', {}, 'App version'), info,
    el('p', {}, 'The app checks for a new version every time it starts, and again when you come back to it. New versions install only on the players or home screen, never in the middle of a game.'),
    el('div', { class: 'row-btns' }, btn, status));
}

// The Android app updates itself from the GitHub releases (see android/ and .github/workflows).
function apkVersionSection() {
  const status = el('span', { class: 'small' });
  const btn = el('button', { class: 'btn soft' }, 'Check for updates');
  window.hqApkStatus = (r) => {
    status.textContent = { checking: 'Checking…', latest: 'You have the newest version.', offline: 'No internet right now.', failed: 'Couldn’t check right now. It will try again next time.', downloading: 'Downloading the new version…', ready: 'A new version is ready to install.' }[r] || '';
  };
  btn.onclick = () => { status.textContent = 'Checking…'; window.HQAndroid.checkUpdate(); };
  const info = el('p', {}, `Android app ${window.HQAndroid.versionCode()} · version ${window.HQAndroid.version()}`);
  return el('section', { class: 'card-sec small' }, el('h3', {}, 'App version'), info,
    el('p', {}, 'The app checks GitHub for a new version every time it starts. A new version downloads in the background; then Android asks before installing it. Progress is kept.'),
    el('div', { class: 'row-btns' }, btn, status));
}

// ================= Boot =================
async function boot() {
  watchYoon(document.getElementById('stage') || app);
  await U.initUpdates();
  await U.startupCheck(); // a new version restarts the page here
  const last = S.getState().lastProfileId && S.getProfile(S.getState().lastProfileId);
  if (last) { profile = last; A.setEchoProfile(last); setLook(W.lookOf(last)); showHome(); } else showProfiles();
  U.welcomeNewVersion();
}
boot();
