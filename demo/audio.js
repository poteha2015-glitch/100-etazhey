/** Quiet, asset-free soundscape. Call start() from the player's first click. */
export class AmbientAudio {
  constructor() {
    this.context = null;
    this.scene = 'morning';
    this.muted = false;
    this.destroyed = false;
    this.sources = new Set();
    this.nodes = new Set();
    this.distantTimer = null;
    this.foot = 0;
  }

  async start() {
    if (this.destroyed) return false;
    try {
      if (!this.context) {
        const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioContext) return false;
        this.context = new AudioContext();
        const ctx = this.context;
        this.master = this._node(ctx.createGain());
        this.master.gain.value = this.muted ? 0 : 0.48;
        this.master.connect(ctx.destination);
        this.ambience = this._node(ctx.createGain());
        this.ambience.gain.value = 0;
        this.ambience.connect(this.master);

        // A shared noise buffer avoids allocations on every footstep.
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

        this.airFilter = this._node(ctx.createBiquadFilter());
        this.airFilter.type = 'lowpass';
        this.airFilter.frequency.value = 650;
        this.airFilter.Q.value = 0.3;
        this.airGain = this._node(ctx.createGain());
        this.airGain.gain.value = 0.055;
        const air = ctx.createBufferSource();
        air.buffer = this.noise;
        air.loop = true;
        air.connect(this.airFilter).connect(this.airGain).connect(this.ambience);
        this._source(air);
        air.start();

        this.humGain = this._node(ctx.createGain());
        this.humGain.gain.value = 0.018;
        this.humGain.connect(this.ambience);
        for (const frequency of [50, 100.15]) {
          const hum = ctx.createOscillator();
          hum.type = 'sine';
          hum.frequency.value = frequency;
          hum.connect(this.humGain);
          this._source(hum);
          hum.start();
        }
        this.setScene(this.scene);
      }
      return await this.resume();
    } catch {
      // Unsupported/blocked audio must never interrupt the game.
      this.destroy();
      return false;
    }
  }

  setScene(theme) {
    const themes = {
      morning: { air: 0.052, cutoff: 950, hum: 0.008, level: 0.7 },
      landing: { air: 0.07, cutoff: 620, hum: 0.023, level: 0.8 },
      hotel: { air: 0.075, cutoff: 430, hum: 0.03, level: 0.9 },
      return: { air: 0.04, cutoff: 760, hum: 0.012, level: 0.65 },
    };
    this.scene = Object.hasOwn(themes, theme) ? theme : 'morning';
    const config = themes[this.scene];
    this.ambientLevel = config.level;
    if (!this.context || this.context.state === 'closed') return;
    this._fade(this.airGain.gain, config.air, 0.7);
    this._fade(this.airFilter.frequency, config.cutoff, 0.7);
    this._fade(this.humGain.gain, config.hum, 0.7);
    this._fade(this.ambience.gain, config.level, 0.9);
    this._scheduleDistant();
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.master && this.context?.state !== 'closed') {
      this._fade(this.master.gain, this.muted ? 0 : 0.48, 0.07);
    }
  }

  step() {
    if (!this._audible()) return;
    this.foot++;
    this._noiseBurst(0.13, 0.1, this.foot % 2 ? 190 : 220, 0, 'lowpass');
    this._tone(this.foot % 2 ? 71 : 77, 0.11, 0.035, 0, 40);
  }

  cue(name) {
    if (!this._audible()) return;
    switch (name) {
      case 'interact':
        this._noiseBurst(0.055, 0.055, 800);
        break;
      case 'lift':
        this._tone(83, 1.8, 0.027, 0, 62);
        this._noiseBurst(1.4, 0.035, 250, 0.1, 'lowpass');
        this._tone(623, 0.8, 0.023, 1.25);
        break;
      case 'outage': {
        const now = this.context.currentTime;
        const gain = this.ambience.gain;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(gain.value, now);
        gain.linearRampToValueAtTime(0.035, now + 0.08);
        gain.setValueAtTime(0.035, now + 0.9);
        gain.linearRampToValueAtTime(this.ambientLevel ?? 0.8, now + 2.2);
        this._noiseBurst(0.08, 0.035, 900);
        break;
      }
      case 'clue':
        this._tone(261.6, 1.1, 0.032);
        this._tone(392, 1.3, 0.024, 0.16);
        break;
      case 'knock':
        for (const delay of [0, 0.38, 0.84]) {
          this._tone(96, 0.18, 0.06, delay, 65);
          this._noiseBurst(0.065, 0.055, 330, delay, 'lowpass');
        }
        break;
      case 'end':
        this._tone(174.6, 2.4, 0.036);
        this._tone(261.6, 2.5, 0.027, 0.25);
        this._tone(349.2, 2.7, 0.02, 0.5);
        break;
      default:
        break;
    }
  }

  suspend() {
    clearTimeout(this.distantTimer);
    this.distantTimer = null;
    if (this.context && this.context.state !== 'closed') {
      try { this.context.suspend().catch(() => {}); } catch { /* Optional audio. */ }
    }
  }

  async resume() {
    if (!this.context || this.destroyed || this.context.state === 'closed') return false;
    try {
      if (this.context.state !== 'running') {
        // Some browsers leave autoplay requests pending. Do not hold up play.
        let timeout;
        try {
          await Promise.race([
            this.context.resume(),
            new Promise(resolve => { timeout = setTimeout(resolve, 350); }),
          ]);
        } finally {
          clearTimeout(timeout);
        }
      }
      this._scheduleDistant();
      return this.context.state === 'running';
    } catch {
      return false;
    }
  }

  destroy() {
    this.destroyed = true;
    clearTimeout(this.distantTimer);
    this.distantTimer = null;
    for (const source of this.sources) {
      source.onended = null;
      try { source.stop(); } catch { /* Already stopped. */ }
      try { source.disconnect(); } catch { /* Already disconnected. */ }
    }
    for (const node of this.nodes) {
      try { node.disconnect(); } catch { /* Already disconnected. */ }
    }
    this.sources.clear();
    this.nodes.clear();
    if (this.context && this.context.state !== 'closed') {
      try { this.context.close().catch(() => {}); } catch { /* Already closing. */ }
    }
    this.noise = null;
  }

  _audible() {
    return !this.destroyed && !this.muted && this.context?.state === 'running';
  }

  _node(node) {
    this.nodes.add(node);
    return node;
  }

  _source(source, transientNodes = []) {
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      source.disconnect();
      for (const node of transientNodes) {
        node.disconnect();
        this.nodes.delete(node);
      }
    };
    return source;
  }

  _fade(parameter, value, duration) {
    const now = this.context.currentTime;
    parameter.cancelScheduledValues(now);
    parameter.setValueAtTime(parameter.value, now);
    parameter.linearRampToValueAtTime(value, now + duration);
  }

  _envelope(duration, peak, delay) {
    const start = this.context.currentTime + delay;
    const gain = this._node(this.context.createGain());
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.055, duration * 0.14));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(this.master);
    return { start, gain };
  }

  _tone(frequency, duration, peak, delay = 0, endFrequency = frequency) {
    const { start, gain } = this._envelope(duration, peak, delay);
    const oscillator = this.context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.linearRampToValueAtTime(endFrequency, start + duration);
    oscillator.connect(gain);
    this._source(oscillator, [gain]);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  _noiseBurst(duration, peak, frequency, delay = 0, type = 'bandpass') {
    const { start, gain } = this._envelope(duration, peak, delay);
    const filter = this._node(this.context.createBiquadFilter());
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.65;
    const noise = this.context.createBufferSource();
    noise.buffer = this.noise;
    noise.connect(filter).connect(gain);
    this._source(noise, [filter, gain]);
    noise.start(start, Math.random() * Math.max(0, 3 - duration - 0.05));
    noise.stop(start + duration + 0.025);
  }

  _scheduleDistant() {
    clearTimeout(this.distantTimer);
    this.distantTimer = null;
    if (this.destroyed || this.context?.state !== 'running' || this.scene === 'morning') return;
    this.distantTimer = setTimeout(() => {
      this.cue('lift');
      this._scheduleDistant();
    }, 19000 + Math.random() * 14000);
  }
}
