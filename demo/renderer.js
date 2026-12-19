/* Procedural, dependency-free corridor renderer. World units are metres. */
const THEMES = {
  morning: { wall: [160, 145, 110], floor: [99, 77, 52], ceil: [133, 129, 111], fog: [24, 27, 24], light: [255, 227, 163], range: 13 },
  landing: { wall: [133, 137, 103], floor: [83, 91, 82], ceil: [123, 130, 113], fog: [15, 23, 21], light: [221, 240, 197], range: 12 },
  hotel: { wall: [159, 141, 65], floor: [100, 91, 52], ceil: [146, 141, 101], fog: [20, 22, 14], light: [255, 244, 179], range: 13 },
  return: { wall: [126, 128, 115], floor: [82, 72, 59], ceil: [134, 139, 128], fog: [18, 26, 27], light: [198, 226, 225], range: 13 },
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
    this.models = new Hotel3D.Layer();
    this.heading = new Hotel3D.Heading();
    this.textures = new Map();
    this.fov = 1.27;
    this.eye = 1.23;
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
    const horizon = h * .435 + bounce;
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
    this.models.begin(c, player, this.focal, horizon, this.eye, this.depth, palette, illumination, time, reducedMotion);
    for (const o of objects) {
      if (o.active === false) continue;
      if (o.type === 'entity') {
        const heading = o.id === 'listener' ? this.heading.track(o, time, reducedMotion) : {yaw:Math.PI};
        this.models.draw({...o, ...heading, scale:2.20, shadow:[.72,.46]});
      } else {
        this.models.draw(o);
      }
    }
    this.models.end();
    // Soft local light produces a central, almost imperceptible pool of visibility.
    const pool = c.createRadialGradient(w * .5, h * .54, 0, w * .5, h * .54, w * .5);
    pool.addColorStop(0, 'rgba(243,229,169,.035)'); pool.addColorStop(1, 'rgba(243,229,169,0)');
    c.fillStyle = pool; c.fillRect(0, 0, w, h);
    c.fillStyle = this.vignette; c.fillRect(0, 0, w, h);
    // Stable scan grain avoids distracting full-screen flicker.
    c.fillStyle = 'rgba(0,0,0,.018)';
    for (let y = 1; y < h; y += 3) c.fillRect(0, y, w, 1);
  }
}
