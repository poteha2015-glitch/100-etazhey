// Local coordinates are X right, Y up, Z towards the front of the model.
// No asset requests or WebGL context required, including when opening index.html locally.
(() => {
  'use strict';
  const api = globalThis.Hotel3D = {};
  const cache = new Map();
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = ([x, y, z], [a, b, c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
  const unit = a => {
    const n = Math.hypot(...a);
    return n < 1e-10 ? null : a.map(x => x / n);
  };
  const circle = (n, fn) => Array.from({length: n}, (_, i) => {
    const a = i * 2 * Math.PI / n;
    return fn(Math.cos(a), Math.sin(a));
  });

  // Tiny enamel lettering. Each digit specifies one row of three pixels.
  const glyphs = {
    0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'64757',7:'71122',8:'75757',9:'75713',
    'А':'25755','Б':'74657','В':'65656','Г':'74444','Д':'25557','Е':'74747','Ж':'55255','З':'71217',
    'И':'55775','Й':'25775','К':'55655','Л':'35555','М':'57755','Н':'55755','О':'75557','П':'75555',
    'Р':'75744','С':'74447','Т':'72222','У':'55224','Ф':'27572','Х':'55255','Ц':'55573','Ч':'55711',
    'Ш':'55557','Щ':'55573','Ы':'54557','Ь':'44657','Э':'71317','Ю':'55755','Я':'75735',
    '-':'00700','•':'00200',':':'02020','.':'00002','!':'22202'
  };

  function part(name, pivot) {
    return { name, pivot, vertices: new Map(), positions: [], indices: [], colors: [], glow: [], normals: [] };
  }
  class Mesh {
    constructor() {
      this.current = part('body', [0,0,0]);
      this.parts = [this.current];
    }
    group(name, pivot, fn) {
      const parent = this.current;
      this.current = part(name, pivot);
      this.parts.push(this.current);
      fn();
      this.current = parent;
    }
    face(points, color, glow = 0) {
      const p = this.current;
      const rgb = parseInt(color.slice(1), 16);
      const ids = points.map(v => {
        const key = v.join(',');
        if (!p.vertices.has(key)) {
          p.vertices.set(key, p.positions.length / 3);
          p.positions.push(...v);
        }
        return p.vertices.get(key);
      });
      for (let i = 2; i < ids.length; ++i) {
        const n = unit(cross(sub(points[i-1], points[0]), sub(points[i], points[0])));
        if (!n) continue;
        p.indices.push(ids[0], ids[i-1], ids[i]);
        p.colors.push(rgb);
        p.glow.push(glow);
        p.normals.push(...n);
      }
    }
    box([x,y,z], [w,h,d], color, glow = 0) {
      const a = w/2, b = h/2, c = d/2;
      const v = [[-a,-b], [a,-b], [a,b], [-a,b]];
      this.loft([-c,c].map(dz => v.map(([dx,dy]) => [x+dx,y+dy,z+dz])), color, glow);
    }
    // Rings wind counterclockwise as seen from the final cap.
    loft(rings, color, glow = 0) {
      this.face([...rings[0]].reverse(), color, glow);
      for (let i = 1; i < rings.length; ++i) {
        const a = rings[i-1], b = rings[i];
        for (let j = 0; j < a.length; ++j) {
          const k = (j+1) % a.length;
          this.face([a[j],a[k],b[k],b[j]], color, glow);
        }
      }
      this.face(rings.at(-1), color, glow);
    }
    lathe(profile, color, sides = 10, glow = 0) {
      this.loft(profile.map(([y,rx,rz=rx,x=0,z=0]) =>
        circle(sides, (c,s) => [x+c*rx, y, z-s*rz])), color, glow);
    }
    ellipsoid([x,y,z], [a,b,c], color, sides = 8, rings = 5, glow = 0) {
      const profile = [];
      for (let i = 0; i <= rings; ++i) {
        const t = Math.PI * i / rings, r = i === rings ? 0 : Math.sin(t);
        profile.push([y-b*Math.cos(t), a*r, c*r, x, z]);
      }
      this.lathe(profile, color, sides, glow);
    }
    tube(path, radius, color, sides = 7, glow = 0) {
      let u;
      const rings = path.map((p, i) => {
        const a = path[i-1] || p, b = path[i+1] || p;
        const axis = unit(sub(b, a)) || unit(sub(p, a)) || [0,1,0];
        // Transport the previous axis around elbows to keep narrow strips untwisted.
        const v = (u && unit(cross(axis, u))) || unit(cross(axis, Math.abs(axis[0]) < .9 ? [1,0,0] : [0,1,0]));
        u = cross(v, axis);
        const r = Array.isArray(radius) ? radius[i] : radius;
        return circle(sides, (c,s) => p.map((x,j) => x + r*(u[j]*c+v[j]*s)));
      });
      this.loft(rings, color, glow);
    }
    text(str, [x,y,z], height, color, glow = 0) {
      const px = height / 5;
      const letters = [...str];
      letters.forEach((letter, i) => {
        const rows = glyphs[letter];
        if (!rows) return;
        for (let r = 0; r < 5; r++) {
          const top = y + (2.5-r)*px;
          for (let j = 0; j < 3; j++) {
            if (!(rows[r] & (4 >> j))) continue;
            const left = x + (4*i+j+.5-letters.length*2)*px;
            while (j < 2 && (rows[r] & (2 >> j))) ++j;
            const right = x + (4*i+j+1.5-letters.length*2)*px;
            this.face([[left,top-px,z],[right,top-px,z],[right,top,z],[left,top,z]], color, glow);
          }
        }
      });
    }
    finish() {
      let radius = 0;
      const parts = this.parts.filter(p => p.indices.length);
      for (const p of parts) {
        delete p.vertices;
        p.positions = new Float32Array(p.positions);
        p.indices = new Uint16Array(p.indices);
        p.normals = new Float32Array(p.normals);
        p.colors = new Uint32Array(p.colors);
        p.glow = new Float32Array(p.glow);
        for (let i=0; i<p.positions.length; i+=3)
          radius = Math.max(radius, Math.hypot(p.positions[i], p.positions[i+2]));
      }
      return { parts, radius };
    }
  }

  api.model = (type, variant = '') => {
    const key = type + ':' + variant;
    if (cache.has(key)) return cache.get(key);
    const mesh = new Mesh();
    if (type === 'shadow' || type === 'entity') api.shadows(mesh, Number(variant));
    else (api.props[type] || api.furniture?.[type] || api.clues?.[type])(mesh, variant);
    const result = mesh.finish();
    // Floor number plates change every level. Bound the cache during long runs.
    if (cache.size >= 36) cache.delete(cache.keys().next().value);
    cache.set(key, result);
    return result;
  };
})();
