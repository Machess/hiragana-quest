// Mochi's Journey (たび): the Adventure happens on a trip across Japan.
// Trip 1: every basic row is learned in its own city (あ in Tokyo, か at Mt Fuji …). When the row
//   turns gold Mochi travels on (ticket, then the map), and the first Adventure in a new city is an
//   arrival day: a look around and a review, no new hiragana. The last row brings Mochi home to
//   Tokyo, where Mochi's Town opens.
// Trip 2: the extra marks path, by bullet train along one line west, two units per station.
// Where Mochi is, is worked out from the saved levels, so no progress ever needs converting.
import { el, dimUnknown, wait, petals, mochi } from './ui.js';
import * as A from './audio.js';
import * as S from './store.js';
import { BASIC_ROWS, ROW_CHARS, UNITS, rowComplete, rowUnits, currentUnit, nextUnit, unitLevel, basicDone, isIntroduced } from './learn.js';
import { SCENES } from './games/scenes.js';
import { BOOKS } from './books.js';

import { STOPS, STATIONS, TRIPS, stopXY, pins, mapSVG, TRAIN, cityById } from './japan.js';
export { STOPS, STATIONS, TRIPS, stopXY, cityById, inkOf, stampSVG } from './japan.js';

// ---------------- Where is Mochi? ----------------
// Trip 1: how many basic rows are gold, in order (0 = still in Tokyo, 10 = home).
export function reached(p) {
  let n = 0;
  while (n < BASIC_ROWS && rowComplete(p, n)) n++;
  return n;
}
// Trip 2: the station of the unit being learned (STATIONS.length = the whole trip is done).
function station(p) {
  const u = currentUnit(p);
  if (!u) return STATIONS.length;
  const i = STATIONS.findIndex((st) => st.units && st.units.includes(u.id));
  return i < 0 ? 1 : i;
}
// { trip, i } plus one number for the whole journey (Tokyo 0 … home 10, Nagoya 11 … done 17),
// used to see whether Mochi has travelled since the map was last shown.
export function position(p) {
  if (!basicDone(p)) { const i = reached(p); return { trip: 1, i, linear: i }; }
  const i = station(p);
  return { trip: 2, i, linear: BASIC_ROWS + i };
}
export const fromLinear = (n) => (n <= BASIC_ROWS ? { trip: 1, i: n } : { trip: 2, i: n - BASIC_ROWS });

// The city where the Adventure happens now (null once the second trip is complete).
export function currentCity(p) {
  const pos = position(p);
  if (pos.trip === 1) return pos.i < BASIC_ROWS ? { trip: 1, i: pos.i, stop: STOPS[pos.i] } : null;
  return pos.i < STATIONS.length ? { trip: 2, i: pos.i, stop: STATIONS[pos.i] } : null;
}
// The units learned at a stop.
export function unitsAt(trip, i) {
  if (trip === 1) return i < BASIC_ROWS ? rowUnits(i) : [];
  const st = STATIONS[i];
  return st && st.units ? st.units.map((id) => UNITS.find((u) => u.id === id)).filter(Boolean) : [];
}
// "the が row and the ざ row", "the きゃ, しゃ rows" …
export function rowsLabel(units) {
  const rows = [...new Set(units.flatMap((u) => u.rows))].map((ri) => ROW_CHARS[ri].label);
  if (!rows.length) return '';
  return rows.length === 1 ? `the ${rows[0]} row` : `the ${rows.slice(0, -1).join(', ')} and ${rows[rows.length - 1]} rows`;
}

