const assert = require('node:assert/strict');
const test = require('node:test');
const H = require('./hotel.js');

function setup(floor = 1, coop = false) {
  const w = H.create(floor, coop);
  H.join(w, 'one');
  if (coop) H.join(w, 'two');
  return { w, p: w.players.one, q: w.players.two };
}
function earned(w, award, player) {
  return w.events.some((e) => e.award === award && e.to === player?.slot);
}
function moveTo(w, point) {
  const p = w.players.one;
  for (const waypoint of H.route(w, p, point)) {
    for (let i = 0; i < 30 && H.distance(p, waypoint) > 0.05; i++) {
      const d = H.distance(p, waypoint);
      H.tick(w, { one: { x: (waypoint.x - p.x) / d, y: (waypoint.y - p.y) / d, sneak: true } }, 0.05);
    }
    assert.ok(
      H.distance(p, waypoint) < 0.07,
      'blocked on floor ' + w.floor + ' at ' + JSON.stringify(waypoint),
    );
  }
}

function take(w, p, spot) {
  assert.equal(spot.got, false);
  const target = H.actionTarget(w, p);
  assert.equal(
    target?.spot,
    spot,
    'selected ' + target?.type + ' instead of ' + spot.item + ' on ' + w.floor,
  );
  if (spot.drawer) {
    assert.equal(target.type, 'drawer');
    H.act(w, p, 'use');
    assert.equal(spot.opened, w.time);
    assert.equal(spot.got, false);
    assert.equal(H.actionTarget(w, p)?.spot, spot);
  }
  assert.equal(H.actionTarget(w, p)?.type, 'take');
  H.act(w, p, 'use');
  assert.equal(spot.got, true);
}
const Night = require('./night.js');
function useDevice(w, p, d) {
  Object.assign(p, { x: d.x, y: d.y });
  assert.equal(H.actionTarget(w, p)?.spot, d);
  H.act(w, p, 'use');
}
function solve(w, p) {
  const a = w.night;
  if (a.mode === 'chase') {
    for (const v of H.route(w, p, w.door)) {
      for (let j = 0; j < 20 && H.distance(p, v) > 0.09; j++) {
        const d = H.distance(v, p);
        H.tick(w, { one: { x: (v.x - p.x) / d, y: (v.y - p.y) / d } }, 0.05);
      }
      assert.ok(H.distance(p, v) < 0.12, 'obstruction on ' + w.floor);
    }
    assert.ok(a.started && a.done);
  } else if (a.mode === 'boss') {
    const b = a.boss;
    const input = {};
    for (let i = 0; i < 2000 && !a.done; i++) {
      const d = H.distance(p, b);
      const angle = Math.atan2(b.y - p.y, b.x - p.x);
      input.angle = angle;
      input.x = 0;
      input.y = 0;
      input.sneak = false;
      if (b.phase === 'warn') {
        if (b.attack === 'turn') input.angle += Math.PI;
        if (b.attack === 'quiet') input.sneak = true;
        if (b.attack === 'dark' && p.lamp) H.act(w, p, 'lamp');
        if (!Night.safe(p, b)) {
          if (b.attack === 'near' || b.attack === 'far') {
            const sign = b.attack === 'near' ? 1 : -1;
            input.x = (sign * (b.x - p.x)) / d;
            input.y = (sign * (b.y - p.y)) / d;
          } else if (['dash', 'run'].includes(b.attack)) {
            const side = p.mark.y > 8.5 ? -1 : 1;
            input.y = side * Math.cos(angle);
            input.x = -side * Math.sin(angle);
          }
        }
      }
      if (b.phase === 'expose' && !p.lamp) H.act(w, p, 'lamp');
      H.tick(w, { one: input }, 0.05);
    }
    assert.equal(b.hp, 0, 'boss ' + w.floor);
    assert.equal(p.hearts, 3, 'clean win ' + w.floor);
    assert.ok(b.round >= Night.bossList[b.id].hp);
  } else if (a.mode === 'power' || a.mode === 'lift') {
    for (const i of a.mode === 'power' ? a.order : [0, 1]) {
      const o = a.devices[i];
      moveTo(w, o);
      assert.equal(H.actionTarget(w, p)?.spot, o);
      H.act(w, p, 'use');
    }
  } else if (a.mode === 'code') {
    moveTo(w, a.devices[0]);
    H.act(w, p, 'use');
    moveTo(w, w.door);
    assert.equal(H.actionTarget(w, p)?.type, 'pin');
    H.act(w, p, 'pin:' + Night.digits(a).split(' ').reverse().join(''));
  }
  assert.ok(H.unlocked(w), 'locked ' + w.floor);
}
test('all ten guardians punish a failed dodge, freeze correctly and cannot die from a dark lamp', () => {
  for (let n = 10; n <= 100; n += 10) {
    const { w, p } = setup(n);
    const b = w.night.boss;
    assert.equal(b.id, n / 10 - 1);
    const hp = b.hp;
    w.freeze = 0.9;
    advance(w, 10);
    assert.equal(b.clock, 0);
    advance(w, 85);
    assert.equal(b.phase, 'warn');
    assert.equal(b.attack, Night.bossList[b.id].pattern[0]);
    b.attack = 'dash';
    advance(w, Math.ceil(b.left / 0.05) + 1);
    assert.equal(p.hearts, 2);
    assert.equal(b.hp, hp);
    b.phase = 'expose';
    b.left = 2;
    p.lamp = false;
    advance(w, 22);
    assert.equal(b.hp, hp);
    w.phase = 'playing';
    for (let j = 0; j < 2; j++) {
      b.phase = 'warn';
      b.attack = 'dash';
      b.left = 0.02;
      H.tick(w, {}, 0.05);
    }
    assert.equal(w.phase, 'lost');
  }
});
test('teammates share a boss health bar and a single opening cannot cost it two lives', () => {
  const { w, p, q } = setup(10, true);
  const b = w.night.boss;
  advance(w, 75);
  p.y += 1.3;
  advance(w, 86);
  assert.equal(b.phase, 'expose');
  assert.equal(q.hearts, 2);
  for (const actor of [p, q]) {
    actor.angle = Math.atan2(b.y - actor.y, b.x - actor.x);
    actor.lamp = true;
  }
  advance(w, 18);
  assert.equal(b.hp, 2);
  assert.equal(b.phase, 'recoil');
});
test('two different players must pull the lift levers before timeout, with a solo fallback', () => {
  const { w, p, q } = setup(6, true);
  const [left, right] = w.night.devices;
  useDevice(w, p, left);
  useDevice(w, p, right);
  assert.ok(!w.night.done);
  w.time += 41;
  H.tick(w, {}, 0.01);
  assert.equal(w.night.first, null);
  useDevice(w, q, right);
  useDevice(w, p, left);
  assert.ok(w.night.done);
  const team = setup(6, true);
  useDevice(team.w, team.p, team.w.night.devices[0]);
  H.leave(team.w, 'two');
  useDevice(team.w, team.p, team.w.night.devices[1]);
  assert.ok(team.w.night.done);
});
test('phones, panels and locks reject incorrect order or remote guesses and survive a reload', () => {
  const { w, p } = setup(4);
  const code = 'pin:' + w.night.pin;
  Object.assign(p, w.door);
  H.act(w, p, code);
  assert.ok(!w.night.done);
  useDevice(w, p, w.night.devices[0]);
  H.act(w, p, code);
  assert.ok(!w.night.done);
  const copy = H.create(4, false, w.seed);
  H.restoreSearch(copy, H.checkpoint(w));
  H.join(copy, 'one');
  const player = copy.players.one;
  Object.assign(player, copy.door);
  H.act(copy, player, 'pin:000');
  assert.ok(!copy.night.done);
  H.act(copy, player, code);
  assert.ok(copy.night.done);
  const power = setup(2),
    a = power.w.night;
  useDevice(power.w, power.p, a.devices[a.order[0]]);
  useDevice(power.w, power.p, a.devices[a.order[2]]);
  assert.equal(a.step, 0);
});
test('the first call reveals the keys and an active collapse overtakes a stationary player', () => {
  const { w, p } = setup(1);
  advance(w, 48);
  assert.equal(w.night.fx.kind, 'ring');
  useDevice(w, p, w.night.devices[0]);
  assert.equal(w.night.fx.kind, 'visitor');
  assert.ok(p.compass > 0);
  const chase = setup(3);
  chase.p.x = 4;
  advance(chase.w, 175);
  assert.equal(chase.w.phase, 'lost');
});
test('the two gaze rules react to opposite directions and never reach through walls', () => {
  for (const n of [5, 9]) {
    const { w, p } = setup(n);
    Object.assign(w.monsters[0], { x: 5.5, y: 4.5 });
    p.shield = 0;
    const danger = n === 5 ? 0 : Math.PI;
    H.tick(w, { one: { sneak: true, angle: danger } }, 0.05);
    assert.ok(p.stare > 0);
    H.tick(w, { one: { sneak: true, angle: Math.PI - danger } }, 0.05);
    assert.equal(p.stare, 0);
    w.grid[4] = w.grid[4].slice(0, 3) + '#' + w.grid[4].slice(4);
    H.tick(w, { one: { sneak: true, angle: danger } }, 0.05);
    assert.equal(p.stare, 0);
  }
});

