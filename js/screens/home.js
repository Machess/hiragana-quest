// Players, a new player, and the home screen.
import { el, dimUnknown, mochi, icon, holdButton, setLook, kobanPill, said } from '../ui.js';
import * as W from '../wardrobe.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import * as L from '../learn.js';
import { ROW_CHARS, introduced, rowUnlocked, rowComplete, STEPS, isIntroduced, charState, BASIC_ROWS } from '../learn.js';
import { dailyReview } from '../session.js';
import { showTown, townOpen, townReadyNow } from '../town/town.js';
import * as J from '../journey.js';
import * as B from '../bedtime.js';
import { app, profile, screen, backBtn, setProfile } from '../app.js';
import { runAdventure, showJourney, openRoom, showSleep } from './adventure.js';
import { showChart } from './chart.js';
import { showDojo } from './dojo.js';
import { showDressingRoom } from './dressing.js';
import { showCollections } from './collections.js';
import { showParent } from './grownups.js';

export const AVATARS = ['🦊', '🐼', '🐸', '🐱', '🐰', '🐻', '🐧', '🐯', '🐨', '🦉', '🐙', '🦄'];
export const COLORS = ['#e4572e', '#f3a712', '#7fb069', '#2a9d8f', '#5b7bd5', '#a26fc4'];

// ================= Profiles =================
export function showProfiles() {
  setProfile(null);
  setLook(null);
  const list = el('div', { class: 'profile-list' });
  for (const p of S.profiles()) {
    const t = el('button', { class: 'profile-tile', style: { '--c': p.color } },
      el('span', { class: 'avatar' }, p.avatar, mochi('happy', 'xs', W.lookOf(p))), el('span', { class: 'pname' }, p.name),
      el('span', { class: 'pmeta' }, `${introduced(p).length} hiragana`));
    t.addEventListener('click', () => { A.unlockAudio(); setProfile(p); A.setEchoProfile(p); setLook(W.lookOf(p)); S.setLastProfile(p.id); showHome(true); });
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

export function showNewProfile() {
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
    setProfile(S.createProfile(name.value, avatar, color)); A.setEchoProfile(profile);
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
export function rowStrip(p) {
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
export const townCtx = () => ({ profile, app, screen, backBtn, showHome });
export function townTile(p) {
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
export function adventurePreview(p) {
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
export function cityLine(p, arrive) {
  const c = J.currentCity(p);
  if (!c) return null;
  const sc = c.stop.scene && J.sceneOf(c.stop.scene) && J.sceneOpen(p, c.stop.scene) ? J.sceneOf(c.stop.scene) : null;
  const where = c.trip === 1 ? `Stop ${c.i + 1} of ${L.BASIC_ROWS}` : `🚄 Station ${c.i} of ${J.STATIONS.length - 1}`;
  const line = el('button', { class: 'adv-city', 'aria-label': 'Mochi’s Journey' },
    sc ? el('img', { src: sc.img, alt: '' }) : el('span', { class: 'adv-city-pic' }, c.trip === 2 ? '🚄' : '🗾'),
    el('span', { class: 'adv-city-name' }, el('span', {}, `📍 ${arrive ? 'Just arrived ' : ''}${/^Mount /.test(c.stop.en) ? (arrive ? 'at ' : 'At ') : (arrive ? 'in ' : 'In ')}`), el('b', {}, c.stop.en),
      el('span', { class: 'kana adv-city-kana' }, ...dimUnknown(c.stop.kana, (h) => isIntroduced(p, h) || 'ゃゅょ'.includes(h)))),
    el('span', { class: 'adv-city-where' }, where));
  line.onclick = () => showJourney();
  return line;
}

export function showHome(greet = false) {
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
export function pathStones(p, h, { compact = false, lit = null } = {}) {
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
