// Little っ (ちいさい つ): a tiny stop in a word. Mochi says a word; is there a little っ in it?
// ねこ (cat) or ねっこ (root), きて (come) or きって (stamp) … Pick the spelling you heard.
import { el, wait, said, mochi, speakerIcon } from '../ui.js';
import * as A from '../audio.js';
import { record, shuffle, isIntroduced } from '../learn.js';
import { calm } from '../session.js';

// [audio, spelling heard, the other spelling, picture, meaning]
const PAIRS = [
  ['tsu/neko', 'ねこ', 'ねっこ', '🐈', 'cat'], ['tsu/nekko', 'ねっこ', 'ねこ', '🌱', 'root'],
  ['tsu/kite', 'きて', 'きって', '👋', 'come here'], ['tsu/kitte', 'きって', 'きて', '📮', 'stamp'],
  ['tsu/oto', 'おと', 'おっと', '🔊', 'sound'], ['tsu/saka', 'さか', 'さっか', '⛰️', 'slope'],
  ['tsu/kata', 'かた', 'かった', '💪', 'shoulder'], ['tsu/hato', 'はと', 'はっと', '🕊️', 'pigeon'],
  ['tsu/batta', 'ばった', 'ばた', '🦗', 'grasshopper'], ['vocab/ki_xtsu_pu', 'きっぷ', 'きぷ', '🎫', 'ticket'],
  ['vocab/ra_xtsu_pa', 'らっぱ', 'らぱ', '🎺', 'trumpet'], ['vocab/ga_xtsu_ko_u', 'がっこう', 'がこう', '🏫', 'school'],
];

export async function tsu(s, { count = 5 } = {}) {
  const p = s.p;
  // Words with marks (ば, ぷ, が) only once those are learned.
  const ok = PAIRS.filter(([, a, b]) => [...a + b].every((c) => c === 'っ' || c.normalize('NFD').length === 1 || isIntroduced(p, c)));
  // Mix: about half with っ, half without; never the same word twice in a row.
  const rounds = shuffle(ok).slice(0, count);
  let replay = null;
  const cards = el('div', { class: 'tsu-cards' });
  const pic = el('div', { class: 'tsu-pic' });
  const sp = el('button', { class: 'speaker lg', 'aria-label': 'Hear it again', html: speakerIcon() });
  sp.onclick = () => replay && replay();
  const bub = el('div', { class: 'bubble' }, ...said('dorenooto', 'A little っ is a tiny stop. Which word do you hear?'));
  const v = s.view('tsu-game', el('div', { class: 'tsu-top' }, mochi('idle', 'md'), bub), el('div', { class: 'tsu-mid' }, sp, pic), cards);
  A.say('dorenooto', { lead: 400 });
  for (const [ri, [audio, heard, other, emoji, meaning]] of rounds.entries()) {
    await calm(s, 700);
    v.dataset.target = `${heard}#${ri}`;
    pic.replaceChildren();
    bub.replaceChildren(...said('dorenooto', 'A little っ is a tiny stop. Which word do you hear?'));
    replay = () => A.play(`audio/${audio}.mp3`, { interrupt: true });
    replay();
    let first = true;
    await new Promise((done) => {
      cards.replaceChildren(...shuffle([heard, other]).map((w) => {
        const c = el('button', { class: 'tsu-card kana', 'data-w': w }, w);
        c.onclick = async () => {
          if (c.disabled) return;
          if (w === heard) {
            cards.querySelectorAll('button').forEach((b) => { b.disabled = true; });
            c.classList.add('right');
            if (first) s.correct('っ'); else A.chime(0);
            record(p, 'っ', 'hear', first, 0.1);
            record(p, 'っ', 'read', first, 0.06);
            pic.replaceChildren(el('span', { class: 'emoji' }, emoji), el('span', { class: 'tsu-mean' }, meaning));
            await A.idle();
            await wait(300);
            replay();
            await A.idle();
            done();
          } else {
            if (first) s.miss('っ');
            first = false;
            c.disabled = true; c.classList.add('wrong');
            await wait(500);
            replay();
          }
        };
        return c;
      }));
    });
  }
}