test('all 100 floors can be completed using the appropriate objective and exit', () => {
  for (let floor = 1; floor <= 100; floor++) {
    const { w, p } = setup(floor);
    assert.equal(new Set(w.grid.map((r) => r.length)).size, 1);
    assert.equal(w.keys.length, w.night.mode === 'keys' ? 3 : 0);
    assert.equal(H.unlocked(w), false);
    assert.ok(w.keys.every((k) => k.item === 'key' && k.drawer && k.opened === null && !k.got));
    assert.equal(H.route(w, p, w.batteries[0]).length, 0);
    for (const item of [
      ...w.closets,
      ...w.monsters,
      ...w.keys,
      ...w.night.devices,
      w.door,
      ...w.panels,
      ...w.batteries.slice(1),
    ]) {
      assert.ok(H.route(w, p, item).length, 'inaccessible item on ' + floor);
    }
    if (w.night.mode !== 'keys') solve(w, p);
    else if (floor === 13) {
      for (let i = 0; i < 3; i++) {
        assert.deepEqual(H.activeKeys(w), [w.keys[i]]);
        assert.deepEqual(
          H.spots(w).filter((o) => o.item === 'key'),
          w.keys.slice(0, i + 1),
        );
        moveTo(w, w.keys[i]);
        take(w, p, w.keys[i]);
        if (i === 2) break;
        moveTo(w, { x: 15.5, y: p.y });
        for (let n = 0; n < 20 && w.loop === i; n++) H.tick(w, { one: { x: 1, y: 0, sneak: true } }, 0.05);
        assert.equal(w.loop, i + 1);
      }
    } else {
      if (w.night.gaze) p.shield = 300; // Path test; gaze danger is tested independently.
      for (const k of w.keys) {
        moveTo(w, k);
        take(w, p, k);
      }
    }
    if (w.night.mode === 'keys') {
      assert.equal(H.count(w), 3);
      assert.ok(earned(w, 'keys'));
    }
    moveTo(w, w.door);
    H.act(w, p, 'use');
    assert.equal(w.phase, floor === 100 ? 'won' : 'next', 'floor ' + floor);
    if (H.special[floor] || floor === 100) assert.ok(earned(w, String(floor)));
  }
});

test('the front of each searchable cabinet and desk can be targeted without collecting anything', () => {
  for (let n = 1; n <= 100; n++) {
    const w = H.create(n, false, 712);
    H.join(w, 'one');
    const p = w.players.one;
    for (const o of [...H.spots(w), ...w.night.devices]) {
      if (o === w.batteries[0]) continue; // Secret passage is still sealed.
      Object.assign(p, { x: o.x + 1.14 * o.dx, y: o.y + 1.14 * o.dy, angle: Math.atan2(-o.dy, -o.dx) });
      assert.ok(!H.wall(w, p.x, p.y));
      const target = H.actionTarget(w, p);
      assert.equal(target?.spot, o, 'floor ' + n + ' ' + o.item);
      if (o.type) {
        assert.equal(target.type, 'device');
        continue;
      }
      assert.equal(target.type, o.drawer ? 'drawer' : 'take');
      assert.ok(!o.got && o.opened === null);
    }
  }
});

test('one player can open a key drawer for a friend and only the finder gets credit', () => {
  const { w, p, q } = setup(1, true);
  const [key, next] = w.keys;
  for (const player of [p, q]) Object.assign(player, { x: key.x, y: key.y });
  H.tick(w, {}, 0.01);
  assert.equal(key.opened, null);
  assert.equal(H.glows(w, p, key), false);
  q.compass = 2;
  assert.ok(H.glows(w, q, key));
  w.time = 25;
  assert.ok(H.glows(w, p, key));
  H.act(w, p, 'use');
  assert.equal(H.count(w), 0);
  assert.equal(H.actionTarget(w, q).type, 'take');
  H.act(w, q, 'use');
  H.act(w, p, 'use');
  assert.equal(H.count(w), 1);
  assert.equal(p.stats.keys, 0);
  assert.equal(q.stats.keys, 1);
  assert.ok(!H.glows(w, q, key) && !H.glows(w, p, next));
  w.time += 25;
  assert.ok(H.glows(w, p, next));
});

