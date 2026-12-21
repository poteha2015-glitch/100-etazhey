// Articulated models shared by the two corridor renderers and the bestiary.
const Creatures = (() => {
  const tau = Math.PI * 2;
  const { sin, cos } = Math;
  const sides = [-1, 1];
  const shell = [57, 53, 60, 0.93],
    hide = [28, 24, 35, 0.44],
    steel = [84, 83, 98, 1.05],
    ebony = [16, 12, 22, 0.22],
    gold = [237, 168, 61, 0.64],
    scarlet = [255, 24, 39, -1];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const delta = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  const radius = (p, r) => [p[0], p[1], p[2], r];
  const stride = [0, 68, 64, 58, 72, 86, 74, 76];
  const heights = [0, 1.46, 1.46, 1.46, 1.35, 1.57, 1.25, 2.35];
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
    return { mesh, travel, tube, oval, eye, ...motion, step, blade, limb };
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
      // In the photograph the guest reaches over the open drawer.
      const reaching = style.deposit && s === -1;
      const elbow = reaching ? delta(arm, s * 4, -13, 7) : delta(arm, s * 5, -13, -5 - f.z * 0.29);
      const hand = reaching ? delta(elbow, -s * 4, -3, 15) : delta(elbow, s * 2, -12, 9 - f.z * 0.19);
      if (reaching) oval(delta(hand, 0, -6, 1), [3.3, 3.3, 1.3], [251, 193, 78, 0.9]);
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

  const third = typeof module === 'undefined' ? ShadowThree : require('./shadow3.js');
  const shadows = typeof module === 'undefined' ? ShadowModels : require('./shadow-models.js');
  const models = [
    null,
    shadows.reaper,
    shadows.rook,
    third.draw,
    shadows.monarch,
    shadows.first,
    guest,
    listener,
  ];
  const hasModel = (kind) => !!models[kind];
  function draw(ctx, x, ground, h, kind, yaw, travel, still, style = {}) {
    if (!models[kind] || !Number.isFinite(h) || h < 1) return;
    const mesh = Mesh.acquire(h, yaw);
    models[kind](tools(mesh, kind, travel, still), style);
    mesh.finish(ctx, x, ground, h);
  }
  return { draw, foot, pose, heights, stride, hasModel };
})();
if (typeof module !== 'undefined') module.exports = Creatures;
