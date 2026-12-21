// The original side view supplies the UVs. Geometry is authored in its pixel units:
// U runs from the back to the snout, V down, S across the two sides of the body.
const ShadowThree = (() => {
  const { sin, cos, PI } = Math,
    tau = 2 * PI;
  const steel = [48, 45, 47, 0.66],
    black = [19, 16, 19, 0.25],
    horn = [105, 78, 58, 0.65],
    iron = [79, 72, 70, 0.79];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => {
    const t = clamp(x);
    return t * t * (3 - 2 * t);
  };
  const xyz = (u, v, s) => [-s / 6.25, (1264 - v) / 6.35, (u - 306) / 6.25];
  let texture;
  function paint(atlas) {
    if (texture !== undefined || !atlas?.naturalWidth) return texture;
    // Keep only the rectangle containing this character. Local file previews can
    // disallow canvas readback, in which case the same geometry uses bare steel.
    try {
      const c = document.createElement('canvas');
      c.width = 610;
      c.height = 590;
      const ctx = c.getContext('2d');
      ctx.drawImage(atlas, 0, 640, 610, 590, 0, 0, 610, 590);
      texture = ctx.getImageData(0, 0, 610, 590);
    } catch {
      texture = null;
    }
    return texture;
  }
  // All attack motion uses the authoritative simulation clock, including in a room.
  function pose(clock, travel, rush, still) {
    if (still) return { wave: 0, lift: 0, turn: 0, nod: 0, tuck: 0, sweep: 0, flare: 0, jaw: 0, still: true };
    const wave = clock * 2.35 + travel * 0.46;
    const aim = rush?.phase === 'aim' ? ease((1.5 - rush.seconds) / 1.5) : 0;
    const dash = rush?.phase === 'dash' ? ease(rush.seconds / 0.16) : 0;
    const rest = rush?.phase === 'rest' ? Math.max(0, 2 - rush.seconds) : 0;
    const recoil = rush?.phase === 'rest' ? 1 - ease(rest / 0.48) : 0;
    const sweep = dash + recoil;
    const tuck = aim + (rush?.phase === 'dash' ? 1 - dash : 0);
    const droop = rush?.phase === 'rest' ? sin((PI * rest) / 2) : 0;
    return {
      wave,
      lift: 8 * sin(wave) - tuck * 13 + sweep * 17 - 6 * droop,
      turn: 0.05 * sin(0.72 * wave),
      nod: 0.05 * sin(wave - 0.5) + 0.19 * tuck - 0.48 * sweep - 0.09 * droop,
      tuck,
      sweep,
      flare: tuck + sweep,
      jaw: 0.025 * (1 + sin(wave * 1.35)) + 0.18 * tuck + 0.25 * sweep,
      still: false,
    };
  }
  // The four free ends trace the separate curls of the drawing. Their roots are
  // staggered across the creature, so each tentacle also has its own front silhouette.
  const paths = [
    [
      [135, 842, 33, 45],
      [100, 909, 58, 40],
      [50, 953, 85, 24],
      [31, 1010, 103, 16],
      [47, 1044, 108, 14],
      [87, 1073, 114, 11],
      [95, 1100, 118, 8],
      [77, 1127, 122, 5],
      [52, 1135, 124, 3],
      [39, 1124, 126, 0],
    ],
    [
      [138, 846, -46, 46],
      [101, 922, -70, 38],
      [122, 985, -93, 33],
      [181, 1032, -113, 26],
      [189, 1074, -119, 22],
      [166, 1113, -132, 18],
      [110, 1148, -143, 13],
      [89, 1184, -149, 8],
      [104, 1214, -149, 5],
      [124, 1211, -148, 0],
    ],
    [
      [236, 825, 38, 47],
      [234, 899, 60, 44],
      [257, 958, 74, 37],
      [253, 1049, 81, 28],
      [212, 1117, 92, 23],
      [216, 1155, 99, 19],
      [256, 1190, 107, 14],
      [309, 1194, 120, 10],
      [345, 1176, 130, 6],
      [350, 1140, 134, 0],
    ],
    [
      [286, 841, -32, 41],
      [334, 901, -59, 45],
      [383, 951, -83, 37],
      [389, 989, -101, 32],
      [349, 1034, -115, 26],
      [331, 1075, -134, 23],
      [357, 1113, -147, 18],
      [401, 1111, -157, 15],
      [443, 1047, -165, 13],
      [480, 1025, -162, 9],
      [519, 1036, -153, 6],
      [538, 1062, -144, 0],
    ],
  ];
  // Interpolate joints and radii on a Catmull-Rom spine. Sample once at each LOD.
  function smooth(path, steps) {
    const chain = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[Math.max(0, i - 1)],
        b = path[i],
        c = path[i + 1],
        d = path[Math.min(i + 2, path.length - 1)];
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        chain.push(
          b.map(
            (v, k) =>
              v +
              0.5 *
                t *
                (c[k] -
                  a[k] +
                  t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * v - 3 * c[k] + d[k] - a[k]))),
          ),
        );
      }
    }
    return [...chain, path[path.length - 1]];
  }
  const chains = [2, 4].map((steps) => paths.map((p) => smooth(p, steps)));
  function tentacle(path, id, m) {
    const result = [];
    let [u, v, s] = path[0];
    const side = Math.sign(s);
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        a = path[Math.max(0, i - 1)],
        b = path[Math.min(i + 1, path.length - 1)];
      const f = i / (path.length - 1),
        ripple = m.wave * 1.5 - f * 4.6 + id * 1.67;
      // Rotate successive bones rather than stretching them. A wave reaches the
      // tapered tips later than the base, and the coils trail behind during a rush.
      const bend = m.still
        ? 0
        : (0.07 + 0.22 * f) * sin(ripple) + 0.32 * m.tuck * (id % 2 ? 1 : -1) + m.sweep * (0.86 - 0.22 * f);
      const spread = id === 0 || id === 3 ? 0.26 : -0.12;
      const fan = m.still
        ? 0
        : 0.13 * cos(ripple * 0.69) + side * (spread + 0.2 * m.tuck + 0.16 * sin(6.7 * f + id));
      const rotate = (du, dv, ds) => {
        const x = du * cos(bend) - dv * sin(bend),
          y = du * sin(bend) + dv * cos(bend);
        return [x, y * cos(fan) - ds * sin(fan), ds * cos(fan) + y * sin(fan)];
      };
      if (i) {
        const d = rotate(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
        u += d[0];
        v += d[1];
        s += d[2];
      }
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        len = Math.hypot(dx, dy) || 1;
      result.push({ u, v, s, r: p[3], source: p, nx: dy / len, ny: -dx / len, rotate });
    }
    return result;
  }

  function draw({ mesh, travel, still }, style) {
    const { loft, tube, oval, eye, detail } = mesh,
      tex = paint(style.atlas);
    const m = pose(style.clock ?? travel, travel, style.rush, still);
    const { lift, turn, nod, jaw } = m;
    function project(u, v, s) {
      const x = u - 306 + 91 * m.sweep;
      return xyz(306 + x * cos(turn) - s * sin(turn), v - lift, x * sin(turn) + s * cos(turn));
    }
    function head(u, v, s) {
      const a = u - 310,
        b = v - 801;
      return project(310 + a * cos(nod) - b * sin(nod), 801 + a * sin(nod) + b * cos(nod), s);
    }
    function chin(u, v, s) {
      const a = u - 407,
        b = v - 886;
      return head(407 + a * cos(jaw) - b * sin(jaw), 886 + a * sin(jaw) + b * cos(jaw), s);
    }
    function edge(path, r, frame = project, mat = iron) {
      tube(
        path.map(([u, v, s, k = 1]) => [...frame(u, v, s), (r * k) / 6]),
        mat,
        6,
      );
    }
    // Closed shell sections: longitudinal position, vertical centre, half-height,
    // half-width, optional lateral offset. The dorsal ridge follows the spine.
    function shell(sections, frame = project, mat = steel) {
      const count = detail ? 16 : 10;
      loft(
        sections.map(([u, v, r, width, side = 0]) =>
          Array.from({ length: count }, (_, i) => {
            const a = (tau * i) / count,
              y = v - r * cos(a),
              z = side + width * sin(a);
            return [...frame(u, y, z), u, y - 640];
          }),
        ),
        mat,
        tex,
      );
    }
    const arms = chains[detail ? 1 : 0].map((path, id) => tentacle(path, id, m));
    for (const joints of arms) {
      const count = detail ? 10 : 6;
      loft(
        joints.map(({ u, v, s, r, nx, ny, rotate, source }) =>
          Array.from({ length: count }, (_, i) => {
            const a = (tau * i) / count,
              dx = r * nx * cos(a),
              dy = r * ny * cos(a);
            const d = rotate(dx, dy, r * sin(a));
            return [...project(u + d[0], v + d[1], s + d[2]), source[0] + dx, source[1] + dy - 640];
          }),
        ),
        black,
        tex,
      );
    }
    // A flared cuff follows a joint on each arm. Bind the plate in the
    // rest frame of the bone so neither its rim nor its spurs detach.
    for (const [id, j] of [
      [1, 2],
      [3, 1],
      [0, 1],
      [2, 1],
    ]) {
      const joint = arms[id][j * (detail ? 4 : 2)];
      const { u, v, s, source, rotate } = joint;
      const socket = (x, y, z) => {
        const local = rotate(x - source[0], y - source[1], z - source[2]);
        return project(u + local[0], v + local[1], s + local[2]);
      };
      const [x, y, z, r] = source;
      const sign = Math.sign(z);
      const points = [
        [-1.42, -0.8, 0.94],
        [-0.34, -0.53, 1.22],
        [1.51, -1, 1.17],
        [0.53, -0.01, 1.35],
        [0.38, 1.7, 0.98],
        [-0.49, 0.18, 1.42],
      ];
      const at = (a, b, c) => [x + a * r, y + b * r, z + c * r * sign];
      plate(
        points.map((q) => at(...q)),
        at(0, 0, 1.47),
        socket,
      );
      edge(
        [
          [x, y, z, 1],
          [x, y, z + 1.4 * sign * r, 0.63],
        ],
        r * 0.84,
        socket,
        black,
      );
    }
    // Thorax, the long curved neck and the hinged, open lower jaw.
    shell(
      [
        [65, 908, 0, 0],
        [94, 871, 44, 37],
        [143, 812, 70, 69],
        [186, 794, 79, 94],
        [235, 786, 72, 100],
        [290, 790, 52, 84],
        [332, 799, 49, 62],
        [355, 805, 22, 44],
      ],
      project,
      black,
    );
    shell(
      [
        [293, 799, 39, 45],
        [332, 804, 56, 63],
        [378, 822, 67, 65],
        [430, 843, 76, 71],
        [477, 865, 70, 72],
        [512, 870, 54, 60],
        [555, 869, 37, 43],
        [585, 861, 14, 24],
        [595, 864, 0, 0],
      ],
      head,
      black,
    );
    shell(
      [
        [375, 874, 0, 0],
        [431, 909, 12, 39],
        [489, 933, 14, 51],
        [526, 954, 10, 40],
        [552, 974, 13, 22],
        [565, 954, 0, 0],
      ],
      chin,
      black,
    );
    // Four-pointed, faceted cheek and shoulder plates. Each face has real thickness.
    function plate(outline, centre, frame, mat = steel) {
      const [u, v, z] = centre;
      const rim = outline.map(([x, y, s]) => [...frame(x, y, s), x, y - 640]);
      const tip = [...frame(u, v, z), u, v - 640];
      const back = [...frame(u, v, z - Math.sign(z) * 30), u, v - 640];
      loft([rim.map(() => back), rim, rim.map(() => tip)], mat, tex);
      if (detail) edge([...outline, outline[0]], 1.8, frame, iron);
    }
    // Breastplate and the swept-back row of knife-like spines.
    shell([
      [31, 953, 0, 0],
      [74, 907, 23, 48],
      [101, 861, 38, 66],
      [148, 793, 48, 93],
      [192, 749, 40, 104],
      [226, 716, 38, 96],
      [251, 657, 0, 0],
    ]);
    shell([
      [97, 809, 0, 0],
      [110, 789, 13, 22],
      [133, 722, 10, 15],
      [180, 656, 0, 0],
    ]);
    shell([
      [247, 751, 0, 0],
      [304, 750, 14, 55],
      [377, 725, 13, 38],
      [410, 708, 10, 24],
      [460, 701, 0, 0],
    ]);
    shell([
      [277, 765, 0, 0],
      [342, 758, 16, 69],
      [400, 753, 10, 36],
      [463, 756, 0, 0],
    ]);
    shell(
      [
        [492, 826, 0, 0],
        [498, 817, 10, 7],
        [509, 810, 29, 18],
        [527, 820, 34, 32],
        [563, 843, 21, 25],
        [591, 858, 0, 0],
      ],
      head,
    );
    edge(
      [
        [520, 825, 0, 1.85],
        [515, 797, 0, 1.2],
        [499, 764, 0, 0],
      ],
      13,
      head,
      steel,
    );
    for (const sign of [-1, 1]) {
      const flank = (outline, c, frame = project, mat) =>
        plate(
          outline.map(([x, y, z]) => [x, y, z * sign]),
          [c[0], c[1], c[2] * sign],
          frame,
          mat,
        );
      flank(
        [
          [74, 811, 44],
          [143, 766, 94],
          [250, 657, 10],
          [226, 737, 87],
          [159, 866, 109],
          [140, 827, 112],
        ],
        [171, 778, 126],
      );
      flank(
        [
          [101, 828, 84],
          [132, 807, 106],
          [155, 863, 109],
          [134, 905, 96],
          [38, 949, 44],
          [85, 881, 79],
        ],
        [111, 865, 111],
      );
      flank(
        [
          [229, 736, 94],
          [280, 710, 64],
          [264, 745, 83],
          [304, 765, 85],
          [269, 841, 102],
          [251, 787, 108],
        ],
        [259, 763, 122],
      );
      flank(
        [
          [230, 816, 110],
          [289, 824, 115],
          [346, 786, 87],
          [296, 866, 101],
          [266, 961, 96],
          [257, 865, 102],
        ],
        [289, 849, 141],
        project,
        iron,
      );

      flank(
        [
          [273, 750, 78],
          [342, 758, 68],
          [430, 793, 56],
          [507, 850, 63],
          [425, 834, 82],
          [372, 792, 81],
        ],
        [364, 774, 91],
        head,
      );
      flank(
        [
          [378, 785, 53],
          [470, 815, 70],
          [545, 840, 56],
          [599, 865, 5],
          [561, 885, 49],
          [488, 849, 78],
        ],
        [515, 844, 85],
        head,
        iron,
      );
      flank(
        [
          [370, 862, 59],
          [404, 891, 70],
          [494, 938, 66],
          [555, 985, 21],
          [501, 955, 53],
          [404, 908, 46],
        ],
        [449, 921, 76],
        chin,
      );
      for (const [x, y, end, tip, r] of [
        [566, 879, 563, 948, 10],
        [529, 902, 525, 934, 7],
        [505, 909, 502, 927, 6],
      ]) {
        edge(
          [
            [x, y, 42],
            [x - 3, y + 15, 45, 0.8],
            [end - 5, tip - 7, 37, 0.4],
            [end, tip, 33, 0],
          ],
          r,
          (a, b, c) => head(a, b, sign * c),
          iron,
        );
      }
      edge(
        [
          [548, 978, 27],
          [539, 957, 40, 0.79],
          [541, 935, 46, 0.31],
          [547, 921, 45, 0],
        ],
        10,
        (a, b, c) => chin(a, b, sign * c),
        horn,
      );
      // Curved brow and ridged muzzle wrap around the front of the skull.
      flank(
        [
          [522, 840, 4],
          [546, 834, 33],
          [578, 845, 29],
          [601, 863, 0],
          [563, 882, 31],
          [547, 858, 22],
        ],
        [577, 852, 43],
        head,
      );
      edge(
        [
          [454, 850, sign * 67, 0.35],
          [492, 848, sign * 76, 1],
          [541, 855, sign * 64, 1],
          [578, 873, sign * 27, 0.85],
          [585, 909, sign * 18, 0],
        ],
        7,
        head,
        iron,
      );
      edge(
        [
          [580, 870, sign * 17, 1],
          [580, 898, sign * 17, 0.57],
          [569, 917, sign * 18, 0],
        ],
        7,
        head,
        horn,
      );
      edge(
        [
          [505, 923, sign * 53, 0.5],
          [524, 957, sign * 43, 1],
          [550, 978, sign * 18, 0.5],
          [563, 947, sign * 12, 0],
        ],
        8,
        chin,
        iron,
      );
      edge(
        [
          [87, 882, sign * 43, 0.7],
          [143, 855, sign * 54, 1],
          [183, 796, sign * 77, 0.6],
        ],
        25,
        project,
        black,
      );
      // Annular socket, ivory iris and a small point of light on either side.
      const at = (u, v, s) => {
        const dx = u - 478;
        return head(479 + dx * 0.87 + 0.49 * (s - 68), v, (s - 0.49 * dx) * sign);
      };
      oval(at(478, 882, 66), [3, 5.1, 5.3], black);
      for (const [r, d, mat] of [
        [26, 75, iron],
        [21, 79, black],
        [15, 82, horn],
      ]) {
        const path = [];
        for (let i = 0; i <= 16; i++)
          path.push([...at(478 + r * cos((tau * i) / 16), 882 + r * sin((tau * i) / 16), d), 0.42]);
        tube(path, mat, 6, 1, [1, 0, 0]);
      }
      eye(at(478, 882, 84), [1.4, 1.8 + m.flare * 0.7, 1.8 + m.flare * 0.7], [255, 237, 196, -1]);
      // Curved stays in the opening below the plated back.
      for (const band of [
        [
          [112, 873, 49],
          [165, 878, 52],
          [249, 852, 69],
          [297, 812, 60],
        ],
        [
          [118, 862, 42],
          [196, 859, 43],
          [203, 788, 52],
        ],
        [
          [187, 755, 81],
          [223, 765, 87],
          [264, 805, 91],
          [267, 849, 88],
        ],
      ])
        edge(band, 4, (a, b, c) => project(a, b, c * sign), black);
    }
  }
  return { draw, pose, tentacle, paths };
})();
if (typeof module !== 'undefined') module.exports = ShadowThree;