test('a full lamp leaves the battery for later, and open, empty and looted drawers survive a save', () => {
  const { w, p } = setup();
  const use = (o) => {
    Object.assign(p, { x: o.x, y: o.y });
    H.act(w, p, 'use');
  };
  use(w.empty);
  assert.ok(w.empty.got && w.events.at(-1).text.includes('пуст'));
  use(w.keys[0]);
  use(w.keys[0]);
  use(w.keys[1]);
  use(w.loot[0]);
  use(w.loot[0]);
  use(w.batteries[1]);
  use(w.batteries[1]);
  assert.ok(!w.batteries[1].got);
  p.charge = 15;
  use(w.batteries[1]);
  assert.equal(p.charge, 100);
  const copy = H.create(1, false, w.seed);
  H.restoreSearch(copy, JSON.parse(JSON.stringify(H.checkpoint(w))));
  assert.equal(H.count(copy), 1);
  assert.equal(copy.keys[1].got, false);
  assert.equal(copy.keys[2].opened, null);
  for (const o of [copy.keys[0], copy.keys[1], copy.empty, copy.loot[0], copy.batteries[1]])
    assert.notEqual(o.opened, null);
  assert.ok(copy.empty.got && copy.loot[0].got && copy.batteries[1].got);
  w.phase = 'lost';
  const retry = H.create(1, false, w.seed);
  H.restoreSearch(retry, H.checkpoint(w));
  assert.ok(retry.keys.every((o) => o.opened === null && !o.got));
  assert.ok(retry.loot[0].got);
});

test('continuing the loop restores the exact active drawer and the floor timer', () => {
  const { w, p } = setup(13);
  w.time = 19;
  Object.assign(p, w.keys[0]);
  take(w, p, w.keys[0]);
  p.x = 16.48;
  H.tick(w, { one: { x: 1, y: 0 } }, 0.05);
  const copy = H.create(13, false, w.seed);
  H.restoreSearch(copy, H.checkpoint(w));
  assert.equal(copy.loop, 1);
  assert.equal(H.count(copy), 1);
  assert.equal(copy.time, w.time);
  assert.equal(copy.lastKeyTime, 19);
  assert.deepEqual(H.activeKeys(copy), [copy.keys[1]]);
  assert.ok(!H.spots(copy).includes(copy.keys[2]));
});

test('the 13th floor loops until the current key is found, even for two runners', () => {
  const { w, p, q } = setup(13, true);
  p.x = q.x = 16.48;
  const forward = { x: 1, y: 0 };
  H.tick(w, { one: forward, two: forward }, 0.05);
  assert.equal(w.loop, 0);
  assert.ok(p.x < 2 && q.x < 2);
  Object.assign(q, w.keys[0]);
  H.tick(w, {}, 0.01);
  assert.equal(H.count(w), 0);
  take(w, q, w.keys[0]);
  assert.equal(H.count(w), 1);
  assert.equal(H.activeKeys(w).length, 0);
  p.x = q.x = 16.48;
  H.tick(w, { one: forward, two: forward }, 0.05);
  assert.equal(w.loop, 1);
  assert.deepEqual(H.activeKeys(w), [w.keys[1]]);
});

test('aiming at the house opens both panels and a route to the hidden battery', () => {
  for (let floor = 1; floor <= 100; floor++) {
    const { w, p } = setup(floor);
    Object.assign(p, w.panels[0], { lamp: false, angle: -Math.PI / 2 });
    H.act(w, p, 'use');
    assert.equal(w.open, false);
    H.act(w, p, 'lamp');
    p.angle = Math.PI / 2;
    assert.notEqual(H.actionTarget(w, p)?.type, 'secret');
    p.angle = -Math.PI / 2;
    H.act(w, p, 'use');
    assert.equal(w.open, true);
    assert.ok(earned(w, 'secret', p));
    for (const panel of w.panels) {
      assert.ok(H.route(w, panel, w.batteries[0]).length);
      assert.equal(H.wall(w, panel.x, 3.5), false);
    }
  }
});

test('flashlight runs out, recharges in the dark and consumes a battery only once', () => {
  const { w, p } = setup(66);
  assert.equal(p.lamp, true);
  p.charge = 0.03;
  H.tick(w, {}, 0.05);
  assert.equal(p.lamp, false);
  assert.equal(p.charge, 0);
  H.act(w, p, 'lamp');
  assert.equal(p.lamp, false);
  for (let i = 0; i < 80; i++) H.tick(w, { one: { sneak: true } }, 0.05);
  H.act(w, p, 'lamp');
  assert.equal(p.lamp, true);
  Object.assign(p, w.batteries[1]);
  H.tick(w, {}, 0.01);
  assert.ok(p.charge < 99);
  take(w, p, w.batteries[1]);
  assert.equal(p.charge, 100);
  assert.ok(w.batteries[1].got);
  p.charge = 42;
  H.tick(w, {}, 0.01);
  assert.ok(p.charge < 42);
});

test('a guest spawns a mimic that copies another slot until exposed by the beam', () => {
  const { w, p } = setup();
  assert.equal(w.monsters.length, 1);
  H.join(w, 'two');
  const m = w.monsters.find((m) => m.kind === H.twinKind);
  w.players.two.x = 10;
  Object.assign(m, { x: 4, y: 4.5 });
  H.tick(w, {}, 0.03);
  assert.equal(m.copy, w.players.two.slot);
  assert.equal(m.reveal, 0);
  p.lamp = true;
  p.angle = Math.PI;
  H.tick(w, {}, 0.03);
  assert.equal(m.reveal, 0);
  p.angle = 0;
  H.tick(w, { one: { pitch: Math.PI / 3 } }, 0.03);
  assert.equal(m.reveal, 0);
  H.tick(w, { one: { pitch: 0 } }, 0.03);
  assert.ok(m.reveal > 0);
  assert.ok(earned(w, 'twin', p));
  const x = m.x,
    y = m.y;
  H.tick(w, {}, 0.03);
  assert.equal(m.x, x);
  assert.equal(m.y, y);
  H.leave(w, 'two');
  assert.equal(w.monsters.length, 1);
  assert.deepEqual(
    setup(99).w.monsters.map((m) => m.kind),
    [1, 2, 3, 4, H.twinKind],
  );
  assert.ok(setup(41).w.monsters.some((m) => m.kind === H.twinKind));
});

test('caught friends cannot move or collect keys and must be rescued nearby before leaving', () => {
  const { w, p, q } = setup(1, true);
  p.shield = 0;
  Object.assign(w.monsters[1], { x: p.x, y: p.y });
  H.tick(w, {}, 0.02);
  assert.ok(p.caught);
  assert.equal(w.phase, 'playing');
  const pos = p.x;
  H.tick(w, { one: { x: 1, y: 0 } }, 0.05);
  assert.equal(p.x, pos);
  Object.assign(p, w.keys[0]);
  H.tick(w, {}, 0.01);
  assert.equal(H.count(w), 0);
  w.keys.forEach((k) => (k.got = true));
  Object.assign(q, w.door);
  H.act(w, q, 'use');
  assert.equal(w.phase, 'playing');
  assert.ok(p.caught);
  Object.assign(q, { x: p.x + w.keys[0].dx * 0.75, y: p.y + w.keys[0].dy * 0.75 });
  H.act(w, q, 'use');
  assert.ok(!p.caught && p.shield > 0 && q.shield > 0);
  assert.ok(earned(w, 'rescue', q));
  Object.assign(q, w.door);
  H.act(w, q, 'use');
  assert.equal(w.phase, 'next');
});

