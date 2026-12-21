// audio.js — tiny WebAudio sounds only: oscillator bleeps and clicks,
// no audio files, no network. Every sound is a short envelope on a
// single oscillator, so the game stays silent-file-free.

let audioContext = null;

function ensureContext() {
  if (audioContext) return audioContext;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

// Prime the context on the first user gesture; browsers block audio
// before any interaction.
export function primeAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

function tone(freq, durationMs, type, gainValue, whenMs = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime + whenMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.05);
}

export const sounds = {
  // a soft click for buttons and hotspots
  click() {
    tone(720, 60, 'sine', 0.12);
  },
  // a keypad digit beep
  key() {
    tone(880, 70, 'square', 0.06);
  },
  // a heavy dial clunk
  dial() {
    tone(180, 110, 'triangle', 0.22);
    tone(120, 140, 'sine', 0.18, 30);
  },
  // a dull thunk for a wrong code
  thunk() {
    tone(95, 180, 'sawtooth', 0.16);
    tone(70, 220, 'triangle', 0.2, 20);
  },
  // a bright chime for a lock opening
  unlock() {
    tone(523, 140, 'sine', 0.14);
    tone(659, 140, 'sine', 0.14, 110);
    tone(784, 260, 'sine', 0.16, 220);
  },
  // a paper rustle-ish tick for picking something up
  pickup() {
    tone(1200, 40, 'sine', 0.08);
    tone(1500, 50, 'sine', 0.07, 45);
  },
  // a low two-note sting for the win
  win() {
    tone(392, 200, 'sine', 0.16);
    tone(523, 200, 'sine', 0.16, 160);
    tone(659, 320, 'sine', 0.18, 320);
    tone(784, 480, 'sine', 0.16, 480);
  },
  // a slow descending note for the loss
  lose() {
    tone(330, 300, 'triangle', 0.16);
    tone(247, 500, 'triangle', 0.16, 260);
  },
};
