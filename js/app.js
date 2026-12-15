// The app's frame: the stage, the current screen, the player playing, and the Back button.
import { el, icon, keepAwake } from './ui.js';
import * as A from './audio.js';
import * as U from './update.js';

export const app = document.getElementById('app');

export let profile = null;

export function screen(cls, ...children) {
  const n = el('div', { class: `screen ${cls}` }, ...children);
  app.replaceChildren(n);
  keepAwake(false);
  U.safeScreen(cls === 'home' || cls === 'profiles');
  return n;
}

// ---- 1280x800 stage, scaled evenly to fit the screen (1.5x on a 1920x1200 tablet) ----
export const DESIGN_W = 1280, DESIGN_H = 800;
export function fitStage() {
  const s = Math.min(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H);
  document.documentElement.style.setProperty('--scale', s);
}
fitStage();
window.addEventListener('resize', fitStage);
window.addEventListener('orientationchange', () => setTimeout(fitStage, 200));
// No long-press menus or accidental text selection on the tablet.
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, .screen.parent')) e.preventDefault(); });
export function backBtn(fn, label = 'Back') {
  const b = el('button', { class: 'icon-btn back', 'aria-label': label, html: icon('back') });
  b.addEventListener('click', fn);
  return b;
}

// First tap anywhere unlocks audio on mobile browsers.
document.addEventListener('pointerdown', () => A.unlockAudio(), { once: true, capture: true });
export function setProfile(v) { profile = v; return v; }
