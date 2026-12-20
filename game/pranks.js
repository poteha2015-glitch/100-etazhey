// These are temporary drawings. None of the effects modify the hotel simulation.
const Pranks = (() => {
  const effects = {
    mask: 'Белая маска',
    eyes: 'Взгляды',
    shadow: 'Из-за угла',
    spiders: 'Пауки',
    smile: 'Улыбка',
    hands: 'Ладони',
    cracks: 'Трещины',
    vines: 'Щупальца',
    floor: 'Этаж 404',
    warning: 'За спиной',
    crawler: 'Ползун',
    teeth: 'Пасть',
  };
  const duration = 4000;
  const valid = (id) => typeof id === 'string' && Object.hasOwn(effects, id);
  function matches(code) {
    return (
      typeof code === 'string' &&
      ['пранкпанель', 'prankpanel'].includes(
        code
          .trim()
          .toLowerCase()
          .replace(/[\s_-]+/g, ''),
      )
    );
  }
  // Only the local menu uses this check. There are no server privileges.
  async function checkPassword(value) {
    if (!/^\d{8}$/.test(value)) return false;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    const hex = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('');
    return hex === '24e06c62dda1e7c63a1736a12ddd5b1acbfcfb53d051b8ecc23ed8c4219a6064';
  }

  // A single host limits how often one player can receive a prank, even from several friends.
  function createRelay() {
    const next = new Map();
    return (players, from, to, kind, now) => {
      if (
        !valid(kind) ||
        typeof to !== 'string' ||
        !Object.hasOwn(players, from) ||
        !Object.hasOwn(players, to)
      )
        return 'missing';
      if (from === to) return 'ok';
      if (players[to].pranksOff) return 'off';
      if (now < (next.get(to) || 0)) return 'wait';
      next.set(to, now + 10000);
      return 'ok';
    };
  }

  function draw(canvas, kind, elapsed, preview = false) {
    if (!valid(kind) || elapsed < 0 || elapsed >= duration) return;
    const c = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    const size = Math.min(w, h);
    const t = elapsed / duration;
    const still = preview || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const u = still ? 0.5 : t,
      wave = Math.sin(u * Math.PI);
    const fade = Math.min(1, t * 7, (1 - t) * 5);
    const ink = '#0b070d',
      bone = '#eadab9',
      fire = '#ff6538';
    c.save();
    c.globalAlpha = fade;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    function line(points, color, width) {
      c.beginPath();
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    function oval(x, y, rx, ry, color, angle = 0) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    }
    function shape(path, color) {
      c.fillStyle = color;
      c.fill(new Path2D(path));
    }
    // Each motif has a 100-unit coordinate system shared by its preview and in-game drawing.
    function at(x, y, s, fn, rotation = 0, mirror = 1) {
      c.save();
      c.translate(x * w, y * h);
      c.rotate(rotation);
      c.scale((mirror * s * size) / 100, (s * size) / 100);
      fn();
      c.restore();
    }
    function glow(color, blur) {
      c.shadowColor = color;
      c.shadowBlur = blur;
    }
    function face() {
      const paint = c.createRadialGradient(-12, -19, 1, 1, 1, 49);
      paint.addColorStop(0, '#fff6db');
      paint.addColorStop(0.63, '#b3a68f');
      paint.addColorStop(1, '#362d2b');
      glow('#030207', 18);
      shape('M-34 -12 C-35 -60 34 -60 34 -12 Q33 20 9 40 Q0 47 -10 40 Q-32 19 -34 -12Z', paint);
      glow(ink, 0);
      for (const sign of [-1, 1]) {
        oval(15 * sign, -8, 11, 7, ink, -sign * 0.29);
        oval(15 * sign, -8, 1.4, 1.6, fire);
        line([16 * sign, -3, 14 * sign, 5, 17 * sign, 11, 16 * sign, 16], '#423735', 0.8);
      }
      oval(0, 21, 6, 13 + 3 * wave, ink);
      line([-7, -42, -1, -30, -7, -24, -4, -17], ink, 1.25);
      line([-1, -30, 6, -29, 11, -22], ink, 0.85);
    }
    function eyes() {
      glow('#ea2f0b', 10);
      for (const side of [-1, 1]) {
        oval(side * 21, 0, 18, 8, '#ffb35e', -side * 0.25);
        oval(side * 20 + Math.sin(u * 8) * 3, 0, 4, 10, ink);
        oval(side * 20 + Math.sin(u * 8) * 3 - 2, -3, 1.5, 2, '#fff9e2');
      }
    }
    function spider() {
      glow('#cc907877', 5);
      for (const sign of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const dy = i * 13 - 20;
          line(
            [
              0,
              5,
              sign * 19,
              dy * 0.68,
              sign * (29 + Math.sin(i) * 6),
              dy * 1.6,
              sign * 42,
              dy * 1.54 + 10 + Math.sin(u * 20 + i) * 4,
            ],
            ink,
            3.8,
          );
        }
      oval(0, -9, 16, 19, ink);
      oval(0, 11, 11, 10, ink);
      oval(-5, -17, 5, 7, '#48333b');
      glow('#ff2010', 6);
      for (const x of [-7, -3, 3, 7]) oval(x, 14 - Math.abs(x) * 0.5, 1.6, 2, fire);
    }
    function grin() {
      glow('#b51709', 7);
      shape('M-48 -15 Q0 16 48 -15 Q0 52 -48 -15Z', ink);
      glow(ink, 0);
      for (let i = -6; i <= 6; i++) {
        const x = i * 6.5,
          y = 2 - x * x * 0.006;
        shape('M' + (x - 2.9) + ' ' + y + 'h5.8l-3 ' + (12 - Math.abs(i) * 0.95) + 'Z', bone);
      }
      oval(-19, -20, 3, 5, fire);
      oval(19, -20, 3, 5, fire);
    }
    function hand() {
      glow('#ceb4a64d', 7);
      c.globalAlpha *= 0.88;
      oval(0, 15, 21, 23, '#141018');
      for (const [x, y, a] of [
        [-32, 10, -0.74],
        [-19, -18, -0.26],
        [-5, -24, -0.05],
        [9, -21, 0.11],
        [22, -12, 0.27],
      ]) {
        oval(x, y, 4.7, 18, '#18131d', a);
        line([x, y, x + 1, y + 27], '#130e185e', 2);
      }
      line([-13, 15, -5, 9, 10, 11, 15, 15], '#dcc7ae66', 1.8);
      line([-11, 19, -6, 16, 6, 16], '#dcc7ae55', 1);
    }
    function glass() {
      for (let i = 0; i < 13; i++) {
        c.rotate(2.4);
        const length = 23 + (i % 5) * 7;
        const path = [0, 0, 10, 1, 14, -1, 22, 3, length, 5 - (i % 3) * 4];
        line(path, '#1c1422aa', 1.45);
        line(path, '#ddf5ffdc', 0.5);
        line([14, -1, 20, -7, 26, -8], '#f4fcff96', 0.45);
      }
      oval(0, 0, 2, 2, '#f6fff9');
    }
    function tendril() {
      for (let n = 0; n < 4; n++) {
        const y = n * 17 - 24,
          tip = Math.cos(u * 10 + n) * 18;
        c.beginPath();
        c.moveTo(-50, y + 9);
        c.bezierCurveTo(-15, y - 38, 10, y + 32, 45, tip + y);
        c.bezierCurveTo(10, y + 38, -19, y - 22, -50, y + 29);
        c.fillStyle = ink;
        c.fill();
        c.strokeStyle = '#ad6967';
        c.lineWidth = 0.8;
        c.stroke();
      }
    }
    function sign() {
      c.fillStyle = '#160c10';
      c.fillRect(-47, -32, 94, 64);
      c.strokeStyle = '#d1995d';
      c.lineWidth = 2;
      c.strokeRect(-45, -30, 90, 60);
      c.fillStyle = '#f8c492';
      c.textAlign = 'center';
      c.font = 'bold 11px system-ui';
      c.fillText('ЭТАЖ', 0, -16);
      glow('#e03015', 8);
      c.fillStyle = '#ff6340';
      c.font = 'bold 31px Georgia';
      c.fillText('404', 0, 10);
      c.font = 'bold 8px system-ui';
      c.fillText('ВЫХОДА НЕТ', 0, 23);
    }
    function warning() {
      for (let i = -1; i <= 1; i++) {
        const x = i * 16;
        glow('#690900', 9);
        shape('M' + (x + 17) + ' -44l-9 33 4 -5 -29 60 14 -42 -5 5Z', '#b22420');
      }
      glow(ink, 6);
      c.fillStyle = '#fff0c8';
      c.font = 'bold 13px Georgia';
      c.textAlign = 'center';
      c.fillText('Я ЗА ТОБОЙ', 0, 5);
    }
    function jaws() {
      c.fillStyle = ink;
      c.fillRect(-50, 0, 100, 6);
      for (let j = 0; j < 12; j++) {
        const x = -50 + j * 8.34;
        const tip = 11 + Math.abs(j - 5.5) * 1.5 + (j % 3 === 0 ? 6 : 0);
        const tooth = c.createLinearGradient(0, 3, 0, tip);
        tooth.addColorStop(0, '#6b4c42');
        tooth.addColorStop(1, bone);
        shape('M' + x + ' 4h8.2l-5 ' + tip + 'Z', tooth);
      }
    }
    if (!preview) {
      const shade = c.createRadialGradient(w / 2, h / 2, size * 0.12, w / 2, h / 2, Math.hypot(w, h) * 0.54);
      shade.addColorStop(0, '#06040a00');
      shade.addColorStop(1, '#0e0511d9');
      c.fillStyle = shade;
      c.fillRect(0, 0, w, h);
    }
    const show = (fn, x, y, s, r = 0, mirror = 1) =>
      at(preview ? 0.5 : x, preview ? 0.5 : y, preview ? 1 : s, fn, preview ? 0 : r, mirror);
    switch (kind) {
      case 'mask':
        show(face, 0.84 - 0.07 * wave, 0.45 + 0.04 * wave, 0.32 + 0.33 * wave, -0.23 + 0.14 * wave);
        break;
      case 'eyes':
        if (preview) at(0.5, 0.5, 1.1, eyes);
        else
          for (let i = 0; i < 8; i++)
            at(
              i % 2 ? 0.89 : 0.12,
              0.19 + Math.floor(i / 2) * 0.2,
              0.13 + 0.14 * Math.abs(Math.sin(u * 4 + i)),
              eyes,
              0.12 * Math.sin(i),
            );
        break;
      case 'shadow':
        show(
          () => {
            glow('#f286504a', 10);
            drawShadow(c, 2, 95);
          },
          1.25 - 0.38 * wave,
          0.52,
          0.79,
          -0.26,
        );
        break;
      case 'spiders':
        if (preview) at(0.5, 0.5, 1, spider);
        else
          for (let i = 0; i < 6; i++) {
            const x = [0.07, 0.23, 0.38, 0.62, 0.77, 0.93][i],
              y = wave * (0.31 + 0.44 * Math.abs(Math.cos(i * 1.7)));
            line([x * w, 0, x * w, y * h], '#d4c6c767', 1);
            at(x, y, 0.11 + (i % 3) * 0.045, spider);
          }
        break;
      case 'smile':
        show(grin, 0.5, 0.34, 0.33 + 0.3 * wave, 0.07 * Math.sin(u * 5));
        break;
      case 'hands':
        show(hand, 0.24, 0.31 + 0.24 * u, 0.46, -0.25);
        if (!preview && u > 0.2) at(0.79, 0.27 + 0.36 * u, 0.52, hand, 0.23, -1);
        break;
      case 'cracks':
        show(glass, 0.24, 0.32, 0.5 + 0.51 * wave);
        if (!preview && u > 0.24) at(0.79, 0.64, 0.68, glass, 0.6);
        break;
      case 'vines':
        show(tendril, -0.3 + 0.38 * wave, 0.38, 0.7);
        if (!preview) at(1.3 - 0.38 * wave, 0.65, 0.7, tendril, 0.15, -1);
        break;
      case 'floor':
        show(sign, 0.5, 0.3, 0.36, 0.15 * Math.sin(u * 9));
        break;
      case 'warning':
        show(warning, 0.5, 0.37, 0.52, -0.1);
        break;
      case 'crawler':
        show(
          () => {
            glow('#bf977866', 10);
            drawShadow(c, 3, 95);
          },
          -0.22 + 1.48 * u,
          0.77,
          0.52,
          0.06 * Math.sin(u * 22),
        );
        break;
      case 'teeth':
        for (const bottom of [false, true]) {
          c.save();
          c.translate(w / 2, bottom ? h : 0);
          c.scale(w / 100, ((bottom ? -1 : 1) * h) / 100);
          c.translate(0, preview ? 4 : -23 + wave * 22);
          jaws();
          c.restore();
        }
        break;
    }
    c.restore();
  }
  return { effects, valid, matches, checkPassword, duration, createRelay, draw };
})();
if (typeof module !== 'undefined') module.exports = Pranks;