test('a solo loss, full team capture and a last survivor disconnect all have exits', () => {
  for (const coop of [false, true]) {
    const { w, p, q } = setup(1, coop);
    p.shield = 0;
    if (q) q.shield = 0;
    Object.assign(w.monsters[0], { x: p.x, y: p.y });
    H.tick(w, {}, 0.02);
    assert.equal(w.phase, coop ? 'retry' : 'lost');
  }
  const { w, p } = setup(1, true);
  p.caught = true;
  H.leave(w, 'two');
  H.tick(w, {}, 0.02);
  assert.equal(w.phase, 'retry');
});

test('anomalies expire, fake keys do not count and blackout never repeats on 66', () => {
  const { w, p } = setup(66);
  w.lastAnomaly = 'rift';
  w.nextAnomaly = 0;
  H.tick(w, {}, 0.01);
  assert.equal(w.anomaly.kind, 'mirage');
  const fake = w.anomaly.keys[0];
  Object.assign(p, fake);
  H.tick(w, {}, 0.01);
  take(w, p, fake);
  assert.ok(fake.got);
  assert.equal(H.count(w), 0);
  w.time = w.anomaly.end;
  H.tick(w, {}, 0.01);
  assert.equal(w.anomaly, null);
  assert.ok(earned(w, 'anomaly', p));
  w.nextAnomaly = 0;
  H.tick(w, {}, 0.01);
  assert.equal(w.anomaly.kind, 'rift');
});

test('closets protect their occupants and rescuers cannot reach through walls', () => {
  const { w, p, q } = setup(1, true);
  Object.assign(p, w.closets[0]);
  H.act(w, p, 'use');
  assert.equal(p.hidden, true);
  Object.assign(w.monsters[0], { x: p.x, y: p.y });
  p.shield = 0;
  H.tick(w, { one: { x: 1, y: 0 } }, 0.03);
  assert.equal(p.caught, false);
  assert.equal(p.x, w.closets[0].x);
  H.act(w, p, 'use');
  assert.equal(p.hidden, false);
  // A solid wall one tile thick lies between these two walkable tiles.
  Object.assign(p, { x: 4.15, y: 5.86, caught: true });
  Object.assign(q, { x: 4.15, y: 7.14 });
  assert.ok(H.distance(p, q) < 1.55);
  assert.equal(H.linesClear(w, p, q), false);
  H.act(w, q, 'use');
  assert.ok(p.caught);
});

test('players share pickups and exactly one mimic stays until the last guest leaves', () => {
  const { w, p, q } = setup(13, true);
  H.join(w, 'three');
  H.join(w, 'four');
  H.join(w, 'overflow');
  assert.equal(Object.keys(w.players).length, 4);
  assert.equal(w.monsters.filter((m) => m.kind === H.twinKind).length, 1);
  Object.assign(p, w.keys[0]);
  Object.assign(q, w.keys[0]);
  H.tick(w, {}, 0.01);
  assert.equal(H.count(w), 0);
  take(w, q, w.keys[0]);
  assert.equal(H.count(w), 1);
  H.leave(w, 'two');
  H.leave(w, 'three');
  assert.equal(w.monsters.filter((m) => m.kind === H.twinKind).length, 1);
  H.leave(w, 'four');
  assert.equal(w.monsters.filter((m) => m.kind === H.twinKind).length, 0);
});

const Gear = require('./gear.js');

test('every floor has six reachable coin stashes in drawers or on desks, each paid only once', () => {
  for (let floor = 1; floor <= 100; floor++) {
    const { w, p } = setup(floor);
    assert.equal(w.loot.length, 6);
    assert.equal(w.loot.filter((o) => o.drawer).length, 3);
    assert.equal(new Set(w.loot.map((o) => o.x + ',' + o.y)).size, 6);
    for (const o of w.loot) {
      assert.ok(H.route(w, w.spawn, o).length > 0);
      Object.assign(p, { x: o.x, y: o.y });
      H.tick(w, {}, 0.01);
      assert.equal(o.got, false);
      take(w, p, o);
      const balance = p.bag.coins;
      p.angle = Math.atan2(-o.dy, -o.dx);
      H.act(w, p, 'use');
      assert.notEqual(H.actionTarget(w, p)?.spot, o);
      assert.equal(p.bag.coins, balance);
      assert.equal(o.got, true);
    }
    assert.equal(p.bag.coins, 24);
  }
});

test('one full floor funds two batteries, two floors a lockpick and four the first paid skin', () => {
  const { w } = setup();
  const fullFloor = w.loot.reduce((total, o) => total + o.value, 0);
  const price = (id) => Gear.items.find((item) => item.id === id).cost;
  assert.equal(Math.floor(fullFloor / price('cell')), 2);
  assert.equal(price('pass'), fullFloor * 2);
  assert.deepEqual(
    Gear.skins.map((skin) => skin.cost / fullFloor),
    [0, 4, 8, 15, 25],
  );
  for (const id of ['shield', 'freeze']) assert.ok(price(id) > fullFloor);
});

test('every paid item and skin requires its full price and debits exactly that much', () => {
  for (const { id, cost } of [...Gear.items.slice(1), ...Gear.skins.slice(1)]) {
    const bag = Gear.restore({ coins: cost - 1 });
    const before = Gear.restore(bag);
    Gear.buy(bag, id);
    assert.deepEqual(bag, before, id);
    bag.coins++;
    Gear.buy(bag, id);
    assert.equal(bag.coins, 0, id);
    if (id in bag.stock) assert.equal(bag.stock[id], 1, id);
    else assert.equal(bag.skin, id);
  }
});

