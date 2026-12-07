// Hidden hiragana (かくれんぼ): Ninja Mochi hid hiragana in an old Japanese painting.
// Find every one being practised. Look-alikes are hidden too (searching ぬ? there's a め):
// tapping one gently says what it is. No timer; a lantern lights up the area of one that's left.
import { el, wait, said, petals } from '../ui.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import { record, lookalikesOf, shuffle } from '../learn.js';
import { guard, calm } from '../session.js';
import { SCENES } from './scenes.js';
import { balance, spend } from '../wardrobe.js';
import { openScenes } from '../journey.js';

const W = 1280 / 1600;                      // picture coordinates → screen
const FONTS = ['brush', 'brush', 'klee', 'rounded'];

// A random painting from the stops reached on Mochi's Journey, never the same one twice in a row
// (or the one asked for, from the Journey map).
function nextScene(p, want) {
  const open = openScenes(p);
  const pick = SCENES.find((x) => x.id === want) || shuffle(open.filter((x) => x.id !== p.lastScene))[0] || open[0] || SCENES[0];
  p.lastScene = pick.id;
  S.save();
  return pick;
}

export async function hidden(s, { pool, boost = [], only = null, count = 3, scene: sceneId = null }) {
  const p = s.p;
  // On an Adventure the city's own painting comes up most of the time.
  const scene = nextScene(p, sceneId || (s.cityScene && Math.random() < 0.7 ? s.cityScene : null));
  // What to find: every chosen hiragana (Dojo), or the ones being practised (Adventure),
  // as many as the painting has room for. Fewer than 5: two of each (three if only one).
  const free = scene.spots.filter((x) => x.y * W > 118);      // never under the top bar
  const want = only && only.length ? shuffle([...new Set(only)]) : [...new Set([...boost.filter((h) => pool.includes(h)), ...shuffle(pool)])].slice(0, Math.max(count, 5));
  const each = want.length === 1 ? 3 : want.length < 5 ? 2 : 1;
  const targets = want.slice(0, Math.floor((free.length - 2) / each));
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
  }))].slice(0, targets.length < 5 ? 3 : 4);
  decoys.forEach((h) => { const spot = signs.shift() || blends.shift(); if (spot) items.push({ h, spot, target: false }); });

  // ---- Build the view ----
  s.node.classList.add('painting-mode');
  const layer = el('div', { class: 'hide-layer' });
  const nodes = items.map((it) => {
    const { spot } = it;
    const size = Math.max(spot.kind === 'blend' ? 38 : 26, spot.s * W) * (it.h.length > 1 ? 0.72 : 1);   // きゃ: two characters
    const font = spot.kind === 'blend' ? 'brush' : FONTS[Math.floor(Math.random() * FONTS.length)];
    const ch = el('span', { class: `hide-ch f-${font} ${spot.kind}`, style: { fontSize: `${size}px`, color: spot.ink, opacity: spot.o ?? 1, transform: `rotate(${spot.r || 0}deg)` } }, it.h);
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
  const menu = el('div', { class: 'hint-menu' });
  const bub = el('div', { class: 'bubble hide-bubble' }, ...said('dorekana', 'Ninja Mochi hid some hiragana. Find them all!'));
  // The "find" list and the lantern sit in the top bar (in place of the stones), so nothing
  // covers the painting.
  const findLabel = el('span', { class: 'find-label' }, 'Find');
  const findBar = el('div', { class: 'find-bar' + (targets.length > 6 ? ' many' : '') }, findLabel,
    el('div', { class: 'find-chips' }, ...chips.map((x) => x.c)), hintBtn);
  s.top.insertBefore(findBar, s.stones);
  s.stones.style.display = 'none';
  const v = s.view('hidden-game',
    el('img', { class: 'painting', src: scene.img, alt: scene.name, draggable: 'false' }),
    layer, spot, bub, menu);
  v.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target) && e.target !== hintBtn) closeMenu(); });
  v.dataset.scene = scene.id;
  A.say('dorekana', { lead: 500 });
  let bubTimer = setTimeout(() => bub.classList.add('away'), 4200);

  // ---- Play ----
  let left = items.filter((i) => i.target).length;
  if (targets.length > 6) findLabel.textContent = `Find · ${left} left`;
  let lastFind = performance.now();
  const missed = new Set();
  // Hints cost koban: a lantern lights up the area of one still hidden; paying a bit more
  // shows exactly where it is. Both point at the same hiragana until it's found.
  let hinted = null;
  const AREA = 2, EXACT = 5;
  const closeMenu = () => menu.classList.remove('open');
  const hintTarget = () => {
    const rest = items.filter((i) => i.target && !i.found);
    if (hinted && !hinted.found) return hinted;
    hinted = rest[Math.floor(Math.random() * rest.length)] || null;
    return hinted;
  };
  const lightArea = (it) => {
    const dx = (Math.random() - 0.5) * 70, dy = (Math.random() - 0.5) * 70;
    spot.style.setProperty('--lx', `${it.spot.x * W + dx}px`);
    spot.style.setProperty('--ly', `${it.spot.y * W + dy}px`);
    spot.classList.remove('on'); void spot.offsetWidth; spot.classList.add('on');
  };
  const option = (icon, label, cost, fn) => {
    const ok = balance(p) >= cost;
    const b = el('button', { class: 'hint-opt', disabled: !ok }, el('span', { class: 'hint-ico' }, icon),
      el('span', { class: 'hint-txt' }, label, el('small', {}, ok ? `${cost} koban` : `needs ${cost} koban`)));
    b.onclick = () => {
      const it = hintTarget();
      if (!it || !spend(p, cost)) return;
      s.spent();
      A.clink();
      closeMenu();
      fn(it);
    };
    return b;
  };
  hintBtn.onclick = () => {
    if (menu.classList.contains('open')) { closeMenu(); return; }
    hintBtn.classList.remove('nudge');
    menu.replaceChildren(
      el('div', { class: 'hint-head' }, 'Stuck? You have ', el('b', {}, String(balance(p))), ' koban'),
      option('🏮', 'Light up the area', AREA, (it) => { lightArea(it); A.chime(0); }),
      option('🔍', 'Show me exactly', EXACT, (it) => { it.el.classList.add('reveal'); A.chime(1); }));
    menu.classList.add('open');
  };
  const nudge = setInterval(() => { if (performance.now() - lastFind > 40000) hintBtn.classList.add('nudge'); }, 5000);
  try {
    await new Promise((done) => {
      items.forEach((it) => it.el.addEventListener('click', async () => {
        if (it.found || s.exited) return;
        if (it.target) {
          it.found = true;
          lastFind = performance.now();
          const shown = it.el.classList.contains('reveal');
          it.el.classList.remove('reveal');
          it.el.classList.add('found');
          hintBtn.classList.remove('nudge');
          if (shown) s.practise(it.h); else s.correct(it.h);    // a shown one doesn't earn koban back
          record(p, it.h, 'read', true, 0.06);
          A.sayKana(it.h, { interrupt: true });
          const chip = chips.find((c) => c.h === it.h);
          const dot = [...chip.dots.children].find((d) => !d.classList.contains('on'));
          dot && dot.classList.add('on');
          if (![...chip.dots.children].some((d) => !d.classList.contains('on'))) chip.c.classList.add('done');
          // Done ones move to the end of the list, so what's left is always in view.
          if (chip.c.classList.contains('done')) chip.c.parentNode.append(chip.c);
          if (targets.length > 6) findLabel.textContent = `Find · ${left - 1} left`;
          if (--left === 0) done();
        } else {
          // A look-alike: say what it is. The first time counts as a slip.
          if (!missed.has(it)) { missed.add(it); s.miss(null); s.mixup(targets.find((t) => lookalikesOf(t).includes(it.h)), it.h); }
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
