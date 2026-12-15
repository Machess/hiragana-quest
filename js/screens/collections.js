// Collections: trophies, stamps, the stamp rally, the gallery and the picture books.
import { el, dimUnknown, lanternSVG, onTap } from '../ui.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import * as L from '../learn.js';
import { ROW_CHARS, rowUnlocked, kana, isIntroduced } from '../learn.js';
import { SCENES } from '../games/scenes.js';
import * as J from '../journey.js';
import { BOOKS } from '../books.js';
import { readBook } from '../reader.js';
import { profile, screen, backBtn } from '../app.js';
import { showHome } from './home.js';
import { stampCard } from './adventure.js';
import { showCharCard } from './chart.js';


// ================= Trophy room =================
export function showTrophies() {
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
export function showGallery() {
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
export const COLL = [['trophies', '🏆 Trophies'], ['stamps', '🔴 Stamps'], ['rally', '🗾 Rally'], ['gallery', '🖼️ Gallery'], ['books', '📚 Books']];
export function collTabs(active) {
  return el('div', { class: 'tabs coll-tabs' }, ...COLL.map(([id, label]) => {
    const b = el('button', { class: `tab ${active === id ? 'on' : ''}` }, label);
    b.onclick = () => { if (active !== id) { A.tok(); showCollections(id); } };
    return b;
  }));
}
export function showCollections(tab = 'trophies') {
  if (tab === 'gallery') return showGallery();
  if (tab === 'books') return showBooks();
  if (tab === 'stamps' || tab === 'rally') return showStamps(tab === 'rally' ? 'rally' : 'card');
  return showTrophies();
}

export function showStamps(page = 'card') {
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
export function showBooks() {
  const p = profile;
  const covers = J.BOOK_ORDER.map((id) => {
    const bk = BOOKS[id], st = J.cityById(id);
    const open = J.bookOpen(p, id);
    const reads = (p.books && p.books[id] && p.books[id].reads) || 0;
    const c = el('button', { class: 'bk-cover' + (open ? '' : ' locked'), style: { '--c': J.inkOf(id) } },
      el('span', { class: 'bk-cover-pic' }, open ? bk.pages[0].pic : '🔒'),
      el('span', { class: 'bk-cover-title kana' }, ...dimUnknown(bk.title, (h) => open && (isIntroduced(p, h) || 'ゃゅょ'.includes(h)))),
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
export function openBook(id, back) {
  const view = (cls, ...c) => screen(`${cls} bk-screen`, el('div', { class: 'topline' }, backBtn(back)), ...c);
  readBook(profile, id, { view, again: true }).then(back);
}

// One stamp per city, like the station stamp rallies in Japan. Cities Mochi has already
// travelled through count as collected.
export function stampRally(p) {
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
