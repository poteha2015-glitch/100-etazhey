/* Procedural, dependency-free corridor renderer. World units are metres. */
const THEMES = {
  morning: { wall: [160, 145, 110], floor: [99, 77, 52], ceil: [133, 129, 111], fog: [24, 27, 24], light: [255, 227, 163], range: 13 },
  landing: { wall: [133, 137, 103], floor: [83, 91, 82], ceil: [123, 130, 113], fog: [15, 23, 21], light: [221, 240, 197], range: 12 },
  hotel: { wall: [159, 141, 65], floor: [100, 91, 52], ceil: [146, 141, 101], fog: [20, 22, 14], light: [255, 244, 179], range: 13 },
  return: { wall: [126, 128, 115], floor: [82, 72, 59], ceil: [134, 139, 128], fog: [18, 26, 27], light: [198, 226, 225], range: 13 },
};

const PROP = {
  tv: [1.12, 1.15, 0], bag: [.51, .65, 0], bin: [.78, 1.1, 0],
  note: [.37, .44, 1.03], sigil: [.38, .43, .9], door: [1.1, 2.45, 0],
  elevator: [1.45, 2.5, 0], fuse: [.16, .3, 1.05], panel: [.55, .7, .9],
  photo: [.5, .52, 1.02], entity: [.9, 2.35, 0], lamp: [.68, 2.16, 0],
  plant: [.85, 1.2, 0], bed: [1.8, .83, 0], table: [1.24, 1.05, 0],
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function noise(x, y, seed = 0) { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 71.9) * 43758.5453; return n - Math.floor(n); }

