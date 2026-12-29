import { AUDIO_SESSION } from '../conf.js';

let context = null;
let session = AUDIO_SESSION.alone;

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

export function unlockAudio() {
  const wake = () => audioContext();
  window.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('pointerup', wake, { passive: true });
  window.addEventListener('keydown', wake);
}
