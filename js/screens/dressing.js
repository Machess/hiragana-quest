// Mochi's Dressing Room.
import { el, dimUnknown, mochi, petals, onTap, speakerIcon, setLook, kobanPill, overlay, said, toast } from '../ui.js';
import * as W from '../wardrobe.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import { isIntroduced } from '../learn.js';
import { profile, screen, backBtn } from '../app.js';
import { showHome } from './home.js';

// ================= Mochi's Dressing Room =================
// Earn koban by learning, spend them on anything. Trying on is always free.
export const DEFAULTS = {
  costume: { name: 'なし', en: 'no costume' },
  color: { name: 'しろ', en: 'classic' }, hat: { name: 'なし', en: 'no hat' }, item: { name: 'なし', en: 'nothing' },
  reaction: { name: 'ぴょこ', en: 'hop' }, celebration: { name: 'さくら', en: 'sakura petals' },
};
// Hiragana name with characters the child hasn't met yet shown dimmed.
export function kanaName(p, name) {
  return el('span', { class: `kana iname ${name.length > 6 ? 'long' : ''}` }, ...dimUnknown(name, (c) => isIntroduced(p, c)));
}

export function showDressingRoom(startCat = 'color', startId, back = () => showHome()) {
  const p = profile;
  let cat = startCat;
  let selected = startId || W.lookOf(p)[cat] || null;
  const stageMochi = mochi('happy', 'xl', W.lookOf(p));
  const nameRow = el('div', { class: 'dr-name' });
  const actions = el('div', { class: 'dr-actions' });
  const tabs = el('div', { class: 'tabs dr-tabs' });
  const grid = el('div', { class: 'dr-grid' });
  const purse = kobanPill(W.balance(p), 'big');
  // Plain Mochi: everything off in one tap; all bought things stay in the wardrobe.
  const plainBtn = el('button', { class: 'btn soft dr-plain' }, '🔄 Plain Mochi');
  plainBtn.onclick = () => {
    W.plain(p);
    setLook(W.lookOf(p));
    selected = null;
    stageMochi.react('r-hop');
    toast(el('span', {}, 'Back to plain Mochi. Everything you bought is still yours!'), 2200);
    render();
  };

  const preview = () => ({ ...W.lookOf(p), [cat]: selected });
  const sayName = (id) => (id ? A.play(`audio/wardrobe/${id}.mp3`, { interrupt: true }) : null);

  function renderStage() {
    stageMochi.setLook(preview());
    const it = selected ? W.item(selected) : null;
    const d = it || DEFAULTS[cat];
    const sp = el('button', { class: 'speaker', 'aria-label': 'Say the name', html: speakerIcon() });
    onTap(sp, () => sayName(selected));
    nameRow.replaceChildren(kanaName(p, d.name), it ? sp : '', el('span', { class: 'iname-en' }, d.en));
    const worn = W.lookOf(p)[cat] === selected;
    const ownedIt = !it || W.owns(p, it.id);
    actions.replaceChildren();
    if (ownedIt) {
      if (worn) {
        actions.append(el('span', { class: 'dr-wearing' }, '✓ Mochi is wearing this'));
      } else {
        const wearBtn = el('button', { class: 'btn big' }, it ? 'Wear it' : 'Choose this');
        wearBtn.onclick = () => {
          if (it) W.wear(p, it.id); else W.takeOff(p, cat);
          setLook(W.lookOf(p));
          const line = (it && it.line) || 'niau';
          stageMochi.react(); A.say(line, { interrupt: true }); toast(el('span', {}, ...said(line)), 1800);
          render();
        };
        actions.append(wearBtn);
      }
    } else if (W.balance(p) >= it.price) {
      const buyBtn = el('button', { class: 'btn big buy' }, 'Buy for ', kobanPill(it.price));
      buyBtn.onclick = () => confirmBuy(it);
      actions.append(buyBtn);
    } else {
      const need = it.price - W.balance(p);
      actions.append(el('div', { class: 'dr-need' },
        el('span', { class: 'wish-bar wide' }, el('i', { style: { transform: `scaleX(${W.balance(p) / it.price})` } })),
        el('span', {}, `${W.balance(p)} / ${it.price} koban · ${need} more to go`)));
      const wishBtn = el('button', { class: 'btn soft' }, p.wish === it.id ? '⭐ Saving for this' : '⭐ Save for this');
      wishBtn.onclick = () => { p.wish = p.wish === it.id ? null : it.id; S.save(); renderStage(); };
      actions.append(wishBtn);
    }
  }

  function confirmBuy(it) {
    const box = el('div', { class: 'modal-back' }, el('div', { class: 'modal' },
      mochi('happy', 'md', { ...W.lookOf(p), [it.cat]: it.id }),
      el('p', { class: 'modal-text' }, 'Buy ', kanaName(p, it.name), ' for ', kobanPill(it.price), '?'),
      el('p', { class: 'small' }, `You'll have ${W.balance(p) - it.price} koban left.`),
      el('div', { class: 'row-btns' },
        el('button', { class: 'btn soft', onclick: () => box.remove() }, 'Not now'),
        el('button', { class: 'btn', onclick: () => {
          box.remove();
          if (!W.buy(p, it.id)) return;
          setLook(W.lookOf(p));
          A.clink(); A.chime(1); petals(16, it.cat === 'celebration' ? it.id : null);
          const line = it.line || 'kawaii';
          stageMochi.react(); A.say(line, { interrupt: true }); toast(el('span', {}, ...said(line)), 1800);
          render();
        } }, 'Buy!'))));
    overlay().append(box);
  }

  function card(id) {
    const it = id ? W.item(id) : null;
    const d = it || DEFAULTS[cat];
    const look = { ...W.lookOf(p), [cat]: id };
    let pic;
    if (cat === 'celebration') {
      pic = el('div', { class: 'dr-cele' }, ...Array.from({ length: 5 }, (_, i) =>
        el('span', { class: `petal ${id || 'e-sakura'} still`, style: { left: `${12 + i * 17}%`, top: `${[20, 55, 10, 45, 25][i]}%`, '--c': ['#f6b7c4', '#9cc8e8', '#ffe08a', '#b9dca0', '#f6b7c4'][i] } })));
    } else {
      pic = mochi(cat === 'reaction' && (id === 'r-wink' || id === 'r-sparkle') ? (id === 'r-wink' ? 'wink' : 'stars') : 'idle', 'card', look);
    }
    const worn = W.lookOf(p)[cat] === id;
    const status = !it ? (worn ? el('span', { class: 'tag on' }, '✓ Wearing') : el('span', { class: 'tag' }, 'Free'))
      : W.owns(p, id) ? el('span', { class: `tag ${worn ? 'on' : 'own'}` }, worn ? '✓ Wearing' : 'Yours')
        : el('span', { class: 'tag price' }, kobanPill(it.price), p.wish === id ? ' ⭐' : '');
    const b = el('button', { class: `dr-card ${selected === id ? 'sel' : ''} ${it && !W.owns(p, id) ? 'shop' : ''}`, 'data-id': id || '' },
      pic, kanaName(p, d.name), status);
    onTap(b, () => {
      selected = id;
      grid.querySelectorAll('.dr-card').forEach((x) => x.classList.toggle('sel', x === b));
      renderStage();
      if (cat === 'reaction') stageMochi.react(id || 'r-hop');
      else if (cat === 'celebration') petals(12, id || 'e-sakura');
      sayName(id);
      // Costumes show off: their own move, their line and their celebration.
      if (cat === 'costume' && it) { stageMochi.react(); A.say(it.line); petals(10, W.celebrationOf({ costume: id })); }
    });
    return b;
  }

  function render() {
    purse.querySelector('b').textContent = W.balance(p);
    tabs.replaceChildren(...W.CATS.map((c) => {
      const t = el('button', { class: `tab dr-tab ${c.id === cat ? 'on' : ''}` }, el('span', { class: 'emoji' }, c.icon), c.name);
      t.onclick = () => { cat = c.id; selected = W.lookOf(p)[cat] || null; render(); };
      return t;
    }));
    grid.replaceChildren(card(null), ...W.ITEMS.filter((x) => x.cat === cat).map((x) => card(x.id)));
    const lk = W.lookOf(p);
    plainBtn.style.visibility = Object.values(lk).some(Boolean) ? 'visible' : 'hidden';
    renderStage();
  }

  screen('dressing',
    el('div', { class: 'topline' }, backBtn(back), el('h2', {}, 'Mochi’s Dressing Room'), purse),
    el('div', { class: 'dr-body' },
      el('div', { class: 'dr-stage' }, el('div', { class: 'dr-rug' }), stageMochi, nameRow, actions, plainBtn),
      el('div', { class: 'dr-shop' }, tabs, grid,
        el('p', { class: 'small dr-how' }, 'Earn koban: 1 for every 5 right answers · 3 for each adventure · 1 for each path step · 5 for each ⭐ · 10 for a gold row'))));
  render();
}
