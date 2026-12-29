import { GUESSED_COMBO_MAX_LEVEL, INTERVALS, KNOWN_LEVEL, MAX_LEVEL, DAY, HOUR } from '../conf.js';
import { kanaById, unitById, unitsForScript } from '../data/kana.js';
import { words, wordById } from '../data/words.js';

export const emptyStore = () => ({
  script: 'both', sound: true, effects: true, draw: false,
  points: 0, days: 0, lastDay: '', lastPlayed: 0,
  skills: {}, words: {}, phrases: {}, course: 'phrases', finds: [], sinceFind: 0, records: {},
  missions: [], missionsDone: 0, target: null, spam: { blocks: ['voyelles'], mode: 'quiz' }, welcomed: false, returning: false, combosTaught: false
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
  store.points = legacy.xp || 0;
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

export function grade(entry, ok, now, { gentle = false } = {}) {
  const { s = 0, due = 0 } = entry || {};
  if (ok) {
    const climbs = s < KNOWN_LEVEL || due <= now;
    const next = climbs ? Math.min(s + 1, MAX_LEVEL) : s;
    return { s: next, due: climbs ? now + INTERVALS[next] : due };
  }
  if (gentle || s <= 1) return { s, due: now };
  return { s: Math.max(1, s - 2), due: now };
}

export const levelOf = (store, kanaId) => store.skills[kanaId]?.s ?? -1;
export const isSeen = (store, kanaId) => levelOf(store, kanaId) >= 0;
export const isKnown = (store, kanaId) => levelOf(store, kanaId) >= KNOWN_LEVEL;
export const isLit = (store, wordId) => (store.words[wordId]?.s || 0) >= 1;
export const missingKana = (store, word) => word.kanaIds.filter(id => levelOf(store, id) < 1).map(id => kanaById.get(id));
export const isReadable = (store, word) => word.kanaIds.every(id => levelOf(store, id) >= 1);

export const inScript = (store, item) => store.script === 'both' || item.script === store.script;
export const seenKana = store => Object.keys(store.skills).map(id => kanaById.get(id)).filter(k => k && inScript(store, k));
export const fragileKana = store => seenKana(store).filter(k => !isKnown(store, k.id));
export const dueKana = (store, now) => seenKana(store)
  .filter(k => store.skills[k.id].due <= now)
  .sort((a, b) => store.skills[a.id].s - store.skills[b.id].s || store.skills[a.id].due - store.skills[b.id].due);
export const readableWords = store => words.filter(w => inScript(store, w) && isReadable(store, w));
export const litWords = store => words.filter(w => isLit(store, w.id));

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

export function applyAnswer(store, card, ok, now, options) {
  const events = { correct: ok ? 1 : 0, learned: 0, lit: 0, read: 0 };
  if (card.kind === 'family') return { store, events };
  if (card.phrase) {
    const phrases = { ...store.phrases, [card.id]: grade(store.phrases[card.id], ok, now, options) };
    return { store: { ...store, phrases }, events: { ...events, particle: ok ? 1 : 0 } };
  }
  if (card.word) {
    if (card.kind === 'wordRead') return { store, events: { ...events, read: ok ? 1 : 0 } };
    const before = store.words[card.word.id];
    const after = grade(before, ok, now, options);
    events.lit = ok && !(before?.s >= 1) ? 1 : 0;
    return { store: { ...store, words: { ...store.words, [card.word.id]: after } }, events };
  }
  const id = card.kana.id;
  const before = store.skills[id];
  const after = grade(before, ok, now, options);
  events.learned = after.s >= KNOWN_LEVEL && !(before?.s >= KNOWN_LEVEL) ? 1 : 0;
  return { store: { ...store, skills: { ...store.skills, [id]: after } }, events };
}

export const introduce = (store, kanaId, now) => (isSeen(store, kanaId)
  ? store
  : { ...store, skills: { ...store.skills, [kanaId]: { s: 0, due: now } } });

export function markUnitsKnown(store, unitIds, now, rng = Math.random) {
  const skills = { ...store.skills };
  for (const kana of unitIds.flatMap(id => unitById.get(id).kana)) {
    if ((skills[kana.id]?.s ?? -1) < KNOWN_LEVEL) skills[kana.id] = { s: KNOWN_LEVEL, due: now + Math.round(rng() * DAY) };
  }
  return { ...store, skills };
}

export function touchDay(store, now) {
  const today = localDay(now);
  return { ...store, lastPlayed: now, days: store.lastDay === today ? store.days : store.days + 1, lastDay: today };
}

export const daysAway = (store, now) => (store.lastPlayed ? Math.floor((now - store.lastPlayed) / DAY) : 0);
export const soon = (now, rng = Math.random) => now + Math.round(rng() * 8 * HOUR);
