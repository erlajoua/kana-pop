import { VOICES, VOICE_MIX } from '../conf.js';
import { pick } from './random.js';

const packs = new Map();
const player = typeof Audio === 'undefined' ? null : new Audio();
let currentUrl = null;

const loadPack = async id => {
  if (packs.has(id)) return;
  const [index, blob] = await Promise.all([
    fetch(`/voices/${id}.json`).then(r => r.json()),
    fetch(`/voices/${id}.bin`).then(r => r.blob())
  ]);
  packs.set(id, { index, blob });
};

export async function preloadVoices(voice) {
  const first = voice === VOICE_MIX ? VOICES[0].id : voice;
  const order = [first, ...VOICES.map(v => v.id).filter(id => id !== first)];
  for (const id of order) await loadPack(id).catch(() => {});
}

function robotFallback(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  speechSynthesis.speak(utterance);
}

const voiceFor = setting => {
  if (setting !== VOICE_MIX && packs.has(setting)) return packs.get(setting);
  return packs.size ? pick([...packs.values()]) : null;
};

export function say(thing, setting) {
  const pack = voiceFor(setting);
  const range = pack?.index[/^[wf]-/.test(thing.id) ? thing.id : thing.romaji];
  if (!range) { robotFallback(thing.char); return; }
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(pack.blob.slice(range[0], range[0] + range[1], 'audio/mpeg'));
  player.src = currentUrl;
  player.play().catch(() => {});
}

export function hush() {
  player?.pause();
}
