// Pure simulation shared by the host, the browser HUD and the offline tests.
const Night = (() => {
  const bossList = [
    ['Звонарь', 'dash still dash', '#ffb74c', 'Уйди с линии удара. После звона замри.'],
    ['Многоглаз', 'turn watch dark', '#ff5656', 'Красные глаза требуют отвернуться, голубые — смотреть.'],
    ['Ткачиха', 'run dash still', '#9ff8df', 'Рви паутину движением. Не стой на красной метке.'],
    ['Утопленник', 'near far dark dash', '#63deff', 'Нырни внутрь волны, затем отступи от водоворота.'],
    ['Часовщик', 'still run watch turn', '#ffdf84', 'Слушай ход часов. Маятник меняет правила.'],
    ['Ловчий', 'dark dash near dash', '#fa8057', 'Погаси свет на охоте и уклоняйся от наскока.'],
    [
      'Хор масок',
      'watch turn quiet run watch',
      '#e4afff',
      'Следи за масками. Во время шёпота включи «Тихо».',
    ],
    [
      'Корнеплёт',
      'far run near still dash',
      '#b7ed87',
      'Обходи корни, меняй дистанцию и вырывайся из хватки.',
    ],
    [
      'Ночной мотылёк',
      'dark watch turn dash quiet',
      '#88caff',
      'Он летит на свет. Отличай тьму от команды смотреть.',
    ],
    [
      'Хозяин отеля',
      'turn dash still near dark run watch far',
      '#ffd485',
      'Последний бой. Следи за сменой правил и береги три жизни.',
    ],
  ].map(([name, pattern, color, tip], i) => ({
    name,
    pattern: pattern.split(' '),
    color,
    tip,
    hp: i === 9 ? 6 : 3 + Math.floor(i / 3),
  }));
  const attacks = {
    dash: ['Наскок', 'Шагни в сторону от метки'],
    still: ['Бой часов', 'Замри на месте'],
    turn: ['Красный взгляд', 'Отвернись от босса'],
    watch: ['Синий взгляд', 'Смотри на босса'],
    run: ['Ловушка', 'Сдвинься на 2 метра'],
    near: ['Волна', 'Подойди ближе 4 м'],
    far: ['Воронка', 'Отойди дальше 5 м'],
    dark: ['Охота', 'Выключи фонарь'],
    quiet: ['Шёпот', 'Включи «Тихо»'],
  };
  const rooms = {
    restaurant: 'Ресторан',
    pool: 'Бассейн',
    clinic: 'Больница',
    cellar: 'Подвал',
    suite: 'Заброшенные номера',
  };
  const themes = Object.keys(rooms);
  const modes = ['boss', 'keys', 'power', 'chase', 'code', 'keys', 'lift', 'keys', 'chase', 'keys'];
  const mode = (n) => ([7, 13, 25, 27, 41, 66, 99].includes(n) ? 'keys' : modes[n % 10]);
  const zone = (n) =>
    n < 2 || [7, 13, 25, 27, 41, 66, 99].includes(n) ? '' : themes[(n - 2 + Math.floor(n / 10) * 2) % 5];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const players = (w) => Object.values(w.players).filter((p) => !p.caught);
  const signal = (w, sound, text, to) => w.events.push({ sound, text, to });
  const special = (w) => ['boss', 'chase'].includes(w.night.mode);
  // A wide, unobstructed hall for light combat. On collapsing floors each
  // of the three breaks leaves a full lane through to the next section.
  function plan(n, random) {
    if (mode(n) === 'boss') return ['#'.repeat(16), ...Array(9).fill('#..............#'), '#'.repeat(16)];
    if (mode(n) !== 'chase') return;
    const rows = Array.from({ length: 3 }, () => ('#' + '.'.repeat(23) + '#').split(''));
    let side = random(2) * 2;
    for (const x of [7, 13, 18]) {
      const gap = side;
      side = 2 - side;
      for (let y = 0; y < 3; y++) if (y !== gap) rows[y][x] = '#';
    }
    return ['#'.repeat(25), ...rows.map((r) => r.join('')), '#'.repeat(25)];
  }
  function prepare(w) {
    const type = mode(w.floor);
    w.night = { mode: type, room: zone(w.floor), step: 0, done: false, fx: null, next: 8, devices: [] };
    if (!special(w)) return;
    const fight = type === 'boss',
      y = fight ? 8.5 : 5.5;
    w.spawn = { x: fight ? 3.5 : 1.5, y };
    w.door = { x: fight ? 14.73 : 23.73, y };
    w.closets = [];
    w.monsters = [];
    w.props = [];
    w.keys = [];
    w.batteries.length = 1;
    if (fight) w.batteries.push({ x: 4, y: 5 }, { x: 11, y: 11 });
  }
  function create(w, random) {
    const a = w.night,
      n = w.floor;
    const sequence = [0, 1, 2];
    for (let i = 2; i > 0; i--) {
      const j = random(i + 1);
      [sequence[i], sequence[j]] = [sequence[j], sequence[i]];
    }
    a.order = sequence;
    a.pin = String(100 + random(900));
    if (a.mode === 'boss') {
      const id = n / 10 - 1;
      a.boss = {
        id,
        x: 7.6,
        y: 8.5,
        hp: bossList[id].hp,
        phase: 'intro',
        left: 3.5,
        duration: 3.5,
        round: 0,
        charge: 0,
        clock: 0,
      };
    } else if (a.mode === 'chase') {
      a.front = -4;
      a.started = false;
    } else if (a.mode !== 'keys') {
      // Reuse the accessible, separated wall sites of the usual key drawers.
      const count = a.mode === 'power' ? 3 : a.mode === 'lift' ? 2 : 1;
      a.devices = w.keys
        .slice(0, count)
        .map(({ x, y, dx, dy }, i) => ({ x, y, dx, dy, i, type: a.mode === 'code' ? 'phone' : 'switch' }));
      w.keys = [];
    }
    if (n === 1) a.devices.push({ x: 3.76, y: 4.23, dx: -1, dy: 0, type: 'phone', i: 0 });
    if (n === 1 || a.mode === 'code') a.next = 2.2;
    a.gaze = n !== 25 && n % 10 === 5 ? 'turn' : n % 10 === 9 && n !== 99 ? 'watch' : '';
  }
  function save(w, retry) {
    const a = w.night;
    if (retry) return null;
    return { mode: a.mode, done: a.done, step: a.step, heard: a.heard, seen: a.seen };
  }
  function restore(w, s) {
    const a = w.night;
    if (!s || s.mode !== a.mode) return;
    if (a.mode !== 'chase') a.done = s.done === true;
    if (a.done && a.boss) Object.assign(a.boss, { phase: 'dead', hp: 0, left: 0 });
    if (Number.isInteger(s.step) && s.step > 0 && s.step <= 3) a.step = s.step;
    a.heard = !!s.heard;
    a.seen = !!s.seen;
    if (a.seen || a.heard) a.next = w.time + 12;
  }
  function active(w, i) {
    const a = w.night;
    if (a.mode === 'lift') return a.done || a.first === i;
    if (a.mode === 'power') return a.order.indexOf(i) < a.step;
    return a.heard;
  }
  function target(w, p, near) {
    const a = w.night;
    if (a.done) return;
    const o = a.devices.find((v) => !active(w, v.i) && near(w, p, v, 1.52));
    if (!o) return;
    const label =
      o.type === 'phone'
        ? 'Снять трубку'
        : a.mode === 'power'
          ? 'Включить щиток ' + (o.i + 1)
          : 'Опустить рычаг ' + (o.i ? 'Б' : 'А');
    return { type: 'device', spot: o, label };
  }
  function use(w, p, o) {
    const a = w.night;
    if (o.type === 'phone') {
      a.heard = true;
      if (w.floor === 1) {
        p.compass = Math.max(p.compass, 20);
        haunt(w, 'visitor', '«Не оборачивайся. Я отметил ключи. Беги!»');
      } else signal(w, 'wire', 'Голос в трубке диктует код задом наперёд · ' + digits(a));
      return;
    }
    if (a.mode === 'power') {
      if (a.order[a.step] !== o.i) {
        a.step = 0;
        return signal(w, 'error', 'Короткое замыкание! Начни с щитка ' + (a.order[0] + 1));
      }
      a.step++;
      if (a.step !== 3) return signal(w, 'wire', 'Есть контакт! Дальше щиток ' + (a.order[a.step] + 1));
    } else if (a.mode === 'lift') {
      if (a.first == null) {
        a.first = o.i;
        a.operator = p.slot;
        a.until = players(w).length > 1 ? w.time + 40 : null;
        return signal(w, 'wire', a.until ? 'Второй рычаг должен опустить друг.' : 'Остался ещё один рычаг.');
      }
      if (a.operator === p.slot && players(w).length > 1)
        return signal(w, 'error', 'Позови друга ко второму рычагу.', p.slot);
    }
    a.done = true;
    signal(
      w,
      'open',
      a.mode === 'power' ? 'Питание восстановлено. Иди к выходу.' : 'Лифт запущен. Вход открыт.',
    );
  }
  const digits = (a) => a.pin.split('').reverse().join(' ');
  function enter(w, p, code, near) {
    const a = w.night;
    if (a.mode !== 'code' || !a.heard || a.done || p.hidden || !near(w, p, w.door, 1.6)) return;
    if (code !== a.pin) return signal(w, 'error', 'Неверно. Прочитай цифры справа налево.', p.slot);
    a.done = true;
    signal(w, 'open', 'Код принят. Открой дверь.');
  }
  function haunt(w, kind, text) {
    const a = w.night;
    a.fx = { kind, at: w.time };
    if (kind === 'visitor') {
      a.seen = true;
      a.rang = true;
    }
    a.next = w.time + 13 + Math.random() * 12;
    signal(w, kind, text);
  }
  function events(w) {
    const a = w.night;
    if (a.fx && w.time - a.fx.at > 4) a.fx = null;
    if (w.time < a.next) return;
    if ((w.floor === 1 || a.mode === 'code') && !a.heard && !a.rang) {
      a.rang = true;
      haunt(
        w,
        'ring',
        w.floor === 1 ? 'Впереди звонит телефон. Подойди и сними трубку.' : 'Где-то звонит телефон…',
      );
      a.next = w.time + 6;
    } else if (w.floor === 1 && !a.seen) haunt(w, 'visitor', 'Кто-то вышел из стены…');
    else {
      const k = ['knock', 'slideRoom', 'ring'].filter((k) => k !== a.previous);
      const kind = k[Math.floor(Math.random() * k.length)];
      a.previous = kind;
      haunt(
        w,
        kind,
        {
          knock: 'Три удара в дверь.',
          slideRoom: 'Мебель сдвинулась сама.',
          ring: 'Звонок из пустого номера.',
        }[kind],
      );
    }
  }
  function phase(b, name, seconds) {
    b.phase = name;
    b.left = b.duration = seconds;
  }
  function facing(p, o) {
    const x = o.x - p.x,
      y = o.y - p.y;
    return (
      ((x * Math.cos(p.angle) + y * Math.sin(p.angle)) * Math.cos(p.pitch || 0)) /
      Math.max(0.001, Math.hypot(x, y))
    );
  }
  function safe(p, b) {
    const from = p.mark || p;
    const d = distance(p, b);
    switch (b.attack) {
      case 'dash': {
        // Strike along the original line even if the target has since moved.
        const x = b.x - from.x,
          y = b.y - from.y;
        const d = Math.hypot(x, y);
        return d < 0.05
          ? distance(p, from) > 1
          : Math.abs((p.x - from.x) * y - (p.y - from.y) * x) / d >= 0.92;
      }
      case 'still':
        return !p.moving;
      case 'watch':
        return facing(p, b) > 0.865;
      case 'turn':
        return facing(p, b) < 0.25;
      case 'run':
        return distance(p, from) >= 2;
      case 'far':
        return d > 5;
      case 'near':
        return d < 4;
      case 'dark':
        return !p.lamp;
      case 'quiet':
        return p.sneak;
    }
    return true;
  }
  function attack(w, b) {
    const spec = bossList[b.id];
    // The final guardian chains two attacks before exposing its last two seals.
    b.attack = spec.pattern[b.round % spec.pattern.length];
    b.round++;
    b.charge = 0;
    phase(
      b,
      'warn',
      Math.max(2.1, 3.55 - 0.08 * b.id - 0.12 * (spec.hp - b.hp)) +
        (b.attack === 'near' || b.attack === 'far' ? 1 : 0),
    );
    for (const p of players(w)) p.mark = { x: p.x, y: p.y };
    signal(w, 'alarm');
  }
  function fail(w, p, killer) {
    p.caught = true;
    p.moving = false;
    p.lamp = false;
    if (!w.coop) {
      w.phase = 'lost';
      w.killer = killer;
    } else signal(w, 'wound', 'Игрок №' + p.slot + ' пойман! Спаси его.');
  }
  function fight(w, dt, lines) {
    const a = w.night,
      b = a.boss,
      spec = bossList[b.id];
    if (a.done || w.freeze) return;
    b.clock += dt;
    b.left -= dt;
    const team = players(w);
    if (b.phase === 'warn') {
      if (b.left > 0) return;
      for (const p of team) {
        p.evaded = safe(p, b) || p.shield > 0;
        if (!p.evaded) {
          p.wound = w.time;
          if (--p.hearts <= 0) fail(w, p, spec.name);
        }
      }
      phase(b, 'strike', 0.7);
      if (b.attack === 'dash') {
        b.origin = { x: b.x, y: b.y };
        b.point = team[0]?.mark || b.origin;
      }
      signal(w, 'strike');
    } else if (b.phase === 'strike') {
      if (b.attack === 'dash') {
        const f = 0.85 * Math.sin((Math.PI * Math.max(0, b.left)) / b.duration);
        b.x = b.origin.x + (b.point.x - b.origin.x) * f;
        b.y = b.origin.y + (b.point.y - b.origin.y) * f;
      }
      if (b.left > 0) return;
      if (team.some((p) => p.evaded)) {
        if (b.id === 9 && b.hp <= 2 && !b.combo) {
          b.combo = true;
          attack(w, b);
          return;
        }
        b.combo = false;
        b.center = b.y;
        for (const p of team) p.charge = Math.max(16, p.charge);
        phase(b, 'expose', 5.5 - 0.12 * b.id);
        signal(w, 'chime');
      } else attack(w, b);
    } else if (b.phase === 'expose') {
      if (b.id === 8 || b.id === 9) b.y = b.center + Math.sin((b.duration - b.left) * 2.1) * 0.92;
      const lit = team.filter((p) => p.lamp && facing(p, b) > 0.96 && lines(w, p, b));
      b.charge = Math.max(0, b.charge + dt * (lit.length ? 1.32 + 0.46 * (lit.length - 1) : -0.32));
      if (b.charge >= 1) {
        b.charge = 0;
        b.hp--;
        b.hit = w.time;
        if (!b.hp) {
          phase(b, 'dead', 0);
          a.done = true;
          for (const p of Object.values(w.players))
            if (p.caught) {
              p.caught = false;
              p.hearts = 1;
            }
          signal(w, 'open', spec.name + ' повержен. Выход открыт!');
        } else {
          phase(b, 'recoil', 1.25);
          b.origin = { x: b.x, y: b.y };
          signal(w, 'crack');
        }
      } else if (b.left <= 0) attack(w, b);
    } else {
      if (b.phase === 'recoil') {
        const f = 1 - Math.max(0, b.left / b.duration) ** 2;
        const x = 8.4 + 1.55 * Math.cos(b.round * 2),
          y = 8.5 + 2.55 * Math.sin(b.round * 2.35);
        b.x = b.origin.x + (x - b.origin.x) * f;
        b.y = b.origin.y + (y - b.origin.y) * f;
      }
      if (b.left <= 0) attack(w, b);
    }
  }
  function tick(w, dt, lines) {
    const a = w.night;
    if (a.boss) {
      fight(w, dt, lines);
      return;
    }
    if (a.mode === 'chase') {
      if (a.done) return;
      const team = players(w);
      if (!a.started && team.some((p) => p.x > 3)) {
        a.started = true;
        signal(w, 'strike', 'Коридор рушится! Беги к выходу!');
      }
      if (!a.started || w.freeze) return;
      a.front += dt * (1.15 + w.floor * 0.005);
      if (team.some((p) => p.x < a.front)) {
        w.killer = 'Обвал';
        w.phase = w.coop ? 'retry' : 'lost';
      } else if (team.length && team.every((p) => p.x >= 21.8)) {
        a.done = true;
        signal(w, 'open', 'Все в безопасности! Открой дверь.');
      }
      return;
    }
    if (a.mode === 'lift' && !a.done && a.first != null) {
      if (players(w).length < 2) a.until = null;
      if (a.until && w.time >= a.until) {
        a.first = a.operator = a.until = null;
        signal(w, 'error', 'Рычаги вернулись в исходное положение.');
      }
    }
    events(w);
  }
  function next(w, p) {
    const a = w.night;
    if (a.done) return w.door;
    if (a.mode === 'code') return a.heard ? w.door : a.devices[0];
    if (a.mode === 'power') return a.devices[a.order[a.step]];
    if (a.mode === 'lift') return a.devices[a.first == null ? (p.slot - 1) % 2 : 1 - a.first];
    if (a.boss) return a.boss;
    return w.door;
  }
  const intro = (w) =>
    ({
      power: 'Питание отключено. Включай щитки в указанном порядке.',
      code: 'Найди телефон. Голос читает код от двери задом наперёд.',
      lift:
        players(w).length > 1
          ? 'Разделитесь. Два игрока должны включить разные рычаги за 40 с.'
          : 'Опусти оба рычага и запусти лифт.',
      chase: 'После старта пол начнёт рушиться. Обходи завалы до конца коридора!',
    })[w.night.mode] ||
    (w.night.gaze === 'turn'
      ? 'Не смотри на красную Тень. Ищи ключи в ящиках.'
      : w.night.gaze === 'watch'
        ? 'Синий взгляд. Не упускай Тень из виду, пока она рядом.'
        : '');
  return {
    bossList,
    attacks,
    rooms,
    plan,
    zone,
    mode,
    special,
    prepare,
    create,
    save,
    restore,
    active,
    target,
    use,
    enter,
    facing,
    safe,
    tick,
    fail,
    next,
    digits,
    intro,
  };
})();
if (typeof module !== 'undefined') module.exports = Night;