// Arrival day: the first Adventure in a new city is a look around plus a review of the city
// before, with no new hiragana. Due only right after arriving (the city's first unit not started
// yet), so a child who is already partway through a row never gets one unexpectedly.
export function arrivalDue(p) {
  const c = currentCity(p);
  if (!c || (c.trip === 1 && c.i === 0)) return null;
  if (p.arrived && p.arrived[c.stop.id]) return null;
  const first = unitsAt(c.trip, c.i)[0];
  const u = currentUnit(p);
  if (!first || !u || u.id !== first.id || unitLevel(p, u) > 0 || u.chars.some((h) => isIntroduced(p, h))) return null;
  // Review the city before (for the first station: the hiragana from the whole first trip).
  const prev = c.trip === 1 ? unitsAt(1, c.i - 1) : c.i > 1 ? unitsAt(2, c.i - 1) : [];
  return { ...c, prev: [...new Set(prev.flatMap((x) => x.chars))] };
}
export function markArrived(p, id) {
  p.arrived = p.arrived || {};
  p.arrived[id] = Date.now();
}

export const sceneOf = (id) => SCENES.find((x) => x.id === id);
// A painting is open once Mochi has arrived at its stop. Paintings already played stay open, and
// "Open everything" opens them all. Paintings that aren't on a trip are always open.
export function sceneOpen(p, id) {
  if (S.settings().openAll || (p.gallery && p.gallery[id])) return true;
  const pos = position(p);
  const i1 = STOPS.findIndex((x) => x.scene === id);
  if (i1 >= 0) return pos.trip === 2 || i1 <= pos.i;
  const i2 = STATIONS.findIndex((x) => x.scene === id);
  if (i2 >= 0) return pos.trip === 2 && i2 <= pos.i;
  return true;
}
export const openScenes = (p) => SCENES.filter((sc) => sceneOpen(p, sc.id));
// The painting for Hidden Hiragana in today's Adventure: the city's own (if it has arrived).
export function cityScene(p) {
  const c = currentCity(p);
  const sc = c && c.stop.scene && sceneOf(c.stop.scene);
  return sc ? sc.id : null;
}

// How Mochi gets to stop i (from the stop before).
export const transportTo = (trip, i) => (trip === 2 ? 'bullet' : i >= 8 ? 'plane' : 'train');