test('team pickups do not double count and shopping spends only the buyer’s coins', () => {
  const { w, p, q } = setup(1, true);
  Object.assign(p, w.loot[0]);
  Object.assign(q, w.loot[0]);
  H.tick(w, {}, 0.01);
  assert.equal(p.bag.coins, 0);
  take(w, p, w.loot[0]);
  assert.equal(p.bag.coins, 3);
  assert.equal(q.bag.coins, 3);
  H.act(w, q, 'buy:shield');
  assert.equal(q.bag.stock.shield, 0);
  H.act(w, q, 'buy:cell');
  assert.equal(q.bag.stock.cell, 0);
  assert.equal(q.bag.coins, 3);
  const drawer = w.loot.find((o) => o.drawer && o.value === 6);
  Object.assign(p, { x: drawer.x, y: drawer.y });
  take(w, p, drawer);
  assert.equal(q.bag.coins, 9);
  H.act(w, q, 'buy:cell');
  H.act(w, q, 'buy:cell');
  assert.equal(q.bag.coins, 0);
  assert.equal(q.bag.stock.cell, 1);
  assert.equal(p.bag.coins, 9);
  assert.equal(p.bag.stock.cell, 0);
  H.act(w, q, 'item:cell');
  assert.equal(q.bag.stock.cell, 1);
  q.charge = 1;
  H.act(w, q, 'item:cell');
  assert.equal(q.charge, 100);
  assert.equal(q.bag.stock.cell, 0);
});

test('effects expire, cannot be stacked, and survive neither a reset nor a floor transition', () => {
  const { w, p } = setup();
  p.shield = 0;
  for (const id of ['shield', 'speed', 'silence', 'compass', 'freeze']) {
    p.bag.stock[id] = 2;
    H.act(w, p, 'item:' + id);
    H.act(w, p, 'item:' + id);
    assert.equal(p.bag.stock[id], 1);
    assert.ok((id === 'freeze' ? w : p)[id] > 0);
  }
  const before = { ...w.monsters[0] };
  H.tick(w, { one: { x: 1, y: 0 } }, 0.05);
  assert.ok(p.x > 1.7 && p.sneak);
  assert.deepEqual(w.monsters[0], before);
  const next = H.create(2);
  H.join(next, 'one', p.bag);
  assert.equal(next.players.one.speed, 0);
  assert.equal(next.players.one.bag.stock.speed, 1);
  for (let i = 0; i < 510; i++) H.tick(w, { one: { sneak: true } }, 0.05);
  for (const id of ['shield', 'speed', 'silence', 'compass']) assert.equal(p[id], 0);
  assert.equal(w.freeze, 0);
});

test('lockpicks respect loop progress, and the lift button cannot be wasted at spawn', () => {
  const { w, p } = setup(13);
  p.bag.stock.pass = 2;
  H.act(w, p, 'item:pass');
  H.act(w, p, 'item:pass');
  assert.equal(H.count(w), 1);
  assert.equal(p.bag.stock.pass, 1);
  p.bag.stock.return = 1;
  H.act(w, p, 'item:return');
  assert.equal(p.bag.stock.return, 1);
  p.x = 15;
  H.act(w, p, 'item:return');
  assert.equal(p.x, w.spawn.x);
  assert.equal(p.bag.stock.return, 0);
});

test('cosmetics are permanent, switching is free, and corrupt save values are discarded', () => {
  const bag = Gear.restore({ coins: 609 });
  Gear.buy(bag, 'royal');
  assert.equal(bag.coins, 9);
  assert.equal(bag.skin, 'royal');
  Gear.buy(bag, 'classic');
  assert.equal(bag.skin, 'classic');
  Gear.buy(bag, 'royal');
  assert.equal(bag.coins, 9);
  const copy = Gear.restore(JSON.parse(JSON.stringify(bag)));
  assert.deepEqual(copy, bag);
  Gear.buy(copy, 'unknown');
  assert.deepEqual(copy, bag);
  const invalid = Gear.restore({
    coins: -10,
    skin: 'royal',
    owned: ['none'],
    stock: { cell: -3, pass: 2.5 },
  });
  assert.deepEqual(invalid, Gear.restore());
});

const Leaders = require('./leaders.js');

test('custom names are normalized, bounded and distinguished by slot', () => {
  const w = H.create(1, true);
  H.join(w, 'one', undefined, ' <Ёж>  М_4-2!  ');
  H.join(w, 'two', undefined, 'Ёж М_4-2');
  H.join(w, 'three', undefined, 42);
  assert.equal(H.label(w.players.one), 'Ёж М_4-2 №1');
  assert.equal(H.label(w.players.two), 'Ёж М_4-2 №2');
  assert.equal(H.label(w.players.three), 'Игрок 3');
  assert.equal(H.nickname('!'.repeat(12)), '');
  assert.equal(H.nickname('я'.repeat(80)), 'я'.repeat(16));
});

test('looking up and down is bounded and independent of walking', () => {
  const { w, p } = setup();
  const x = p.x;
  assert.equal(p.pitch, 0);
  H.tick(w, { one: { pitch: 8 } }, 0.02);
  assert.equal(p.pitch, Math.PI / 3);
  assert.equal(p.x, x);
  H.tick(w, { one: { pitch: -8, x: 1, y: 0 } }, 0.02);
  assert.equal(p.pitch, -Math.PI / 3);
  assert.equal(p.x, x + 0.05);
  H.tick(w, { one: { pitch: NaN } }, 0.02);
  assert.equal(p.pitch, -Math.PI / 3);
  Object.assign(p, w.panels[0], { lamp: true, angle: -Math.PI / 2 });
  assert.notEqual(H.actionTarget(w, p)?.type, 'secret');
  H.tick(w, { one: { pitch: 0 } }, 0.02);
  assert.equal(H.actionTarget(w, p)?.type, 'secret');
});

test('the room board credits the finder, not all recipients of the loot', () => {
  const { w, p, q } = setup(1, true);
  Object.assign(p, w.loot[0]);
  Object.assign(q, w.loot[0]);
  H.tick(w, {}, 0.01);
  take(w, p, w.loot[0]);
  assert.equal(p.bag.coins, q.bag.coins);
  assert.equal(p.stats.coins, 3);
  assert.equal(q.stats.coins, 0);
  Object.assign(q, w.keys[0]);
  H.tick(w, {}, 0.01);
  take(w, q, w.keys[0]);
  Object.assign(p, { caught: true, x: q.x, y: q.y });
  H.act(w, q, 'use');
  assert.deepEqual(q.stats, { keys: 1, rescues: 1, coins: 0 });
  assert.deepEqual(
    Leaders.room([p, q]).map((r) => [r.slot, r.points]),
    [
      [2, 25],
      [1, 3],
    ],
  );
});

test('records keep the highest completed floor per name and break ties with floor time', () => {
  const rows = [
    { nick: 'Лиса', floor: 2, ms: 14000 },
    { nick: 'Кот', floor: 2, ms: 13000 },
    { nick: 'лисА', floor: 1, ms: 1000 },
    { nick: 'Лиса', floor: 2, ms: 12500 },
    { nick: 'Барс', floor: 3, ms: 65040 },
    { nick: 'Ошибка', floor: 101, ms: 1 },
    { nick: 'Ошибка', floor: 100, ms: -10 },
    null,
  ];
  assert.deepEqual(Leaders.best(rows), [rows[4], rows[3], rows[1]]);
  assert.equal(Leaders.clock(65040), '1:05.04');
  assert.equal(
    Leaders.best(Array.from({ length: 40 }, (_, i) => ({ nick: 'A' + i, floor: 1, ms: i }))).length,
    30,
  );
});

