// The outlines and texture coordinates are authored against the bestiary paintings.
// 1 and 2 are left-facing profiles. 4 and the First Shadow are front elevations.
// Each point is [u, v, depth] in source pixels, with depth toward the viewer.
const ShadowModels = (() => {
  const { cos, sin, PI } = Math,
    tau = 2 * PI;
  const sides = [-1, 1];
  const hide = [24, 19, 21, 0.31],
    steel = [63, 61, 65, 0.78],
    dark = [38, 32, 34, 0.48],
    bronze = [93, 70, 53, 0.72],
    edge = [123, 110, 98, 0.86],
    black = [9, 7, 10, 0.08],
    amber = [255, 116, 14, -1],
    ice = [172, 229, 255, -1];
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const local = (u, v, d) => [u, v, d];
  const textures = new WeakMap();
  function texture(atlas) {
    if (!atlas?.naturalWidth) return null;
    if (!textures.has(atlas)) {
      try {
        const c = document.createElement('canvas');
        c.width = atlas.naturalWidth;
        c.height = atlas.naturalHeight;
        const ctx = c.getContext('2d');
        ctx.drawImage(atlas, 0, 0);
        textures.set(atlas, ctx.getImageData(0, 0, c.width, c.height));
      } catch {
        // Local file URLs may disallow reading the atlas. Keep the shaded geometry.
        textures.set(atlas, null);
      }
    }
    return textures.get(atlas);
  }

  function sculpt({ mesh, still, travel }, { atlas, clock }, cx, ground, scale, profile = false) {
    const { loft, tube, oval, eye, detail } = mesh,
      tex = texture(atlas);
    const wave = still ? 0 : (clock ?? travel) * 2.1 + travel * 0.65;
    const pulse = (phase = 0, speed = 1) => (still ? 0 : sin(wave * speed + phase));
    const xyz = (u, v, d) =>
      profile
        ? [d / scale, (ground - v) / scale, (cx - u) / scale]
        : [(u - cx) / scale, (ground - v) / scale, d / scale];
    const point = (frame, u, v, d) => xyz(...frame(u, v, d));
    const vertex = (frame, u, v, d) => [...point(frame, u, v, d), u, v];
    // Sweep an elliptical cross-section along a bone. Its major axis follows the
    // drawing and its minor axis follows the depth and slope of the spine.
    function sweep(path, frame = local, mat = steel, count = 10) {
      const n = detail ? count : Math.max(5, Math.round(count * 0.55));
      const rings = path.map(([u, v, d, r, w = r], i) => {
        const a = path[Math.max(0, i - 1)],
          b = path[Math.min(i + 1, path.length - 1)];
        const du = b[0] - a[0],
          dv = b[1] - a[1],
          dd = b[2] - a[2];
        const len = Math.hypot(du, dv) || 1,
          full = Math.hypot(len, dd);
        const nx = dv / len,
          ny = -du / len,
          tilt = dd / full;
        return Array.from({ length: n }, (_, k) => {
          const angle = (tau * k) / n,
            x = r * cos(angle),
            z = w * sin(angle);
          return vertex(frame, u + nx * x + ny * z * tilt, v + ny * x - nx * z * tilt, d + (z * len) / full);
        });
      });
      loft(rings, mat, tex);
    }
    function wire(path, frame = local, mat = bronze, thickness = 1) {
      tube(
        path.map(([x, y, d, r = 1]) => [...point(frame, x, y, d), (thickness * r) / scale]),
        mat,
        6,
      );
    }
    // A forged plate has a ridged outer face, a bevel along the rim and a back.
    function plate(outline, apex, frame = local, mat = steel, thickness = 16, trim = 0) {
      const rim = outline.map((p) => vertex(frame, ...p));
      const tip = vertex(frame, ...apex);
      const inner = vertex(frame, apex[0], apex[1], apex[2] - thickness);
      const bevel = detail ? outline.map((p) => vertex(frame, ...mix(p, apex, 0.13))) : null;
      loft([rim.map(() => inner), rim, bevel, rim.map(() => tip)].filter(Boolean), mat, tex);
      if (trim && detail) wire([...outline, outline[0]], frame, edge, trim);
    }
    function orb(frame, p, sizes, mat, lit = false) {
      const [rx, ry, rz] = sizes.map((s) => s / scale);
      (lit ? eye : oval)(point(frame, ...p), profile ? [rz, ry, rx] : [rx, ry, rz], mat);
    }
    // The front and back of a profile painting have very little source area.
    // Unwrap a strip of armour across these ridges instead of stretching edge pixels.
    function ridge(rows, frame, mat = steel) {
      const cross = [
        [0, -1],
        [0.72, -0.44],
        [1, 0],
        [0.72, 0.44],
        [0, 1],
        [-0.72, 0.44],
        [-1, 0],
        [-0.72, -0.44],
      ];
      loft(
        rows.map(([x, y, r, w, u, v, width, z = 0]) =>
          cross.map(([a, b]) => [...point(frame, x + b * w, y, z + a * r), u + a * width, v]),
        ),
        mat,
        tex,
      );
    }
    return { pulse, sweep, plate, orb, wire, ridge, vertex, point, detail, tex };
  }

  // №1. A pair of wide, split scythes supports the twisting trunk. The two
  // tines of each foot share the same ankle, including during ground contact.
  function reaper(rig, style) {
    const { step, sway, bob } = rig;
    const { pulse, sweep, plate, wire, orb, ridge, detail } = sculpt(rig, style, 300, 617, 6.32, true);
    const nod = 0.067 * pulse() + 0.048 * sway,
      turn = 0.115 * pulse(-0.55, 0.65);
    const spine = (u, v, d) => {
      const f = clamp((472 - v) / 242);
      return [
        u + 11 * pulse(0.2) * f + 7 * sway * f,
        v - 11 * bob - 5 * f * pulse(),
        d + 9 * sway * (1 - 2 * f),
      ];
    };
    const skull = (u, v, d) => {
      const x = u - 305,
        y = v - 232;
      const a = x * cos(nod) - y * sin(nod);
      return spine(
        305 + a * cos(turn) + d * sin(turn),
        232 + x * sin(nod) + y * cos(nod),
        d * cos(turn) - a * sin(turn),
      );
    };
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 9);
      const foot = (u, v, d) => [u - 6.32 * f.z, v - 6.32 * f.y, s * (97 + d + 0.27 * Math.abs(u - 292))];
      const joint = (u, v, d) => {
        const t = clamp((v - 435) / 75);
        return mix(spine(u, v, s * (21 + d)), foot(u, v, d), t);
      };
      sweep(
        [
          [312, 431, 0, 21, 24],
          [291, 464, 0, 36, 32],
          [289, 491, 0, 32, 30],
          [305, 516, 0, 16, 19],
          [313, 525, 0, 0],
        ],
        joint,
        hide,
      );
      sweep(
        [
          [319, 482, 0, 0],
          [283, 485, 0, 35, 29],
          [233, 505, 6, 36, 27],
          [175, 544, 20, 24, 17],
          [136, 580, 26, 10, 9],
          [116, 617, 30, 0],
        ],
        foot,
        steel,
      );
      sweep(
        [
          [262, 480, 0, 0],
          [311, 507, 0, 23, 26],
          [367, 513, 10, 24, 21],
          [426, 546, 18, 19, 16],
          [452, 582, 21, 11],
          [461, 617, 26, 0],
        ],
        foot,
        bronze,
      );
      plate(
        [
          [170, 556, 27],
          [237, 483, 25],
          [287, 451, 7],
          [291, 480, 25],
          [325, 520, 22],
          [262, 489, 29],
          [218, 519, 33],
        ],
        [261, 480, 45],
        foot,
        steel,
        47,
        1.3,
      );
      wire(
        [
          [116, 617, 30, 0],
          [139, 579, 36],
          [179, 544, 44],
          [222, 509, 40],
          [282, 470, 30, 0],
        ],
        foot,
        edge,
        2.1,
      );
      wire(
        [
          [300, 511, 24, 0],
          [364, 507, 32],
          [422, 535, 38],
          [449, 573, 35],
          [461, 617, 26, 0],
        ],
        foot,
        bronze,
        2.4,
      );
    }
    sweep(
      [
        [301, 523, 0, 0],
        [289, 477, 0, 36, 48],
        [316, 419, 0, 33, 55],
        [350, 340, 0, 43, 59],
        [345, 279, 0, 54, 68],
        [300, 220, 0, 55, 72],
        [275, 189, 0, 0],
      ],
      spine,
      hide,
      16,
    );
    for (const s of sides) {
      const flank = (u, v, d) => spine(u, v, s * d);
      const face = (u, v, d) => skull(u, v, s * d);
      sweep(
        [
          [251, 489, 32, 0],
          [301, 431, 47, 17, 14],
          [346, 363, 54, 14, 13],
          [351, 296, 63, 22, 18],
          [313, 247, 57, 15],
          [265, 229, 30, 0],
        ],
        flank,
        dark,
      );
      for (let j = 0; j < 3; j++) {
        wire(
          [
            [292 + j * 12, 475, 42, 0],
            [282 + j * 13, 444, 47],
            [312 + j * 16, 394, 57],
            [332 + j * 16, 336, 60],
            [331 + j * 15, 283, 66],
            [290 + j * 12, 225, 57, 0],
          ],
          flank,
          j === 1 ? bronze : dark,
          4,
        );
      }
      plate(
        [
          [230, 454, 16],
          [307, 410, 36],
          [346, 333, 51],
          [336, 395, 59],
          [284, 466, 52],
          [286, 433, 46],
        ],
        [310, 416, 71],
        flank,
        dark,
        48,
        1,
      );
      plate(
        [
          [271, 231, 51],
          [324, 220, 39],
          [376, 263, 48],
          [391, 315, 38],
          [367, 302, 61],
          [355, 369, 57],
          [328, 295, 54],
        ],
        [356, 292, 85],
        flank,
        steel,
        56,
        1.5,
      );
      sweep(
        [
          [315, 216, 36, 22],
          [314, 251, 62, 18],
          [310, 289, 68, 14],
          [281, 348, 66, 0],
        ],
        flank,
        steel,
      );
      sweep(
        [
          [301, 214, 44, 12],
          [355, 234, 64, 16],
          [393, 277, 59, 9],
          [405, 328, 52, 0],
        ],
        flank,
        bronze,
      );
      sweep(
        [
          [226, 297, 7, 0],
          [240, 232, 44, 16, 18],
          [264, 167, 59, 24, 23],
          [286, 96, 66, 14, 13],
          [322, 38, 77, 6],
          [373, 0, 84, 0],
        ],
        face,
        steel,
      );
      sweep(
        [
          [232, 259, 35, 0],
          [282, 173, 68, 19],
          [309, 109, 91, 16],
          [348, 65, 112, 10],
          [396, 30, 139, 0],
        ],
        face,
        bronze,
      );
      sweep(
        [
          [234, 251, 23, 0],
          [289, 187, 59, 24, 29],
          [350, 119, 76, 23, 21],
          [407, 62, 97, 15],
          [468, 28, 111, 8],
          [528, 23, 122, 0],
        ],
        face,
        steel,
        12,
      );
      sweep(
        [
          [251, 237, 53, 0],
          [317, 174, 79, 18, 24],
          [386, 125, 94, 17, 16],
          [463, 104, 121, 7],
          [531, 127, 144, 0],
        ],
        face,
        dark,
      );
      plate(
        [
          [234, 290, 11],
          [250, 218, 49],
          [302, 169, 73],
          [383, 90, 90],
          [338, 160, 91],
          [292, 199, 83],
          [264, 211, 79],
        ],
        [268, 201, 101],
        face,
        steel,
        52,
        1.2,
      );
      sweep(
        [
          [239, 252, 31, 9],
          [267, 222, 72, 16],
          [308, 204, 86, 10],
          [362, 196, 114, 6],
          [418, 220, 154, 0],
        ],
        face,
        steel,
      );
      // The forward-facing socket is exposed between the two swept brow ridges.
      orb(face, [256, 226, 66], [19, 12, 12], black);
      orb(face, [248, 224, 76], [7.7, 4.3, 6.1], ice, true);
      if (detail)
        wire(
          [
            [233, 249, 50, 0],
            [252, 212, 87],
            [303, 160, 97],
            [369, 107, 99, 0],
          ],
          face,
          edge,
          1.6,
        );
    }
    sweep(
      [
        [348, 203, 0, 0],
        [311, 201, 0, 43, 59],
        [281, 191, 0, 55, 67],
        [240, 202, 0, 27, 42],
        [219, 215, 0, 0],
      ],
      skull,
      hide,
      12,
    );
    sweep(
      [
        [252, 96, 0, 0],
        [222, 150, 0, 9, 13],
        [207, 204, 0, 14, 17],
        [202, 258, 0, 9, 11],
        [204, 333, 0, 0],
      ],
      skull,
      steel,
    );
    sweep(
      [
        [277, 186, 0, 30, 40],
        [235, 204, 0, 24, 33],
        [227, 253, 0, 13, 16],
        [232, 299, 0, 0],
      ],
      skull,
      dark,
    );
    ridge(
      [
        [262, 208, 0, 0, 311, 209, 0],
        [273, 242, 58, 27, 321, 242, 32],
        [304, 285, 70, 25, 332, 289, 41],
        [302, 347, 64, 18, 347, 350, 28],
        [277, 416, 54, 18, 318, 415, 22],
        [265, 474, 49, 22, 282, 468, 32],
        [288, 517, 0, 0, 284, 499, 0],
      ],
      spine,
      dark,
    );
    ridge(
      [
        [331, 201, 0, 0, 295, 210, 0],
        [357, 244, 71, 26, 336, 259, 34],
        [383, 305, 72, 23, 342, 315, 38],
        [377, 352, 67, 22, 337, 357, 27],
        [345, 418, 47, 17, 313, 413, 19],
        [330, 465, 52, 22, 292, 468, 29],
        [326, 510, 0, 0, 306, 492, 0],
      ],
      spine,
      dark,
    );
    for (const s of sides) {
      const row = (x, y, r, w, u, v, width, z) => [x, y, r, w, u, v, width, z * s];
      for (const [x, y, dir] of [
        [292, 244, -1],
        [309, 304, -1],
        [292, 367, -1],
        [363, 245, 1],
        [373, 312, 1],
        [347, 376, 1],
      ]) {
        const root = dir < 0 ? x - 4 : x + 6;
        ridge(
          [
            row(x, y - 17, 0, 0, 317, 242, 0, 66),
            row(root, y, 17, 11, 328, 256, 14, 54),
            row(root + dir * 16, y + 25, 20, 13, 339, 282, 19, 32),
            row(root + dir * 21, y + 53, 12, 10, 351, 306, 12, 15),
            row(root + dir * 26, y + 80, 0, 0, 358, 337, 0, 8),
          ],
          spine,
          dir < 0 ? dark : steel,
        );
      }
    }
    ridge(
      [
        [320, 70, 0, 0, 329, 75, 0],
        [297, 121, 13, 18, 297, 121, 8],
        [281, 171, 32, 31, 266, 171, 16],
        [284, 220, 43, 23, 254, 214, 11],
        [282, 267, 0, 0, 244, 239, 0],
      ],
      skull,
      steel,
    );
    ridge(
      [
        [307, 130, 0, 0, 307, 142, 0],
        [339, 178, 34, 32, 308, 195, 31],
        [352, 226, 65, 41, 335, 243, 22],
        [381, 285, 37, 29, 359, 280, 19],
        [403, 340, 0, 0, 369, 304, 0],
      ],
      skull,
      dark,
    );
    for (const s of sides)
      wire(
        [
          [201, 331, 0, 0],
          [199, 253, 9 * s],
          [208, 197, 17 * s],
          [254, 181, 31 * s, 0],
        ],
        skull,
        edge,
        2,
      );
  }
  // Fluted arrowhead with a raised keel on both faces. The shaft ends at its socket.
  function dart({ plate, wire }, frame, x, y, z, dx, dy, width) {
    const len = Math.hypot(dx, dy);
    const p = (a, b, h = 0) => [
      x + a * dx - (b * width * dy) / len,
      y + a * dy + (b * width * dx) / len,
      z + h * width,
    ];
    const rim = [p(-0.22, -1), p(0.05, 0), p(-0.22, 1), p(0.46, 0.45), p(1, 0), p(0.46, -0.45)];
    plate(rim, p(0.21, 0, 0.5), frame, dark, width, 1.1);
    wire([p(0.03, 0, 0.28), p(0.24, 0, 0.52), p(1, 0)], frame, bronze, 1.45);
  }

  // №2. The hooked mask turns on a short neck. A secondary, slower wave travels
  // from the shoulder to the three weights at the end of the arched tail.
  function rook(rig, style) {
    const { bob, sway, step } = rig;
    const tools = sculpt(rig, style, 923, 638, 6.42, true);
    const { pulse, sweep, plate, wire, orb, ridge, detail } = tools;
    const lean = 12 * pulse(0, 0.8),
      pedal = 9 * bob;
    const body = (u, v, d) => [u + lean, v - 8 * pulse() - pedal, d + 10 * sway];
    const pitch = 0.083 * pulse(0.7) + 0.035 * sway,
      turn = 0.18 * pulse(-0.4, 0.62);
    const head = (u, v, d) => {
      const x = u - 848,
        y = v - 223,
        a = x * cos(pitch) - y * sin(pitch);
      return body(
        848 + a * cos(turn) + d * sin(turn),
        223 + x * sin(pitch) + y * cos(pitch),
        d * cos(turn) - a * sin(turn),
      );
    };
    const tail = (u, v, d) => {
      const f = clamp((u - 882) / 250),
        tip = clamp((v - 160) / 265) * f;
      const flex = pulse(-2 * f - 1.6 * tip, 0.91);
      return body(
        u + f * (24 * flex + 13 * tip * pulse(-2.2)),
        v + f * (11 * flex + 7 * tip),
        d + f * (240 + 41 * flex) + 47 * tip * pulse(-3.1, 0.78),
      );
    };
    sweep(
      [
        [867, 221, 0, 29, 44],
        [908, 183, 0, 37, 48],
        [939, 116, 0, 27, 34],
        [974, 69, 0, 24],
        [1039, 56, 0, 23],
        [1104, 77, 0, 20],
        [1140, 114, 0, 18],
        [1160, 174, 0, 14],
        [1153, 222, 0, 11],
        [1130, 270, 0, 10],
        [1136, 363, 0, 9],
      ],
      tail,
      dark,
      12,
    );
    for (const s of sides) {
      const offset = (u, v, d) => tail(u, v, s * d);
      wire(
        [
          [887, 208, 34, 2],
          [944, 119, 30, 1.6],
          [978, 67, 23],
          [1040, 52, 22],
          [1105, 81, 21],
          [1144, 120, 14],
          [1162, 179, 13],
          [1150, 223, 11],
          [1126, 274, 9],
        ],
        offset,
        bronze,
        2.4,
      );
      sweep(
        [
          [886, 219, 26, 10],
          [909, 156, 38, 12],
          [928, 108, 31, 10],
          [967, 71, 22, 6],
          [1022, 45, 17, 0],
        ],
        offset,
        steel,
      );
      sweep(
        [
          [932, 98, 11, 0],
          [943, 136, 35, 12],
          [966, 207, 36, 13],
          [969, 244, 28, 8],
          [947, 270, 23, 0],
        ],
        offset,
        dark,
      );
      sweep(
        [
          [878, 137, 19, 0],
          [917, 101, 28, 8],
          [976, 73, 24, 8],
          [1031, 61, 17, 0],
        ],
        offset,
        steel,
      );
    }
    for (const [x, y, z, dx, len, w] of [
      [1080, 338, 0, 1, 59, 23],
      [1136, 368, 0, 2, 65, 27],
      [1190, 335, 0, 2, 56, 22],
    ]) {
      const f = (x - 1133) / 55;
      sweep(
        [
          [1129, 259, 0, 9],
          [1130 + 13 * f, 280, 0, 10],
          [1134 + 46 * f, 300, 0, 8],
          [x, y + 8, z, 6],
        ],
        tail,
        dark,
        8,
      );
      dart(tools, tail, x, y, z, dx, len, w);
    }
    // A dense mantle formed from individual, overlapping hooked quills. The two
    // longest quills follow the supporting feet and separate on each stride.
    sweep(
      [
        [838, 159, 0, 0],
        [854, 224, 0, 79, 80],
        [841, 321, 0, 103, 105],
        [822, 411, 0, 85, 81],
        [853, 478, 0, 45, 48],
        [883, 532, 0, 0],
      ],
      body,
      hide,
      14,
    );
    const feathers = [
      [
        [816, 228, 41, 20],
        [805, 292, 84, 38],
        [747, 360, 107, 34],
        [699, 415, 121, 15],
        [682, 469, 119, 0],
      ],
      [
        [794, 332, 45, 35],
        [743, 401, 87, 31],
        [717, 461, 100, 21],
        [717, 534, 110, 0],
      ],
      [
        [805, 317, 65, 27],
        [781, 410, 96, 39],
        [757, 492, 92, 21],
        [784, 566, 73, 0],
      ],
      [
        [829, 352, 55, 33],
        [817, 449, 91, 36],
        [807, 518, 89, 20],
        [832, 576, 77, 0],
      ],
      [
        [849, 385, 67, 37],
        [853, 452, 88, 34],
        [890, 512, 113, 24],
        [960, 547, 133, 0],
      ],
      [
        [898, 259, 43, 35],
        [931, 336, 74, 40],
        [956, 413, 99, 29],
        [924, 484, 112, 0],
      ],
      [
        [903, 231, 53, 24],
        [950, 302, 77, 31],
        [968, 382, 80, 20],
        [983, 427, 88, 0],
      ],
    ];
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 9);
      const side = (u, v, d) => body(u, v, d * s);
      const mask = (u, v, d) => head(u, v, d * s);
      const leg = (u, v, d) => {
        const t = clamp((v - 399) / 217);
        return mix(side(u, v, d), [u - f.z * 6.42, v - f.y * 6.42 + 17, s * d], t);
      };
      sweep(
        [
          [818, 389, 39, 36],
          [834, 469, 48, 47],
          [881, 547, 56, 30],
          [943, 598, 61, 15],
          [1006, 616, 74, 0],
        ],
        leg,
        steel,
      );
      sweep(
        [
          [815, 424, 54, 24],
          [833, 497, 72, 26],
          [874, 554, 89, 16],
          [877, 602, 101, 0],
        ],
        leg,
        dark,
      );
      for (const [i, path] of feathers.entries()) {
        const flutter = (u, v, d) => {
          const a = clamp((v - path[0][1]) / 163);
          return side(
            u + a * (13 * pulse(-i * 0.65) + 11 * sway),
            v + a * 6 * pulse(i),
            d + a * (16 * pulse(i * 0.68) + 7 * s * sway),
          );
        };
        sweep(path, flutter, i % 2 ? hide : dark, 10);
        if (detail)
          wire(
            path.map(([x, y, d, r]) => [x, y, d + r, 0.025 * r]),
            flutter,
            i % 3 === 0 ? bronze : steel,
            2.1,
          );
      }
      plate(
        [
          [849, 202, 45],
          [923, 248, 81],
          [1019, 326, 113],
          [946, 311, 109],
          [912, 298, 93],
          [929, 362, 113],
          [871, 287, 100],
        ],
        [916, 274, 133],
        side,
        steel,
        67,
        1.6,
      );
      plate(
        [
          [842, 206, 62],
          [898, 235, 104],
          [953, 282, 133],
          [995, 276, 127],
          [935, 263, 112],
          [903, 275, 133],
          [895, 351, 150],
          [864, 281, 126],
        ],
        [889, 263, 157],
        side,
        dark,
        73,
        1.5,
      );
      plate(
        [
          [843, 231, 64],
          [883, 280, 104],
          [890, 350, 112],
          [866, 385, 139],
          [827, 406, 146],
          [777, 453, 154],
          [814, 374, 143],
          [858, 322, 120],
        ],
        [855, 353, 167],
        side,
        steel,
        74,
        1.6,
      );
      plate(
        [
          [813, 246, 61],
          [830, 290, 95],
          [807, 334, 126],
          [780, 364, 130],
          [754, 356, 124],
          [707, 366, 125],
          [763, 330, 109],
          [805, 290, 80],
        ],
        [795, 335, 155],
        side,
        steel,
        77,
        1.3,
      );
      sweep(
        [
          [901, 257, 93, 15],
          [924, 320, 131, 18],
          [915, 382, 145, 13],
          [901, 429, 137, 0],
        ],
        side,
        dark,
      );
      sweep(
        [
          [827, 354, 116, 18],
          [857, 399, 131, 20],
          [875, 456, 137, 12],
          [900, 495, 141, 0],
        ],
        side,
        bronze,
      );
      sweep(
        [
          [826, 215, 44, 0],
          [816, 242, 73, 28],
          [814, 295, 75, 27],
          [765, 335, 109, 0],
        ],
        side,
        hide,
      );
      // Recessed orbital band and the outer hood with a raised brow.
      sweep(
        [
          [880, 206, 0, 0],
          [834, 185, 35, 44, 57],
          [783, 197, 47, 38, 47],
          [740, 231, 30, 20, 27],
          [713, 265, 14, 0],
        ],
        mask,
        hide,
      );
      plate(
        [
          [702, 291, 6],
          [724, 215, 37],
          [727, 168, 38],
          [771, 152, 64],
          [805, 111, 12],
          [837, 142, 58],
          [875, 182, 79],
          [898, 202, 88],
          [838, 162, 100],
          [782, 182, 90],
          [734, 233, 54],
        ],
        [774, 166, 107],
        mask,
        steel,
        92,
        1.5,
      );
      plate(
        [
          [735, 242, 42],
          [772, 183, 74],
          [816, 167, 90],
          [869, 210, 97],
          [829, 199, 112],
          [809, 203, 113],
          [780, 198, 98],
        ],
        [800, 188, 121],
        mask,
        steel,
        66,
        1.6,
      );
      plate(
        [
          [708, 284, 14],
          [751, 243, 57],
          [806, 216, 94],
          [853, 211, 91],
          [817, 233, 98],
          [772, 253, 81],
          [741, 262, 60],
        ],
        [776, 236, 108],
        mask,
        dark,
        38,
        1.4,
      );
      orb(mask, [773, 212, 90], [19, 12, 16], black);
      orb(mask, [768, 211, 98], [8.1, 4.6, 7.8], amber, true);
      sweep(
        [
          [734, 211, 32, 8],
          [714, 197, 51, 9],
          [709, 217, 66, 0],
        ],
        mask,
        bronze,
      );
      sweep(
        [
          [820, 220, 67, 12],
          [801, 258, 84, 10],
          [804, 283, 88, 6],
          [790, 306, 96, 0],
        ],
        mask,
        bronze,
      );
    }
    sweep(
      [
        [866, 181, 0, 0],
        [828, 160, 0, 37, 49],
        [804, 148, 0, 37, 50],
        [768, 177, 0, 26, 53],
        [731, 215, 0, 22, 33],
        [708, 262, 0, 15, 20],
        [695, 312, 0, 10, 12],
        [694, 356, 0, 0],
      ],
      head,
      steel,
      12,
    );
    ridge(
      [
        [851, 172, 0, 0, 789, 177, 0],
        [922, 203, 44, 47, 876, 232, 34],
        [945, 237, 53, 43, 901, 256, 38],
        [957, 285, 29, 38, 914, 304, 22],
        [1001, 351, 0, 0, 915, 396, 0],
      ],
      body,
      dark,
    );
    ridge(
      [
        [818, 300, 0, 0, 843, 235, 0],
        [941, 307, 58, 39, 882, 297, 43],
        [957, 375, 64, 33, 885, 361, 47],
        [917, 429, 50, 41, 860, 430, 33],
        [921, 502, 0, 0, 871, 497, 0],
      ],
      body,
      dark,
    );
    ridge(
      [
        [816, 198, 0, 0, 828, 218, 0],
        [775, 253, 86, 33, 848, 257, 49],
        [742, 311, 91, 28, 840, 309, 64],
        [736, 366, 99, 26, 808, 362, 59],
        [760, 419, 93, 26, 814, 424, 50],
        [795, 494, 51, 13, 824, 492, 32],
        [824, 558, 0, 0, 827, 551, 0],
      ],
      body,
      hide,
    );
    for (const s of sides) {
      const row = (x, y, r, w, u, v, width, z) => [x, y, r, w, u, v, width, z * s];
      for (const [x, y, z] of [
        [769, 247, 83],
        [744, 306, 89],
        [744, 364, 82],
        [769, 431, 75],
      ]) {
        ridge(
          [
            row(x, y - 34, 0, 0, 842, 235, 0, z),
            row(x - 12, y + 5, 23, 17, 858, 278, 27, z * 0.83),
            row(x - 26, y + 44, 27, 20, 863, 339, 25, z * 0.58),
            row(x - 24, y + 80, 16, 14, 831, 382, 22, z * 0.29),
            row(x - 8, y + 119, 0, 0, 789, 427, 0, z * 0.2),
          ],
          body,
          steel,
        );
      }
      ridge(
        [
          row(898, 231, 0, 0, 905, 256, 0, 76),
          row(926, 287, 47, 36, 911, 310, 36, 55),
          row(945, 361, 42, 38, 907, 353, 29, 53),
          row(964, 429, 0, 0, 922, 415, 0, 101),
        ],
        body,
        dark,
      );
    }
    ridge(
      [
        [804, 111, 0, 2, 805, 111, 0],
        [786, 138, 39, 23, 808, 146, 27],
        [770, 162, 69, 32, 797, 166, 35],
        [743, 190, 75, 30, 774, 181, 31],
        [728, 212, 51, 23, 746, 201, 24],
        [712, 248, 0, 0, 734, 220, 0],
      ],
      head,
      steel,
    );
    ridge(
      [
        [737, 198, 0, 0, 744, 179, 0],
        [717, 227, 35, 18, 740, 211, 12],
        [700, 269, 23, 13, 712, 261, 8],
        [692, 311, 11, 7, 700, 311, 5],
        [694, 356, 0, 0, 694, 352, 0],
      ],
      head,
      bronze,
    );
    wire(
      [
        [804, 111, 0, 0],
        [768, 145, 0],
        [714, 192, 0],
        [698, 230, 0],
        [687, 269, 0],
        [685, 311, 0],
        [694, 356, 0, 0],
      ],
      head,
      edge,
      2,
    );
  }
  // №4 has two upper whips and two lower whips. Propagate rotations along
  // each chain, passing the last joint's frame to the entire fan of darts.
  const upper = [
    [958, 880, -15, 37],
    [1003, 882, -34, 24],
    [1041, 902, -48, 19],
    [1072, 925, -56, 16],
    [1109, 933, -68, 16],
    [1145, 925, -75, 16],
    [1170, 902, -83, 15],
    [1178, 872, -88, 13],
    [1170, 841, -95, 12],
    [1149, 813, -97, 11],
    [1135, 801, -99, 9],
  ];
  const lower = [
    [952, 896, 8, 27],
    [956, 952, 34, 19],
    [966, 1004, 51, 17],
    [990, 1031, 67, 16],
    [1023, 1044, 77, 14],
    [1056, 1038, 86, 12],
    [1093, 1014, 95, 11],
    [1123, 992, 99, 10],
    [1154, 984, 103, 10],
    [1180, 997, 111, 12],
    [1192, 1025, 116, 12],
    [1185, 1050, 121, 10],
    [1168, 1072, 126, 9],
  ];
  // Interpolate the curved arms once, prior to applying the joint rotations.
  function curved(path) {
    const points = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[Math.max(0, i - 1)],
        b = path[i],
        c = path[i + 1],
        d = path[Math.min(path.length - 1, i + 2)];
      points.push(
        b,
        b.map((v, k) => (9 * (v + c[k]) - a[k] - d[k]) / 16),
      );
    }
    return [...points, path.at(-1)];
  }
  const arms = [upper, lower],
    smoothArms = arms.map(curved);
  const fans = [
    [
      [1135, 785, 0, 1100, 770, -17, -8],
      [1148, 766, 1, 1161, 750, 14, -21],
      [1170, 796, 3, 1197, 804, 26, 10],
      [1104, 806, 0, 1076, 823, -25, 19],
      [1133, 823, 1, 1118, 842, -4, 23],
    ],
    [
      [1129, 1092, 1, 1091, 1103, -29, 21],
      [1143, 1084, 2, 1127, 1052, -3, -26],
      [1147, 1085, 1, 1132, 1134, -4, 26],
      [1163, 1115, 1, 1178, 1149, 15, 28],
      [1198, 1051, 1, 1213, 1077, 15, 20],
    ],
  ];
  function monarch(rig, style) {
    const tools = sculpt(rig, style, 936, 1222, 6.14);
    const { pulse, sweep, plate, orb, wire, detail } = tools;
    const { sway, bob } = rig;
    const tilt = 0.064 * pulse(),
      turn = 0.19 * pulse(1, 0.65);
    const body = (u, v, d) => [u + 8 * sway, v - 11 * pulse(-1) - 7 * bob, d];
    const head = (u, v, d) => {
      const x = u - 936,
        y = v - 854,
        a = x * cos(tilt) - y * sin(tilt);
      return body(
        936 + a * cos(turn) + d * sin(turn),
        854 + x * sin(tilt) + y * cos(tilt),
        d * cos(turn) - a * sin(turn),
      );
    };
    sweep(
      [
        [936, 808, 0, 0],
        [936, 847, 0, 42, 45],
        [936, 877, 0, 65, 58],
        [936, 917, -4, 34, 44],
        [936, 966, -8, 0],
      ],
      body,
      hide,
      14,
    );
    for (const s of sides) {
      for (const [id, path] of (detail ? smoothArms : arms).entries()) {
        const [u0, v0, d0] = path[0];
        let anchor = body(936 + s * (u0 - 936), v0, d0);
        const chain = [];
        // Rotate in two planes, with different phases on each side.
        for (let i = 0; i < path.length; i++) {
          const [u, v, d] = path[i],
            f = i / (path.length - 1);
          const phase = 1.6 * id + 1.1 * s - 3 * f;
          const bend = (id ? 0.13 : 0.16) * pulse(phase, 0.9);
          const twist = (id ? 0.27 : 0.22) * pulse(phase + 1.2, 0.83);
          const rotate = (a, b, c) => {
            const x = a * cos(bend) - b * sin(bend),
              y = a * sin(bend) + b * cos(bend);
            return [s * (x * cos(twist) - c * sin(twist)), y, c * cos(twist) + x * sin(twist)];
          };
          if (i) {
            const [a, b, c] = path[i - 1];
            const delta = rotate(u - a, v - b, d - c);
            anchor = anchor.map((value, k) => value + delta[k]);
          }
          const root = anchor;
          const frame = (x, y, z) => {
            const a = rotate(x - u, y - v, z - d);
            return [root[0] + a[0], root[1] + a[1], root[2] + a[2]];
          };
          chain.push(frame);
        }
        // Keep UVs on the rest pose. Each ring follows its own joint.
        const n = detail ? 10 : 6;
        rig.mesh.loft(
          path.map(([u, v, d, r], i) => {
            const a = path[Math.max(0, i - 1)],
              b = path[Math.min(path.length - 1, i + 1)];
            const dx = b[0] - a[0],
              dy = b[1] - a[1],
              len = Math.hypot(dx, dy);
            return Array.from({ length: n }, (_, k) => {
              const t = (tau * k) / n;
              const radius = r * (1 + 0.11 * cos(3 * t + i * (detail ? 0.26 : 0.52)));
              return tools.vertex(
                chain[i],
                u + (dy / len) * radius * cos(t),
                v - (dx / len) * radius * cos(t),
                d + radius * sin(t),
              );
            });
          }),
          dark,
          tools.tex,
        );
        if (detail) {
          // Fine spiral veins follow the joints instead of sliding across the skin.
          for (const j of [0, PI]) {
            const points = path.map(([u, v, d, r], i) => {
              const a = path[Math.max(0, i - 1)],
                b = path[Math.min(path.length - 1, i + 1)];
              const dx = b[0] - a[0],
                dy = b[1] - a[1],
                len = Math.hypot(dx, dy);
              const t = j + i * 0.315;
              return [
                ...chain[i](u + (dy / len) * r * cos(t), v - (dx / len) * r * cos(t), d + r * sin(t)),
                0.09 * r,
              ];
            });
            wire(points, local, j ? steel : bronze);
          }
        }
        const [x, y, z] = path.at(-1),
          end = chain.at(-1);
        for (const [a, b, c, u, v, dx, dy] of fans[id]) {
          const depth = z + 9 * c;
          sweep(
            [
              [x, y, z, 8],
              [a, b, depth, 6],
              [u, v, depth, 4],
            ],
            end,
            dark,
            7,
          );
          dart(tools, end, u, v, depth, dx, dy, 17);
        }
      }

      const mask = (u, v, d) => head(936 + s * (u - 936), v, d);
      const nape = (u, v, d) => body(936 + s * (u - 936), v, d);
      sweep(
        [
          [936, 885, 0, 0],
          [951, 840, 1, 32, 55],
          [954, 792, -7, 31, 42],
          [950, 748, -15, 20, 23],
          [962, 689, -34, 0],
        ],
        mask,
        hide,
      );
      sweep(
        [
          [939, 836, 3, 21],
          [962, 767, -27, 23, 26],
          [978, 708, -47, 16, 19],
          [1006, 665, -86, 8],
          [1031, 644, -123, 0],
        ],
        mask,
        steel,
        12,
      );
      sweep(
        [
          [944, 842, 5, 14],
          [980, 787, -34, 24, 32],
          [1000, 745, -71, 16],
          [1037, 704, -113, 0],
        ],
        mask,
        dark,
      );
      sweep(
        [
          [948, 829, 0, 16],
          [992, 798, -13, 15, 20],
          [1023, 784, -71, 10],
          [1040, 762, -91, 0],
        ],
        mask,
        steel,
      );
      plate(
        [
          [938, 852, 55],
          [945, 800, 39],
          [954, 759, 52],
          [978, 706, 19],
          [971, 755, 55],
          [967, 788, 62],
          [954, 817, 74],
        ],
        [954, 798, 89],
        mask,
        dark,
        49,
        1.3,
      );
      plate(
        [
          [948, 828, 72],
          [973, 783, 45],
          [993, 757, 11],
          [1019, 723, -48],
          [1000, 782, 4],
          [979, 810, 48],
        ],
        [981, 786, 68],
        mask,
        steel,
        67,
        1,
      );
      plate(
        [
          [935, 866, 88],
          [949, 829, 69],
          [989, 794, 44],
          [1033, 765, -19],
          [1011, 800, 21],
          [978, 829, 62],
          [952, 839, 79],
        ],
        [961, 824, 92],
        mask,
        steel,
        45,
        1.8,
      );
      sweep(
        [
          [947, 855, 39, 22],
          [982, 866, 30, 18],
          [1010, 877, 6, 9],
          [1048, 899, -38, 0],
        ],
        nape,
        dark,
      );
      sweep(
        [
          [942, 870, -19, 10],
          [957, 889, -54, 18],
          [972, 924, -69, 0],
        ],
        nape,
        steel,
      );
      sweep(
        [
          [953, 837, 30, 18],
          [956, 871, 31, 15],
          [944, 912, 48, 0],
        ],
        mask,
        hide,
      );
      plate(
        [
          [939, 882, 77],
          [957, 850, 73],
          [978, 841, 29],
          [968, 862, 43],
          [957, 871, 55],
          [943, 896, 69],
        ],
        [957, 863, 78],
        mask,
        steel,
        39,
        1,
      );
      // Overlapping nape guards cover the rear seam beneath the crest.
      const rear = (u, v, d) => mask(u, v + 62, -d);
      plate(
        [
          [936, 717, 70],
          [949, 745, 49],
          [985, 721, 24],
          [976, 783, 63],
          [958, 815, 84],
          [937, 837, 96],
        ],
        [954, 786, 103],
        rear,
        dark,
        63,
        1.2,
      );
      orb(mask, [952, 849, 69], [11, 7, 5], black);
      orb(mask, [952, 849, 76], [4.9, 3.1, 4.1], amber, true);
      if (detail)
        wire(
          [
            [941, 863, 82, 0],
            [951, 842, 89],
            [976, 829, 68],
            [999, 810, 48, 0],
          ],
          mask,
          bronze,
          1.8,
        );
    }
    sweep(
      [
        [937, 721, 38, 0],
        [937, 800, 60, 10, 19],
        [937, 841, 85, 9, 10],
        [936, 867, 92, 6],
        [936, 901, 98, 0],
      ],
      head,
      steel,
    );
    wire(
      [
        [936, 794, 78, 0],
        [936, 841, 95],
        [936, 867, 98],
        [936, 901, 98, 0],
      ],
      head,
      edge,
      1.25,
    );
  }
  // The First Shadow. The hood is a stack of flared shells with a high arch
  // over the eyes. Each rim is specified from the broken left tip to the right.
  const rims = [
    [
      [490, 6],
      [490, 6],
    ],
    [
      [466, 61],
      [486, 45],
      [514, 61],
    ],
    [
      [371, 148],
      [414, 127],
      [453, 112],
      [496, 84],
      [533, 88],
      [590, 113],
    ],
    [
      [355, 202],
      [421, 168],
      [492, 134],
      [558, 148],
      [652, 185],
    ],
    [
      [291, 307],
      [369, 243],
      [421, 208],
      [510, 174],
      [587, 194],
      [649, 219],
      [720, 260],
    ],
    [
      [117, 433],
      [127, 371],
      [172, 324],
      [223, 306],
      [258, 314],
      [297, 353],
      [351, 299],
      [418, 266],
      [500, 247],
      [558, 261],
      [637, 293],
      [721, 341],
      [795, 365],
      [863, 365],
      [928, 341],
      [956, 299],
    ],
  ];
  function first(rig, style) {
    const tools = sculpt(rig, style, 506, 1522, 15.65);
    const { pulse, sweep, plate, orb, wire, point, detail, tex } = tools;
    const { step, sway, bob } = rig;
    const hip = (u, v, d) => [u + 28 * sway, v - 29 * bob, d - 18];
    const torso = (u, v, d) => {
      const f = clamp((565 - v) / 285);
      return hip(u - 48 * sway * f, v + 7 * pulse() * f, d + 38 * f);
    };
    const nod = 0.07 * pulse(-0.4, 0.74) + 0.025 * bob,
      yaw = 0.2 * pulse(0.2, 0.62) + 0.062 * sway;
    const head = (u, v, d) => {
      const a = u - 505,
        b = v - 294,
        h = d * cos(nod) + b * sin(nod);
      return torso(
        505 + a * cos(yaw) + h * sin(yaw),
        294 + b * cos(nod) - d * sin(nod),
        h * cos(yaw) - a * sin(yaw),
      );
    };
    const mirror = (s, u) => 501 + s * (501 - u);
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 12.5);
      const top = hip(mirror(s, 450), 565, 0);
      const end = [mirror(s, 296), 1430 - 15.65 * f.y, 15.65 * f.z];
      const dy = end[1] - top[1],
        dz = end[2] - top[2],
        span = Math.hypot(dy, dz);
      const bend = Math.sqrt(Math.max(0, 490 ** 2 - span ** 2 / 4));
      const knee = mix(top, end, 0.5);
      knee[0] += s * 42;
      knee[1] -= (dz * bend) / span;
      knee[2] += (dy * bend) / span;
      // Bind the greaves to the thigh and shin separately, including the
      // spur on the bent knee. Keep the sole level in the contact phase.
      const leg = (u, v, d) => {
        const high = v < 1000;
        const a = high ? top : knee,
          b = high ? knee : end;
        const t = high ? (v - 565) / 435 : (v - 1000) / 430;
        const x = high ? 450 - 119 * t : 331 - 35 * t;
        const p = mix(a, b, t);
        return [p[0] + s * (x - u), p[1] - (d * (b[2] - a[2])) / 490, p[2] + (d * (b[1] - a[1])) / 490];
      };
      const foot = (u, v, d) => [end[0] + s * (296 - u), end[1] + v - 1430, end[2] + d];
      sweep(
        [
          [446, 510, 0, 0],
          [442, 569, 0, 57, 62],
          [416, 672, 0, 31, 44],
          [374, 828, 0, 35, 43],
          [366, 935, 0, 28, 34],
          [331, 1000, 0, 43, 49],
          [322, 1061, 0, 32, 41],
          [291, 1265, 0, 22, 32],
          [296, 1375, 0, 28, 35],
          [292, 1438, 0, 43, 44],
          [292, 1468, 0, 0],
        ],
        leg,
        hide,
        12,
      );
      for (const sign of sides) {
        const shin = (u, v, d) => leg(u, v, d * sign);
        plate(
          [
            [362, 653, 38],
            [383, 585, 43],
            [478, 528, 45],
            [484, 585, 46],
            [466, 677, 49],
            [444, 591, 59],
            [404, 617, 56],
          ],
          [434, 579, 85],
          shin,
          steel,
          65,
          2.4,
        );
        plate(
          [
            [312, 871, 41],
            [332, 799, 29],
            [388, 750, 39],
            [415, 687, 28],
            [394, 788, 47],
            [397, 820, 38],
            [361, 835, 58],
          ],
          [367, 802, 67],
          shin,
          steel,
          64,
          2.6,
        );
        plate(
          [
            [281, 1068, 25],
            [293, 1008, 45],
            [364, 956, 40],
            [420, 918, 28],
            [363, 1001, 45],
            [345, 1083, 39],
            [321, 1048, 50],
          ],
          [330, 1013, 79],
          shin,
          steel,
          72,
          2.2,
        );
        plate(
          [
            [263, 1282, 28],
            [298, 1225, 26],
            [313, 1313, 33],
            [329, 1362, 30],
            [302, 1413, 46],
            [292, 1333, 47],
          ],
          [289, 1290, 56],
          shin,
          dark,
          54,
          1.9,
        );
        if (detail)
          wire(
            [
              [447, 552, 39, 0],
              [401, 698, 38],
              [358, 834, 41],
              [372, 934, 28],
              [320, 1030, 39],
              [307, 1110, 39],
              [290, 1261, 33],
              [300, 1364, 45],
              [286, 1434, 38, 0],
            ],
            shin,
            bronze,
            4.2,
          );
      }
      if (detail)
        for (const d of sides) {
          // Twisted cables carry the contour across the narrow sides of the legs.
          wire(
            [
              [442, 583, 16],
              [403, 691, -29 * d],
              [334, 812, 17 * d],
              [329, 872, 0],
              [353, 938, 33 * d],
              [293, 1024, 27 * d],
              [302, 1092, -35 * d],
              [267, 1268, 20 * d],
              [289, 1388, 29 * d],
              [274, 1427, 9],
            ],
            leg,
            steel,
            6.5,
          );
          wire(
            [
              [476, 559, 14],
              [445, 693, 22 * d],
              [402, 788, -17 * d],
              [384, 855, 39 * d],
              [391, 944, -25 * d],
              [364, 1015, -12 * d],
              [338, 1119, 31 * d],
              [313, 1262, -19 * d],
              [322, 1381, 16 * d],
              [311, 1438, 9],
            ],
            leg,
            bronze,
            4.3,
          );
        }
      sweep(
        [
          [292, 1347, 0, 13],
          [294, 1400, 0, 36, 45],
          [290, 1448, 0, 41, 59],
          [291, 1484, 0, 0],
        ],
        foot,
        dark,
      );
      for (const [x, z] of [
        [121, 100],
        [261, 196],
        [432, 70],
        [240, -117],
      ]) {
        sweep(
          [
            [291, 1412, 0, 29, 30],
            [291 + (x - 291) * 0.23, 1456, z * 0.32, 26, 34],
            [291 + (x - 291) * 0.72, 1475, z * 0.76, 17, 18],
            [x, 1518, z, 0],
          ],
          foot,
          steel,
        );
      }
      plate(
        [
          [224, 1440, 60],
          [267, 1396, 42],
          [291, 1356, 31],
          [312, 1402, 35],
          [333, 1446, 47],
          [290, 1464, 73],
          [275, 1429, 68],
        ],
        [289, 1419, 90],
        foot,
        steel,
        96,
        2,
      );
      // A chain with a pendulum blade swings against the stride of each leg.
      const arm = (u, v, d) => {
        const t = clamp((v - 351) / 431),
          swing = -f.z * 11 + 45 * pulse(s * 0.7 - t);
        return torso(mirror(s, u) + s * 22 * t * pulse(-1), v - (t * swing * swing) / 900, d + t * swing);
      };
      sweep(
        [
          [398, 303, 0, 22],
          [382, 404, 0, 14],
          [360, 488, 0, 10],
          [301, 554, 0, 10],
          [279, 637, 0, 8],
          [260, 676, 0, 7],
          [274, 732, 0, 6],
        ],
        arm,
        dark,
        8,
      );
      wire(
        [
          [394, 348, 6],
          [369, 480, 9],
          [307, 555, 11],
          [285, 643, 11],
          [295, 678, 12],
          [263, 731, 5],
        ],
        arm,
        steel,
        5.2,
      );
      wire(
        [
          [274, 639, 8],
          [255, 669, 6],
          [275, 716, 4],
          [287, 736, 8],
        ],
        arm,
        edge,
        4.1,
      );
      dart(tools, arm, 271, 735, 0, 3, 56, 22);
    }
    sweep(
      [
        [505, 230, 0, 0],
        [508, 291, 0, 119, 100],
        [502, 362, 0, 72, 76],
        [488, 462, 0, 45, 63],
        [495, 518, 0, 63, 73],
        [505, 580, 0, 96, 79],
        [510, 623, 0, 0],
      ],
      torso,
      hide,
      14,
    );
    for (const s of sides) {
      const side = (u, v, d) => torso(mirror(s, u), v, d);
      sweep(
        [
          [480, 368, 12, 25],
          [500, 436, 61, 23],
          [515, 482, 58, 22],
          [495, 571, 65, 26],
          [508, 646, 63, 0],
        ],
        side,
        dark,
      );
      plate(
        [
          [405, 558, 47],
          [463, 506, 48],
          [504, 450, 67],
          [532, 487, 30],
          [490, 539, 92],
          [448, 551, 78],
        ],
        [486, 522, 114],
        side,
        steel,
        81,
        3.2,
      );
      for (const z of sides) {
        const collar = (u, v, d) => side(u, v, z * d);
        sweep(
          [
            [293, 405, 0, 0],
            [333, 344, 0, 47, 63],
            [412, 323, 0, 70, 97],
            [488, 298, 0, 49, 82],
          ],
          collar,
          dark,
        );
        sweep(
          [
            [324, 294, 43, 20],
            [409, 321, 76, 29],
            [443, 365, 76, 20],
            [421, 415, 80, 0],
          ],
          collar,
          bronze,
        );
        sweep(
          [
            [414, 309, 42, 19],
            [410, 355, 67, 26],
            [387, 402, 93, 13],
            [357, 422, 108, 0],
          ],
          collar,
          steel,
        );
        plate(
          [
            [341, 307, 74],
            [425, 286, 141],
            [481, 324, 155],
            [504, 386, 111],
            [429, 475, 93],
            [469, 384, 107],
            [431, 333, 122],
          ],
          [478, 361, 155],
          collar,
          steel,
          122,
          3,
        );
      }
    }
    sweep(
      [
        [505, 311, -127, 0],
        [495, 360, -123, 91, 36],
        [508, 409, -102, 50, 31],
        [491, 500, -92, 0],
      ],
      (u, v, d) => torso(u, v - 66, d),
      dark,
    );
    orb(head, [505, 279, 63], [76, 78, 100], black);
    for (const s of sides) {
      const side = (u, v, d) => head(mirror(s, u), v, d);
      orb(side, [477, 273, 158], [10, 4.1, 7], amber, true);
      plate(
        [
          [383, 285, 156],
          [451, 257, 174],
          [502, 307, 150],
          [504, 350, 137],
          [463, 306, 162],
        ],
        [463, 295, 181],
        side,
        dark,
        85,
        2,
      );
    }

    // Use the same angular samples on each successive rim so overlapping
    // tiers maintain their silhouette when viewed from above or from the back.
    const n = detail ? 56 : 32;
    function ring(row, depth) {
      const path = rims[row],
        left = path[0][0],
        right = path.at(-1)[0];
      return Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n,
          u = left + (right - left) * (1 + cos(a)) * 0.5;
        let j = 1;
        while (j < path.length - 1 && path[j][0] < u) j++;
        const [x, y] = path[j - 1],
          [x1, y1] = path[j];
        const v = y + ((y1 - y) * (u - x)) / (x1 - x || 1);
        const d = sin(a) * depth * (row === 5 ? 1 - 0.62 * cos(a) ** 6 : 1);
        return [u, v + Math.max(0, -sin(a)) * row * 11, d];
      });
    }
    const depths = [0, 24, 101, 142, 180, 212];
    for (let i = 1; i <= 5; i++) {
      const rim = ring(i, depths[i]);
      const above = ring(i - 1, depths[i - 1]);
      const inner = above.map(([u, v, d]) => [505 + (u - 505) * 0.68, Math.max(6, v - 9), d * 0.68]);
      const panel = [
        inner,
        inner.map((p, j) => mix(p, rim[j], 0.52)),
        rim,
        rim.map(([u, v, d]) => [505 + (u - 505) * 0.94, v + 5, d * 0.89]),
        rim.map(([u, v, d]) => [505 + (u - 505) * 0.39, v + 13, d * 0.34]),
      ];
      // Map the longer back of the hood to the front rim, above the painted eyes.
      rig.mesh.loft(
        panel.map((row) =>
          row.map(([u, v, d], j) => {
            const lift = d < 0 ? Math.max(0, -sin((tau * j) / n)) * i * 11 : 0;
            return [...point(head, u, v, d), u, v - lift];
          }),
        ),
        i % 2 ? steel : dark,
        tex,
      );
      if (detail) wire([...rim, rim[0]], head, edge, 2.4);
    }
    plate(
      [
        [117, 429, 0],
        [127, 348, 50],
        [184, 280, 72],
        [249, 238, 99],
        [321, 195, 70],
        [250, 285, 113],
        [298, 353, 152],
        [227, 304, 109],
        [151, 352, 77],
      ],
      [216, 279, 162],
      head,
      steel,
      142,
      3.1,
    );
    wire(
      [
        [488, 6, 0, 0],
        [490, 44, 26],
        [495, 84, 104],
        [491, 134, 144],
        [510, 174, 181],
        [506, 246, 214, 0],
      ],
      head,
      bronze,
      3.1,
    );
  }
  return { reaper, rook, monarch, first };
})();
if (typeof module !== 'undefined') module.exports = ShadowModels;
