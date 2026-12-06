// Mochi's room (へや): furniture and things for the room, bought with koban. Each thing has its
// own place in the room; a new thing for the same place swaps in (the old one stays owned).
// Tapping a thing in the room says its name. The hanging scroll shows the child's best hiragana.
import { el, mochi, petals, onTap, kobanPill, overlay, said, toast } from './ui.js';
import * as A from './audio.js';
import * as S from './store.js';
import * as W from './wardrobe.js';
import { introduced, mastery } from './learn.js';

// Places in the room. Room drawing is 760×620.
export const SLOTS = ['window', 'wall', 'hang', 'plant', 'bed', 'table', 'shelf', 'pet', 'cushion'];

const wood = '#9c6b45', woodD = '#7a5233', ink = '#3b3355';
// box: the part of the room the shop picture shows. draw(ctx): the SVG (room coordinates).
export const THINGS = [
  // ---- window ----
  { id: 'r-moon', slot: 'window', name: 'まるまど', en: 'round moon window', price: 80, box: [270, 60, 220, 220], draw: () => `
    <circle cx="380" cy="170" r="96" fill="#2b3a67"/>
    <circle cx="420" cy="140" r="26" fill="#fff6d0"/><circle cx="430" cy="134" r="22" fill="#2b3a67"/>
    ${[[330, 120], [350, 210], [300, 170], [400, 230], [450, 190], [365, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff6d0"/>`).join('')}
    <path d="M300 250 q40 -40 80 -10 q40 -30 80 10 Z" fill="#1d2748"/>
    <circle cx="380" cy="170" r="100" fill="none" stroke="${wood}" stroke-width="14"/>` },
  { id: 'r-sakura', slot: 'window', name: 'さくら', en: 'cherry blossom view', price: 70, box: [262, 62, 236, 216], draw: () => `
    <rect x="272" y="72" width="216" height="196" fill="#cfe6f2"/>
    <path d="M272 120 C320 130 360 110 420 150 S470 190 488 185" stroke="${woodD}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M360 118 q20 30 10 60" stroke="${woodD}" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${[[300, 118], [330, 128], [352, 112], [372, 172], [395, 140], [420, 152], [445, 170], [470, 182], [318, 140], [430, 132]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="6" ry="9" cy="-7" fill="#f6b7c4" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#e57f98"/></g>`).join('')}
    <rect x="272" y="72" width="216" height="196" fill="none" stroke="${wood}" stroke-width="12"/>` },
  { id: 'r-fuji', slot: 'window', name: 'ふじさん', en: 'Mount Fuji view', price: 90, box: [262, 62, 236, 216], draw: () => `
    <rect x="272" y="72" width="216" height="196" fill="#fbe3c4"/>
    <circle cx="440" cy="118" r="20" fill="#e4572e"/>
    <path d="M272 268 L360 140 Q380 120 400 140 L488 268 Z" fill="#5a78a8"/>
    <path d="M343 165 L360 140 Q380 120 400 140 L417 165 l-12 -6 -12 8 -13 -8 -12 8 -12 -8 Z" fill="#fff"/>
    <path d="M272 240 q30 -14 60 0 t60 0 t60 0 t36 -4 V268 H272 Z" fill="#7fb069"/>
    <rect x="272" y="72" width="216" height="196" fill="none" stroke="${wood}" stroke-width="12"/>` },
  // ---- wall ----
  { id: 'r-scroll', slot: 'wall', name: 'かけじく', en: 'hanging scroll', price: 40, box: [60, 40, 140, 300], draw: (c) => `
    <path d="M130 40 L105 62 M130 40 L155 62" stroke="${woodD}" stroke-width="2"/>
    <rect x="96" y="60" width="68" height="10" rx="5" fill="${woodD}"/>
    <rect x="100" y="70" width="60" height="240" fill="#6b8f71"/><rect x="108" y="84" width="44" height="206" fill="#fbf5e6"/>
    <text x="130" y="210" text-anchor="middle" font-family="'Klee One', serif" font-weight="600" font-size="48" fill="${ink}">${c.best}</text>
    <circle cx="140" cy="270" r="6" fill="#d1503a" opacity=".85"/>
    <rect x="92" y="310" width="76" height="12" rx="6" fill="${woodD}"/>` },
  { id: 'r-sensu', slot: 'wall', name: 'せんす', en: 'folding fan', price: 50, box: [40, 90, 180, 150], draw: () => `
    <g transform="translate(130 210)">${Array.from({ length: 9 }, (_, i) => `<path d="M0 0 L${Math.round(100 * Math.cos(Math.PI * (1 + (i + 0.0) / 9)))} ${Math.round(100 * Math.sin(Math.PI * (1 + i / 9)))} A100 100 0 0 1 ${Math.round(100 * Math.cos(Math.PI * (1 + (i + 1) / 9)))} ${Math.round(100 * Math.sin(Math.PI * (1 + (i + 1) / 9)))} Z" fill="${i % 2 ? '#fbf5e6' : '#e4572e'}" stroke="${woodD}" stroke-width="1.5"/>`).join('')}
    <circle r="7" fill="${woodD}"/><circle cx="0" cy="-58" r="16" fill="#e8b923" opacity=".85"/></g>` },
  { id: 'r-kite', slot: 'wall', name: 'たこ', en: 'kite', price: 45, box: [50, 50, 160, 280], draw: () => `
    <path d="M130 70 L195 160 L130 250 L65 160 Z" fill="#fbf5e6" stroke="${woodD}" stroke-width="3"/>
    <path d="M130 70 L130 250 M65 160 L195 160" stroke="${woodD}" stroke-width="2"/>
    <circle cx="112" cy="145" r="9" fill="${ink}"/><circle cx="148" cy="145" r="9" fill="${ink}"/>
    <path d="M110 185 q20 18 40 0" stroke="#d1503a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M130 250 q-15 20 0 35 t0 35" stroke="#d1503a" stroke-width="3" fill="none"/>
    ${[268, 292, 316].map((y) => `<path d="M${y % 2 ? 122 : 126} ${y} l8 -6 l0 12 Z" fill="#e8b923"/>`).join('')}` },
  // ---- hanging from the beam ----
  { id: 'r-furin', slot: 'hang', name: 'ふうりん', en: 'wind chime', price: 35, box: [590, 20, 120, 220], anim: 'sway', draw: () => `
    <g class="rm-sway" style="transform-origin: 650px 26px">
    <path d="M650 26 V80" stroke="${ink}" stroke-width="1.5"/>
    <path d="M626 112 Q626 80 650 80 Q674 80 674 112 Z" fill="#bfe3ee" stroke="#6aa7bd" stroke-width="2" opacity=".95"/>
    <path d="M630 100 q10 -8 20 0 t20 0" stroke="#e4572e" stroke-width="3" fill="none"/>
    <path d="M650 112 V150" stroke="${ink}" stroke-width="1.5"/>
    <rect x="640" y="150" width="20" height="60" rx="2" fill="#f6b7c4"/>
    <text x="650" y="186" text-anchor="middle" font-family="'Klee One', serif" font-size="16" fill="${ink}">すず</text></g>` },
  { id: 'r-lantern', slot: 'hang', name: 'ちょうちん', en: 'paper lantern', price: 50, box: [590, 20, 120, 220], anim: 'sway', draw: () => `
    <g class="rm-sway" style="transform-origin: 650px 26px">
    <path d="M650 26 V62" stroke="${ink}" stroke-width="2"/>
    <rect x="628" y="62" width="44" height="12" rx="3" fill="#2b2b2b"/>
    <ellipse cx="650" cy="132" rx="44" ry="60" fill="#e4572e"/>
    ${[95, 115, 135, 155, 172].map((y) => `<path d="M${612 + Math.abs(y - 132) / 3} ${y} Q650 ${y + 6} ${688 - Math.abs(y - 132) / 3} ${y}" stroke="#b8401f" stroke-width="1.5" fill="none"/>`).join('')}
    <circle cx="650" cy="132" r="17" fill="#fbf5e6" opacity=".9"/>
    <rect x="628" y="190" width="44" height="12" rx="3" fill="#2b2b2b"/>
    <path d="M650 202 V222" stroke="#e8b923" stroke-width="5"/></g>` },
  // ---- plant ----
  { id: 'r-bonsai', slot: 'plant', name: 'ぼんさい', en: 'bonsai tree', price: 60, box: [20, 290, 150, 190], draw: () => `
    <path d="M40 440 h100 l-10 30 h-80 Z" fill="#5a6f8f"/><rect x="34" y="432" width="112" height="12" rx="3" fill="#47597a"/>
    <path d="M92 434 C88 410 70 400 78 378 S105 350 100 330" stroke="${woodD}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M84 392 Q60 388 50 372" stroke="${woodD}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="102" cy="322" rx="44" ry="22" fill="#5f8f4e"/><ellipse cx="52" cy="366" rx="30" ry="16" fill="#6b9e58"/><ellipse cx="128" cy="360" rx="26" ry="14" fill="#6b9e58"/>` },
  { id: 'r-bamboo', slot: 'plant', name: 'たけ', en: 'bamboo', price: 45, box: [20, 270, 150, 210], draw: () => `
    <path d="M45 430 h90 l-8 40 h-74 Z" fill="#c9a36b"/>
    ${[[70, 300], [92, 280], [114, 312]].map(([x, top]) => `<rect x="${x - 6}" y="${top}" width="12" height="${432 - top}" rx="5" fill="#7fb069"/>${[0, 1, 2, 3].map((k) => `<rect x="${x - 7}" y="${top + 30 + k * 34}" width="14" height="4" rx="2" fill="#5f8f4e"/>`).join('')}<path d="M${x + 4} ${top + 20} q26 -12 40 -2 q-20 6 -40 2 M${x - 4} ${top + 50} q-26 -12 -40 -2 q20 6 40 2" fill="#6b9e58"/>`).join('')}` },
  // ---- bed ----
  { id: 'r-futon', slot: 'bed', name: 'ふとん', en: 'futon bed', price: 90, box: [30, 460, 290, 150], draw: () => `
    <path d="M60 520 L280 520 L300 590 L40 590 Z" fill="#fbf5e6" stroke="#d6c9a8" stroke-width="2"/>
    <path d="M110 516 L282 516 L304 586 L96 586 Z" fill="#f2a7b6"/>
    ${[0, 1, 2, 3].map((k) => `<circle cx="${140 + k * 42}" cy="${540 + (k % 2) * 22}" r="9" fill="#fbf5e6" opacity=".8"/>`).join('')}
    <path d="M110 516 L282 516 L286 530 L106 530 Z" fill="#e88da0"/>
    <rect x="58" y="506" width="56" height="26" rx="12" fill="#cfe0e3" stroke="#9fbfc8" stroke-width="2"/>` },
  // ---- table ----
  { id: 'r-chabudai', slot: 'table', name: 'ちゃぶだい', en: 'low tea table', price: 70, box: [300, 400, 200, 140], draw: () => `
    <rect x="336" y="486" width="10" height="34" fill="${woodD}"/><rect x="414" y="486" width="10" height="34" fill="${woodD}"/>
    <ellipse cx="380" cy="486" rx="78" ry="22" fill="${wood}"/><ellipse cx="380" cy="480" rx="78" ry="22" fill="#b98457"/>
    <path d="M352 474 q0 -26 22 -26 q22 0 22 26 Z" fill="#6b8f71"/><path d="M396 462 q14 -4 16 -12" stroke="#6b8f71" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="368" y="442" width="12" height="7" rx="3" fill="#4d6b52"/>
    <path d="M410 470 h20 l-3 12 h-14 Z" fill="#fbf5e6" stroke="#9c8f73"/><path d="M332 472 h18 l-3 11 h-12 Z" fill="#fbf5e6" stroke="#9c8f73"/>` },
  { id: 'r-kotatsu', slot: 'table', name: 'こたつ', en: 'kotatsu (warm table)', price: 120, box: [290, 390, 220, 150], draw: () => `
    <path d="M300 466 Q300 520 320 528 L440 528 Q460 520 460 466 Z" fill="#d1503a"/>
    ${[320, 350, 380, 410, 440].map((x) => `<path d="M${x} 470 q6 30 0 56" stroke="#b8401f" stroke-width="2" fill="none"/>`).join('')}
    <rect x="294" y="452" width="172" height="18" rx="4" fill="#b98457"/>
    ${[[350, 444], [368, 446], [359, 434]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#f39c33"/><circle cx="${x + 2}" cy="${y - 8}" r="2" fill="#5f8f4e"/>`).join('')}
    <ellipse cx="420" cy="448" rx="18" ry="5" fill="#fbf5e6"/>` },
  // ---- shelf (a little chest of drawers, with something on top) ----
  { id: 'r-daruma', slot: 'shelf', name: 'だるま', en: 'daruma doll', price: 50, box: [610, 290, 140, 120], top: true, draw: () => `
    <ellipse cx="680" cy="356" rx="34" ry="38" fill="#d1503a"/>
    <ellipse cx="680" cy="352" rx="20" ry="17" fill="#fbe7d0"/>
    <circle cx="672" cy="350" r="5" fill="${ink}"/><circle cx="688" cy="350" r="5" fill="#fff" stroke="${ink}" stroke-width="1.5"/>
    <path d="M664 340 q8 -6 14 0 M682 340 q8 -6 14 0" stroke="${ink}" stroke-width="2.5" fill="none"/>
    <path d="M664 378 q16 10 32 0" stroke="#e8b923" stroke-width="4" fill="none"/>` },
  { id: 'r-maneki', slot: 'shelf', name: 'まねきねこ', en: 'lucky beckoning cat', price: 70, box: [610, 270, 140, 140], top: true, draw: () => `
    <ellipse cx="680" cy="366" rx="30" ry="28" fill="#fffdf6" stroke="#cfc6b0" stroke-width="2"/>
    <circle cx="680" cy="322" r="26" fill="#fffdf6" stroke="#cfc6b0" stroke-width="2"/>
    <path d="M658 308 l4 -20 l14 12 Z M702 308 l-4 -20 l-14 12 Z" fill="#fffdf6" stroke="#cfc6b0" stroke-width="2"/>
    <path d="M664 300 l-2 -8 l7 6 Z" fill="#f6b7c4"/>
    <path d="M670 322 q4 -4 8 0 M682 322 q4 -4 8 0" stroke="${ink}" stroke-width="2.5" fill="none"/>
    <path d="M676 332 q4 4 8 0" stroke="${ink}" stroke-width="2" fill="none"/>
    <path d="M656 346 h48" stroke="#d1503a" stroke-width="5"/><circle cx="680" cy="352" r="6" fill="#e8b923"/>
    <g class="rm-wave" style="transform-origin: 704px 330px"><ellipse cx="710" cy="316" rx="9" ry="14" fill="#fffdf6" stroke="#cfc6b0" stroke-width="2"/></g>
    <circle cx="694" cy="306" r="5" fill="#f2a24b" opacity=".9"/>` },
  { id: 'r-kokeshi', slot: 'shelf', name: 'こけし', en: 'kokeshi doll', price: 45, box: [620, 270, 120, 140], top: true, draw: () => `
    <path d="M664 394 h32 l-4 -64 h-24 Z" fill="#d1503a"/>
    ${[346, 364, 382].map((y) => `<path d="M666 ${y} q14 8 28 0" stroke="#e8b923" stroke-width="3" fill="none"/>`).join('')}
    <circle cx="680" cy="312" r="22" fill="#fbe7d0"/><path d="M658 308 q2 -24 22 -24 q20 0 22 24 q-10 -10 -22 -8 q-12 -2 -22 8 Z" fill="${ink}"/>
    <path d="M671 316 q3 -3 6 0 M683 316 q3 -3 6 0" stroke="${ink}" stroke-width="2" fill="none"/><circle cx="680" cy="324" r="2.4" fill="#d1503a"/>` },
  // ---- pet ----
  { id: 'r-kingyo', slot: 'pet', name: 'きんぎょ', en: 'goldfish bowl', price: 100, box: [600, 470, 150, 140], draw: () => `
    <ellipse cx="680" cy="598" rx="54" ry="8" fill="#000" opacity=".08"/>
    <path d="M640 505 h80 q30 30 18 70 q-10 22 -58 22 q-48 0 -58 -22 q-12 -40 18 -70 Z" fill="#cfe9f2" stroke="#8cc3d6" stroke-width="3" opacity=".95"/>
    <path d="M630 530 q50 -8 100 0 q4 30 -6 50 q-10 16 -44 16 q-34 0 -44 -16 q-10 -20 -6 -50 Z" fill="#9fd3e6" opacity=".7"/>
    <g class="rm-swim"><path d="M660 555 q12 -10 24 0 q-12 10 -24 0 Z M660 555 l-10 -7 v14 Z" fill="#f08a2c"/><circle cx="679" cy="553" r="1.6" fill="${ink}"/></g>
    <g class="rm-swim b"><path d="M700 575 q-10 -8 -20 0 q10 8 20 0 Z M700 575 l9 -6 v12 Z" fill="#e4572e"/></g>
    <path d="M652 590 q8 -14 0 -26 M712 590 q-8 -12 0 -22" stroke="#5f8f4e" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="636" y="500" width="88" height="8" rx="4" fill="#bfe3ee" stroke="#8cc3d6"/>` },
  // ---- Mochi's cushion ----
  { id: 'r-zabuton', slot: 'cushion', name: 'ざぶとん', en: 'floor cushion', price: 30, box: [470, 500, 170, 90], draw: () => `
    <path d="M488 548 Q492 528 520 526 L600 526 Q628 528 632 548 Q628 570 600 572 L520 572 Q492 570 488 548 Z" fill="#6c5ba8"/>
    <path d="M500 548 Q503 535 524 534 L596 534 Q617 535 620 548" stroke="#8a7bc6" stroke-width="3" fill="none"/>
    <circle cx="560" cy="549" r="5" fill="#e8b923"/>` },
];
export const thing = (id) => THINGS.find((x) => x.id === id);

function roomOf(p) {
  if (!p.room) p.room = { owned: [], placed: {} };
  return p.room;
}
// The hiragana the child knows best (for the scroll).
function bestKana(p) {
  const known = introduced(p);
  if (!known.length) return 'あ';
  return [...known].sort((a, b) => mastery(p, b) - mastery(p, a))[0];
}

function roomSVG(p, preview) {
  const r = roomOf(p);
  const c = { best: bestKana(p) };
  const placed = { ...r.placed };
  if (preview) placed[preview.slot] = preview.id;
  const layer = (slot) => {
    const id = placed[slot];
    if (!id) return slot === 'window' ? SHOJI : '';
    const t = thing(id);
    const ghost = preview && preview.id === id && !r.owned.includes(id);
    const chest = t.top ? CHEST : '';
    return `${chest}<g class="rm-thing ${ghost ? 'ghost' : ''}" data-id="${id}">${t.draw(c)}</g>`;
  };
  return `<svg viewBox="0 0 760 620" class="rm-svg" aria-hidden="true">
    <rect width="760" height="404" fill="#f4e8cf"/>
    <rect y="400" width="760" height="220" fill="#d8cc8a"/>
    <path d="M0 510 H760 M250 400 V510 M520 510 V620" stroke="#4f6b45" stroke-width="7"/>
    ${Array.from({ length: 30 }, (_, i) => `<path d="M0 ${404 + i * 7.4} H760" stroke="#c8bb78" stroke-width="1" opacity=".5"/>`).join('')}
    <rect width="760" height="26" fill="${woodD}"/><rect width="20" height="404" fill="${wood}"/><rect x="740" width="20" height="404" fill="${wood}"/>
    <rect y="386" width="760" height="18" fill="${wood}"/>
    ${['window', 'wall', 'hang', 'plant', 'shelf', 'bed', 'table', 'cushion', 'pet'].map(layer).join('')}
  </svg>`;
}
const SHOJI = `<g><rect x="272" y="72" width="216" height="196" fill="#fbf7ec"/>
  ${[315, 358, 401, 444].map((x) => `<path d="M${x} 72 V268" stroke="#c9a77f" stroke-width="3"/>`).join('')}
  ${[121, 170, 219].map((y) => `<path d="M272 ${y} H488" stroke="#c9a77f" stroke-width="3"/>`).join('')}
  <rect x="272" y="72" width="216" height="196" fill="none" stroke="${wood}" stroke-width="12"/></g>`;
const CHEST = `<g><rect x="620" y="392" width="120" height="80" rx="4" fill="${wood}"/>
  <rect x="628" y="400" width="104" height="30" rx="2" fill="#b98457"/><rect x="628" y="436" width="104" height="30" rx="2" fill="#b98457"/>
  <circle cx="680" cy="415" r="4" fill="#3b2a1a"/><circle cx="680" cy="451" r="4" fill="#3b2a1a"/></g>`;

// ---------------- The screen ----------------
// ctx: { profile, screen, backBtn, onBack, dress(), known(h) }
export function showRoom(ctx) {
  const p = ctx.profile;
  const r = roomOf(p);
  let sel = null;                       // a thing tapped in the shop
  const view = el('div', { class: 'rm-view' });
  if (S.settings().reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) view.classList.add('reduced');
  const m = mochi('happy', 'md', W.lookOf(p));
  m.classList.add('rm-mochi');
  const grid = el('div', { class: 'rm-grid' });
  const bar = el('div', { class: 'rm-bar' });
  const purse = kobanPill(W.balance(p), 'big');
  const nameOf = (t) => el('span', { class: 'kana rm-kana' }, ...[...t.name].map((c) => el('span', { class: ctx.known(c) ? '' : 'dim' }, c)));
  const sayName = (t) => A.play(`audio/room/${t.id}.mp3`, { interrupt: true });

  function drawRoom() {
    const preview = sel && !r.owned.includes(sel.id) ? sel : null;
    view.innerHTML = roomSVG(p, preview);
    view.append(m);
    view.querySelectorAll('.rm-thing').forEach((g) => onTap(g, () => {
      const t = thing(g.dataset.id);
      g.classList.remove('boing'); void g.getBBox(); g.classList.add('boing');
      sayName(t);
      sel = t; renderShop(false);
    }));
  }
  function renderBar() {
    if (!sel) { bar.replaceChildren(el('p', { class: 'hint-text' }, 'Tap something to see it in Mochi’s room.')); return; }
    const t = sel;
    const hear = el('button', { class: 'btn soft rm-hear', 'aria-label': 'Say it' }, '🔊');
    hear.onclick = () => sayName(t);
    const head = el('div', { class: 'rm-name' }, nameOf(t), hear, el('span', { class: 'rm-en' }, t.en));
    let act;
    if (r.owned.includes(t.id)) {
      const here = r.placed[t.slot] === t.id;
      act = el('button', { class: `btn ${here ? 'soft' : 'big'}` }, here ? 'Put it away' : 'Put it in the room');
      act.onclick = () => {
        if (here) delete r.placed[t.slot]; else r.placed[t.slot] = t.id;
        S.save();
        if (!here) { A.chime(0); m.react && m.react(); }
        refresh();
      };
    } else if (W.balance(p) >= t.price) {
      act = el('button', { class: 'btn big buy' }, 'Buy for ', kobanPill(t.price));
      act.onclick = () => confirmBuy(t);
    } else {
      act = el('div', { class: 'dr-need' },
        el('span', { class: 'wish-bar wide' }, el('i', { style: { transform: `scaleX(${W.balance(p) / t.price})` } })),
        el('span', {}, `${W.balance(p)} / ${t.price} koban · ${t.price - W.balance(p)} more to go`));
    }
    bar.replaceChildren(head, act);
  }
  function confirmBuy(t) {
    const box = el('div', { class: 'modal-back' }, el('div', { class: 'modal' },
      el('div', { class: 'rm-thumb big', html: thumb(p, t) }),
      el('p', { class: 'modal-text' }, 'Buy ', nameOf(t), ' for ', kobanPill(t.price), '?'),
      el('p', { class: 'small' }, `You'll have ${W.balance(p) - t.price} koban left.`),
      el('div', { class: 'row-btns' },
        el('button', { class: 'btn soft', onclick: () => box.remove() }, 'Not now'),
        el('button', { class: 'btn', onclick: () => {
          box.remove();
          if (r.owned.includes(t.id) || !W.spend(p, t.price)) return;
          r.owned.push(t.id);
          r.placed[t.slot] = t.id;
          S.save();
          A.clink(); A.chime(1); petals(14);
          m.react && m.react();
          A.say('kawaii', { interrupt: true }); toast(el('span', {}, ...said('kawaii')), 1600);
          refresh();
        } }, 'Buy!'))));
    overlay().append(box);
  }
  function renderShop(room = true) {
    grid.replaceChildren(...THINGS.map((t) => {
      const own = r.owned.includes(t.id), here = r.placed[t.slot] === t.id;
      const tag = here ? el('span', { class: 'tag on' }, '✓ In the room') : own ? el('span', { class: 'tag own' }, 'Yours') : el('span', { class: 'tag price' }, kobanPill(t.price));
      const b = el('button', { class: `rm-card ${sel === t ? 'sel' : ''} ${own ? '' : 'shop'}`, 'data-id': t.id },
        el('div', { class: 'rm-thumb', html: thumb(p, t) }), nameOf(t), tag);
      b.onclick = () => { sel = t; sayName(t); refresh(); };
      return b;
    }));
    renderBar();
    if (room) drawRoom();
  }
  function refresh() {
    purse.querySelector('b').textContent = W.balance(p);
    renderShop();
  }

  const dress = el('button', { class: 'btn soft rm-dress' }, '👘 Dressing Room');
  dress.onclick = ctx.dress;
  ctx.screen('room',
    el('div', { class: 'topline' }, ctx.backBtn(ctx.onBack), el('h2', {}, 'Mochi’s Room'), dress, purse),
    el('div', { class: 'rm-body' }, view, el('div', { class: 'rm-shop' }, grid, bar)));
  refresh();
  A.say('heya', { lead: 400 });
}

function thumb(p, t) {
  const c = { best: bestKana(p) };
  return `<svg viewBox="${t.box.join(' ')}" aria-hidden="true">${t.top ? CHEST : ''}${t.draw(c)}</svg>`;
}
