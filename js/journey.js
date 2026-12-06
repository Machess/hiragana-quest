// Mochi's Journey (たび): a trip across Japan. The trip starts in Tokyo; every basic row that
// turns gold takes Mochi to the next stop, and each stop opens its painting in Hidden Hiragana.
// The last row brings Mochi home to Tokyo, where Mochi's Town opens.
import { el, wait, petals, mochi } from './ui.js';
import * as A from './audio.js';
import * as S from './store.js';
import { BASIC_ROWS, ROW_CHARS, rowComplete } from './learn.js';
import { SCENES } from './games/scenes.js';

// lon/lat: where the stop is on the map (a few are nudged apart so they can be tapped).
// lx/ly: where its name goes. scene: its painting in Hidden Hiragana.
export const STOPS = [
  { id: 'tokyo', kana: 'とうきょう', en: 'Tokyo', lon: 139.75, lat: 35.68, lx: 12, ly: 26, scene: 'river',
    fact: 'Japan’s capital, where more than 14 million people live.' },
  { id: 'fuji', kana: 'ふじさん', en: 'Mount Fuji', lon: 138.73, lat: 35.36, lx: -24, ly: 32, a: 'start', scene: 'fuji',
    fact: 'Japan’s tallest mountain: 3,776 metres high.' },
  { id: 'shirakawa', kana: 'しらかわごう', en: 'Shirakawa-go', lon: 136.9, lat: 36.26, lx: -16, ly: 6, scene: 'snow',
    fact: 'A mountain village of steep straw-roofed houses, deep in snow in winter.' },
  { id: 'kyoto', kana: 'きょうと', en: 'Kyoto', lon: 135.6, lat: 35.2, lx: -8, ly: -14, scene: 'festival',
    fact: 'The old capital, full of temples, shrines and festivals.' },
  { id: 'nara', kana: 'なら', en: 'Nara', lon: 136.0, lat: 34.5, lx: -10, ly: 28, scene: 'nara',
    fact: 'Friendly deer walk freely in Nara Park, and some bow for a cracker!' },
  { id: 'himeji', kana: 'ひめじ', en: 'Himeji', lon: 134.6, lat: 34.83, lx: -10, ly: 26, scene: 'castle',
    fact: 'Himeji Castle is so white it is called the White Heron Castle.' },
  { id: 'miyajima', kana: 'みやじま', en: 'Miyajima', lon: 132.32, lat: 34.3, lx: -30, ly: 32, scene: 'miyajima',
    fact: 'Its big red torii gate seems to float on the sea at high tide.' },
  { id: 'nagasaki', kana: 'ながさき', en: 'Nagasaki', lon: 129.87, lat: 32.75, lx: 14, ly: 30, scene: 'nagasaki',
    fact: 'A port city on green hills, with a famous lantern festival.' },
  { id: 'okinawa', kana: 'おきなわ', en: 'Okinawa', inset: [127.68, 26.21], lx: 14, ly: 14, scene: 'okinawa',
    fact: 'Warm islands in the far south, with coral seas and shisa lion-dogs.' },
  { id: 'hokkaido', kana: 'ほっかいどう', en: 'Hokkaido', lon: 141.35, lat: 43.06, lx: -40, ly: 30, scene: 'hokkaido',
    fact: 'The big island in the north, famous for snow festivals and lavender fields.' },
  { id: 'home', kana: 'とうきょう', en: 'Home to Tokyo', home: true, scene: 'river',
    fact: 'Home again after a trip all around Japan. Mochi’s Town is open!' },
];

// ---------------- Progress ----------------
// How many stops are reached: one for every basic row that is gold, in order (0 = still in Tokyo).
export function reached(p) {
  let n = 0;
  while (n < BASIC_ROWS && rowComplete(p, n)) n++;
  return n;
}
// The row that takes Mochi to stop i (stop 1 needs the あ row, and so on).
export const rowFor = (i) => ROW_CHARS[i - 1];
export const sceneOf = (id) => SCENES.find((x) => x.id === id);

// A painting is open when its stop has been reached. Paintings already played stay open, and
// "Open everything" opens them all. Paintings that aren't on the trip are always open.
export function sceneOpen(p, id) {
  if (S.settings().openAll || (p.gallery && p.gallery[id])) return true;
  const i = STOPS.findIndex((x) => x.scene === id);
  return i < 0 || i <= reached(p);
}
export const openScenes = (p) => SCENES.filter((sc) => sceneOpen(p, sc.id));

