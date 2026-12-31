import assert from 'node:assert/strict';
import { DAY, SYNC } from '../src/conf.js';
import { adopt, cleanProgress, mergeProgress, sharedPart, stamp } from '../src/core/merge.js';
import { applyAnswer, emptyStore } from '../src/core/progress.js';
import { kanaById } from '../src/data/kana.js';
import { saveProgress } from '../server/saveProgress.js';
import { memoryBlobs } from './memoryBlobs.js';

const NOW = 1_800_000_000_000;
const start = change => adopt({ ...emptyStore(), ...change });
const answer = (store, id, ok, now) => stamp(store, { ...applyAnswer(store, { id, kind: 'read', kana: kanaById.get(id) }, ok, now).store, lastPlayed: now }, now);
const blobs = memoryBlobs();
const sync = async (store, now) => mergeProgress(store, await saveProgress(blobs, 'moi', JSON.parse(JSON.stringify(sharedPart(store))), now));
const levels = store => ['h-あ', 'h-い', 'h-う'].map(id => store.skills[id].s);

let phone = start({ script: 'hiragana', lastPlayed: NOW - DAY, welcomed: true, sound: false, skills: { 'h-あ': { s: 4, due: 5 }, 'h-い': { s: 2, due: 5 } }, finds: ['f-いただきます'] });
let mac = start({ script: 'hiragana', lastPlayed: NOW - 2 * DAY, skills: { 'h-あ': { s: 1, due: 9 }, 'h-う': { s: 5, due: 9 } } });
phone = await sync(phone, NOW);
phone = await sync(answer({ ...phone, skills: { ...phone.skills, 'h-う': { s: 0, due: 0, at: NOW, since: NOW, run: 0 } } }, 'h-う', true, NOW + 10), NOW + 20);
assert.equal(phone.skills['h-う'].s, 1);
mac = await sync(mac, NOW + 30);
phone = await sync(phone, NOW + 40);
for (const store of [phone, mac]) assert.deepEqual(levels(store), [4, 2, 5], 'Au premier mélange, le meilleur des deux appareils est gardé');
assert.ok(mac.sound && !phone.sound, 'La voix reste un réglage propre à chaque appareil');

phone = await sync(answer(phone, 'h-あ', false, NOW + 1000), NOW + 1000);
phone = await sync(answer(phone, 'h-い', false, NOW + 1500), NOW + 1500);
mac = await sync(answer(mac, 'h-う', true, NOW + 2000), NOW + 2000);
assert.deepEqual(levels(mac), [2, 1, 6], 'Une erreur plus récente fait bien reculer sur l’autre appareil');
phone = await sync(phone, NOW + 3000);
assert.deepEqual(sharedPart(phone), sharedPart(await sync(mac, NOW + 3000)), 'Les deux appareils finissent identiques');

const blank = await sync(start({}), NOW + 5000);
assert.equal(blank.script, 'hiragana', 'Un appareil neuf reprend les réglages au lieu de les écraser');
assert.ok(blank.welcomed && blank.skills['h-あ'].s === 2);
assert.equal((await sync(phone, NOW + 5000)).script, 'hiragana');
const switched = await sync(stamp(phone, { ...phone, script: 'both' }, NOW + 5500), NOW + 5500);
assert.equal(switched.script, 'both');
assert.equal((await sync(mac, NOW + 5600)).script, 'both', 'Un choix d’alphabet suit sur l’autre appareil');
assert.ok([...blobs.saved.keys()].some(key => /^copies\/moi\/\d{4}-/.test(key)), 'Une copie par jour est gardée');

const before = levels(await sync(mac, NOW + 5700));
await Promise.all([sync(answer(phone, 'h-い', true, NOW + 6000), NOW + 6000), sync(answer(mac, 'h-う', false, NOW + 6001), NOW + 6001)]);
assert.deepEqual(levels(await sync(phone, NOW + 7000)), [before[0], before[1] + 1, before[2] - 2], 'Deux envois simultanés ne se marchent pas dessus');

assert.equal(cleanProgress('x', NOW), null);
const dirty = cleanProgress({ skills: { 'h-あ': { s: 99, due: 1e20, at: 1e20 }, pirate: { s: 1 }, 'h-い': null }, mixups: { 'h-ぬ|h-め': { n: 50 }, 'x|y': { n: 1 } }, finds: ['x'], script: 'klingon', days: -3 }, NOW);
assert.deepEqual([Object.keys(dirty.skills), Object.keys(dirty.mixups), dirty.finds], [['h-あ'], ['h-ぬ|h-め'], []]);
assert.ok(dirty.skills['h-あ'].s <= 6 && dirty.skills['h-あ'].at <= NOW && dirty.days === 0 && dirty.script === 'both');
assert.equal(await saveProgress(memoryBlobs(), SYNC.space, null, NOW), null);
console.log('✓ fusion tel et Mac, appareil neuf, envois simultanés et données abîmées');
