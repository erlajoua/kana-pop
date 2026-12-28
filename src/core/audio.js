import {
  AUDIO_CACHE_SIZE, ONSET_LEAD, ONSET_THRESHOLD, SPELL_GAP, SPELL_PAUSE, VOICE_CACHE
} from '../conf.js';
import { audioContext } from './audioContext.js';

const indexes = new Map();
const packs = new Map();
const decoded = new Map();
const player = typeof Audio === 'undefined' ? null : new Audio();
let sources = [];
let currentUrl = null;
let turn = 0;

const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const keepsPlayingOnSilent = !isApple || 'audioSession' in navigator;
const keyOf = thing => (/^[wf]-/.test(thing.id) ? thing.id : thing.romaji);
const packUrl = voice => `/voices/${voice}.bin`;

async function fetchVoiceFile(path) {
  const cache = 'caches' in window ? await caches.open(VOICE_CACHE).catch(() => null) : null;
  const hit = await cache?.match(path);
  if (hit) return hit;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} : ${response.status}`);
  await cache?.put(path, response.clone()).catch(() => {});
  return response;
}

function indexOf(voice) {
  if (!indexes.has(voice)) {
    const work = fetchVoiceFile(`/voices/${voice}.json`).then(r => r.json());
    work.catch(() => indexes.delete(voice));
    indexes.set(voice, work);
  }
  return indexes.get(voice);
}

export async function preloadVoice(voice) {
  if (packs.has(voice)) return;
  try {
    await indexOf(voice);
    packs.set(voice, await (await fetchVoiceFile(packUrl(voice))).arrayBuffer());
  } catch {
    packs.delete(voice);
  }
}

async function clipBytes(voice, key) {
  const range = (await indexOf(voice))[key];
  if (!range) throw new Error(`Son absent : ${key}`);
  const [start, length] = range;
  if (packs.has(voice)) return packs.get(voice).slice(start, start + length);
  const response = await fetch(packUrl(voice), {
    cache: 'no-store',
    headers: { Range: `bytes=${start}-${start + length - 1}` }
  });
  if (!response.ok) throw new Error(`${key} : ${response.status}`);
  const bytes = await response.arrayBuffer();
  return response.status === 206 ? bytes : bytes.slice(start, start + length);
}

function onsetOf(buffer) {
  const samples = buffer.getChannelData(0);
  const first = samples.findIndex(v => Math.abs(v) > ONSET_THRESHOLD);
  return Math.max(0, first / buffer.sampleRate - ONSET_LEAD);
}

function decode(voice, key) {
  const id = `${voice}/${key}`;
  if (decoded.has(id)) return decoded.get(id);
  const work = clipBytes(voice, key)
    .then(bytes => audioContext().decodeAudioData(bytes))
    .then(buffer => ({ buffer, onset: onsetOf(buffer) }));
  work.catch(() => decoded.delete(id));
  decoded.set(id, work);
  if (decoded.size > AUDIO_CACHE_SIZE) decoded.delete(decoded.keys().next().value);
  return work;
}

export function prepare(thing, voice) {
  if (thing && keepsPlayingOnSilent && audioContext()) decode(voice, keyOf(thing)).catch(() => {});
}

async function playElement(voice, key, mine) {
  const bytes = await clipBytes(voice, key);
  if (mine !== turn) return;
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
  player.src = currentUrl;
  await player.play();
}

export function hush() {
  turn += 1;
  sources.forEach(s => s.stop());
  sources = [];
  player?.pause();
}

function startAt(context, { buffer, onset }, when) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start(when, onset);
  sources.push(source);
}

export async function say(thing, voice) {
  hush();
  const mine = turn;
  const key = keyOf(thing);
  const context = audioContext();
  try {
    if (!context || !keepsPlayingOnSilent) { await playElement(voice, key, mine); return; }
    const clip = await decode(voice, key);
    if (mine === turn) startAt(context, clip, 0);
  } catch {
    if (mine === turn) hush();
  }
}

export const syllablesOf = word => word.tokens.map((token, i) => {
  if (token.mark === 'double') return null;
  if (token.mark === 'long') return word.tokens[i - 1].romaji.at(-1);
  return token.romaji;
});

export async function spell(word, voice) {
  const context = audioContext();
  if (!context || !keepsPlayingOnSilent) { say(word, voice); return; }
  hush();
  const mine = turn;
  try {
    const clips = await Promise.all(syllablesOf(word).map(sound => (sound ? decode(voice, sound) : null)));
    if (mine !== turn) return;
    let when = context.currentTime + SPELL_GAP;
    for (const clip of clips) {
      if (!clip) { when += SPELL_PAUSE; continue; }
      startAt(context, clip, when);
      when += clip.buffer.duration - clip.onset + SPELL_GAP;
    }
  } catch {
    if (mine === turn) hush();
  }
}
