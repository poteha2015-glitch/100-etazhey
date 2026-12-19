/* Each apparition is authored once in local space, with the floor at y = 0.
   The pale horizontal fissure ties the silhouettes to the original Shadows. */
(() => {
  'use strict';
  const ink = '#0c1114', coal = '#1a2124', slate = '#303a3d', edge = '#52605e';
  const pewter = '#78877a', brass = '#ac8956', light = '#e0edbc';
  const sides = [-1, 1];
  const limb = (name, side) => name + (side < 0 ? 'L' : 'R');

  // A tapered, four-sided fold with a ridge a third of the way along it.
  function shard(m, a, b, width, color, depth = width * .54) {
    const [x, y, z] = b.map((v, i) => v - a[i]);
    const len = Math.hypot(x, y, z), flat = Math.hypot(x, y);
    const u = [-y / flat, x / flat, 0];
    const v = [-x * z / flat / len, -y * z / flat / len, flat / len];
    const ring = [[u, width], [v, depth], [u, -width], [v, -depth]].map(([axis, size]) =>
      axis.map((n, i) => a[i] * .64 + b[i] * .36 + n * size));
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 4];
      m.face([a, q, p], color);
      m.face([b, p, q], color);
    });
  }

  function eye(m, x, y, z, w, h, color = light) {
    m.ellipsoid([x, y, z], [w * 1.28, h * 2.15, .022], ink, 8, 4);
    // Recessed ends, raised centre. Keep the slit readable down the corridor.
    const tip = [x, y, z + .025];
    const rim = [[-1, 0], [-.34, -1], [.38, -.85], [1, .2], [.22, 1], [-.54, .82]];
    const points = rim.map(([u, v]) => [x + w * u, y + h * v, z + (Math.abs(u) === 1 ? .015 : .022)]);
    points.forEach((p, i) => m.face([tip, p, points[(i + 1) % points.length]], color, .98));
    m.face([[x, y - h, z + .026], [x + w * .09, y, z + .026],
      [x, y + h, z + .026], [x - w * .1, y, z + .026]], ink);
  }

  function fingers(m, wrist, s) {
    const [x, y, z] = wrist;
    for (let i = -1; i <= 1; i++) {
      const joint = [x + i * .023, y - .045, z + .018];
      m.tube([wrist, joint, [joint[0] - s * .018, y - .106 + Math.abs(i) * .022, z + .063]],
        [.011, .008, .001], i === s ? slate : coal, 5);
    }
  }

  function listener(m) {
    m.lathe([[.355, .084, .055], [.45, .068, .06], [.58, .08, .045, 0, -.015],
      [.7, .116, .063], [.747, .124, .055], [.79, .04, .044], [.847, .026, .024]], coal);
    for (const s of sides) {
      // Raised shoulders, narrow hanging coat and unnaturally long knuckles.
      shard(m, [s * .129, .75, .02], [s * .013, .448, .056], .054, slate);
      shard(m, [s * .066, .529, .033], [s * .102, .228, -.059], .041, ink);
      shard(m, [s * .023, .767, .045], [s * .012, .6, .067], .013, edge);
      const shoulder = [s * .112, .725, 0], wrist = [s * .202, .263, .013];
      m.group(limb('arm', s), shoulder, () => {
        m.tube([shoulder, [s * .149, .646, -.012], [s * .161, .514, -.05],
          [s * .182, .439, -.028], wrist], [.046, .036, .021, .026, .014], coal);
        shard(m, [s * .131, .738, .029], [s * .17, .49, -.033], .016, slate);
        fingers(m, wrist, s);
      });
      const hip = [s * .049, .391, 0];
      m.group(limb('leg', s), hip, () => {
        m.tube([hip, [s * .065, .218, .022], [s * .078, .153, -.01], [s * .083, .024, -.03],
          [s * .087, .016, .07]], [.045, .031, .031, .019, .015], coal);
      });
    }
    m.group('head', [0, .8, 0], () => {
      m.lathe([[.793, .022, .025, -.009, .063], [.848, .052, .052, 0, .05],
        [.942, .063, .061, .016, .031], [.981, .044, .044, .02, .026],
        [1, .015, .015, .019, .026]], slate);
      for (const s of sides) shard(m, [.009 + s * .052, .905, .073],
        [-.006 + s * .012, .798, .093], .019, coal);
      eye(m, .009, .906, .081, .046, .006, '#c6d6ad');
    });
  }

  function silent(m) {
    // Split bell silhouette, individual tattered folds below the cinched waist.
    m.lathe([[.042, .18, .109, 0, -.06], [.178, .132, .095, .014, -.052],
      [.365, .078, .069, -.009, -.009], [.55, .142, .097], [.66, .16, .088],
      [.724, .062, .068]], coal, 12);
    for (let i = 0; i < 10; i++) {
      const x = Math.sin(i * Math.PI / 5), z = Math.cos(i * Math.PI / 5);
      m.tube([[.059 * x, .393, .052 * z], [.124 * x, .199, .085 * z - .039],
        [.207 * x - .014, .062, .117 * z - .061], [.27 * x - .033, .02 + (i % 3) * .019, .15 * z - .07]],
        [.021, .037, .043, .001], i % 2 ? ink : slate, 5);
    }
    for (const s of sides) {
      shard(m, [s * .169, .667, .007], [-s * .036, .372, .077], .067, slate);
      shard(m, [s * .147, .593, .086], [-s * .018, .407, .087], .017, edge);
      const shoulder = [s * .129, .613, 0], wrist = [s * .313, .364, .061];
      m.group(limb('arm', s), shoulder, () => {
        m.tube([shoulder, [s * .219, .537, -.054], [s * .251, .419, -.036], wrist],
          [.075, .05, .027, .018], coal);
        shard(m, [s * .178, .63, -.018], [s * .258, .287, -.135], .06, slate);
        fingers(m, wrist, s);
      });
    }
    m.group('head', [0, .636, 0], () => {
      m.lathe([[.59, .136, .097], [.66, .173, .132], [.767, .141, .115, -.014],
        [.881, .085, .079, -.014, -.026], [1, .006, .006, .03, -.073]], slate);
      m.ellipsoid([-.01, .697, .106], [.117, .123, .064], ink, 10, 5);
      for (const s of sides) {
        shard(m, [-.015, .879, .048], [s * .153, .589, .124], .052, edge);
        shard(m, [s * .146, .679, .121], [s * .039, .503, .133], .05, coal);
      }
      eye(m, -.01, .708, .155, .076, .012);
    });
  }

  function hearing(m) {
    // A hollow resonator carried on four fine stilts.
    shard(m, [-.063, .916, -.024], [.02, .134, .027], .258, slate, .173);
    for (const s of sides) {
      const joint = [s * .101, .481, -.015];
      m.group(limb('leg', s), joint, () => {
        m.tube([joint, [s * .242, .38, -.074], [s * .166, .237, -.115],
          [s * .096, .007, -.038]], [.044, .029, .016, .002], coal, 6);
        shard(m, [s * .248, .399, -.082], [s * .157, .205, -.13], .024, edge);
      });
      m.group(limb('paw', s), joint, () => {
        m.tube([joint, [s * .332, .526, .026], [s * .313, .212, .081],
          [s * .363, .137, .13]], [.053, .03, .014, .002], slate, 6);
        shard(m, [s * .313, .39, .061], [s * .287, .078, .144], .021, coal);
      });
      m.group(limb('ear', s), [s * .142, .627, 0], () => {
        const tip = [s * .363, s < 0 ? .966 : .917, -.114];
        shard(m, [s * .062, .447, .04], tip, .139, edge, .097);
        shard(m, [s * .088, .473, .1], tip, .106, ink, .096);
        shard(m, [s * .144, .56, .143], [s * .314, .839, -.021], .028, pewter);
        for (let i = 0; i < 3; i++) {
          shard(m, [s * (.18 + .035 * i), .572 + .049 * i, .12 - .019 * i],
            [s * (.271 + .022 * i), .597 + .059 * i, .026], .014, slate);
        }
      });
      for (let i = 0; i < 3; i++) {
        const d = .538 - .068 * i;
        shard(m, [s * (.231 - i * .042), d, .056], [0, d - .158, .117 - i * .014],
          .036, i % 2 ? edge : coal);
      }
    }
    shard(m, [-.071, .9, .052], [0, .397, .141], .124, coal, .109);
    eye(m, -.027, .607, .172, .092, .013);
  }

  function pursuer(m) {
    m.ellipsoid([0, .52, -.071], [.185, .241, .237], coal, 9, 6);
    for (const s of sides) {
      // Opposite front and rear limbs take the weight together.
      for (const front of [true, false]) {
        const z = front ? .124 : -.18, hip = [s * .119, front ? .545 : .469, z];
        m.group(limb(front ? 'paw' : 'leg', s), hip, () => {
          const knee = [s * (front ? .264 : .199), .323, z + (front ? -.091 : .109)];
          const ankle = [s * (front ? .302 : .152), .077, z + (front ? .012 : -.062)];
          m.tube([hip, knee, [ankle[0], .16, ankle[2] - .079], ankle,
            [ankle[0] + .029 * s, .029, ankle[2] + .103]], [.086, .052, .028, .036, .018], slate);
          shard(m, [knee[0], .425, knee[2]], [ankle[0], .164, ankle[2] - .049], .051, coal);
          for (const i of sides) shard(m, ankle, [ankle[0] + i * .043, .011, ankle[2] + .147], .024, edge);
        });
      }
      for (let j = 0; j < 4; j++) {
        shard(m, [.09 * s, .81 - j * .08, .008], [(.241 + j * .018) * s, .693 - j * .124, -.153],
          .095, j % 2 ? coal : slate);
      }
    }
    m.group('head', [0, .628, .062], () => {
      m.lathe([[.476, .049, .057, 0, .142], [.639, .187, .147, 0, .132],
        [.752, .164, .124, 0, .111], [.837, .076, .066, 0, .087]], slate, 8);
      for (const s of sides) {
        const tip = [s * .217, s < 0 ? .98 : .965, -.007];
        shard(m, [s * .062, .666, .148], tip, .085, edge);
        shard(m, [s * .091, .718, .162], tip, .044, ink);
        shard(m, [s * .186, .71, .15], [s * .138, .448, .182], .07, coal);
        shard(m, [s * .168, .701, .21], [0, .659, .31], .039, edge);
        eye(m, .102 * s, .624, .259, .047, .013);
      }
      m.tube([[0, .55, .181], [0, .508, .302], [0, .497, .372]], [.086, .067, .055], ink, 7);
      m.tube([[0, .632, .181], [0, .592, .288], [0, .556, .376]], [.117, .081, .069], slate, 7);
      m.ellipsoid([0, .565, .387], [.065, .046, .036], coal, 7, 4);
      for (const s of sides) shard(m, [s * .053, .539, .34], [s * .044, .445, .352], .013, pewter);
    });
  }

  function eclipse(m, first) {
    // The light-distorting Shadow and the First Shadow share a seed-shaped body.
    const cy = first ? .567 : .526;
    m.lathe([[cy - .326, .035, .031], [cy - .192, .142, .106], [cy, .199, .151],
      [cy + .191, .147, .124], [cy + .287, .056, .049]], coal, 12);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const y = cy + .103 - .081 * i;
        shard(m, [s * (.201 - .013 * i), y, .056], [0, y - .158, .147 - .016 * i],
          .044, i % 2 ? slate : edge);
      }
      for (const tier of first ? [1, -1] : [1, 0, -1]) {
        const joint = [s * .102, cy + tier * .117, -.023];
        const bend = [s * (tier ? .283 : .39), cy + tier * .23, -.081];
        const hand = [s * (tier ? .321 : .406), tier > 0 ? .844 : tier < 0 ? .117 : cy - .056, .048];
        m.group(limb(['lower', 'middle', 'upper'][tier + 1], s), joint, () => {
          m.tube([joint, bend, hand], [.061, .033, .016], slate);
          shard(m, bend, [bend[0] + .047 * s, bend[1] + .067 * tier - .022, bend[2] - .035], .023, edge);
          shard(m, [hand[0], hand[1] - tier * .053, hand[2] - .03],
            [hand[0] - s * .109, hand[1] + tier * .026 - .054, .187], .038, first ? brass : edge);
          shard(m, hand, [hand[0] - s * .077, hand[1] + tier * .073 + .023, .164], .029, coal);
        });
      }
    }
    if (first) {
      // A broken clock dial, echoing the loop at the top of the hotel.
      m.group('dial', [0, .678, -.146], () => {
        const point = (angle, r) => [Math.sin(angle) * r, .678 + Math.cos(angle) * r, -.146];
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6;
          if (i !== 2 && i !== 8) m.tube([point(a, .26), point(a + Math.PI / 12, .26),
            point(a + Math.PI / 6, .26)], .012, brass, 5);
          shard(m, point(a, .222), point(a, i % 3 ? .297 : .322), i % 3 ? .012 : .022, brass);
        }
      });
      for (let i = -2; i <= 2; i++) {
        shard(m, [i * .049, .429, .02], [i * .082, .004 + Math.abs(i) * .041, -.038],
          .044, i % 2 ? coal : slate);
      }
      // The final Shadow carries a key-shaped brass pendulum below its mask.
      m.group('pendulum', [0, .391, .15], () => {
        m.tube([[0, .391, .15], [.038, .341, .15], [0, .291, .15],
          [-.038, .341, .15], [0, .391, .15]], .008, brass, 5);
        m.tube([[0, .293, .15], [0, .167, .15]], .009, brass, 5);
        for (const y of [.178, .207]) m.box([.015, y, .15], [.034, .015, .015], brass);
      });
    }
    m.group('head', [0, cy, 0], () => {
      const y = cy + .066;
      m.ellipsoid([0, y, .138], [.155, .134, .093], ink, 10, 6);
      for (let i = -3; i <= 3; i++) {
        const d = Math.abs(i);
        shard(m, [i * .041, y + .048, .23 - .019 * d], [i * .072, cy + .338 - .033 * d, .071],
          .035, first && i % 2 === 0 ? brass : edge);
        shard(m, [i * .044, y - .038, .223 - .018 * d], [i * .03, y - .249 + .036 * d, .141],
          .026, i % 2 ? slate : edge);
      }
      eye(m, 0, y, .218, .108, first ? .03 : .021, first ? '#ffe5a3' : light);
    });
  }

  globalThis.Hotel3D.shadows = (mesh, kind) => {
    if (kind === 0) listener(mesh);
    else if (kind === 1) silent(mesh);
    else if (kind === 2) hearing(mesh);
    else if (kind === 3) pursuer(mesh);
    else eclipse(mesh, kind === 5);
  };

  globalThis.Hotel3D.poseShadow = (kind, part, time, moving) => {
    const s = part.endsWith('L') ? -1 : 1;
    const slow = Math.sin(time * 1.67 + kind), wave = Math.sin(time * 2.3 + s);
    const step = moving ? Math.sin(time * (kind === 3 ? 9 : 5)) * s : 0;
    if (part === 'head') return [.034 * slow, .118 * Math.sin(time * 1.23), -.073 * slow, 0, .003 * slow - .003, 0];
    if (part === 'dial') return [0, 0, .24 * slow, 0, 0, 0];
    if (part === 'pendulum') return [0, 0, .29 * Math.sin(time * 3.14), 0, 0, 0];
    switch (part.slice(0, -1)) {
      case 'arm': return [.26 * step + .055 * wave, 0, .046 * slow * s, 0, 0, 0];
      case 'paw': return [.36 * step, 0, .038 * wave, 0, .044 * Math.max(0, step), 0];
      case 'leg': return [-.34 * step, 0, .02 * wave, 0, .024 * Math.max(0, -step), 0];
      case 'ear': return [wave * .07, s * .167 * wave, slow * .135 * s, 0, 0, 0];
      case 'upper': return [.23 * wave, .114 * slow, s * .177 * slow, 0, 0, 0];
      case 'middle': return [-.23 * slow, .176 * wave, s * .23 * wave, 0, 0, 0];
      case 'lower': return [.198 * slow, -.124 * wave, s * .102 * slow, 0, 0, 0];
      default: return null;
    }
  };
})();
