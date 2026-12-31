import {
  AUDIO_CACHE_SIZE, ONSET_LEAD, ONSET_THRESHOLD, SPELL_GAP, SPELL_PAUSE, VOICE_CACHE, VOICE_INDEX_URL, VOICE_PACK_URL
} from '../conf.js';
import { audioContext, decodeAudio, isMuted } from './audioContext.js';

const decoded = new Map();
const player = typeof Audio === 'undefined' ? null : new Audio();
let sources = [];
let currentUrl = null;
let turn = 0;
let index = null;
let pack = null;

const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const keepsPlayingOnSilent = !isApple || 'audioSession' in navigator;
const keyOf = thing => (/^[wfp]-/.test(thing.id) ? thing.id : thing.romaji);

async function fetchVoiceFile(path) {
  const cache = 'caches' in window ? await caches.open(VOICE_CACHE).catch(() => null) : null;
  const hit = await cache?.match(path);
  if (hit) return hit;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} : ${response.status}`);
  await cache?.put(path, response.clone()).catch(() => {});
  return response;
}

function loadIndex() {
  if (!index) {
    index = fetchVoiceFile(VOICE_INDEX_URL).then(r => r.json());
    index.catch(() => { index = null; });
  }
  return index;
}

export async function preloadVoice() {
  if (pack) return;
  try {
    await loadIndex();
    pack = await (await fetchVoiceFile(VOICE_PACK_URL)).arrayBuffer();
  } catch {
    pack = null;
  }
}

async function clipBytes(key) {
  const range = (await loadIndex())[key];
  if (!range) throw new Error(`Son absent : ${key}`);
  const [start, length] = range;
  if (pack) return pack.slice(start, start + length);
  const response = await fetch(VOICE_PACK_URL, {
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

function decode(key) {
  if (decoded.has(key)) return decoded.get(key);
  const work = clipBytes(key)
    .then(decodeAudio)
    .then(buffer => ({ buffer, onset: onsetOf(buffer) }));
  work.catch(() => decoded.delete(key));
  decoded.set(key, work);
  if (decoded.size > AUDIO_CACHE_SIZE) decoded.delete(decoded.keys().next().value);
  return work;
}

export function prepare(thing) {
  if (thing && keepsPlayingOnSilent && audioContext()) decode(keyOf(thing)).catch(() => {});
}

async function playElement(key, mine) {
  const bytes = await clipBytes(key);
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

export async function say(thing) {
  hush();
  if (isMuted()) return;
  const mine = turn;
  const key = keyOf(thing);
  const context = audioContext();
  try {
    if (!context || !keepsPlayingOnSilent) { await playElement(key, mine); return; }
    const clip = await decode(key);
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

export async function spell(word) {
  if (isMuted()) return;
  const context = audioContext();
  if (!context || !keepsPlayingOnSilent) { say(word); return; }
  hush();
  const mine = turn;
  try {
    const clips = await Promise.all(syllablesOf(word).map(sound => (sound ? decode(sound) : null)));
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