const Pranks = require('./pranks.js');

test('the in-game code tolerates case and spaces but rejects room codes and unknown commands', async () => {
  for (const code of ['пранк панель', ' ПРАНК-ПАНЕЛЬ ', 'Пранк   Панель', 'prank panel']) {
    assert.equal(Pranks.matches(code), true);
  }
  for (const code of [null, 123456, '123456', '', 'не пранк панель'])
    assert.equal(Pranks.matches(code), false);
  assert.equal(await Pranks.checkPassword(''), false);
  assert.equal(await Pranks.checkPassword('wrong'), false);
  assert.equal(Object.keys(Pranks.effects).length, 12);
});

test('pranks cannot change game state, target missing players, ignore mute or flood one player', () => {
  const { w, q } = setup(1, true);
  H.join(w, 'three');
  const route = Pranks.createRelay();
  const before = JSON.stringify(w);
  assert.equal(route(w.players, 'one', 'two', 'constructor', 0), 'missing');
  assert.equal(route(w.players, 'one', 'four', 'eyes', 0), 'missing');
  assert.equal(route(w.players, 'four', 'one', 'eyes', 0), 'missing');
  assert.equal(route(w.players, 'one', 'two', 'eyes', 0), 'ok');
  assert.equal(route(w.players, 'three', 'two', 'mask', 9999), 'wait');
  assert.equal(route(w.players, 'two', 'two', 'smile', 100), 'ok');
  assert.equal(route(w.players, 'three', 'two', 'mask', 10000), 'ok');
  for (const id of Object.keys(Pranks.effects)) assert.equal(route(w.players, 'one', 'one', id, 10000), 'ok');
  assert.equal(JSON.stringify(w), before);
  q.pranksOff = true;
  assert.equal(route(w.players, 'one', 'two', 'warning', 25000), 'off');
  assert.equal(route(w.players, 'two', 'two', 'teeth', 25000), 'ok');
});

const Creatures = require('./creatures.js');
test('the walking models anchor the supporting foot until the opposite foot lands', () => {
  for (const kind of [1, 2, 4, 5, 6, 7]) {
    assert.ok(Creatures.hasModel(kind));
    const cycle = (Creatures.stride[kind] * Creatures.heights[kind]) / 100;
    const a = Creatures.pose(kind, cycle * 0.125),
      b = Creatures.pose(kind, cycle * 0.375);
    const start = Creatures.foot(a.phase, a.length, 10),
      end = Creatures.foot(b.phase, b.length, 10);
    assert.equal(start.y, 0);
    assert.equal(end.y, 0);
    assert.ok(Math.abs(((start.z - end.z) * Creatures.heights[kind]) / 100 - cycle * 0.25) < 1e-8);
    assert.ok(Creatures.foot(a.phase + 0.5, a.length, 10).y > 0);
    assert.deepEqual(Creatures.pose(kind, 0, true), Creatures.pose(kind, cycle * 0.38, true));
  }
});
test('stride advances by actual distance and excludes the corridor teleport', () => {
  const { w, p } = setup(13);
  p.x = 16.48;
  const m = w.monsters[0],
    before = { x: m.x, y: m.y };
  H.tick(w, { one: { x: 1, y: 0 } }, 0.05);
  assert.ok(p.x < 2);
  assert.ok(Math.abs(p.travel - 0.125) < 1e-8);
  assert.ok(m.travel > 0 && Number.isFinite(m.facing));
  assert.equal(m.travel, H.distance(before, m));
  p.x = 1.125;
  H.tick(w, { one: { x: -1, y: 0 } }, 0.05);
  assert.equal(p.moving, false);
  assert.ok(Math.abs(p.travel - 0.125) < 1e-8);
});
test('the long gallery exits into the next corridor on all three repeating layouts', () => {
  for (const n of [1, 2, 4]) {
    const { w, p } = setup(n);
    assert.equal(w.grid[4].slice(1, -1), '.'.repeat(23));
    const corner = { x: 23.5, y: 4.5 };
    assert.equal(H.route(w, p, corner).length, 22);
    assert.ok(H.route(w, corner, { x: 15.5, y: 8.5 }).length <= 12);
  }
});

function corridor(coop = false) {
  const { w, p, q } = setup(51, coop);
  const m = w.monsters[0];
  Object.assign(m, { x: 8.5, y: 4.5 });
  Object.assign(p, { x: 3.5, y: 4.5, shield: 0 });
  return { w, p, q, m };
}
function advance(w, n, input = {}) {
  for (let i = 0; i < n; i++) H.tick(w, input, 0.05);
}
test('Shadow 3 has its own model and rushes only on floors 51–75 and 99', () => {
  assert.equal(Creatures.hasModel(3), true);
  assert.equal(Creatures.heights[3], 1.46);
  for (const n of [1, 26, 49, 51, 66, 75, 76, 99]) {
    const { w, p } = setup(n);
    const m = w.monsters.find((m) => m.kind === 3) || w.monsters[0];
    const expected = (n >= 51 && n <= 75) || n === 99;
    assert.equal(m.kind === 3, expected);
    Object.assign(m, { x: 6.5, y: 4.5 });
    p.shield = 0;
    H.tick(w, {}, 0.01);
    assert.equal(m.rush?.phase, expected ? 'aim' : undefined);
  }
});
test('the rush locks onto a direction, misses a sidestep and leaves a safe recovery window', () => {
  const { w, p, m } = corridor();
  advance(w, 1);
  assert.equal(m.rush.phase, 'aim');
  advance(w, 9, { one: { x: 0, y: 1 } });
  advance(w, 20);
  assert.equal(m.x, 8.5);
  assert.ok(p.y > 5.5);
  advance(w, 4);
  assert.equal(m.rush.phase, 'dash');
  assert.ok(m.hover > 1.5 && m.rush.seconds > 0);
  advance(w, 13);
  assert.equal(m.rush.phase, 'rest');
  assert.equal(m.y, 4.5);
  assert.ok(Math.abs(m.x - 2.25) < 1e-6);
  assert.ok(!p.caught);
  Object.assign(p, { x: m.x, y: m.y });
  advance(w, 38);
  assert.ok(!p.caught);
  assert.equal(m.rush.phase, 'rest');
  Object.assign(p, { x: 7.5, y: 4.5 });
  advance(w, 4);
  assert.equal(m.rush, null);
  assert.ok(m.cooldown > 5);
});
test('the rush stops at walls and catches an exposed player even on a long frame', () => {
  const { w, p, m } = corridor();
  advance(w, 1);
  H.tick(w, {}, 2.25);
  assert.ok(p.caught);
  assert.equal(w.killer, 'Тень №3');
  const second = corridor();
  second.p.x = 1.5;
  advance(second.w, 1);
  advance(second.w, 56, { one: { sneak: true } });
  assert.equal(second.m.rush.phase, 'rest');
  assert.ok(second.m.x >= 1 && second.m.x < 1.07);
  assert.equal(H.wall(second.w, second.m.x, second.m.y), false);
  assert.ok(!second.p.caught);
});
test('no rush through a wall or against a quiet, hidden or protected target', () => {
  for (const mode of ['wall', 'sneak', 'hidden', 'shield']) {
    const { w, p, m } = corridor();
    if (mode === 'wall') {
      Object.assign(m, { x: 5.5, y: 5.5 });
      p.y = 5.5;
      assert.ok(!H.linesClear(w, m, p));
    }
    if (mode === 'hidden') p.hidden = true;
    if (mode === 'shield') p.shield = 1;
    advance(w, 1, { one: { sneak: mode === 'sneak', x: 0, y: 0.5 } });
    assert.ok(!m.rush);
  }
});
test('a wardrobe and a time freeze still work after Shadow 3 picks a target', () => {
  const { w, p, m } = corridor();
  Object.assign(p, w.closets[0]);
  advance(w, 1);
  assert.equal(m.rush.phase, 'aim');
  p.bag.stock.freeze = 1;
  H.act(w, p, 'item:freeze');
  const still = structuredClone(m);
  advance(w, 55);
  assert.deepEqual(m, still);
  H.act(w, p, 'use');
  assert.equal(p.hidden, true);
  advance(w, 110);
  assert.equal(m.rush.phase, 'rest');
  assert.equal(p.caught, false);
});
test('in a room the rush stops at the first exposed player in its path', () => {
  const { w, p, q, m } = corridor(true);
  w.monsters = [m];
  advance(w, 1);
  Object.assign(q, { x: 6, y: 4.5, shield: 0 });
  advance(w, 39);
  assert.equal(m.rush.phase, 'rest');
  assert.equal(q.caught, true);
  assert.equal(p.caught, false);
  assert.equal(w.phase, 'playing');
});