export class CorridorRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.floorCanvas = makeCanvas(1, 1);
    this.floorCtx = this.floorCanvas.getContext('2d', { alpha: false });
    this.shadeCanvas = makeCanvas(192, 256);
    this.shadeCtx = this.shadeCanvas.getContext('2d');
    this.textures = new Map();
    this.sprites = new Map();
    this.fov = 1.12;
    this.eye = 1.42;
    this.ceiling = 2.6;
    this._resize = () => this.resize();
    window.addEventListener('resize', this._resize);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const cw = Math.max(240, r.width || window.innerWidth);
    const ch = Math.max(180, r.height || window.innerHeight);
    const scale = Math.min(1, 960 / cw, 720 / ch);
    this.width = Math.round(cw * scale);
    this.height = Math.round(ch * scale);
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.focal = this.width / (2 * Math.tan(this.fov / 2));
    this.depth = new Float32Array(this.width);
    this.floorCanvas.width = Math.ceil(this.width / 2);
    this.floorCanvas.height = Math.ceil(this.height / 2);
    this.floorImage = this.floorCtx.createImageData(this.floorCanvas.width, this.floorCanvas.height);
    const c = this.ctx;
    this.vignette = c.createRadialGradient(this.width / 2, this.height * .48, this.height * .12, this.width / 2, this.height * .48, Math.max(this.width * .66, this.height * .77));
    this.vignette.addColorStop(0, 'rgba(0,0,0,0)');
    this.vignette.addColorStop(.58, 'rgba(0,0,0,.07)');
    this.vignette.addColorStop(1, 'rgba(0,0,0,.68)');
  }

  destroy() { window.removeEventListener('resize', this._resize); }

  _texture(theme, variant = 0) {
    const key = `${theme}-${variant}`;
    if (this.textures.has(key)) return this.textures.get(key);
    const palette = THEMES[theme] || THEMES.hotel;
    const canvas = makeCanvas(64, 256), c = canvas.getContext('2d');
    const im = c.createImageData(64, 256), d = im.data;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) {
      const i = (y * 64 + x) * 4;
      let n = (noise(x, y) - .5) * 13 + Math.sin(x * .8) * 1.5;
      let factor = 1;
      if (variant === 2) factor = .72;
      if (variant === 3) factor = .87;
      // Faded wallpaper stripes, a thin cornice, and a scuffed baseboard.
      if (theme === 'hotel') n += Math.cos(x * Math.PI / 8) * 4;
      if (y < 6) factor *= .65;
      if (y >= 6 && y < 9) factor *= 1.19;
      if (y > 229) factor *= .40;
      if (y === 229 || y === 230) factor *= .65;
      if (y > 243) factor *= .65;
      if (x === 0 || x === 63) n -= 5;
      const stain = Math.max(0, Math.sin(x * .13 + 1.5) * Math.sin(y * .035) - .45) * 25;
      for (let k = 0; k < 3; k++) d[i + k] = clamp(palette.wall[k] * factor + n - stain, 0, 255);
      d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    // Fine seams and old water stains stay understated at close range.
    c.strokeStyle = 'rgba(35,31,15,.10)'; c.lineWidth = .6;
    for (let x = 15; x < 64; x += 16) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x + .6, 228); c.stroke(); }
    if (variant === 3) {
      c.fillStyle = 'rgba(22,25,20,.16)';
      for (let y = 40; y < 222; y += 37) c.fillRect(0, y, 64, 1);
    }
    this.textures.set(key, canvas);
    return canvas;
  }

  _planes(map, p, theme, horizon, illumination) {
    const palette = THEMES[theme] || THEMES.hotel;
    const w = this.floorCanvas.width, h = this.floorCanvas.height;
    const d = this.floorImage.data;
    const ca = Math.cos(p.angle), sa = Math.sin(p.angle);
    const tan = Math.tan(this.fov / 2);
    const leftX = ca + sa * tan, leftY = sa - ca * tan;
    const spanX = -2 * sa * tan, spanY = 2 * ca * tan;
    const fh = this.height / h;
    for (let sy = 0; sy < h; sy++) {
      const yy = (sy + .5) * fh - horizon;
      const ceiling = yy < 0;
      const z = ceiling ? this.ceiling - this.eye : this.eye;
      const dist = Math.min(100, z * this.focal / Math.max(1, Math.abs(yy)));
      const base = ceiling ? palette.ceil : palette.floor;
      const fog = Math.max(.03, Math.exp(-dist / palette.range * 1.9));
      const near = ceiling ? .78 : .76;
      let wx = p.x + leftX * dist, wy = p.y + leftY * dist;
      const dx = spanX * dist / w, dy = spanY * dist / w;
      for (let sx = 0; sx < w; sx++, wx += dx, wy += dy) {
        const i = (sy * w + sx) * 4;
        const ix = Math.floor(wx), iy = Math.floor(wy);
        const ux = wx - ix, uy = wy - iy;
        const hash = ((ix * 17 + iy * 37) % 13 + 13) % 13;
        let shade = 0, fixture = false;
        if (ceiling) {
          shade = (ux < .013 || uy < .013) ? -17 : 0;
          const lightCell = ((ix + iy * 2) % 3 + 3) % 3 === 0;
          if (lightCell && ux > .22 && ux < .78 && uy > .39 && uy < .61 && map[iy]?.[ix] === '.') {
            fixture = true;
            shade = (ux < .24 || ux > .76 || uy < .405 || uy > .595) ? -75 : 0;
          }
        } else if (theme === 'morning' || theme === 'return') {
          // Narrow timber planks, staggered ends, understated wood grain.
          const px = wx * 4 - Math.floor(wx * 4);
          const py = wy * .8 + Math.floor(wx * 4) % 2 * .5;
          const end = py - Math.floor(py);
          shade = px < .035 || end < .014 ? -27 : Math.sin(wy * 63 + ix) * 2 + hash * .6;
        } else {
          const tx = wx * 2 - Math.floor(wx * 2), ty = wy * 2 - Math.floor(wy * 2);
          shade = tx < .018 || ty < .018 ? -19 : ((Math.floor(wx * 2) + Math.floor(wy * 2)) % 2 ? 3 : -2);
          shade += Math.sin(wx * 83 + wy * 119) * 1.7;
        }
        const light = near * illumination;
        for (let k = 0; k < 3; k++) {
          const value = fixture ? (palette.light[k] + shade) * (illumination * .72 + .28) : (base[k] + shade) * light;
          d[i + k] = value * fog + palette.fog[k] * (1 - fog);
        }
        d[i + 3] = 255;
      }
    }
    this.floorCtx.putImageData(this.floorImage, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.drawImage(this.floorCanvas, 0, 0, this.width, this.height);
  }

  render({ map, player, objects = [], theme = 'hotel', time = 0, flicker = 1, reducedMotion = false, moving = false }) {
    if (!map?.length || !player) return;
    const c = this.ctx, w = this.width, h = this.height;
    const palette = THEMES[theme] || THEMES.hotel;
    const bounce = moving && !reducedMotion ? Math.sin(time * 9) * Math.min(2.4, h * .004) : 0;
    const horizon = h * .47 + bounce;
    const illumination = .32 + clamp(flicker, 0, 1) * .68;
    this._planes(map, player, theme, horizon, illumination);
    const dirX = Math.cos(player.angle), dirY = Math.sin(player.angle);
    const tan = Math.tan(this.fov / 2);
    const planeX = -dirY * tan, planeY = dirX * tan;
    const strip = w > 700 ? 2 : 1;
    const mapH = map.length, mapW = map[0].length;
    for (let x = 0; x < w; x += strip) {
      const cameraX = 2 * (x + strip * .5) / w - 1;
      const rayX = dirX + planeX * cameraX, rayY = dirY + planeY * cameraX;
      let mx = Math.floor(player.x), my = Math.floor(player.y);
      const ddx = Math.abs(1 / (rayX || .000001)), ddy = Math.abs(1 / (rayY || .000001));
      const stepX = rayX < 0 ? -1 : 1, stepY = rayY < 0 ? -1 : 1;
      let sideX = (rayX < 0 ? player.x - mx : mx + 1 - player.x) * ddx;
      let sideY = (rayY < 0 ? player.y - my : my + 1 - player.y) * ddy;
      let side = 0, cell = '#';
      for (let n = 0; n < 128; n++) {
        if (sideX < sideY) { sideX += ddx; mx += stepX; side = 0; }
        else { sideY += ddy; my += stepY; side = 1; }
        if (mx < 0 || my < 0 || mx >= mapW || my >= mapH) break;
        cell = map[my][mx];
        if (cell !== '.') break;
      }
      const dist = Math.max(.03, side === 0 ? sideX - ddx : sideY - ddy);
      for (let q = 0; q < strip && x + q < w; q++) this.depth[x + q] = dist;
      const top = horizon - (this.ceiling - this.eye) * this.focal / dist;
      const bottom = horizon + this.eye * this.focal / dist;
      let u = side === 0 ? player.y + dist * rayY : player.x + dist * rayX;
      u -= Math.floor(u);
      if ((!side && rayX > 0) || (side && rayY < 0)) u = 1 - u;
      const texture = this._texture(theme, Number(cell) || 0);
      c.drawImage(texture, Math.min(63, Math.floor(u * 64)), 0, 1, 256, x, top, strip + .2, bottom - top);
      const shade = Math.exp(-dist / palette.range * 1.7) * (side ? .78 : .94) * illumination;
      c.fillStyle = css(palette.fog, 1 - clamp(shade, 0, 1));
      c.fillRect(x, top, strip + .2, bottom - top + 1);
    }
    const visible = objects.filter(o => o.active !== false).map(o => {
      const dx = o.x - player.x, dy = o.y - player.y;
      return { object: o, depth: dx * dirX + dy * dirY, lateral: dy * dirX - dx * dirY };
    }).filter(o => o.depth > .12).sort((a, b) => b.depth - a.depth);
    for (const projected of visible) this._drawObject(projected, palette, horizon, illumination, time, reducedMotion);
    // Soft local light produces a central, almost imperceptible pool of visibility.
    const pool = c.createRadialGradient(w * .5, h * .54, 0, w * .5, h * .54, w * .5);
    pool.addColorStop(0, 'rgba(243,229,169,.035)'); pool.addColorStop(1, 'rgba(243,229,169,0)');
    c.fillStyle = pool; c.fillRect(0, 0, w, h);
    c.fillStyle = this.vignette; c.fillRect(0, 0, w, h);
    // Stable scan grain avoids distracting full-screen flicker.
    c.fillStyle = 'rgba(0,0,0,.018)';
    for (let y = 1; y < h; y += 3) c.fillRect(0, y, w, 1);
  }

  _drawObject({ object: o, depth, lateral }, palette, horizon, illumination, time, reducedMotion) {
    const [ow, oh, oz] = PROP[o.type] || PROP.note;
    const c = this.ctx, scale = this.focal / depth;
    const sw = ow * scale, sh = oh * scale;
    const cx = this.width / 2 + lateral * scale;
    const drift = o.type === 'entity' && !reducedMotion ? Math.sin(time * .65) * scale * .012 : 0;
    const left = cx - sw / 2 + drift;
    const top = horizon + (this.eye - oz - oh) * scale;
    if (left > this.width || left + sw < 0 || sh < 2) return;
    const original = this._sprite(o.type, o.variant || '', o.label || '');
    const brightness = clamp(Math.exp(-depth / (palette.range * 1.2)) * (illumination * .7 + .3), .05, 1);
    const tint = this.shadeCtx;
    tint.clearRect(0, 0, 192, 256);
    tint.drawImage(original, 0, 0);
    tint.globalCompositeOperation = 'source-atop';
    tint.fillStyle = css(palette.fog, 1 - brightness);
    tint.fillRect(0, 0, 192, 256);
    tint.globalCompositeOperation = 'source-over';
    const sprite = this.shadeCanvas;
    const x0 = Math.max(0, Math.floor(left)), x1 = Math.min(this.width, Math.ceil(left + sw));
    // Clip contiguous visible runs, retaining sprite alpha and correct wall occlusion.
    let start = -1;
    for (let x = x0; x <= x1; x++) {
      const show = x < x1 && depth < this.depth[x] + .02;
      if (show && start < 0) start = x;
      if (!show && start >= 0) {
        const span = x - start;
        const sx = (start - left) / sw * sprite.width;
        c.drawImage(sprite, sx, 0, span / sw * sprite.width, sprite.height, start, top, span, sh);
        start = -1;
      }
    }
    c.globalAlpha = 1;
  }

  _sprite(type, variant, label) {
    const key = `${type}:${variant}:${label}`;
    if (this.sprites.has(key)) return this.sprites.get(key);
    const canvas = makeCanvas(192, 256), c = canvas.getContext('2d');
    const rect = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    const line = (x1, y1, x2, y2, color, width = 2) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    const ellipse = (x, y, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
    const text = (s, x, y, size, color, font = 'monospace') => { c.fillStyle = color; c.font = `${size}px ${font}`; c.textAlign = 'center'; c.fillText(s, x, y); };
    const gradient = (x, y, w, h, a, b) => { const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
    const paper = () => { c.shadowColor = '#0008'; c.shadowBlur = 7; c.shadowOffsetY = 4; gradient(16, 13, 160, 231, '#ddcfaa', '#b8aa85'); c.shadowBlur = 0; c.shadowOffsetY = 0; };
    if (type === 'door') {
      rect(0, 0, 192, 256, '#1d1b14'); gradient(5, 1, 182, 255, '#777254', '#373b2e');
      gradient(16, 8, 160, 248, '#756044', '#4b3b29');
      rect(26, 24, 140, 92, '#453a2b'); rect(30, 28, 132, 84, '#69583f');
      rect(26, 132, 140, 107, '#44392b'); rect(30, 136, 132, 99, '#5e4d35');
      rect(70, 42, 52, 21, '#222921'); text(label && label.length < 9 ? label : (variant === 'exit' ? 'ВЫХОД' : '104'), 96, 57, 12, '#cec59e');
      ellipse(151, 129, 4, 4, '#b8a771'); line(151, 129, 163, 129, '#c6b779', 3);
      rect(14, 252, 163, 3, '#d4c487');
    } else if (type === 'elevator') {
      rect(0, 0, 192, 256, '#151c19'); gradient(7, 24, 178, 232, '#6f786e', '#252e2a');
      gradient(18, 34, 77, 217, '#646e63', '#39463d'); gradient(97, 34, 77, 217, '#5a665b', '#313b34');
      line(96, 34, 96, 253, '#101912', 2); rect(63, 3, 66, 19, '#080f0c');
      text(variant && /^\d+$/.test(variant) ? variant : '01', 96, 18, 14, '#c8b884');
      rect(176, 113, 12, 30, '#232a24'); ellipse(182, 124, 3, 3, '#bfbc76');
      for (let y = 249; y < 256; y += 3) line(8, y, 184, y, '#111812', 1);
      for (let x = 24; x < 169; x += 9) line(x, 36, x, 247, '#aab4a00a', 1);
    } else if (type === 'tv') {
      rect(29, 211, 10, 45, '#392c1f'); rect(151, 211, 10, 45, '#392c1f');
      gradient(8, 188, 176, 31, '#715538', '#392b1e');
      gradient(8, 12, 176, 172, '#55564a', '#252b25'); rect(18, 25, 137, 135, '#0f1717');
      const glow = c.createRadialGradient(84, 89, 0, 84, 89, 91); glow.addColorStop(0, '#9baea5'); glow.addColorStop(1, '#3c6159'); c.fillStyle = glow; c.fillRect(24, 32, 126, 121);
      rect(26, 117, 122, 24, '#29483d'); text('НОВОСТИ', 86, 133, 12, '#d8e6d6');
      rect(66, 63, 35, 49, '#536d65'); ellipse(85, 54, 12, 15, '#c1c6a9');
      for (let y = 33; y < 153; y += 4) rect(24, y, 126, 1, '#e1e9d51b');
      ellipse(168, 50, 8, 8, '#171e18'); ellipse(168, 76, 8, 8, '#171e18');
      for (let y = 107; y < 148; y += 5) line(161, y, 175, y, '#161e19', 2);
    } else if (type === 'bag') {
      ellipse(96, 247, 78, 8, '#0007');
      const g = c.createLinearGradient(30, 0, 150, 200); g.addColorStop(0, '#555a4d'); g.addColorStop(.5, '#282f2a'); g.addColorStop(1, '#101b18'); c.fillStyle = g;
      c.beginPath(); c.moveTo(81, 31); c.bezierCurveTo(51, 52, 43, 74, 26, 118); c.lineTo(13, 223); c.quadraticCurveTo(95, 268, 178, 229); c.lineTo(165, 116); c.quadraticCurveTo(146, 60, 109, 31); c.closePath(); c.fill();
      line(79, 37, 112, 33, '#88866a', 7); line(81, 30, 64, 10, '#333d33', 11); line(104, 31, 126, 13, '#42493c', 10);
      line(79, 56, 55, 213, '#73806a3b', 3); line(113, 57, 140, 225, '#8a937239', 2); line(104, 95, 87, 231, '#111a1577', 5);
    } else if (type === 'bin') {
      ellipse(96, 247, 84, 9, '#0007'); gradient(19, 42, 153, 202, '#697768', '#2f473a');
      rect(11, 24, 170, 29, '#566651'); ellipse(96, 24, 84, 17, '#253b2d'); ellipse(96, 26, 69, 10, '#101e15');
      for (let x = 34; x < 169; x += 24) line(x, 63, x - 5, 235, '#81927b42', 5);
      rect(63, 88, 65, 49, '#84907a'); text('БЫТ', 96, 108, 13, '#3a4e3b'); text('ОТХОДЫ', 96, 125, 10, '#3a4e3b');
    } else if (type === 'note') {
      paper(); rect(75, 4, 43, 24, '#b5a477aa');
      text('ПОМНИ', 96, 58, 18, '#3f4537');
      for (let y = 83; y < 173; y += 15) line(36, y, 145 - (y % 3) * 12, y + 1, '#676651', 2);
      line(62, 216, 62, 187, '#755a3c', 3); line(62, 187, 94, 171, '#755a3c', 3); line(94, 171, 126, 187, '#755a3c', 3); line(62, 216, 126, 216, '#755a3c', 3);
    } else if (type === 'sigil') {
      c.shadowColor = '#d1c28d33'; c.shadowBlur = 8;
      line(38, 216, 38, 106, '#d6c6a0', 6); line(38, 106, 96, 42, '#d6c6a0', 6); line(96, 42, 155, 106, '#d6c6a0', 6); line(38, 216, 155, 216, '#d6c6a0', 6);
    } else if (type === 'fuse') {
      rect(45, 18, 102, 37, '#8b927d'); gradient(48, 55, 96, 147, '#bad1ad', '#557c62');
      rect(45, 202, 102, 37, '#8b927d'); line(95, 66, 109, 114, '#d6d4a3', 7); line(109, 114, 81, 148, '#d6d4a3', 7); line(81, 148, 96, 192, '#d6d4a3', 7);
      rect(62, 68, 13, 121, '#e4ebcb55');
    } else if (type === 'panel') {
      gradient(6, 3, 180, 250, '#8d9482', '#4c5c4d'); rect(19, 20, 155, 213, '#283d30');
      text('ЩИТ • 04', 96, 47, 16, '#c1c3a0');
      for (let x = 36; x < 160; x += 43) { rect(x, 72, 29, 91, '#19251c'); rect(x + 6, 86, 17, 49, '#929f87'); rect(x + 6, 91, 17, 13, '#c5c8a9'); }
      ellipse(150, 203, 5, 5, variant === 'on' ? '#b1d39c' : '#cda36c');
      line(29, 191, 110, 191, '#adad88', 2); line(29, 207, 87, 207, '#adad88', 2);
    } else if (type === 'photo') {
      gradient(1, 2, 190, 251, '#776348', '#3c3528'); rect(11, 13, 170, 229, '#c7bea0');
      gradient(20, 25, 152, 185, '#acb8a2', '#525f4a');
      rect(29, 62, 136, 111, '#8b9175');
      for (let y = 78; y < 159; y += 27) for (let x = 42; x < 155; x += 31) rect(x, y, 14, 19, '#454f3e');
      rect(83, 137, 24, 40, '#374634');
      ellipse(120, 166, 9, 11, '#b8ad86'); rect(113, 177, 14, 27, '#505b48');
      text('ВЧЕРА', 96, 231, 15, '#5f624c');
    } else if (type === 'entity') {
      const aura = c.createRadialGradient(96, 136, 10, 96, 136, 107); aura.addColorStop(0, '#020705ee'); aura.addColorStop(.65, '#06100cc9'); aura.addColorStop(1, '#07100b00'); c.fillStyle = aura; c.fillRect(0, 0, 192, 256);
      c.fillStyle = '#030806'; c.beginPath(); c.moveTo(71, 66); c.quadraticCurveTo(40, 75, 33, 161); c.lineTo(20, 215); c.lineTo(33, 218); c.lineTo(60, 140); c.lineTo(59, 253); c.lineTo(80, 253); c.lineTo(96, 176); c.lineTo(109, 253); c.lineTo(132, 253); c.lineTo(128, 128); c.lineTo(161, 220); c.lineTo(174, 218); c.lineTo(145, 98); c.quadraticCurveTo(139, 72, 119, 65); c.closePath(); c.fill();
      ellipse(96, 39, 22, 33, '#050a07'); line(91, 32, 103, 32, '#70806b80', 1);
    } else if (type === 'lamp') {
      ellipse(96, 249, 57, 7, '#211e17'); rect(90, 74, 12, 175, '#635842');
      const g = c.createLinearGradient(36, 0, 157, 89); g.addColorStop(0, '#958c61'); g.addColorStop(.5, '#e3d19a'); g.addColorStop(1, '#a79968'); c.fillStyle = g;
      c.beginPath(); c.moveTo(53, 5); c.lineTo(139, 5); c.lineTo(177, 82); c.quadraticCurveTo(96, 104, 15, 82); c.closePath(); c.fill();
      line(54, 7, 40, 83, '#6e684a55', 2); line(138, 7, 152, 83, '#6e684a55', 2);
    } else if (type === 'plant') {
      gradient(61, 186, 72, 60, '#8b6649', '#534631'); rect(55, 178, 84, 18, '#987455');
      line(96, 187, 98, 36, '#63724b', 6);
      for (let n = 0; n < 9; n++) {
        const x = n % 2 ? 36 : 147, y = 22 + n * 17;
        line(98, y + 29, x, y, '#566440', 3);
        c.save(); c.translate(x, y); c.rotate(n % 2 ? -.65 : .65); ellipse(0, 0, 35, 12, n % 3 ? '#566d44' : '#6a7c4c'); c.restore();
      }
    } else if (type === 'bed') {
      rect(8, 12, 176, 159, '#564631'); rect(15, 20, 162, 85, '#79654a');
      rect(12, 227, 12, 29, '#332c21'); rect(169, 227, 12, 29, '#332c21');
      gradient(4, 96, 184, 137, '#ada589', '#746e56'); rect(12, 85, 79, 48, '#d7ceb1'); rect(102, 85, 79, 48, '#c9c1a4');
      for (let y = 146; y < 228; y += 15) line(5, y, 186, y, '#515b4433', 2);
    } else if (type === 'table') {
      rect(18, 108, 12, 148, '#443723'); rect(161, 108, 12, 148, '#443723');
      gradient(3, 70, 186, 45, '#92774e', '#58462d'); line(6, 73, 185, 73, '#baa16b', 3);
      rect(121, 34, 27, 34, '#c2b792'); ellipse(135, 34, 13, 4, '#736b4d');
      rect(30, 55, 65, 14, '#655f44'); rect(36, 46, 60, 11, '#b4aa83');
    } else {
      paper(); text('?', 96, 149, 70, '#68674e');
    }
    this.sprites.set(key, canvas);
    return canvas;
  }
}
