// The grown-ups area: settings per player, progress, backup and versions.
import { el, holdButton, setLook } from '../ui.js';
import * as W from '../wardrobe.js';
import * as A from '../audio.js';
import * as S from '../store.js';
import { KANA } from '../data.js';
import * as L from '../learn.js';
import { ROW_CHARS, introduced, mastery, rowUnlocked, rowComplete, STEPS, MASTERED, stepOf, isIntroduced, charState, BASIC_ROWS } from '../learn.js';
import * as U from '../update.js';
import * as J from '../journey.js';
import * as B from '../bedtime.js';
import { app, screen, backBtn, setProfile } from '../app.js';
import { showProfiles } from './home.js';
import { showDojo } from './dojo.js';

// ================= Parent area =================
// Mochi speaks Japanese, then the same in English while the child is still learning the phrase.
export function echoSetting(st) {
  const opts = [['fade', 'Fade out as they learn (English stops once a phrase is familiar)'], ['always', 'Always'], ['off', 'Off (Japanese only)']];
  const cur = st.echo || 'fade';
  return el('div', { class: 'echo-set' }, el('div', { class: 'echo-title' }, 'Mochi says it in English too'),
    ...opts.map(([v, label]) => {
      const r = el('input', { type: 'radio', name: 'echo', value: v });
      r.checked = cur === v;
      r.onchange = () => { S.setSetting('echo', v); if (v !== 'off') A.say('sugoi', { interrupt: true }); };
      return el('label', { class: 'toggle' }, r, label);
    }));
}

