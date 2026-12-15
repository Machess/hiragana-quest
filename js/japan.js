// Japan for Mochi's Journey: the cities on both trips, the map drawing and the city stamps.
// Only data and pictures; where Mochi is and what opens where lives in journey.js.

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

// Trip 2, by bullet train (しんかんせん) along the line west from Tokyo. units: learned there.
export const STATIONS = [
  { id: 'tokyo2', kana: 'とうきょう', en: 'Tokyo Station', lon: 139.77, lat: 35.68, lx: -12, ly: 30, a: 'end', start: true, scene: null,
    fact: 'Bullet trains leave from here. On this line they go up to 285 km an hour!' },
  { id: 'nagoya', kana: 'なごや', en: 'Nagoya', lon: 136.9, lat: 35.25, lx: 0, ly: 30, a: 'middle', units: ['ga', 'za'], scene: 'nagoya',
    fact: 'Nagoya Castle has two golden shachihoko, fish with tiger heads, on its roof.' },
  { id: 'osaka', kana: 'おおさか', en: 'Osaka', lon: 135.55, lat: 34.75, lx: 6, ly: 30, a: 'start', units: ['da', 'ba'], scene: 'osaka',
    fact: 'A city that loves food: takoyaki, little octopus balls, come from Osaka.' },
  { id: 'kobe', kana: 'こうべ', en: 'Kobe', lon: 134.75, lat: 34.3, lx: -4, ly: 32, a: 'end', units: ['pa', 'xtsu'], scene: 'kobe',
    fact: 'A harbour city squeezed between green mountains and the sea.' },
  { id: 'okayama', kana: 'おかやま', en: 'Okayama', lon: 133.92, lat: 34.72, lx: 0, ly: 28, a: 'middle', units: ['kya', 'cha'], scene: 'okayama',
    fact: 'Home of Momotaro, the Peach Boy, and one of Japan’s most famous gardens.' },
  { id: 'hiroshima', kana: 'ひろしま', en: 'Hiroshima', lon: 132.46, lat: 34.4, lx: 0, ly: 30, a: 'middle', units: ['hya', 'rya'], scene: 'hiroshima',
    fact: 'Streetcars ring their bells all over the city, and it has its own okonomiyaki.' },
  { id: 'hakata', kana: 'はかた', en: 'Hakata', lon: 130.42, lat: 33.59, lx: 10, ly: 30, a: 'start', units: ['ja', 'pya'], scene: 'hakata',
    fact: 'Famous for yatai, little food stalls by the river at night, and Hakata ramen.' },
];
export const TRIPS = { 1: STOPS, 2: STATIONS };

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
// The second trip's map is zoomed in on the bullet-train line (Tokyo to Kyushu).
const K2 = 70;
const projT2 = (lon, lat) => [Math.round(((lon - 129.95) * K2 + 12) * 10) / 10, Math.round(((40.0 - lat) * K2) * 10) / 10];
const proj2 = (st) => (st.home ? proj2(STOPS[0]) : STATIONS.includes(st) ? projT2(st.lon, st.lat) : st.inset ? insetProj(...st.inset) : proj(st.lon, st.lat));
export const stopXY = proj2;

// A gentle curve from one stop to the next (flights curve more). The bullet train runs straighter.
export function legPath(trip, i) {
  const list = TRIPS[trip];
  const [x1, y1] = stopXY(list[i]);
  const [x2, y2] = stopXY(list[i + 1]);
  const dx = x2 - x1, dy = y2 - y1;
  const flight = trip === 1 && i >= 7;
  const bend = trip === 1 ? [0.18, -0.18, 0.18, -0.18, 0.18, -0.18, 0.18, 0.14, 0.1, -0.22][i] : (i % 2 ? -0.06 : 0.06);
  const cx = (x1 + x2) / 2 - dy * bend, cy = (y1 + y2) / 2 + dx * bend;
  return { d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, mid: [(x1 + 2 * cx + x2) / 4, (y1 + 2 * cy + y2) / 4], flight };
}

// The stops drawn on the map (trip 1's "home" shares Tokyo's pin).
export const pins = (trip) => TRIPS[trip].filter((st) => !st.home);

