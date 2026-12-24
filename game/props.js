// Pickups share the creatures' depth buffer. Large furniture uses textured faces
// projected into the corridor so the player can walk around it and see the top.
const Props = (() => {
  const tau = Math.PI * 2;
  const brass = [226, 151, 35, 0.76],
    gilt = [255, 207, 92, 0.94],
    shadow = [99, 49, 14, 0.46];
  const metal = [139, 155, 161, 0.86],
    turquoise = [41, 104, 101, 0.48];
  function pickup(ctx, type, h, time, lit) {
    const coin = type === 'coin',
      cell = type === 'battery',
      falseKey = type === 'mirage' && lit;
    const a = coin ? time * 1.76 : Math.sin(time * 1.7) * (cell ? 0.52 : 0.97);
    const mesh = Mesh.acquire(h, a);
    const { tube, oval } = mesh;
    const gold = falseKey ? metal : brass,
      trim = falseKey ? [155, 215, 255, 0.82] : gilt;
    const line = (p, q, r, m) =>
      tube(
        [
          [...p, 0],
          [...p, r],
          [...q, r],
          [...q, 0],
        ],
        m,
        12,
      );
    function hoop(x, y, z, r, width, m, n = 24) {
      const path = [];
      for (let j = 0; j <= n; j++) {
        const t = (tau * j) / n;
        path.push([x + r * Math.cos(t), y + r * Math.sin(t), z, width]);
      }
      tube(path, m, 7, 1, [0, 0, 1]);
    }
    if (coin) {
      tube(
        [
          [0, 50, -6, 0],
          [0, 50, -6, 43],
          [0, 50, -4, 46],
          [0, 50, 4, 46],
          [0, 50, 6, 43],
          [0, 50, 6, 0],
        ],
        gold,
        36,
      );
      for (const s of [-1, 1]) {
        if (s * Math.cos(a) < -0.1) continue;
        hoop(0, 50, s * 6, 42, 3.8, trim, 32);
        hoop(0, 50, s * 6, 33, 1.9, shadow, 28);
        // Embossed house, the same mark found above the secret passage.
        const roof = [[-25, 49], [0, 73], [25, 49], null, [-17, 56], [-17, 32], [17, 32], [17, 56]];
        for (let i = 1; i < roof.length; i++)
          if (roof[i] && roof[i - 1]) line([...roof[i - 1], s * 7], [...roof[i], s * 7], 3.7, trim);
      }
    } else if (cell) {
      line([0, 5, 0], [0, 90, 0], 24, turquoise);
      for (const y of [5, 83]) line([0, y, 0], [0, y + 8, 0], 25, metal);
      line([0, 90, 0], [0, 98, 0], 10, metal);
      for (const s of [-1, 1]) {
        const glow = [135, 253, 222, -1];
        line([0, 57, s * 24], [0, 77, s * 24], 3, glow);
        line([-10, 67, s * 23], [10, 67, s * 23], 3, glow);
        for (let j = 0; j < 3; j++) line([-11, 24 + j * 9, s * 22], [11, 24 + j * 9, s * 22], 2.7, glow);
      }
    } else {
      // A brass skeleton key with a trefoil bow, collars, a barrel and three teeth.
      hoop(-39, 50, 0, 15, 4.7, gold);
      for (const s of [-1, 1]) hoop(-29, 50 + s * 12, 0, 9.5, 3.1, trim, 16);
      line([-23, 50, 0], [55, 50, 0], 5.3, gold);
      for (const x of [-21, -13, 22, 55]) line([x, 50, 0], [x + 4, 50, 0], 8, trim);
      for (const [x, y] of [
        [32, 35],
        [42, 40],
        [52, 30],
      ]) {
        line([x, 50, 0], [x, y, 0], 4.6, gold);
        oval([x, y, 0], [4.8, 2.4, 4.8], trim);
      }
      ctx.rotate(-0.43 + 0.06 * Math.sin(time * 1.5));
    }
    ctx.shadowColor = cell ? '#66edcc' : falseKey ? '#84c1ff' : '#ffb62b';
    ctx.shadowBlur = Math.max(3, Math.min(14, h * 0.105));
    mesh.finish(ctx, 0, h * 0.5, h);
  }

  // Local textures for the individual panels, drawer fronts and brass fittings.
  function textures(floor, loop) {
    const atlas = {};
    let seed = 812;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    function paint(id, w, h, draw) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const c = canvas.getContext('2d');
      function rect(fill, x, y, a, b) {
        c.fillStyle = fill;
        c.fillRect(x, y, a, b);
      }
      function gradient(x, y, a, b, ...colors) {
        const g = c.createLinearGradient(x, y, x + a, y + b);
        colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
        return g;
      }
      function wood() {
        rect(gradient(0, 0, w, h, '#693e24', '#452016', '#824926', '#28130f'), 0, 0, w, h);
        for (let i = 0; i < w * 2; i++) {
          const x = rand() * w,
            y = rand() * h;
          c.strokeStyle = rand() < 0.4 ? '#ea994020' : '#170b0944';
          c.lineWidth = 0.2 + rand() * 1.8;
          c.beginPath();
          c.moveTo(x, 0);
          c.bezierCurveTo(x - 3, y, x + 7, y * 0.93, x + 2, h);
          c.stroke();
        }
      }
      function inset(x, y, a, b) {
        for (const [n, col] of [
          [0, '#dfa665'],
          [1, '#2c140d'],
          [4, '#a16a38'],
          [7, '#29130c'],
          [10, '#b27843'],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = n === 0 ? 1 : 3;
          c.strokeRect(x + n, y + n, a - 2 * n, b - 2 * n);
        }
        rect(gradient(0, y, 0, b, '#130805cd', '#1d0d0a11', '#ffc77820'), x + 11, y + 10, a - 22, b - 21);
      }
      function knob(x, y, r) {
        const glow = c.createRadialGradient(x - 0.32 * r, y - 0.38 * r, 0, x, y, r);
        ['#fff8c0', '#d79d49', '#794219', '#39200e', '#ce9143'].forEach((col, i) =>
          glow.addColorStop(i / 4, col),
        );
        c.save();
        c.shadowBlur = 6;
        c.shadowOffsetY = 6;
        c.shadowColor = '#080504';
        c.fillStyle = glow;
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.fill();
        c.restore();
      }
      const plate = gradient(0, 0, w, 0, '#6a3915', '#e6ac50', '#fff1ae', '#ae6d27', '#ffd682', '#6b391a');
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      draw({ c, wood, inset, rect, knob, gradient, plate, w, h });
      atlas[id] = canvas;
    }
    for (const id of ['1', '2', '3', 'А', 'Б', '✓', '☎', '◈', 'ЛИФТ'])
      paint('unit' + id, 200, 246, ({ c, rect, knob, gradient, plate }) => {
        const ok = id === '✓',
          phone = id === '☎';
        rect(gradient(0, 0, 180, 210, '#a39072', '#382721', '#544440', '#171217'), 0, 0, 200, 246);
        rect('#110f10', 8, 8, 184, 230);
        rect(plate, 16, 15, 168, 4);
        for (const x of [18, 182]) for (const y of [26, 223]) knob(x, y, 5);
        const color = ok ? '#73ffd3' : phone ? '#ff8b67' : '#ffce69';
        c.shadowColor = color;
        c.shadowBlur = 15;
        c.fillStyle = color;
        c.font = 'bold ' + (id === 'ЛИФТ' ? 48 : phone ? 108 : 94) + 'px Georgia';
        c.fillText(id, 100, 91);
        rect(color, 53, 153, 94, 5);
        c.shadowBlur = 0;
        for (let j = 0; j < 7; j++) rect('#605652', 41 + 18 * j, 185, 8, 26);
      });
    for (const [id, color] of [
      ['linen', '#b2aea2'],
      ['wine', '#7c1923'],
      ['steel', '#56626a'],
      ['mould', '#503737'],
    ])
      paint(id, 150, 110, ({ rect }) => {
        rect(color, 0, 0, 150, 110);
        for (let i = 0; i < 70; i++)
          rect(i % 2 ? '#0002' : '#fff1', rand() * 150, rand() * 110, 2 + rand() * 12, rand() * 4);
      });
    paint('grain', 152, 440, ({ wood, rect }) => {
      wood();
      rect('#0c050977', 0, 0, 152, 440);
    });
    paint('frame', 240, 440, ({ wood, inset, rect, plate }) => {
      wood();
      inset(2, 3, 236, 440);
      rect(plate, 5, 12, 230, 3);
      rect('#0b0608', 17, 23, 206, 417);
    });
    paint('beyond', 176, 384, ({ rect, gradient }) => {
      rect(gradient(0, 0, 0, 384, '#070d17', '#9ee4d7', '#fcdaa1', '#3d271e'), 0, 0, 176, 384);
      for (let i = 0; i < 5; i++) rect('#33190c77', 0, 320 + i * 14, 176, 5);
    });
    paint('door', 220, 440, ({ c, wood, rect, inset, knob, plate, gradient }) => {
      wood();
      inset(15, 18, 190, 159);
      inset(15, 262, 190, 156);
      for (const x of [15, 101]) inset(x, 188, 77, 64);
      rect('#1a0d08', 56, 77, 108, 52);
      rect(plate, 57, 74, 106, 51);
      rect('#573521', 60, 77, 100, 45);
      rect(plate, 62, 79, 96, 41);
      c.fillStyle = '#241007';
      c.font = 'bold 34px Georgia';
      c.fillText(String(floor).padStart(3, '0'), 110, 102);
      for (const x of [67, 153]) knob(x, 100, 2.7);
      knob(110, 149, 7);
      rect('#0e0606', 108, 147, 4, 4);
      rect(plate, 183, 187, 24, 64);
      knob(195, 204, 13);
      rect(gradient(0, 200, 0, 8, '#ffffb3', '#e59536', '#4b2411'), 159, 200, 40, 9);
      rect('#211411', 193, 227, 4, 13);
      knob(195, 226, 5);
      for (const y of [45, 205, 365]) rect(plate, 0, y, 6, 29);
    });
    function emblem(c, x, y, scale) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      c.strokeStyle = '#fff4bd';
      c.shadowColor = '#e69040';
      c.shadowBlur = 7;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-20, -2);
      c.lineTo(0, -19);
      c.lineTo(20, -2);
      c.moveTo(-15, -6);
      c.lineTo(-15, 15);
      c.lineTo(15, 15);
      c.stroke();
      c.restore();
    }
    for (const [type, label] of [
      ['stairs', '−1'],
      ['up', '1'],
      ['entry', '41'],
    ]) {
      paint(type, 220, 440, ({ c, wood, inset, rect, knob, plate }) => {
        wood();
        rect(type === 'entry' ? '#39242a66' : '#082428a6', 0, 0, 220, 440);
        inset(10, 12, 200, 415);
        rect(plate, 40, 52, 140, 95);
        rect('#122025', 44, 56, 132, 87);
        c.shadowBlur = 12;
        c.shadowColor = '#7ee1d2';
        c.fillStyle = '#befff1';
        c.font = 'bold 59px Georgia';
        c.fillText(label, 110, 101);
        c.shadowBlur = 0;
        for (let i = 0; i < 5; i++)
          rect(plate, 69 + i * 16, 190 + (type === 'stairs' ? i : 4 - i) * 12, 16, 6);
        for (let i = 0; i < 7; i++) rect('#0c0a08', 48, 302 + 11 * i, 124, 7);
        knob(185, 245, 13);
      });
    }
    for (let index = 0; index < 3; index++)
      paint('clock' + index, 230, 490, ({ c, wood, inset, rect, knob, plate, gradient }) => {
        wood();
        inset(9, 8, 212, 470);
        rect('#130f10', 35, 218, 160, 225);
        for (let j = 0; j < 3; j++) rect(plate, 70 + j * 38, 225, 4, 125 - j * 10);

        knob(115, 115, 99);
        c.fillStyle = gradient(0, 40, 0, 210, '#a68660', '#ffedbf', '#987754');
        c.beginPath();
        c.arc(115, 115, 86, 0, tau);
        c.fill();
        c.save();
        c.translate(115, 115);
        for (let i = 0; i < 60; i++) {
          rect('#493121', -1, -83, i % 5 ? 2 : 4, i % 5 ? 7 : 15);
          c.rotate(tau / 60);
        }
        c.rotate(((7 + (10 + index) / 60) * tau) / 12);
        rect('#25191b', -4, -46, 8, 54);
        c.restore();
        c.save();
        c.translate(115, 115);
        c.rotate(((10 + index) * tau) / 60);
        rect('#241515', -2, -63, 4, 76);
        c.restore();
        knob(115, 115, 7);
        c.fillStyle = '#241819';
        c.font = 'bold 30px monospace';
        c.fillText('07:1' + index, 115, 153);
      });
    paint('plumb', 128, 186, ({ c, rect, knob, plate }) => {
      rect(plate, 57, 0, 14, 140);
      knob(64, 130, 54);
      knob(64, 130, 36);
    });
    paint('memory', 256, 86, ({ c, wood, inset, rect, plate }) => {
      wood();
      inset(2, 3, 252, 80);
      rect(plate, 48, 9, 160, 68);
      rect('#2c1e19', 52, 13, 152, 60);
      c.fillStyle = '#ffdc8c';
      c.font = 'bold 37px monospace';
      c.fillText(floor === 7 ? 'VII' : '07:12', 128, 46);
    });
    paint('folder', 148, 104, ({ c, rect }) => {
      rect('#e9d4a0', 0, 0, 148, 104);
      rect('#4c312a', 8, 7, 132, 72);
      rect('#251821', 9, 48, 130, 30);
      for (let i = 0; i < 4; i++) rect('#d89258', 21 + i * 30, 26, 10, 26);
      c.fillStyle = '#43160d';
      c.font = 'bold 18px monospace';
      c.fillText('07:12', 73, 92);
    });
    for (const id of ['closet', 'marked'])
      paint(id, 128, 410, ({ c, wood, inset, rect, knob, plate }) => {
        wood();
        inset(9, 12, 110, 220);
        inset(9, 248, 110, 144);
        for (let y = 42; y <= 207; y += 14) {
          rect('#110d0b', 25, y, 78, 10);
          rect('#976043', 25, y, 78, 2);
        }
        rect(plate, 55, 221, 18, 49);
        knob(64, 239, 10);
        if (id === 'marked') {
          rect('#221813', 17, 79, 94, 96);
          emblem(c, 64, 126, 1.9);
        }
      });
    for (const id of ['drawer', 'empty'])
      paint(id, 256, 86, ({ wood, inset, knob, rect, plate }) => {
        wood();
        inset(2, 3, 252, 80);
        rect(plate, 99, 36, 58, 14);
        knob(107, 43, 9);
        knob(149, 43, 9);
        if (id === 'drawer') {
          knob(208, 42, 17);
          rect('#f5bf51', 204, 34, 8, 16);
        }
      });
    paint('desk', 240, 70, ({ wood, inset }) => {
      wood();
      inset(2, 2, 236, 64);
    });
    for (const id of ['clock', 'board', 'tv', 'negative', 'revealed'])
      paint(id, 320, id === 'clock' ? 124 : 210, ({ c, wood, rect, w, h, gradient }) => {
        wood();
        rect('#050609', 9, 9, w - 18, h - 18);
        rect(
          gradient(0, 12, 0, h, '#080708', id === 'board' ? '#224339' : '#301c1d', '#08090c'),
          14,
          14,
          w - 28,
          h - 28,
        );
        c.fillStyle = id === 'board' ? '#d6dbcc' : '#ffb181';
        c.shadowColor = '#ed4619';
        c.shadowBlur = id === 'board' ? 0 : 8;
        c.font = id === 'clock' ? 'bold 70px monospace' : 'bold 34px Georgia';
        c.fillText(id === 'board' ? 'УРОК № 25' : '07:1' + (2 + loop), 160, id === 'clock' ? 64 : 83);
        if (id !== 'clock') {
          c.font = '22px Georgia';
          c.fillText(id === 'tv' ? 'СНОВА ДОМА' : 'КТО ОСТАЛСЯ?', 160, 129);
        }
        if (id === 'negative' || id === 'revealed') {
          rect('#163635', 13, 14, 294, 181);
          if (id === 'revealed') {
            for (let x of [105, 210]) {
              c.fillStyle = '#090f12';
              c.beginPath();
              c.ellipse(x, 100, 45, 68, 0, 0, tau);
              c.fill();
              for (let s of [-1, 1]) rect(x === 105 ? '#eb8054' : '#ddebd2', x + s * 17 - 4, 85, 10, 6);
            }
          } else {
            for (let i = 0; i < 14; i++) rect('#bfead64a', 16, 19 + i * 12, 285, 1 + (i % 4));
            c.fillStyle = '#d5fff3';
            c.font = 'bold 34px monospace';
            c.fillText(floor === 27 ? 'ПЛЁНКА' : 'НЕТ ПЛЁНКИ', 160, 98);
          }
        }
        if (id === 'tv') for (let j = 14; j < h - 14; j += 4) rect('#bbb2', 14, j, w - 28, 1);
      });
    return atlas;
  }
  function luggage(ctx, h, yaw, time) {
    const mesh = Mesh.acquire(h, yaw),
      leather = [73, 35, 22, 0.36];
    mesh.oval([0, 40, 0], [59, 40, 28], leather, 18);
    for (const s of [-1, 1]) {
      const x = s * 28;
      mesh.tube(
        [
          [x, 7, 10, 5],
          [x, 40, 25, 5],
          [x, 73, 11, 5],
        ],
        shadow,
      );
      mesh.oval([x, 48, 25], [6, 7, 2], brass);
      mesh.tube(
        [
          [x, 7, -10, 5],
          [x, 40, -25, 5],
          [x, 73, -11, 5],
        ],
        shadow,
      );
    }
    const u = 3 * Math.sin(time);
    mesh.tube(
      [
        [-16, 73, 0, 3],
        [-13, 95, u, 4],
        [12, 95, u, 4],
        [16, 73, 0, 3],
      ],
      leather,
    );
    mesh.finish(ctx, 0, h * 0.5, h);
  }

  const furniture = new Set([
    'phone',
    'switch',
    'scene',
    'door',
    'entry',
    'stairs',
    'pendulum',
    'wardrobe',
    'closet',
    'drawer',
    'board',
    'clock',
    'tv',
    'desk',
  ]);
  // Rasterize the existing meshes just once for small, stationary finds.
  const tokens = new Map();
  function token(item, lit = false) {
    const key = lit ? 'blue' : item;
    if (!tokens.has(key)) {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const ctx = c.getContext('2d');
      ctx.translate(128, 128);
      pickup(ctx, item, 128, 0, lit);
      tokens.set(key, c);
    }
    return tokens.get(key);
  }
  function room() {
    let lastWorld, atlas, loop;
    const tweens = new Map();
    function draw(cam, o) {
      const { world, p, ca, sa, focal, depth, horizon, ctx, W, H, reduced } = cam;
      const { type, x, y } = o;
      if (world !== lastWorld || world.loop !== loop) {
        tweens.clear();
        lastWorld = world;
        loop = world.loop;
        atlas = textures(world.floor, loop);
      }
      const dx = x - p.x,
        dy = y - p.y,
        dist = Math.hypot(dx, dy);
      const z = dx * ca + dy * sa,
        side = dy * ca - dx * sa;
      if (z < -0.25 || Math.abs(side) > (Math.max(z, 0) * W) / (2 * focal) + 1.2 || dist < 0.17) return;
      // Use the nearest wall for the back. Standalone furniture faces down the corridor.
      const ax = x - Math.floor(x) - 0.5,
        ay = y - Math.floor(y) - 0.5;
      let nx = -1,
        ny = 0;
      if (o.item || type === 'switch' || type === 'phone') {
        nx = o.dx;
        ny = o.dy;
      } else if (type === 'wardrobe') {
        nx = 0;
        ny = 1;
      } else if (Math.abs(ax) > 0.1) nx = -Math.sign(ax);
      else if (Math.abs(ay) > 0.1) {
        nx = 0;
        ny = -Math.sign(ay);
      } else if (type !== 'door') {
        const wall = [
          [0, 1],
          [0, -1],
          [-1, 0],
          [1, 0],
        ].find(([i, j]) => Hotel.wall(world, x - i, y - j));
        [nx, ny] = wall || [0, 1];
      }
      const forward = ca * nx + sa * ny,
        right = ca * ny - sa * nx;
      const point = (u, v) => [side - u * forward + v * right, z + u * right + v * forward];
      const screen = ([x, d]) => W / 2 + (focal * x) / d;
      const sy = (y, d) => horizon + (focal * (0.825 - y)) / d;
      const shade = Math.min(0.85, 0.055 + dist * (p.lamp ? 0.047 : 0.079));
      const near = 0.055;
      // Nothing is visible beyond a continuous wall in front of this piece.
      const radius = type === 'door' ? 1 : 0.86;
      let visible = false;
      for (let i = 0; i < W; i += 2) {
        if (depth[i] + radius >= z && Math.abs(((i - W / 2) * z) / focal - side) < radius * 1.35) {
          visible = true;
          break;
        }
      }
      if (!visible) return;
      function face(a, b, bottom, height, id, brightness = 1) {
        if (a[1] <= near && b[1] <= near) return;
        // Intersect screen rays with a vertical face. This also clips the near plane.
        const du = b[0] - a[0],
          dv = b[1] - a[1];
        const front = du * a[1] - dv * a[0];
        if (front <= 0.00001) return;
        const start = a[1] < near ? 0 : Math.max(0, Math.floor(screen(a)));
        const end = b[1] < near ? W : Math.min(W, Math.ceil(screen(b)));
        const tex = atlas[id],
          amount = 1 - (1 - shade) * brightness;
        ctx.fillStyle = 'rgba(6,5,10,' + amount + ')';
        for (let i = start; i < end; i++) {
          const ray = (i + 0.5 - W / 2) / focal;
          const u = (ray * a[1] - a[0]) / (du - ray * dv);
          const d = a[1] + u * dv;
          if (d < near || d > depth[i] + 0.025 || u < -0.02 || u > 1.02) continue;
          const top = sy(bottom + height, d),
            h = (focal * height) / d;
          if (top > H || top + h < 0) continue;
          const col = Math.max(0, Math.min(tex.width - 1, Math.floor(u * tex.width)));
          ctx.drawImage(tex, col, 0, 1, tex.height, i, top, 1, h + 0.5);
          ctx.fillRect(i, top, 1, h + 0.5);
        }
      }
      function lid(points, y, color) {
        if (points.some((q) => q[1] < near)) return;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const v of points) ctx.lineTo(screen(v), sy(y, v[1]));
        ctx.closePath();
        ctx.fill();
      }
      // Follow the perspective of the top surface with strips of grain.
      function table(u, v, width, length, y) {
        if (z < 0.38 || z > 5.5) return;
        const lit = ctx.createLinearGradient(0, sy(y, z + length / 2), 0, sy(y, z - length / 2));
        lit.addColorStop(0, '#2c120e7a');
        lit.addColorStop(0.63, '#ed984424');
        lit.addColorStop(1, '#39180a55');
        const edge = (u0, v0, u1, v1, color, weight) => {
          const a = point(u0, v0),
            b = point(u1, v1);
          if (a[1] <= near || b[1] <= near) return;
          ctx.beginPath();
          ctx.moveTo(screen(a), sy(y, a[1]));
          ctx.lineTo(screen(b), sy(y, b[1]));
          ctx.lineWidth = weight;
          ctx.strokeStyle = color;
          ctx.stroke();
        };
        const left = u - width / 2,
          right = u + width / 2,
          back = v - length / 2,
          front = v + length / 2;
        for (let i = 1; i < 76; i++) {
          const start = back + (length * i) / 76;
          edge(
            left,
            start,
            right,
            start + 0.005 * Math.cos(i),
            i % 4 ? '#27100840' : '#ffb97359',
            0.4 + (i % 6) * 0.17,
          );
        }
        lid([point(left, back), point(right, back), point(right, front), point(left, front)], y, lit);
        for (const v0 of [front - 0.015, back + 0.015]) edge(left, v0, right, v0, '#40170fc9', 1);
        for (const u0 of [left + 0.015, right - 0.015]) edge(u0, back, u0, front, '#40170fc9', 1);
        edge(left, front, right, front, '#e1ab6c', 1.3);
      }
      function box(u, v, width, length, bottom, height, id, color = '#6b4026', both = false) {
        const a = point(u - width / 2, v + length / 2),
          b = point(u + width / 2, v + length / 2);
        const c = point(u + width / 2, v - length / 2),
          d = point(u - width / 2, v - length / 2);
        const side = ['linen', 'steel', 'mould', 'wine'].includes(id) ? id : 'grain';
        face(b, c, bottom, height, side);
        face(d, a, bottom, height, side);
        face(c, d, bottom, height, both ? id : side);
        face(a, b, bottom, height, id);
        if (bottom + height < 0.825) {
          lid([a, b, c, d], bottom + height, color);
          if (id === 'desk') table(u, v, width, length, bottom + height);
          if (shade > 0.1) lid([a, b, c, d], bottom + height, 'rgba(6,5,10,' + shade + ')');
        } else if (bottom > 0.825) lid([a, b, c, d], bottom, '#1c100c');
      }
      // The visible object lies on a surface in the room. Keep its long axis
      // parallel to the drawer, including when viewed from the side.
      function contents(v, height) {
        if (o.got || !o.item || o.item === 'empty') return;
        const center = point(0, v);
        if (center[1] < 0.14 || center[1] > 10) return;
        const u = focal / center[1],
          px = screen(center),
          py = sy(height, center[1]);
        if (px < -0.4 * u || px > W + 0.4 * u || py > H + 0.3 * u || py < -0.3 * u) return;
        ctx.save();
        ctx.translate(px, py);
        const flat = Math.min(1, Math.max(0.4, (0.825 - height) / center[1]));
        ctx.scale(1, flat);
        ctx.rotate(Math.atan2(-right, -forward));
        ctx.fillStyle = '#160c0a99';
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.205 * u, 0.076 * u, 0, 0, tau);
        ctx.fill();
        const kind = o.item;
        const size = kind === 'coin' ? 0.142 : kind === 'battery' ? 0.304 : 0.358;
        const pic = token(kind, kind === 'mirage' && p.lamp);
        const paint = (x, y, r) => {
          ctx.save();
          ctx.translate(x * u, y * u);
          ctx.rotate(r);
          ctx.drawImage(pic, -size * u, -size * u, size * u * 2, size * u * 2);
          ctx.restore();
        };
        if (kind === 'coin') {
          paint(-0.1, -0.04, 0.1);
          paint(0.09, -0.02, -0.25);
          paint(0, 0.026, 0);
          if (o.value === 6) {
            paint(-0.085, 0.024, 0.1);
            paint(0.115, 0.034, 0.3);
            paint(0.029, -0.047, 0.07);
          }
        } else paint(0, 0, kind === 'battery' ? 1.25 : 0.21);
        ctx.restore();
      }
      function sparkle(v, h, help) {
        const q = point(0, v);
        if (q[1] < 0.26 || q[1] > (help ? 10 : 4.7)) return;
        const pulse = reduced ? 1 : 0.5 + 0.5 * Math.sin(3 * t + x + y);
        const r = Math.min(28, Math.max(3, (focal * (help ? 0.07 : 0.026)) / q[1])) * (0.8 + 0.4 * pulse);
        ctx.save();
        ctx.translate(screen(q), sy(h, q[1]));
        if (help) {
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.1);
          glow.addColorStop(0, '#ffecadae');
          glow.addColorStop(0.32, '#d58e4677');
          glow.addColorStop(1, '#e0822f00');
          ctx.fillStyle = glow;
          ctx.fillRect(-r * 3.1, -r * 3.1, r * 6.2, r * 6.2);
        }
        ctx.globalAlpha = 0.44 + 0.56 * pulse;
        ctx.fillStyle = '#fff7ce';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (tau * i) / 8,
            rad = i % 2 ? r * 0.17 : r;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 1.35);
        }
        ctx.fill();
        ctx.restore();
      }
      function cabinet(amount) {
        const travel = 0.356 * amount;
        for (const u of [-0.282, 0.282])
          for (const v of [-0.148, 0.148]) box(u, v, 0.058, 0.07, 0, 0.095, 'grain');
        box(0, -0.013, 0.65, 0.412, 0.08, 0.51, 'grain', '#372016');
        box(0, 0.204, 0.583, 0.04, 0.109, 0.195, 'empty');
        if (amount) {
          const depth = 0.198 + travel / 2;
          box(0, depth, 0.535, travel, 0.37, 0.075, 'grain', '#251316');
          lid(
            [
              point(-0.247, 0.201),
              point(0.247, 0.201),
              point(0.247, 0.198 + travel),
              point(-0.247, 0.198 + travel),
            ],
            0.446,
            '#451d26',
          );
          for (const u of [-0.267, 0.267]) box(u, depth, 0.025, travel, 0.37, 0.11, 'grain', '#c48b51');
          if (amount > 0.62) contents(depth, 0.466);
        }
        box(0, 0.208 + travel, 0.584, 0.043, 0.329, 0.163, 'empty', '#a97948', true);
        box(0, 0, 0.717, 0.472, 0.567, 0.058, 'desk', '#93603b');
        if (!o.got) {
          const help = Hotel.glows(world, p, o);
          if (!amount || help) sparkle(0.232 + travel, 0.438, help);
        }
      }
      function openness(active) {
        const key = type + x + ',' + y;
        let item = tweens.get(key);
        if (!item || active !== item.active) {
          item = { active, at: world.time };
          tweens.set(key, item);
        }
        if (!active) return 0;
        const t = reduced || cam.still ? 1 : Math.min(1, Math.max(0, (world.time - item.at) * 1.8));
        return 1 - (1 - t) ** 3;
      }
      // Clip lids and cast shadows to the opening visible around the nearest wall.
      let first = -1;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= W; i++) {
        if (i < W && depth[i] >= z - 0.36) {
          if (first < 0) first = i;
        } else if (first >= 0) {
          ctx.rect(first, 0, i - first, H);
          first = -1;
        }
      }
      ctx.clip();
      const t = reduced ? 0 : world.time;
      if (z > 0.2 && !['clock', 'board'].includes(type)) {
        ctx.save();
        ctx.translate(W / 2 + (focal * side) / z, sy(0, z));
        ctx.scale((focal * 0.67) / z, (focal * 0.159) / z);
        const shadow = ctx.createRadialGradient(0, 0, 0.24, 0, 0, 1);
        shadow.addColorStop(0, '#060408b0');
        shadow.addColorStop(1, '#07040a00');
        ctx.fillStyle = shadow;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      if (['door', 'entry', 'stairs'].includes(type)) {
        const open =
          type === 'entry'
            ? world.story.photo
              ? reduced || world.slamAt == null
                ? 0
                : Math.max(0, 1 - (world.time - world.slamAt) * 1.8)
              : 0.96
            : type === 'stairs'
              ? 0
              : openness(Hotel.unlocked(world));
        const leaf = o.memory === 'up' ? 'up' : type;
        box(0, -0.085, 0.89, 0.16, 0, 1.58, 'frame');
        if (open) face(point(-0.38, 0), point(0.38, 0), 0, 1.49, 'beyond');
        const turn = 0.9 * open,
          dx = 0.756 * Math.cos(turn),
          dz = 0.756 * Math.sin(turn);
        const hinge = point(-0.378, 0.015),
          edge = point(-0.378 + dx, 0.015 + dz);
        const edgeBack = point(-0.378 + dx + 0.046 * Math.sin(turn), 0.015 + dz - 0.046 * Math.cos(turn));
        face(edge, edgeBack, 0, 1.49, 'grain');
        face(hinge, edge, 0, 1.49, leaf);
        face(edge, hinge, 0, 1.49, leaf);
        if (type === 'door' && !open && world.night?.mode === 'code')
          box(0.21, 0.086, 0.25, 0.075, 0.53, 0.32, 'unit◈');
        if (type === 'door' && !open && world.night?.mode === 'lift')
          box(0, 0.086, 0.59, 0.075, 0.84, 0.42, 'unitЛИФТ');
      } else if (type === 'switch' || type === 'phone') {
        const on = Night.active(world, o.i),
          phone = type === 'phone';
        const id = on
          ? '✓'
          : phone
            ? '☎'
            : world.night.mode === 'lift'
              ? o.i
                ? 'Б'
                : 'А'
              : String(o.i + 1);
        const ring = !on && phone && world.night.fx?.kind === 'ring';
        const move = ring ? 0.018 * Math.sin(t * 35) : 0;
        box(0, -0.05, phone ? 0.31 : 0.48, 0.21, 0.03, 0.64, 'steel');
        box(0, 0, phone ? 0.43 : 0.62, 0.34, 0.54, phone ? 0.56 : 0.73, 'unit' + id, '#63544a', true);
        if (phone) {
          box(move, 0.221, 0.39, 0.12, 0.58, 0.062, 'wine', '#ac3030', true);
          for (const j of [-1, 1])
            box(j * 0.155 + move, 0.22, 0.105, 0.15, 0.55, 0.15, 'wine', '#ba322b', true);
        } else {
          box(0, 0.22, 0.092, 0.13, on ? 0.56 : 0.7, 0.17, 'steel');
          box(
            0,
            0.32,
            0.37,
            0.11,
            on ? 0.54 : 0.81,
            0.086,
            on ? 'steel' : 'wine',
            on ? '#46c798' : '#c5342b',
            true,
          );
        }
        if (!on) sparkle(0.17, phone ? 1.12 : 1.28, true);
      } else if (type === 'scene') {
        const room = world.night.room;
        if (room === 'restaurant') {
          box(0, 0, 0.22, 0.2, 0, 0.5, 'grain');
          box(0, 0, 0.94, 0.55, 0.44, 0.17, 'wine', '#9d3640');
          for (const u of [-0.26, 0.26]) box(u, 0.075, 0.21, 0.19, 0.61, 0.03, 'linen', '#efe1be');
          box(0, 0, 0.071, 0.07, 0.61, 0.29, 'linen', '#ffffbc');
          sparkle(0, 0.93, true);
        } else if (room === 'clinic' || room === 'suite') {
          const hospital = room === 'clinic';
          for (const u of [-0.55, 0.55])
            box(u, 0, 0.06, 0.65, 0, hospital ? 0.58 : 0.76, hospital ? 'steel' : 'grain');
          box(0, 0, 1.16, 0.61, 0.21, 0.18, 'linen', '#bcaf98');
          box(-0.41, 0, 0.24, 0.52, 0.39, 0.09, 'linen', '#ede9d3');
          box(
            0.15,
            0,
            0.73,
            0.63,
            0.36,
            0.065,
            hospital ? 'steel' : 'mould',
            hospital ? '#577e81' : '#55413e',
          );
          if (hospital) for (const h of [0.47, 0.56]) box(0, 0.32, 1.12, 0.025, h, 0.023, 'steel');
        } else if (room === 'pool') {
          for (const u of [-0.36, 0.36]) box(u, 0, 0.048, 0.048, 0, 0.76, 'steel');
          for (let j = 0; j < 4; j++) box(0, 0, 0.72, 0.061, 0.14 + j * 0.18, 0.043, 'steel', '#ced7d6');
        } else {
          for (const u of [-0.3, 0.3])
            for (let i = 0; i < 3; i++) box(u, 0, 0.49, 0.41, 0.03 + i * 0.36, 0.35, 'empty');
        }
      } else if (type === 'pendulum') {
        box(0, 0, 0.64, 0.28, 0, 1.4, o.memory);
        box(0, 0, 0.72, 0.34, 1.4, 0.075, 'grain');
        if (o.memory === 'clock2') {
          // The stopped clock stands on a searchable nightstand.
          o = { ...o, item: 'key', got: !!world.story.brass };
          cabinet(openness(!!world.story.clockDrawer || o.got));
        } else {
          const s = 0.086 * Math.sin(t * 4.25 + x);
          face(point(-0.163 + s, 0.145), point(0.163 + s, 0.145), 0.13 + s * s * 1.1, 0.54, 'plumb');
          box(0, 0, 0.68, 0.35, 0, 0.09, 'grain');
        }
      } else if (type === 'closet' || type === 'wardrobe') {
        box(0, -0.04, 0.78, 0.32, 0, 1.42, 'frame');
        const gap = 0.023 + 0.023 * Math.sin(t * 1.35 + x);
        for (const s of [-1, 1]) {
          const a = point(0.34 * s, 0.125),
            b = point(0.014 * s, 0.13 + gap);
          face(s < 0 ? a : b, s < 0 ? b : a, 0.05, 1.27, type === 'wardrobe' && s < 0 ? 'marked' : 'closet');
        }
        box(0, -0.008, 0.82, 0.39, 1.39, 0.06, 'grain');
      } else if (type === 'drawer' && o.item) {
        const fraction =
          o.opened == null
            ? 0
            : reduced || cam.still
              ? 1
              : Math.min(1, Math.max(0, (world.time - o.opened) * 2.65));
        cabinet(1 - (1 - fraction) ** 3);
      } else if (type === 'drawer') {
        const open = openness(o.got);
        for (const u of [-0.26, 0.26])
          for (const v of [-0.13, 0.13]) box(u, v, 0.065, 0.07, 0, 0.12, 'grain');
        box(0, -0.015, 0.63, 0.39, 0.09, 0.43, 'grain');
        box(0, 0.19, 0.56, 0.05, 0.115, 0.18, 'empty');
        box(
          0,
          0.195 + 0.121 * open,
          0.56,
          0.05 + 0.242 * open,
          0.316,
          0.18,
          o.got ? 'empty' : o.memory ? 'memory' : 'drawer',
          '#180d09',
          true,
        );
        box(0, 0, 0.69, 0.46, 0.52, 0.057, 'desk', '#95633d');
        if (o.memory && !o.got) {
          box(0, 0, 0.26, 0.1, 0.58, 0.18, 'folder', '#bd9d68', true);
        }
      } else if (type === 'desk') {
        for (const u of [-0.32, 0.32])
          for (const v of [-0.16, 0.16]) box(u, v, 0.045, 0.045, 0, 0.44, 'grain');
        box(0, 0, 0.82, 0.45, 0.44, 0.125, 'desk', '#8e5831', true);
        if (o.item && !o.got) {
          contents(0, 0.59);
          sparkle(0.04, 0.63, false);
        }
      } else if (type === 'tv') {
        box(0, 0, 0.64, 0.41, 0, 0.32, 'desk');
        box(
          0,
          0,
          0.86,
          0.37,
          0.32 + 0.005 * Math.sin(t * 6),
          0.58,
          o.memory && !world.story[o.memory] ? 'negative' : o.memory === 'print' ? 'revealed' : 'tv',
          '#302429',
          true,
        );
      } else if (type === 'board') box(0, 0, 1.33, 0.092, 0.52, 0.83, 'board', '#583820', true);
      else box(0, 0, 0.59, 0.117, 0.92, 0.238, 'clock', '#322526', true);
      ctx.restore();
    }
    return draw;
  }
  // Showcase the actual outfit on the same walking figure as the room players.
  function display(canvas, item, slot, t) {
    const c = canvas.getContext('2d');
    const { id, color, trim } = item;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.translate(canvas.width / 2, canvas.height / 2);
    const yaw = 0.52 * Math.sin(t * 1.7 - 0.85);
    if (Gear.skins.includes(item)) {
      Creatures.draw(c, 0, 64, 126, 6, yaw, t * 0.73, !t, {
        skin: id,
        color: color || Hotel.colors[slot - 1],
        trim,
      });
    } else if (id === 'cell' || id === 'pass') {
      c.rotate(id === 'cell' ? 0.25 : 0);
      pickup(c, id === 'cell' ? 'battery' : 'key', id === 'cell' ? 98 : 88, t * 0.7 + 0.38, false);
    } else {
      const mesh = Mesh.acquire(104, yaw);
      const { tube, oval } = mesh;
      const dark = [24, 32, 49, 0.31],
        light = [170, 221, 222, 0.53];
      const rod = (a, b, r, m) =>
        tube(
          [
            [...a, 0],
            [...a, r],
            [...b, r],
            [...b, 0],
          ],
          m,
          12,
        );
      if (id === 'freeze') {
        for (const y of [6, 88]) rod([0, y, 0], [0, y + 7, 0], 33, brass);
        for (const x of [-28, 28]) rod([x, 10, 0], [x, 90, 0], 2.7, gilt);
        tube(
          [
            [0, 13, 0, 20],
            [0, 25, 0, 21],
            [0, 49, 0, 3],
            [0, 52, 0, 3],
            [0, 75, 0, 21],
            [0, 88, 0, 20],
          ],
          [44, 136, 188, 0.87],
          20,
        );
        for (const y of [25, 75]) rod([0, y - 1, 0], [0, y + 1, 0], 22, light);
      } else if (id === 'silence') {
        const felt = [54, 121, 86, 0.23];
        oval([0, 24, 7], [28, 9, 38], dark);
        oval([0, 34, 8], [26, 16, 36], felt);
        rod([0, 30, -12], [0, 82, -12], 23, felt);
        rod([0, 79, -12], [0, 87, -12], 25, brass);
        for (let i = 0; i < 3; i++) rod([-12, 48 + i * 10, 8], [12, 48 + i * 10, 8], 2.7, light);
      } else if (id === 'compass' || id === 'return') {
        const compass = id === 'compass';
        rod([0, 50, -8], [0, 50, 5], 43, brass);
        rod([0, 50, 5], [0, 50, 9], 36, compass ? dark : [171, 34, 27, 0.56]);
        if (compass) {
          const a = 0.52 + 0.45 * Math.sin(t * 2);
          for (const s of [-1, 1])
            tube(
              [
                [0, 50, 10, 8],
                [s * 31 * Math.sin(a), 50 + s * 31 * Math.cos(a), 10, 0],
              ],
              s < 0 ? light : [255, 67, 48, 0.55],
            );
          oval([0, 50, 13], [6, 6, 6], gilt);
          for (let j = 0; j < 12; j++)
            oval(
              [30 * Math.cos((tau * j) / 12), 50 + 30 * Math.sin((tau * j) / 12), 10],
              [1.9, 1.9, 1.9],
              light,
              6,
            );
        } else {
          rod([0, 71, 11], [0, 31, 11], 4, gilt);
          for (const x of [-18, 18]) rod([0, 31, 11], [x, 47, 11], 4, gilt);
        }
      } else if (id === 'shield') {
        for (const [z, r, m] of [
          [0, 42, gilt],
          [5, 36, [93, 46, 129, 0.64]],
        ]) {
          tube(
            [
              [0, 7, 0, 0],
              [0, 39, z, r * 0.84, 9],
              [0, 75, z, r, 11],
              [0, 91, z, 7, 7],
              [0, 92, z, 0],
            ],
            m,
            18,
          );
        }
        for (const x of [-1, 1])
          tube(
            [
              [0, 53, 18, 8],
              [x * 25, 53, 18, 0],
            ],
            gilt,
          );
        for (const y of [-1, 1])
          tube(
            [
              [0, 53, 18, 8],
              [0, 53 + y * 30, 18, 0],
            ],
            gilt,
          );
      } else if (id === 'speed') {
        tube(
          [
            [20, 94, 0, 2],
            [-16, 48, 0, 11],
            [17, 51, 0, 10],
            [-18, 6, 0, 1],
          ],
          gilt,
          10,
        );
        for (const y of [61, 75]) rod([-39, y, 0], [-18, y, 0], 3.7, brass);
      }
      mesh.finish(c, 0, 52, 104);
    }
    c.restore();
  }
  return { room, furniture, pickup, luggage, display, token };
})();