export function showParent() {
  const st = S.settings();
  const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st.volume });
  vol.oninput = () => S.setSetting('volume', +vol.value);
  vol.onchange = () => A.tapKana('あ');
  // Separate volumes for Mochi's voice and for sound effects, and how fast Mochi talks.
  const slider = (key, onDone) => {
    const r = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: st[key] ?? 1 });
    r.oninput = () => S.setSetting(key, +r.value);
    r.onchange = onDone;
    return r;
  };
  const voiceVol = slider('voiceVol', () => A.say('sugoi', { interrupt: true }));
  const sfxVol = slider('sfxVol', () => A.chime(1));
  const speed = el('div', { class: 'echo-set' }, el('div', { class: 'echo-title' }, 'How fast Mochi talks'),
    ...[['normal', 'Normal'], ['slow', 'A bit slower'], ['slower', 'Slower']].map(([v, label]) => {
      const r = el('input', { type: 'radio', name: 'speechRate', value: v });
      r.checked = (st.speechRate || 'normal') === v;
      r.onchange = () => { S.setSetting('speechRate', v); A.say('fukushuu', { interrupt: true }); };
      return el('label', { class: 'toggle' }, r, label);
    }));
  const toggle = (key, label) => {
    const c = el('input', { type: 'checkbox' });
    c.checked = !!st[key];
    c.onchange = () => S.setSetting(key, c.checked);
    return el('label', { class: 'toggle' }, c, label);
  };
  const pc = (x) => Math.round((x || 0) * 100) + '%';
  const plist = el('div', { class: 'parent-profiles' }, ...S.profiles().map((p) => {
    const next = L.nextUnit(p);
    const table = el('table', { class: 'progress-table' },
      el('tr', {}, el('th', {}, ''), el('th', {}, 'Sound'), el('th', {}, 'Path step'), el('th', {}, 'Hear'), el('th', {}, 'Read'), el('th', {}, 'Write')),
      ...KANA.filter((k) => isIntroduced(p, k.h)).map((k) => {
        const c = charState(p, k.h);
        const stepTxt = c.step >= MASTERED ? '⭐ Mastered' : `${STEPS[c.step].icon} ${STEPS[c.step].name} (${c.prog}/${STEPS[c.step].need})`;
        return el('tr', {}, el('td', { class: 'kana' }, k.h), el('td', {}, k.r), el('td', {}, stepTxt),
          el('td', {}, pc(c.hear)), el('td', {}, pc(c.read)), el('td', {}, pc(c.write)));
      }));
    const locked = ROW_CHARS.findIndex((r, i) => !rowUnlocked(p, i));
    return el('details', { class: 'pp' },
      el('summary', {}, el('span', { class: 'avatar' }, p.avatar), `${p.name} — ${introduced(p).length} hiragana, ${p.stamps.length} adventures, best streak ${p.bestStreak || 0}, ${W.balance(p)} koban, ${(p.owned || []).length} of ${W.ITEMS.length} wardrobe items, on the Journey: ${(J.currentCity(p) || { stop: { en: 'trip complete' } }).stop.en} `,
        (() => { const b = el('button', { class: 'btn soft pp-progress' }, '📈 Progress'); b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); showProgress(p); }; return b; })()),
      next.hold ? el('p', { class: 'small' }, 'No new hiragana for now: waiting for the tutor (see Tutor pace below).') :
      next.rowDay ? el('p', { class: 'small' }, `Next: the row day for the ${ROW_CHARS[next.rowDay.row].label} row (every pair is at Level 2; passing the row challenge turns the row gold).`) :
      (() => { const u = next.unit; return u ? el('p', { class: 'small' }, `Now learning ${u.chars.join(' ')}: Level ${L.unitLevel(p, u) + 1} of 3 (${L.LEVELS[L.unitLevel(p, u) + 1].name}).`) : null; })(),
      locked > 0 ? el('p', { class: 'small' }, `Next row (${ROW_CHARS[locked].label}) opens when every pair in the ${ROW_CHARS[locked - 1].label} row has reached Level 3.`) : null,
      tutorPace(p),
      table,
      el('div', { class: 'row-btns' },
        holdButton('Hold to reset progress', 2500, () => { S.resetProfile(p.id); showParent(); }, 'warn'),
        holdButton('Hold to delete player', 2500, () => { S.deleteProfile(p.id); showParent(); }, 'warn')));
  }));
  screen('parent',
    el('div', { class: 'topline' }, backBtn(showProfiles), el('h2', {}, 'Grown-ups')),
    el('section', { class: 'card-sec' }, el('h3', {}, 'Settings'),
      el('label', { class: 'slider' }, 'Volume (everything)', vol),
      el('label', { class: 'slider' }, 'Mochi’s voice', voiceVol),
      el('label', { class: 'slider' }, 'Sound effects', sfxVol),
      speed,
      echoSetting(st),
      toggle('romaji', 'Show romaji hints to kids'),
      toggle('townFirst', 'Mochi’s Town opens only after that day’s Adventure'),
      toggle('openAll', 'Open everything: all hiragana in the Dojo, and Mochi’s Town (for kids who already know hiragana)'),
      toggle('reducedMotion', 'Calmer animations')),
    el('section', { class: 'card-sec' }, el('h3', {}, 'Players'), plist),
    dailyPlaySection(),
    backupSection(),
    versionSection(),
    el('section', { class: 'card-sec small' }, el('h3', {}, 'How it works'),
      el('p', {}, 'Hiragana are learned two at a time (あい, うえ, お…), one row at a time. Each pair climbs three levels: 1 · Meet & Write (tracing, then copying with a model, and hearing it among two), 2 · Hear & Read (recognising it by sound and by sight among the pairs learned so far in the row), 3 · Use & Mix (writing from memory, words, and earlier rows mixed in, so the か row keeps the あ row fresh). A level ends with a short check; one slip is fine, otherwise the check comes back next adventure. The next pair starts when this one reaches Level 3, and the next row when the whole row is gold, ending with a row challenge.'),
      el('p', {}, 'After the 46: the extra marks path. ゛ and ゜ turn known hiragana into new sounds (か → が, は → ば → ぱ), the little っ is a tiny stop (ねこ / ねっこ), and combined sounds join a hiragana with a small ゃ ゅ ょ (き + ゃ → きゃ). Marks rows are learned a whole row at a time (the shapes are already known), combined sounds two rows at a time, always next to the plain hiragana so the difference sticks. Mochi’s Town opens after the 46; town words with marks become readable as the marks are learned.'),
      el('p', {}, 'Behind the levels every hiragana still walks its own path (👀 Meet → ✍️ Trace → 🖍️ Copy → 👂 Hear it → 🔍 Read it → ✏️ Write it → 🍣 Use it → ⭐ Master); ⭐ needs correct answers on 3 separate days, because spaced practice is what makes it stick. Each adventure (8–10 min) starts with a short warm-up from earlier pairs. A child who gets nearly everything right can try the next level in the same adventure. The Dojo lets children practise any hiragana they choose.')),
    el('section', { class: 'card-sec small' }, el('h3', {}, 'Credits'),
      el('p', {}, 'Voices: VOICEVOX:四国めたん, VOICEVOX:春日部つむぎ. Stroke data: KanjiVG © Ulrich Apel (CC BY-SA 3.0). Fonts: Klee One (Fontworks), M PLUS Rounded 1c (OFL).')),
  );
}

