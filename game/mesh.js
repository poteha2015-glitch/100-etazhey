// Orthographic 3D mesh renderer for the hotel's Canvas 2D compositor.
// Coordinates are in hundredths of a model's height, +Y up, +Z forward.
// A shared depth buffer resolves overlapping limbs without a WebGL dependency.
const Mesh = (() => {
  const tau = 2 * Math.PI;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const length = (v) => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  const unit = (v) => {
    const l = length(v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const circles = new Map();
  function circle(count) {
    if (!circles.has(count))
      circles.set(
        count,
        Array.from({ length: count }, (_, i) => [Math.cos((tau * i) / count), Math.sin((tau * i) / count)]),
      );
    return circles.get(count);
  }

  function surface(height) {
    const canvas = document.createElement('canvas');
    const scale = height / 100,
      w = (canvas.width = Math.ceil(154 * scale)),
      h = (canvas.height = Math.ceil(114 * scale));
    const ctx = canvas.getContext('2d'),
      frame = ctx.createImageData(w, h),
      data = frame.data;
    const depth = new Float32Array(w * h);

    // Interpolate depth and vertex illumination across a triangle, sampling pixel centres.
    function triangle(a, b, c) {
      const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))),
        x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]))),
        y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))),
        y1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1])));
      if (x0 > x1 || y0 > y1) return;
      const bx = b[0] - a[0],
        by = b[1] - a[1],
        cx = c[0] - a[0],
        cy = c[1] - a[1];
      const det = bx * cy - cx * by;
      if (Math.abs(det) < 0.00001) return;
      const dx = cy / det,
        dy = -cx / det,
        ex = -by / det,
        ey = bx / det;
      const texture = a[8];
      const bz = b[2] - a[2],
        cz = c[2] - a[2];
      for (let y = y0; y <= y1; y++) {
        let f = (x0 - a[0]) * dx + (y - a[1]) * dy,
          g = (x0 - a[0]) * ex + (y - a[1]) * ey;
        for (let x = x0, i = y * w + x0; x <= x1; x++, i++, f += dx, g += ex) {
          if (f < -0.00001 || g < -0.00001 || f + g > 1.00001) continue;
          const z = a[2] + f * bz + g * cz;
          if (z <= depth[i]) continue;
          depth[i] = z;
          const j = i * 4,
            t = 1 - f - g;
          data[j] = a[3] * t + b[3] * f + c[3] * g;
          data[j + 1] = a[4] * t + b[4] * f + c[4] * g;
          data[j + 2] = a[5] * t + b[5] * f + c[5] * g;
          // Orthographic projection makes linear interpolation of UVs exact.
          if (texture) {
            const u = Math.round(a[6] * t + b[6] * f + c[6] * g),
              v = Math.round(a[7] * t + b[7] * f + c[7] * g);
            if (u >= 0 && u < texture.width && v >= 0 && v < texture.height) {
              const k = 4 * (u + v * texture.width),
                pixels = texture.data;
              const alpha = pixels[k + 3] / 255;
              const brightness = (a[9] * t + b[9] * f + c[9] * g) * alpha;
              for (let channel = 0; channel < 3; channel++)
                data[j + channel] = data[j + channel] * (1 - 0.72 * alpha) + pixels[k + channel] * brightness;
            }
          }
          data[j + 3] = 255;
        }
      }
    }

    let sin, cos, tilt, up, detail;
    const lights = [];
    function begin(yaw, low) {
      sin = Math.sin(yaw);
      cos = Math.cos(yaw);
      tilt = 0.103;
      up = Math.sqrt(1 - tilt * tilt);
      detail = !low;
      lights.length = 0;
      data.fill(0);
      depth.fill(-Infinity);
    }
    function project(x, y, z) {
      const front = cos * z - sin * x;
      return [
        w / 2 + scale * (cos * x + sin * z),
        h / 2 - scale * ((y - 50) * up - front * tilt),
        front * up + (y - 50) * tilt,
      ];
    }
    // Warm tungsten key, cool steel rim, amber reflected edge.
    // Material is [red, green, blue, specular strength], negative for emissive surfaces.
    function vertex(x, y, z, nx, ny, nz, mat, ridge = 1) {
      const v = project(x, y, z);
      if (mat[3] < 0) {
        v.push(mat[0], mat[1], mat[2]);
        return v;
      }
      const xx = cos * nx + sin * nz,
        zz = cos * nz - sin * nx;
      const yy = up * ny - tilt * zz,
        front = up * zz + tilt * ny;
      const key = Math.max(0, -0.48 * xx + 0.72 * yy + 0.5 * front);
      const rim = Math.max(0, 0.84 * xx + 0.31 * yy - 0.45 * front);
      const blue = Math.max(0, -0.74 * xx + 0.53 * yy - 0.41 * front);
      const gleam = Math.max(0, -0.28 * xx + 0.42 * yy + 0.862 * front);
      const shine = mat[3] * (124 * Math.pow(gleam, 24) + 34 * Math.pow(gleam, 6));
      const edge = mat[3] * Math.pow(1 - Math.abs(front), 3) * 34;
      const brass = rim * rim * (30 + mat[3] * 125);
      const cold = blue * blue * (50 + mat[3] * 147);
      const light = (0.39 + 0.72 * key + 0.14 * Math.max(front, 0)) * ridge;
      v.push(
        mat[0] * light + shine + brass + cold * 0.48 + edge,
        mat[1] * light + shine * 0.94 + brass * 0.54 + cold * 0.76 + edge,
        mat[2] * light + shine * 0.87 + brass * 0.25 + cold + edge * 1.12,
      );
      return v;
    }
    function stitch(last, row) {
      if (!last) return;
      for (let i = 0, j = row.length - 1; i < row.length; j = i++) {
        triangle(last[j], last[i], row[i]);
        triangle(row[i], row[j], last[j]);
      }
    }
    // Sweep rings along a joint chain. Transporting the frame prevents twists at elbows.
    // Point layout: [x,y,z,radius,optional second radius].
    function tube(path, mat, sides = 8, flat = 1, axis) {
      const rings = circle(detail ? sides : Math.max(5, Math.round(sides * 0.7)));
      let last,
        u = axis || [1, 0, 0];
      for (let i = 0; i < path.length; i++) {
        const a = path[Math.max(0, i - 1)],
          b = path[Math.min(i + 1, path.length - 1)];
        const [x, y, z, r, s = r * flat] = path[i];
        const diff = sub(b, a),
          n = unit(diff);
        let v = cross(n, u);
        if (length(v) < 0.05) v = cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]);
        v = unit(v);
        u = cross(v, n);
        const slope = (a[3] - b[3]) / Math.max(0.001, length(diff));
        const row = [];
        for (const [co, si] of rings) {
          const dx = co * r,
            dy = si * s;
          const sx = co * (s || 1),
            sy = si * (r || 1);
          const m = unit([sx * u[0] + sy * v[0], sx * u[1] + sy * v[1], sx * u[2] + sy * v[2]]);
          const inv = 1 / Math.sqrt(1 + slope * slope);
          row.push(
            vertex(
              x + dx * u[0] + dy * v[0],
              y + dx * u[1] + dy * v[1],
              z + dx * u[2] + dy * v[2],
              (m[0] + n[0] * slope) * inv,
              (m[1] + n[1] * slope) * inv,
              (m[2] + n[2] * slope) * inv,
              mat,
            ),
          );
        }
        stitch(last, row);
        last = row;
      }
    }
    function oval(p, radii, mat, sides = 10) {
      const [x, y, z] = p,
        [rx, ry, rz] = radii;
      const count = detail ? sides : Math.max(6, Math.round(sides * 0.7));
      const n = Math.ceil(count * 0.61);
      let last;
      for (let j = 0; j <= n; j++) {
        const a = Math.PI * (j / n - 0.5),
          s = Math.sin(a),
          r = Math.cos(a);
        const row = [];
        for (const [co, si] of circle(count)) {
          const normal = unit([(co * r) / rx, s / ry, (si * r) / rz]);
          row.push(vertex(x + rx * co * r, y + ry * s, z + rz * si * r, ...normal, mat));
        }
        stitch(last, row);
        last = row;
      }
    }
    // Closed cross-sections with fixed texture coordinates. Recalculate normals
    // after the joints move so the specular highlights follow each bend.
    function loft(rings, mat, texture) {
      let last;
      for (let j = 0; j < rings.length; j++) {
        const ring = rings[j],
          n = ring.length;
        const previous = rings[Math.max(0, j - 1)],
          next = rings[Math.min(rings.length - 1, j + 1)];
        const row = ring.map((p, i) => {
          const tangent = sub(next[i], previous[i]);
          const round = sub(ring[(i + 1) % n], ring[(i + n - 1) % n]);
          let normal = unit(cross(round, tangent));
          const radial = sub(p, ring[(i + (n >> 1)) % n]);
          if (normal[0] * radial[0] + normal[1] * radial[1] + normal[2] * radial[2] < 0)
            normal = normal.map((v) => -v);
          const v = vertex(p[0], p[1], p[2], ...normal, mat);
          if (texture)
            v.push(
              p[3],
              p[4],
              texture,
              0.75 + 0.23 * normal[1] + 0.3 * Math.max(0, cos * normal[2] - sin * normal[0]),
            );
          return v;
        });
        stitch(last, row);
        last = row;
      }
    }
    function eye(p, radii, color) {
      oval(p, radii, color, 10);
      lights.push([project(...p), Math.max(...radii), color]);
    }
    function finish(target, x, footY, displayHeight) {
      ctx.putImageData(frame, 0, 0);
      for (const [[px, py, z], r, color] of lights) {
        const index = Math.round(py) * w + Math.round(px);
        if (depth[index] > z + r * 1.4) continue;
        const radius = Math.max(4, scale * r * 3.3);
        const light = ctx.createRadialGradient(px, py, 0, px, py, radius);
        const tint =
          color[0] > 230 && color[2] > 150
            ? '255,225,171'
            : color[2] > 150
              ? '155,231,255'
              : color[1] < 80
                ? '255,23,56'
                : '255,108,14';
        light.addColorStop(0, 'rgba(255,251,197,.95)');
        light.addColorStop(0.24, 'rgba(' + tint + ',.65)');
        light.addColorStop(1, 'rgba(' + tint + ',0)');
        ctx.fillStyle = light;
        ctx.fillRect(px - radius, py - radius, 2 * radius, 2 * radius);
      }
      const k = displayHeight / height;
      target.drawImage(canvas, x - (w * k) / 2, footY - (h * k) / 2 - displayHeight / 2, w * k, h * k);
    }
    return {
      begin,
      tube,
      oval,
      eye,
      loft,
      get detail() {
        return detail;
      },
      finish,
    };
  }

  const buffers = new Map();
  function acquire(height, yaw) {
    const size = height <= 65 ? 96 : height <= 142 ? 176 : height <= 300 ? 320 : 480;
    if (!buffers.has(size)) buffers.set(size, surface(size));
    const mesh = buffers.get(size);
    mesh.begin(yaw, height < 135);
    return mesh;
  }
  return { acquire };
})();
