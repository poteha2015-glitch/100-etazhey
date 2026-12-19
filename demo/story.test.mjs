import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// The browser module needs no package.json or build step. Import its source as ESM.
async function loadModule(filename) {
  const source = await readFile(new URL(filename, import.meta.url), 'utf8');
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}
const { createState, getWorld, interact, restoreState, CLUES } = await loadModule('./story.js');
const { stage } = await loadModule('./staging.js');

function use(state, id) {
  const original = JSON.stringify(state);
  const result = interact(state, id);
  assert.equal(JSON.stringify(state), original, `interaction ${id} mutated its input`);
  assert.notEqual(result.state, state);
  assert.deepEqual(restoreState(result.state), result.state, `interaction ${id} produced an invalid state`);
  if (result.dialog) {
    assert.ok(result.dialog.title && result.dialog.eyebrow);
    assert.ok(result.dialog.pages.length && result.dialog.pages.every((page) => typeof page === 'string'));
  }
  return result;
}

function hotelState() {
  let state = createState();
  for (const id of ['tv', 'bag', 'door', 'bin', 'door', 'bag', 'door']) state = use(state, id).state;
  assert.equal(state.scene, 'hotel');
  return state;
}

test('complete story reveals the mark and preserves the initial memory clue', () => {
  let state = createState();
  state = use(state, 'sigil').state;
  assert.deepEqual(state.clues, ['earlymark']);
  for (const id of ['note1', 'tv', 'bag', 'door', 'bin', 'door']) state = use(state, id).state;
  assert.equal(state.scene, 'morning');
  assert.equal(state.flags.loopStarted, true);
  assert.ok(getWorld(state).objects.find((item) => item.id === 'bag').active);
  for (const id of ['bag', 'door', 'note2', 'fuse', 'note3', 'panel', 'maintenance', 'photo', 'note4']) state = use(state, id).state;
  assert.equal(state.flags.power, true);
  assert.equal(getWorld(state).inventory.includes('Керамический предохранитель'), false);
  const lift = use(state, 'elevator');
  assert.equal(lift.transition, true);
  assert.equal(lift.state.scene, 'return');
  const end = use(lift.state, 'sigil');
  assert.equal(end.ending, true);
  assert.equal(end.state.completed, true);
  assert.equal(end.dialog.title, 'Ты уже оставлял себе дорогу');
  assert.deepEqual(new Set(end.state.clues), new Set(CLUES.map(({ id }) => id)));
  assert.deepEqual(use(end.state, 'door').state, end.state);
});

test('gates prevent missing morning actions, trash, repetition and hotel prerequisites', () => {
  let state = createState();
  assert.equal(use(state, 'door').state.scene, 'morning');
  state = use(state, 'bag').state;
  assert.equal(use(state, 'door').state.scene, 'morning');
  state = use(state, 'tv').state;
  state = use(state, 'door').state;
  assert.equal(use(state, 'door').state.scene, 'landing');
  state = use(state, 'bin').state;
  state = use(state, 'door').state;
  assert.equal(use(state, 'door').state.scene, 'morning');
  state = use(state, 'bag').state;
  state = use(state, 'door').state;
  assert.equal(use(state, 'panel').state.flags.power, false);
  assert.equal(use(state, 'elevator').state.scene, 'hotel');
  state = use(state, 'fuse').state;
  state = use(state, 'panel').state;
  assert.equal(use(state, 'elevator').state.scene, 'hotel');
  const absent = use(createState(), 'photo');
  assert.equal(absent.dialog, null);
  assert.equal(absent.state.flags.photoFound, false);
});

test('photo can be found before power; optional clues are never mandatory', () => {
  let state = hotelState();
  state = use(state, 'photo').state;
  assert.equal(use(state, 'elevator').state.scene, 'hotel');
  for (const id of ['fuse', 'panel', 'elevator', 'sigil']) state = use(state, id).state;
  assert.equal(state.completed, true);
  assert.equal(state.flags.maintenanceRead, false);
  assert.deepEqual(state.clues, ['photo', 'earlymark']);
});

test('repeated optional clue interactions do not duplicate journal entries', () => {
  let state = hotelState();
  for (const id of ['hotelmark', 'hotelmark', 'maintenance', 'maintenance']) state = use(state, id).state;
  assert.deepEqual(state.clues, ['earlymark', 'maintenance']);
});

test('restore rejects malformed or contradictory saves and returns independent safe objects', () => {
  const base = createState();
  for (const raw of [null, [], 1, 'save', {}, { ...base, version: 2 }, { ...base, scene: 'roof' }, { ...base, completed: 'false' }, { ...base, flags: [] }, { ...base, flags: {} }, { ...base, flags: { ...base.flags, power: 1 } }, { ...base, flags: { ...base.flags, injected: true } }, { ...base, clues: ['unknown'] }, { ...base, clues: ['photo', 'photo'] }, { ...base, scene: 'hotel' }, { ...base, scene: 'landing' }, { ...base, scene: 'return' }, { ...base, completed: true }, { ...base, flags: { ...base.flags, power: true } }, { ...base, flags: { ...base.flags, photoFound: true }, clues: ['photo'] }, { ...base, clues: ['earlymark'] }]) {
    assert.equal(restoreState(raw), null, JSON.stringify(raw));
  }
  const restored = restoreState(JSON.parse(JSON.stringify(base)));
  assert.deepEqual(restored, base);
  restored.flags.bagTaken = true;
  restored.clues.push('photo');
  assert.equal(base.flags.bagTaken, false);
  assert.deepEqual(base.clues, []);
});

function assertReachable(state) {
  const world = stage(getWorld(state), state.flags);
  const { map, spawn } = world;
  assert.ok(map.length <= 17 && map[0].length <= 19);
  assert.ok(map.every((row) => row.length === map[0].length && /^[#.]+$/.test(row)));
  const start = [Math.floor(spawn.x), Math.floor(spawn.y)];
  const queue = [start];
  const visited = new Set([start.join(',')]);
  assert.equal(map[start[1]][start[0]], '.');
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const [x, y] = queue[cursor];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = [x + dx, y + dy];
      const key = next.join(',');
      if (map[next[1]]?.[next[0]] === '.' && !visited.has(key)) {
        visited.add(key);
        queue.push(next);
      }
    }
  }
  for (const item of world.objects.filter((item) => item.active !== false)) {
    assert.ok(visited.has(`${Math.floor(item.x)},${Math.floor(item.y)}`), `${state.scene}: ${item.id} unreachable`);
  }
  assert.ok(world.title && world.subtitle && world.objective);
}

test('every active prop is reachable through walkable map cells at each checkpoint', () => {
  let state = createState();
  assertReachable(state);
  for (const id of ['sigil', 'tv', 'bag', 'door', 'bin', 'door', 'bag', 'door', 'photo', 'fuse', 'panel', 'elevator', 'sigil']) {
    state = use(state, id).state;
    assertReachable(state);
  }
});