// Tutor pace (optional): the row the child's tutor has reached. Ahead of it, no new hiragana;
// behind it, new pairs come a little sooner. Not set: the app keeps its own pace.
export function tutorPace(p) {
  const sel = el('select', { class: 'limit-select' },
    el('option', { value: '' }, 'Not set (the app’s own pace)'),
    ...ROW_CHARS.map((r, i) => el('option', { value: String(i) }, `Up to the ${r.label} row`)));
  sel.value = L.tutorRow(p) == null ? '' : String(L.tutorRow(p));
  const status = el('p', { class: 'small tutor-status' });
  const refresh = () => { const st = L.tutorStatus(p); status.textContent = st.text; status.dataset.kind = st.kind; };
  sel.onchange = () => { if (sel.value === '') delete p.tutorRow; else p.tutorRow = +sel.value; S.save(); refresh(); };
  refresh();
  return el('div', { class: 'tutor-pace' }, el('div', { class: 'limit-row' }, el('b', {}, '👩‍🏫 Tutor pace'), sel), status);
}

// Daily play limit, per player: after N Adventures or N minutes Mochi says good night.
export function dailyPlaySection() {
  const rows = S.profiles().map((p) => {
    const sel = el('select', { class: 'limit-select' }, ...B.LIMITS.map((l) => el('option', { value: l.id }, l.label)));
    sel.value = B.limitOf(p).id;
    const info = el('span', { class: 'small' });
    const extra = el('button', { class: 'btn soft small-btn' }, B.extraLabel(p));
    const refresh = () => {
      const u = B.used(p), lf = B.left(p);
      info.textContent = `Today: ${u.adv} ${u.adv === 1 ? 'Adventure' : 'Adventures'}, ${u.min} min` + (lf ? (lf.n > 0 ? ` · ${lf.n} ${lf.kind === 'adv' ? (lf.n === 1 ? 'Adventure' : 'Adventures') : 'min'} left` : ' · asleep until tomorrow') : '');
      extra.textContent = B.extraLabel(p);
      extra.style.display = lf ? '' : 'none';
    };
    sel.onchange = () => { p.limit = sel.value === 'off' ? undefined : sel.value; S.save(); refresh(); };
    extra.onclick = () => { B.addExtra(p); S.save(); refresh(); };
    refresh();
    return el('div', { class: 'limit-row' }, el('span', { class: 'avatar' }, p.avatar), el('b', {}, p.name), sel, info, extra);
  });
  return el('section', { class: 'card-sec' }, el('h3', {}, '🌙 Daily play'),
    el('p', { class: 'small' }, 'When the limit is reached, Mochi gets sleepy and says good night, and that player’s home sleeps until tomorrow. A game that has started is always allowed to finish. Minutes count all time in the app (not this page). Every Adventure also ends with a “Done for today” button.'),
    ...rows);
}

