// The hotel, bestiary and pranks share the same original artwork.
const shadows = new Image(),
  firstShadow = new Image();
shadows.src = './game/shadows.png';
firstShadow.src = './game/first-shadow.png';
function drawShadow(ctx, kind, h) {
  const atlas = kind === 5 ? firstShadow : shadows;
  if (!atlas.naturalWidth) {
    // Keep an enemy visible even before its image finishes loading.
    ctx.fillStyle = '#160f17';
    ctx.beginPath();
    ctx.ellipse(0, 0, h * 0.27, h * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8b364';
    ctx.fillRect(-h * 0.08, -h * 0.23, h * 0.16, h * 0.028);
    return;
  }
  const [x, y, width, height] = [
    [110, 0, 426, 624],
    [666, 25, 553, 602],
    [4, 645, 606, 580],
    [627, 628, 620, 562],
    [0, 0, 1024, 1536],
  ][kind - 1];
  const w = (h * width) / height;
  ctx.drawImage(atlas, x, y, width, height, -w / 2, -h / 2, w, h);
}

function drawAvatar(ctx, id, slot, reveal, caught) {
  const outfit = Gear.skins.find((v) => v.id === id);
  const color = caught ? '#e56b52' : reveal ? '#461729' : outfit?.color || Hotel.colors[slot - 1];
  const trim = outfit?.trim || '#e3f0ef';
  const box = (fill, ...args) => {
    ctx.fillStyle = fill;
    ctx.fillRect(...args);
  };
  const polygon = (fill, points) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  if (caught) {
    ctx.translate(0, 0.22);
    ctx.scale(1, 0.56);
  }
  for (const x of [-0.135, 0.015]) {
    box('#26202a', x, 0.04, 0.12, 0.43);
    box('#0e0e14', x - 0.012, 0.42, 0.144, 0.08);
  }
  box(color, -0.155, -0.255, 0.31, 0.392);
  for (const x of [-0.229, 0.151]) {
    box(color, x, -0.222, 0.078, 0.356);
    box(trim, x, 0.084, 0.078, 0.022);
    box('#281e21', x, 0.134, 0.078, 0.065);
  }
  if (id === 'night' || id === 'scout') {
    polygon(color, [
      [-0.215, -0.25],
      [-0.17, -0.455],
      [0, -0.565],
      [0.17, -0.455],
      [0.215, -0.25],
      [0.304, 0.32],
      [0.105, 0.18],
      [-0.105, 0.18],
      [-0.304, 0.32],
    ]);
    polygon('#100e1955', [
      [-0.22, -0.23],
      [-0.11, 0.16],
      [-0.3, 0.32],
    ]);
    polygon('#100e1955', [
      [0.22, -0.23],
      [0.11, 0.16],
      [0.3, 0.32],
    ]);
  }
  ctx.fillStyle = reveal ? '#130d1c' : '#d6a784';
  ctx.beginPath();
  ctx.arc(0, -0.348, 0.124, 0, Math.PI * 2);
  ctx.fill();
  for (const x of [-0.074, 0.039]) box(reveal ? '#ff3e37' : '#241821', x, -0.36, 0.035, 0.038);
  box('#372631', -0.12, -0.462, 0.24, 0.062);
  polygon(trim, [
    [-0.13, -0.253],
    [0, -0.125],
    [0.13, -0.253],
  ]);
  polygon(color, [
    [-0.103, -0.264],
    [0, -0.169],
    [0.103, -0.264],
  ]);
  box('#100e1929', 0, -0.25, 0.151, 0.386);
  if (id === 'porter') {
    box(color, -0.145, -0.521, 0.29, 0.102);
    box(trim, -0.145, -0.45, 0.29, 0.018);
    box('#1a1316', -0.16, -0.418, 0.32, 0.022);
    for (const x of [-0.06, 0.04]) for (let i = 0; i < 3; i++) box(trim, x, -0.096 + 0.072 * i, 0.025, 0.025);
  }
  if (id === 'scout') {
    polygon('#614530', [
      [-0.155, -0.24],
      [-0.125, -0.24],
      [0.14, 0.11],
      [0.09, 0.11],
    ]);
    box('#a47546', 0.015, 0.035, 0.161, 0.127);
    box(trim, 0.078, 0.052, 0.034, 0.033);
  }
  if (id === 'royal') {
    polygon(trim, [
      [-0.136, -0.427],
      [-0.16, -0.564],
      [-0.08, -0.51],
      [0, -0.61],
      [0.08, -0.51],
      [0.16, -0.564],
      [0.136, -0.427],
    ]);
    box('#b23634', -0.025, -0.507, 0.05, 0.05);
    box(trim, -0.175, -0.006, 0.35, 0.035);
    box(trim, -0.235, -0.251, 0.103, 0.057);
    box(trim, 0.132, -0.251, 0.103, 0.057);
  }
  if (id === 'night') {
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(0, -0.029, 0.073, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0.034, -0.05, 0.065, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawPortrait(canvas, id, slot = 1, monster = false) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.translate(canvas.width / 2, canvas.height * 0.55);
  const unit = canvas.height * 0.85;
  c.scale(unit, unit);
  drawAvatar(c, id, slot, monster, false);
  c.restore();
}
function illustrateRecords(bindControl) {
  const grid = document.querySelector('#creatures');
  const toggle = grid.querySelector('#motion'),
    art = grid.querySelector('#artToggle');
  let walking = !matchMedia('(prefers-reduced-motion: reduce)').matches,
    drawings = false;
  let elapsed = 0,
    previous = 0;
  const models = [...grid.querySelectorAll('canvas')].map((canvas, i) => {
    const kind = Number(canvas.dataset.kind),
      c = canvas.getContext('2d');
    let yaw = [-1.28, -1.32, 1.49, -0.08, -0.14, -0.41][i],
      drag = null;
    canvas.setAttribute('role', 'slider');
    canvas.setAttribute('aria-label', Hotel.name(kind) + ' · поворот');
    canvas.setAttribute('aria-valuemax', '360');
    function paint() {
      c.clearRect(0, 0, 440, 336);
      if (drawings) {
        if (kind === Hotel.twinKind) return drawPortrait(canvas, 'classic', 1, true);
        c.save();
        c.translate(220, 168);
        drawShadow(c, kind, 310);
        c.restore();
        return;
      }
      c.save();
      c.translate(220, 304);
      c.scale(1, 0.15);
      const shade = c.createRadialGradient(0, 0, 10, 0, 0, 141);
      shade.addColorStop(0, '#08050af0');
      shade.addColorStop(1, '#130d0a00');
      c.fillStyle = shade;
      c.fillRect(-142, -142, 284, 284);
      c.lineWidth = 2;
      for (const r of [131, 143]) {
        c.strokeStyle = '#cfa16477';
        c.beginPath();
        c.arc(0, 0, r, 0, 2 * Math.PI);
        c.stroke();
      }
      c.restore();
      Creatures.draw(
        c,
        220,
        304,
        kind === Hotel.twinKind ? 279 : 297,
        kind,
        yaw,
        elapsed * [0.81, 0.94, 0.88, 0.86, 1.04, 0.93][i],
        false,
        { reveal: true, atlas: kind === 5 ? firstShadow : shadows, clock: elapsed },
      );
    }
    function rotate(a) {
      yaw = a;
      canvas.setAttribute('aria-valuenow', Math.round(((((yaw * 180) / Math.PI) % 360) + 360) % 360));
      paint();
    }
    canvas.onpointerdown = (e) => {
      if (drawings || e.button !== 0) return;
      drag = { x: e.clientX, yaw, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (drag?.id === e.pointerId)
        rotate(drag.yaw + ((e.clientX - drag.x) * Math.PI * 2) / canvas.clientWidth);
    };
    canvas.onlostpointercapture = () => (drag = null);
    canvas.onkeydown = (e) => {
      if (drawings || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      rotate(yaw + (e.key === 'ArrowLeft' ? -0.25 : 0.25));
    };
    rotate(yaw);
    return { canvas, paint };
  });
  function controls() {
    toggle.disabled = drawings;
    toggle.textContent = walking ? 'Остановить шаг' : 'Включить ходьбу';
    art.textContent = drawings ? '3D-модели' : 'Рисунки';
    grid.querySelector('small').hidden = drawings;
    for (const { canvas } of models) {
      canvas.tabIndex = drawings ? -1 : 0;
      canvas.setAttribute('aria-disabled', drawings);
    }
  }
  function repaint() {
    for (const { paint } of models) paint();
  }
  for (const image of [shadows, firstShadow])
    if (!image.complete)
      image.addEventListener(
        'load',
        () => {
          if (grid.isConnected) repaint();
        },
        { once: true },
      );
  bindControl(art, () => {
    drawings = !drawings;
    controls();
    repaint();
  });
  bindControl(toggle, () => {
    walking = !walking;
    controls();
  });
  controls();
  function animate(now) {
    if (!grid.isConnected) return;
    if (!walking || drawings) previous = now;
    else if (now - previous >= 50) {
      elapsed += Math.min(0.1, (now - previous) / 1000);
      previous = now;
      for (const { canvas, paint } of models) {
        const { top, bottom } = canvas.getBoundingClientRect();
        if (top < innerHeight && bottom > 0) paint();
      }
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}

// A ray-cast corridor and procedurally painted surfaces. All materials are local.
function HotelView(canvas, still = false) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const furniture = Props.room();
  let W, H, material, materialKey, planes, lights;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palettes = {
    [-1]: ['#638080', '#172d31', '#5a6c68', '#aff1cf'],
    7: ['#b2a57a', '#4e372a', '#987654', '#ffd797'],
    27: ['#7a8485', '#263538', '#6b7b7a', '#b3dcde'],
    13: ['#998566', '#3c261d', '#795e42', '#e7c084'],
    25: ['#9fa68c', '#214946', '#6c8c76', '#dce9b9'],
    41: ['#97798b', '#342336', '#5a3f50', '#f4beb2'],
    66: ['#768392', '#192734', '#445064', '#ceeaff'],
    99: ['#973734', '#2e171e', '#762425', '#ffac73'],
    restaurant: ['#9c5343', '#481e21', '#8d572d', '#ffd989'],
    pool: ['#3d98a3', '#174868', '#60a6ac', '#aff5ff'],
    clinic: ['#97afa2', '#385f5d', '#708f8c', '#dbf9e1'],
    cellar: ['#784b36', '#482621', '#775244', '#ed9d52'],
    suite: ['#756078', '#321f2a', '#665046', '#efc699'],
    hotel: ['#988466', '#422523', '#795538', '#f4bf72'],
  };
  function surface(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c.getContext('2d');
  }
  // Under the peeled wallpaper, the eye follows the viewer along the wall.
  // Cache one texture per visible socket instead of painting once per ray.
  function watchingWall(wall, rand) {
    const base = surface(256);
    base.drawImage(wall, 0, 0);
    const tau = Math.PI * 2;
    const stain = base.createRadialGradient(128, 101, 12, 128, 101, 101);
    stain.addColorStop(0, '#090407');
    stain.addColorStop(0.4, '#200c0cde');
    stain.addColorStop(1, '#29151b00');
    base.fillStyle = stain;
    base.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 62; i++) {
      const angle = rand() * tau;
      let x = 128 + Math.cos(angle) * 27,
        y = 100 + Math.sin(angle) * 13;
      const n = 3 + rand() * 12;
      for (let j = 0; j < n; j++) {
        base.beginPath();
        base.moveTo(x, y);
        const dir = angle + rand() * 1.8 - 0.9;
        x += Math.cos(dir) * 8;
        y += Math.sin(dir) * 6;
        base.lineTo(x, y);
        base.strokeStyle = i % 2 ? '#160a0be0' : '#33110dd9';
        base.lineWidth = (1 - j / n) * (i % 3 === 0 ? 4 : 1.75);
        base.stroke();
      }
    }
    for (let i = 0; i < 31; i++) {
      const x = 89 + rand() * 77;
      base.fillStyle = '#16090c81';
      base.fillRect(x, 104, rand() * 3, rand() * 66);
    }
    const cache = new Map();
    function eye(key, side, distance, time) {
      let e = cache.get(key);
      if (!e) {
        if (cache.size >= 14) cache.delete(cache.keys().next().value);
        e = { c: surface(256) };
        cache.set(key, e);
      }
      const blink = reduced ? 1 : Math.min(1, Math.abs(((time + key * 0.73) % 4.8) - 2.4) * 6);
      const x = 128 + Math.round((22 * side) / Math.hypot(distance, side));
      const y = 101 + Math.round(3 / Math.max(0.7, distance));
      const lift = Math.round(blink * 22);
      if (e.lift === lift && e.x === x && e.y === y) return e.c.canvas;
      Object.assign(e, { lift, x, y });
      const c = e.c;
      c.drawImage(base.canvas, 0, 0);
      c.save();
      c.translate(128, 101);
      c.scale(1, 0.74);
      c.translate(-128, -101);
      c.beginPath();
      c.moveTo(72, 101);
      c.bezierCurveTo(108, 101 - lift * 1.6, 145, 101 - lift * 1.35, 184, 101);
      c.bezierCurveTo(150, 101 + lift * 0.99, 111, 101 + lift * 1.03, 72, 101);
      c.closePath();
      c.strokeStyle = '#14070a';
      c.lineWidth = 7;
      c.stroke();
      c.clip();
      const white = c.createRadialGradient(129, 106, 4, 125, 99, 51);
      white.addColorStop(0, '#fff6d8');
      white.addColorStop(0.5, '#e3bc94');
      white.addColorStop(0.8, '#892e1c');
      white.addColorStop(1, '#290d0f');
      c.fillStyle = white;
      c.fill();
      function disk(x, y, r, fill) {
        c.fillStyle = fill;
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.fill();
      }
      const iris = c.createRadialGradient(x, y, 5, x, y, 20);
      for (const [a, b] of [
        [0, '#0e0709'],
        [0.46, '#ffb833'],
        [0.74, '#c8230c'],
        [1, '#12070a'],
      ])
        iris.addColorStop(a, b);
      disk(x, y, 21, '#0a0406');
      disk(x, y, 20, iris);
      for (let i = 0; i < 45; i++) {
        const a = (i * tau) / 45;
        c.strokeStyle = '#30020688';
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
        c.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19);
        c.stroke();
      }
      disk(x, y, 10, '#07040a');
      disk(x - 6, y - 6, 3.8, '#fffff5');
      disk(x + 6, y + 6, 1.3, '#ffdeb7');
      c.restore();
      return c.canvas;
    }
    return eye;
  }
  // Seamless worn runner and coffered ceiling, sampled in world space.
  function textiles(rand) {
    const c = surface(128);
    c.fillStyle = '#651e21';
    c.fillRect(0, 0, 128, 128);
    c.translate(64, 64);
    function diamond(r, color, width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(r, 0);
      c.lineTo(0, r);
      c.lineTo(-r, 0);
      c.lineTo(0, -r);
      c.closePath();
      c.stroke();
    }
    diamond(53, '#370f18', 6);
    diamond(50, '#af7448', 1.8);
    diamond(42, '#c28a4b', 2);
    diamond(39, '#230f13', 3);
    diamond(17, '#905627', 3);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.strokeStyle = '#b78445';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 5);
      c.bezierCurveTo(-14, 18, 0, 20, 0, 34);
      c.bezierCurveTo(0, 20, 14, 18, 0, 5);
      c.stroke();
      if (i % 2 === 0) {
        c.fillStyle = '#d9994a';
        c.fillRect(-3, 48, 6, 6);
      } else {
        c.fillStyle = '#320e12';
        c.fillRect(-7, 60, 14, 30);
        diamond(6, '#d9994a', 1);
      }
    }
    const pixels = c.getImageData(0, 0, 128, 128).data;
    for (let i = 0; i < pixels.length; i += 4) {
      const k = 0.59 + rand() * 0.44;
      for (let j = 0; j < 3; j++) pixels[i + j] *= k;
    }
    return pixels;
  }
  function materials(floor, loop) {
    let seed = 76;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const zone = Night.zone(floor);
    const [paper, wood, rim, gold] = palettes[floor] || palettes[zone] || palettes.hotel;
    const c = surface(256);
    const rect = (color, x, y, a, b) => {
      c.fillStyle = color;
      c.fillRect(x, y, a, b);
    };
    rect(paper, 0, 0, 256, 256);
    if (zone === 'pool' || zone === 'clinic' || zone === 'cellar') {
      const brick = zone === 'cellar',
        h = brick ? 22 : 32;
      for (let j = 0; j < 256; j += h)
        for (let i = -64; i < 256; i += brick ? 64 : 32) {
          const x = i + (brick && (j / h) % 2 ? 32 : 0);
          const w = brick ? 64 : 32;
          rect('#08161999', x, j, w, h);
          rect(j > 136 ? wood : paper, x + 1, j + 1, w - 2, h - 2);
          rect(rand() > 0.5 ? '#f0fcff1a' : '#140f131c', x + 2, j + 2, w - 4, h - 4);
          rect('#fff2', x + 2, j + 2, w - 5, 1);
        }
      if (zone === 'clinic') {
        rect('#dce5ca', 102, 60, 52, 54);
        rect('#992732', 121, 67, 14, 40);
        rect('#992732', 108, 80, 40, 14);
      } else if (zone === 'pool') {
        for (let i = 0; i < 256; i += 16) rect('#def8e8', i, 127 + Math.sin(i / 18) * 4, 16, 5);
      } else
        for (const y of [28, 48]) {
          rect('#231917', 0, y, 256, 14);
          rect('#975736', 0, y + 1, 256, 9);
          rect('#d59764', 0, y + 3, 256, 2);
          rect('#34231d', 114, y - 4, 9, 21);
        }
    } else if (floor === 25) {
      for (let i = 0; i < 140; i++) rect('#2e362d20', rand() * 256, 0, rand() * 3, rand() * 135);
      rect(wood, 0, 125, 256, 131);
      for (let i = 0; i < 256; i += 32)
        for (let j = 128; j < 256; j += 24) {
          rect('#b3e3b330', i, j, 31, 23);
          rect('#0a202233', i, j, 31, 1);
        }
    } else {
      for (let i = 0; i < 256; i += 32) {
        rect('#25161116', i, 0, 15, 160);
        for (let j = 0; j < 175; j += 32) {
          c.strokeStyle = '#35241844';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(i + 8, j - 14);
          c.bezierCurveTo(i + 23, j + 1, i + 8, j + 2, i + 8, j + 14);
          c.bezierCurveTo(i + 8, j + 2, i - 7, j + 1, i + 8, j - 14);
          c.stroke();
        }
      }
      rect(wood, 0, 161, 256, 95);
      for (let i = 0; i < 256; i += 64) {
        rect(rim, i + 6, 172, 52, 68);
        rect('#1a1010', i + 6, 172, 51, 67);
        rect(wood, i + 9, 175, 46, 62);
      }
      for (let i = 0; i < 500; i++) rect('#10081118', rand() * 256, 170, rand() * 2, 85);
    }
    for (const [y, h] of [
      [0, 14],
      [floor === 25 ? 122 : 157, 10],
      [244, 12],
    ]) {
      rect('#1a110e', 0, y, 256, h);
      rect(rim, 0, y + 1, 256, h - 4);
      rect(gold, 0, y + 1, 256, 1);
      rect(wood, 0, y + 3, 256, 2);
      rect('#0002', 0, y + h, 256, 3);
    }
    if (zone === 'suite')
      for (let j = 0; j < 14; j++) {
        rect('#311b2177', rand() * 256, rand() * 100, 1 + rand() * 5, rand() * 105);
      }
    if (zone === 'restaurant')
      for (let x = 16; x < 256; x += 32) {
        rect('#ffc87755', x, 12, 1, 145);
        for (let y = 29; y < 160; y += 39) {
          c.save();
          c.translate(x, y);
          c.rotate(Math.PI / 4);
          c.strokeStyle = '#ffcb6b99';
          c.strokeRect(-5, -5, 10, 10);
          c.restore();
        }
      }
    for (let i = 0; i < 7000; i++)
      rect(rand() > 0.5 ? '#fff5cf11' : '#160f1222', rand() * 256, rand() * 256, rand() * 3, rand() * 4);
    for (let i = 0; i < 44; i++) {
      const x = rand() * 256,
        y = rand() * 162,
        r = rand() * 36 + 6;
      const mould = c.createRadialGradient(x, y, 0, x, y, r);
      mould.addColorStop(0, '#19111557');
      mould.addColorStop(1, '#120f1400');
      rect(mould, x - r, y - r, r * 2, r * 2);
      if (i % 2 === 0) rect('#170b0d1d', x, y, rand() * 2, rand() * 71);
    }
    const light = c.createLinearGradient(0, 0, 0, 256);
    light.addColorStop(0, '#080711d4');
    light.addColorStop(0.24, '#0000');
    light.addColorStop(1, '#0006');
    c.fillStyle = light;
    c.fillRect(0, 0, 256, 256);
    const panel = surface(256);
    panel.drawImage(c.canvas, 0, 0);
    panel.translate(128, 128);
    panel.scale(0.82, 0.82);
    panel.translate(-128, -111);
    panel.strokeStyle = '#fff4c2';
    panel.lineWidth = 4;
    panel.shadowBlur = 6;
    panel.shadowColor = '#432910';
    panel.beginPath();
    panel.moveTo(98, 109);
    panel.lineTo(128, 85);
    panel.lineTo(158, 109);
    panel.moveTo(106, 102);
    panel.lineTo(106, 137);
    panel.lineTo(150, 137);
    panel.stroke();
    // The gilded frame shows the same broken house as the bedroom photograph.
    const painting = surface(256),
      crack = surface(256);
    for (const art of [painting, crack]) art.drawImage(c.canvas, 0, 0);
    const frame = painting.createLinearGradient(46, 45, 210, 168);
    ['#42291d', '#d5a55b', '#fff7b2', '#755033', '#f2ca7d'].forEach((v, i) => frame.addColorStop(i / 4, v));
    painting.shadowColor = '#080812';
    painting.shadowBlur = 14;
    painting.shadowOffsetY = 6;
    painting.fillStyle = frame;
    painting.fillRect(35, 42, 186, 128);
    painting.shadowBlur = painting.shadowOffsetY = 0;
    for (let i = 0; i < 5; i++) {
      painting.strokeStyle = i % 2 ? '#e7d79d' : '#3e2a20';
      painting.strokeRect(36 + i * 2, 43 + i * 2, 184 - i * 4, 126 - i * 4);
    }
    const sky = painting.createLinearGradient(0, 51, 0, 154);
    sky.addColorStop(0, '#1c2936');
    sky.addColorStop(0.7, '#c77343');
    sky.addColorStop(1, '#291c29');
    painting.fillStyle = sky;
    painting.fillRect(46, 53, 164, 106);
    painting.fillStyle = '#ffedbd';
    painting.beginPath();
    painting.arc(164, 87, 16, 0, 2 * Math.PI);
    painting.fill();
    painting.fillStyle = '#1f181a';
    painting.fillRect(46, 136, 164, 23);
    for (let i = 0; i < 44; i++) {
      const x = 48 + rand() * 159;
      if (Math.abs(x - 127) > 30) painting.fillRect(x, 137, 2, -rand() * 55);
    }
    painting.fillRect(107, 103, 42, 39);
    painting.beginPath();
    painting.moveTo(98, 105);
    painting.lineTo(128, 80);
    painting.lineTo(158, 105);
    painting.fill();
    painting.fillStyle = '#ffca6c';
    painting.fillRect(125, 115, 7, 20);
    painting.strokeStyle = '#ffebb3';
    painting.lineWidth = 3;
    painting.beginPath();
    painting.moveTo(98, 105);
    painting.lineTo(128, 80);
    painting.lineTo(158, 105);
    painting.moveTo(107, 99);
    painting.lineTo(107, 138);
    painting.lineTo(149, 138);
    painting.stroke();
    for (let i = 0; i < 10; i++) {
      crack.beginPath();
      crack.moveTo(128, 122);
      const a = i * 0.63;
      for (let j = 1; j <= 6; j++)
        crack.lineTo(
          128 + Math.cos(a) * j * 17 + rand() * 15 - 8,
          122 + Math.sin(a) * j * 14 + rand() * 15 - 8,
        );
      crack.strokeStyle = '#e2b87f80';
      crack.lineWidth = 5;
      crack.stroke();
      crack.strokeStyle = '#190f0c';
      crack.lineWidth = 3;
      crack.stroke();
    }
    crack.strokeStyle = '#ffebb3';
    crack.lineWidth = 3.5;
    crack.shadowBlur = 6;
    crack.shadowColor = '#432910';
    crack.beginPath();
    crack.moveTo(103, 125);
    crack.lineTo(128, 105);
    crack.lineTo(153, 125);
    crack.moveTo(110, 120);
    crack.lineTo(110, 149);
    crack.lineTo(146, 149);
    crack.stroke();
    const sign = surface(256);
    sign.drawImage(c.canvas, 0, 0);
    sign.fillStyle = wood;
    sign.fillRect(73, 72, 110, 57);
    sign.strokeStyle = gold;
    sign.strokeRect(76, 75, 104, 51);
    sign.fillStyle = gold;
    sign.font = 'bold 26px Georgia';
    sign.textAlign = 'center';
    sign.fillText(
      { 13: ['XIII', 'XII', 'XIV'][loop], 25: '2 «Б»', 41: '41', 99: 'XCIX' }[floor] ||
        (floor === -1 ? '−1' : String(floor).padStart(3, '0')),
      128,
      110,
    );
    const lamp = surface(256);
    lamp.drawImage(c.canvas, 0, 0);
    const halo = lamp.createRadialGradient(128, 72, 6, 128, 72, 98);
    halo.addColorStop(0, gold);
    halo.addColorStop(1, '#ffb35500');
    lamp.fillStyle = halo;
    lamp.fillRect(0, 0, 256, 220);
    const metal = lamp.createLinearGradient(107, 0, 149, 0);
    ['#422417', '#c49249', '#fde6a1', '#784018', '#2b1c15'].forEach((v, i) => metal.addColorStop(i / 4, v));
    lamp.fillStyle = metal;
    lamp.shadowColor = '#080509ee';
    lamp.shadowBlur = 6;
    lamp.shadowOffsetY = 3;
    lamp.beginPath();
    lamp.ellipse(128, 85, 11, 24, 0, 0, Math.PI * 2);
    lamp.fill();
    lamp.fillRect(125, 77, 6, 37);
    lamp.shadowBlur = lamp.shadowOffsetY = 0;
    lamp.fillStyle = '#ffce79';
    lamp.shadowBlur = 11;
    lamp.shadowColor = gold;
    lamp.beginPath();
    lamp.moveTo(117, 48);
    lamp.lineTo(139, 48);
    lamp.lineTo(147, 82);
    lamp.lineTo(109, 82);
    lamp.fill();
    lamp.shadowBlur = 0;
    lamp.fillStyle = '#fff9da';
    lamp.fillRect(122, 50, 12, 30);
    lamp.fillStyle = metal;
    for (const [x, y, w, h] of [
      [115, 47, 26, 3],
      [107, 81, 42, 4],
      [114, 86, 28, 2],
      [121, 103, 14, 4],
      [125, 40, 6, 7],
    ])
      lamp.fillRect(x, y, w, h);
    return {
      wall: c.canvas,
      panel: panel.canvas,
      painting: painting.canvas,
      crack: crack.canvas,
      sign: sign.canvas,
      lamp: lamp.canvas,
      eye: watchingWall(c.canvas, rand),
      rug: textiles(rand),
    };
  }
  function resize() {
    const w = still ? canvas.width : canvas.clientWidth,
      h = still ? canvas.height : canvas.clientHeight;
    const scale = Math.min(1, 780 / Math.max(w, h));
    W = canvas.width = 2 * Math.ceil((w * scale) / 2);
    H = canvas.height = 2 * Math.ceil((h * scale) / 2);
    planes = ctx.createImageData(W / 2, H / 2);
    lights = [];
    const radius = Math.min(W * 0.78, H * 0.82);
    for (const dark of [false, true])
      for (const lamp of [false, true]) {
        const g = ctx.createRadialGradient(
          W / 2,
          H / 2,
          0,
          W / 2,
          H / 2,
          lamp ? radius : Math.hypot(W, H) * 0.52,
        );
        if (lamp) {
          g.addColorStop(0, '#fff0bf40');
          g.addColorStop(0.36, '#ffedc21c');
          g.addColorStop(0.6, dark ? '#02030685' : '#0809102e');
          g.addColorStop(0.76, dark ? '#000' : '#05040980');
        } else {
          g.addColorStop(0, dark ? '#000' : '#110e1919');
          g.addColorStop(0.54, dark ? '#000' : '#09061142');
        }
        g.addColorStop(1, dark ? '#000' : '#09060cdd');
        lights.push(g);
      }
  }
  resize();
  if (!still) window.addEventListener('resize', resize);
  // Sample floor and ceiling at half resolution, projecting each row onto the map.
  const planeCanvas = document.createElement('canvas'),
    pc = planeCanvas.getContext('2d');
  function drawPlanes(focal, ca, sa, p, floor, dark, horizon, w) {
    const width = W / 2,
      height = H / 2;
    if (planeCanvas.width !== width || planeCanvas.height !== height) {
      planeCanvas.width = width;
      planeCanvas.height = height;
    }
    const data = planes.data;
    const zone = Night.zone(floor),
      pool = zone === 'pool',
      collapse = w.night?.mode === 'chase' ? w.night.front : -99;
    const school = floor === 25 || floor === -1 || zone === 'clinic' || zone === 'cellar',
      red = floor === 99,
      purple = floor === 41;
    for (let y = 0; y < height; y++) {
      const delta = horizon - (y * 2 + 1);
      const ceiling = delta > 0;
      const d = Math.min(40, (focal * 0.825) / Math.max(0.001, Math.abs(delta))),
        k = 1 / (1 + 0.17 * d + 0.029 * d * d);
      let wx = p.x + d * (ca + (sa * width) / focal),
        wy = p.y + d * (sa - (ca * width) / focal);
      for (let x = 0; x < width; x++, wx -= (2 * d * sa) / focal, wy += (2 * d * ca) / focal) {
        const u = wx - Math.floor(wx),
          v = wy - Math.floor(wy);
        const seam = u < 0.023 || v < 0.023;
        const edge = (u > 0.05 && u < 0.07) || (v > 0.05 && v < 0.07);
        const i = (x + y * width) * 4;
        const cx = u - 0.5,
          cy = v - 0.5;
        const squared = cx * cx + cy * cy;
        const onRow = Math.floor(wy) % 3 === 1;
        const onCol = Math.floor(wx) % 4 === 3;
        const nearLamp = onRow && onCol && !dark;
        const glow = nearLamp ? Math.max(0, 1 - squared * 2.7) : 0;
        if (ceiling) {
          const bulb = nearLamp && squared < 0.067;
          const top = bulb
            ? squared < 0.019
              ? 338
              : squared < 0.027
                ? 149
                : squared < 0.043
                  ? 36
                  : squared < 0.05
                    ? 144
                    : 46
            : (seam ? 18 : edge ? 90 : 65) + glow * 123;
          const light = top * k + (bulb && squared < 0.02 ? 100 : 0);
          data[i] = light + 6;
          data[i + 1] = light * (red ? 0.44 : bulb || glow ? 0.78 : 0.86) + 5;
          data[i + 2] = light * (purple ? 1 : bulb || glow ? 0.51 : 0.85) + 9;
        } else if (wx < collapse + 0.45) {
          data[i] = wx < collapse ? 5 : 175;
          data[i + 1] = wx < collapse ? 2 : 43;
          data[i + 2] = 13;
        } else if (pool) {
          const wave = Math.sin(wx * 8 + wy * 3 + (reduced ? 0 : w.time * 1.6));
          const shine = wave > 0.85 ? 36 : 0;
          const l = (seam ? 34 : 87 + wave * 14 + shine + glow * 65) * k;
          data[i] = l * 0.39;
          data[i + 1] = l * 1.1;
          data[i + 2] = l * 1.39;
        } else if (school) {
          const value = (seam ? 39 : (Math.floor(wx) + Math.floor(wy)) % 2 === 0 ? 108 : 72) * k;
          data[i] = value;
          data[i + 1] = value * 1.06;
          data[i + 2] = value * 0.92;
        } else {
          const pixel = (((v * 128) | 0) * 128 + ((u * 128) | 0)) * 4;
          const light = k * (0.87 + glow * 0.52);
          const border = Math.abs(cy);
          const runner = Math.floor(wy) === 4 || floor === 13;
          const trim = runner && border > 0.398;
          const band = border > 0.47 ? 36 : border > 0.453 ? 160 : border > 0.425 ? 65 : 114;
          const carpet = material.rug;
          data[i] = (trim ? band : carpet[pixel]) * light + 7;
          data[i + 1] = (trim ? band * 0.64 : carpet[pixel + 1]) * light + 5;
          data[i + 2] = (trim ? band * 0.34 : carpet[pixel + 2]) * light * (purple ? 1.8 : 1) + 10;
        }
        data[i + 3] = 255;
      }
    }
    pc.putImageData(planes, 0, 0);
    ctx.drawImage(planeCanvas, 0, 0, W, H);
  }
  function draw(world, id, angle, pitch = 0) {
    const p = world.players[id],
      floor = world.below ? -1 : world.floor;
    if (!p || !W || !H) return;
    const key = floor + '-' + world.loop;
    if (materialKey !== key) {
      materialKey = key;
      material = materials(floor, world.loop);
    }
    const a = world.night || {},
      b = a.boss;
    const dark = floor === 66 || world.anomaly?.kind === 'dark' || (a.mode === 'power' && !a.done);
    const effect = !still && !world.below && a.fx ? a.fx.kind : '';
    const age = effect ? world.time - a.fx.at : 0;
    const shaking =
      !reduced &&
      !still &&
      ((a.started && !a.done) || b?.phase === 'strike' || (effect === 'knock' && age < 1));
    const ripple = world.anomaly?.kind === 'rift';
    const time = world.time;
    const focal = Math.max(W * 0.73, H * 0.4),
      ca = Math.cos(angle),
      sa = Math.sin(angle);
    const depth = new Float32Array(W);
    // Project every surface and sprite relative to the same moving horizon.
    const horizon = H / 2 + focal * Math.tan(pitch) + (shaking ? H * 0.008 * Math.sin(time * 34) : 0);
    drawPlanes(focal, ca, sa, p, floor, dark, horizon, world);
    for (let x = 0; x < W; x += 2) {
      let cam = (x - W / 2) / focal,
        rx = ca - sa * cam,
        ry = sa + ca * cam;
      let mx = Math.floor(p.x),
        my = Math.floor(p.y),
        dx = Math.abs(1 / (rx || 1e-10)),
        dy = Math.abs(1 / (ry || 1e-10)),
        sx = rx < 0 ? -1 : 1,
        sy = ry < 0 ? -1 : 1,
        ax = (rx < 0 ? p.x - mx : mx + 1 - p.x) * dx,
        ay = (ry < 0 ? p.y - my : my + 1 - p.y) * dy,
        side = 0,
        d = 20;
      for (let j = 0; j < 64; j++) {
        if (ax < ay) {
          d = ax;
          ax += dx;
          mx += sx;
          side = 0;
        } else {
          d = ay;
          ay += dy;
          my += sy;
          side = 1;
        }
        if (Hotel.wall(world, mx + 0.5, my + 0.5)) break;
      }
      d = Math.max(0.04, d);
      depth[x] = depth[x + 1] = d;
      const h = (focal * 1.65) / d;
      const top = horizon - h / 2 + (ripple && !reduced ? Math.sin(x * 0.028 + time * 3) * H * 0.028 : 0);
      const u = side === 0 ? p.y + d * ry : p.x + d * rx,
        strip = Math.floor((u - Math.floor(u)) * 256);
      const tx = (side === 0 ? rx > 0 : ry < 0) ? strip : 255 - strip;
      let tex = material.wall;
      const index = mx + my * 17 + side * 7;
      const marked = my === 3 && side === 1 && sy < 0 && world.panels.find((o) => Math.floor(o.x) === mx);
      const watch = (my === 3 && mx === 2 && side === 1) || (index + floor) % 8 === 0;
      if (marked) tex = material[marked.cover] || material.panel;
      else if (watch) {
        const along = side === 0 ? (p.y - my - 0.5) * sx : -(p.x - mx - 0.5) * sy;
        const distance = side === 0 ? Math.abs(p.x - mx - 0.5) - 0.5 : Math.abs(p.y - my - 0.5) - 0.5;
        tex = material.eye(index, along, distance, time);
      } else if (!dark && (index % 5 === 1 || (my === 3 && mx % 4 === 1))) tex = material.lamp;
      else if (index % 9 === 2 || (floor === 13 && mx % 5 === 0)) tex = material.sign;
      ctx.drawImage(tex, tx, 0, 1, 256, x, top, 2, h);
      const flicker = reduced ? 0 : 0.027 * Math.sin(time * 2.9 + mx) + 0.019 * Math.sin(time * 6.17 + my);
      const falloff = tex === material.lamp ? 0.047 : p.lamp ? 0.092 : 0.153;
      const shade = Math.min(
        0.965,
        Math.max(0, 1 - 1 / (1 + d * falloff + d * d * 0.024) + flicker + (side === 0 ? 0.078 : 0)),
      );
      ctx.fillStyle = 'rgba(6,6,13,' + shade + ')';
      ctx.fillRect(x, top, 2, h);
    }
    const cam = { world, p, ca, sa, focal, depth, horizon, ctx, W, H, reduced, still };
    function sprite(o) {
      const { x, y, type, kind } = o;
      if (Props.furniture.has(type)) return furniture(cam, o);
      const dx = x - p.x,
        dy = y - p.y,
        z = dx * ca + dy * sa;
      if (z < 0.13) return;
      const person = type === 'person';
      const model = person ? Hotel.twinKind : type === 'shadow' ? kind : 0;
      const size = type === 'boss' ? 1.61 : Creatures.heights[model] || 0.52;
      const unit = focal / z,
        h = unit * size;
      const sx = W / 2 + unit * (dy * ca - dx * sa);
      if (sx < -0.76 * h || sx >= W + 0.76 * h) return;
      const t = reduced ? 0 : time;
      const offset = size / 2;
      const cy = horizon + unit * (0.825 - offset);
      if (cy + h * 0.69 < 0 || cy - h * 0.72 > H) return;
      let start = -1,
        visible = false;
      const end = Math.min(W, Math.ceil(sx + h * 0.79 + 15));
      ctx.save();
      ctx.beginPath();
      for (let i = Math.max(0, Math.floor(sx - h * 0.79 - 15)); i <= end; i++) {
        if (i < end && depth[i] >= z * 0.97) {
          if (start < 0) start = i;
        } else if (start >= 0) {
          ctx.rect(start, 0, i - start, H);
          start = -1;
          visible = true;
        }
      }
      if (!visible) {
        ctx.restore();
        return;
      }
      ctx.clip();
      ctx.translate(sx, cy);
      ctx.save();
      ctx.translate(0, unit * offset);
      ctx.scale(h * 0.47, h * 0.076);
      const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      g.addColorStop(0, '#060408cc');
      g.addColorStop(1, '#07040a00');
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
      if (type === 'boss') {
        if (o.phase === 'dead') ctx.globalAlpha = Math.max(0, 1 - (world.time - o.hit) * 1.45);
        if (o.phase === 'echo') ctx.globalAlpha = 0.52;
        Guardians.paint(ctx, o, h, 0, reduced);
        if (o.phase === 'expose' && o.charge > 0) {
          ctx.strokeStyle = '#acffff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 0.165 * h, -Math.PI / 2, Math.PI * 2 * o.charge - Math.PI / 2);
          ctx.stroke();
        }
      } else if (model) {
        if (type === 'shadow' && a.gaze) {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.66);
          g.addColorStop(0, a.gaze === 'turn' ? '#ff3b18d9' : '#529fffdf');
          g.addColorStop(1, '#0000');
          ctx.fillStyle = g;
          ctx.fillRect(-h, -h, h * 2, h * 2);
        }
        const outfit = person && Gear.skins.find((v) => v.id === o.bag?.skin);
        const style = {
          skin: o.bag?.skin,
          color: outfit?.color || Hotel.colors[o.slot - 1],
          trim: outfit?.trim,
          reveal: !!o.reveal,
          caught: o.caught,
          atlas: kind === 5 ? firstShadow : shadows,
          clock: o.hover,
          rush: o.rush,
          deposit: still && o.deposit,
        };
        const yaw = angle + Math.PI - (o.facing ?? o.angle ?? angle + Math.PI);
        ctx.save();
        if (world.freeze && kind) {
          ctx.shadowColor = '#9eddf9';
          ctx.shadowBlur = 6;
        }
        if (o.caught) {
          ctx.translate(0, h * 0.36);
          ctx.rotate(-Math.PI / 2);
          Creatures.draw(ctx, 0, h * 0.39, h * 0.78, model, 0, 0, true, style);
        } else {
          Creatures.draw(
            ctx,
            0,
            h * 0.5,
            h,
            model,
            yaw,
            o.travel || 0,
            reduced || (!o.travel && model === Hotel.twinKind),
            style,
          );
        }
        ctx.restore();
        if (person && !still) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = o.caught || o.reveal ? '#ff8b7b' : '#e6f4f0';
          ctx.shadowColor = '#000';
          ctx.shadowBlur = 3;
          ctx.font = 'bold ' + Math.max(11, Math.min(18, h * 0.13)) + 'px system-ui';
          ctx.fillText(
            o.caught ? 'СПАСТИ · ' + Hotel.label(o) : o.reveal ? 'ДВОЙНИК' : Hotel.label(o),
            0,
            o.caught ? h * 0.07 : -h * 0.54 - 10,
            Math.min(W * 0.48, 190),
          );
        }
      } else if (type === 'bag') Props.luggage(ctx, h, angle - 0.9, t);
      ctx.restore();
    }
    const sprites = [
      ...(still ? [] : Hotel.spots(world).map((o) => ({ ...o, type: o.drawer ? 'drawer' : 'desk' }))),
      ...world.closets.map((o) => ({ ...o, type: 'closet' })),
      ...world.props.map((o) =>
        o.type === 'drawer'
          ? { ...o, got: world.story[o.memory] || (o.memory === 'photo' && world.story.empty) }
          : o,
      ),
      ...Object.values(world.players)
        .filter((o) => o !== p && !o.hidden)
        .map((o) => ({ ...o, type: 'person' })),
      ...world.monsters.map((o) => {
        if (o.kind !== Hotel.twinKind) return { ...o, type: 'shadow' };
        const copy = Object.values(world.players).find((v) => v.slot === o.copy);
        return { ...o, slot: o.copy, nick: copy?.nick, bag: copy?.bag, type: 'person' };
      }),
    ];
    if (!still && !world.below) {
      if (!(floor === 1 && a.heard)) sprites.push(...a.devices);
      if (b?.phase === 'expose' && (b.id === 6 || b.id === 9)) {
        for (const sign of [-1, 1])
          sprites.push({
            ...b,
            type: 'boss',
            x: b.x + 1.35,
            y: Math.max(4.65, Math.min(12.35, b.y + sign * 2.3)),
            phase: 'echo',
          });
      }
      if (b && (!a.done || time - b.hit < 0.7)) sprites.push({ ...b, type: 'boss' });
      if (a.started && !a.done && a.front > 1) {
        // The pursuit shares the simulation's moving collapse line.
        const x = Math.floor(a.front);
        const lane = [5, 4, 6].find((y) => world.grid[y][x] === '.');
        if (lane)
          sprites.push({
            x: a.front,
            y: lane + 0.5,
            type: 'shadow',
            kind: 5,
            hover: time,
            travel: time * 2,
            facing: 0,
          });
      }
      if (effect === 'visitor' && age < 3) {
        sprites.push({
          x: 8.1 - age * 1.84,
          y: 4.5,
          type: 'shadow',
          kind: 5,
          hover: time,
          travel: age * 2,
          facing: Math.PI,
        });
      }
      if (effect === 'slideRoom' && !reduced)
        for (const o of sprites) {
          if (!o.item) continue;
          const slide = Math.sin((age * Math.PI) / 4) ** 2 * 0.36;
          o.x += o.dx * slide;
          o.y += o.dy * slide;
        }
    }
    if (floor === 1) {
      const slide = world.open ? (reduced ? 1 : Math.min(1, (time - world.openedAt) * 1.6)) : 0;
      sprites.push({ type: 'wardrobe', x: 5.5 + slide * slide * (3 - 2 * slide), y: 4.21 });
    }
    if (floor !== 13 || Hotel.count(world) === 3) sprites.push({ ...world.door, type: 'door' });
    sprites
      .filter((o) => o.y >= world.hotelHeight === !!world.below)
      .sort((a, b) => Hotel.distance(p, b) - Hotel.distance(p, a))
      .forEach(sprite);
    ctx.fillStyle = lights[(dark ? 2 : 0) + (p.lamp ? 1 : 0)];
    ctx.fillRect(0, 0, W, H);
    if (!reduced && !p.hidden && !dark) {
      // Dust catches the lamp beam and drifts slowly through the shaft of light.
      for (let i = 0; i < 42; i++) {
        const a = i * 711.18 + time * 0.016 - angle;
        const x = W * (0.5 + 0.64 * Math.sin(a)),
          y = H * ((i * 0.179 + time * 0.022) % 1) + 0.08 * H * Math.cos(a * 4);
        const light = 0.5 + 0.5 * Math.sin(i + time * 0.83);
        ctx.fillStyle = 'rgba(255,218,156,' + light * (p.lamp ? 0.34 : 0.145) + ')';
        ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2));
      }
    }
    if (!still && !world.below && !p.hidden) {
      if (a.started && !a.done) {
        // Fragments fall in front of the runner. The advancing black floor is
        // projected in world coordinates, so looking back shows the actual gap.
        ctx.fillStyle = '#37221b';
        if (!reduced)
          for (let j = 0; j < 32; j++) {
            const f = (time * (0.54 + 0.046 * (j % 3)) + j * 0.161) % 1;
            ctx.save();
            ctx.translate(W * ((j * 0.393) % 1), H * f * f);
            ctx.rotate(j + f * 7);
            ctx.fillRect(-4, -3, 6 + 12 * (j % 3), 6 + 4 * (j % 2));
            ctx.restore();
          }
      }
      if (b && !a.done) {
        const warn = b.phase === 'warn',
          strike = b.phase === 'strike';
        const tint =
          b.phase === 'expose' ? '#8affff' : warn || strike ? '#ff7052' : Night.bossList[b.id].color;
        if (!reduced)
          for (let j = 0; j < 26; j++) {
            const u = (b.clock * 0.23 + j * 0.103) % 1;
            ctx.fillStyle = tint + '99';
            ctx.fillRect(W * ((j * 0.611 + 0.024 * Math.sin(j + u * 5)) % 1), H * (1 - u), 2, 3);
          }
        if (warn && b.attack === 'dash' && p.mark) {
          const dx = b.x - p.mark.x,
            dy = b.y - p.mark.y,
            len = Math.max(0.001, Math.hypot(dx, dy));
          for (const j of [-1, 1]) {
            ctx.beginPath();
            let visible = false;
            for (let u = -4; u <= len; u += 0.1) {
              const wx = p.mark.x - p.x + (dx * u + dy * 0.92 * j) / len,
                wy = p.mark.y - p.y + (dy * u - dx * 0.92 * j) / len;
              const z = wx * ca + wy * sa;
              if (z < 0.13) continue;
              ctx[visible ? 'lineTo' : 'moveTo'](
                W / 2 + (focal * (wy * ca - wx * sa)) / z,
                horizon + (focal * 0.81) / z,
              );
              visible = true;
            }
            ctx.strokeStyle = Night.safe(p, b) ? '#5dffdc' : '#ff623e';
            ctx.lineWidth = 4;
            ctx.stroke();
          }
        }
        if ((warn || strike) && p.mark && ['run', 'near', 'far'].includes(b.attack)) {
          const from = ['near', 'far'].includes(b.attack) ? b : p.mark;
          const r = { near: 4, far: 5, dash: 1.18, run: 2 }[b.attack];
          ctx.strokeStyle = Night.safe(p, b) ? '#80fff0bb' : '#ff5429df';
          ctx.lineWidth = 3;
          ctx.beginPath();
          let started = false;
          for (let j = 0; j <= 96; j++) {
            const x = from.x - p.x + r * Math.cos((j * Math.PI) / 48),
              y = from.y - p.y + r * Math.sin((j * Math.PI) / 48);
            const z = x * ca + y * sa,
              s = W / 2 + (focal * (y * ca - x * sa)) / z;
            if (z < 0.16 || z > depth[Math.floor(s)]) {
              started = false;
              continue;
            }
            ctx[started ? 'lineTo' : 'moveTo'](s, horizon + (0.81 * focal) / z);
            started = true;
          }
          ctx.stroke();
        }
        if (warn || strike) {
          const f = strike ? 1 : 1 - b.left / b.duration;
          if (b.id === 3) {
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let i = 0; i <= W + 3; i += 3)
              ctx.lineTo(i, H * (1 - 0.38 * f) + 9 * Math.sin(i * 0.029 + (reduced ? 0 : b.clock * 4)));
            ctx.lineTo(W, H);
            ctx.fillStyle = '#1993b244';
            ctx.fill();
            ctx.strokeStyle = '#7edff5a6';
            ctx.stroke();
          }
          if (b.id === 2 || b.id === 7) {
            ctx.strokeStyle = b.id === 2 ? '#b9cfdd77' : '#a2bb53aa';
            ctx.lineWidth = b.id === 2 ? 1 : 4;
            for (let j = 0; j < 4; j++) {
              ctx.save();
              ctx.translate(j % 2 ? W : 0, j < 2 ? 0 : H);
              ctx.scale(j % 2 ? -1 : 1, j < 2 ? 1 : -1);
              for (let k = 1; k <= 5; k++) {
                const r = H * 0.055 * k * f;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(r * 0.32, 1.3 * r);
                ctx.lineTo(r, r * 0.85);
                ctx.lineTo(r * 1.6, r * 0.35);
                ctx.lineTo(0, 0);
                ctx.stroke();
              }
              ctx.restore();
            }
          }
        }
        if (strike) {
          const q = reduced ? 0.6 : 1 - b.left / b.duration;
          ctx.strokeStyle = tint + '88';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(W * 0.5, H * 0.5, Math.max(1, q * W * 0.7), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      const wound = time - p.wound < 0.6;
      if (wound || (a.started && !a.done) || b?.phase === 'warn' || p.stare) {
        const vignette = ctx.createRadialGradient(
          W / 2,
          H / 2,
          H * 0.23,
          W / 2,
          H / 2,
          Math.hypot(W, H) * 0.55,
        );
        vignette.addColorStop(0, '#2c060000');
        vignette.addColorStop(1, wound ? '#ff3114ce' : b && Night.safe(p, b) ? '#227c744a' : '#cb261580');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, W, H);
      }
    }
    if (ripple || p.caught || p.hidden) {
      ctx.fillStyle = p.hidden ? '#090807fa' : p.caught ? '#270710b3' : '#7e42ad38';
      ctx.fillRect(0, 0, W, H);
    }
    if (!still && !p.hidden && !p.caught) {
      ctx.strokeStyle = '#fff9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return draw;
}