const Third = require('./shadow3.js');
test('the four tentacles move independently while preserving the joint anchors and bone lengths', () => {
  assert.equal(Third.paths.length, 4);
  const position = ({ u, v, s }) => [u, v, s];
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const poses = [Third.pose(0, 0), Third.pose(1, 0), Third.pose(2, 1, { phase: 'dash', seconds: 0.25 })];
  for (const [id, path] of Third.paths.entries()) {
    const tips = poses.map((pose) => {
      const joints = Third.tentacle(path, id, pose).map(position);
      assert.deepEqual(joints[0], path[0].slice(0, 3));
      for (let i = 1; i < path.length; i++) {
        assert.ok(Math.abs(distance(joints[i], joints[i - 1]) - distance(path[i], path[i - 1])) < 1e-8);
      }
      return joints.at(-1);
    });
    assert.ok(distance(tips[0], tips[1]) > 1);
    assert.ok(distance(tips[1], tips[2]) > 1);
  }
});
test('Shadow 3 winds up, lunges and settles without snapping between phases', () => {
  const pose = (phase, seconds, still = false) => Third.pose(1, 0, { phase, seconds }, still);
  assert.deepEqual(pose('aim', 0), pose('dash', 0));
  assert.deepEqual(pose('dash', 0.25), pose('rest', 2));
  assert.equal(pose('aim', 0).tuck, 1);
  assert.equal(pose('dash', 0.25).sweep, 1);
  assert.ok(pose('dash', 0.25).jaw > pose('aim', 0).jaw);
  assert.ok(Math.abs(pose('rest', 0).nod - Third.pose(1, 0).nod) < 1e-8);
  assert.deepEqual(pose('dash', 0.2, true), Third.pose(10, 4, null, true));
});

const shadowModels = require('./shadow-models.js');
const sculpted = [
  [1, shadowModels.reaper],
  [2, shadowModels.rook],
  [4, shadowModels.monarch],
  [5, shadowModels.first],
];
function modelPose(kind, model, clock, travel, still, detail) {
  const vertices = [],
    eyes = [];
  const mesh = {
    detail,
    loft(rings) {
      for (const row of rings) {
        assert.equal(row.length, rings[0].length);
        for (const v of row) {
          assert.equal(v.length, 5);
          assert.ok(v.every(Number.isFinite));
          vertices.push(v);
        }
      }
    },
    tube(path) {
      for (const v of path) assert.ok(v.every(Number.isFinite));
    },
    eye(p) {
      eyes.push(p);
    },
    oval(p) {
      assert.ok(p.every(Number.isFinite));
    },
  };
  const motion = Creatures.pose(kind, travel, still);
  const step = (offset, lift) => Creatures.foot(motion.phase + offset, motion.length, still ? 0 : lift);
  model({ mesh, travel, ...motion, step }, { clock });
  assert.equal(eyes.length, 2);
  assert.ok(vertices.length > 0);
  return vertices;
}
test('the four new models retain depth, painted UVs and articulated motion at both detail levels', () => {
  for (const [kind, model] of sculpted) {
    for (const detail of [true, false]) {
      const a = modelPose(kind, model, 0, 0.12, false, detail);
      const b = modelPose(kind, model, 0.71, 0.12, false, detail);
      assert.equal(a.length, b.length);
      assert.ok(a.some(([x, y, z], i) => Math.hypot(x - b[i][0], y - b[i][1], z - b[i][2]) > 1));
      assert.ok(a.some(([x, y, z]) => z > 10) && a.some(([x, y, z]) => z < -10));
      for (const [x, y, z, u, v] of a) {
        assert.ok(Math.hypot(x, z) < 77 && y > -7 && y < 107);
        assert.ok(
          u >= 0 && v >= 0 && u < (kind === 5 ? 1024 : 1280) && v < (kind === 5 ? 1536 : 1280),
          `Shadow ${kind} UV ${u}, ${v}`,
        );
      }
      assert.deepEqual(
        modelPose(kind, model, 0, 0, true, detail),
        modelPose(kind, model, 3, 7, true, detail),
      );
    }
  }
});
test('all five Shadows share the simulation clock and hold their pose during a freeze', () => {
  for (const floor of [1, 26, 51, 76, 99]) {
    const { w } = setup(floor);
    advance(w, 2);
    const shadows = w.monsters.filter((m) => m.kind !== H.twinKind);
    assert.ok(shadows.length > 0);
    for (const m of shadows) assert.equal(m.hover, 0.1);
    w.freeze = 0.5;
    const before = structuredClone(shadows);
    advance(w, 6);
    assert.deepEqual(shadows, before);
    advance(w, 6);
    for (const m of shadows) assert.ok(m.hover > 0.1);
  }
});