// ---------------- Progress page (grown-ups) ----------------
// For one player: hiragana per row, the weakest five and what they get mixed up with,
// the days played lately and time spent, and a button to practise the weak ones.
export const fmtMin = (sec) => { const m = Math.round(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export function weakest(p, n = 5) {
  return introduced(p).filter((h) => stepOf(p, h) < MASTERED || mastery(p, h) < 0.9 || mixupsOf(p, h).some((x) => x.n >= 2))
    .map((h) => [mastery(p, h) - Math.min(0.3, mixupsOf(p, h).reduce((a, x) => a + x.n, 0) * 0.04), h])
    .sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}
export function mixupsOf(p, h) {
  return Object.entries(p.mixups || {}).map(([k, v]) => ({ pair: k.split('|'), n: v.n }))
    .filter((x) => x.pair.includes(h)).sort((a, b) => b.n - a.n)
    .map((x) => ({ other: x.pair[0] === h ? x.pair[1] : x.pair[0], n: x.n }));
}
export function showProgress(p) {
  const days = p.days || {};
  const today = new Date();
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() - (13 - i)); return d; });
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const week = last14.slice(7).map((d) => days[keyOf(d)]).filter(Boolean);
  const weekSec = week.reduce((a, d) => a + d.s, 0);
  const allSec = Object.values(days).reduce((a, d) => a + d.s, 0);
  const maxSec = Math.max(600, ...last14.map((d) => (days[keyOf(d)] || {}).s || 0));
  const met = introduced(p);
  const mastered = met.filter((h) => stepOf(p, h) >= MASTERED).length;

  // Rows: the 46, then any marks rows that have been started.
  const rows = ROW_CHARS.map((r, ri) => ({ r, ri, met: r.chars.filter((h) => isIntroduced(p, h)).length, star: r.chars.filter((h) => stepOf(p, h) >= MASTERED).length }))
    .filter((x) => x.ri < BASIC_ROWS || x.met > 0);
  const rowEl = el('div', { class: 'pg-rows' }, ...rows.map(({ r, ri, met: m, star }) => el('div', { class: 'pg-row' + (rowComplete(p, ri) ? ' gold' : '') },
    el('span', { class: 'pg-row-label kana' }, r.label),
    el('span', { class: 'pg-row-chars kana' }, ...r.chars.map((h) => el('span', { class: stepOf(p, h) >= MASTERED ? 'star' : isIntroduced(p, h) ? 'met' : '' }, h))),
    el('span', { class: 'pg-row-bar' }, el('i', { style: { width: `${(m / r.chars.length) * 100}%` } }), el('b', { style: { width: `${(star / r.chars.length) * 100}%` } })),
    el('span', { class: 'pg-row-n' }, `${m}/${r.chars.length}`))));

  const weak = weakest(p);
  const weakEl = weak.length ? el('div', { class: 'pg-weak' }, ...weak.map((h) => {
    const mix = mixupsOf(p, h)[0];
    return el('div', { class: 'pg-weak-card' },
      el('span', { class: 'pg-weak-kana kana' }, h),
      el('span', { class: 'pg-weak-ring', style: { '--prog': mastery(p, h) } }),
      el('span', { class: 'pg-weak-step' }, `${STEPS[Math.min(stepOf(p, h), STEPS.length - 1)].icon} ${STEPS[Math.min(stepOf(p, h), STEPS.length - 1)].name}`),
      mix ? el('span', { class: 'pg-mix kana' }, `mixes up ${h} / ${mix.other}`, el('small', {}, ` ×${mix.n}`)) : el('span', { class: 'pg-mix none' }, 'no mix-ups'));
  })) : el('p', { class: 'small' }, 'Nothing weak yet. Keep going!');

  const topMix = Object.entries(p.mixups || {}).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  const mixEl = topMix.length ? el('div', { class: 'pg-mixlist' }, ...topMix.map(([k, v]) => el('span', { class: 'pg-mixpill kana' }, k.replace('|', ' / '), el('small', {}, ` ×${v.n}`)))) : null;

  const bars = el('div', { class: 'pg-days' }, ...last14.map((d) => {
    const x = days[keyOf(d)];
    const isToday = keyOf(d) === keyOf(today);
    return el('div', { class: 'pg-day' + (x ? ' on' : '') + (isToday ? ' today' : '') },
      el('span', { class: 'pg-day-min' }, x ? `${Math.max(1, Math.round(x.s / 60))}′` : ''),
      el('span', { class: 'pg-day-bar' }, el('i', { style: { height: `${x ? Math.max(6, (x.s / maxSec) * 100) : 0}%` } })),
      el('span', { class: 'pg-day-name' }, isToday ? 'today' : d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)));
  }));

  const practise = el('button', { class: 'btn big' }, '🎯 Practise these in the Dojo');
  practise.disabled = !weak.length;
  practise.onclick = () => {
    const pick = [...new Set([...weak, ...weak.map((h) => (mixupsOf(p, h)[0] || {}).other).filter((h) => h && isIntroduced(p, h))])].slice(0, 8);
    p.dojoSel = pick; S.save();
    setProfile(p); A.setEchoProfile(p); setLook(W.lookOf(p)); S.setLastProfile(p.id);
    showDojo();
  };
  screen('progress',
    el('div', { class: 'topline' }, backBtn(showParent), el('span', { class: 'pg-avatar' }, p.avatar), el('h2', {}, `${p.name}’s progress`)),
    el('div', { class: 'pg-stats' },
      el('div', { class: 'pg-stat' }, el('b', {}, String(met.length)), 'hiragana met'),
      el('div', { class: 'pg-stat' }, el('b', {}, String(mastered)), '⭐ mastered'),
      el('div', { class: 'pg-stat' }, el('b', {}, String(p.stamps.length)), 'adventures'),
      el('div', { class: 'pg-stat' }, el('b', {}, fmtMin(weekSec)), `this week · ${week.length} day${week.length === 1 ? '' : 's'}`),
      el('div', { class: 'pg-stat' }, el('b', {}, fmtMin(allSec)), 'in total')),
    el('div', { class: 'pg-grid' },
      el('section', { class: 'card-sec pg-sec' }, el('h3', {}, 'Hiragana per row'), el('p', { class: 'small' }, 'Light: met · dark: ⭐ mastered'), rowEl,
        L.tutorRow(p) != null ? el('p', { class: 'small tutor-status', 'data-kind': L.tutorStatus(p).kind }, '👩‍🏫 ', L.tutorStatus(p).text) : null),
      el('div', { class: 'pg-col' },
        el('section', { class: 'card-sec pg-sec' }, el('h3', {}, 'Needs practice'), weakEl, mixEl ? el('p', { class: 'small' }, 'Most mixed-up pairs:') : null, mixEl, el('div', { class: 'center' }, practise)),
        el('section', { class: 'card-sec pg-sec' }, el('h3', {}, 'Last two weeks'), bars,
          el('p', { class: 'small' }, 'Minutes on screen per day (Adventures, Dojo and Town). Short, regular days work best.')))));
}