// ---------------- The screen ----------------
// ctx: { profile, screen, backBtn, known(h), play(sceneId), canPlay, onBack }
// trip: which trip to show (the current one by default).
// travel: [from, to] (stop numbers on that trip) animates Mochi along the route; resolves on Next.
export function showJourney(ctx0, { trip = null, travel = null, ticket = false } = {}) {
  const SMALL = { 'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ' };
  const ctx = { ...ctx0, known: (c) => ctx0.known(SMALL[c] || c) };
  const p = ctx.profile;
  const pos = position(p);
  trip = trip || pos.trip;
  const list = TRIPS[trip];
  // How far along this trip Mochi is (trip 1 is all done once Mochi is on the second trip).
  const n = trip === pos.trip ? pos.i : BASIC_ROWS;
  const last = list.length - 1;
  let shown = travel ? travel[0] : n;
  const mapBox = el('div', { class: 'jr-map', html: mapSVG(trip, shown, ctx.known) });
  const svg = mapBox.firstChild;
  const rider = el('div', { class: 'jr-mochi' }, mochi('happy', 'sm'));
  if (trip === 2) rider.insertAdjacentHTML('beforeend', TRAIN);
  mapBox.append(rider);
  const place = (i, animate) => {
    const [x, y] = stopXY(list[Math.min(i, last)]);
    rider.style.transition = animate ? 'transform 2.2s cubic-bezier(.45,.05,.4,1)' : 'none';
    // Trip 1: just above and to the right of the pin. Trip 2: riding the train right above it.
    rider.style.transform = trip === 2 ? `translate(${x - 28}px, ${y - 80}px)` : `translate(${x - 8}px, ${y - 60}px)`;
  };
  place(shown, false);
  const card = el('div', { class: 'jr-card' });
  const title = el('div', { class: 'jr-count hint-text' });
  const setCount = (k) => {
    if (trip === 1) title.textContent = k >= BASIC_ROWS ? 'All 10 rows: the whole trip!' : `${k} of ${BASIC_ROWS} rows travelled`;
    else title.textContent = k >= STATIONS.length ? 'The bullet-train trip is complete!' : k === 0 ? 'All aboard the bullet train!' : `Station ${k} of ${STATIONS.length - 1}`;
  };
  setCount(shown);
  let done;
  const finished = new Promise((r) => { done = r; });
  const back = ctx.backBtn(() => { done(); ctx.onBack(); });
  if (travel) back.style.visibility = 'hidden';
  // Once the second trip has started, a switch shows either trip.
  const tabs = !travel && pos.trip === 2 ? el('div', { class: 'tabs jr-tabs' }, ...[1, 2].map((t) => {
    const b = el('button', { class: `tab jr-tab ${t === trip ? 'on' : ''}` }, t === 1 ? '🗾 Trip 1' : '🚄 Trip 2');
    b.onclick = () => { if (t !== trip) { A.tok(); showJourney(ctx0, { trip: t }); } };
    return b;
  })) : null;
  ctx.screen('journey',
    el('div', { class: 'topline' }, back, el('h2', {}, 'Mochi’s Journey'), tabs, title),
    el('div', { class: 'jr-body' }, mapBox, card));

  const nameOf = (st) => el('span', { class: 'kana jr-kana' }, ...dimUnknown(st.kana, ctx.known));
  const sayStop = (st) => A.say(st.home ? 'tadaima' : `j_${st.id.replace(/2$/, '')}`, { interrupt: true });
  // What was (or will be) learned at stop i.
  function lessonLine(i) {
    const st = list[i];
    if (st.home || st.start) return null;
    const us = unitsAt(trip, i);
    if (i < shown) return el('p', { class: 'jr-learn done' }, '✓ Learned here: ', el('b', {}, rowsLabel(us)));
    if (i === shown && i === n) {
      const u = nextUnit(p).unit || currentUnit(p);   // the pair being practised (row days: the row's first)
      if (u && us.includes(u)) return el('p', { class: 'jr-learn now' }, 'Learning here now: ', el('b', { class: 'kana' }, u.chars.join(' ')));
    }
    return null;
  }
  function showCard(i, fresh = false) {
    const st = list[i];
    const open = i <= shown;
    svg.querySelectorAll('.jr-stop').forEach((g) => g.classList.toggle('sel', +g.dataset.stop === (st.home ? 0 : i)));
    const sc = st.scene && sceneOf(st.scene);
    const pic = sc && open
      ? el('img', { class: 'jr-pic', src: sc.img, alt: sc.name })
      : el('div', { class: 'jr-pic empty' }, open && st.scene ? '🎨 This painting is on its way!' : open ? (trip === 2 ? '🚄' : '🗾') : '🔒');
    const parts = [
      el('div', { class: 'jr-stopno hint-text' }, st.start ? 'The bullet train starts here' : i === 0 ? 'Start' : st.home ? 'The end of the trip' : trip === 2 ? `Station ${i}` : `Stop ${i}`),
      el('div', { class: 'jr-title' }, nameOf(st), el('span', { class: 'jr-en' }, st.en)),
      pic,
    ];
    if (open) {
      parts.push(el('p', { class: 'jr-fact' }, st.fact));
      const ll = lessonLine(i);
      if (ll) parts.push(ll);
      if (fresh && sc) parts.push(el('div', { class: 'jr-new' }, '🖼️ New painting for Hidden Hiragana!'));
      const row = el('div', { class: 'row-btns' });
      const hear = el('button', { class: 'btn soft jr-hear', 'aria-label': 'Say it' }, '🔊');
      hear.onclick = () => sayStop(st);
      row.append(hear);
      if (travel) {
        const next = A.afterSpeech(el('button', { class: 'btn big' }, 'Next'));
        next.onclick = () => done();
        row.append(next);
      }
      // The city's picture book, once Mochi has arrived.
      const bookId = st.home ? 'tokyo' : st.id;
      if (!travel && BOOKS[bookId] && bookOpen(p, bookId) && ctx.read) {
        const rb = el('button', { class: 'btn soft jr-book' }, '📖 Book');
        rb.onclick = () => ctx.read(bookId);
        row.append(rb);
      }
      if (!travel && sc) {
        const play = el('button', { class: 'btn big jr-play' }, '🔍 Hidden Hiragana');
        if (!ctx.canPlay) { play.disabled = true; parts.push(el('p', { class: 'hint-text' }, 'Meet your first hiragana on an Adventure to play.')); }
        play.onclick = () => ctx.play(st.scene);
        row.append(play);
      }
      parts.push(row);
    } else {
      const before = trip === 1 ? ROW_CHARS[i - 1].label : null;
      parts.push(trip === 1
        ? el('p', { class: 'jr-fact locked' }, 'Turn the ', el('b', { class: 'kana' }, before), ' row gold to travel here.')
        : el('p', { class: 'jr-fact locked' }, 'The bullet train stops here after ', el('b', {}, rowsLabel(unitsAt(2, i - 1))), '.'));
      const us = unitsAt(trip, i);
      if (us.length) parts.push(el('p', { class: 'jr-learn' }, 'To learn here: ', el('b', {}, rowsLabel(us))));
    }
    card.replaceChildren(...parts);
  }

  // Tap the map: the nearest stop (generous, so small dots are easy to hit).
  svg.addEventListener('click', (e) => {
    if (travel) return;
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) * 720 / r.width, y = (e.clientY - r.top) * 640 / r.height;
    let best = -1, bd = 52;
    pins(trip).forEach((st, i) => {
      const [sx, sy] = stopXY(st);
      const d = Math.hypot(sx - x, sy - y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best < 0) return;
    if (trip === 1 && best === 0 && n >= BASIC_ROWS) best = last;
    A.tok();
    showCard(best);
    if (best <= shown) sayStop(list[best]);
  });

  if (!travel) {
    showCard(Math.min(n, last));
    return finished;
  }
  // Travelling: one hop at a time, the new part of the route fading in as Mochi goes.
  (async () => {
    showCard(Math.min(shown, last));
    if (ticket) await ticketOverlay(ctx, { trip, from: travel[0], to: travel[1] }, ctx.app || document.querySelector('.screen.journey'));
    await wait(900);
    for (let i = travel[0]; i < travel[1]; i++) {
      A.say('shuppatsu', { interrupt: true });
      await wait(700);
      svg.querySelectorAll(`[data-leg="${i}"]`).forEach((x) => x.classList.add('done', 'fresh'));
      place(i + 1, true);
      await wait(2300);
      shown = i + 1;
      setCount(shown);
      const st = list[Math.min(shown, last)];
      const g = svg.querySelector(`.jr-stop[data-stop="${st.home ? 0 : Math.min(shown, last)}"]`);
      if (g) { svg.querySelectorAll('.jr-stop.now').forEach((x) => x.classList.remove('now')); g.classList.add('on', 'now'); }
      if (g && !g.querySelector('.jr-pin-in')) {
        const [x, y] = stopXY(st);
        g.querySelector('.jr-num')?.remove();
        g.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="4.5" class="jr-pin-in"/>`);
      }
      A.chime(2); petals(14);
      rider.classList.add('hop');
      setTimeout(() => rider.classList.remove('hop'), 700);
      showCard(Math.min(shown, last), true);
      sayStop(st);
      if (i + 1 < travel[1]) { await A.idle(); await wait(1200); }
    }
  })();
  return finished;
}

// ---------------- The ticket (きっぷ) ----------------
// Before Mochi travels: where from, where to, and a peek at the first hiragana learned there.
function ticketEl(ctx, { trip, from, to }) {
  const p = ctx.profile;
  const list = TRIPS[trip];
  const a = list[from], b = list[to];
  const mode = transportTo(trip, to);
  const icon = { train: '🚃', plane: '✈️', bullet: '🚄' }[mode];
  const first = unitsAt(trip, to)[0];
  const peek = b.home
    ? el('div', { class: 'kp-peek' }, '🏠 Home again! Mochi’s Town opens.')
    : first
      ? el('div', { class: 'kp-peek' }, 'Hiragana waiting there: ', ...first.chars.slice(0, 3).map((h) => el('span', { class: 'kp-kana kana' }, h)),
        el('span', { class: 'kp-small' }, ' (after a look around)'))
      : null;
  const station = (st) => el('div', { class: 'kp-st' }, el('span', { class: 'kana' }, st.kana), el('small', {}, st.en));
  const d = new Date();
  const ticket = el('div', { class: `kp-ticket ${mode}` },
    el('div', { class: 'kp-head' }, el('span', { class: 'kana' }, mode === 'bullet' ? 'しんかんせん' : 'きっぷ'), el('span', {}, mode === 'plane' ? 'Boarding pass' : 'Ticket'), el('span', { class: 'kp-icon' }, icon)),
    el('div', { class: 'kp-route' }, station(a), el('div', { class: 'kp-arrow' }, '→'), station(b)),
    peek,
    el('div', { class: 'kp-foot' }, el('span', {}, `Passengers: Mochi & ${p.name}`), el('span', {}, `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`)));
  return { ticket, line: mode === 'bullet' ? 'shinkansen' : 'kippu' };
}
// The ticket on top of the map: Mochi says what it is, then it slides away by itself (or when
// tapped) and the trip starts.
function ticketOverlay(ctx, leg, host) {
  const { ticket, line } = ticketEl(ctx, leg);
  const layer = el('div', { class: 'kp-layer' }, ticket, el('div', { class: 'kp-tap hint-text' }, 'All aboard!'));
  host.append(layer);
  A.chime(1);
  A.say(line, { lead: 500 });
  return new Promise((res) => {
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      layer.classList.add('gone');
      setTimeout(() => { layer.remove(); res(); }, 700);
    };
    layer.addEventListener('click', go);
    wait(900).then(() => A.idle()).then(() => wait(1600)).then(go);
  });
}
// The ticket(s) and map rides for a move along the journey (linear positions from → to).
export function legsBetween(from, to) {
  const a = fromLinear(from), b = fromLinear(to);
  if (a.trip === b.trip) return [{ trip: a.trip, from: a.i, to: b.i }];
  return [{ trip: 1, from: a.i, to: BASIC_ROWS }, { trip: 2, from: 0, to: b.i }].filter((x) => x.to > x.from);
}

// The stamp-rally cities: every stop where hiragana are learned, on both trips.
export const RALLY = [STOPS.slice(0, BASIC_ROWS), STATIONS.filter((st) => st.units)];
// Has this city got its stamp? (An Adventure there, or Mochi already passed through it.)
export function rallyCount(p, id) {
  return (p.stamps || []).filter((s) => s.city === id).length;
}
export function passed(p, id) {
  const pos = position(p);
  const i1 = STOPS.findIndex((x) => x.id === id);
  if (i1 >= 0) return pos.trip === 2 || i1 < pos.i;
  const i2 = STATIONS.findIndex((x) => x.id === id);
  return pos.trip === 2 && i2 >= 0 && i2 < pos.i;
}

// ---------------- Picture books ----------------
// A city's picture book opens when Mochi arrives there (Tokyo's: when Mochi comes home).
export const BOOK_ORDER = [...STOPS.slice(1, BASIC_ROWS).map((s) => s.id), 'tokyo', ...STATIONS.filter((s) => s.units).map((s) => s.id)];
export function bookOpen(p, id) {
  if (S.settings().openAll) return true;
  const pos = position(p);
  if (id === 'tokyo') return pos.trip === 2;
  const i1 = STOPS.findIndex((x) => x.id === id);
  if (i1 > 0) return pos.trip === 2 || pos.i >= i1;
  const i2 = STATIONS.findIndex((x) => x.id === id);
  return pos.trip === 2 && i2 > 0 && pos.i >= i2;
}
export const openBooks = (p) => BOOK_ORDER.filter((id) => bookOpen(p, id));

