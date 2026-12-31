import { DAY, MAX_LEVEL, MIXUP, SCRIPTS, STEADY_RUN, SYNC } from '../conf.js';
import { finds as allFinds } from '../data/finds.js';
import { kanaById, unitById } from '../data/kana.js';
import { phraseById } from '../data/phrases.js';
import { wordById } from '../data/words.js';

const SETTINGS = ['script', 'draw', 'target', 'settingsAt'];
const HIGHEST = ['days', 'lastPlayed', 'sinceFind'];
const LEARNED = ['skills', 'words', 'phrases'];
const SHARED = [...SETTINGS, ...HIGHEST, ...LEARNED, 'lastDay', 'mixups', 'finds', 'welcomed', 'combosTaught'];
const UNDATED = 1;

const pickKeys = (source, keys) => Object.fromEntries(keys.map(k => [k, source[k]]));
export const sharedPart = store => pickKeys(store, SHARED);

export function adopt(saved) {
  const hasPlayed = saved.lastPlayed || Object.keys(saved.skills).length;
  return saved.settingsAt || !hasPlayed ? saved : { ...saved, settingsAt: UNDATED };
}

export const stamp = (before, next, now) => (SETTINGS.some(k => before[k] !== next[k]) ? { ...next, settingsAt: now } : next);

const dated = entry => (entry.at ? entry : { ...entry, at: UNDATED });
function mergeEntry(a, b) {
  const isComparable = a.at && b.at && a.at !== b.at && a.s && b.s;
  const isBetter = isComparable ? b.at > a.at : b.s > a.s || (b.s === a.s && (b.at || 0) > (a.at || 0));
  const since = Math.min(a.since || Infinity, b.since || Infinity);
  return { ...(isBetter ? b : a), at: Math.max(a.at || UNDATED, b.at || UNDATED), since: Number.isFinite(since) ? since : 0 };
}
const latest = (a, b) => (b.at > a.at ? b : a);
function mergeMaps(a, b, choose) {
  const out = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = key in out ? choose(out[key], value) : value;
  return out;
}
const mergeLearned = (a, b) => Object.fromEntries(Object.entries(mergeMaps(a, b, mergeEntry)).map(([id, entry]) => [id, dated(entry)]));

export function mergeProgress(mine, theirs) {
  return {
    ...mine,
    ...(theirs.settingsAt > mine.settingsAt ? pickKeys(theirs, SETTINGS) : {}),
    ...Object.fromEntries(HIGHEST.map(k => [k, Math.max(mine[k], theirs[k])])),
    ...Object.fromEntries(LEARNED.map(k => [k, mergeLearned(mine[k], theirs[k])])),
    lastDay: [mine.lastDay, theirs.lastDay].sort().at(-1),
    mixups: mergeMaps(mine.mixups, theirs.mixups, latest),
    finds: [...new Set([...mine.finds, ...theirs.finds])],
    welcomed: mine.welcomed || theirs.welcomed,
    combosTaught: mine.combosTaught || theirs.combosTaught
  };
}

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const number = (value, max) => (Number.isFinite(value) ? Math.min(Math.max(0, Math.floor(value)), max) : 0);
const entriesOf = value => (isObject(value) ? Object.entries(value) : []);
const cleanMap = (value, isKnown, clean) => Object.fromEntries(entriesOf(value).filter(([key, v]) => isKnown(key) && isObject(v)).map(([key, v]) => [key, clean(v)]));
const isItem = id => kanaById.has(id) || wordById.has(id) || phraseById.has(id) || /^g-[ぁ-ん]{1,3}$/.test(id);
const isPair = key => { const pair = key.split('|'); return pair.length === 2 && pair.every(isItem); };

export function cleanProgress(raw, now) {
  if (!isObject(raw)) return null;
  const count = value => number(value, Number.MAX_SAFE_INTEGER);
  const time = value => number(value, now);
  const entry = e => ({
    s: number(e.s, MAX_LEVEL), due: number(e.due, now + 60 * DAY), at: time(e.at), since: time(e.since),
    ...(Number.isFinite(e.run) ? { run: number(e.run, STEADY_RUN) } : {})
  });
  return {
    script: SCRIPTS.some(s => s.id === raw.script) ? raw.script : 'both',
    draw: raw.draw === true, target: unitById.has(raw.target) ? raw.target : null, settingsAt: time(raw.settingsAt),
    days: count(raw.days), lastPlayed: time(raw.lastPlayed), sinceFind: count(raw.sinceFind),
    lastDay: /^\d{4}-\d{2}-\d{2}$/.test(raw.lastDay) ? raw.lastDay : '',
    skills: cleanMap(raw.skills, id => kanaById.has(id), entry),
    words: cleanMap(raw.words, id => wordById.has(id), entry),
    phrases: cleanMap(raw.phrases, id => phraseById.has(id), entry),
    mixups: Object.fromEntries(Object.entries(cleanMap(raw.mixups, isPair, m => ({ n: number(m.n, MIXUP.max), at: time(m.at) }))).slice(0, SYNC.maxMixups)),
    finds: (Array.isArray(raw.finds) ? raw.finds : []).filter(id => allFinds.some(f => f.id === id)),
    welcomed: raw.welcomed === true, combosTaught: raw.combosTaught === true
  };
}
