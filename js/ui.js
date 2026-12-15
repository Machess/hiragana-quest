// Small DOM helpers, the Mochi mascot, trophies, celebrations.
import { settings } from './store.js';
import { palette, hatLayer, heldLayer, reactionOf, celebrationOf, costumeOf } from './wardrobe.js';
import { LINES } from './lines.js';

// Speech-bubble content for one of Mochi's lines: the Japanese she says, then the English.
// rest: English to show instead of the line's own (e.g. a longer instruction).
export function said(id, rest = null) {
  const L = LINES[id] || { ja: '', en: '' };
  return [el('span', { class: 'said-ja kana' }, L.ja), el('span', { class: 'said-en' }, rest ?? L.en)];
}

export function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) e.style.setProperty(sk, sv); else e.style[sk] = sv;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return e;
}
// A word as one span per character, the ones the child hasn't met yet dimmed.
export const dimUnknown = (text, known) => [...text].map((c) => (c === ' ' ? ' ' : el('span', { class: known(c) ? '' : 'dim' }, c)));

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Pop-ups, toasts and petals live in #overlay, inside the scaled 1280x800 stage.
export const overlay = () => document.getElementById('overlay') || document.body;

// Keep the screen awake during play (Chrome on Android supports this).
let wakeLock = null;
let wantWake = false;
export async function keepAwake(on) {
  wantWake = on;
  try {
    if (on && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch (e) { /* not allowed here; that's fine */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wantWake) keepAwake(true);
});
export const reduced = () =>
  settings().reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Tap handler that responds on pointerdown (snappier on tablets) but ignores scroll drags.
export function onTap(node, fn) {
  node.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    fn(e);
  });
  return node;
}

// ---------- Mochi, the mascot (original character: a round rice-cake bunny) ----------
// Mochi wears the current player's look (colour, hat, held item) everywhere.
let LOOK = null;
export function setLook(look) { LOOK = look || null; }

// Costume pieces (viewBox 0 0 120 120). back: behind the body; front: on top of it.
const NINJA = { body: '#2c3a5c', line: '#1d2742', ear: '#1d2742' };
const COSTUME = {
  'k-ninja': {
    front: (pal) => `<path d="M40 80 L60 98 L80 80" stroke="#3d4f78" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="23" y="46" width="74" height="24" rx="12" fill="${pal.eyeBand}"/>
      <rect x="22" y="39" width="76" height="7" rx="3.5" fill="#e4572e"/>
      <g class="nj-tails"><path d="M96 42 Q108 36 116 40 Q108 42 98 46 Z" fill="#e4572e"/><path d="M96 44 Q106 50 112 58 Q104 54 96 47 Z" fill="#c94458"/></g>`,
  },
  'k-samurai': {
    back: () => `<g><path d="M98 112 L114 42" stroke="#a8774a" stroke-width="6" stroke-linecap="round"/><ellipse cx="102" cy="96" rx="7" ry="3" fill="#3b3355" transform="rotate(-16 102 96)"/></g>`,
    front: () => `<path d="M24 92 C40 86 80 86 96 92 L96 100 C80 108 40 108 24 100 Z" fill="#3f5f9e"/>
      <path d="M26 97 C42 92 78 92 94 97" stroke="#e8b923" stroke-width="1.6" fill="none"/>
      <g fill="#c94458" stroke="#8f2a3c" stroke-width="1.2"><rect x="9" y="72" width="16" height="24" rx="3" transform="rotate(12 17 84)"/><rect x="95" y="72" width="16" height="24" rx="3" transform="rotate(-12 103 84)"/></g>
      <path d="M11 80 h14 M11 87 h14 M96 80 h14 M96 87 h14" stroke="#e8b923" stroke-width="1.4"/>
      <ellipse cx="60" cy="33" rx="8" ry="4.5" fill="#2b2a35"/><path d="M52 33 q-6 -6 -2 -10 q4 3 6 8" fill="#2b2a35"/><rect x="57" y="31" width="6" height="3" fill="#fff"/>
      <path d="M36 47 l13 -2 M71 45 l13 2" stroke="#2b2a35" stroke-width="3.2" stroke-linecap="round"/>`,
  },
  'k-chef': {
    front: () => `<path d="M18 90 C30 82 90 82 102 90 C102 104 86 110 60 110 C34 110 18 104 18 90 Z" fill="#fff" stroke="#d8d2c6" stroke-width="2"/>
      <path d="M44 84 L60 100 L76 84" stroke="#2b3a67" stroke-width="3" fill="none"/>
      <path d="M26 44 Q60 32 94 44 L95 50 Q60 38 25 50 Z" fill="#fff" stroke="#cfc8bb" stroke-width="1.2"/>
      <path d="M36 41 l4 6 M48 38 l4 6 M60 37 l4 6 M72 38 l4 6 M84 41 l4 6" stroke="#9cc8e8" stroke-width="1.6"/>
      <path d="M92 44 q8 -6 12 -1 q-5 3 -10 4 Z" fill="#fff" stroke="#cfc8bb" stroke-width="1.2"/>
      <g class="ch-board"><rect x="90" y="100" width="28" height="8" rx="2" fill="#c9a57a" stroke="#8c6a44" stroke-width="1"/>
        <g class="ch-knife"><rect x="113" y="91" width="4" height="9" rx="1" fill="#6b4a2f"/><path d="M113 92 L97 96 Q95 99 98 99 L113 97 Z" fill="#dfe6ee" stroke="#9aa3b2" stroke-width=".8"/></g></g>
      <g class="ch-nigiri"><ellipse cx="104" cy="70" rx="10" ry="6" fill="#fff" stroke="#d8d2c6" stroke-width="1"/><path d="M94 68 Q104 58 114 68 Q104 64 94 68 Z" fill="#f28c6a"/></g>`,
  },
};

