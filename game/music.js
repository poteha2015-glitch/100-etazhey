// Original score. Schedule just ahead of the audio clock so a slow frame can't stack notes.
function HotelMusic(slider, label) {
  const key = '100-etazhey-music-v1';
  let context,
    bus,
    echo,
    strings,
    next = 0,
    beat = 0,
    heartbeat = 0,
    playing = false,
    level = 35;
  try {
    const value = localStorage.getItem(key);
    if (value !== null && Number.isFinite(+value)) level = Math.max(0, Math.min(100, +value));
  } catch {}
  slider.value = level;
  function volume() {
    label.textContent = level ? level + '%' : 'Выкл.';
    if (bus) bus.gain.setTargetAtTime(playing ? level / 100 : 0, context.currentTime, 0.065);
  }
  slider.oninput = () => {
    level = Number(slider.value);
    try {
      localStorage.setItem(key, level);
    } catch {}
    if (level) prepare();
    volume();
  };
  volume();
  function prepare() {
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        bus = context.createGain();
        bus.gain.value = 0;
        bus.connect(context.destination);
        const decay = context.createGain(),
          lowpass = context.createBiquadFilter();
        echo = context.createDelay(1);
        echo.delayTime.value = 0.43;
        decay.gain.value = 0.36;
        lowpass.frequency.value = 1460;
        echo.connect(lowpass).connect(decay);
        decay.connect(echo);
        decay.connect(bus);
        strings = context.createPeriodicWave(
          new Float32Array(9),
          new Float32Array([0, 1, 0.48, 0.21, 0.17, 0.1, 0.09, 0.04, 0.03]),
        );
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {
      context = null;
    }
  }
  function start() {
    prepare();
    next = heartbeat = beat = 0;
  }
  function note(t, hz, amplitude, attack, length, end = hz, bowed = false) {
    const o = context.createOscillator(),
      envelope = context.createGain();
    if (bowed) o.setPeriodicWave(strings);
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + length);
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(amplitude, t + attack);
    envelope.gain.exponentialRampToValueAtTime(0.00005, t + length);
    o.connect(envelope);
    envelope.connect(bus);
    envelope.connect(echo);
    o.start(t);
    o.stop(t + length + 0.03);
  }
  // An uneven music-box phrase over slow, detuned fifths. The final note is left hanging.
  const melody = [
    0,
    null,
    7,
    8,
    null,
    3,
    null,
    null,
    -1,
    null,
    0,
    null,
    null,
    null,
    7,
    3,
    0,
    null,
    12,
    11,
    null,
    7,
    null,
    3,
    -1,
    null,
    null,
    null,
    -5,
    null,
    null,
    null,
  ];
  function bar(t, floor, unsettled) {
    const root = floor === -1 ? 41.2 : floor === 99 ? 49 : floor === 66 ? 51.91 : 55;
    if (beat % 8 === 0) {
      const bass = root * 2 ** ([0, -1, -5, -1][beat / 8] / 12);
      note(t, bass, 0.15, 1.35, 9, bass * 0.987, true);
      note(t, bass * 1.5, 0.075, 2.1, 8, bass * 1.506, true);
      note(t, bass * 2.013, 0.064, 1.65, 7.3, bass * 1.99);
    }
    const interval = melody[beat];
    if (interval !== null) {
      const pitch = root * 8 * 2 ** (interval / 12);
      note(t, pitch, 0.052, 0.009, 3.8, pitch * 0.995);
      note(t, pitch * 2.012, 0.013, 0.004, 1.25);
      note(t, pitch * 3.93, 0.006, 0.003, 0.55);
    }
    if (beat % 16 === 12 || (unsettled && beat % 8 === 2)) {
      note(t, 121, 0.07, 0.008, 0.37, 61, true);
      note(t + 0.29, 114, 0.049, 0.008, 0.32, 58, true);
      note(t + 0.86, 302, 0.021, 0.5, 2.9, 274, true);
    }
    beat = (beat + 1) % melody.length;
  }
  function update(world, id) {
    const p = world?.players[id];
    const audible = !!(p && !document.hidden && level && world.phase === 'playing' && context);
    if (playing !== audible) {
      playing = audible;
      volume();
    }
    if (!playing || context.state !== 'running') return;
    const t = context.currentTime;
    const distance = Math.min(
      ...world.monsters.filter((m) => m.reveal <= 2).map((m) => Hotel.distance(m, p)),
    );
    const fighting = !!(world.night?.boss || world.night?.started) && !world.night.done;
    const danger = fighting || (!world.below && !world.freeze && !p.hidden && !p.caught && distance < 5);
    if (next < t + 0.1) {
      next = Math.max(next, t + 0.02);
      bar(next, world.below ? -1 : world.floor, world.anomaly || danger);
      if (world.below) note(next, beat % 2 ? 933 : 667, 0.046, 0.004, 0.094, 160, true);
      if (fighting) {
        note(next, 69, 0.15, 0.012, 0.39, 38, true);
        note(next + 0.2, beat % 4 ? 109 : 220, 0.043, 0.007, 0.2, 47, true);
      }
      next += fighting ? 0.41 : danger ? 0.52 : 0.74;
    }
    if (danger && heartbeat < t + 0.1) {
      heartbeat = Math.max(heartbeat, t + 0.02);
      const power = 0.05 + 0.13 * (1 - Math.min(5, distance) / 5);
      note(heartbeat, 91, power, 0.018, 0.27, 44);
      note(heartbeat + 0.155, 75, power * 0.59, 0.02, 0.22, 46);
      heartbeat += 0.47 + 0.085 * Math.min(distance, 5);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      playing = false;
      volume();
    }
  });
  function warn() {
    if (!playing || context.state !== 'running') return;
    const t = context.currentTime + 0.015;
    note(t, 294, 0.079, 0.04, 0.62, 466, true);
    note(t + 0.23, 392, 0.067, 0.035, 0.73, 622, true);
  }
  function shut() {
    if (!context || !level || context.state !== 'running') return;
    const t = context.currentTime + 0.05;
    note(t, 277, 0.046, 0.09, 0.43, 166, true);
    note(t + 0.39, 123, 0.135, 0.007, 0.32, 48, true);
    note(t + 0.47, 812, 0.047, 0.003, 0.16, 280);
  }
  function search(kind) {
    if (!playing || context.state !== 'running') return;
    const t = context.currentTime + 0.012;
    if (kind === 'ring') {
      for (const q of [0, 0.48, 1.36, 1.84])
        for (const f of [744, 924]) note(t + q, f, 0.039, 0.006, 0.33, f * 0.985, true);
    } else if (kind === 'knock') {
      for (const q of [0, 0.31, 0.74]) note(t + q, 148, 0.17, 0.004, 0.26, 46, true);
    } else if (kind === 'strike' || kind === 'crack' || kind === 'wound') {
      for (const f of [57, 88, 157]) note(t, f, 0.13, 0.01, 0.77, f * 0.36, true);
    } else if (kind === 'visitor' || kind === 'slideRoom') {
      for (const f of [134, 151, 274]) note(t, f, 0.072, 0.16, 1.94, f * 0.42, true);
    } else if (kind === 'open' || kind === 'chime' || kind === 'wire') {
      [392, 587, 784].forEach((f, i) => note(t + i * 0.1, f, 0.055, 0.006, 0.85));
    } else if (kind === 'alarm' || kind === 'error') {
      note(t, 331, 0.068, 0.017, 0.43, 169, true);
      note(t + 0.28, 277, 0.058, 0.015, 0.41, 124, true);
    } else if (kind === 'slide') {
      note(t, 106, 0.095, 0.006, 0.12, 63, true);
      note(t + 0.042, 215, 0.048, 0.045, 0.28, 148, true);
      note(t + 0.29, 128, 0.08, 0.004, 0.12, 54, true);
    } else if (kind === 'key' || kind === 'coin') {
      const hz = kind === 'key' ? 988 : 1319;
      note(t, hz, 0.066, 0.004, 0.35, hz * 0.97);
      note(t + 0.075, hz * 1.5, 0.04, 0.004, 0.46);
    } else if (kind === 'battery') note(t, 391, 0.06, 0.02, 0.28, 784);
    else note(t, 500, 0.051, 0.016, 0.41, 90, true);
  }
  return { prepare, start, update, warn, shut, search };
}
