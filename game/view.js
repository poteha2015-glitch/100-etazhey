// The same artwork is used on the floor and in the bestiary.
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
function illustrateRecords() {
  for (const canvas of document.querySelectorAll('#creatures canvas')) {
    const kind = Number(canvas.dataset.kind);
    if (kind === Hotel.twinKind) {
      drawPortrait(canvas, 'classic', 1, true);
      continue;
    }
    const atlas = kind === 5 ? firstShadow : shadows;
    const paint = () => {
      const c = canvas.getContext('2d');
      c.save();
      c.translate(canvas.width / 2, canvas.height / 2);
      c.shadowBlur = 22;
      c.shadowColor = '#080509';
      drawShadow(c, kind, canvas.height * 0.94);
      c.restore();
    };
    if (atlas.complete) paint();
    else atlas.addEventListener('load', paint, { once: true });
  }
}

function drawCoin(ctx, h) {
  ctx.save();
  ctx.scale(h, h);
  ctx.shadowColor = '#ffd354';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#9e531f';
  ctx.beginPath();
  ctx.arc(0.035, 0.035, 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  const gold = ctx.createLinearGradient(-0.2, -0.4, 0.18, 0.45);
  gold.addColorStop(0, '#fff6b8');
  gold.addColorStop(0.4, '#ffcb49');
  gold.addColorStop(1, '#b76717');
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(0, 0, 0.47, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 0.038;
  ctx.strokeStyle = '#a46920';
  ctx.beginPath();
  ctx.arc(0, 0, 0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ad631e';
  ctx.beginPath();
  ctx.moveTo(0, -0.29);
  ctx.lineTo(0.18, 0);
  ctx.lineTo(0, 0.29);
  ctx.lineTo(-0.18, 0);
  ctx.fill();
  ctx.fillStyle = '#ffec94';
  ctx.beginPath();
  ctx.moveTo(0, -0.25);
  ctx.lineTo(-0.13, 0);
  ctx.lineTo(0, 0.18);
  ctx.fill();
  ctx.restore();
}
function drawDrawer(ctx, h, opened) {
  ctx.save();
  ctx.scale(h, h);
  const wood = ctx.createLinearGradient(-0.5, 0, 0.5, 0);
  wood.addColorStop(0, '#4e2f20');
  wood.addColorStop(0.45, '#a06439');
  wood.addColorStop(1, '#63371e');
  ctx.fillStyle = '#311c14';
  ctx.fillRect(-0.53, -0.42, 1.06, 0.84);
  for (const x of [-0.5, 0.4]) ctx.fillRect(x, 0.41, 0.1, 0.09);
  for (const y of [-0.36, 0.023]) {
    ctx.fillStyle = wood;
    ctx.fillRect(-0.465, y, 0.93, 0.335);
    ctx.strokeStyle = '#c8914c';
    ctx.lineWidth = 0.012;
    ctx.strokeRect(-0.42, y + 0.035, 0.84, 0.265);
    ctx.fillStyle = '#2d1f17';
    ctx.fillRect(-0.113, y + 0.13, 0.226, 0.069);
    ctx.fillStyle = '#facc7a';
    ctx.fillRect(-0.11, y + 0.13, 0.22, 0.036);
  }
  if (opened) {
    ctx.fillStyle = '#1f120e';
    ctx.fillRect(-0.465, -0.36, 0.93, 0.205);
  }
  ctx.fillStyle = wood;
  ctx.fillRect(-0.575, -0.49, 1.15, 0.064);
  ctx.fillStyle = '#dca35b';
  ctx.fillRect(-0.575, -0.5, 1.15, 0.016);
  if (!opened) {
    ctx.translate(0, -0.62);
    drawCoin(ctx, 0.23);
  }
  ctx.restore();
}

// A ray-cast corridor and procedurally painted surfaces. All materials are local.
function HotelView(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let W, H, material, materialKey, planes, lights;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palettes = {
    13: ['#998566', '#3c261d', '#795e42', '#e7c084'],
    25: ['#9fa68c', '#214946', '#6c8c76', '#dce9b9'],
    41: ['#97798b', '#342336', '#5a3f50', '#f4beb2'],
    66: ['#768392', '#192734', '#445064', '#ceeaff'],
    99: ['#973734', '#2e171e', '#762425', '#ffac73'],
    hotel: ['#b8a074', '#442c24', '#84623d', '#f4cc82'],
  };
  function surface(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c.getContext('2d');
  }
  function materials(floor, loop) {
    let seed = 76;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const [paper, wood, rim, gold] = palettes[floor] || palettes.hotel;
    const c = surface(256);
    const rect = (color, x, y, a, b) => {
      c.fillStyle = color;
      c.fillRect(x, y, a, b);
    };
    rect(paper, 0, 0, 256, 256);
    if (floor === 25) {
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
    for (let i = 0; i < 7000; i++)
      rect(rand() > 0.5 ? '#fff5cf11' : '#160f1222', rand() * 256, rand() * 256, rand() * 3, rand() * 4);
    const light = c.createLinearGradient(0, 0, 0, 256);
    light.addColorStop(0, '#0007');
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
        String(floor).padStart(3, '0'),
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
    lamp.fillStyle = '#372517';
    lamp.fillRect(118, 54, 20, 46);
    lamp.fillStyle = '#fff2c7';
    lamp.fillRect(120, 58, 16, 34);
    lamp.fillStyle = '#a47b47';
    lamp.fillRect(116, 56, 24, 3);
    lamp.fillRect(116, 91, 24, 3);
    return { wall: c.canvas, panel: panel.canvas, sign: sign.canvas, lamp: lamp.canvas };
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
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
  window.addEventListener('resize', resize);
  // Sample floor and ceiling at half resolution, projecting each row onto the map.
  const planeCanvas = document.createElement('canvas'),
    pc = planeCanvas.getContext('2d');
  function drawPlanes(focal, ca, sa, p, floor, dark, horizon) {
    const width = W / 2,
      height = H / 2;
    if (planeCanvas.width !== width || planeCanvas.height !== height) {
      planeCanvas.width = width;
      planeCanvas.height = height;
    }
    const data = planes.data;
    const school = floor === 25,
      red = floor === 99,
      purple = floor === 41;
    for (let y = 0; y < height; y++) {
      const delta = horizon - (y * 2 + 1);
      const ceiling = delta > 0;
      const d = Math.min(40, (focal * 0.825) / Math.max(0.001, Math.abs(delta))),
        k = Math.max(0.08, 1 - d * 0.09);
      let wx = p.x + d * (ca + (sa * width) / focal),
        wy = p.y + d * (sa - (ca * width) / focal);
      for (let x = 0; x < width; x++, wx -= (2 * d * sa) / focal, wy += (2 * d * ca) / focal) {
        const u = wx - Math.floor(wx),
          v = wy - Math.floor(wy);
        const seam = u < 0.023 || v < 0.023;
        const edge = (u > 0.05 && u < 0.07) || (v > 0.05 && v < 0.07);
        const i = (x + y * width) * 4;
        if (ceiling) {
          const bulb =
            !dark &&
            Math.floor(wx) % 3 === 1 &&
            Math.floor(wy) % 3 === 1 &&
            u > 0.1 &&
            u < 0.9 &&
            v > 0.3 &&
            v < 0.7;
          const top = bulb ? 279 * k + 55 : (seam ? 47 : edge ? 92 : 122) * k;
          data[i] = top;
          data[i + 1] = top * (red ? 0.46 : 0.9);
          data[i + 2] = top * (purple ? 1 : school ? 0.82 : 0.7);
        } else {
          const rug = school
            ? (Math.floor(wx) + Math.floor(wy)) % 2 === 0
              ? 108
              : 72
            : (edge ? 133 : seam ? 72 : 87) + ((x * 13 + y * 7) % 11);
          const value = rug * k;
          data[i] = value;
          data[i + 1] = value * (red ? 0.3 : school ? 1.06 : 0.68);
          data[i + 2] = value * (purple ? 0.86 : school ? 0.92 : 0.46);
        }
        data[i + 3] = 255;
      }
    }
    pc.putImageData(planes, 0, 0);
    ctx.drawImage(planeCanvas, 0, 0, W, H);
  }
  function draw(world, id, angle, pitch = 0) {
    const p = world.players[id],
      floor = world.floor;
    if (!p || !W || !H) return;
    const key = floor + '-' + world.loop;
    if (materialKey !== key) {
      materialKey = key;
      material = materials(floor, world.loop);
    }
    const dark = floor === 66 || world.anomaly?.kind === 'dark';
    const ripple = world.anomaly?.kind === 'rift';
    const time = world.time;
    const focal = Math.max(W * 0.73, H * 0.4),
      ca = Math.cos(angle),
      sa = Math.sin(angle);
    const depth = new Float32Array(W);
    // Project every surface and sprite relative to the same moving horizon.
    const horizon = H / 2 + focal * Math.tan(pitch);
    drawPlanes(focal, ca, sa, p, floor, dark, horizon);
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
      if (my === 3 && side === 1 && sy < 0 && world.panels.some((o) => Math.floor(o.x) === mx))
        tex = material.panel;
      else if ((mx + my * 2) % 6 === 1 && !dark) tex = material.lamp;
      else if ((mx + my * 2) % 6 === 4 || (floor === 13 && mx % 5 === 0)) tex = material.sign;
      ctx.drawImage(tex, tx, 0, 1, 256, x, top, 2, h);
      ctx.fillStyle =
        'rgba(6,5,9,' + Math.min(0.94, 0.05 + d * (p.lamp ? 0.052 : 0.083) + (side === 0 ? 0.12 : 0)) + ')';
      ctx.fillRect(x, top, 2, h);
    }
    function sprite(o) {
      const { x, y, type, kind } = o;
      const dx = x - p.x,
        dy = y - p.y,
        z = dx * ca + dy * sa;
      if (z < 0.13) return;
      const sx = W / 2 + (focal * (dy * ca - dx * sa)) / z;
      if (sx < 0 || sx >= W || depth[Math.floor(sx)] < z * 0.97) return;
      const size =
        {
          coin: 0.19,
          drawer: 0.62,
          key: 0.28,
          mirage: 0.28,
          battery: 0.26,
          door: 1.55,
          closet: 1.34,
          person: 1.25,
          board: 1.04,
          clock: 0.6,
          desk: 0.6,
          tv: 0.9,
          bag: 0.55,
        }[type] || 1.46;
      const unit = focal / z,
        h = unit * size,
        w = h * 0.55;
      const offset =
        { coin: 0.45, key: 0.26, mirage: 0.26, battery: 0.26, clock: 1, board: 0.88 }[type] ?? size / 2;
      const cy = horizon + unit * (0.825 - offset);
      ctx.save();
      ctx.translate(sx, cy);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0d09105c';
      ctx.beginPath();
      ctx.ellipse(0, unit * offset, w * 0.53, h * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      if (type === 'person') {
        ctx.save();
        ctx.scale(h, h);
        drawAvatar(ctx, o.bag?.skin, o.slot, o.reveal, o.caught);
        ctx.restore();
        ctx.fillStyle = o.caught || o.reveal ? '#ff8b7b' : '#e6f4f0';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 3;
        ctx.font = 'bold ' + Math.max(11, Math.min(18, h * 0.13)) + 'px system-ui';
        ctx.fillText(
          o.caught ? 'СПАСТИ · ' + Hotel.label(o) : o.reveal ? 'ДВОЙНИК' : Hotel.label(o),
          0,
          -h * (o.caught ? 0.09 : 0.54) - 10,
          Math.min(W * 0.48, 190),
        );
      } else if (type === 'battery') {
        ctx.fillStyle = '#a5ece6';
        ctx.shadowColor = '#64edda';
        ctx.shadowBlur = 9;
        ctx.fillRect(-w / 2, -h * 0.4, w, h * 0.86);
        ctx.fillRect(-w * 0.26, -h / 2, w * 0.52, h * 0.15);
        ctx.fillStyle = '#244342';
        ctx.fillRect(-w * 0.32, -h * 0.18, w * 0.64, h * 0.54);
        ctx.fillStyle = '#a5ece6';
        ctx.font = 'bold ' + h * 0.4 + 'px sans-serif';
        ctx.fillText('+', 0, h * 0.09);
      } else if (type === 'board' || type === 'tv') {
        ctx.fillStyle = type === 'tv' ? '#271f1f' : '#835936';
        ctx.fillRect(-h * 0.73, -h / 2, h * 1.46, h);
        ctx.fillStyle = type === 'tv' ? '#7d767d' : '#1c3834';
        ctx.fillRect(-h * 0.67, -h * 0.44, h * 1.34, h * 0.84);
        if (type === 'tv') {
          ctx.fillStyle = '#fff3';
          for (let i = -20; i <= 20; i++) ctx.fillRect(-h * 0.67, h * i * 0.019, h * 1.34, h * 0.005);
        }
        ctx.fillStyle = '#f8edd3';
        ctx.font = 'bold ' + h * 0.16 + 'px Georgia';
        ctx.fillText(type === 'tv' ? '07:12' : 'УРОК № 25', 0, -h * 0.12);
        ctx.font = h * 0.11 + 'px Georgia';
        ctx.fillText(type === 'tv' ? 'СНОВА ДОМА' : 'КТО ОСТАЛСЯ?', 0, h * 0.12);
      } else if (type === 'clock') {
        ctx.fillStyle = '#211c21';
        ctx.fillRect(-h * 0.52, -h * 0.22, h * 1.04, h * 0.44);
        ctx.fillStyle = '#f5c087';
        ctx.font = 'bold ' + h * 0.29 + 'px monospace';
        ctx.fillText('07:' + (12 + world.loop), 0, 0);
      } else if (type === 'desk') {
        ctx.fillStyle = '#422816';
        for (const a of [-0.61, 0.53]) ctx.fillRect(a * h, -h * 0.4, h * 0.09, h * 0.9);
        ctx.fillStyle = '#95663d';
        ctx.fillRect(-h * 0.7, -h * 0.5, h * 1.4, h * 0.29);
        ctx.fillStyle = '#e2b680';
        ctx.fillRect(-h * 0.7, -h * 0.5, h * 1.4, h * 0.05);
      } else if (type === 'bag') {
        ctx.fillStyle = '#15141b';
        ctx.beginPath();
        ctx.ellipse(0, h * 0.07, h * 0.36, h * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-h * 0.14, -h * 0.48, h * 0.28, h * 0.16);
      } else if (type === 'door' || type === 'closet') {
        let g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        g.addColorStop(0, '#24150e');
        g.addColorStop(0.45, '#805333');
        g.addColorStop(1, '#392218');
        ctx.fillStyle = g;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = '#a0784e';
        ctx.lineWidth = 2;
        ctx.strokeRect(-w * 0.39, -h * 0.43, w * 0.78, h * 0.86);
        for (let j = 0; j < 20; j++) {
          let xx = -w * 0.46 + j * w * 0.047;
          ctx.strokeStyle = j % 2 ? '#ffffff12' : '#160c0855';
          ctx.beginPath();
          ctx.moveTo(xx, -h * 0.48);
          ctx.lineTo(xx + Math.sin(j) * w * 0.025, h * 0.48);
          ctx.stroke();
        }
        ctx.strokeStyle = '#b48a60';
        ctx.strokeRect(-w * 0.32, -h * 0.38, w * 0.64, h * 0.35);
        ctx.strokeRect(-w * 0.32, h * 0.04, w * 0.64, h * 0.35);
        let brass = ctx.createRadialGradient(w * 0.3, -h * 0.01, 0, w * 0.32, 0, Math.max(2, w * 0.08));
        brass.addColorStop(0, '#fff0ad');
        brass.addColorStop(0.45, '#bc9146');
        brass.addColorStop(1, '#493018');
        ctx.fillStyle = brass;
        ctx.beginPath();
        ctx.arc(w * 0.32, 0, Math.max(2, w * 0.07), 0, Math.PI * 2);
        ctx.fill();
        if (type === 'door') {
          ctx.fillStyle = '#b79860';
          ctx.fillRect(-w * 0.16, -h * 0.29, w * 0.32, h * 0.1);
          ctx.fillStyle = '#30251a';
          ctx.font = 'bold ' + Math.max(5, h * 0.07) + 'px serif';
          ctx.fillText(String(floor).padStart(3, '0'), 0, -h * 0.24);
        }
      } else if (type === 'key' || type === 'mirage') {
        ctx.shadowColor = '#ffd15c';
        ctx.shadowBlur = 8;
        ctx.strokeStyle = type === 'mirage' && p.lamp ? '#94c6ff' : '#ffce61';
        ctx.lineWidth = Math.max(2, h * 0.08);
        ctx.beginPath();
        ctx.arc(-w * 0.22, 0, w * 0.23, 0, Math.PI * 2);
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.65, 0);
        ctx.lineTo(w * 0.65, h * 0.13);
        ctx.moveTo(w * 0.4, 0);
        ctx.lineTo(w * 0.4, h * 0.1);
        ctx.stroke();
      } else if (type === 'coin') {
        drawCoin(ctx, h);
      } else if (type === 'drawer') {
        drawDrawer(ctx, h, o.got);
      } else {
        // Keep wide tendrils behind the foreground edges of corridors.
        let left = Math.floor(sx),
          right = left;
        while (left > 0 && depth[left - 1] >= z * 0.97) left--;
        while (right < W - 1 && depth[right + 1] >= z * 0.97) right++;
        ctx.beginPath();
        ctx.rect(left - sx, -cy, right - left + 1, H);
        ctx.clip();
        if (world.freeze) {
          ctx.shadowColor = '#9eddf9';
          ctx.shadowBlur = 6;
        }
        drawShadow(ctx, kind, h);
      }
      ctx.restore();
    }
    const sprites = [
      ...world.loot
        .filter((o) => o.drawer || !o.got)
        .map((o) => ({ ...o, type: o.drawer ? 'drawer' : 'coin' })),
      ...Hotel.activeKeys(world).map((o) => ({ ...o, type: 'key' })),
      ...world.batteries.filter((o) => !o.got).map((o) => ({ ...o, type: 'battery' })),
      ...world.closets.map((o) => ({ ...o, type: 'closet' })),
      ...world.props,
      ...Object.values(world.players)
        .filter((o) => o !== p && !o.hidden)
        .map((o) => ({ ...o, type: 'person' })),
      ...world.monsters.map((o) => {
        if (o.kind !== Hotel.twinKind) return { ...o, type: 'shadow' };
        const copy = Object.values(world.players).find((v) => v.slot === o.copy);
        return { ...o, slot: o.copy, nick: copy?.nick, bag: copy?.bag, type: 'person' };
      }),
    ];
    if (floor !== 13 || Hotel.count(world) === 3) sprites.push({ ...world.door, type: 'door' });
    if (world.anomaly?.kind === 'mirage')
      for (const o of world.anomaly.keys) if (!o.got) sprites.push({ ...o, type: 'mirage' });
    sprites.sort((a, b) => Hotel.distance(p, b) - Hotel.distance(p, a)).forEach(sprite);
    ctx.fillStyle = lights[(dark ? 2 : 0) + (p.lamp ? 1 : 0)];
    ctx.fillRect(0, 0, W, H);
    if (ripple || p.caught || p.hidden) {
      ctx.fillStyle = p.hidden ? '#090807fa' : p.caught ? '#270710b3' : '#7e42ad38';
      ctx.fillRect(0, 0, W, H);
    }
    if (!p.hidden && !p.caught) {
      ctx.strokeStyle = '#fff9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return draw;
}