export function mochiSVG(mood = 'idle', look = LOOK) {
  const costume = costumeOf(look);
  const C = COSTUME[costume] || {};
  const pal = costume === 'k-ninja' ? { ...palette(look), ...NINJA, eyeBand: palette(look).body } : palette(look);
  if (costume === 'k-samurai' && mood === 'idle') mood = 'calm';   // the samurai meditates
  const ink = '#3b3355';
  const eyes = mood === 'calm'
    ? `<path d="M38 59 q6 4 12 0 M70 59 q6 4 12 0" stroke="${ink}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
    : mood === 'sleepy'
    ? `<path d="M38 58 q6 5 12 0 M70 58 q6 5 12 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
    : mood === 'happy'
      ? `<path d="M38 60 q6 -8 12 0 M70 60 q6 -8 12 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : mood === 'wink'
        ? `<path d="M38 60 q6 -8 12 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
           <ellipse cx="76" cy="58" rx="4.6" ry="6" fill="${ink}"/><circle cx="77.6" cy="55.6" r="1.6" fill="#fff"/>`
        : mood === 'stars'
          ? ['44', '76'].map((x) => `<path transform="translate(${x} 58)" d="M0 -8 L2.2 -2.4 L8 -2.4 L3.4 1.2 L5 7 L0 3.6 L-5 7 L-3.4 1.2 L-8 -2.4 L-2.2 -2.4 Z" fill="#e8b923" stroke="${ink}" stroke-width="1"/>`).join('')
          : `<ellipse cx="44" cy="58" rx="4.6" ry="6" fill="${ink}"/><ellipse cx="76" cy="58" rx="4.6" ry="6" fill="${ink}"/>` +
            '<circle cx="45.6" cy="55.6" r="1.6" fill="#fff"/><circle cx="77.6" cy="55.6" r="1.6" fill="#fff"/>';
  const mouth = mood === 'happy' || mood === 'stars' || mood === 'wink'
    ? '<path d="M53 70 q7 9 14 0 z" fill="#c8506a"/>'
    : `<path d="M54 70 q6 5 12 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const hat = hatLayer(look);
  return `<svg viewBox="0 0 120 120" class="mochi-svg" aria-hidden="true">
    <ellipse cx="60" cy="112" rx="34" ry="5" fill="#000" opacity=".08"/>
    ${C.back ? C.back(pal) : ''}
    <g class="mochi-ears">
      <path d="M36 44 C26 10 34 2 42 6 C50 10 52 30 50 44 Z" fill="${pal.body}" stroke="${pal.line}" stroke-width="2"/>
      <path d="M40 38 C34 18 38 12 42 13 C46 15 47 28 46 38 Z" fill="${pal.ear}"/>
      <path d="M84 44 C94 10 86 2 78 6 C70 10 68 30 70 44 Z" fill="${pal.body}" stroke="${pal.line}" stroke-width="2"/>
      <path d="M80 38 C86 18 82 12 78 13 C74 15 73 28 74 38 Z" fill="${pal.ear}"/>
    </g>
    <path d="M14 82 C14 50 34 36 60 36 C86 36 106 50 106 82 C106 104 86 110 60 110 C34 110 14 104 14 82 Z" fill="${pal.body}" stroke="${pal.line}" stroke-width="2.5"/>
    ${costume === 'k-ninja' ? C.front(pal) : `<ellipse cx="32" cy="72" rx="8" ry="5" fill="${pal.cheek}" opacity=".75"/>
    <ellipse cx="88" cy="72" rx="8" ry="5" fill="${pal.cheek}" opacity=".75"/>`}
    ${eyes}${costume === 'k-ninja' ? '' : mouth}
    ${costume || /h-(straw|knit|detective|kabuto)/.test(hat) ? '' : `<path d="M52 40 q8 -8 16 0" stroke="#7fb069" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="34" r="4.5" fill="#7fb069"/>`}
    ${costume && costume !== 'k-ninja' ? C.front(pal) : ''}
    ${hat}${heldLayer(look)}
    ${mood === 'sleepy' ? '<text x="92" y="30" font-size="16" fill="#8a8fb3" font-family="sans-serif">z</text><text x="102" y="18" font-size="12" fill="#8a8fb3" font-family="sans-serif">z</text>' : ''}
  </svg>`;
}

