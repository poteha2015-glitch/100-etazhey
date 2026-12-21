// Shared simulation. In a room, only the host advances time and resolves actions.
const Hotel = (() => {
  const gear = typeof module === 'undefined' ? Gear : require('./gear.js');
  const maps = [
    [
      '#################',
      '#...............#',
      '#...........#...#',
      '#...#...........#',
      '#.#..#####..###.#',
      '#...#.......#...#',
      '#.......#...#...#',
      '#...........#...#',
      '#.####..#####...#',
      '#...#...#.......#',
      '#...#...#...#...#',
      '#.......#...#...#',
      '#...#####..####.#',
      '#...#...........#',
      '#...#...#.......#',
      '#...............#',
      '#################',
    ],
    [
      '#################',
      '#...............#',
      '#...#...........#',
      '#...#...#.......#',
      '#..#####..#####.#',
      '#...........#...#',
      '#...........#...#',
      '#...#...........#',
      '#.##..#####..##.#',
      '#...#...#...#...#',
      '#.......#...#...#',
      '#...........#...#',
      '#.#####..#####..#',
      '#...#...#.......#',
      '#...#...#...#...#',
      '#...............#',
      '#################',
    ],
    [
      '#################',
      '#...............#',
      '#...#...#.......#',
      '#...#...#...#...#',
      '#.####..#####...#',
      '#...........#...#',
      '#...#...........#',
      '#...#...#.......#',
      '#...#####..####.#',
      '#.......#...#...#',
      '#...........#...#',
      '#...#...........#',
      '#.###..#####..#.#',
      '#...#...#...#...#',
      '#.......#...#...#',
      '#...............#',
      '#################',
    ],
  ];
  const special = {
    13: ['Бесконечный коридор', 'По ключу за круг. Иди вперёд до конца коридора.'],
    25: ['Заброшенная школа', 'После звонка в классах остались только Тени.'],
    41: ['Квартира № 41', '07:12. Всё на месте, только комнаты отражены.'],
    66: ['Полное затмение', 'Света нет. Выключи фонарь, чтобы восстановить заряд.'],
    99: ['Возвращение Теней', 'Четыре Тени и Двойник. Не шуми.'],
  };
  const layouts = {
    13: [
      '#######################',
      '#.....................#',
      '#.....................#',
      '#.....................#',
      '#######################',
    ],
    25: [
      '#################',
      '#.......#.......#',
      '#.......#.......#',
      '#..#.#..#..#.#..#',
      '#.......#.......#',
      '#..#.#..#..#.#..#',
      '#.......#.......#',
      '##..######..#####',
      '#...............#',
      '#####..#####..###',
      '#.......#.......#',
      '#..#.#..#..#.#..#',
      '#.......#.......#',
      '#..#.#..#..#.#..#',
      '#.......#.......#',
      '#.......#.......#',
      '#################',
    ],
    41: [
      '#################',
      '#.......#.......#',
      '#.......#.......#',
      '#.......#.......#',
      '#...............#',
      '#####..#####..###',
      '#.......#.......#',
      '#...............#',
      '#.......#.......#',
      '#.......#.......#',
      '#...............#',
      '#.......#.......#',
      '#################',
    ],
    66: [
      '#################',
      '#...............#',
      '#.#####.#######.#',
      '#.....#...#.....#',
      '###.#.###.#.###.#',
      '#...#.....#...#.#',
      '#.####.######.#.#',
      '#....#........#.#',
      '####.#.##.#####.#',
      '#....#..#.......#',
      '#.####..#.#######',
      '#.......#.......#',
      '#.###.#######.#.#',
      '#...#.....#...#.#',
      '#.#####.#.#.###.#',
      '#.......#.......#',
      '#################',
    ],
    99: [
      '#################',
      '#...............#',
      '#..##.......##..#',
      '#..##..###..##..#',
      '#...............#',
      '#....#.....#....#',
      '#..#.#.....#.#..#',
      '#..#...###...#..#',
      '#..#...#.#...#..#',
      '#..#.........#..#',
      '#....#.....#....#',
      '#....#.....#....#',
      '#...............#',
      '#..##..###..##..#',
      '#..##.......##..#',
      '#...............#',
      '#################',
    ],
  };

  const achievements = {
    keys: ['Связка', 'Собрать все три ключа вместе с командой или в одиночку.'],
    secret: ['Дом без стены', 'Открыть потайной ход.'],
    twin: ['Лишний гость', 'Разоблачить Двойника фонариком.'],
    rescue: ['Своих не бросаем', 'Освободить пойманного друга.'],
    anomaly: ['Показалось', 'Пережить аномалию, не попавшись.'],
    13: ['Дежавю', 'Выйти из бесконечного коридора.'],
    25: ['Последний звонок', 'Покинуть школу.'],
    41: ['Чужое утро', 'Выбраться из квартиры № 41.'],
    66: ['В темноте', 'Пройти этаж без света в коридорах.'],
    99: ['На волоске', 'Уйти от всех Теней на 99-м этаже.'],
    100: ['Выход', 'Пройти сотый этаж.'],
  };
  const anomalies = { dark: 'Свет погас', mirage: 'Ложные ключи', rift: 'Пространство плывёт' };
  const colors = ['#68c4c6', '#e4a95c', '#c298e3', '#98c779'];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wall = (w, x, y) => w.grid[Math.floor(y)]?.[Math.floor(x)] !== '.';
  const cell = ([x, y]) => ({ x: x + 0.5, y: y + 3.5 });
  const points = (coords) => coords.map(cell);
  const at = (a) => ({ x: a.x, y: a.y });
  const neighbors = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const count = (w) => w.keys.filter((k) => k.got).length;
  const actors = (w) => Object.values(w.players);
  const twinKind = 6;
  const choose = (items) => items[Math.floor(Math.random() * items.length)];
  function name(kind) {
    return kind === twinKind ? 'Двойник' : kind === 5 ? 'Первая Тень' : 'Тень №' + kind;
  }
  function event(w, text, player, award) {
    w.events.push({ text, to: player?.slot, award });
  }
  function linesClear(w, a, b) {
    const n = Math.ceil(distance(a, b) * 12);
    for (let i = 1; i < n; i++)
      if (wall(w, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }
  function near(w, a, b, range) {
    return distance(a, b) < range && linesClear(w, a, b);
  }

  // Coordinates below are relative to the main map. Two panels lead to a
  // separate room above the first corridor, never required for progression.
  function create(floor, coop = false) {
    // A long gallery links the entrance to the next corridor on ordinary floors.
    const rows =
      layouts[floor] ||
      maps[(floor - 1) % maps.length].map((row, i) => {
        if (i === 1 || i === 5) return row.slice(0, -1) + '........#';
        if (i > 1 && i < 5) return row + '#####..#';
        return row + '########';
      });
    const [left, right] =
      { 13: [3, 7], 25: [2, 12], 41: [3, 11], 66: [3, 7], 99: [6, 13] }[floor] ||
      [
        [3, 7],
        [9, 14],
        [6, 11],
        [2, 11],
        [6, 13],
      ][(floor - 1) % 5];
    const width = rows[0].length;
    const passage = ('#'.repeat(left) + '.'.repeat(right - left + 1)).padEnd(width, '#');
    const grid = ['#'.repeat(width), passage, passage, ...rows];
    const hall = floor === 13;
    const w = {
      floor,
      coop,
      grid,
      players: Object.create(null),
      monsters: [],
      events: [],
      phase: 'playing',
      time: 0,
      loop: 0,
      open: false,
      panels: points([
        [left, 1],
        [right, 1],
      ]),
      spawn: cell(hall ? [1, 2] : [1, 1]),
      door: cell(hall ? [19, 2] : floor === 41 ? [1, 7] : [15, 15]),
      anomaly: null,
      nextAnomaly: 12 + Math.random() * 10,
      props: [],
      keys: points(
        {
          13: [
            [7, 2],
            [12, 1],
            [5, 3],
          ],
          25: [
            [6, 5],
            [14, 2],
            [2, 14],
          ],
          41: [
            [10, 3],
            [3, 9],
            [13, 10],
          ],
          66: [
            [15, 3],
            [1, 11],
            [11, 13],
          ],
          99: [
            [14, 1],
            [8, 9],
            [1, 14],
          ],
        }[floor] || [
          [floor % 3 ? 9 : 22, 1],
          [1, 9],
          [9, 9],
        ],
      ),
      closets: points(
        {
          13: [
            [4, 3],
            [13, 3],
          ],
          25: [
            [1, 5],
            [12, 8],
            [6, 14],
            [9, 10],
          ],
          41: [
            [6, 2],
            [15, 1],
            [2, 11],
            [11, 6],
          ],
          66: [
            [5, 3],
            [1, 7],
            [9, 9],
            [7, 13],
          ],
          99: [
            [1, 5],
            [10, 1],
            [6, 9],
            [15, 12],
            [5, 15],
          ],
        }[floor] || [
          [4, 1],
          [8, 5],
          [2, 7],
          [7, 9],
        ],
      ),
      batteries: [
        { x: Math.floor((left + right) / 2) + 0.5, y: 1.5 },
        ...points(
          {
            13: [[10, 3]],
            25: [
              [4, 4],
              [12, 12],
            ],
            41: [
              [9, 1],
              [5, 7],
            ],
            66: [
              [7, 3],
              [2, 5],
              [11, 7],
              [5, 11],
              [9, 15],
            ],
            99: [
              [8, 5],
              [8, 12],
            ],
          }[floor] || [
            [12, 1],
            [5, 11],
          ],
        ),
      ],
    };
    // Keep fixtures out of solid tiles on all three original layouts.
    const reserved = new Set();
    for (const o of [w.spawn, w.door, ...w.keys, ...w.closets, ...w.batteries]) {
      const pos = [[0, 0], ...neighbors]
        .map(([dx, dy]) => ({ x: o.x + dx, y: o.y + dy }))
        .find((v) => !wall(w, v.x, v.y) && !reserved.has(v.x + ',' + v.y));
      Object.assign(o, pos);
      reserved.add(o.x + ',' + o.y);
    }
    for (const o of [w.door, ...w.closets]) {
      const side = neighbors.find(([dx, dy]) => wall(w, o.x + dx, o.y + dy));
      if (side) {
        o.x += side[0] * 0.29;
        o.y += side[1] * 0.29;
      }
    }
    function decor(type, coords) {
      for (const pos of points(coords)) w.props.push({ ...pos, type });
    }
    if (hall)
      decor('clock', [
        [5, 1],
        [10, 1],
        [15, 1],
        [20, 1],
      ]);
    if (floor === 25) {
      decor('board', [
        [6, 1],
        [14, 1],
        [2, 10],
        [14, 10],
      ]);
      decor('desk', [
        [3, 2],
        [5, 2],
        [11, 2],
        [13, 2],
        [3, 4],
        [5, 4],
        [11, 4],
        [13, 4],
        [3, 12],
        [5, 12],
        [11, 12],
        [13, 12],
      ]);
    }
    if (floor === 41) {
      decor('tv', [
        [10, 2],
        [10, 8],
      ]);
      decor('bag', [
        [3, 8],
        [13, 9],
      ]);
      decor('clock', [
        [6, 1],
        [15, 4],
        [1, 10],
      ]);
    }
    if (floor === 99) {
      [
        [12, 4],
        [1, 12],
        [14, 14],
        [8, 6],
      ].forEach((xy, i) => addMonster(w, i + 1, xy));
    } else {
      const kind = floor === 100 ? 5 : 1 + Math.floor((floor - 1) / 25);
      addMonster(w, kind, { 13: [14, 1], 25: [11, 8], 41: [12, 7], 66: [12, 9] }[floor] || [9, 7]);
    }
    if (floor === 41 || floor === 99) addTwin(w);
    w.freeze = 0;
    w.loot = placeLoot(w);
    return w;
  }
  // Use the nearest available tile to each anchor. No random state is
  // needed to restore a partly searched floor or join a room in progress.
  function placeLoot(w) {
    const used = [w.spawn, w.door, ...w.closets, ...w.batteries, ...w.keys, ...w.props, ...w.monsters];
    const cells = freeCells(w).filter(
      (v) => used.every((u) => distance(u, v) > 0.65) && route(w, w.spawn, v).length,
    );
    const hall = w.floor === 13;
    const anchors = hall
      ? [
          [3, 2],
          [6, 1],
          [9, 2],
          [14, 2],
          [4, 1],
          [12, 3],
        ]
      : [
          [3, 1],
          [7, 4],
          [2, 9],
          [layouts[w.floor] ? 13 : 23, layouts[w.floor] ? 13 : 4],
          [4, 2],
          [11, 8],
        ];
    return anchors.map(([x, y], i) => {
      const target = cell([x, y]);
      const drawer = i >= 4;
      function score(v) {
        const byWall = neighbors.some(([dx, dy]) => wall(w, v.x + dx, v.y + dy));
        const crowded = drawer && [...w.panels, ...w.closets, w.door].some((o) => distance(o, v) < 1.36);
        return distance(v, target) + (drawer && !byWall ? 0.55 : 0) + (crowded ? 2 : 0);
      }
      const best = cells.reduce((a, b) => (score(a) <= score(b) ? a : b));
      cells.splice(cells.indexOf(best), 1);
      return { ...best, drawer, value: drawer ? 6 : 3, got: false };
    });
  }
  function collect(w, o, p) {
    if (o.got) return;
    o.got = true;
    p.stats.coins += o.value;
    for (const member of actors(w))
      if (member.bag) member.bag.coins = Math.min(999999, member.bag.coins + o.value);
    event(w, '+' + o.value + (o.drawer ? ' монет из тумбочки' : ' монеты') + (w.coop ? ' каждому' : ''));
  }
  function addMonster(w, kind, xy) {
    w.monsters.push({
      ...cell(xy),
      kind,
      alert: 0,
      path: [],
      timer: 0,
      reveal: 0,
      copy: 1,
      travel: 0,
      facing: null,
    });
  }
  function addTwin(w) {
    addMonster(
      w,
      twinKind,
      { 13: [10, 2], 25: [5, 10], 41: [5, 10], 66: [5, 11], 99: [6, 12] }[w.floor] || [13, 5],
    );
  }
  function nickname(value) {
    if (typeof value !== 'string') return '';
    return value
      .slice(0, 64)
      .normalize('NFC')
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .trim()
      .replace(/ +/g, ' ')
      .slice(0, 16)
      .trim();
  }
  function label(p) {
    return p.nick ? p.nick + ' №' + p.slot : 'Игрок ' + p.slot;
  }
  function clampPitch(value) {
    return Number.isFinite(value) ? Math.max(-Math.PI / 3, Math.min(Math.PI / 3, value)) : 0;
  }
  function join(w, id, bag = gear.restore(), nick = '') {
    if (w.players[id] || actors(w).length >= 4) return;
    const slot = [1, 2, 3, 4].find((n) => actors(w).every((v) => v.slot !== n));
    w.players[id] = {
      ...w.spawn,
      angle: 0,
      pitch: 0,
      nick: nickname(nick),
      stats: { keys: 0, rescues: 0, coins: 0 },
      slot,
      bag,
      speed: 0,
      silence: 0,
      compass: 0,
      charge: 100,
      lamp: w.floor === 66,
      shield: 3,
      caught: false,
      hidden: false,
      sneak: false,
      moving: false,
      travel: 0,
    };
    if (actors(w).length === 2 && !w.monsters.some((m) => m.kind === twinKind)) addTwin(w);
  }
  function leave(w, id) {
    delete w.players[id];
    if (actors(w).length < 2 && ![41, 99].includes(w.floor))
      w.monsters = w.monsters.filter((m) => m.kind !== twinKind);
  }
  function activeKeys(w) {
    return w.keys.filter((k, i) => !k.got && (w.floor !== 13 || i === w.loop));
  }
  function actionTarget(w, p) {
    if (!p || p.caught || w.phase !== 'playing') return null;
    if (p.hidden) return { type: 'exit', label: 'Выйти из шкафа' };
    const friend = actors(w).find((o) => o.caught && near(w, p, o, 1.55));
    if (friend) return { type: 'rescue', friend, label: 'Спасти · ' + label(friend) };
    if (!w.open) {
      const panel = w.panels.find((o) => near(w, p, o, 1.18));
      if (panel) {
        const spot = { x: panel.x, y: panel.y - 0.49 };
        // Up close, the panel spans a wider angle than a distant target.
        const facing = aimedAt(p, spot, 0.8);
        if (p.lamp && facing) return { type: 'secret', label: 'Сдвинуть стену' };
        if (facing || !w.closets.some((o) => near(w, p, o, 1.32)))
          return { type: 'mark', label: 'Направь луч на домик' };
      }
    }
    const drawer = w.loot.find((o) => o.drawer && !o.got && near(w, p, o, 1.42));
    if (drawer) return { type: 'drawer', drawer, label: 'Обыскать тумбочку' };
    if (near(w, p, w.door, 1.6)) return { type: 'door', label: 'Открыть дверь' };
    if (w.closets.some((o) => near(w, p, o, 1.32))) return { type: 'hide', label: 'Спрятаться' };
    return null;
  }
  function takeKey(w, k, p) {
    k.got = true;
    p.stats.keys++;
    const n = count(w);
    event(
      w,
      n === 3
        ? 'Все ключи найдены. Ищи дверь с номером.'
        : w.floor === 13
          ? 'Ключ взят. Иди до конца коридора.'
          : 'Ключ найден · ' + n + '/3',
      null,
      n === 3 ? 'keys' : null,
    );
  }
  function consume(w, p, id) {
    const item = gear.items.find((v) => v.id === id && v.cost);
    if (!item || !p.bag || p.hidden) return;
    if (!p.bag.stock[id]) return event(w, 'Ячейка пуста. Загляни в магазин.', p);
    if (item.seconds) {
      const target = id === 'freeze' ? w : p;
      if (target[id] > 0) return event(w, 'Эффект ещё действует.', p);
      target[id] = item.seconds;
    } else if (id === 'cell') {
      if (p.charge >= 99.5) return event(w, 'Фонарь уже заряжен.', p);
      p.charge = 100;
    } else if (id === 'pass') {
      const key = activeKeys(w)[0];
      if (!key) return event(w, 'Сейчас отмычка не нужна.', p);
      takeKey(w, key, p);
    } else if (id === 'return') {
      if (distance(p, w.spawn) < 1) return event(w, 'Ты уже у входа.', p);
      Object.assign(p, w.spawn);
      p.shield = Math.max(p.shield, 3);
    } else return;
    p.bag.stock[id]--;
    if (id !== 'pass') event(w, item.name + ' · ' + (item.seconds ? item.seconds + ' с' : 'использовано'), p);
  }
  function act(w, p, button) {
    if (!p || w.phase !== 'playing' || p.caught) return;
    if (typeof button !== 'string') return;
    if (button.startsWith('buy:') && p.bag) return event(w, gear.buy(p.bag, button.slice(4)), p);
    if (button.startsWith('item:')) return consume(w, p, button.slice(5));
    if (button === 'lamp') {
      if (p.hidden) return;
      if (!p.lamp && p.charge < 5) return event(w, 'Подожди, пока фонарь зарядится.', p);
      p.lamp = !p.lamp;
      return;
    }
    if (button !== 'use') return;
    const target = actionTarget(w, p);
    switch (target?.type) {
      case 'drawer':
        return collect(w, target.drawer, p);
      case 'exit':
        p.hidden = false;
        return;
      case 'hide':
        p.hidden = true;
        p.lamp = false;
        p.moving = false;
        return;
      case 'rescue':
        p.stats.rescues++;
        target.friend.caught = false;
        target.friend.shield = p.shield = 4;
        event(w, label(p) + ' выручает ' + label(target.friend) + '!');
        event(w, null, p, 'rescue');
        return;
      case 'mark':
        return event(w, target.label, p);
      case 'secret':
        w.open = true;
        w.grid[3] = [...w.grid[3]]
          .map((v, i) => (w.panels.some((o) => Math.floor(o.x) === i) ? '.' : v))
          .join('');
        for (const m of w.monsters) m.path = [];
        event(w, 'Тайник открыт. Внутри батарейка и второй выход.');
        event(w, null, p, 'secret');
        return;
      case 'door':
        if (count(w) < 3) return event(w, 'Найдено ключей ' + count(w) + ' из 3.', p);
        if (actors(w).some((o) => o.caught)) return event(w, 'Сначала спаси друзей.', p);
        if (achievements[w.floor]) event(w, null, null, String(w.floor));
        w.phase = w.floor === 100 ? 'won' : 'next';
        return;
      default:
        event(w, 'Подойди к тумбочке, шкафу, двери или знаку домика.', p);
    }
  }

  function walk(w, p, input, dt) {
    p.moving = false;
    p.sneak = !!input.sneak || p.silence > 0;
    if (p.hidden || p.caught) return;
    if (Number.isFinite(input.angle)) p.angle = input.angle;
    if (Number.isFinite(input.pitch)) p.pitch = clampPitch(input.pitch);
    const { x, y } = input;
    if (Number.isFinite(x) && Number.isFinite(y) && (x || y)) {
      const step =
        ((p.sneak && !p.silence ? 1.15 : 2.5) * (p.speed ? 1.65 : 1) * dt) / Math.max(1, Math.hypot(x, y));
      const can = (a, b) =>
        [-0.12, 0.12].every((dx) => [-0.12, 0.12].every((dy) => !wall(w, a + dx, b + dy)));
      const oldX = p.x,
        oldY = p.y;
      if (can(p.x + x * step, p.y)) p.x += x * step;
      if (can(p.x, p.y + y * step)) p.y += y * step;
      const moved = Math.hypot(p.x - oldX, p.y - oldY);
      p.travel += moved;
      p.moving = moved > 0;
    }
    if (w.floor === 13 && p.x >= 16.5 && count(w) < 3) {
      p.x -= 15;
      if (w.loop < count(w)) w.loop++;
      event(
        w,
        ['Опять 07:12. Найди ключ в коридоре.', '07:13. Теперь ключ слева.', '07:14. Ищи справа.'][w.loop],
        p,
      );
    }
  }
  function items(w, p, dt) {
    p.shield = Math.max(0, p.shield - dt);
    p.charge = Math.max(0, Math.min(100, p.charge + dt * (p.lamp ? -2 : 1.6)));
    if (!p.charge && p.lamp) {
      p.lamp = false;
      event(w, 'Фонарь разряжен. Заряд восстанавливается.', p);
    }
    if (p.caught || p.hidden) return;
    for (const o of w.loot) if (!o.drawer && !o.got && near(w, p, o, 0.68)) collect(w, o, p);
    for (const k of activeKeys(w)) if (near(w, p, k, 0.68)) takeKey(w, k, p);
    for (const b of w.batteries)
      if (!b.got && p.charge < 90 && near(w, p, b, 0.7)) {
        b.got = true;
        p.charge = 100;
        event(w, 'Батарейка · заряд 100%', p);
      }
    if (w.anomaly?.kind === 'mirage')
      for (const k of w.anomaly.keys)
        if (!k.got && near(w, p, k, 0.68)) {
          k.got = true;
          event(w, 'Ключ рассыпался в пыль.', p);
        }
  }
  function freeCells(w) {
    const cells = [];
    w.grid.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === '.' && (w.open || y > 3) && (w.floor !== 13 || x < 16))
          cells.push({ x: x + 0.5, y: y + 0.5 });
      }),
    );
    return cells;
  }
  function route(w, a, b) {
    const width = w.grid[0].length;
    const index = (v) => Math.floor(v.y) * width + Math.floor(v.x);
    const start = index(a),
      end = index(b),
      queue = [start],
      parent = new Map([[start, null]]);
    for (let i = 0; i < queue.length; i++) {
      const n = queue[i];
      if (n === end) {
        const path = [];
        for (let j = end; j !== start; j = parent.get(j))
          path.push({ x: (j % width) + 0.5, y: Math.floor(j / width) + 0.5 });
        return path.reverse();
      }
      for (const k of [n + 1, n - 1, n + width, n - width]) {
        if (!parent.has(k) && !wall(w, k % width, Math.floor(k / width))) {
          queue.push(k);
          parent.set(k, n);
        }
      }
    }
    return [];
  }
  // Both the mark on the wall and the mimic's torso are at eye level.
  function aimedAt(p, target, threshold) {
    const forward = (target.x - p.x) * Math.cos(p.angle) + (target.y - p.y) * Math.sin(p.angle);
    return forward * Math.cos(p.pitch ?? 0) > threshold * distance(p, target);
  }
  function inBeam(w, p, m) {
    const d = distance(p, m);
    return p.lamp && !p.caught && !p.hidden && d < 6 && aimedAt(p, m, 0.94) && linesClear(w, p, m);
  }
  function capture(w, m, living) {
    let caught = false;
    for (const p of living)
      if (!p.sneak && !p.shield && near(w, m, p, 0.58)) {
        p.caught = true;
        p.lamp = false;
        p.moving = false;
        if (!w.coop) {
          w.phase = 'lost';
          w.killer = name(m.kind);
          return true;
        }
        event(w, label(p) + ' в ловушке! Рядом нажми «Действие».');
        caught = true;
        m.alert = 0;
        m.path = [];
      }
    return caught;
  }
  // Shadow №3 commits to the player's original direction. It cannot turn mid-rush.
  function rush(w, m, victim, living, dt) {
    if (!m.rush) {
      m.cooldown = Math.max(0, (m.cooldown || 0) - dt);
      if (m.cooldown || !victim) return false;
      const d = distance(m, victim);
      if (d < 2 || !linesClear(w, m, victim)) return false;
      m.rush = {
        phase: 'aim',
        seconds: 1.5,
        dx: (victim.x - m.x) / d,
        dy: (victim.y - m.y) / d,
        remaining: d + 1.25,
      };
      m.facing = Math.atan2(m.rush.dy, m.rush.dx);
      m.path = [];
      m.timer = 0;
      m.alert = 0;
      return true;
    }
    const r = m.rush;
    if (r.phase === 'rest') {
      r.seconds -= dt;
      if (r.seconds <= 0) {
        m.rush = null;
        m.cooldown = 6;
      }
      return true;
    }
    if (r.phase === 'aim') {
      r.seconds -= dt;
      if (r.seconds > 0) return true;
      r.phase = 'dash';
      dt = -r.seconds;
      r.seconds = 0;
    }
    r.seconds += dt;
    // Short steps keep the rush from crossing a player or cutting a wall corner on slow frames.
    let budget = Math.min(r.remaining, dt * 8);
    let stopped = false;
    while (budget > 0) {
      const step = Math.min(budget, 0.06);
      const x = m.x + r.dx * step,
        y = m.y + r.dy * step;
      if (wall(w, x, y) || wall(w, x, m.y) || wall(w, m.x, y)) {
        stopped = true;
        break;
      }
      m.x = x;
      m.y = y;
      m.travel += step;
      budget -= step;
      r.remaining -= step;
      if (capture(w, m, living) || r.remaining < 1e-6) {
        stopped = true;
        break;
      }
    }
    if (stopped) {
      m.rush = { phase: 'rest', seconds: 2 };
    }
    return true;
  }
  function hunt(w, m, dt) {
    const players = actors(w),
      twin = m.kind === twinKind;
    const living = players.filter((p) => !p.caught && !p.hidden);
    const nearest = living.sort((a, b) => distance(m, a) - distance(m, b))[0];
    if (twin) {
      const copy = living.find((p) => p !== nearest) ?? players.find((p) => p !== nearest) ?? nearest;
      if (copy) m.copy = copy.slot;
      m.reveal = Math.max(0, m.reveal - dt);
      if (!m.reveal) {
        const spotter = living.find((p) => inBeam(w, p, m));
        if (spotter) {
          m.reveal = 5;
          m.alert = 0;
          m.path = [];
          event(w, 'Двойник разоблачён! Уходи, пока он замер.');
          event(w, null, spotter, 'twin');
        }
      }
      if (m.reveal > 2) return;
    }
    const victim = living.find((p) => {
      if (p.sneak || p.shield > 0) return false;
      const d = distance(m, p);
      return (
        (p.moving && d < (m.kind === 2 ? 6 : 3.2)) ||
        (m.kind !== 2 && d < Math.min(8, 4.5 + w.floor * 0.12) && linesClear(w, m, p))
      );
    });
    if (m.kind === 3) {
      m.hover = (m.hover || 0) + dt;
      if (rush(w, m, victim, living, dt)) return;
    }
    if (victim) {
      m.memory = at(victim);
      m.alert = 6;
    } else m.alert = Math.max(0, m.alert - dt);
    if (!living.length) m.alert = 0;
    m.timer -= dt;
    if (m.timer <= 0) {
      m.timer = 0.3;
      if (m.alert > 0) {
        m.path = route(w, m, m.memory);
        if (!m.path.length && linesClear(w, m, m.memory)) m.path = [m.memory];
      } else if (!m.path.length) {
        const choices = freeCells(w).filter((v) => distance(v, m) > 3);
        if (choices.length) m.path = route(w, m, choose(choices));
      }
    }
    const target = m.path[0];
    if (target) {
      const len = distance(target, m);
      const speed = twin ? 1.48 : Math.min(2.25, (m.alert ? 1.65 : 1.05) + w.floor * 0.025);
      const frac = Math.min(1, (speed * dt) / Math.max(len, 0.001));
      const x = m.x + (target.x - m.x) * frac,
        y = m.y + (target.y - m.y) * frac;
      if (wall(w, x, y)) {
        m.path = [];
        m.timer = 0;
      } else {
        const dx = x - m.x,
          dy = y - m.y,
          step = Math.hypot(dx, dy);
        if (step > 1e-6) {
          m.travel += step;
          const heading = Math.atan2(dy, dx);
          if (m.facing == null) m.facing = heading;
          else {
            const a = heading - m.facing;
            m.facing += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 13);
          }
        }
        m.x = x;
        m.y = y;
        if (frac === 1) m.path.shift();
      }
    }
    capture(w, m, living);
  }
  function anomaliesTick(w) {
    if (w.anomaly && w.time >= w.anomaly.end) {
      for (const p of actors(w)) if (!p.caught && p.survivor) event(w, null, p, 'anomaly');
      w.anomaly = null;
    }
    if (w.time < w.nextAnomaly) return;
    const kind = choose(
      Object.keys(anomalies).filter((k) => !(w.floor === 66 && k === 'dark') && k !== w.lastAnomaly),
    );
    w.lastAnomaly = kind;
    w.anomaly = { kind, end: w.time + 6, keys: [] };
    if (kind === 'mirage') {
      const cells = freeCells(w).filter(
        (v) => w.keys.every((k) => distance(k, v) > 1.2) && actors(w).every((p) => distance(v, p) > 1.2),
      );
      for (let i = 0; i < 5 && cells.length; i++)
        w.anomaly.keys.push(...cells.splice(Math.floor(Math.random() * cells.length), 1));
    }
    for (const p of actors(w)) p.survivor = !p.caught;
    w.nextAnomaly = w.time + 20 + Math.random() * 16;
    event(w, 'Аномалия · ' + anomalies[kind]);
  }
  function tick(w, inputs, dt) {
    if (w.phase !== 'playing') return;
    w.time += dt;
    w.freeze = Math.max(0, w.freeze - dt);
    for (const [id, p] of Object.entries(w.players)) {
      for (const effect of ['silence', 'speed', 'compass']) p[effect] = Math.max(0, p[effect] - dt);
      walk(w, p, inputs[id] || {}, dt);
      items(w, p, dt);
    }
    anomaliesTick(w);
    for (const m of w.monsters) {
      if (!w.freeze) hunt(w, m, dt);
      if (w.phase === 'lost') return;
    }
    for (const p of actors(w)) if (p.caught) p.survivor = false;
    if (w.coop && actors(w).every((p) => p.caught)) w.phase = 'retry';
  }
  return {
    create,
    nickname,
    label,
    clampPitch,
    join,
    leave,
    act,
    tick,
    wall,
    distance,
    route,
    linesClear,
    activeKeys,
    count,
    actionTarget,
    name,
    anomalies,
    special,
    achievements,
    colors,
    twinKind,
  };
})();
if (typeof module !== 'undefined') module.exports = Hotel;
