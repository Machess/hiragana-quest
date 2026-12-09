// Level check (レベル チェック): a short, calm quiz at the end of a level.
// Passed (at most 1 slip, or 2 in a row finale) = the pair moves up a level and gets its trophy.
// Not passed = no fuss: a little more practice, and the check comes back next adventure.
import { el, mochi, wait, said, petals, trophySVG } from '../ui.js';
import * as A from '../audio.js';
import { UNITS, LEVELS, rowUnits, introduced, reviewChars, levelReady, levelUp, unitLevel, hasSound } from '../learn.js';
import { listen, trace, dictation } from './core.js';
import { detective } from './more.js';
import { tsu } from './tsu.js';
import { guard, calm } from '../session.js';
import { addCoins, EARN } from '../wardrobe.js';

function card(s, cls, ...children) {
  const next = el('button', { class: 'btn big' }, cls === 'start' ? 'Start!' : 'Next');
  A.afterSpeech(next);
  s.view(`check-card ${cls}`, ...children, el('div', { class: 'center' }, next));
  return new Promise((r) => next.addEventListener('click', r, { once: true }));
}

// Is a check due now? (The level's practice is done but the level isn't passed yet.)
export const checkDue = (p, unitId, level) => {
  const u = UNITS.find((x) => x.id === unitId);
  return !!u && unitLevel(p, u) < level && levelReady(p, u, level);
};

export async function levelCheck(s, { unitId, level, row = null }) {
  const p = s.p;
  // The row challenge (row day): the whole row at once, due when every pair is at Level 2.
  const group = row != null ? rowUnits(row) : null;
  const u = group ? { id: `row-${row}`, row, rows: [row], chars: group.flatMap((x) => x.chars), last: true, group: group[0].group } : UNITS.find((x) => x.id === unitId);
  if (group ? !(group.every((x) => unitLevel(p, x) >= 2) && group.some((x) => unitLevel(p, x) < 3)) : !checkDue(p, unitId, level)) return { done: false };
  const finale = level === 3 && u.last;
  const known = introduced(p);
  const rowChars = rowUnits(u.row).flatMap((x) => x.chars).filter((h) => known.includes(h));
  const earlier = known.filter((h) => !rowChars.includes(h) && hasSound(h));
  const near = rowChars.length >= 2 ? rowChars : known;            // distractors: the row so far
  const review = reviewChars(p, known.filter((h) => !u.chars.includes(h) && hasSound(h)), 2);

  // What the check asks, by level. Every part uses the level's own kind of question.
  const sounds = known.filter(hasSound);
  const parts = level === 1
    ? [[listen, { pool: u.chars.length > 1 ? u.chars : near, only: u.chars, count: 3 }],
       [trace, { pool: u.chars, only: u.chars, count: u.chars.length }]]
    : level === 2
      ? [[detective, { pool: near, only: u.chars, count: 3 }],
         [listen, { pool: near, only: u.chars, count: 3 }]]
      : finale
        ? [[listen, { pool: known.filter(hasSound), only: rowChars, count: Math.min(5, rowChars.length) }],
           [dictation, { pool: rowChars, only: reviewChars(p, rowChars, 2), count: 2 }],
           ...(earlier.length ? [[detective, { pool: known.filter(hasSound), only: reviewChars(p, earlier, 2), count: 2 }]] : [])]
        : [[dictation, { pool: u.chars, only: u.chars, count: 2 }],
           [detective, { pool: sounds.length >= 3 ? sounds : near, only: [...u.chars, ...review], count: Math.min(8, u.chars.length + review.length) }]];
  // The little っ: its own listening game, then writing it.
  if (u.chars.length === 1 && u.chars[0] === 'っ') {
    parts.length = 0;
    parts.push([tsu, { count: 4 }], level === 1 ? [trace, { pool: ['っ'], only: ['っ'], count: 1 }] : [dictation, { pool: known, only: ['っ'], count: 1 }]);
  }
  // A row challenge allows two slips (one in the short rows), a pair's check one.
  const allowed = finale ? (u.chars.length >= 4 ? 2 : 1) : 1;

  // Start card
  const big = el('div', { class: 'check-kana kana' + (u.chars.length > 2 || u.chars.some((h) => h.length > 1) ? ' many' : '') }, ...u.chars.map((h) => el('span', {}, h)));
  const title = finale ? `Row challenge: the whole ${rowUnits(u.row)[0].chars[0]} row!` : `Level ${level} check · ${LEVELS[level].name}`;
  const startMochi = mochi('happy', 'md');
  const start = card(s, 'start', el('h2', {}, '⭐ ', title), big,
    el('div', { class: 'check-side' }, startMochi, el('div', { class: 'bubble' }, finale ? 'Show Mochi the whole row! A slip or two is OK.' : 'Show Mochi what you know! One slip is OK.')));
  A.chime(1);
  await start;
  await calm(s, 400);

  const missBefore = s.missCount;
  for (const [game, o] of parts) {
    await calm(s, 700);
    await game(s, { boost: [], ...o });
  }
  await calm(s, 700);
  const slips = s.missCount - missBefore;
  const passed = slips <= allowed;

  if (passed) {
    const lv = group ? (group.forEach((x) => { p.units[x.id] = 3; }), levelUp(p, group[0])) : levelUp(p, u);
    s.levelsUp = (s.levelsUp || 0) + 1;
    s.earned(addCoins(p, EARN.level));
    const trophies = el('div', { class: 'check-trophies' }, ...u.chars.map((h) => el('div', { class: 'cer-item', html: trophySVG(h, lv) })));
    const m = mochi('happy', 'lg');
    const done = card(s, 'pass', el('h2', {}, finale ? 'Row complete! 🏮' : `Level ${lv} done! ${LEVELS[lv].medal}`), trophies,
      el('div', { class: 'check-side' }, m, el('div', { class: 'bubble' }, ...said('yattane', lv === 1 ? `Next: Level 2 · ${LEVELS[2].name}` : lv === 2 ? 'When the whole row is at Level 2: row day, and the row goes for gold!' : 'The whole row is gold!'))));
    A.chime(2); petals(18);
    A.say('yattane', { lead: 500 });
    m.hop();
    await done;
  } else {
    const done = card(s, 'again', el('h2', {}, 'Almost!'),
      el('div', { class: 'check-side' }, mochi('idle', 'lg'), el('div', { class: 'bubble' }, ...said('mouikkai', 'A little more practice, and we’ll try again next time.'))));
    A.say('mouikkai', { lead: 400 });
    await done;
  }
  await wait(200);
  return { done: true, passed, slips };
}
