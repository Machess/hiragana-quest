// Reading a picture book: the child reads each page first (any hiragana can be tapped to hear
// it), then taps 🔊 and Mochi reads it aloud while the picture and its meaning appear.
import { el, mochi, said, petals } from './ui.js';
import * as A from './audio.js';
import { BOOKS, bookAudio } from './books.js';
import { hasSound, kana } from './learn.js';
import { cityById } from './journey.js';
import { save } from './store.js';

// "おおきな たこ" → ['お','お','き','な',' ','た','こ'] (きゃ stays one unit).
export const unitsOf = (t) => t.match(/.[ゃゅょ]?/gu) || [];

// view(cls, ...children) shows one page; pages: which page numbers to read (all by default).
export function readBook(p, id, { view, pages = null, again = false } = {}) {
  const book = BOOKS[id];
  const list = pages || book.pages.map((_, i) => i);
  const st = cityById(id);
  const title = el('div', { class: 'bk-title' }, el('span', { class: 'kana' }, book.title), el('small', {}, st ? st.en : ''));
  return new Promise((done) => {
    let k = 0;
    function page() {
      const i = list[k];
      const pg = book.pages[i];
      const pic = el('div', { class: 'bk-pic hidden' }, el('span', { class: 'bk-q' }, '?'));
      const text = el('div', { class: 'bk-text' }, ...unitsOf(pg.t).map((u) => {
        if (u === ' ') return el('span', { class: 'bk-space' });
        if (!kana(u)) return el('span', { class: 'bk-punct' }, u);
        const b = el('button', { class: 'bk-kana kana', 'aria-label': u }, u);
        if (hasSound(u)) b.onclick = () => { A.tapKana(u); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
        return b;
      }));
      const m = mochi(k === 0 ? 'happy' : 'idle', 'md');
      const bubble = el('div', { class: 'bubble' }, ...(k === 0 && !pages ? said('yondemite') : ['Read it, then tap 🔊']));
      const check = el('button', { class: 'btn big bk-check' }, '🔊 Check with Mochi');
      const row = el('div', { class: 'row-btns bk-btns' }, check);
      view('book',
        el('div', { class: 'bk-head' }, title, el('span', { class: 'bk-no' }, `${k + 1} / ${list.length}`)),
        el('div', { class: 'bk-page' }, pic, el('div', { class: 'bk-right' }, text, el('div', { class: 'bk-mochi' }, m, bubble))),
        row);
      if (k === 0 && !pages) A.say('yondemite', { lead: 400 });
      check.onclick = () => {
        check.remove();
        pic.classList.remove('hidden');
        pic.replaceChildren(el('span', { class: 'bk-emoji' }, pg.pic), el('span', { class: 'bk-en' }, pg.en));
        text.classList.add('read');
        A.play(bookAudio(id, i), { interrupt: true });
        m.hop && m.hop();
        const hear = el('button', { class: 'btn soft bk-hear', 'aria-label': 'Hear it again' }, '🔊');
        hear.onclick = () => A.play(bookAudio(id, i), { interrupt: true });
        const next = A.afterSpeech(el('button', { class: 'btn big' }, k + 1 < list.length ? 'Next ▶' : 'The end'));
        next.onclick = () => { k++; if (k < list.length) page(); else end(); };
        row.replaceChildren(hear, next);
      };
    }
    function end() {
      p.books = p.books || {};
      const b = (p.books[id] = p.books[id] || { reads: 0 });
      if (!pages) b.reads++;
      b.last = Date.now();
      save();
      const m = mochi('stars', 'md');
      const ok = A.afterSpeech(el('button', { class: 'btn big' }, again ? 'Back' : 'On we go!'));
      view('book bk-end',
        el('div', { class: 'bk-head' }, title),
        el('div', { class: 'bk-end-row' }, m, el('div', { class: 'bubble' }, ...said('oshimai'))),
        el('div', { class: 'bk-thumbs' }, ...list.map((i) => el('div', { class: 'bk-thumb' },
          el('span', { class: 'bk-emoji' }, book.pages[i].pic), el('span', { class: 'kana' }, book.pages[i].t)))),
        el('div', { class: 'center' }, ok));
      A.chime(1); petals(10);
      A.say('oshimai', { lead: 300 });
      ok.onclick = () => done();
    }
    page();
  });
}
