// Small synthesised sounds — no audio files, nothing to load.
// The context only starts after the player's first gesture.

let context = null;
let master = null;
let thrustNode = null;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.16;
  master.connect(context.destination);
}

function tone(freq, seconds, type = 'sine', gain = 0.5, slideTo = null, delay = 0) {
  if (!context) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(amp).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playScan() {
  tone(620, 0.7, 'sine', 0.35, 1240);
  tone(1240, 0.5, 'sine', 0.18, 1860, 0.12);
}

export function playDiscovery(rare = false) {
  const notes = rare ? [523, 659, 784, 1046] : [523, 659, 784];
  notes.forEach((freq, index) => tone(freq, 0.55, 'triangle', 0.4, null, index * 0.11));
}

export function playImpact() {
  tone(120, 0.35, 'sawtooth', 0.5, 55);
}

export function playDock() {
  tone(392, 0.3, 'triangle', 0.35);
  tone(587, 0.45, 'triangle', 0.35, null, 0.14);
}

export function playClick() {
  tone(880, 0.08, 'square', 0.12);
}

export function setThrustSound(on) {
  if (!context) return;
  if (on && !thrustNode) {
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;
    amp.gain.value = 0.05;
    osc.connect(amp).connect(master);
    osc.start();
    thrustNode = { osc, amp };
  } else if (!on && thrustNode) {
    thrustNode.amp.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
    thrustNode.osc.stop(context.currentTime + 0.15);
    thrustNode = null;
  }
}
