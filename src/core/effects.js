const HIRAJOSHI = [0, 2, 3, 7, 8];
const ROOT = 392;
let context = null;

const ready = () => {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  context ||= new Ctor();
  if (context.state === 'suspended') context.resume();
  return context;
};

function tone({ frequency, at = 0, length = 0.4, gain = 0.12, type = 'triangle', slideTo }) {
  const ctx = ready();
  if (!ctx) return;
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

const note = step => ROOT * 2 ** ((HIRAJOSHI[step % 5] + 12 * Math.floor(step / 5)) / 12);

export const effects = {
  right(combo) {
    const step = Math.min(combo, 12);
    tone({ frequency: note(step) });
    tone({ frequency: note(step) * 2, gain: 0.03, length: 0.25 });
    navigator.vibrate?.(12);
  },
  wrong() {
    tone({ frequency: 150, slideTo: 80, length: 0.22, gain: 0.14, type: 'sine' });
    navigator.vibrate?.([30, 40, 30]);
  },
  light(i = 0) {
    tone({ frequency: 1800, at: i * 0.18, length: 0.03, gain: 0.05, type: 'square' });
    tone({ frequency: note(i + 2), at: i * 0.18 + 0.04, length: 0.7, gain: 0.1 });
  },
  win() {
    [0, 2, 3, 5].forEach((step, i) => tone({ frequency: note(step), at: i * 0.09, length: 0.6 }));
  },
  tick() { tone({ frequency: 1200, length: 0.03, gain: 0.04, type: 'square' }); }
};
