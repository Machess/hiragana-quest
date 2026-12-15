// Persistent state: profiles, progress, settings. Everything lives in localStorage.
const KEY = 'hiraganaQuest.v1';

const defaultState = () => ({
  profiles: [],
  settings: { volume: 1, romaji: false, reducedMotion: false, openAll: false, echo: 'fade', townFirst: true },
  lastProfileId: null,
});

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    return { ...defaultState(), ...s, settings: { ...defaultState().settings, ...(s.settings || {}) } };
  } catch (e) {
    console.warn('Could not load save data', e);
    return defaultState();
  }
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { console.warn('Could not save', e); }
}

// Ask the browser to keep our data even under storage pressure.
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* not offered: progress is still saved */ }

export const getState = () => state;
export const settings = () => state.settings;
export function setSetting(k, v) { state.settings[k] = v; save(); }

export const profiles = () => state.profiles;
export const getProfile = (id) => state.profiles.find((p) => p.id === id);

export function createProfile(name, avatar, color) {
  const p = {
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: name.trim().slice(0, 16) || 'Player',
    avatar, color,
    created: Date.now(),
    chars: {},          // h -> { hear, write, intro, last, seen }
    trophies: {},       // h -> 1 bronze | 2 silver | 3 gold (never goes down)
    rowTrophies: {},    // rowId -> true
    stamps: [],         // { date, chars: [h...] }
    mochiSpeed: 5200,   // karuta: ms before Mochi grabs a card (adapts)
    bestStreak: 0,
  };
  state.profiles.push(p);
  save();
  return p;
}

export function deleteProfile(id) {
  state.profiles = state.profiles.filter((p) => p.id !== id);
  if (state.lastProfileId === id) state.lastProfileId = null;
  save();
}

export function resetProfile(id) {
  const p = getProfile(id);
  if (!p) return;
  Object.assign(p, { chars: {}, trophies: {}, rowTrophies: {}, stamps: [], mochiSpeed: 5200, bestStreak: 0, dojoSel: [], coins: 0, coinProg: 0, owned: [], look: {}, wish: null });
  save();
}

export function setLastProfile(id) { state.lastProfileId = id; save(); }

// ---------------- Backup and restore ----------------
// A backup is one JSON file with every player and the settings. Restoring adds the chosen
// players from the file, replacing a player with the same id (same child, older or newer save).
const BACKUP_APP = 'hiragana-quest';
export function backupData() {
  state.lastBackup = Date.now();
  save();
  return { app: BACKUP_APP, format: 1, saved: new Date().toISOString(), state: JSON.parse(JSON.stringify(state)) };
}
// Checks a parsed file. Returns { ok, players, settings } or { ok: false, why }.
export function readBackup(obj) {
  if (!obj || obj.app !== BACKUP_APP || !obj.state || !Array.isArray(obj.state.profiles)) return { ok: false, why: 'This is not a Hiragana Quest backup file.' };
  const players = obj.state.profiles.filter((p) => p && p.id && typeof p.name === 'string' && p.chars && typeof p.chars === 'object');
  if (!players.length) return { ok: false, why: 'There are no players in this backup.' };
  return { ok: true, players, settings: obj.state.settings || null, saved: obj.saved };
}
export function restorePlayers(players, withSettings = null) {
  for (const p of players) {
    const i = state.profiles.findIndex((x) => x.id === p.id);
    const copy = JSON.parse(JSON.stringify(p));
    if (i >= 0) state.profiles[i] = copy; else state.profiles.push(copy);
  }
  if (withSettings) state.settings = { ...defaultState().settings, ...withSettings };
  save();
}
export const lastBackup = () => state.lastBackup || 0;

// Dates: "today" as the string saved in p.reviewDay / masterStart, and whether a time is today.
export const todayStr = () => new Date().toDateString();
export const isToday = (t) => new Date(t).toDateString() === todayStr();
