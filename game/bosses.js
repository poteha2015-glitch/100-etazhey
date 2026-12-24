// The guardians share the hotel's depth-buffered mesh renderer. Coordinates
// are in model space, including the pivots of the wings and the clock hands.
const Guardians = (() => {
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos;
  const iron = [36, 35, 48, 0.67],
    black = [12, 10, 19, 0.15],
    rim = [100, 86, 79, 0.75],
    bone = [198, 175, 134, 0.43],
    brass = [171, 103, 34, 0.86],
    steel = [90, 107, 117, 0.85],
    silk = [68, 17, 36, 0.28],
    moss = [55, 77, 43, 0.5];
  function paint(c, b, h, yaw = 0, reduced = false) {
    const spec = Night.bossList[b.id],
      t = reduced ? 0 : b.clock,
      hit = b.phase === 'strike' && !reduced ? sin((Math.PI * b.left) / b.duration) : 0;
    const glow =
      b.phase === 'expose'
        ? [137, 250, 255, -1]
        : b.attack === 'watch'
          ? [90, 176, 255, -1]
          : spec.color
              .slice(1)
              .match(/../g)
              .map((s) => parseInt(s, 16))
              .concat(-1);
    const accent = glow
      .slice(0, 3)
      .map((v) => v * 0.59)
      .concat(0.64);
    const f = b.phase === 'warn' ? 1 - b.left / b.duration : 0,
      v = sin(t * 2.15),
      sides = [-1, 1];
    const mesh = Mesh.acquire(Math.min(280, h), yaw + 0.08 * sin(t * 1.35)),
      { tube, oval, eye } = mesh;
    const orb = (x, y, z, r, mat = glow) => eye([x, y, z], [r, r, r], mat);
    function arc(x, y, z, r, width, mat, start = 0, len = tau, n = 28) {
      tube(
        Array.from({ length: n + 1 }, (_, i) => [
          x + r * cos(start + (i * len) / n),
          y + r * sin(start + (i * len) / n),
          z,
          width,
        ]),
        mat,
        6,
      );
    }
    function fang(x, y, z, k, a, mat = bone) {
      tube(
        [
          [x, y, z, k * 0.22],
          [x + a * k * 0.08, y - k * 0.51, z + 2, k * 0.14],
          [x + a * k * 0.33, y - k, z + 3, 0.04],
        ],
        mat,
        7,
      );
    }
    function mask(x, y, z, k, mat = bone) {
      oval([x, y, z], [10 * k, 14 * k, 7 * k], mat, 14);
      for (const a of sides) {
        oval([x + a * 4.3 * k, y + 2 * k, z + 5.7 * k], [3.85 * k, 4 * k, 2 * k], black);
        orb(x + a * 4.3 * k, y + 2 * k, z + 7.5 * k, 1.42 * k);
        for (let j = 0; j < 2; j++)
          tube(
            [
              [x + a * (5 + j * 3) * k, y + 9 * k, z + 2 * k, 1.4 * k],
              [x + a * (10 + j * 3) * k, y + 15 * k, z + 1, 1 * k],
              [x + a * (8 + j * 4) * k, y + (21 - j * 5) * k, z, 0.03],
            ],
            rim,
          );
      }
      oval([x, y - 6 * k, z + 5.6 * k], [2.5 * k, (4 + hit * 2) * k, 1.4 * k], black);
      tube(
        [
          [x, y + 12 * k, z + 4 * k, 0.08],
          [x, y + 6 * k, z + 7 * k, 1.1 * k],
          [x, y + 2 * k, z + 7 * k, 0.05],
        ],
        brass,
      );
    }
    function mantle(y, color, width = 1) {
      for (let i = -5; i <= 5; i++) {
        const x = i * 3.3 * width,
          l = Math.abs(i);
        tube(
          [
            [x * 0.52, y, 0, 4],
            [x * 1.17, y - 14, 4 - l * 2, 5.1],
            [x * 0.87, 29, 4 - l * 1.5, 4.3],
            [x * 1.49 + 5 * sin(t * 1.9 + i), 13 + l, 0, 2.1],
            [x * 1.57 + 9 * sin(t * 1.4 + i), 4 + l * 1.6, -7, 0.06],
          ],
          i % 2 ? color : black,
          8,
          0.56,
        );
      }
    }
    function claws(y, mat) {
      for (const a of sides) {
        const x = a * (37 + 9 * f + 4 * v - 9 * hit),
          z = 18 + hit * 22 + 5 * sin(t + a),
          hand = 27 + 10 * f + 5 * sin(t * 2 + a);
        tube(
          [
            [a * 9, y, 0, 8],
            [a * 24, y + 3, -2, 7],
            [a * 39, y - 14, -7, 4],
            [a * 46, y - 17, 0, 4.5],
            [x, hand, z, 3.8],
          ],
          mat,
        );
        for (let i = 0; i < 4; i++)
          tube(
            [
              [a * (19 + i * 4), y - i * 2, -2, 4.8],
              [a * (32 + i * 4), y + 9 - i * 2, -7, 2.8],
              [a * (40 + i * 4), y + 16 - i * 2, -12, 0.05],
            ],
            i === 0 ? accent : mat,
          );
        oval([x, hand, z], [6, 7, 5], mat);
        for (let j = -1; j < 3; j++) {
          const u = x + j * 3;
          tube(
            [
              [u, hand + 1, z + 1, 1.95],
              [u + j * 2, hand - 7, z + 5, 1.5],
              [u + j * 2, hand - 12, z + 11, 0.92],
              [u, hand - 10 + hit * 4, z + 15, 0.08],
            ],
            bone,
          );
        }
      }
    }
    function roots(y, n, width, color) {
      for (let i = 0; i < n; i++) {
        const x = ((i - (n - 1) / 2) * width) / n,
          d = sin(i * 2.1 + t * 1.54);
        tube(
          [
            [x * 0.41, y, 0, 4.6],
            [x * 0.63, y - 9, 3 + 6 * cos(i), 3.7],
            [x + 5 * d, 18, 8 * cos(i), 2.6],
            [x + 11 * d, 9 + (i % 3) * 3, 10 * d, 1.42],
            [x + 17 * d + 2 * v, 6 + 6 * cos(i + t), 18 * d, 0.12],
          ],
          i % 2 ? color : iron,
          7,
        );
      }
    }
    function dial(x, y, r, z, speed) {
      oval([x, y, z], [r, r, 4], iron, 20);
      arc(x, y, z + 4, r, 2.3, brass);
      arc(x, y, z + 4, r * 0.83, 0.66, bone);
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        tube(
          [
            [x + 0.71 * r * cos(a), y + 0.71 * r * sin(a), z + 5, 0.65],
            [x + 0.97 * r * cos(a), y + 0.97 * r * sin(a), z + 5, 1.45],
          ],
          brass,
          5,
        );
      }
      for (const a of [t * speed, 2.6 - t * speed * 0.21])
        tube(
          [
            [x - 3 * cos(a), y - 3 * sin(a), z + 6, 1.34],
            [x + 0.8 * r * cos(a), y + 0.8 * r * sin(a), z + 6, 0.14],
          ],
          glow,
        );
      orb(x, y, z + 7, 2.2);
    }
    c.save();
    c.translate(0, h * (reduced ? 0 : 0.016 * v + (b.phase === 'recoil' ? 0.05 * sin(b.left * 5) : 0)));
    // Backlight is drawn behind the silhouette, then the solid mesh.
    const halo = c.createRadialGradient(0, 0, h * 0.07, 0, 0, h * 0.71);
    halo.addColorStop(0, spec.color + '88');
    halo.addColorStop(1, spec.color + '00');
    c.fillStyle = halo;
    c.fillRect(-h * 0.72, -h * 0.72, h * 1.44, h * 1.44);
    switch (b.id) {
      case 0: {
        mantle(54, silk);
        claws(57, iron);
        tube(
          [
            [0, 44, 0, 24],
            [0, 48, 0, 25],
            [0, 53, 0, 19],
            [0, 76, 0, 14],
            [0, 84, 0, 10],
            [0, 86, 0, 0],
          ],
          brass,
          22,
        );
        for (const y of [47, 51, 68, 76, 82]) {
          const r = y === 47 ? 25 : y === 51 ? 22 : y === 68 ? 16 : y === 76 ? 14 : 12;
          tube(
            [
              [0, y - 1, 0, r],
              [0, y + 1, 0, r],
            ],
            iron,
            22,
          );
        }
        arc(0, 88, 0, 8, 2.6, brass);
        const u = 11 * sin(t * (f ? 5 : 2));
        tube(
          [
            [0, 47, 0, 2],
            [u, 29, 11, 1.7],
          ],
          brass,
        );
        oval([u, 28, 11], [6, 7, 6], rim);
        for (const a of sides) {
          tube(
            [
              [4 * a, 58, 18, 1.5],
              [12 * a, 62, 12, 2],
              [15 * a, 67, 7, 0.2],
            ],
            black,
          );
          orb(a * 8, 60, 16, 2.1);
          for (let j = 0; j < 6; j++) arc(a * (24 + j * 2), 49 - j * 5, 6, 3, 0.8, brass, 0, tau, 10);
        }
        break;
      }
      case 1: {
        roots(44, 11, 62, silk);
        for (let j = 0; j < 14; j++) {
          const a = (j * tau) / 14 + t * 0.29,
            r = 37 + 3 * sin(j + t);
          const x = cos(a) * r,
            y = 58 + sin(a) * r;
          tube(
            [
              [13 * cos(a), 58 + 13 * sin(a), -5, 4],
              [28 * cos(a - 0.3), 58 + 28 * sin(a - 0.3), -2, 2],
              [x, y, 4, 1.2],
            ],
            silk,
          );
          oval([x, y, 4], [5, 4, 4], bone);
          orb(x, y, 8, 2.1);
        }
        for (let j = 0; j < 3; j++) arc(0, 58, j, 24 + j * 3, 1.5, j === 1 ? brass : iron);
        oval([0, 58, 5], [24, 18 + 6 * f, 15], bone, 22);
        oval([0, 58, 16], [13, 13, 6], accent, 18);
        oval([2 * v, 58, 21], [4 + 2 * hit, 12, 3], black);
        orb(2 * v + 3, 64, 24, 2.2, [255, 246, 194, -1]);
        break;
      }
      case 2: {
        oval([0, 55, -16], [24, 27, 24], iron, 18);
        for (const a of sides)
          for (let i = 0; i < 4; i++) {
            const u = sin(t * 2.7 + i * 2 + a),
              x = (32 + i * 9) * a,
              y = 94 - i * 9 + 4 * u,
              z = i * 13 - 20;
            tube(
              [
                [0, 44, 0, 7],
                [a * (21 + i * 4), 54, z, 5],
                [x, y, z, 3],
                [x + a * 6, 42, z + 7, 2.3],
                [x - a * 8, 6 + 8 * Math.max(0, u), z + 19 + 11 * hit, 0.1],
              ],
              iron,
            );
            oval([x, y, z], [3.8, 4.6, 4], accent);
            tube(
              [
                [x, y, z, 2],
                [x + a * 5, y + 7, z, 0.1],
              ],
              bone,
            );
          }
        oval([0, 43, 12], [18, 16, 18], rim, 18);
        for (const a of sides) {
          fang(a * 12, 39, 26, 19, -a);
          for (let j = 0; j < 3; j++) orb(a * (4 + j * 4), 49 - j * 2, 30 - j * 1.7, 3 - j * 0.44);
        }
        break;
      }
      case 3: {
        roots(49, 13, 89, accent);
        tube(
          [
            [0, 25, 0, 11],
            [0, 49, -2, 20],
            [0, 61, 0, 24],
            [0, 79, 0, 16],
            [0, 86, -7, 1],
          ],
          steel,
          18,
        );
        for (const a of sides) {
          for (let i = 0; i < 7; i++)
            tube(
              [
                [a * 13, 57 + i * 2, 2, 5],
                [a * 29, 44 + i * 4, -5, 4],
                [a * (49 + v * 5), 36 + i * 8, -13, 0.06],
              ],
              i % 2 ? steel : accent,
            );
          orb(a * 10, 66, 21, 3.4);
        }
        oval([0, 51, 18], [15, 11 + 3 * hit, 8], black, 14);
        for (let i = -4; i <= 4; i++) fang(i * 3, 59 - Math.abs(i), 24, 8 + 3 * cos(i), 0);
        tube(
          [
            [0, 71, 2, 3],
            [-5, 96, 10, 2],
            [6, 99, 19, 1],
            [9 + v * 3, 85, 27, 0.88],
          ],
          iron,
        );
        orb(9 + v * 3, 85, 27, 4);
        break;
      }
      case 4: {
        mantle(53, iron);
        claws(53, brass);
        dial(0, 61, 27, 5, 1.6 + f);
        for (const a of sides) dial(a * 31, 75, 13, -4, -a * 2);
        const x = 23 * sin(t * 2.7);
        tube(
          [
            [0, 60, 0, 1.8],
            [x, 14, 0, 1.2],
          ],
          brass,
        );
        oval([x, 14, 0], [7, 7, 3], brass);
        orb(x, 14, 4, 2.3);
        break;
      }
      case 5: {
        mantle(55, iron);
        claws(53, rim);
        for (const a of sides) {
          tube(
            [
              [a * 7, 63, 0, 5],
              [a * 27, 74, -4, 4],
              [a * 39, 84, -6, 2.5],
              [a * 44, 100, -2, 0.05],
            ],
            bone,
          );
          for (let i = 0; i < 4; i++)
            tube(
              [
                [a * (13 + i * 6), 65 + i * 4, -3, 2.7],
                [a * (23 + i * 8), 75 + i * 5, -3, 2],
                [a * (20 + i * 9), 93 + i * 2, -3, 0.05],
              ],
              bone,
            );
          for (let i = 0; i < 6; i++)
            tube(
              [
                [0, 51 - i * 4, 2, 2],
                [a * (22 - i * 2), 44 - i * 4, 4, 1.9],
                [a * 4, 38 - i * 4, 14, 0.04],
              ],
              rim,
            );
        }
        mask(0, 63, 9, 1.39);
        for (const a of sides) fang(7 * a, 56, 19, 17, -a);
        break;
      }
      case 6: {
        mantle(57, silk, 1.64);
        for (let j = -1; j <= 1; j++) {
          const x = j * 29,
            y = 69 - 11 * Math.abs(j) + 6 * sin(j * 2 + t * 1.6);
          arc(x, y, -4, 18, 1.2, brass);
          mask(x, y, 2, 1.18, j === 0 ? bone : steel);
          for (const a of sides)
            tube(
              [
                [x + 7 * a, y - 6, 5, 2.2],
                [x + 14 * a, 23, 1, 1.6],
                [x + 22 * a + 5 * v, 8, 6, 0.12],
              ],
              accent,
            );
        }
        break;
      }
      case 7: {
        roots(45, 12, 90, moss);
        for (let i = -3; i <= 3; i++)
          tube(
            [
              [i * 6, 23, 0, 5],
              [i * 2.6, 44, 3, 4],
              [i * 5, 64, -4, 3],
              [i * 6, 88 - 4 * Math.abs(i), 0, 0.1],
            ],
            i % 2 ? moss : rim,
          );
        for (const a of sides)
          for (let j = 0; j < 4; j++) {
            const x = a * (23 + j * 11),
              y = 94 - j * 8 + 2 * v;
            tube(
              [
                [0, 39, 0, 4],
                [x * 0.66, y - 22, -7, 3.6],
                [x, y - 8, 0, 2],
                [x - a * 4, y + 6, 6, 0.03],
              ],
              moss,
            );
            tube(
              [
                [x * 0.66, y - 22, -7, 2.2],
                [x + a * 9, y - 13, 1, 1.4],
                [x + a * 16, y + 2, 1, 0.1],
              ],
              rim,
            );
            tube(
              [
                [x, y - 8, 0, 0.7],
                [x + 2 * v, y - 33, 4, 0.4],
              ],
              moss,
            );
            orb(x + 2 * v, y - 33, 4, 2.6);
          }
        mask(0, 55, 10, 1.25, steel);
        break;
      }
      case 8: {
        for (const a of sides) {
          const flap = 0.43 + 0.53 * sin(t * 3.9);
          for (let j = 0; j < 15; j++) {
            const angle = 0.84 - j * 0.13,
              r = j < 8 ? 69 - j * 2 : 43 + 3 * (j - 8);
            const x = cos(angle) * r * a * cos(flap),
              y = 52 + sin(angle) * r,
              z = sin(flap) * r;
            tube(
              [
                [a * 4, 52, -4, 2],
                [x * 0.72, 52 + (y - 52) * 0.72, z * 0.72, 5.7],
                [x, y, z, 0.04],
              ],
              j % 3 ? accent : steel,
              7,
              0.45,
            );
            if (j % 3 === 0) orb(x * 0.82, 52 + (y - 52) * 0.82, z * 0.82 + 4, 2.1);
          }
          tube(
            [
              [a * 4, 64, 3, 2],
              [a * 10, 88, 10, 1.3],
              [a * 25, 97, 5, 0.16],
            ],
            bone,
          );
        }
        for (let j = 0; j < 8; j++) oval([0, 26 + j * 5, 2], [4 + j * 0.83, 6, 8], j % 2 ? iron : rim);
        mask(0, 67, 10, 1);
        break;
      }
      case 9: {
        mantle(60, silk, 1.33);
        claws(54, brass);
        for (let j = 0; j < 12; j++) {
          const a = (tau * j) / 12 + t * 0.28;
          arc(0, 56, -8, 39, 1.45, brass, a, 0.43, 7);
          tube(
            [
              [cos(a) * 27, 56 + sin(a) * 27, -9, 4],
              [cos(a) * 48, 56 + sin(a) * 48, -8, 0.14],
            ],
            iron,
          );
        }
        for (const a of sides)
          for (let j = 0; j < 6; j++) {
            tube(
              [
                [a * 10, 52 - j * 3, 0, 3],
                [a * (32 + j * 5), 56 - j * 4, -3, 5],
                [a * (44 + j * 5), 86 - j * 12, -8, 0.05],
              ],
              j % 2 ? iron : brass,
            );
          }
        mask(0, 64, 9, 1.2, iron);
        for (let j = -2; j <= 2; j++) {
          tube(
            [
              [j * 5, 74, 13, 3.8],
              [j * 7, 82, 12, 3.3],
              [j * 9, 99 - 4 * Math.abs(j), 11, 0.06],
            ],
            brass,
          );
          orb(j * 6, 80, 16, 1.56);
        }
        dial(0, 37, 11, 9, -3);
        break;
      }
    }
    if (b.phase === 'expose') {
      arc(0, 50, 45, 11, 1.3, glow);
      orb(0, 50, 47, 4 + 2 * b.charge);
    }
    mesh.finish(c, 0, h / 2, h);
    c.restore();
  }
  return { paint };
})();
