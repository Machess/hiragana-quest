// My Hiragana: the chart and the character card.
import { el, trophySVG, onTap, speakerIcon } from '../ui.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import * as L from '../learn.js';
import { ROW_CHARS, introduced, mastery, rowUnlocked, kana, STEPS, MASTERED, stepOf, isIntroduced, units } from '../learn.js';
import { animatedKanaSVG } from '../trace.js';
import { profile, screen, backBtn } from '../app.js';
import { showHome, pathStones } from './home.js';
import { runDojo } from './dojo.js';

// ================= Hiragana chart (五十音) =================
// Columns are the rows あ か さ …, top to bottom the vowels a i u e o.
export const VOWEL = { a: 0, i: 1, u: 2, e: 3, o: 4 };
export function chartPos(h) {
  const r = kana(h).r;
  if (h === 'ん') return 2;
  if (h === 'を') return 4;
  return VOWEL[r[r.length - 1]];
}
export const canPractise = (p, h) => isIntroduced(p, h) || S.settings().openAll;

// The chart has three pages once the extra marks path is open: the 46, ゛ ゜ and っ,
// and the combined sounds (きゃ …).
export const CHART_SETS = [['basic', 'あいう'], ['marks', 'が ぱ っ'], ['yoon', 'きゃ']];
export const marksOpen = (p) => S.settings().openAll || L.basicDone(p) || introduced(p).some((h) => !L.BASIC.has(h));
export function chartTabs(p, cur, onPick) {
  if (!marksOpen(p)) return null;
  return el('div', { class: 'tabs chart-tabs' }, ...CHART_SETS.map(([id, label]) => {
    const b = el('button', { class: 'tab chart-tab kana' + (id === cur ? ' on' : '') }, label);
    b.onclick = () => onPick(id);
    return b;
  }));
}
export function chartGrid(p, { cell = 'lg', selected = null, onCell, onColumn, set = 'basic' } = {}) {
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

export let chartSet = 'basic';
export function showChart() {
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
export function showCharCard(h, back) {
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
export function setChartSet(v) { chartSet = v; return v; }
