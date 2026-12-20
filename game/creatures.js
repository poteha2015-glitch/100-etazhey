// Articulated models shared by the two corridor renderers and the bestiary.
const Creatures = (() => {
  const tau = Math.PI * 2;
  const { sin, cos } = Math;
  const sides = [-1, 1];
  const shell = [57, 53, 60, 0.93],
    hide = [28, 24, 35, 0.44],
    steel = [84, 83, 98, 1.05],
    ebony = [16, 12, 22, 0.22],
    bronze = [119, 76, 45, 0.84],
    bone = [177, 148, 106, 0.72],
    gold = [237, 168, 61, 0.64],
    ember = [255, 122, 16, -1],
    ice = [176, 245, 255, -1],
    scarlet = [255, 24, 39, -1];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const delta = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  const radius = (p, r) => [p[0], p[1], p[2], r];
  const stride = [0, 68, 64, 58, 72, 86, 74, 76];
  const heights = [0, 1.46, 1.46, 1.38, 1.35, 1.57, 1.25, 2.35];
  // In stance the foot travels backwards at exactly the body's forward speed.
  // During swing the toe lifts and returns smoothly to its next foothold.
  function foot(phase, length, lift) {
    const t = phase - Math.floor(phase);
    if (t < 0.5) return { y: 0, z: (0.25 - t) * length };
    const swing = (t - 0.5) * tau;
    return { y: lift * sin(swing), z: -0.25 * length * cos(swing) };
  }
  function pose(kind, travel, still = false) {
    const phase = still ? 0 : (travel * 100) / (stride[kind] * heights[kind]);
    return {
      phase,
      length: still ? 0 : stride[kind],
      sway: still ? 0 : sin(tau * phase),
      bob: still ? 0 : sin(tau * phase) ** 2,
      still,
    };
  }
  // Solve the knee in the sagittal plane, with a small lateral splay on the clawed species.
  function knee(hip, ankle, len, splay = 0) {
    const y = hip[1] - ankle[1],
      z = hip[2] - ankle[2];
    const d = Math.hypot(y, z) || 1;
    const bend = Math.sqrt(Math.max(0, len * len - (d * d) / 4));
    return delta(mix(hip, ankle, 0.5), splay, (-z * bend) / d, (y * bend) / d);
  }
  function tools(mesh, kind, travel, still) {
    const { tube, oval, eye } = mesh;
    const motion = pose(kind, travel, still);
    const step = (offset, lift) => foot(motion.phase + offset, motion.length, still ? 0 : lift);
    function blade(a, b, c, r, mat = shell, flat = 0.58) {
      // Quadratic centreline with a ridged base and a tapering tip.
      const path = [radius(a, r * 0.63)];
      for (const t of [0.22, 0.48, 0.74, 1]) {
        const p = mix(mix(a, b, t), mix(b, c, t), t);
        path.push(radius(p, r * (1 - t) * (1.12 + t)));
      }
      tube(path, mat, 7, flat);
    }
    function limb(a, b, r, mat, flat = 1) {
      tube(
        [
          radius(a, 0),
          radius(mix(a, b, 0.12), r * 0.87),
          radius(mix(a, b, 0.3), r),
          radius(mix(a, b, 0.9), r * 0.69),
          radius(b, 0),
        ],
        mat,
        9,
        flat,
      );
    }
    function talon(a, s = 1) {
      oval(a, [3.2 * s, 2.9 * s, 4.2 * s], shell);
      for (const i of [-1, 0, 1]) {
        blade(
          delta(a, i * 1.6 * s, 0, 1),
          delta(a, i * 4.4 * s, 2 * s, 7 * s),
          delta(a, i * 6 * s, -3 * s, (i ? 10 : 14) * s),
          1.85 * s,
          i ? steel : bone,
        );
      }
      blade(a, delta(a, 0, 2, -6 * s), delta(a, 0, -2.7 * s, -8 * s), 1.8 * s, steel);
    }
    function leg(hip, ankle, side, len, width) {
      const joint = knee(hip, ankle, len, side * 3.1);
      const hock = delta(mix(joint, ankle, 0.62), side * 1, 0, -4);
      tube(
        [
          radius(hip, width * 1.1),
          radius(mix(hip, joint, 0.34), width * 1.33),
          radius(joint, width * 0.7),
          radius(hock, width * 0.46),
          radius(ankle, width * 0.58),
        ],
        hide,
        9,
      );
      blade(
        hip,
        delta(mix(hip, joint, 0.5), side * width * 2, 1, 1),
        delta(joint, side * width * 1.6, -4, 4),
        width * 1.35,
        shell,
      );
      oval(joint, [width, width, width], steel);
      blade(joint, delta(joint, side * 4, 2, 6), delta(joint, side * 7, -3, 9), width * 0.91, bronze);
      blade(joint, delta(hock, side * width, 6, 0), delta(ankle, 0, 3, -2), width * 0.84, steel);
      blade(hock, delta(hock, side * 1.8, 2, -6), delta(hock, side * 3, 4, -9), width * 0.56);
      talon(ankle, width * 0.31);
    }
    function crest(p, spread, count, height, back, tilt = 0) {
      for (let j = -count; j <= count; j++) {
        const f = j / count,
          a = Math.abs(f);
        const base = delta(p, f * 5, 0, -2);
        const tip = delta(p, spread * f + tilt, height * (1 - 0.46 * a), -back * (0.85 + 0.22 * a));
        blade(
          base,
          delta(base, spread * f * 0.6, height * 0.76 * (1 - a * 0.36), -3),
          tip,
          4 - a * 1.2,
          j % 2 ? shell : steel,
          0.74,
        );
      }
    }
    return { tube, oval, eye, ...motion, step, blade, limb, talon, leg, crest };
  }

  // A forked lower body, arched neck and swept knife-like head.
  function reaper({ tube, oval, blade, eye, crest, step, sway, bob }) {
    const hip = [1.6 * sway, 28 + 2 * bob, -2];
    const head = [-2.7 * sway, 69 + 2.6 * bob, 10 + 2 * sway];
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 10);
      const heel = [s * 13, 5 + f.y, f.z - 3];
      const joint = knee(hip, heel, 16, s * 5);
      tube([radius(hip, 5), radius(joint, 4), radius(heel, 2.4)], shell, 10);
      blade(hip, delta(joint, s * 5, 8, 2), delta(heel, s * 10, -4, 8), 5, steel, 0.6);
      blade(heel, delta(heel, s * 2, 3, 7), delta(heel, s * 6, -5, 15), 3.7, bronze);
      blade(heel, delta(heel, -s * 4, 2, 5), delta(heel, -s * 6, -4, 10), 2.7, steel);
    }
    const spine = [
      radius(hip, 7),
      [1, 36 + bob, -9, 4.3],
      [2 * sway, 48 + bob, -11, 6.6],
      [0, 59 + bob, -4, 9],
      radius(head, 6.5),
    ];
    tube(spine, hide, 12);
    for (const s of sides) {
      tube(
        spine.map(([x, y, z, r], i) => [x + s * r * 0.69, y, z + r * 0.4, i === 4 ? 1 : 2.1]),
        steel,
        7,
      );
      for (let i = 0; i < 5; i++) {
        const b = delta(head, s * (3 + i * 0.55), -4 * i, -2 - i * 4);
        blade(
          b,
          delta(b, s * (12 - i), -3, -9),
          delta(b, s * 5, -17, -17),
          4.4 - i * 0.38,
          i % 2 ? steel : shell,
        );
        blade(
          b,
          delta(b, s * 4, -5, 6),
          [0, head[1] - 13 - 4 * i, head[2] - i * 5],
          2.7,
          i % 2 ? bronze : shell,
        );
      }
    }
    oval(head, [9, 8, 9], ebony);
    crest(head, 19, 3, 30, 31, 2 * sway);
    for (const s of sides) {
      const brow = delta(head, s * 3, 3, 6);
      blade(brow, delta(head, s * 11, 9, 12), delta(head, s * 15, 18, -7), 4, steel);
      eye(delta(head, s * 5.2, 0.7, 6.9), [1.9, 1, 1.5], ice);
      blade(delta(head, s * 7, -1, 3), delta(head, s * 13, -1, 13), delta(head, s * 6, -12, 16), 2.7, shell);
    }
    blade(delta(head, 0, 7, 2), delta(head, 0, 3, 21), delta(head, 0, -15, 21), 6.1, steel, 0.82);
  }

  function fork(rig, root, side, down) {
    const { blade, limb } = rig;
    for (const i of [-1, 0, 1]) {
      const tip = delta(root, side * i * 5, -down * (i ? 8 : 12), i * 1.8);
      limb(root, tip, 1, bronze);
      const point = delta(tip, side * i * 2, -down * 5, 0);
      blade(tip, delta(tip, 0, -down * 2, 0), point, 2.2, steel);
      for (const d of sides) limb(point, delta(tip, d * 2.7, down * 1.6, 0), 0.78, bone);
    }
  }

  // The listener has an avian casque, shifting mantle and a weighted three-pronged lure.
  function rook(rig) {
    const { tube, oval, blade, eye, leg, step, sway, bob, phase } = rig;
    const hip = [2 * sway, 33 + bob, 0],
      head = [-2 * sway, 66 + 2.5 * bob, 13 + sway * 3];
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 10);
      leg(delta(hip, s * 5, 0, 0), [s * 8, 3 + f.y, f.z - 2], s, 18.3, 3.2);
    }
    tube([radius(hip, 9), [0, 44 + bob, -6, 16], [0, 57 + bob, 0, 14], radius(head, 8)], hide, 13);
    const tail = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      tail.push([
        3 + (22 * i) / 18 + Math.sin(phase * tau - i * 0.16) * 2,
        60 + 32 * sin(a) + bob,
        -6 - 23 * (1 - cos(a)),
        4.6 - 0.16 * i,
      ]);
    }
    tube(tail, shell, 10);
    for (let i = 1; i < 17; i += 2) {
      const p = tail[i];
      blade(p, delta(p, 1, 5, -4), delta(p, 2, 5, -10), 3.2, steel);
    }
    fork(rig, tail[18], 1, 1);
    for (const s of sides) {
      for (let i = 0; i < 7; i++) {
        const turn = 0.9 - i * 0.38;
        const p = [s * 11 * cos(turn), 57 + 2 * bob - 2 * i, 11 * sin(turn)];
        const flutter = sin(tau * phase + i * 0.62) * 2.8;
        blade(
          p,
          delta(p, s * (19 + flutter), -6, 9),
          [s * (9 + 11 * cos(turn) + i), p[1] - 29 - i, -23 + 12 * sin(turn) + s * flutter],
          6.3 - i * 0.24,
          [steel, shell, bronze][i % 3],
          0.65,
        );
      }
      for (let i = 0; i < 4; i++) {
        const p = [s * (2 + i), 53 - i * 5 + bob, 11 - i * 0.75];
        blade(p, delta(p, s * 9, -3, 10), delta(p, s * 3, -17, 0), 5, i % 2 ? shell : steel);
      }
    }
    oval(head, [12, 10.5, 12], hide, 14);
    for (const s of sides) {
      blade(delta(head, 0, 10, -4), delta(head, s * 18, 7, 6), delta(head, s * 14, -7, -13), 7.3, steel);
      blade(delta(head, s * 1, 1, 11), delta(head, s * 13, 9, 12), delta(head, s * 18, 6, -3), 3.4, bronze);
      eye(delta(head, s * 7, 0.1, 10), [2.2, 1.35, 1.8], ember);
      blade(delta(head, s * 7, -3, 5), delta(head, s * 18, -13, 2), delta(head, s * 18, -20, -9), 4.5, shell);
    }
    blade(delta(head, 0, 5, 6), delta(head, 0, 1, 30), delta(head, 0, -20, 32), 7.5, steel, 0.85);
    blade(delta(head, 0, -5, 5), delta(head, 0, -12, 18), delta(head, 0, -15, 27), 4.8, bronze);
  }

  // Six tentacles form two alternating tripods. Their contact points stay planted.
  function crawler({ tube, oval, blade, eye, step, sway, bob }) {
    const body = [sway * 2, 49 + 2 * bob, -6],
      head = delta(body, -sway * 3, 2 + bob, 29);
    oval(body, [19, 16, 30], hide, 14);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const f = step((i + (s > 0 ? 1 : 0)) * 0.5, 12);
        const root = delta(body, s * 12, -6, 17 - i * 15);
        const foot = [s * (34 + i * 3), 2 + f.y, 22 - 20 * i + f.z];
        const high = delta(root, s * (19 - i), 18 + f.y * 0.26, -7);
        const low = delta(foot, -s * 11, 12, -10);
        tube(
          [
            radius(root, 6),
            radius(delta(root, s * 13, 14, -4), 4.9),
            radius(high, 4.2),
            radius(mix(high, low, 0.32), 3.4),
            radius(low, 2.6),
            radius(delta(foot, -s * 6, 2, -7), 1.9),
            radius(foot, 1.4),
            radius(delta(foot, s * 5, -1, 7), 0),
          ],
          shell,
          9,
        );
        blade(root, delta(root, s * 28, 22, -4), delta(high, s * 7, 12, -9), 5, steel);
        blade(high, delta(high, s * 3, -4, -1), delta(low, s * 4, 2, 1), 3.7, i === 1 ? bronze : steel);
      }
      for (let j = 0; j < 6; j++) {
        const p = delta(body, s * 7, 12, 16 - j * 7);
        blade(p, delta(p, s * 18, 8, -2), delta(p, s * 19, -15, -14), 6.3, j % 2 ? shell : steel);
        blade(p, delta(p, s * 9, 8, -7), delta(p, s * 11, 12 + j * 2, -18), 3.7, steel);
      }
    }
    oval(head, [15, 12, 16], shell, 14);
    const jaw = delta(head, 0, -12 - bob * 3, 5);
    blade(jaw, delta(jaw, 0, -7, 14), delta(jaw, 0, 1, 19), 8, bronze);
    for (const s of sides) {
      oval(delta(head, s * 10, 1, 9), [6, 6, 6], ebony);
      eye(delta(head, s * 11, 1, 13), [3.4, 3.4, 3.4], ice);
      blade(delta(head, 0, 11, -8), delta(head, s * 19, 11, 15), delta(head, s * 18, 1, 15), 6.3, steel);
      blade(delta(head, s * 8, -3, 10), delta(head, s * 13, -11, 20), delta(head, s * 6, -22, 19), 3.1, bone);
      for (let i = 0; i < 3; i++) {
        const p = delta(head, s * (3 + 3 * i), -4, 15 - i);
        blade(p, delta(p, 0, -3, 1), delta(p, -s, -8, 0), 1.55, bone);
      }
    }
    blade(delta(head, 0, 10, -17), delta(head, 0, 10, 20), delta(head, 0, 0, 23), 7.8, steel);
  }

  function monarch(rig) {
    const { tube, oval, eye, blade, crest, step, sway, bob, phase } = rig;
    const heart = [2 * sway, 53 + 3 * bob, 0];
    const head = delta(heart, -sway * 3, 11, 6);
    oval(heart, [11, 13, 12], hide, 12);
    crest(head, 26, 4, 34, 17, -sway * 4);
    for (const s of sides) {
      // Branching upper arms curl up. The four lower arms act as feet.
      const whip = [];
      for (let j = 0; j <= 16; j++) {
        const f = j / 16,
          t = f * Math.PI * 1.35;
        const arc = sin(phase * tau - f * 3.1);
        whip.push([
          heart[0] + s * (5 + 39 * sin(t * 0.58) + 5 * f * arc),
          heart[1] - 13 * sin(t) + 20 * f ** 3 + 6 * f * arc,
          6 - 10 * sin(t) - 10 * f * arc,
          5 - f * 3.6,
        ]);
      }
      tube(whip, shell, 9);
      tube(
        whip.map(([x, y, z, r]) => [x, y + r * 0.73, z + r * 0.56, r * 0.2]),
        bronze,
        5,
      );
      fork(rig, whip[16], s, -1);
      for (let j = 0; j < 2; j++) {
        const f = step((j + (s < 0 ? 1 : 0)) * 0.5, 11);
        const root = delta(heart, 6 * s, -4, 5 - j * 12);
        const ankle = [s * (32 + 5 * j), 2 + f.y, 17 - 35 * j + f.z];
        const mid = delta(ankle, s * 7, 23, -12);
        const path = [
          radius(root, 6),
          radius(delta(root, s * 13, -11, 0), 5.2),
          radius(delta(mid, -s * 4, 11, -4), 4.3),
          radius(mid, 4),
          radius(delta(mid, -s * 1, -10, 3), 3.3),
          radius(delta(ankle, -s * 5, 4, -5), 2.6),
          radius(ankle, 2),
        ];
        tube(path, hide, 9);
        tube(
          path.map(([x, y, z, r], i) => [x + sin(i) * r * 0.61, y, z + r * 0.72, r * 0.32]),
          steel,
          6,
        );
        for (const k of [-1, 0, 1]) {
          const tip = delta(ankle, 8 * k, 0, 11 - 3 * Math.abs(k));
          blade(ankle, delta(ankle, 6 * k, 6, 9), tip, 2.1, steel);
          blade(tip, delta(tip, 1, 1, 2), delta(tip, 0, -1, 6), 1.9, bronze);
        }
      }
      for (let i = 0; i < 4; i++) {
        const p = delta(heart, 0, 6 - 4 * i, 9);
        blade(p, delta(p, 10 * s, 6, 3), delta(p, 21 * s, 1, -9), 3.5, i % 2 ? shell : steel);
      }
    }
    oval(head, [9, 8, 7], ebony);
    for (const s of sides) {
      blade(delta(head, s, 3, 7), delta(head, s * 14, 6, 9), delta(head, s * 18, 16, 2), 4, bronze);
      eye(delta(head, s * 4, 0, 6), [2.2, 1.1, 1.6], ember);
      blade(delta(head, s * 7, -1, 2), delta(head, s * 13, -5, 9), delta(head, s * 8, -16, 11), 3.6, steel);
    }
    blade(delta(head, 0, 10, 3), delta(head, 0, 2, 14), delta(head, 0, -20, 12), 3.9, steel);
  }

  function first({ tube, oval, eye, blade, step, leg, sway, bob, phase }) {
    const hip = [2 * sway, 53 + 3 * bob, -2];
    const neck = delta(hip, -3 * sway, 24, 4);
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 13);
      leg(delta(hip, s * 4, 0, 0), [s * 12, 3 + f.y, f.z], s, 29, 2.95);
      const hand = delta(neck, s * 16, -34, -s * f.z * 0.52);
      const elbow = delta(mix(neck, hand, 0.54), s * 7, 0, -4);
      tube([radius(neck, 3), radius(elbow, 1.7), radius(hand, 1)], steel, 7);
      blade(elbow, delta(elbow, s * 4, 3, -2), delta(elbow, s * 6, -7, -5), 1.8);
      for (let j = -1; j <= 1; j++)
        blade(hand, delta(hand, j * 3, -5, 0), delta(hand, j * 2, -9, 3), 0.9, bronze);
    }
    tube(
      [radius(hip, 5), radius(delta(hip, 0, 5, -2), 7), radius(delta(neck, 0, -12, -6), 5), radius(neck, 9)],
      hide,
      10,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * tau;
      const p = delta(neck, 6 * cos(a), 0, 6 * sin(a));
      blade(
        p,
        delta(p, 8 * cos(a), -5, 6 * sin(a)),
        delta(p, 4 * cos(a), -24 + 3 * sin(a * 3), -5 + 2 * cos(tau * phase + a)),
        3.9,
        i % 2 ? steel : shell,
      );
    }
    oval(neck, [9, 7, 9], ebony);
    for (const s of sides) eye(delta(neck, s * 3, -2, 8), [2.2, 0.9, 1.5], ember);
    // Flared overlapping layers of the broad, uneven conical hood.
    for (let i = 0; i < 3; i++) {
      const p = delta(neck, 0, 2 + i * 4, 0);
      const r = 24 - i * 6;
      tube(
        [
          radius(delta(p, 0, -1, 0), 0),
          radius(p, r),
          radius(delta(p, 0, 3, 0), r * 0.76),
          radius(delta(p, 0, 8, 0), r * 0.36),
          radius(delta(p, 0, 13, 0), 0),
        ],
        i === 0 ? steel : shell,
        16,
        0.91,
      );
      for (const s of sides) {
        blade(
          delta(p, 0, 6, 4),
          delta(p, s * r * 0.84, -5, 5),
          delta(p, s * r * 1.36, 2 + s * 2 + sway, -4),
          3.8,
          i === 0 ? bronze : steel,
        );
      }
    }
  }

  function material(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255, 0.23];
  }
  // Friends and disguised doubles share the same rig, proportions, clothing and gait.
  function guest(rig, style) {
    const { tube, oval, eye, blade, limb, step, sway, bob } = rig;
    const { skin = 'classic', reveal = false, caught = false } = style;
    const cloth = material(caught ? '#e56b52' : reveal ? '#661a30' : style.color || '#68c4c6');
    const trim = material(style.trim || '#e3f0ef');
    const skinTone = reveal ? ebony : [218, 158, 113, 0.14];
    const pants = [39, 40, 52, 0.16];
    const hip = [1.6 * sway, 42 + 2 * bob, 0],
      shoulder = delta(hip, -2 * sway, 26, 1);
    const head = delta(shoulder, 0, 14, 1);
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 11);
      const top = delta(hip, s * 6, 0, 0),
        ankle = [s * 7, 4 + f.y, f.z];
      const joint = knee(top, ankle, 21.5);
      tube([radius(top, 5.6), radius(joint, 4.7), radius(ankle, 4.1)], pants, 10);
      oval(delta(ankle, 0, 0, 3), [4.8, 4, 8.5], ebony);
      tube([radius(delta(ankle, 0, -1, 0), 4.6), radius(delta(ankle, 0, 4, 0), 4.4)], hide);
      const arm = delta(shoulder, s * 12, -1, -f.z * 0.21);
      const elbow = delta(arm, s * 5, -13, -5 - f.z * 0.29);
      const hand = delta(elbow, s * 2, -12, 9 - f.z * 0.19);
      tube(
        [radius(delta(arm, -s * 4, 1, 0), 2), radius(arm, 5.6), radius(elbow, 4.3), radius(hand, 3.8)],
        cloth,
      );
      limb(mix(elbow, hand, 0.58), hand, 4.5, trim);
      oval(hand, [3.7, 4.5, 3.6], skinTone);
      if (reveal) {
        for (const j of [-1, 0, 1])
          blade(hand, delta(hand, j * 3, -6, 2), delta(hand, 3 * j, -11, 6), 1.45, ebony);
        blade(arm, delta(arm, s * 8, 6, -3), delta(arm, s * 7, 14, -7), 2.7, steel);
      }
    }
    tube(
      [
        radius(delta(hip, 0, -4, 0), 0),
        radius(hip, 13),
        radius(delta(hip, 0, 8, 0), 11),
        radius(delta(shoulder, 0, -3, 0), 15),
        radius(shoulder, 12),
        radius(delta(shoulder, 0, 3, 0), 6),
      ],
      cloth,
      12,
      0.73,
    );
    for (const s of sides) limb(delta(shoulder, s * 9, 0, 5), delta(hip, 0, 14, 9), 2.3, trim);
    for (let j = 0; j < 3; j++) oval(delta(hip, 0, 4 + j * 4, 9), [1.1, 1.1, 1.1], gold, 6);
    tube([radius(hip, 12.8), radius(delta(hip, 0, 3, 0), 12.8)], pants, 12, 0.74);
    oval(head, [11.7, 12.6, 11.3], skinTone, 14);
    for (const s of sides) {
      const p = delta(head, s * 4.6, 0, 10.15);
      if (reveal) eye(p, [2.1, 1.65, 1.5], scarlet);
      else oval(p, [1.45, 2, 1.1], ebony, 8);
    }
    if (skin === 'scout' || skin === 'night') {
      oval(delta(head, 0, 1, -3.6), [13.8, 14, 12.4], cloth, 14);
      tube(
        [
          radius(delta(shoulder, 0, 2, -5), 11),
          radius(delta(hip, 0, -7, -9), 16),
          radius(delta(hip, 0, -13, -12), 19),
        ],
        cloth,
        12,
        0.55,
      );
      if (skin === 'night') oval(delta(head, 0, 11, 4), [3, 3, 3], trim);
    } else {
      oval(delta(head, 0, 7, -1), [12.4, 6.8, 12.3], reveal ? ebony : [66, 40, 35, 0.23]);
      if (skin === 'porter') {
        tube([radius(delta(head, 0, 6, 0), 13), radius(delta(head, 0, 8, 0), 13)], trim, 16);
        tube(
          [
            radius(delta(head, 0, 8, 0), 13),
            radius(delta(head, 0, 14, 0), 14),
            radius(delta(head, 0, 14.4, 0), 0),
          ],
          cloth,
          16,
        );
        oval(delta(head, 0, 6, 10), [10, 1.2, 7], hide);
      }
      if (skin === 'royal') {
        tube([radius(delta(head, 0, 7, 0), 12), radius(delta(head, 0, 11, 0), 13)], gold, 16);
        for (let i = 0; i < 8; i++) {
          const a = (tau * i) / 8;
          const p = delta(head, 11 * cos(a), 10, 11 * sin(a));
          blade(p, delta(p, 0, 4, 0), delta(p, 2 * cos(a), i % 2 ? 5 : 7, 2 * sin(a)), 3.3, gold);
        }
      }
    }
  }

  // The elongated silhouette that listens for footsteps in the story chapter.
  function listener({ tube, oval, eye, limb, blade, step, sway, bob }) {
    const hip = [sway, 46 + bob, 0],
      chest = delta(hip, -3 * sway, 28, 2),
      head = delta(chest, 0, 12, 4);
    const soot = [15, 21, 21, 0.14];
    tube(
      [
        radius(hip, 8),
        radius(delta(hip, 0, 10, -3), 7),
        radius(delta(chest, 0, -6, 0), 12),
        radius(chest, 10),
        radius(head, 4),
      ],
      soot,
      11,
      0.75,
    );
    oval(head, [7.8, 11, 8], soot, 14);
    eye(delta(head, 0, 0.4, 7.8), [2.2, 0.36, 0.48], [153, 185, 158, -1]);
    for (const s of sides) {
      const f = step(s < 0 ? 0.5 : 0, 8);
      const top = delta(hip, s * 4, 0, 0),
        ankle = [s * 7, 3 + f.y, f.z];
      const joint = knee(top, ankle, 24);
      tube([radius(top, 5), radius(joint, 3.8), radius(ankle, 2.5)], soot, 9);
      oval(delta(ankle, 0, 0, 2), [3.1, 3.2, 6.8], soot);
      const shoulder = delta(chest, s * 10, -3, -0.24 * f.z);
      const elbow = delta(shoulder, s * 5, -20, -4 - 0.42 * f.z),
        wrist = delta(elbow, s * 4, -20, 7 - 0.23 * f.z);
      limb(chest, shoulder, 6, soot);
      tube([radius(shoulder, 6), radius(elbow, 3), radius(wrist, 2.3)], soot, 9);
      for (let i = -1; i <= 1; i++)
        blade(wrist, delta(wrist, i * 2, -7, 3), delta(wrist, i * 3, -12, 6), 1, soot);
    }
  }

  const models = [null, reaper, rook, crawler, monarch, first, guest, listener];
  function draw(ctx, x, ground, h, kind, yaw, travel, still, style = {}) {
    if (!models[kind] || !Number.isFinite(h) || h < 1) return;
    const mesh = Mesh.acquire(h, yaw);
    models[kind](tools(mesh, kind, travel, still), style);
    mesh.finish(ctx, x, ground, h);
  }
  return { draw, foot, pose, heights, stride };
})();
if (typeof module !== 'undefined') module.exports = Creatures;
