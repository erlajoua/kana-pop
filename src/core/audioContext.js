let context = null;

export function audioContext() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!context) {
    if ('audioSession' in navigator) navigator.audioSession.type = 'playback';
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