// Combined sounds (きゃ, しゅ …) are two characters wide. Anything on screen whose whole text
// is one of them gets the class 'yoon', so tiles and cards can draw it a little narrower.
const YOON = /^[\u3041-\u3096][ゃゅょ]$/;
// Places where two characters read fine at the normal size (sentences, words, labels).
const YOON_KEEP = '.bubble, .meet-word, .pw-word, .cc-word, .find-chip, .hide-spot, .chart-tab, .said-ja, .dojo-sel, .adv-preview, .restore-modal, .hint-menu, .member-label, .word-card, .sentence-line, .check-kana, .tsu-card, .place-label, .toast, .chart-head, .row-dot, .unit-kana, .ceremony-shelf, .shelf';
function fitYoon(e) {
  const on = e.childElementCount === 0 && YOON.test(e.textContent) && !e.closest(YOON_KEEP);
  if (on && !e.dataset.yoonFs) {
    const fs = parseFloat(getComputedStyle(e).fontSize) || 0;
    if (!fs) return;
    e.dataset.yoonFs = fs;
    e.style.fontSize = `${Math.round(fs * 0.6)}px`;      // two characters in the space of one
    e.classList.add('yoon');
  } else if (!on && e.dataset.yoonFs) {
    e.style.fontSize = ''; delete e.dataset.yoonFs; e.classList.remove('yoon');
  }
}
export function watchYoon(root) {
  const mark = (n) => {
    if (n.nodeType !== 1 || !n.isConnected) return;
    fitYoon(n);
    n.querySelectorAll('*').forEach((e) => { if (e.childElementCount === 0 && (YOON.test(e.textContent) || e.dataset.yoonFs)) fitYoon(e); });
  };
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') { const e = m.target.parentElement; if (e) fitYoon(e); }
      else { m.addedNodes.forEach(mark); if (m.target.nodeType === 1 && m.target.childElementCount === 0) fitYoon(m.target); }
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
  mark(root);
}

