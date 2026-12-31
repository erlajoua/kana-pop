import { GUESSED_COMBO_MAX_LEVEL, INTERVALS, KNOWN_LEVEL, MAX_LEVEL, STEADY_RUN, DAY, HOUR } from '../conf.js';
import { kanaById, unitById, unitsForScript } from '../data/kana.js';
import { words, wordById } from '../data/words.js';

export const emptyStore = () => ({
  script: 'both', sound: true, effects: true, draw: false, target: null, settingsAt: 0,
  days: 0, lastDay: '', lastPlayed: 0,
  skills: {}, words: {}, phrases: {}, mixups: {}, finds: [], sinceFind: 0,
  spam: { blocks: ['voyelles'], mode: 'quiz' }, picks: {}, welcomed: false, returning: false, combosTaught: false
});

export const localDay = now => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function migrateLegacy(legacy, now) {
  const store = emptyStore();
  if (!legacy) return store;
  store.script = legacy.script || store.script;
  store.sound = legacy.sound !== false;
  store.days = legacy.streak || 0;
  store.lastDay = legacy.lastDay || '';
  for (const id of Object.keys(legacy.seen || {})) {
    if (kanaById.has(id)) store.skills[id] = { s: legacy.mastered?.[id] ? KNOWN_LEVEL : 1, due: now };
    if (wordById.has(id) && legacy.mastered?.[id]) store.words[id] = { s: 1, due: now };
  }
  store.returning = Object.keys(store.skills).length > 0;
  return store;
}

export function forgetGuessedCombos(store) {
  if (store.combosTaught) return store;
  const kept = Object.entries(store.skills)
    .filter(([id, skill]) => kanaById.get(id)?.group !== 'combo' || skill.s > GUESSED_COMBO_MAX_LEVEL);
  return { ...store, skills: Object.fromEntries(kept), combosTaught: true };
}

export const runOf = entry => entry.run ?? entry.s + 1;
export const freshEntry = now => ({ s: 0, due: now, at: now, since: now, run: 0 });

export function grade(entry, ok, now) {
  const { s, due } = entry || freshEntry(0);
  const run = entry ? runOf(entry) : 0;
  const mark = { at: now, since: entry ? entry.since || 0 : now, run: ok ? Math.min(run + 1, STEADY_RUN) : 0 };
  if (ok) {
    const climbs = s < KNOWN_LEVEL || due <= now;
    const next = climbs ? Math.min(s + 1, MAX_LEVEL) : s;
    return { ...mark, s: next, due: climbs ? now + INTERVALS[next] : due };
  }
  if (s <= 1) return { ...mark, s, due: now };
  return { ...mark, s: Math.max(1, s - 2), due: now };
}

export const levelOf = (store, kanaId) => store.skills[kanaId]?.s ?? -1;
export const isSeen = (store, kanaId) => levelOf(store, kanaId) >= 0;
export const isKnown = (store, kanaId) => levelOf(store, kanaId) >= KNOWN_LEVEL;
export const missingKana = (store, word) => word.kanaIds.filter(id => levelOf(store, id) < 1).map(id => kanaById.get(id));
export const isReadable = (store, word) => word.kanaIds.every(id => levelOf(store, id) >= 1);

export const inScript = (store, item) => store.script === 'both' || item.script === store.script;
export const seenKana = store => Object.keys(store.skills).map(id => kanaById.get(id)).filter(k => k && inScript(store, k));
export const fragileKana = store => seenKana(store).filter(k => !isKnown(store, k.id));
export const dueKana = (store, now) => seenKana(store)
  .filter(k => store.skills[k.id].due <= now)
  .sort((a, b) => store.skills[a.id].s - store.skills[b.id].s || store.skills[a.id].due - store.skills[b.id].due);
export const readableWords = store => words.filter(w => inScript(store, w) && isReadable(store, w));
export const knownWords = store => words.filter(w => store.words[w.id]?.s >= 1);

export function unitState(store, unit) {
  const known = unit.kana.filter(k => isKnown(store, k.id)).length;
  const seen = unit.kana.filter(k => isSeen(store, k.id)).length;
  return { known, seen, total: unit.kana.length, done: known === unit.kana.length };
}

export function currentUnit(store) {
  const target = store.target && unitById.get(store.target);
  if (target && inScript(store, target) && !unitState(store, target).done) return target;
  return unitsForScript(store.script).find(u => !unitState(store, u).done) || null;
}

export function neighbours(unit) {
  const line = unitsForScript(unit.script);
  return { previous: line[unit.index - 1] || null, next: line[unit.index + 1] || null };
}

export function applyAnswer(store, card, ok, now) {
  const field = card.word ? 'words' : 'skills';
  const before = store[field][card.id];
  const after = grade(before, ok, now);
  const learned = after.s >= KNOWN_LEVEL && !(before?.s >= KNOWN_LEVEL);
  return { store: { ...store, [field]: { ...store[field], [card.id]: after } }, learned };
}

export const introduce = (store, kanaId, now) => (isSeen(store, kanaId)
  ? store
  : { ...store, skills: { ...store.skills, [kanaId]: freshEntry(now) } });

export function markUnitsKnown(store, unitIds, now, rng = Math.random) {
  const skills = { ...store.skills };
  for (const kana of unitIds.flatMap(id => unitById.get(id).kana)) {
    if ((skills[kana.id]?.s ?? -1) < KNOWN_LEVEL) skills[kana.id] = { ...skills[kana.id], s: KNOWN_LEVEL, due: now + Math.round(rng() * DAY), at: now, run: STEADY_RUN };
  }
  return { ...store, skills };
}

export function touchDay(store, now) {
  const today = localDay(now);
  return { ...store, lastPlayed: now, days: store.lastDay === today ? store.days : store.days + 1, lastDay: today };
}

export const daysAway = (store, now) => (store.lastPlayed ? Math.floor((now - store.lastPlayed) / DAY) : 0);
export const soon = (now, rng = Math.random) => now + Math.round(rng() * 8 * HOUR);
