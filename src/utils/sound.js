// Procedural Web Audio API sound effects (no external audio assets required)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = typeof window !== 'undefined' && localStorage.getItem('sf26_muted') === 'true';
    this.listeners = new Set();
  }

  getContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('sf26_muted', String(this.muted));
    this.listeners.forEach((fn) => fn(this.muted));
    return this.muted;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  tick(urgent = false) {
    this.playTone(urgent ? 880 : 520, 0.06, urgent ? 'triangle' : 'sine', urgent ? 0.09 : 0.04);
  }

  lock() {
    this.playTone(220, 0.18, 'sawtooth', 0.07, 0);
    this.playTone(165, 0.25, 'triangle', 0.08, 0.1);
  }

  success() {
    this.playTone(523.25, 0.14, 'sine', 0.08, 0);
    this.playTone(659.25, 0.14, 'sine', 0.08, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.09, 0.18);
  }

  reveal() {
    this.playTone(293.66, 0.3, 'triangle', 0.08, 0);
    this.playTone(440, 0.35, 'sine', 0.08, 0.12);
    this.playTone(587.33, 0.45, 'triangle', 0.09, 0.24);
    this.playTone(880, 0.6, 'sine', 0.07, 0.36);
  }

  envelopeOpen() {
    this.playTone(392, 0.16, 'sine', 0.08, 0);
    this.playTone(493.88, 0.18, 'sine', 0.08, 0.1);
    this.playTone(587.33, 0.22, 'triangle', 0.09, 0.2);
    this.playTone(783.99, 0.35, 'sine', 0.08, 0.32);
  }

  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'triangle', 0.09, idx * 0.12);
    });
  }
}

export const soundEngine = new SoundEngine();