// A puff of smoke (four soft circles that grow and fade).
function smoke() {
  return el('span', { class: 'smoke' }, ...[[-22, 10], [20, 6], [0, -14], [-6, 22]].map(([x, y], i) =>
    el('i', { style: { '--x': `${x}%`, '--y': `${y}%`, animationDelay: `${i * 0.06}s` } })));
}

// mochi(mood, size, look?) — look defaults to the current player's.
export function mochi(mood = 'idle', size = 'md', look) {
  const m = el('div', { class: `mochi mochi-${size} mood-${mood}` });
  let current = mood;
  const lk = () => (look === undefined ? LOOK : look);
  const draw = (md) => {
    const k = costumeOf(lk());
    m.className = `mochi mochi-${size} mood-${md}${k ? ` ${k}` : ''}${reduced() ? ' still' : ''}`;
    m.innerHTML = mochiSVG(md, lk());
  };
  draw(mood);
  // Costume entrances: the ninja appears out of smoke, the chef rolls in, the samurai is simply there.
  const k0 = costumeOf(lk());
  if (k0 && size !== 'sm' && size !== 'card' && !reduced()) {
    m.classList.add('enter');
    if (k0 === 'k-ninja') m.append(smoke());
    setTimeout(() => { m.classList.remove('enter'); m.querySelectorAll('.smoke').forEach((x) => x.remove()); }, 1400);
  }
  m.setMood = (md) => { current = md; draw(md); };
  m.setLook = (l) => { look = l; draw(current); };
  // The player's chosen reaction (default: a happy hop).
  m.react = (forced) => {
    if (reduced()) return;
    const k = !forced && costumeOf(lk());
    if (k) {
      // The costume's own move: vanish in smoke and pop back / a calm nod / hold up a nigiri.
      const cls = { 'k-ninja': 'vanish', 'k-samurai': 'nod', 'k-chef': 'serve' }[k];
      ['vanish', 'nod', 'serve'].forEach((c) => m.classList.remove(c));
      void m.offsetWidth;
      m.classList.add(cls);
      if (k === 'k-ninja') { const sm = smoke(); m.append(sm); setTimeout(() => sm.remove(), 1400); }
      setTimeout(() => m.classList.remove(cls), 1700);
      return;
    }
    const r = forced || reactionOf(lk());
    const anim = { 'r-hop': 'hop', 'r-jump': 'jump', 'r-jiggle': 'jiggle', 'r-spin': 'spin', 'r-bow': 'bow', 'r-wink': 'hop', 'r-sparkle': 'hop' }[r] || 'hop';
    ['hop', 'jump', 'jiggle', 'spin', 'bow'].forEach((c) => m.classList.remove(c));
    void m.offsetWidth;
    m.classList.add(anim);
    if (r === 'r-wink' || r === 'r-sparkle') {
      const back = current;
      draw(r === 'r-wink' ? 'wink' : 'stars');
      if (r === 'r-sparkle') {
        for (let i = 0; i < 5; i++) {
          const sp = el('span', { class: 'sparkle', style: { left: `${10 + Math.random() * 80}%`, top: `${Math.random() * 60}%`, animationDelay: `${i * 0.12}s` } }, '✦');
          m.append(sp);
          setTimeout(() => sp.remove(), 1400);
        }
      }
      setTimeout(() => { if (m.isConnected) draw(back); }, 1300);
    }
  };
  m.hop = () => m.react();
  return m;
}

