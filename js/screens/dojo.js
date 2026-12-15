// The Dojo: practise your own pick.
import { el, mochi, said } from '../ui.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import * as L from '../learn.js';
import { introduced, mastery, updateTrophies, playableWords, stepOf, isIntroduced, units, hasSound } from '../learn.js';
import { Session, ExitError } from '../session.js';
import { karuta } from '../games/extra.js';
import { app, profile, screen, backBtn } from '../app.js';
import { showHome } from './home.js';
import { COUNTS, runStep, stepsSummary, trophyCeremony } from './adventure.js';
import { canPractise, CHART_SETS, marksOpen, chartTabs, chartGrid, chartSet, setChartSet } from './chart.js';


// ================= Dojo: practise your own pick =================
export const DOJO_GAMES = [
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
export function dojoPool(p, sel) { return [...new Set([...introduced(p), ...sel])]; }
// Hear-and-pick games skip the little っ (it has no sound of its own); it has its own game.
export const SOUND_GAMES = new Set(['listen', 'goldfish', 'detective', 'karuta', 'memory']);
export function wordsFor(pool, sel) {
  return playableWords(pool, { max: 4 }).filter((w) => units(w.w).some((c) => sel.includes(c)));
}
export function gameOK(g, p, sel) {
  if (g.id === 'tsu') return sel.includes('っ');
  if (SOUND_GAMES.has(g.id)) sel = sel.filter(hasSound);
  if (!sel.length) return false;
  const pool = dojoPool(p, sel);
  if (g.pool && pool.length < g.pool) return false;
  if (g.words && wordsFor(pool, sel).length < g.words) return false;
  return true;
}

export function showDojo() {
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
  if (!marksOpen(p)) setChartSet('basic');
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
    setChartSet(id);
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
export const PER_CHAR = new Set(['trace', 'listen', 'goldfish', 'detective', 'spot', 'picwrite', 'dictation']);
export const DOJO_MAX = 12;
// Which chosen characters the last Dojo game showed, so "Again!" starts with the others.
export let dojoLast = { key: '', shown: new Set() };

// Run one Dojo game (or a short mix) on the chosen characters.
export async function runDojo(type, chosen, back, extra = {}) {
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
export function mixFor(p, pool, sel) {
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

export function dojoEnd(type, sel, back, extra = {}) {
  const again = A.afterSpeech(el('button', { class: 'btn big' }, 'Again!'));
  again.onclick = () => runDojo(type, sel, back, extra);
  const other = A.afterSpeech(el('button', { class: 'btn soft' }, 'Back'));
  other.onclick = back;
  screen('dojo-end', mochi('happy', 'lg'), el('div', { class: 'bubble' }, ...said('yokudekimashita', 'Nice practice!')),
    el('div', { class: 'row-btns center' }, other, again));
  A.say('yokudekimashita', { lead: 300 });
}

export function showKarutaSetup(sel) {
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
export async function runDojoKaruta(players, sel) {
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