export function mapSVG(trip, n, known) {
  const waves = Array.from({ length: 26 }, (_, i) => {
    const x = (i * 137) % 700, y = 40 + ((i * 89) % 580);
    return `<path d="M${x} ${y} q8 -7 16 0 q8 -7 16 0" class="jr-wave"/>`;
  }).join('');
  const land = Object.values(ISLANDS).map((pts) => `<path d="${pathOf(pts, trip === 2 ? projT2 : proj)}" class="jr-land"/>`).join('');
  const list = TRIPS[trip];
  const legs = list.slice(0, -1).map((_, i) => {
    const g = legPath(trip, i);
    if (trip === 2) {
      return `<g class="jr-rail ${i < n ? 'done' : ''}" data-leg="${i}"><path d="${g.d}" class="jr-rail-out"/><path d="${g.d}" class="jr-rail-in"/></g>`;
    }
    return `<path d="${g.d}" class="jr-leg ${i < n ? 'done' : ''}" data-leg="${i}"/>` +
      (g.flight ? `<text x="${g.mid[0]}" y="${g.mid[1]}" class="jr-plane ${i < n ? 'done' : ''}" data-leg="${i}">✈</text>` : '');
  }).join('');
  const dot = (h) => `<tspan class="${known(h) ? '' : 'dim'}">${h}</tspan>`;
  const stops = pins(trip).map((st, i) => {
    const [x, y] = stopXY(st);
    const on = i <= n;
    const a = st.a || (st.lx < 0 ? 'end' : 'start');
    const anchor = a === 'end' ? 'end' : a === 'middle' ? 'mid' : '';
    return `<g class="jr-stop ${on ? 'on' : ''} ${i === Math.min(n, pins(trip).length - 1) ? 'now' : ''}" data-stop="${i}">
      <circle cx="${x}" cy="${y}" r="11" class="jr-pin"/>
      ${on ? `<circle cx="${x}" cy="${y}" r="4.5" class="jr-pin-in"/>` : `<text x="${x}" y="${y + 4.5}" class="jr-num">${i}</text>`}
      <text x="${x + st.lx}" y="${y + st.ly}" class="jr-name ${anchor}">${[...st.kana].map(dot).join('')}</text>
    </g>`;
  }).join('');
  const inset = trip === 1 ? `<rect x="12" y="14" width="196" height="150" rx="10" class="jr-inset"/>
    <path d="${pathOf(OKINAWA, insetProj)}" class="jr-land"/>
    <text x="22" y="34" class="jr-inset-label">Okinawa (far to the south)</text>` : '';
  return `<svg viewBox="0 0 720 640" class="jr-svg ${trip === 2 ? 'trip2' : ''}" aria-hidden="true">
    <rect width="720" height="640" class="jr-sea"/>${waves}${land}${inset}
    ${legs}${stops}
    <g class="jr-compass" transform="translate(660 580)"><circle r="26"/><path d="M0 -20 L6 0 L0 20 L-6 0 Z"/><text y="-30">N</text></g>
  </svg>`;
}

// A little bullet train for Mochi to ride on the second trip.
export const TRAIN = `<svg viewBox="0 0 64 22" class="jr-train" aria-hidden="true"><path d="M2 18 H50 Q62 18 62 12 Q56 4 40 4 H6 Q2 4 2 8 Z" fill="#fffdf6" stroke="#2b3a67" stroke-width="2"/><path d="M4 13 H56" stroke="#1f6fb2" stroke-width="3"/><rect x="10" y="7" width="7" height="4" rx="1" fill="#2b3a67"/><rect x="21" y="7" width="7" height="4" rx="1" fill="#2b3a67"/><rect x="32" y="7" width="7" height="4" rx="1" fill="#2b3a67"/><path d="M44 7 H52 Q56 8 57 11 H44 Z" fill="#2b3a67"/></svg>`;