// ---------- Trophies ----------
const METALS = {
  0: { a: '#d9d4c7', b: '#c4bfb2', name: 'locked' },
  1: { a: '#e3a46b', b: '#a8642f', name: 'bronze' },
  2: { a: '#eef1f6', b: '#9aa3b2', name: 'silver' },
  3: { a: '#ffe08a', b: '#d39b14', name: 'gold' },
};
export function trophySVG(h, level, id = Math.random().toString(36).slice(2, 7), met = false) {
  const m = METALS[level];
  const g = `tg${id}`;
  const locked = level === 0;
  return `<svg viewBox="0 0 100 120" class="trophy-svg lvl-${level}" role="img" aria-label="${m.name} trophy ${locked ? '' : h}">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.a}"/><stop offset="1" stop-color="${m.b}"/></linearGradient></defs>
    <path d="M22 18 C6 18 6 46 28 50" fill="none" stroke="url(#${g})" stroke-width="6"/>
    <path d="M78 18 C94 18 94 46 72 50" fill="none" stroke="url(#${g})" stroke-width="6"/>
    <path d="M20 10 H80 V30 C80 56 66 68 50 68 C34 68 20 56 20 30 Z" fill="url(#${g})"/>
    <rect x="44" y="66" width="12" height="16" fill="url(#${g})"/>
    <rect x="28" y="82" width="44" height="10" rx="3" fill="url(#${g})"/>
    <rect x="22" y="92" width="56" height="16" rx="4" fill="${locked ? '#cfc9bb' : '#5b4a3a'}"/>
    ${locked && met
      ? `<text x="50" y="${h.length > 1 ? 46 : 49}" text-anchor="middle" font-size="${h.length > 1 ? 21 : 32}" fill="#fffaf0" opacity=".9" font-family="Klee One, serif" font-weight="600">${h}</text>`
      : locked
      ? '<text x="50" y="47" text-anchor="middle" font-size="26" fill="#f5f1e8" font-family="M PLUS Rounded 1c, sans-serif">?</text>'
      : `<text x="50" y="49" text-anchor="middle" font-size="32" fill="${level === 2 ? '#4a5266' : '#fffaf0'}" font-family="Klee One, serif" font-weight="600">${h}</text>`}
  </svg>`;
}
// Big lantern trophy for a whole completed row.
// A row's lantern. stage: 0 not started · 1 bronze (all met) · 2 silver (all heard & read) ·
// 3 gold, lit (row challenge passed). true/false still work (gold / not started).
export function lanternSVG(label, stage) {
  const st = stage === true ? 3 : stage === false ? 0 : (stage || 0);
  const lit = st === 3;
  const body = ['#ddd6c6', '#e7c29a', '#cfd8e4', '#e4572e'][st];
  const rib = ['#cbc3b1', '#c99c6c', '#aab6c6', '#b8401f'][st];
  const cap = st ? '#3b3355' : '#bdb6a6';
  const txt = st === 3 ? '#fff8e8' : st ? '#3b3355' : '#f3eee3';
  return `<svg viewBox="0 0 100 130" class="lantern-svg stage-${st} ${lit ? 'lit' : ''}" role="img" aria-label="row trophy ${label}">
    <rect x="34" y="4" width="32" height="10" rx="3" fill="${cap}"/>
    <ellipse cx="50" cy="66" rx="40" ry="50" fill="${body}"/>
    ${[30, 46, 62, 78, 94].map((y) => `<path d="M12 ${y} Q50 ${y + 6} 88 ${y}" stroke="${rib}" stroke-width="2" fill="none"/>`).join('')}
    <rect x="34" y="114" width="32" height="10" rx="3" fill="${cap}"/>
    <text x="50" y="${label.length > 1 ? 76 : 80}" text-anchor="middle" font-size="${label.length > 1 ? 27 : 40}" fill="${txt}" font-family="Klee One, serif" font-weight="600">${label}</text>
  </svg>`;
}