// ---------------- The map ----------------
// A simple painted map: Japan's four main islands, with Okinawa in a box in the corner.
const K = 42;
const proj = (lon, lat) => [Math.round(((lon - 129.4) * K + 12) * 10) / 10, Math.round(((45.6 - lat) * K + 12) * 10) / 10];
const insetProj = (lon, lat) => [Math.round(((lon - 127.45) * 120 + 34) * 10) / 10, Math.round(((27.05 - lat) * 120 + 40) * 10) / 10];
const ISLANDS = {
  hokkaido: [[140.0, 41.42], [140.4, 41.7], [140.75, 41.78], [141.18, 41.8], [140.95, 42.15], [140.6, 42.4], [141.0, 42.5], [141.6, 42.62], [142.4, 42.2], [143.25, 41.93], [143.5, 42.4], [144.4, 42.95], [145.3, 43.15], [145.6, 43.38], [145.2, 43.6], [145.3, 44.3], [144.3, 44.0], [143.3, 44.35], [142.0, 45.45], [141.65, 45.2], [141.75, 44.6], [141.6, 44.0], [141.3, 43.3], [140.4, 43.32], [140.25, 42.85], [139.85, 42.5], [140.1, 42.1], [140.0, 41.75]],
  honshu: [[141.0, 41.5], [141.45, 41.42], [141.5, 40.6], [141.85, 40.0], [142.05, 39.55], [141.7, 38.95], [141.5, 38.35], [141.0, 38.25], [140.95, 37.5], [141.0, 36.9], [140.6, 36.3], [140.85, 35.72], [140.4, 35.25], [139.85, 34.9], [139.85, 35.35], [140.1, 35.6], [139.8, 35.65], [139.65, 35.2], [139.15, 35.2], [139.0, 34.62], [138.75, 34.75], [138.8, 35.1], [138.25, 34.6], [137.3, 34.65], [136.85, 34.75], [136.85, 34.3], [136.3, 34.1], [135.8, 33.45], [135.3, 33.75], [135.05, 34.25], [135.4, 34.68], [134.7, 34.72], [133.9, 34.5], [133.0, 34.35], [132.4, 34.25], [131.85, 33.98], [130.9, 33.92], [131.0, 34.35], [131.4, 34.45], [132.15, 34.9], [133.0, 35.55], [134.2, 35.55], [135.2, 35.75], [135.75, 35.5], [136.05, 35.75], [136.1, 36.25], [136.65, 36.7], [136.75, 37.3], [137.35, 37.5], [137.0, 37.05], [137.35, 36.75], [138.25, 37.15], [139.0, 37.9], [139.55, 38.55], [139.95, 39.1], [139.7, 39.9], [140.0, 40.55], [140.3, 41.2], [140.65, 40.88], [141.2, 41.15]],
  shikoku: [[134.6, 34.2], [134.75, 33.8], [134.2, 33.25], [133.6, 33.5], [133.0, 32.75], [132.5, 33.2], [132.0, 33.35], [132.65, 33.9], [133.5, 34.0], [134.0, 34.36]],
  kyushu: [[130.9, 33.9], [131.5, 33.6], [131.75, 33.3], [131.9, 32.9], [131.5, 31.9], [131.15, 31.4], [130.7, 31.0], [130.65, 31.5], [130.2, 31.25], [130.2, 31.8], [130.55, 32.55], [130.2, 32.8], [129.85, 32.65], [129.65, 33.1], [130.0, 33.45], [130.4, 33.62]],
};
const OKINAWA = [[127.65, 26.08], [127.8, 26.2], [127.9, 26.42], [128.15, 26.6], [128.33, 26.82], [128.22, 26.88], [127.95, 26.65], [127.72, 26.45], [127.78, 26.3]];
const pathOf = (pts, pr) => 'M' + pts.map((q) => pr(...q).join(' ')).join(' L') + ' Z';

export const stopXY = (st) => (st.home ? stopXY(STOPS[0]) : st.inset ? insetProj(...st.inset) : proj(st.lon, st.lat));

// A gentle curve from one stop to the next (flights curve more).
function legPath(i) {
  const [x1, y1] = stopXY(STOPS[i]);
  const [x2, y2] = stopXY(STOPS[i + 1]);
  const dx = x2 - x1, dy = y2 - y1;
  const flight = i >= 7;
  const bend = [0.18, -0.18, 0.18, -0.18, 0.18, -0.18, 0.18, 0.14, 0.1, -0.22][i];
  const cx = (x1 + x2) / 2 - dy * bend, cy = (y1 + y2) / 2 + dx * bend;
  return { d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, mid: [(x1 + 2 * cx + x2) / 4, (y1 + 2 * cy + y2) / 4], flight };
}

