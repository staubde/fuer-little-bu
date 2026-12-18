// Authentic acoustic background music ("Morning" by Kevin MacLeod, incompetech.com, CC-BY 4.0)
// paired with crisp, subtle Web Audio API tactile sound effects (no 2-bit synth loops!).

class CozyAudio {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.bgm = null;
    this.muted = false;
    this.targetBgmVolume = 0.34;
    this.fadeTimer = null;
  }

  init() {
    // 1) Real acoustic studio soundtrack (classical guitar, harp & soft flute)
    if (!this.bgm) {
      this.bgm = new Audio('assets/music.mp3');
      this.bgm.loop = true;
      this.bgm.preload = 'auto';
      this.bgm.volume = 0;
    }

    if (!this.muted && this.bgm.paused) {
      this.bgm.play().then(() => this._fadeBgmTo(this.targetBgmVolume)).catch(() => {});
    }

    // 2) Web Audio context solely for crisp tactile SFX
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : 0.65;
      this.sfxGain.connect(this.ctx.destination);
    }

    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
  }

  unlock() {
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    if (this.bgm && !this.muted && this.bgm.paused) {
      this.bgm.play().then(() => this._fadeBgmTo(this.targetBgmVolume)).catch(() => {});
    }
  }

  _fadeBgmTo(targetVol) {
    if (!this.bgm) return;
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    this.fadeTimer = setInterval(() => {
      if (!this.bgm) return;
      const diff = targetVol - this.bgm.volume;
      if (Math.abs(diff) < 0.02) {
        this.bgm.volume = targetVol;
        clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        return;
      }
      this.bgm.volume = Math.max(0, Math.min(1, this.bgm.volume + diff * 0.18));
    }, 50);
  }

  toggleMute() {
    this.init();
    this.muted = !this.muted;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : 0.65, this.ctx.currentTime, 0.04);
    }
    if (this.bgm) {
      if (this.muted) {
        this.bgm.pause();
      } else {
        this.bgm.volume = this.targetBgmVolume;
        this.bgm.play().catch(() => {});
      }
    }
    if (!this.muted) this.playTap();
    return this.muted;
  }

  // Acoustic track flows calmly across scenes; gently lift warmth on spa & finale
  setMood(mood) {
    this.targetBgmVolume = mood === 'spa' || mood === 'celebrate' ? 0.38 : 0.30;
    if (this.bgm && !this.muted && !this.bgm.paused) {
      this._fadeBgmTo(this.targetBgmVolume);
    }
  }

  _midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _playTone(freq, duration, {
    type = 'sine',
    gain = 0.22,
    attack = 0.01,
    delay = 0,
  } = {}) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  // --- Subtle Sound Effects ---

  playTap() {
    this.unlock();
    this._playTone(620, 0.09, { type: 'sine', gain: 0.2, attack: 0.004 });
    this._playTone(880, 0.12, { type: 'triangle', gain: 0.12, attack: 0.006, delay: 0.03 });
  }

  playPop() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
    env.gain.setValueAtTime(0.22, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playSchoolBell() {
    this.unlock();
    for (let i = 0; i < 6; i++) {
      this._playTone(1320 + (i % 2) * 140, 0.14, {
        type: 'triangle',
        gain: 0.18,
        attack: 0.005,
        delay: i * 0.065,
      });
    }
  }

  playLaptopClose() {
    this.unlock();
    this._playTone(180, 0.07, { type: 'triangle', gain: 0.14, attack: 0.002 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._playTone(f, 0.45, {
        type: 'sine',
        gain: 0.16,
        attack: 0.015,
        delay: 0.08 + i * 0.06,
      });
    });
  }

  playHug() {
    this.unlock();
    const notes = [60, 64, 67, 71, 72, 76, 79, 84];
    notes.forEach((n, i) => {
      this._playTone(this._midiToFreq(n), 0.72, {
        type: 'sine',
        gain: 0.18,
        attack: 0.015,
        delay: i * 0.065,
      });
    });
  }

  playMeow(isSmall = false) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const base = isSmall ? 720 : 540;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 0.9, now);
    osc.frequency.linearRampToValueAtTime(base * 1.28, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.82, now + 0.26);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.2, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playSplash() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.48;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.45);
    filter.Q.value = 0.9;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.46, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    noise.start(now);

    [480, 640, 820].forEach((f, i) => {
      this._playTone(f, 0.14, { type: 'sine', gain: 0.15, attack: 0.008, delay: 0.1 + i * 0.075 });
    });
  }

  playCelebrate() {
    this.unlock();
    const fanfare = [72, 76, 79, 84, 79, 84, 88];
    fanfare.forEach((n, i) => {
      this._playTone(this._midiToFreq(n), 0.68, {
        type: 'triangle',
        gain: 0.19,
        attack: 0.01,
        delay: i * 0.085,
      });
    });
  }
}

export const audio = new CozyAudio();
