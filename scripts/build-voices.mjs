import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { kana } from '../src/data/kana.js';
import { words } from '../src/data/words.js';
import { phrases } from '../src/data/phrases.js';
import { finds } from '../src/data/finds.js';
import { VOICE } from '../src/conf.js';

const run = promisify(execFile);
const SPEAKER = 10001;
const ENGINE = process.env.VOICEVOX_URL || 'http://127.0.0.1:50121';
const OUT = new URL('../public/voices/', import.meta.url);
const PARALLEL = 6;
const PROSODY = {
  kana: { speedScale: 0.95, intonationScale: 1, pitchScale: 0.05 },
  word: { speedScale: 0.92, intonationScale: 1.05, pitchScale: 0.04 },
  phrase: { speedScale: 0.9, intonationScale: 1.05, pitchScale: 0.04 },
  find: { speedScale: 0.95, intonationScale: 1.05, pitchScale: 0.04 }
};
const MIN_KANA_VOWEL = 0.32;
const TARGET_RMS = 0.14;
const PEAK_LIMIT = 0.94;
const FRAME = 480;
const WAV_HEADER = 44;
const ACCENTS = { 'w-おかし': 2, 'w-にほん': 2, 'w-おべんとう': 5, 'w-ジャケット': 2, 'w-いっぱい': 4 };
const PHRASE_ACCENTS = {
  'p-わたしはフランスじんです': [1, 5], 'p-ともだちはにほんじんです': [1, 4], 'p-きょうはやすみです': [1, 3],
  'p-にほんじんですか': [0, 4], 'p-おさけをのみません': [0, 4], 'p-おかいけいをおねがいします': [0, 6]
};
const SPOKEN_AS = { 'ヲ': 'オ', 'ヂ': 'ジ', 'ヅ': 'ズ' };

const toKatakana = text => text.replace(/[ぁ-ん]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
const VOWELS = { a: 'ア', i: 'イ', u: 'ウ', e: 'エ', o: 'オ', A: 'ア', I: 'イ', U: 'ウ', E: 'エ', O: 'オ' };
const longVowels = moras => moras.reduce((out, m) => out + (m.text === 'ー' ? VOWELS[m.vowel] || 'ー' : m.text), '');

function flatten(text) {
  const out = [];
  const vowelOf = c => {
    const romaji = kana.find(k => k.char === c)?.romaji;
    return romaji && VOWELS[romaji.at(-1)];
  };
  for (const c of toKatakana(text).replace(/ヲ/g, 'オ').replace(/ヂ/g, 'ジ').replace(/ヅ/g, 'ズ')) {
    if (c === 'ー') { out.push(out.lastVowel || 'ー'); continue; }
    out.push(c);
    out.lastVowel = { 'ャ': 'ア', 'ュ': 'ウ', 'ョ': 'オ' }[c] || vowelOf(c) || out.lastVowel;
  }
  return out.join('').replace(/([エケセテネヘメレゲゼデベペ])イ/g, '$1エ').replace(/([オコソトノホモヨロゴゾドボポョ])ウ/g, '$1オ');
}

async function post(path, body) {
  const response = await fetch(`${ENGINE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) throw new Error(`${path} : ${response.status} ${await response.text()}`);
  return response;
}

const query = async text =>
  (await post(`/audio_query?speaker=${SPEAKER}&text=${encodeURIComponent(text)}`)).json();
const readingOf = q => flatten(longVowels(q.accent_phrases.flatMap(p => p.moras)));

function gainOf(wav) {
  const samples = new Int16Array(wav.buffer.slice(wav.byteOffset + WAV_HEADER, wav.byteOffset + wav.length - (wav.length % 2)));
  let peak = 0;
  const frames = [];
  for (let i = 0; i < samples.length; i += FRAME) {
    let sum = 0;
    const frame = samples.subarray(i, i + FRAME);
    for (const v of frame) { sum += (v / 32768) ** 2; peak = Math.max(peak, Math.abs(v) / 32768); }
    frames.push(Math.sqrt(sum / frame.length));
  }
  const loud = frames.sort((a, b) => b - a).slice(0, Math.ceil(frames.length * 0.4));
  const rms = loud.reduce((a, b) => a + b, 0) / loud.length;
  return Math.min(TARGET_RMS / rms, PEAK_LIMIT / peak);
}

async function clip({ key, text, reading, kind }) {
  let q = await query(text);
  let fallback = false;
  if (reading && readingOf(q) !== flatten(reading)) {
    q = await query(reading);
    fallback = true;
    if (readingOf(q) !== flatten(reading)) console.warn(`lecture à vérifier : ${key} -> ${readingOf(q)}`);
  }
  const [group, accent] = PHRASE_ACCENTS[key] || [0, ACCENTS[key]];
  if (accent) {
    q.accent_phrases[group].accent = accent;
    q.accent_phrases = await (await post(`/mora_data?speaker=${SPEAKER}`, q.accent_phrases)).json();
  }
  if (kind === 'kana') {
    for (const mora of q.accent_phrases.flatMap(p => p.moras)) mora.vowel_length = Math.max(mora.vowel_length, MIN_KANA_VOWEL);
  }
  const wav = Buffer.from(await (await post(`/synthesis?speaker=${SPEAKER}`, {
    ...q, ...PROSODY[kind], prePhonemeLength: 0.05, postPhonemeLength: 0.12, volumeScale: 1
  })).arrayBuffer());
  const mp3 = await new Promise((resolve, reject) => {
    const child = execFile('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-af', `volume=${gainOf(wav).toFixed(3)}`, '-ac', '1', '-b:a', '64k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 1 << 24 }, (error, stdout) => (error ? reject(error) : resolve(stdout)));
    child.stdin.end(wav);
  });
  return { key, mp3, fallback };
}

const jobs = [
  ...kana.filter(k => k.script === 'katakana').map(k => ({ key: k.romaji, text: SPOKEN_AS[k.char] || k.char, kind: 'kana' })),
  ...words.map(w => ({ key: w.id, text: w.kanji || w.char, reading: w.romaji === 'konnichiwa' || w.romaji === 'konbanwa' ? '' : w.char, kind: 'word' })),
  ...phrases.map(p => ({ key: p.id, text: p.written, reading: p.spoken, kind: 'phrase' })),
  ...finds.map(f => ({ key: f.id, text: f.char, reading: f.char, kind: 'find' }))
].filter((job, i, all) => all.findIndex(other => other.key === job.key) === i);

await run('ffmpeg', ['-version']);
await mkdir(OUT, { recursive: true });
const clips = new Array(jobs.length);
let cursor = 0;
await Promise.all(Array.from({ length: PARALLEL }, async () => {
  while (cursor < jobs.length) {
    const i = cursor++;
    clips[i] = await clip(jobs[i]);
  }
}));
const index = {};
let offset = 0;
for (const { key, mp3 } of clips) {
  index[key] = [offset, mp3.length];
  offset += mp3.length;
}
await writeFile(new URL(`${VOICE}.bin`, OUT), Buffer.concat(clips.map(c => c.mp3)));
await writeFile(new URL(`${VOICE}.json`, OUT), JSON.stringify(index));
console.log(`${clips.length} sons, ${(offset / 1024).toFixed(0)} Ko, lus en kana : ${clips.filter(c => c.fallback).map(c => c.key).join(' ')}`);
