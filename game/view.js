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
  function drawPlanes(focal, ca, sa, p, floor, dark) {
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
    for (let y = 0; y < height / 2; y++) {
      const d = (focal * 0.825) / (height - 2 * y),
        k = Math.max(0.08, 1 - d * 0.09);
      let wx = p.x + d * (ca + (sa * width) / focal),
        wy = p.y + d * (sa - (ca * width) / focal);
      for (let x = 0; x < width; x++, wx -= (2 * d * sa) / focal, wy += (2 * d * ca) / focal) {
        const u = wx - Math.floor(wx),
          v = wy - Math.floor(wy);
        const seam = u < 0.023 || v < 0.023;
        const edge = (u > 0.05 && u < 0.07) || (v > 0.05 && v < 0.07);
        const bulb =
          !dark &&
          Math.floor(wx) % 3 === 1 &&
          Math.floor(wy) % 3 === 1 &&
          u > 0.1 &&
          u < 0.9 &&
          v > 0.3 &&
          v < 0.7;
        const top = bulb ? 279 * k + 55 : (seam ? 47 : edge ? 92 : 122) * k;
        const rug = school
          ? (Math.floor(wx) + Math.floor(wy)) % 2 === 0
            ? 108
            : 72
          : (edge ? 133 : seam ? 72 : 87) + ((x * 13 + y * 7) % 11);
        const value = rug * k;
        let i = (x + y * width) * 4;
        data[i] = top;
        data[i + 1] = top * (red ? 0.46 : 0.9);
        data[i + 2] = top * (purple ? 1 : school ? 0.82 : 0.7);
        data[i + 3] = 255;
        i = (x + (height - y - 1) * width) * 4;
        data[i] = value;
        data[i + 1] = value * (red ? 0.3 : school ? 1.06 : 0.68);
        data[i + 2] = value * (purple ? 0.86 : school ? 0.92 : 0.46);
        data[i + 3] = 255;
      }
    }
    pc.putImageData(planes, 0, 0);
    ctx.drawImage(planeCanvas, 0, 0, W, H);
  }
  function draw(world, id, angle) {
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
    drawPlanes(focal, ca, sa, p, floor, dark);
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
      const top = (H - h) / 2 + (ripple && !reduced ? Math.sin(x * 0.028 + time * 3) * H * 0.028 : 0);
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
      const offset = { key: 0.26, mirage: 0.26, battery: 0.26, clock: 1, board: 0.88 }[type] ?? size / 2;
      const cy = H / 2 + unit * (0.825 - offset);
      ctx.save();
      ctx.translate(sx, cy);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0d09105c';
      ctx.beginPath();
      ctx.ellipse(0, unit * offset, w * 0.53, h * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      if (type === 'person') {
        const color = o.caught ? '#e56b52' : o.reveal ? '#461729' : Hotel.colors[o.slot - 1];
        ctx.save();
        ctx.scale(h, h);
        if (o.caught) {
          ctx.translate(0, 0.22);
          ctx.scale(1, 0.56);
        }
        ctx.fillStyle = '#16141b';
        ctx.fillRect(-0.14, 0.02, 0.12, 0.48);
        ctx.fillRect(0.02, 0.02, 0.12, 0.48);
        ctx.fillStyle = color;
        ctx.fillRect(-0.15, -0.26, 0.3, 0.39);
        ctx.fillRect(-0.215, -0.24, 0.07, 0.45);
        ctx.fillRect(0.145, -0.24, 0.07, 0.45);
        ctx.fillStyle = '#1b12284a';
        ctx.fillRect(0, -0.26, 0.21, 0.39);
        ctx.fillRect(-0.15, -0.26, 0.3, 0.06);
        ctx.fillStyle = o.reveal ? '#140e16' : '#cca783';
        ctx.beginPath();
        ctx.arc(0, -0.36, 0.124, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = o.reveal ? '#ff3e37' : '#231923';
        ctx.fillRect(-0.08, -0.38, 0.05, 0.024);
        ctx.fillRect(0.03, -0.38, 0.05, 0.024);
        ctx.fillStyle = '#30232a';
        ctx.fillRect(-0.12, -0.48, 0.24, 0.065);
        ctx.restore();
        ctx.fillStyle = o.caught || o.reveal ? '#ff8b7b' : '#e6f4f0';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 3;
        ctx.font = 'bold ' + Math.max(11, Math.min(18, h * 0.13)) + 'px system-ui';
        ctx.fillText(
          o.caught ? 'СПАСТИ · ' + o.slot : o.reveal ? 'ДВОЙНИК' : 'ИГРОК ' + o.slot,
          0,
          -h * (o.caught ? 0.09 : 0.54) - 10,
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
      } else if (kind !== 3) {
        ctx.scale(h * 0.85, h);
        let k = kind,
          t = performance.now() / 300;
        ctx.fillStyle = '#242b29';
        ctx.strokeStyle = '#242b29';
        ctx.lineCap = 'round';
        ctx.lineWidth = 0.065;
        for (let i = 0; i < (k === 4 ? 6 : 4); i++) {
          let a = (i * 6.283) / (k === 4 ? 6 : 4),
            x = Math.cos(a) * 0.38,
            y = Math.sin(a) * 0.38;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(x * 0.3 + Math.sin(t + i) * 0.12, y * 0.6, x, y);
          ctx.stroke();
          if (k >= 4) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x * 0.75 - 0.06, y * 0.75 + 0.06);
            ctx.lineTo(x * 0.75 + 0.06, y * 0.75 - 0.06);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.beginPath();
        if (k === 1) {
          ctx.moveTo(0, -0.52);
          ctx.quadraticCurveTo(-0.4, -0.18, -0.12, 0.1);
          ctx.lineTo(-0.3, 0.48);
          ctx.lineTo(0.32, 0.48);
          ctx.quadraticCurveTo(0.04, 0.1, 0.18, -0.12);
          ctx.closePath();
        } else if (k === 2) {
          ctx.moveTo(-0.42, -0.22);
          ctx.lineTo(-0.1, -0.44);
          ctx.lineTo(0.18, -0.18);
          ctx.lineTo(0.4, 0.1);
          ctx.lineTo(-0.08, 0.38);
          ctx.closePath();
        } else {
          ctx.ellipse(0, 0, 0.24, 0.31, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.fillStyle = '#b8c5a5';
        ctx.fillRect(-0.07, -0.12, 0.14, 0.025);
      } else {
        ctx.scale(h * 0.85, h);
        let t = performance.now() / 260;
        let g = ctx.createLinearGradient(-0.5, -0.4, 0.5, 0.4);
        g.addColorStop(0, '#101313');
        g.addColorStop(0.45, '#55594f');
        g.addColorStop(1, '#111414');
        function poly(points, fill) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#151817';
          ctx.lineWidth = 0.014;
          ctx.stroke();
        }
        for (let i = 0; i < 4; i++) {
          let x = -0.25 + i * 0.12,
            tip = -0.52 + i * 0.34,
            sw = Math.sin(t + i * 1.7) * 0.09;
          ctx.beginPath();
          ctx.moveTo(x, 0.04);
          ctx.bezierCurveTo(x - 0.24, 0.22, tip + 0.12, 0.57, tip + sw, 0.4 - i * 0.035);
          ctx.quadraticCurveTo(tip + 0.12, 0.49, x + 0.07, 0.08);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = '#101313';
          ctx.lineWidth = 0.018;
          ctx.stroke();
        }
        poly(
          [
            [-0.4, -0.12],
            [-0.32, -0.35],
            [-0.12, -0.46],
            [0.13, -0.3],
            [0.18, -0.04],
            [-0.05, 0.2],
            [-0.3, 0.12],
          ],
          g,
        );
        poly(
          [
            [-0.34, -0.29],
            [-0.43, -0.54],
            [-0.18, -0.4],
          ],
          '#343b35',
        );
        poly(
          [
            [-0.1, -0.4],
            [0.03, -0.57],
            [0.12, -0.32],
          ],
          '#252b27',
        );
        poly(
          [
            [-0.08, -0.32],
            [0.19, -0.37],
            [0.52, -0.22],
            [0.42, -0.06],
            [0.2, -0.02],
            [0.04, -0.16],
          ],
          g,
        );
        poly(
          [
            [0.18, -0.32],
            [0.47, -0.22],
            [0.33, -0.18],
            [0.15, -0.22],
          ],
          '#080b0b',
        );
        poly(
          [
            [0.13, -0.17],
            [0.42, -0.13],
            [0.35, -0.04],
            [0.2, -0.07],
          ],
          '#202824',
        );
        ctx.fillStyle = '#b8c5a5';
        ctx.beginPath();
        ctx.ellipse(0.24, -0.14, 0.026, 0.034, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#93988a55';
        ctx.lineWidth = 0.012;
        for (let pts of [
          [
            [-0.32, -0.35],
            [-0.12, -0.15],
            [-0.3, 0.12],
          ],
          [
            [-0.12, -0.46],
            [-0.12, -0.15],
            [0.13, -0.3],
          ],
          [
            [-0.12, -0.15],
            [-0.05, 0.2],
          ],
        ]) {
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    const sprites = [
      ...Hotel.activeKeys(world).map((o) => ({ ...o, type: 'key' })),
      ...world.batteries.filter((o) => !o.got).map((o) => ({ ...o, type: 'battery' })),
      ...world.closets.map((o) => ({ ...o, type: 'closet' })),
      ...world.props,
      ...Object.values(world.players)
        .filter((o) => o !== p && !o.hidden)
        .map((o) => ({ ...o, type: 'person' })),
      ...world.monsters.map((o) =>
        o.kind === Hotel.twinKind ? { ...o, slot: o.copy, type: 'person' } : { ...o, type: 'shadow' },
      ),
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
