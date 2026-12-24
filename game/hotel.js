// Shared simulation. In a room, only the host advances time and resolves actions.
const Hotel = (() => {
  const shifts = typeof module === 'undefined' ? Night : require('./night.js');
  const gear = typeof module === 'undefined' ? Gear : require('./gear.js');
  // Pick doors independently on each side of the sixteen rooms. Every
  // room stays connected to each neighbour, even before a secret is opened.
  function randomFor(seed, floor) {
    let n = (seed ^ Math.imul(floor, 2654435761)) >>> 0;
    return (limit) => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return Math.floor((n / 4294967296) * limit);
    };
  }
  function hotelPlan(random) {
    const plan = Array.from({ length: 17 }, (_, y) =>
      Array.from({ length: 17 }, (_, x) => (x % 4 && y % 4 ? '.' : '#')),
    );
    for (let wall = 4; wall <= 12; wall += 4) {
      for (let room = 0; room <= 12; room += 4) {
        const x = room + 1 + random(3);
        const y = room + 1 + random(3);
        plan[wall][x] = '.';
        if (room) plan[y][wall] = '.';
        else plan[1][wall] = '.';
        // Some rooms open out into suites or long sightlines.
        if (random(3) === 0) plan[wall][room + (x === room + 1 ? 2 : 1)] = '.';
        if ((room || wall !== 4) && random(4) === 0) plan[room + 2][wall] = '.';
      }
    }
    return plan.map((tiles, y) => {
      const row = tiles.join('');
      if (y === 1 || y === 5) return row.slice(0, -1) + '........#';
      return row + (y > 1 && y < 5 ? '#####..#' : '########');
    });
  }
  const special = {
    7: ['Квартира · Утро', 'На тумбе справа шкатулка. Запомни эту комнату.'],
    13: ['Бесконечный коридор', 'За круг ищи один ключ в ящике. Справа тумбочка «07:12».'],
    27: ['Квартира · Помехи', 'Где пакет у двери? Что-то застряло в телевизоре.'],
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

  // Face the same apartment from the other end of the mirror.
  layouts[7] = layouts[27] = layouts[41].map((row) => [...row].reverse().join(''));
  const achievements = {
    7: ['Своими глазами', 'Запомнить квартиру на седьмом этаже.'],
    27: ['Белый шум', 'Вернуться в изменившуюся квартиру.'],
    basement: ['Минус первый', 'Найти ключ под отелем.'],
    photo: ['07:12', 'Вернуть монету из зеркальной квартиры.'],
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
  function create(floor, coop = false, seed = Math.floor(Math.random() * 4294967296), story = {}) {
    const random = randomFor(seed, floor);
    const home = floor === 7 || floor === 27;
    const rows = shifts.plan(floor, random) || layouts[floor] || hotelPlan(random);
    // Shared rooms open into one another in public wings, unlike the small suites.
    if (
      !layouts[floor] &&
      ['restaurant', 'pool', 'clinic'].includes(shifts.zone(floor)) &&
      !['boss', 'chase'].includes(shifts.mode(floor))
    ) {
      rows[2] = rows[2].slice(0, 4) + '.' + rows[2].slice(5);
      for (const row of [4, 8, 12]) {
        const blocks = rows[row].split('');
        for (const x of [1, 2, 3, 9, 10, 11]) blocks[x] = '.';
        rows[row] = blocks.join('');
      }
    }
    const [left, right] =
      shifts.mode(floor) === 'chase'
        ? [2, 5]
        : shifts.mode(floor) === 'boss'
          ? [3, 11]
          : {
              1: [5, 12],
              7: [3, 9],
              27: [3, 9],
              13: [3, 7],
              25: [2, 12],
              41: [3, 11],
              66: [3, 7],
              99: [6, 13],
            }[floor] ||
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
      seed,
      story: { ...story },
      below: false,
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
      spawn: cell(hall ? [1, 2] : home ? [15, 1] : [1, 1]),
      door: cell(hall ? [19, 2] : floor === 41 ? [1, 7] : home ? [15, 7] : [15, 15]),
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
        }[floor] ||
          (home
            ? [
                [6, 3],
                [13, 9],
                [3, 10],
              ]
            : [
                [random(2) ? 9 + random(3) : 21 + random(3), 1],
                [1 + random(3), 9 + random(3)],
                [9 + random(3), 9 + random(3)],
              ]),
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
        }[floor] ||
          (home
            ? [
                [10, 2],
                [1, 1],
                [14, 11],
                [5, 6],
              ]
            : [
                [floor === 1 ? 1 : 4, floor === 1 ? 3 : 1],
                [7, 5],
                [2, 7],
                [7, 9],
              ]),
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
          }[floor] ||
            (home
              ? [
                  [7, 1],
                  [11, 7],
                ]
              : [
                  [12, 1],
                  [5, 11],
                ]),
        ),
      ],
    };
    // Decorations, loot and the guest map all derive from the same run seed.
    w.panels[0].cover = floor === 1 ? 'wardrobe' : 'painting';
    w.panels[1].cover = 'crack';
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
    if (home) {
      decor('tv', [
        [6, 2],
        [6, 8],
      ]);
      decor(
        'bag',
        floor === 7
          ? [
              [13, 8],
              [3, 9],
            ]
          : [[11, 3]],
      );
      decor('clock', [
        [10, 1],
        [1, 4],
        [15, 10],
      ]);
      if (floor === 27)
        decor('clock', [
          [12, 3],
          [13, 3],
          [14, 3],
        ]);
    }
    if (!layouts[floor]) {
      // Alternating study, luggage room and television lounge.
      for (const [x, y] of [
        [6, 6],
        [14, 6],
        [6, 14],
        [10, 14],
      ]) {
        const theme = random(3);
        decor(['desk', 'bag', 'tv'][theme], [[x, y]]);
        if (theme === 0) decor('clock', [[x, y + 1]]);
        if (theme === 1) decor('bag', [[x + 1, y]]);
      }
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
      addMonster(
        w,
        kind,
        home ? [4, 7] : { 13: [14, 1], 25: [11, 8], 41: [12, 7], 66: [12, 9] }[floor] || [9, 7],
      );
    }
    if (floor === 41 || floor === 99) addTwin(w);
    w.freeze = 0;
    if (shifts.zone(floor) && !['boss', 'chase'].includes(shifts.mode(floor))) {
      w.props.push({ x: 3.25, y: 5.82, type: 'scene' });
    }
    shifts.prepare(w);
    buildMemories(w);
    w.lastKeyTime = 0;
    furnish(w, random);
    shifts.create(w, random);
    if (w.night.room && !shifts.special(w)) {
      for (const o of w.props) if (o.type === 'desk' || o.type === 'tv') o.type = 'scene';
      for (const [x, y] of [
        [6.5, 5.5],
        [10.5, 6.5],
        [2.5, 9.5],
        [10.5, 13.5],
        [14.5, 17.5],
      ]) {
        if (
          !wall(w, x, y) &&
          [...w.props, ...w.closets, ...spots(w), ...w.night.devices].every(
            (v) => distance(v, { x, y }) > 1.65,
          )
        )
          w.props.push({ x, y, type: 'scene' });
      }
    }
    return w;
  }
  // Mount every searchable piece against a wall, with a walkable approach.
  // Reserve its cell and that of the other fixtures before picking the next site.
  function availableWalls(w) {
    const sites = [];
    for (const tile of freeCells(w)) {
      if (tile.y < 4) continue;
      for (const [dx, dy] of neighbors) {
        const { x, y } = tile;
        if (!wall(w, x - dx, y - dy) || wall(w, x + dx, y + dy)) continue;
        sites.push({ x: x - 0.27 * dx, y: y - 0.27 * dy, dx, dy });
      }
    }
    return sites;
  }
  function furnish(w, random) {
    const hall = w.floor === 13;
    const occupied = [w.door, w.spawn, ...w.panels, ...w.closets, ...w.monsters, ...w.props];
    if (w.floor === 1) occupied.push({ x: 3.76, y: 4.23 });
    const sites = availableWalls(w).filter(
      (v) => !(w.floor === 1 && v.x < 5 && v.y < 5.4) && occupied.every((o) => distance(v, o) > 0.8),
    );
    // Keep the hiding place, story props and exit easy to use, even on touch screens.
    const avoid = [...w.panels, ...w.closets, w.door, ...w.props.filter((o) => o.memory)];
    const reserved = [];
    function place(anchor, item, drawer, value = 0) {
      let best,
        least = Infinity;
      for (const v of sites) {
        if (reserved.some((o) => distance(o, v) < 0.9)) continue;
        const approach = { x: v.x + v.dx * 1.14, y: v.y + v.dy * 1.14 };
        const risk = avoid.some((o) => distance(v, o) < 1.53) ? 5 : 0;
        const blocked =
          [...occupied, ...reserved].some((o) => distance(approach, o) < 0.69) ||
          reserved.some((o) => distance(v, { x: o.x + 1.14 * o.dx, y: o.y + 1.14 * o.dy }) < 0.69)
            ? 8
            : 0;
        const crowded = reserved.some((o) => distance(v, o) < 1.45) ? 2 : 0;
        const cost = distance(v, anchor) + risk + blocked + crowded + random(100) * 0.006;
        if (cost < least) {
          best = v;
          least = cost;
        }
      }
      if (!best) throw new Error('No wall space on floor ' + w.floor);
      reserved.push(best);
      return { ...best, item, drawer, value, got: false, opened: null };
    }
    // Story props on 13 must stay accessible across all three loops.
    const keySpots = hall
      ? points([
          [9, 1],
          [12, 1],
          [6, 3],
        ])
      : w.keys;
    w.keys = keySpots.map((o) => place(o, 'key', true));
    w.batteries = w.batteries.map((o, i) =>
      i === 0
        ? { ...o, y: 1.24, dx: 0, dy: 1, item: 'battery', drawer: false, got: false, opened: null }
        : place(o, 'battery', i % 2 === 1),
    );
    const anchors =
      w.night.mode === 'chase'
        ? [
            [3, 3],
            [9, 1],
            [11, 3],
            [15, 1],
            [16, 3],
            [21, 1],
          ]
        : hall
          ? [
              [2, 3],
              [14, 1],
              [11, 1],
              [15, 3],
              [5, 1],
              [9, 3],
            ]
          : [
              [3, 1],
              [7, 4],
              [2, 9],
              [layouts[w.floor] ? 13 : 23, layouts[w.floor] ? 13 : 4],
              [4, 2],
              [11, 8],
            ];
    w.loot = points(anchors).map((o, i) => place(o, 'coin', i === 0 || i >= 4, i >= 4 ? 6 : 3));
    if (!hall && !shifts.special(w)) w.empty = place(cell([6 + random(7), 6 + random(4)]), 'empty', true);
  }
  function spots(w) {
    const keys = w.floor === 13 ? w.keys.filter((k, i) => i <= w.loop) : w.keys;
    return [...keys, ...w.batteries, ...w.loot, ...(w.empty ? [w.empty] : []), ...(w.anomaly?.keys || [])];
  }
  function glows(w, p, o) {
    return o.item === 'key' && !o.got && (p.compass > 0 || w.time - w.lastKeyTime >= 25);
  }
  function searchTarget(w, p) {
    let spot,
      nearest = Infinity;
    for (const o of spots(w)) {
      if (o.got || !near(w, p, o, 1.52)) continue;
      const d = distance(o, p);
      const facing = ((o.x - p.x) * Math.cos(p.angle) + (o.y - p.y) * Math.sin(p.angle)) / Math.max(0.001, d);
      if (d > 0.66 && facing < 0.46) continue;
      const score = d < 0.5 ? d - 1 : d - 0.85 * facing;
      if (score < nearest) {
        spot = o;
        nearest = score;
      }
    }
    if (!spot) return null;
    if (spot.drawer && spot.opened == null) return { type: 'drawer', spot, label: 'Выдвинуть ящик' };
    const label = {
      key: 'Взять ключ',
      mirage: 'Взять ключ',
      coin: 'Взять монеты · +' + spot.value,
      battery: p.charge >= 90 ? 'Фонарь заряжен' : 'Зарядить фонарь',
    }[spot.item];
    return { type: 'take', spot, label };
  }
  function search(w, p, spot) {
    if (spot.got) return;
    if (spot.drawer && spot.opened == null) {
      spot.opened = w.time;
      spot.got = spot.item === 'empty';
      w.events.push({ text: spot.got ? 'Ящик пуст.' : null, to: p.slot, sound: 'slide' });
      return;
    }
    if (spot.item === 'battery' && p.charge >= 90)
      return event(w, 'Заряда пока хватает. Оставь батарейку на потом.', p);
    if (spot.item === 'coin') collect(w, spot, p);
    if (spot.item === 'key') takeKey(w, spot, p);
    if (spot.item === 'mirage') event(w, 'Ключ рассыпался в пыль.', p);
    if (spot.item === 'battery') {
      p.charge = 100;
      event(w, 'Батарейка · заряд 100%', p);
    }
    spot.got = true;
    w.events.push({ sound: spot.item, to: p.slot });
  }
  // The lower landing is a disconnected part of floor 1. Its staircase
  // takes the party together and leaves every upstairs pickup untouched.
  function buildMemories(w) {
    w.hotelHeight = w.grid.length;
    const add = (type, x, y, memory) => w.props.push({ type, x, y, memory });
    if (w.floor === 1) {
      add('stairs', 5.5, 1.24, 'down');
      const room = [
        '###############',
        '#.............#',
        '#..#...#...#..#',
        '#..#...#...#..#',
        '#..#...#...#..#',
        '#..##.###.##..#',
        '#.............#',
        '#.............#',
        '###############',
      ];
      const y = w.hotelHeight;
      w.grid.push(...room.map((row) => row.padEnd(w.grid[0].length, '#')));
      w.landing = { x: 3.5, y: y + 1.5 };
      add('stairs', 1.22, y + 1.5, 'up');
      for (const [i, x] of [2.5, 7.5, 12.5].entries()) {
        add('pendulum', x, y + 7.74, 'clock' + i);
      }
      add('bag', 5.5, y + 3.5);
      add('desk', 9.5, y + 3.5);
    }
    if (w.floor === 7) add('drawer', 11.5, 4.26, 'box');
    if (w.floor === 13) add('drawer', 8.5, 6.74, 'deposit');
    if (w.floor === 27) w.props.find((o) => o.type === 'tv').memory = 'film';
    if (w.floor === 41) {
      add('drawer', 5.5, 4.26, 'photo');
      add('entry', 1.21, 5.5);
      w.props.find((o) => o.type === 'tv').memory = 'print';
    }
  }
  function uncover(w) {
    w.open = true;
    w.openedAt = w.time;
    w.grid[3] = [...w.grid[3]]
      .map((v, i) => (w.panels.some((o) => Math.floor(o.x) === i) ? '.' : v))
      .join('');
    for (const m of w.monsters) m.path = [];
  }
  function stairs(w, down) {
    w.below = down;
    w.anomaly = null;
    w.nextAnomaly = w.time + 16;
    for (const p of actors(w)) {
      Object.assign(p, down ? w.landing : { x: 5.5, y: 2.85 });
      p.hidden = p.moving = false;
      p.shield = Math.max(4, p.shield);
      p.angle = down ? 0 : Math.PI / 2;
      p.pitch = 0;
    }
  }
  function checkpoint(w) {
    // Continue an interrupted search, but start a new key hunt on defeat.
    const retry = w.phase === 'lost' || w.phase === 'retry';
    return {
      floor: w.floor,
      seed: w.seed,
      story: { ...w.story },
      got: w.loot.map((o) => o.got),
      searched: [...w.loot, ...w.keys, ...w.batteries].map(
        (o) => o.opened != null && (!retry || o.item !== 'key'),
      ),
      empty: !!w.empty?.got,
      cells: w.batteries.map((o) => !!o.got),
      open: w.open,
      below: w.below,
      keys: w.keys.map((k) => !retry && k.got),
      loop: retry ? 0 : w.loop,
      elapsed: retry ? 0 : w.time,
      night: shifts.save(w, retry),
      lastKeyTime: retry ? 0 : w.lastKeyTime,
    };
  }
  function restoreSearch(w, state) {
    if (state?.floor !== w.floor || !Array.isArray(state.got)) return;
    w.loot.forEach((o, i) => (o.got = state.got[i] === true));
    w.keys.forEach((o, i) => (o.got = state.keys?.[i] === true));
    if (w.floor === 13 && Number.isInteger(state.loop))
      w.loop = Math.min(2, count(w), Math.max(0, state.loop));
    if (Number.isFinite(state.elapsed) && state.elapsed > 0) {
      w.time = state.elapsed;
      w.nextAnomaly += w.time;
      if (Number.isFinite(state.lastKeyTime))
        w.lastKeyTime = Math.min(w.time, Math.max(0, state.lastKeyTime));
    }
    w.batteries.forEach((o, i) => (o.got = state.cells?.[i] === true));
    [...w.loot, ...w.keys, ...w.batteries].forEach((o, i) => {
      if (o.drawer && (o.got || state.searched?.[i] === true)) o.opened = -1;
    });
    if (w.empty && state.empty) Object.assign(w.empty, { got: true, opened: -1 });
    shifts.restore(w, state.night);
    if (state.open) {
      uncover(w);
      w.openedAt = -1;
    }
    if (w.floor === 1 && w.open && state.below) stairs(w, true);
  }
  function memoryTarget(w, p) {
    const o = w.props.find((o) => o.memory && near(w, p, o, 1.42));
    if (!o) return;
    const s = w.story;
    const labels = {
      down: 'Спуститься на этаж −1',
      up: 'Вернуться на этаж 1',
      clock0: 'Проверить часы · 07:10',
      clock1: 'Проверить часы · 07:11',
      clock2: s.clockDrawer ? 'Взять латунный ключ' : 'Выдвинуть ящик · 07:12',
      box: s.brass ? 'Открыть латунным ключом' : 'Осмотреть замок',
      deposit: 'Оставить 1 монету · 07:12',
      film: 'Достать негатив из телевизора',
      photo: s.deposit ? 'Забрать монету и снимок' : 'Заглянуть в левый ящик',
      print: s.film ? 'Приложить негатив к экрану' : 'Осмотреть экран',
    };
    if (s[o.memory] || (o.memory.startsWith('clock') && s.brass) || (o.memory === 'photo' && s.empty)) return;
    return { type: 'memory', memory: o.memory, label: labels[o.memory], prop: o };
  }
  function memoryAction(w, p, id) {
    const s = w.story;
    const find = (entry, text, award) => {
      s[entry] = true;
      w.events.push({ entry, text, award });
    };
    switch (id) {
      case 'down':
      case 'up':
        if (actors(w).some((q) => q.caught)) return event(w, 'Сначала спаси друзей.', p);
        stairs(w, id === 'down');
        event(
          w,
          w.below ? 'Этаж −1 · Найди часы, застывшие в 07:12.' : 'Снова первый этаж. Ключи остались у тебя.',
        );
        return;
      case 'clock0':
      case 'clock1':
        event(w, 'Стрелки дрогнули. До 07:12 ещё ' + (id === 'clock0' ? 'две минуты.' : 'минута.'), p);
        return;
      case 'clock2':
        if (!s.clockDrawer) {
          s.clockDrawer = true;
          w.events.push({ sound: 'slide', to: p.slot });
          return;
        }
        w.events.push({ sound: 'key', to: p.slot });
        return find('brass', 'Латунный ключ · На бирке выгравировано «7».', 'basement');
      case 'box':
        if (!s.brass) return event(w, 'Нет ключа. На крышке выцарапано «−1».', p);
        return find('box', 'В шкатулке лежал снимок моей квартиры.');
      case 'deposit':
        if (!p.bag?.coins) return event(w, 'Для ящика нужна одна монета. Осмотрись в коридоре.', p);
        p.bag.coins--;
        s.owner = Object.keys(w.players).find((key) => w.players[key] === p);
        s.skin = p.bag.skin;
        s.slot = p.slot;
        return find('deposit', 'Монета осталась в правом ящике. Внутри вырезано «41».');
      case 'film':
        return find('film', 'Негатив · Прояви его у экрана в квартире № 41.');
      case 'photo': {
        if (!s.deposit) return find('empty', 'На дне пустого ящика остался круглый след.');
        const payer = Object.hasOwn(w.players, s.owner) ? w.players[s.owner] : p;
        const bag = payer.bag || p.bag;
        if (!bag) return;
        bag.coins = Math.min(999999, bag.coins + 1);
        w.slamAt = w.time;
        for (const player of actors(w)) player.shield = Math.max(player.shield, 5);
        return find('photo', 'Монета вернулась. За спиной тихо закрылась дверь.', 'photo');
      }
      case 'print':
        if (!s.film) return event(w, 'Под стеклом прорезь для негатива с 27-го этажа.', p);
        return find('print', 'На плёнке проступило второе лицо.');
    }
  }
  function collect(w, o, p) {
    if (o.got) return;
    o.got = true;
    p.stats.coins += o.value;
    for (const member of actors(w))
      if (member.bag) member.bag.coins = Math.min(999999, member.bag.coins + o.value);
    event(w, '+' + o.value + (o.value === 3 ? ' монеты' : ' монет') + (w.coop ? ' каждому' : ''));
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
      { 13: [10, 2], 25: [5, 10], 41: [5, 10], 66: [5, 11], 99: [6, 12] }[w.floor] ||
        ([7, 27].includes(w.floor) ? [11, 10] : [13, 5]),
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
      ...(w.below ? w.landing : w.spawn),
      angle: w.below ? 0 : [7, 27].includes(w.floor) ? Math.PI : 0,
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
      hearts: 3,
      caught: false,
      hidden: false,
      sneak: false,
      moving: false,
      travel: 0,
    };
    if (w.night.mode === 'chase' && w.night.started) Object.assign(w.players[id], at(actors(w)[0]));
    if (w.night.mode === 'power') w.players[id].lamp = true;
    if (!shifts.special(w) && actors(w).length === 2 && !w.monsters.some((m) => m.kind === twinKind))
      addTwin(w);
  }
  function leave(w, id) {
    delete w.players[id];
    if (actors(w).length < 2 && ![41, 99].includes(w.floor))
      w.monsters = w.monsters.filter((m) => m.kind !== twinKind);
  }
  function activeKeys(w) {
    return w.keys.filter((k, i) => !k.got && (w.floor !== 13 || i === w.loop));
  }
  function unlocked(w) {
    return w.night.mode === 'keys' ? count(w) === 3 : w.night.done;
  }
  function actionTarget(w, p) {
    if (!p || p.caught || w.phase !== 'playing') return null;
    if (p.hidden) return { type: 'exit', label: 'Выйти из шкафа' };
    const friend = actors(w).find((o) => o.caught && near(w, p, o, 1.55));
    if (friend) return { type: 'rescue', friend, label: 'Спасти · ' + label(friend) };
    const memory = memoryTarget(w, p);
    if (w.below) return memory || null;
    const find = searchTarget(w, p);
    const device = shifts.target(w, p, near);
    if (
      device &&
      (!find ||
        distance(p, device.spot) < 0.53 ||
        (distance(p, find.spot) > 0.6 && aimedAt(p, device.spot, 0.8) && !aimedAt(p, find.spot, 0.95)))
    )
      return device;
    if (
      memory &&
      (!find ||
        distance(p, memory.prop) < 0.55 ||
        (distance(p, find.spot) > 0.65 &&
          aimedAt(p, memory.prop, 0.78) &&
          distance(p, memory.prop) < distance(p, find.spot)))
    )
      return memory;
    if (find && distance(p, find.spot) < 0.65) return find;
    if (!w.open) {
      const panel = w.panels.find((o) => near(w, p, o, 1.18));
      if (panel) {
        const spot = { x: panel.x, y: panel.y - 0.49 };
        // Up close, the panel spans a wider angle than a distant target.
        const facing = aimedAt(p, spot, 0.8);
        if (p.lamp && facing)
          return {
            type: 'secret',
            label: {
              wardrobe: 'Отодвинуть шкаф',
              painting: 'Снять картину',
              crack: 'Разобрать кладку',
            }[panel.cover],
          };
        if (facing || (w.night.mode !== 'chase' && !find && !w.closets.some((o) => near(w, p, o, 1.32))))
          return { type: 'mark', label: 'Направь луч на домик' };
      }
    }
    if (find && !near(w, p, w.door, 0.6) && !w.closets.some((o) => near(w, p, o, 0.6))) return find;
    if (near(w, p, w.door, 1.6)) {
      if (w.night.mode === 'code' && w.night.heard && !w.night.done)
        return { type: 'pin', label: 'Набрать код' };
      return { type: 'door', label: w.night.mode === 'lift' ? 'Войти в лифт' : 'Открыть дверь' };
    }
    if (w.closets.some((o) => near(w, p, o, 1.32))) return { type: 'hide', label: 'Спрятаться' };
    return null;
  }
  function takeKey(w, k, p) {
    k.got = true;
    k.opened ??= w.time;
    w.lastKeyTime = w.time;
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
    if (w.below && button.startsWith('item:')) return event(w, 'Прибереги предметы для отеля.', p);
    if (button.startsWith('item:')) return consume(w, p, button.slice(5));
    if (button === 'lamp') {
      if (p.hidden) return;
      if (!p.lamp && p.charge < 5) return event(w, 'Подожди, пока фонарь зарядится.', p);
      p.lamp = !p.lamp;
      return;
    }
    if (/^pin:[0-9]{3}$/.test(button)) return shifts.enter(w, p, button.slice(4), near);
    if (button !== 'use') return;
    const target = actionTarget(w, p);
    switch (target?.type) {
      case 'device':
        return shifts.use(w, p, target.spot);
      case 'memory':
        return memoryAction(w, p, target.memory);
      case 'drawer':
      case 'take':
        return search(w, p, target.spot);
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
        target.friend.hearts = 2;
        target.friend.shield = p.shield = 4;
        event(w, label(p) + ' выручает ' + label(target.friend) + '!');
        event(w, null, p, 'rescue');
        return;
      case 'mark':
        return event(w, target.label, p);
      case 'secret':
        uncover(w);
        event(
          w,
          w.floor === 1
            ? 'За шкафом есть лестница. Подойди к двери «−1».'
            : 'Тайник открыт. Внутри батарейка и второй выход.',
        );
        event(w, null, p, 'secret');
        return;
      case 'door':
        if (!unlocked(w) && w.night.mode !== 'keys')
          return event(w, shifts.intro(w) || 'Сначала победи босса.', p);
        if (count(w) < 3 && w.night.mode === 'keys')
          return event(w, 'Найдено ключей ' + count(w) + ' из 3.', p);
        if (actors(w).some((o) => o.caught)) return event(w, 'Сначала спаси друзей.', p);
        if (achievements[w.floor]) event(w, null, null, String(w.floor));
        w.phase = w.floor === 100 ? 'won' : 'next';
        return;
      default:
        event(
          w,
          w.below
            ? w.story.brass
              ? 'Лестница наверх в начале коридора.'
              : 'Открой тумбочку под часами 07:12.'
            : 'Подойди к тумбочке, шкафу, двери или знаку домика.',
          p,
        );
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
        (!w.night.boss ||
          w.night.done ||
          distance({ x: a, y: b }, w.night.boss) > 1.25 ||
          distance({ x: a, y: b }, w.night.boss) > distance(p, w.night.boss)) &&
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
        ['Опять 07:12. Обыщи тумбочки слева.', '07:13. Теперь ключ слева.', '07:14. Ищи справа.'][w.loop],
        p,
      );
    }
  }
  function updateLampAndShield(w, p, dt) {
    if (!w.below) p.shield = Math.max(0, p.shield - dt);
    p.charge = Math.max(0, Math.min(100, p.charge + dt * (p.lamp ? -2 : 1.6)));
    if (!p.charge && p.lamp) {
      p.lamp = false;
      event(w, 'Фонарь разряжен. Заряд восстанавливается.', p);
    }
  }
  function freeCells(w) {
    const cells = [];
    w.grid.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === '.' && y < w.hotelHeight && (w.open || y > 3) && (w.floor !== 13 || x < 16))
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
    if (!twin && w.night.gaze) {
      let watched = false;
      for (const p of players) {
        const close = living.includes(p) && distance(p, m) < 6.5 && linesClear(w, m, p);
        const seen = close && shifts.facing(p, m) > 0.88;
        if (seen) watched = true;
        const danger = close && !p.shield && (w.night.gaze === 'turn' ? seen : !seen);
        p.stare = danger ? (p.stare || 0) + dt : 0;
        if (p.stare > 2.65) {
          p.stare = 0;
          shifts.fail(w, p, name(m.kind));
        }
      }
      if ((w.night.gaze === 'watch' && watched) || w.phase === 'lost') return;
    }
    const victim = living.find((p) => {
      if (p.sneak || p.shield > 0) return false;
      const d = distance(m, p);
      return (
        (p.moving && d < (m.kind === 2 ? 6 : 3.2)) ||
        (m.kind !== 2 && d < Math.min(8, 4.5 + w.floor * 0.12) && linesClear(w, m, p))
      );
    });
    if (!twin) m.hover = (m.hover || 0) + dt;
    if (m.kind === 3 && rush(w, m, victim, living, dt)) return;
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
      const used = [
        w.spawn,
        w.door,
        ...w.keys,
        ...w.night.devices,
        ...w.closets,
        ...w.loot,
        ...w.batteries,
        ...w.props,
        ...w.panels,
        ...actors(w),
      ];
      if (w.empty) used.push(w.empty);
      const cells = availableWalls(w).filter((v) => used.every((o) => distance(v, o) > 1.42));
      while (cells.length && w.anomaly.keys.length < 5) {
        const [v] = cells.splice(Math.floor(Math.random() * cells.length), 1);
        if (w.anomaly.keys.every((o) => distance(v, o) > 1.42))
          w.anomaly.keys.push({ ...v, item: 'mirage', drawer: true, opened: null, got: false });
      }
    }
    for (const p of actors(w)) p.survivor = !p.caught;
    w.nextAnomaly = w.time + 20 + Math.random() * 16;
    event(w, 'Аномалия · ' + anomalies[kind]);
  }
  function tick(w, inputs, dt) {
    if (w.phase !== 'playing') return;
    w.time += dt;
    if (!w.below) w.freeze = Math.max(0, w.freeze - dt);
    for (const [id, p] of Object.entries(w.players)) {
      if (!w.below)
        for (const effect of ['silence', 'speed', 'compass']) p[effect] = Math.max(0, p[effect] - dt);
      walk(w, p, inputs[id] || {}, dt);
      updateLampAndShield(w, p, dt);
    }
    if (w.below) return;
    shifts.tick(w, dt, linesClear);
    if (w.phase !== 'playing') return;
    if (!shifts.special(w)) anomaliesTick(w);
    for (const m of w.monsters) {
      if (!w.freeze) hunt(w, m, dt);
      if (w.phase === 'lost') return;
    }
    for (const p of actors(w)) if (p.caught) p.survivor = false;
    if (w.coop && actors(w).every((p) => p.caught)) w.phase = 'retry';
  }
  return {
    create,
    checkpoint,
    restoreSearch,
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
    unlocked,
    activeKeys,
    spots,
    glows,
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
