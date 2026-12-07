// Daily play limit (set by a grown-up, per player): after N Adventures or N minutes Mochi gets
// sleepy and says good night, and that player's home stays asleep until tomorrow. A game that is
// running is always allowed to finish first. A grown-up can add a bit more for today.
import { dayKey } from './session.js';

export const LIMITS = [
  { id: 'off', label: 'No limit' },
  { id: 'adv1', kind: 'adv', n: 1, label: '1 Adventure a day' },
  { id: 'adv2', kind: 'adv', n: 2, label: '2 Adventures a day' },
  { id: 'adv3', kind: 'adv', n: 3, label: '3 Adventures a day' },
  { id: 'min15', kind: 'min', n: 15, label: '15 minutes a day' },
  { id: 'min20', kind: 'min', n: 20, label: '20 minutes a day' },
  { id: 'min30', kind: 'min', n: 30, label: '30 minutes a day' },
  { id: 'min45', kind: 'min', n: 45, label: '45 minutes a day' },
  { id: 'min60', kind: 'min', n: 60, label: '60 minutes a day' },
];
export const limitOf = (p) => LIMITS.find((l) => l.id === p.limit) || LIMITS[0];

const today = (p) => (p.days && p.days[dayKey()]) || {};
const isToday = (t) => new Date(t).toDateString() === new Date().toDateString();
// What has been played today: Adventures finished and minutes in the app.
export function used(p) {
  return { adv: (p.stamps || []).filter((s) => isToday(s.date)).length, min: Math.floor((today(p).app || 0) / 60) };
}
// How much is allowed today, including any extra a grown-up added.
export function allowed(p) {
  const l = limitOf(p);
  if (!l.kind) return null;
  const extra = today(p).extra || 0;
  return { kind: l.kind, n: l.n + extra };
}
// null = no limit; otherwise how much is left (Adventures or minutes).
export function left(p) {
  const a = allowed(p);
  if (!a) return null;
  const u = used(p);
  return { kind: a.kind, n: Math.max(0, a.n - (a.kind === 'adv' ? u.adv : u.min)) };
}
export const reached = (p) => { const l = left(p); return !!l && l.n <= 0; };

// A grown-up gives a bit more for today: one Adventure or 15 minutes.
export function addExtra(p) {
  const l = limitOf(p);
  if (!l.kind) return;
  const k = dayKey();
  p.days = p.days || {};
  const d = (p.days[k] = p.days[k] || {});
  d.extra = (d.extra || 0) + (l.kind === 'adv' ? 1 : 15);
}
export const extraLabel = (p) => (limitOf(p).kind === 'adv' ? '+1 Adventure today' : '+15 minutes today');
