// All sound is synthesised with WebAudio oscillators — no audio files, nothing
// to load. Each game beat has a tiny motif: card snap, lane strike, combo rise,
// ghost shimmer, victory fanfare, defeat sink.

const MOTIFS = {
  select: [[660, 0.05, 'triangle']],
  play: [[392, 0.07, 'triangle'], [587, 0.09, 'triangle']],
  strike: [[180, 0.12, 'sawtooth'], [90, 0.16, 'square']],
  fall: [[320, 0.1, 'triangle'], [160, 0.2, 'triangle']],
  combo: [[523, 0.08, 'triangle'], [659, 0.08, 'triangle'], [784, 0.14, 'triangle']],
  ghost: [[880, 0.18, 'sine'], [1174, 0.22, 'sine']],
  draft: [[440, 0.08, 'sine'], [660, 0.12, 'sine']],
  victory: [[523, 0.14, 'triangle'], [659, 0.14, 'triangle'], [784, 0.14, 'triangle'], [1046, 0.3, 'triangle']],
  defeat: [[392, 0.2, 'triangle'], [311, 0.2, 'triangle'], [233, 0.4, 'triangle']],
  error: [[140, 0.12, 'square']],
};

export class SynthAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.context && typeof window !== 'undefined' && window.AudioContext) {
      this.context = new window.AudioContext();
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
    return this.context;
  }

  playMotif(name) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = MOTIFS[name] || MOTIFS.select;
    let at = ctx.currentTime + 0.01;
    for (const [frequency, seconds, wave] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.12, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + seconds + 0.02);
      at += seconds * 0.85;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
