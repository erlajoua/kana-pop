import { AUDIO_SESSION, DECODE_RATE } from '../conf.js';

let context = null;
let session = AUDIO_SESSION.alone;
let stale = false;
let muted = false;

export const setMuted = value => { muted = value; };
export const isMuted = () => muted;

function applySession(type) {
  session = type;
  if ('audioSession' in navigator) navigator.audioSession.type = type;
}

export function mixWithMusic() {
  applySession(AUDIO_SESSION.withMusic);
  return () => applySession(AUDIO_SESSION.alone);
}

export function audioContext() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!context) {
    applySession(session);
    context = new Ctor({ latencyHint: 'interactive' });
  }
  if (context.state !== 'running') context.resume().catch(() => {});
  return context;
}

export function decodeAudio(bytes) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  return new Offline(1, 1, DECODE_RATE).decodeAudioData(bytes);
}

function wake() {
  if (context && (stale || context.state === 'interrupted')) {
    context.close().catch(() => {});
    context = null;
  }
  stale = false;
  audioContext();
}

function onVisibility() {
  if (!context) return;
  if (document.visibilityState === 'hidden') { stale = true; return; }
  audioContext();
}

export function unlockAudio() {
  window.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('pointerup', wake, { passive: true });
  window.addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', onVisibility);
}
