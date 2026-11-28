export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicActive = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopMusic();
    }
  }

  playTone(freq, endFreq, duration, type = 'triangle', volume = 0.14, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, filterFreq = 900, volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playJump(isDouble = false) {
    if (isDouble) {
      this.playTone(330, 620, 0.12, 'sine', 0.12);
      this.playNoise(0.08, 1200, 0.06);
    } else {
      this.playTone(230, 480, 0.13, 'triangle', 0.14);
    }
  }

  playDash() {
    this.playNoise(0.18, 1600, 0.12);
    this.playTone(460, 790, 0.14, 'sawtooth', 0.07);
  }

  playGobble() {
    this.playTone(540, 390, 0.06, 'sawtooth', 0.08, 0);
    this.playTone(490, 630, 0.06, 'sawtooth', 0.08, 0.055);
    this.playTone(590, 340, 0.09, 'sawtooth', 0.09, 0.11);
  }

  playCorn(golden = false) {
    if (golden) {
      this.playTone(660, 880, 0.09, 'triangle', 0.14, 0);
      this.playTone(880, 1320, 0.16, 'sine', 0.14, 0.07);
    } else {
      this.playTone(580, 860, 0.09, 'triangle', 0.11);
    }
  }

  playDecoyThrow() {
    this.playTone(360, 540, 0.1, 'sine', 0.1);
  }

  playParry() {
    this.playTone(920, 1480, 0.12, 'triangle', 0.16, 0);
    this.playTone(1240, 1860, 0.14, 'sine', 0.12, 0.04);
    this.playNoise(0.07, 2600, 0.09);
  }

  playFarmerBonk() {
    this.playTone(260, 120, 0.14, 'square', 0.12, 0);
    this.playTone(520, 740, 0.09, 'triangle', 0.1, 0.06);
  }

  playKnifeWhoosh() {
    this.playNoise(0.11, 2200, 0.06);
  }

  playOvenBurst() {
    this.playNoise(0.22, 420, 0.12);
    this.playTone(160, 85, 0.2, 'sawtooth', 0.09);
  }

  playHit() {
    this.playNoise(0.2, 650, 0.15);
    this.playTone(300, 110, 0.22, 'sawtooth', 0.15);
    this.playGobble();
  }

  playShieldBreak() {
    this.playTone(720, 320, 0.18, 'triangle', 0.16);
    this.playNoise(0.12, 1800, 0.1);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.22, 'triangle', 0.14, idx * 0.1);
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 220];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.94, 0.24, 'sawtooth', 0.1, idx * 0.14);
    });
  }

  startMusic() {
    if (this.muted || this.musicActive) return;
    this.musicActive = true;
    this.musicStep = 0;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const pattern = [0, 2, 3, 4, 3, 2, 1, 2, 0, 3, 4, 5, 4, 3, 2, 1];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicActive) return;
      const note = scale[pattern[this.musicStep % pattern.length]];
      const bass = this.musicStep % 4 === 0 ? 130.81 : this.musicStep % 4 === 2 ? 146.83 : 0;
      this.playTone(note, note * 0.99, 0.11, 'triangle', 0.045);
      if (bass > 0) {
        this.playTone(bass, bass * 0.98, 0.14, 'sine', 0.05);
      }
      this.musicStep += 1;
    }, 175);
  }

  stopMusic() {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