test('the run seed reproduces a hotel, with every room and exit connected before finding secrets', () => {
  const layouts = new Set();
  for (const seed of [0, 1, 712, 3891, 1000001, 0xffffffff]) {
    const first = H.create(1, false, seed);
    const copy = H.create(1, true, seed);
    layouts.add(first.grid.join(''));
    for (const property of ['grid', 'props', 'keys', 'loot', 'closets', 'door'])
      assert.deepEqual(copy[property], first[property]);
    for (const floor of [1, 2, 26, 54, 81, 97]) {
      const w = H.create(floor, false, seed);
      H.join(w, 'one');
      const p = w.players.one;
      for (let x = 2; x < 16; x += 4)
        for (let y = 5; y < 19; y += 4)
          assert.ok(H.route(w, p, { x, y }).length, 'isolated room on ' + floor);
      for (const point of [...w.keys, w.door, ...w.loot, ...w.closets, ...w.panels])
        assert.ok(H.route(w, p, point).length);
      for (const drawer of w.loot.filter((o) => o.drawer)) {
        Object.assign(p, { x: drawer.x, y: drawer.y });
        assert.equal(H.actionTarget(w, p).type, 'drawer');
      }
    }
  }
  assert.equal(layouts.size, 6);
  assert.deepEqual(H.create(7, false, 1).grid, H.create(7, false, 2).grid);
});

function useMemory(w, memory, id = 'one') {
  const p = w.players[id],
    target = w.props.find((o) => o.memory === memory);
  assert.ok(target, memory);
  assert.ok(H.distance(p, target) < 1.42 || H.route(w, p, target).length, 'missing path to ' + memory);
  Object.assign(p, { x: target.x, y: target.y });
  assert.equal(H.actionTarget(w, p)?.memory, memory);
  H.act(w, p, 'use');
}
test('the wardrobe leads to a separate workshop and restores the upstairs run for all players', () => {
  const { w, p, q } = setup(1, true);
  assert.equal(w.panels[0].cover, 'wardrobe');
  assert.equal(H.route(w, p, w.landing).length, 0);
  w.keys[1].got = true;
  w.loot[0].got = true;
  Object.assign(p, w.panels[0], { lamp: true, angle: -Math.PI / 2 });
  H.act(w, p, 'use');
  q.caught = true;
  useMemory(w, 'down');
  assert.equal(w.below, false);
  q.caught = false;
  useMemory(w, 'down');
  assert.ok(w.below && p.y >= w.hotelHeight && q.y >= w.hotelHeight);
  const saved = H.checkpoint(w);
  assert.equal(saved.below, true);
  assert.equal(saved.keys[1], true);
  H.join(w, 'late');
  assert.ok(w.players.late.y >= w.hotelHeight);
  assert.equal(H.route(w, q, w.spawn).length, 0);
  const old = w.monsters.map((m) => [m.x, m.y]);
  H.tick(w, {}, 1);
  assert.deepEqual(
    w.monsters.map((m) => [m.x, m.y]),
    old,
  );
  useMemory(w, 'clock0');
  useMemory(w, 'clock1', 'two');
  assert.ok(!w.story.brass);
  useMemory(w, 'clock2', 'two');
  assert.ok(w.story.clockDrawer && !w.story.brass);
  useMemory(w, 'clock2', 'one');
  assert.equal(H.count(w), 1);
  assert.ok(w.story.brass && earned(w, 'basement'));
  useMemory(w, 'up');
  assert.ok(Object.values(w.players).every((member) => member.y < w.hotelHeight));
  assert.ok(!w.below && w.open && w.loot[0].got && w.keys[1].got);
  assert.ok(H.route(w, p, w.door).length);
});
test('a saved workshop restores the entrance and collectibles and accepts a legacy save', () => {
  const w = H.create(1, false, 712, { brass: true });
  H.restoreSearch(w, { floor: 1, open: true, below: true, keys: [true, false, true], got: [false, true] });
  H.join(w, 'one');
  assert.ok(w.players.one.y >= w.hotelHeight && w.loot[1].got);
  assert.equal(H.count(w), 2);
  useMemory(w, 'up');
  assert.ok(w.story.brass && H.route(w, w.players.one, w.door).length);
  const old = H.create(25);
  H.restoreSearch(old, { floor: 25, got: [true, false, true] });
  assert.ok(old.loot[0].got && old.loot[2].got && !old.open && !old.below);
});
test('a marked painting and a broken wall each open the same shortcut', () => {
  for (const [index, cover] of ['painting', 'crack'].entries()) {
    const { w, p } = setup(3);
    const panel = w.panels[index];
    assert.equal(panel.cover, cover);
    Object.assign(p, panel, { lamp: true, angle: -Math.PI / 2 });
    H.act(w, p, 'use');
    assert.ok(w.open && H.route(w, p, w.batteries[0]).length);
  }
});
test('07:12 carries the actual payer and appearance through the mirror and returns only one coin', () => {
  const { w, p, q } = setup(13, true);
  useMemory(w, 'deposit', 'two');
  assert.ok(!w.story.deposit);
  q.bag.coins = 4;
  q.bag.skin = 'porter';
  useMemory(w, 'deposit', 'two');
  assert.equal(q.bag.coins, 3);
  assert.equal(w.story.skin, 'porter');
  H.act(w, q, 'use');
  assert.equal(q.bag.coins, 3);
  const next = H.create(41, true, w.seed, JSON.parse(JSON.stringify(w.story)));
  H.join(next, 'one', p.bag);
  H.join(next, 'two', q.bag);
  useMemory(next, 'photo');
  assert.ok(earned(next, 'photo'));
  assert.equal(next.slamAt, next.time);
  assert.equal(q.bag.coins, 4);
  assert.equal(p.bag.coins, 0);
  H.act(next, next.players.one, 'use');
  assert.equal(q.bag.coins, 4);
  assert.equal(next.events.filter((e) => e.entry === 'photo').length, 1);
});
test('the earlier apartments mirror 41 and the film and brass key unlock separate clues', () => {
  const { w } = setup(7);
  useMemory(w, 'box');
  assert.ok(!w.story.box);
  w.story.brass = true;
  useMemory(w, 'box');
  const next = H.create(27, false, w.seed, w.story);
  H.join(next, 'one');
  useMemory(next, 'film');
  const mirror = H.create(41, false, w.seed, next.story);
  H.join(mirror, 'one');
  assert.deepEqual(
    w.grid.slice(3).map((row) => [...row].reverse().join('')),
    mirror.grid.slice(3),
  );
  useMemory(mirror, 'print');
  assert.ok(mirror.story.box && mirror.story.print);
  useMemory(mirror, 'photo');
  assert.ok(mirror.story.empty && !mirror.story.photo);
  assert.equal(mirror.players.one.bag.coins, 0);
  assert.equal(mirror.slamAt, undefined);
});