// ---------- Celebrations (short, soft, no flashing) ----------
export function petals(count = 14, style = null) {
  if (reduced()) count = Math.min(count, 4);
  const kind = style || celebrationOf(LOOK);
  const layer = el('div', { class: 'petal-layer' });
  for (let i = 0; i < count; i++) {
    const p = el('div', { class: `petal ${kind}` });
    p.style.left = Math.random() * 1280 + 'px';
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 2 + Math.random() * 1.2 + 's';
    p.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
    p.style.setProperty('--spin', (Math.random() * 360 + 180) + 'deg');
    if (kind === 'e-cranes') p.style.setProperty('--c', ['#f6b7c4', '#9cc8e8', '#ffe08a', '#b9dca0'][i % 4]);
    layer.append(p);
  }
  overlay().append(layer);
  setTimeout(() => layer.remove(), 4000);
}

export function toast(content, ms = 1800) {
  const t = el('div', { class: 'toast' }, content);
  overlay().append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  const close = () => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); };
  if (ms) setTimeout(close, ms);
  return close;
}

// Parent gate: the button must be held for `ms` milliseconds.
export function holdButton(label, ms, onDone, cls = '') {
  const b = el('button', { class: `hold-btn ${cls}`, type: 'button' },
    el('span', { class: 'hold-fill' }), el('span', { class: 'hold-label' }, label));
  let timer = null;
  const fill = b.querySelector('.hold-fill');
  const start = (e) => {
    e.preventDefault();
    fill.style.transition = `transform ${ms}ms linear`;
    fill.style.transform = 'scaleX(1)';
    timer = setTimeout(() => { cancel(); onDone(); }, ms);
  };
  const cancel = () => {
    clearTimeout(timer);
    fill.style.transition = 'transform .2s';
    fill.style.transform = 'scaleX(0)';
  };
  b.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, cancel));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}

// A koban: an old oval gold coin, Mochi's currency.
export function kobanSVG(cls = '') {
  return `<svg viewBox="0 0 40 52" class="koban ${cls}" aria-hidden="true">
    <ellipse cx="20" cy="26" rx="18" ry="24" fill="#f3cf4a" stroke="#c99512" stroke-width="2.5"/>
    <ellipse cx="20" cy="26" rx="12.5" ry="18" fill="none" stroke="#e0b52a" stroke-width="1.5"/>
    ${[13, 18, 23, 28, 33, 38].map((y) => `<path d="M12 ${y} H28" stroke="#d9a91c" stroke-width="1.3"/>`).join('')}
    <ellipse cx="14" cy="16" rx="3" ry="5" fill="#fff" opacity=".5"/>
  </svg>`;
}
export function kobanPill(n, cls = '') {
  return el('span', { class: `koban-pill ${cls}` }, el('span', { html: kobanSVG() }), el('b', {}, String(n)));
}

export function speakerIcon() {
  return '<svg viewBox="0 0 24 24" class="ico"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
}
export function icon(name) {
  const I = {
    back: '<path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="currentColor"/>',
    bulb: '<path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3zM9.5 19h5v2h-5z" fill="currentColor"/>',
    undo: '<path d="M9 7H4V2M4.5 7A8.5 8.5 0 1 1 6 17" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    gear: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.4 5l-1.9-.3a6.9 6.9 0 0 1-.8 1.9l1.1 1.6-1.6 1.6-1.6-1.1a6.9 6.9 0 0 1-1.9.8l-.3 1.9h-2.3l-.3-1.9a6.9 6.9 0 0 1-1.9-.8l-1.6 1.1-1.6-1.6 1.1-1.6a6.9 6.9 0 0 1-.8-1.9L3.6 13.5v-2.3l1.9-.3c.2-.7.4-1.3.8-1.9L5.2 7.4 6.8 5.8l1.6 1.1c.6-.4 1.2-.6 1.9-.8l.3-1.9h2.3l.3 1.9c.7.2 1.3.4 1.9.8l1.6-1.1 1.6 1.6-1.1 1.6c.4.6.6 1.2.8 1.9l1.9.3z" fill="currentColor"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  };
  return `<svg viewBox="0 0 24 24" class="ico">${I[name] || ''}</svg>`;
}