function createPrankPanel(players, me, launch) {
  const $ = (selector) => document.querySelector(selector);
  const form = $('#codeForm'),
    code = $('#gameCode'),
    password = $('#prankPassword');
  const dialog = $('#prankPanel'),
    target = $('#prankTarget'),
    openButton = $('#openPranks');
  const status = $('#codeStatus'),
    submit = form.querySelector('button');
  const unlockSlot = '100-etazhey-pranks-unlocked-v1';
  let unlocked = false,
    attempt = 0;
  function setUnlocked(value) {
    unlocked = value;
    openButton.hidden = !value;
  }
  try {
    setUnlocked(localStorage.getItem(unlockSlot) === '1');
  } catch {}
  window.addEventListener('storage', (event) => {
    if (event.key !== unlockSlot && event.key !== null) return;
    setUnlocked(event.newValue === '1');
    reset();
  });
  function step(locked) {
    attempt++;
    form.reset();
    status.textContent = '';
    password.hidden = password.disabled = !locked;
    code.hidden = code.disabled = locked;
    $('#codeLabel').htmlFor = locked ? password.id : code.id;
    $('#codeLabel').textContent = locked ? 'Пароль пранк-панели' : 'Игровой код';
    submit.textContent = locked ? 'Открыть' : 'Применить';
    submit.disabled = false;
  }
  function reset() {
    dialog.close();
    step(false);
  }
  form.oninput = () => {
    status.textContent = '';
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    if (password.hidden) {
      if (!Pranks.matches(code.value)) {
        status.textContent = code.value.trim() ? 'Такого кода нет. Проверь написание.' : 'Сначала введи код.';
        code.select();
        return;
      }
      if (!unlocked) {
        step(true);
        password.focus();
        return;
      }
    } else {
      const current = ++attempt;
      submit.disabled = true;
      const value = password.value;
      password.value = '';
      try {
        const ok = await Pranks.checkPassword(value);
        if (attempt !== current) return;
        if (!ok) {
          status.textContent = 'Неверный пароль. Попробуй ещё раз.';
          password.focus();
          return;
        }
      } catch {
        if (attempt === current)
          status.textContent = 'Проверка пароля недоступна. Открой игру по ссылке HTTPS.';
        return;
      } finally {
        if (attempt === current) submit.disabled = false;
      }
      setUnlocked(true);
      try {
        localStorage.setItem(unlockSlot, '1');
      } catch {
        // The panel stays available in this tab when storage is disabled.
      }
    }
    step(false);
    open();
  };
  const previews = [];
  for (const [id, title] of Object.entries(Pranks.effects)) {
    const button = document.createElement('button');
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 148;
    canvas.setAttribute('aria-hidden', 'true');
    button.dataset.prank = id;
    button.append(canvas, title);
    $('#prankGrid').append(button);
    previews.push({ canvas, id });
    button.onclick = () => {
      if (!unlocked || !dialog.open) return;
      const to = target.value;
      dialog.close();
      launch(to, id);
    };
  }
  function open() {
    if (!unlocked || dialog.open) return;
    target.replaceChildren(new Option('На себе', me()));
    for (const [id, p] of Object.entries(players())) {
      if (id === me() || !p.bag) continue;
      const option = new Option(Hotel.label(p) + (p.pranksOff ? ' · отключены' : ''), id);
      option.disabled = !!p.pranksOff;
      target.append(option);
    }
    for (const { canvas, id } of previews) {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
      Pranks.draw(canvas, id, Pranks.duration / 2, true);
    }
    dialog.showModal();
    $('#prankGrid').scrollTop = 0;
  }
  openButton.onclick = open;
  $('#closePranks').onclick = () => dialog.close();
  return { reset, active: () => dialog.open };
}
