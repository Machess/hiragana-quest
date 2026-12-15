// Checks the app's files and data, without a browser. Run from the repo root:  node tools/check.mjs
// Used by .github/workflows/checks.yml on every push. Exits with an error if anything is off.
//  · sw.js lists every app file with the right fingerprint (i.e. tools/build.py was run)
//  · every sound the app plays exists (hiragana, words, Mochi's lines, books, room, wardrobe, little っ)
//  · every picture book uses only hiragana learned before its city
//  · every painting exists and has enough hiding spots inside the picture
//  · every city has its painting and picture book
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };   // wardrobe.js loads store.js
const quiet = console.error; console.error = () => {};
const { KANA, ROWS } = await import('../js/data.js');
const { LINES } = await import('../js/lines.js');
const { WORDS } = await import('../js/vocab.js');
const { BOOKS, bookAudio } = await import('../js/books.js');
const { SCENES } = await import('../js/games/scenes.js');
const { STOPS, STATIONS } = await import('../js/japan.js');
const W = await import('../js/wardrobe.js');
console.error = quiet;

const problems = [];
const bad = (msg) => problems.push(msg);
const has = (f) => fs.existsSync(f);
const read = (f) => fs.readFileSync(f, 'utf8');

// ---- sw.js: every shipped file listed, fingerprints current ----
{
  const sw = read('sw.js');
  const files = JSON.parse(sw.match(/const FILES = (\{[\s\S]*?\n\});/)[1]);
  const fp = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
  for (const [f, h] of Object.entries(files)) {
    const real = f === './' ? 'index.html' : f;
    if (!has(real)) bad(`sw.js lists ${f}, which doesn't exist`);
    else if (fp(real) !== h) bad(`sw.js has an old fingerprint for ${f}: run python3 tools/build.py`);
  }
  // the same walk as tools/build.py
  const skipDirs = new Set(['tools', 'voicetest', 'tests', 'android']);
  const skip = new Set(['sw.js', 'README.md', 'version.json', '.gitignore']);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.')) return [];
    const p = d === '.' ? e.name : path.join(d, e.name);
    if (e.isDirectory()) return skipDirs.has(e.name) && d === '.' ? [] : walk(p);
    return skip.has(p) || /\.(zip|tmp\.mp3)$/.test(p) ? [] : [p];
  });
  for (const f of walk('.')) if (!(f in files)) bad(`${f} isn't in sw.js: run python3 tools/build.py`);
}

// ---- sounds ----
const need = (f, what) => { if (!has(f)) bad(`missing sound for ${what}: ${f}`); };
for (const k of KANA) { need(`audio/kana/${k.r}.mp3`, k.h); if (k.word) need(`audio/words/${k.r}.mp3`, `${k.h}'s word`); }
// Sentence pieces in the Family lessons are played without the English echo.
const NO_ENGLISH = new Set(['fc_kore', 'fc_watashino', 'fc_desu']);
for (const [id, l] of Object.entries(LINES)) {
  need(`audio/voice/${id}.mp3`, `Mochi's line ${id}`);
  if (l.en && !NO_ENGLISH.has(id)) need(`audio/voice/en/${id}.mp3`, `Mochi's line ${id} in English`);
}
for (const w of WORDS) need(`audio/vocab/${w.id}.mp3`, `the word ${w.w}`);
for (const [id, b] of Object.entries(BOOKS)) b.pages.forEach((_, i) => need(bookAudio(id, i), `book ${id} page ${i + 1}`));
for (const it of W.ITEMS) need(`audio/wardrobe/${it.id}.mp3`, `wardrobe item ${it.id}`);
for (const [, id] of read('js/room.js').matchAll(/\{ id: '(r-[\w-]+)', slot:/g)) need(`audio/room/${id}.mp3`, `room item ${id}`);
for (const [, a] of read('js/games/tsu.js').matchAll(/\['((?:tsu|vocab)\/[\w]+)', '/g)) need(`audio/${a}.mp3`, `little っ word ${a}`);

// ---- picture books: only hiragana learned before the city ----
{
  const rows = {}; let i = 0;
  for (const r of ROWS) { rows[r.id] = KANA.slice(i, i + r.size).map((k) => k.h); i += r.size; }
  const basic = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa'];
  const trip1 = ['fuji', 'shirakawa', 'kyoto', 'nara', 'himeji', 'miyajima', 'nagasaki', 'okinawa', 'hokkaido'];
  const allowed = {};
  trip1.forEach((b, n) => { allowed[b] = basic.slice(0, n + 1).flatMap((r) => rows[r]); });
  allowed.tokyo = basic.flatMap((r) => rows[r]);
  let acc = [...allowed.tokyo];
  for (const [b, add] of [['nagoya', []], ['osaka', ['ga', 'za']], ['kobe', ['da', 'ba']], ['okayama', ['pa', 'xtsu']],
    ['hiroshima', ['kya', 'sha', 'cha', 'nya']], ['hakata', ['hya', 'mya', 'rya', 'gya']]]) {
    for (const r of add) acc = acc.concat(rows[r]);
    allowed[b] = [...acc];
  }
  for (const [id, b] of Object.entries(BOOKS)) {
    if (!allowed[id]) { bad(`book ${id} has no city`); continue; }
    const ok = new Set(allowed[id]);
    for (const pg of b.pages) {
      const units = pg.t.replace(/[ 、！。？]/g, '').match(/.[ゃゅょ]?/gu) || [];
      const miss = units.filter((u) => !ok.has(u));
      if (miss.length) bad(`book ${id}: "${pg.t}" uses ${miss.join(' ')} before it is learned`);
    }
  }
}

// ---- paintings ----
for (const sc of SCENES) {
  if (!has(sc.img)) bad(`painting ${sc.id}: missing ${sc.img}`);
  if (sc.spots.length < 30) bad(`painting ${sc.id}: only ${sc.spots.length} hiding spots`);
  for (const s of sc.spots) if (!(s.x > 0 && s.x < 1600 && s.y > 0 && s.y < 1000)) bad(`painting ${sc.id}: spot outside the picture at ${s.x},${s.y}`);
}

// ---- cities: painting and book ----
const sceneIds = new Set(SCENES.map((s) => s.id));
for (const st of [...STOPS, ...STATIONS]) {
  if (st.scene && !sceneIds.has(st.scene)) bad(`city ${st.id}: painting ${st.scene} doesn't exist`);
}
for (const st of [...STOPS.filter((s) => !s.home), ...STATIONS.filter((s) => s.units)]) {
  if (!BOOKS[st.id]) bad(`city ${st.id} has no picture book`);
}

if (problems.length) {
  console.log(problems.map((p) => '✗ ' + p).join('\n'));
  console.log(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log('All checks passed.');