function mapSVG(n, known) {
  const waves = Array.from({ length: 26 }, (_, i) => {
    const x = (i * 137) % 700, y = 40 + ((i * 89) % 580);
    return `<path d="M${x} ${y} q8 -7 16 0 q8 -7 16 0" class="jr-wave"/>`;
  }).join('');
  const land = Object.values(ISLANDS).map((pts) => `<path d="${pathOf(pts, proj)}" class="jr-land"/>`).join('');
  const legs = STOPS.slice(0, -1).map((_, i) => {
    const g = legPath(i);
    return `<path d="${g.d}" class="jr-leg ${i < n ? 'done' : ''}" data-leg="${i}"/>` +
      (g.flight ? `<text x="${g.mid[0]}" y="${g.mid[1]}" class="jr-plane ${i < n ? 'done' : ''}" data-leg="${i}">✈</text>` : '');
  }).join('');
  const dot = (h) => `<tspan class="${known(h) ? '' : 'dim'}">${h}</tspan>`;
  const stops = STOPS.slice(0, -1).map((st, i) => {
    const [x, y] = stopXY(st);
    const on = i <= n || (i === 0);
    return `<g class="jr-stop ${on ? 'on' : ''} ${i === n ? 'now' : ''}" data-stop="${i}">
      <circle cx="${x}" cy="${y}" r="11" class="jr-pin"/>
      ${on ? `<circle cx="${x}" cy="${y}" r="4.5" class="jr-pin-in"/>` : `<text x="${x}" y="${y + 4.5}" class="jr-num">${i}</text>`}
      <text x="${x + st.lx}" y="${y + st.ly}" class="jr-name ${(st.a || (st.lx < 0 ? 'end' : 'start')) === 'end' ? 'end' : ''}">${[...st.kana].map(dot).join('')}</text>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 720 640" class="jr-svg" aria-hidden="true">
    <rect width="720" height="640" class="jr-sea"/>${waves}${land}
    <rect x="12" y="14" width="196" height="150" rx="10" class="jr-inset"/>
    <path d="${pathOf(OKINAWA, insetProj)}" class="jr-land"/>
    <text x="22" y="34" class="jr-inset-label">Okinawa (far to the south)</text>
    ${legs}${stops}
    <g class="jr-compass" transform="translate(660 580)"><circle r="26"/><path d="M0 -20 L6 0 L0 20 L-6 0 Z"/><text y="-30">N</text></g>
  </svg>`;
}

// ---------------- The screen ----------------
// ctx: { profile, screen, backBtn, known(h), play(sceneId), onBack }
// travel: [from, to] animates Mochi along the route; resolves when the child taps Next.
export function showJourney(ctx0, { travel = null } = {}) {
  const SMALL = { 'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ' };
  const ctx = { ...ctx0, known: (c) => ctx0.known(SMALL[c] || c) };
  const p = ctx.profile;
  const n = reached(p);
  let shown = travel ? travel[0] : n;          // the route drawn as travelled so far
  const mapBox = el('div', { class: 'jr-map', html: mapSVG(shown, ctx.known) });
  const svg = mapBox.firstChild;
  const rider = mochi('happy', 'sm');
  rider.classList.add('jr-mochi');
  mapBox.append(rider);
  const place = (i, animate) => {
    const [x, y] = stopXY(STOPS[i]);
    rider.style.transition = animate ? 'transform 2.2s cubic-bezier(.45,.05,.4,1)' : 'none';
    rider.style.transform = `translate(${x - 8}px, ${y - 60}px)`;   // just above and to the right of the pin
  };
  place(Math.min(shown, STOPS.length - 1), false);
  const card = el('div', { class: 'jr-card' });
  const title = el('div', { class: 'jr-count hint-text' });
  const setCount = (k) => { title.textContent = k >= BASIC_ROWS ? 'All 10 rows: the whole trip!' : `${k} of ${BASIC_ROWS} rows travelled`; };
  setCount(shown);
  let done;
  const finished = new Promise((r) => { done = r; });
  const back = ctx.backBtn(() => { done(); ctx.onBack(); });
  if (travel) back.style.visibility = 'hidden';
  ctx.screen('journey',
    el('div', { class: 'topline' }, back, el('h2', {}, 'Mochi’s Journey'), title),
    el('div', { class: 'jr-body' }, mapBox, card));

  const nameOf = (st) => el('span', { class: 'kana jr-kana' }, ...[...st.kana].map((c) => el('span', { class: ctx.known(c) ? '' : 'dim' }, c)));
  function showCard(i, fresh = false) {
    const st = STOPS[i];
    const open = i <= shown;
    svg.querySelectorAll('.jr-stop').forEach((g) => g.classList.toggle('sel', +g.dataset.stop === (st.home ? 0 : i)));
    const sc = sceneOf(st.scene);
    const pic = sc && open
      ? el('img', { class: 'jr-pic', src: sc.img, alt: sc.name })
      : el('div', { class: 'jr-pic empty' }, open ? '🎨 This painting is on its way!' : '🔒');
    const parts = [
      el('div', { class: 'jr-stopno hint-text' }, i === 0 ? 'Start' : st.home ? 'The end of the trip' : `Stop ${i}`),
      el('div', { class: 'jr-title' }, nameOf(st), el('span', { class: 'jr-en' }, st.en)),
      pic,
    ];
    if (open) {
      parts.push(el('p', { class: 'jr-fact' }, st.fact));
      if (fresh && sc) parts.push(el('div', { class: 'jr-new' }, '🖼️ New painting for Hidden Hiragana!'));
      const row = el('div', { class: 'row-btns' });
      const hear = el('button', { class: 'btn soft jr-hear', 'aria-label': 'Say it' }, '🔊');
      hear.onclick = () => A.say(st.home ? 'tadaima' : `j_${st.id}`, { interrupt: true });
      row.append(hear);
      if (travel) {
        const next = A.afterSpeech(el('button', { class: 'btn big' }, 'Next'));
        next.onclick = () => done();
        row.append(next);
      } else if (sc) {
        const play = el('button', { class: 'btn big jr-play' }, '🔍 Hidden Hiragana');
        if (!ctx.canPlay) { play.disabled = true; parts.push(el('p', { class: 'hint-text' }, 'Meet your first hiragana on an Adventure to play.')); }
        play.onclick = () => ctx.play(st.scene);
        row.append(play);
      }
      parts.push(row);
    } else {
      const r = rowFor(i);
      parts.push(el('p', { class: 'jr-fact locked' }, 'Turn the ', el('b', { class: 'kana' }, r.label), ' row gold to travel here.'));
    }
    card.replaceChildren(...parts);
  }

  // Tap the map: the nearest stop (generous, so small dots are easy to hit).
  svg.addEventListener('click', (e) => {
    if (travel) return;
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) * 720 / r.width, y = (e.clientY - r.top) * 640 / r.height;
    let best = -1, bd = 52;
    STOPS.slice(0, -1).forEach((st, i) => {
      const [sx, sy] = stopXY(st);
      const d = Math.hypot(sx - x, sy - y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best < 0) return;
    if (best === 0 && n >= BASIC_ROWS) best = STOPS.length - 1;
    A.tok();
    showCard(best);
    if (best <= n) A.say(STOPS[best].home ? 'tadaima' : `j_${STOPS[best].id}`, { interrupt: true });
  });

  if (!travel) {
    showCard(n >= BASIC_ROWS ? STOPS.length - 1 : n);
    return finished;
  }
  // Travelling: one hop at a time, the new part of the route fading in as Mochi goes.
  (async () => {
    showCard(shown);
    await wait(900);
    for (let i = travel[0]; i < travel[1]; i++) {
      A.say('shuppatsu', { interrupt: true });
      await wait(700);
      svg.querySelectorAll(`[data-leg="${i}"]`).forEach((x) => x.classList.add('done', 'fresh'));
      place(i + 1, true);
      await wait(2300);
      shown = i + 1;
      setCount(shown);
      const g = svg.querySelector(`.jr-stop[data-stop="${STOPS[shown].home ? 0 : shown}"]`);
      if (g) { g.classList.add('on'); svg.querySelectorAll('.jr-stop.now').forEach((x) => x.classList.remove('now')); g.classList.add('now'); }
      if (g && !g.querySelector('.jr-pin-in')) {
        const [x, y] = stopXY(STOPS[shown]);
        g.querySelector('.jr-num')?.remove();
        g.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="4.5" class="jr-pin-in"/>`);
      }
      A.chime(2); petals(14);
      rider.classList.add('hop');
      setTimeout(() => rider.classList.remove('hop'), 700);
      showCard(shown, true);
      A.say(STOPS[shown].home ? 'tadaima' : `j_${STOPS[shown].id}`, { lead: 200 });
      if (i + 1 < travel[1]) { await A.idle(); await wait(1200); }
    }
  })();
  return finished;
}