// ---------------- Backup and restore ----------------
// Everything lives on this tablet only, so a backup file is the way to keep progress safe
// (cleared browser data, a new tablet, moving to the app version).
export function backupSection() {
  const when = S.lastBackup();
  const days = when ? Math.floor((Date.now() - when) / 864e5) : null;
  const last = el('p', { class: days === null || days > 14 ? 'backup-due' : '' },
    days === null ? 'No backup made yet.' : days === 0 ? 'Last backup: today.' : `Last backup: ${days} day${days > 1 ? 's' : ''} ago.`);
  const status = el('span', { class: 'small' });
  const save = el('button', { class: 'btn' }, '💾 Back up now');
  save.onclick = async () => {
    const data = JSON.stringify(S.backupData(), null, 1);
    const name = `hiragana-quest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    // In the Android app the file goes straight into Downloads/Hiragana Quest.
    if (window.HQAndroid) {
      const where = window.HQAndroid.saveFile(name, data);
      status.textContent = where ? `Saved as ${name} in ${where}.` : 'The backup could not be saved.';
      if (where) { last.textContent = 'Last backup: today.'; last.className = ''; }
      return;
    }
    const file = new File([data], name, { type: 'application/json' });
    // On a tablet the share sheet lets you save it to Drive, email it, etc.
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Hiragana Quest backup' });
        status.textContent = 'Backup shared. Keep it somewhere safe!';
        last.textContent = 'Last backup: today.'; last.className = '';
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') { status.textContent = 'Backup not shared.'; return; } }
    const a = el('a', { href: URL.createObjectURL(file), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status.textContent = `Saved as ${name} (in Downloads).`;
    last.textContent = 'Last backup: today.'; last.className = '';
  };
  const input = el('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
  const load = el('button', { class: 'btn soft' }, '📂 Restore from a backup');
  load.onclick = () => input.click();
  input.onchange = async () => {
    const f = input.files && input.files[0];
    input.value = '';
    if (!f) return;
    let r;
    try { r = S.readBackup(JSON.parse(await f.text())); } catch (e) { r = { ok: false, why: 'This file could not be read.' }; }
    if (!r.ok) { status.textContent = r.why; return; }
    restoreChooser(r);
  };
  return el('section', { class: 'card-sec small' }, el('h3', {}, 'Backup'), last,
    el('p', {}, 'Progress is saved only on this tablet. Make a backup now and then, and before clearing the browser, changing tablets or installing the app version. Restoring brings back the players you choose from the file.'),
    el('div', { class: 'row-btns' }, save, load, status), input);
}

export function restoreChooser(r) {
  const picks = new Map(r.players.map((p) => [p.id, true]));
  const settingsBox = el('input', { type: 'checkbox' });
  const rows = r.players.map((p) => {
    const here = S.getProfile(p.id);
    const box = el('input', { type: 'checkbox', checked: true });
    box.onchange = () => picks.set(p.id, box.checked);
    const known = Object.values(p.chars || {}).filter((c) => c.intro).length;
    return el('label', { class: 'restore-row' }, box,
      el('span', { class: 'avatar' }, p.avatar || '🙂'),
      el('span', { class: 'restore-who' }, el('b', {}, p.name), el('small', {}, `${known} hiragana · ${(p.stamps || []).length} adventures · ${p.coins || 0} koban`)),
      el('span', { class: 'restore-note' + (here ? ' replace' : '') }, here ? `replaces ${here.name} on this tablet` : 'new on this tablet'));
  });
  const saved = r.saved ? new Date(r.saved).toLocaleDateString() : 'unknown date';
  const box = el('div', { class: 'modal-back' }, el('div', { class: 'modal restore-modal' },
    el('h3', {}, 'Restore players'),
    el('p', { class: 'small' }, `Backup from ${saved}. Choose who to bring back:`),
    el('div', { class: 'restore-list' }, ...rows),
    r.settings ? el('label', { class: 'restore-row slim' }, settingsBox, 'Also restore the grown-up settings') : null,
    el('div', { class: 'row-btns' },
      el('button', { class: 'btn soft', onclick: () => box.remove() }, 'Cancel'),
      holdButton('Hold to restore', 1500, () => {
        const chosen = r.players.filter((p) => picks.get(p.id));
        if (!chosen.length) { box.remove(); return; }
        S.restorePlayers(chosen, settingsBox.checked ? r.settings : null);
        location.reload();      // start fresh with the restored players
      }))));
  app.append(box);
}

export function versionSection() {
  if (window.HQAndroid) return apkVersionSection();
  const info = el('p', {}, 'Version: …');
  const status = el('span', { class: 'small' });
  const btn = el('button', { class: 'btn soft' }, 'Check for updates');
  btn.onclick = async () => {
    status.textContent = 'Checking…';
    const r = await U.checkNow();
    status.textContent = { latest: 'You have the newest version.', offline: 'No internet right now.', failed: 'The download didn’t finish. It will try again next time.', unsupported: 'Updates aren’t available here.', updating: 'Updating…' }[r] || '';
  };
  U.currentVersion().then((v) => {
    info.textContent = v ? `Version ${v.version} · built ${v.built}${v.notes ? ` · ${v.notes}` : ''}` : 'Version: development copy';
  });
  return el('section', { class: 'card-sec small' }, el('h3', {}, 'App version'), info,
    el('p', {}, 'The app checks for a new version every time it starts, and again when you come back to it. New versions install only on the players or home screen, never in the middle of a game.'),
    el('div', { class: 'row-btns' }, btn, status));
}

// The Android app updates itself from the GitHub releases (see android/ and .github/workflows).
export function apkVersionSection() {
  const status = el('span', { class: 'small' });
  const btn = el('button', { class: 'btn soft' }, 'Check for updates');
  window.hqApkStatus = (r) => {
    status.textContent = { checking: 'Checking…', latest: 'You have the newest version.', offline: 'No internet right now.', failed: 'Couldn’t check right now. It will try again next time.', downloading: 'Downloading the new version…', ready: 'A new version is ready to install.' }[r] || '';
  };
  btn.onclick = () => { status.textContent = 'Checking…'; window.HQAndroid.checkUpdate(); };
  const info = el('p', {}, `Android app ${window.HQAndroid.versionCode()} · version ${window.HQAndroid.version()}`);
  return el('section', { class: 'card-sec small' }, el('h3', {}, 'App version'), info,
    el('p', {}, 'The app checks GitHub for a new version every time it starts. A new version downloads in the background; then Android asks before installing it. Progress is kept.'),
    el('div', { class: 'row-btns' }, btn, status));
}
