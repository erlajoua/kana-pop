import { AUDIO_CACHE_SIZE, ONSET_LEAD, ONSET_THRESHOLD, SPELL_GAP, SPELL_PAUSE, VOICES, VOICE_MIX } from '../conf.js';
import { pick } from './random.js';
import { audioContext } from './audioContext.js';

const packs = new Map();
const decoded = new Map();
const chosen = new Map();
const player = typeof Audio === 'undefined' ? null : new Audio();
let sources = [];
let currentUrl = null;
let turn = 0;

const isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const keepsPlayingOnSilent = !isApple || 'audioSession' in navigator;
const keyOf = thing => (/^[wf]-/.test(thing.id) ? thing.id : thing.romaji);

const loadPack = async id => {
  if (packs.has(id)) return;
  const [index, bytes] = await Promise.all([
    fetch(`/voices/${id}.json`).then(r => r.json()),
    fetch(`/voices/${id}.bin`).then(r => r.arrayBuffer())
  ]);
  packs.set(id, { index, bytes });
};

export async function preloadVoices(voice) {
  const first = voice === VOICE_MIX ? VOICES[0].id : voice;
  const order = [first, ...VOICES.map(v => v.id).filter(id => id !== first)];
  for (const id of order) await loadPack(id).catch(() => {});
}

const voiceFor = setting => {
  if (setting !== VOICE_MIX && packs.has(setting)) return setting;
  return packs.size ? pick([...packs.keys()]) : null;
};

function onsetOf(buffer) {
  const samples = buffer.getChannelData(0);
  const first = samples.findIndex(v => Math.abs(v) > ONSET_THRESHOLD);
  return Math.max(0, first / buffer.sampleRate - ONSET_LEAD);
}

function decode(voice, key) {
  const id = `${voice}/${key}`;
  if (decoded.has(id)) return decoded.get(id);
  const { index, bytes } = packs.get(voice);
  const [start, length] = index[key];
  const work = audioContext().decodeAudioData(bytes.slice(start, start + length))
    .then(buffer => ({ buffer, onset: onsetOf(buffer) }));
  work.catch(() => decoded.delete(id));
  decoded.set(id, work);
  if (decoded.size > AUDIO_CACHE_SIZE) decoded.delete(decoded.keys().next().value);
  return work;
}

export function prepare(thing, setting) {
  if (!thing || !packs.size) return;
  const key = keyOf(thing);
  const voice = voiceFor(setting);
  chosen.set(key, { voice, setting });
  if (audioContext() && keepsPlayingOnSilent && packs.get(voice).index[key]) decode(voice, key).catch(() => {});
}

function robotFallback(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  speechSynthesis.speak(utterance);
}

function playElement(voice, key) {
  const { index, bytes } = packs.get(voice);
  const [start, length] = index[key];
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(new Blob([bytes.slice(start, start + length)], { type: 'audio/mpeg' }));
  player.src = currentUrl;
  player.play().catch(() => {});
}

export function hush() {
  turn += 1;
  sources.forEach(s => s.stop());
  sources = [];
  player?.pause();
}

function startAt(context, buffer, when, onset) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start(when, onset);
  sources.push(source);
}

export const syllablesOf = word => word.tokens.map((token, i) => {
  if (token.mark === 'double') return null;
  if (token.mark === 'long') return word.tokens[i - 1].romaji.at(-1);
  return token.romaji;
});

export async function spell(word, setting) {
  const context = audioContext();
  const voice = voiceFor(setting);
  if (!context || !keepsPlayingOnSilent || !voice) { say(word, setting); return; }
  hush();
  const mine = turn;
  const clips = await Promise.all(syllablesOf(word).map(sound => (sound ? decode(voice, sound) : null)));
  if (mine !== turn) return;
  let when = context.currentTime + SPELL_GAP;
  for (const clip of clips) {
    if (!clip) { when += SPELL_PAUSE; continue; }
    startAt(context, clip.buffer, when, clip.onset);
    when += clip.buffer.duration - clip.onset + SPELL_GAP;
  }
}

export async function say(thing, setting) {
  hush();
  const mine = turn;
  const key = keyOf(thing);
  const ready = chosen.get(key);
  const voice = ready?.setting === setting && packs.has(ready.voice) ? ready.voice : voiceFor(setting);
  if (!voice || !packs.get(voice).index[key]) { robotFallback(thing.char); return; }
  const context = audioContext();
  if (!context || !keepsPlayingOnSilent) { playElement(voice, key); return; }
  try {
    const { buffer, onset } = await decode(voice, key);
    if (mine !== turn) return;
    startAt(context, buffer, 0, onset);
  } catch {
    if (mine === turn) playElement(voice, key);
  }
}
