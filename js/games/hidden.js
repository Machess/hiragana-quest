// Hidden hiragana (かくれんぼ): Ninja Mochi hid hiragana in an old Japanese painting.
// Find every one being practised. Look-alikes are hidden too (searching ぬ? there's a め):
// tapping one gently says what it is. No timer; a lantern lights up the area of one that's left.
import { el, wait, said, petals } from '../ui.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import { record, pickTargets, lookalikesOf, shuffle } from '../learn.js';
import { guard, calm } from '../session.js';
import { SCENES } from './scenes.js';

const W = 1280 / 1600;                      // picture coordinates → screen
const FONTS = ['brush', 'brush', 'klee', 'rounded'];

// The painting played least (and longest ago) comes next.
function nextScene(p) {
  const g = p.gallery || {};
  return [...SCENES].sort((a, b) => ((g[a.id]?.times || 0) - (g[b.id]?.times || 0)) || ((g[a.id]?.last || 0) - (g[b.id]?.last || 0)))[0];
}

export async function hidden(s, { pool, boost = [], only = null, count = 3 }) {
  const p = s.p;
  const scene = nextScene(p);
  // What to find: 2–3 characters, two of each (three when there is only one).
  const targets = [...new Set(pickTargets(p, pool, Math.min(3, Math.max(2, count)), boost, only))].slice(0, 3);
  const each = targets.length === 1 ? 3 : 2;
  const free = scene.spots.filter((x) => x.y * W > 118);      // never under the top bar
  const signs = shuffle(free.filter((x) => x.kind === 'sign'));
  const blends = shuffle(free.filter((x) => x.kind === 'blend'));
  const items = [];
  // Each target: one on a sign or lantern (easier), the rest painted into the scene.
  targets.forEach((h) => {
    for (let i = 0; i < each; i++) {
      const spot = (i === 0 ? signs.shift() : blends.shift()) || signs.shift() || blends.shift();
      if (spot) items.push({ h, spot, target: true });
    }
  });
  // Look-alike decoys (from what the child knows, when possible), on the remaining signs.
  const decoys = [...new Set(targets.flatMap((h) => {
    const near = lookalikesOf(h).filter((x) => !targets.includes(x));
    const known = near.filter((x) => pool.includes(x));
    return (known.length ? known : near).slice(0, 1);
  }))].slice(0, 3);
  decoys.forEach((h) => { const spot = signs.shift() || blends.shift(); if (spot) items.push({ h, spot, target: false }); });

  // ---- Build the view ----
  s.node.classList.add('painting-mode');
  const layer = el('div', { class: 'hide-layer' });
  const nodes = items.map((it) => {
    const { spot } = it;
    const size = Math.max(spot.kind === 'blend' ? 34 : 26, spot.s * W);
    const font = spot.kind === 'blend' ? 'brush' : FONTS[Math.floor(Math.random() * FONTS.length)];
    const ch = el('span', { class: `hide-ch f-${font} ${spot.kind}`, style: { fontSize: `${size}px`, color: spot.ink, opacity: spot.kind === 'blend' ? 1 : (spot.o ?? 1), transform: `rotate(${spot.r || 0}deg)` } }, it.h);
    const hit = Math.max(64, size * 1.5);
    const b = el('button', { class: 'hide-spot', 'aria-label': 'hidden hiragana', 'data-h': it.h, 'data-t': it.target ? '1' : '0',
      style: { left: `${spot.x * W - hit / 2}px`, top: `${spot.y * W - hit / 2}px`, width: `${hit}px`, height: `${hit}px` } },
      el('span', { class: 'hide-ring' }), ch);
    it.el = b;
    layer.append(b);
    return b;
  });
  const chips = targets.map((h) => {
    const dots = el('span', { class: 'chip-dots' }, ...Array.from({ length: items.filter((i) => i.h === h && i.target).length }, () => el('i')));
    const c = el('button', { class: 'find-chip' }, el('span', { class: 'kana' }, h), dots);
    c.onclick = () => A.sayKana(h, { interrupt: true });
    return { h, c, dots };
  });
  const hintBtn = el('button', { class: 'hint-lantern', 'aria-label': 'Lantern hint' }, '🏮');
  const spot = el('div', { class: 'lantern-light' });
  const bub = el('div', { class: 'bubble hide-bubble' }, ...said('dorekana', 'Ninja Mochi hid some hiragana. Find them all!'));
  // The "find" list and the lantern sit in the top bar (in place of the stones), so nothing
  // covers the painting.
  const findBar = el('div', { class: 'find-bar' }, el('span', { class: 'find-label' }, 'Find'), ...chips.map((x) => x.c), hintBtn);
  s.top.insertBefore(findBar, s.stones);
  s.stones.style.display = 'none';
  const v = s.view('hidden-game',
    el('img', { class: 'painting', src: scene.img, alt: scene.name, draggable: 'false' }),
    layer, spot, bub);
  v.dataset.scene = scene.id;
  A.say('dorekana', { lead: 500 });
  let bubTimer = setTimeout(() => bub.classList.add('away'), 4200);

  // ---- Play ----
  let left = items.filter((i) => i.target).length;
  let lastFind = performance.now();
  const missed = new Set();
  hintBtn.onclick = () => {
    const rest = items.filter((i) => i.target && !i.found);
    if (!rest.length) return;
    const it = rest[Math.floor(Math.random() * rest.length)];
    // Light up roughly where it is (not exactly on it), then fade.
    const dx = (Math.random() - 0.5) * 70, dy = (Math.random() - 0.5) * 70;
    spot.style.setProperty('--lx', `${it.spot.x * W + dx}px`);
    spot.style.setProperty('--ly', `${it.spot.y * W + dy}px`);
    spot.classList.remove('on'); void spot.offsetWidth; spot.classList.add('on');
    hintBtn.classList.remove('nudge');
    A.chime(0);
  };
  const nudge = setInterval(() => { if (performance.now() - lastFind > 40000) hintBtn.classList.add('nudge'); }, 5000);
  try {
    await new Promise((done) => {
      items.forEach((it) => it.el.addEventListener('click', async () => {
        if (it.found || s.exited) return;
        if (it.target) {
          it.found = true;
          lastFind = performance.now();
          it.el.classList.add('found');
          hintBtn.classList.remove('nudge');
          s.correct(it.h);
          record(p, it.h, 'read', true, 0.06);
          A.sayKana(it.h, { interrupt: true });
          const chip = chips.find((c) => c.h === it.h);
          const dot = [...chip.dots.children].find((d) => !d.classList.contains('on'));
          dot && dot.classList.add('on');
          if (![...chip.dots.children].some((d) => !d.classList.contains('on'))) chip.c.classList.add('done');
          if (--left === 0) done();
        } else {
          // A look-alike: say what it is. The first time counts as a slip.
          if (!missed.has(it)) { missed.add(it); s.miss(null); }
          it.el.classList.remove('nope'); void it.el.offsetWidth; it.el.classList.add('nope');
          A.sayKana(it.h, { interrupt: true });
          bub.replaceChildren(el('span', { class: 'said-ja kana' }, it.h), el('span', { class: 'said-en' }, 'A look-alike! Not one we are looking for.'));
          bub.classList.remove('away');
          clearTimeout(bubTimer);
          bubTimer = setTimeout(() => bub.classList.add('away'), 2600);
        }
      }));
    });
  } finally {
    clearInterval(nudge);
  }
  // ---- Found them all ----
  await A.idle();
  await wait(400);
  guard(s);
  clearTimeout(bubTimer);
  bub.classList.remove('away');
  bub.replaceChildren(...said('mitsuketa', 'You found them all!'));
  A.say('mitsuketa');
  petals(16);
  p.gallery = p.gallery || {};
  const g = (p.gallery[scene.id] = p.gallery[scene.id] || { times: 0, found: [] });
  g.times++; g.last = Date.now();
  g.found = [...new Set([...g.found, ...targets])];
  S.save();
  await calm(s, 1200);
  findBar.remove();
  s.stones.style.display = '';
  s.node.classList.remove('painting-mode');
}