// ---------------- City stamps (stamp rally) ----------------
// One rubber stamp per city, like the station stamps in Japan.
const L = (d) => `<path d="${d}"/>`;
const MOTIF = {
  tokyo: L('M50 14 L35 72 M50 14 L65 72 M41 54 H59 M44 38 H56 M32 72 H68 M47 24 H53 M50 8 V14'),
  fuji: L('M16 70 L42 28 Q50 18 58 28 L84 70 Z M36 38 L42 28 Q50 18 58 28 L64 38 L57 35 L50 41 L43 35 Z'),
  shirakawa: L('M22 60 L50 16 L78 60 Z M30 60 V74 H70 V60 M44 74 V64 H56 V74 M42 44 H58 M46 32 H54'),
  kyoto: L('M50 10 V20 M34 30 Q50 21 66 30 M38 30 V38 H62 V30 M30 46 Q50 36 70 46 M36 46 V54 H64 V46 M26 62 Q50 51 74 62 M34 62 V74 H66 V62'),
  nara: L('M28 60 Q30 46 50 46 Q64 46 66 54 L68 74 M32 60 L30 74 M42 62 V74 M60 60 V74 M66 54 L72 38 Q74 32 79 34 M73 36 L68 24 M71 30 L64 28 M77 34 L84 24 M80 29 L88 28') + '<circle cx="44" cy="52" r="2"/><circle cx="54" cy="54" r="2"/>',
  himeji: L('M28 74 H72 M33 74 V60 H67 V74 M26 60 Q50 49 74 60 M38 49 V41 H62 V49 M31 49 Q50 38 69 49 M42 41 V33 H58 V41 M35 33 Q50 22 65 33 M46 74 V66 H54 V74'),
  miyajima: L('M22 30 Q50 21 78 30 M29 40 H71 M35 30 V68 M65 30 V68 M20 74 q7 -5 14 0 t14 0 t14 0 t14 0 t14 0'),
  nagasaki: '<ellipse cx="50" cy="48" rx="18" ry="22"/>' + L('M40 25 H60 M40 71 H60 M50 71 V82 M50 16 V25 M33 41 Q50 46 67 41 M33 55 Q50 60 67 55'),
  okinawa: [0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="32" rx="10" ry="15" transform="rotate(${a} 50 48)"/>`).join('') + L('M50 48 L64 30') + '<circle cx="65" cy="29" r="2.5"/>',
  hokkaido: L('M30 32 L35 16 L46 28 Q50 26 54 28 L65 16 L70 32 Q71 56 50 72 Q29 56 30 32 Z M39 44 l5 2 M61 44 l-5 2') + '<circle cx="50" cy="60" r="2.5"/>',
  nagoya: L('M36 74 Q24 54 40 42 Q54 32 52 18 Q66 26 64 44 Q62 60 48 66 M52 18 L60 14 M52 18 L48 10 M42 44 L32 38 M48 66 Q40 70 36 74') + '<circle cx="56" cy="30" r="2"/>',
  osaka: '<circle cx="37" cy="48" r="10"/><circle cx="50" cy="46" r="10"/><circle cx="63" cy="48" r="10"/>' + L('M24 60 H76 L70 72 H30 Z M62 36 L74 20'),
  kobe: L('M40 16 Q51 45 40 74 M60 16 Q49 45 60 74 M37 16 H63 M37 74 H63 M45 45 H55 M20 80 q7 -5 14 0 t14 0 t14 0 t14 0 t14 0'),
  okayama: L('M50 30 C28 30 22 58 50 76 C78 58 72 30 50 30 Z M50 30 Q58 16 72 20 Q63 32 50 30 M50 37 Q44 54 50 72'),
  hiroshima: '<rect x="24" y="34" width="52" height="30" rx="6"/><rect x="31" y="41" width="38" height="10" rx="2"/><circle cx="37" cy="68" r="4"/><circle cx="63" cy="68" r="4"/>' + L('M50 34 L43 22 H57 M18 76 H82'),
  hakata: L('M24 48 H76 Q74 72 50 75 Q26 72 24 48 Z M58 40 L80 20 M63 42 L83 24 M40 40 q-5 -6 0 -12 M50 40 q-5 -6 0 -12'),
};
const INK = { tokyo: '#d1503a', fuji: '#2b5aa0', shirakawa: '#7a5233', kyoto: '#8a3a8a', nara: '#a0612b', himeji: '#2b3a67', miyajima: '#d1503a', nagasaki: '#b8401f', okinawa: '#0f8a8a', hokkaido: '#6c5ba8', nagoya: '#a8790b', osaka: '#d1503a', kobe: '#1f6fb2', okayama: '#d0587a', hiroshima: '#2e7d4f', hakata: '#8a5a2b' };
export const cityById = (id) => STOPS.find((x) => x.id === id) || STATIONS.find((x) => x.id === id);
export const inkOf = (id) => INK[id] || '#d1503a';
export function stampSVG(id) {
  const st = cityById(id);
  const name = st ? st.kana : '';
  const fit = [...name].length > 4 ? ` textLength="58" lengthAdjust="spacingAndGlyphs"` : '';
  return `<svg viewBox="0 0 100 100" class="city-stamp-svg" aria-hidden="true">
    <g transform="translate(50 42) scale(.92) translate(-50 -46)" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${MOTIF[id] || ''}</g>
    <text x="50" y="91" text-anchor="middle" font-size="15" fill="currentColor" stroke="none" class="kana"${fit}>${name}</text></svg>`;
}
