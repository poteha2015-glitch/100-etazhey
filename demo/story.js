/** The demo's story is independent of rendering, input and browser storage. */
export const CLUES = Object.freeze([
  Object.freeze({"id":"note1","title":"Запись №1 — Повтор","text":"Если утро повторится, проверь пакет у двери. Я уже выносил его. Часы снова показывают 07:12."}),
  Object.freeze({"id":"note2","title":"Запись №2 — Тишина","text":"В отеле шаги слышны издалека. Двигайся тихо. Предохранитель я видел в западном коридоре, возле лампы."}),
  Object.freeze({"id":"note3","title":"Запись №3 — Лифт","text":"Предохранитель нужен щитку у лифта. Одного света мало: ищи фотографию на тумбе в восточной части этажа."}),
  Object.freeze({"id":"note4","title":"Запись №4 — Дом","text":"Если лифт вернёт тебя домой, сравни рисунок на косяке с фотографией. Кто оставил первую запись? Почерк кажется знакомым."}),
  Object.freeze({
    id: 'earlymark',
    title: 'Дом без стены',
    text: 'У входной двери нацарапан маленький дом. Его правая стена не закончена. Под краской видны ещё несколько таких же линий.',
  }),
  Object.freeze({
    id: 'maintenance',
    title: 'Записка технику',
    text: '«Не заделывай разрыв. После отключения всё снова станет на место. Отметку у двери оставь: иначе я опять не вспомню». Подпись срезана вместе с краем бумаги.',
  }),
  Object.freeze({
    id: 'photo',
    title: 'Человек на фотографии',
    text: 'На снимке — моя квартира и человек в моей куртке. У него в руке карандаш. Он рисует на дверном косяке дом с незамкнутой стеной. Снимок сделан вчера. Я не помню этого.',
  }),
]);

const SCENES = ['morning', 'landing', 'hotel', 'return'];
const FLAG_NAMES = [
  'tvWatched', 'bagTaken', 'trashDisposed', 'loopStarted', 'anomalyNoticed',
  'entityMet', 'fuseTaken', 'power', 'photoFound', 'sigilExamined',
  'maintenanceRead', 'returnSigilExamined',
];
const CLUE_IDS = CLUES.map(({ id }) => id);

const APARTMENT = [
  '#################',
  '#.......#.......#',
  '#.......#.......#',
  '#.......#.......#',
  '#...............#',
  '###..#####..#####',
  '#.......#.......#',
  '#...............#',
  '#.......#.......#',
  '#.......#.......#',
  '#...............#',
  '#.......#.......#',
  '#################',
];

const LANDING = [
  '###############',
  '#.............#',
  '#.###########.#',
  '#.#.........#.#',
  '#.#.#######.#.#',
  '#...#.....#...#',
  '###.#.....#.###',
  '#.............#',
  '#.###########.#',
  '#.............#',
  '###############',
];

const HOTEL = [
  '###################',
  '#.....#...........#',
  '#.###.#.#####.###.#',
  '#...#...#...#...#.#',
  '###.#####.#.###.#.#',
  '#.........#.....#.#',
  '#.#######.#####.#.#',
  '#.#.....#.......#.#',
  '#.#.###.#########.#',
  '#...#.............#',
  '###.#.###########.#',
  '#...#.....#.......#',
  '#.#######.#####.#.#',
  '#.......#.....#...#',
  '#.#####.#####.###.#',
  '#.................#',
  '###################',
];

function object(id, type, x, y, label, interactive = true, active = true) {
  return { id, type, x: x + 0.5, y: y + 0.5, label, interactive, active };
}

export function createState() {
  return {
    version: 1,
    scene: 'morning',
    flags: Object.fromEntries(FLAG_NAMES.map((name) => [name, false])),
    clues: [],
    completed: false,
  };
}

/** Restore only the known schema and reject impossible progression checkpoints. */
export function restoreState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.version !== 1 || !SCENES.includes(raw.scene) || typeof raw.completed !== 'boolean') return null;
  if (!raw.flags || typeof raw.flags !== 'object' || Array.isArray(raw.flags)) return null;
  if (Object.keys(raw.flags).length !== FLAG_NAMES.length) return null;
  if (!FLAG_NAMES.every((name) => Object.hasOwn(raw.flags, name) && typeof raw.flags[name] === 'boolean')) return null;
  if (!Array.isArray(raw.clues) || raw.clues.length > CLUE_IDS.length) return null;
  if (!raw.clues.every((id) => CLUE_IDS.includes(id)) || new Set(raw.clues).size !== raw.clues.length) return null;

  const f = raw.flags;
  if (f.trashDisposed && (!f.bagTaken || !f.tvWatched)) return null;
  if (f.loopStarted && !f.trashDisposed) return null;
  if (f.anomalyNoticed && !f.loopStarted) return null;
  if (f.entityMet && !f.anomalyNoticed) return null;
  if ((f.fuseTaken || f.photoFound || f.maintenanceRead) && !f.entityMet) return null;
  if (f.power && !f.fuseTaken) return null;
  if (f.returnSigilExamined && (raw.scene !== 'return' || !f.sigilExamined)) return null;
  if (raw.completed !== f.returnSigilExamined) return null;
  if (raw.clues.includes('earlymark') !== f.sigilExamined) return null;
  if (raw.clues.includes('maintenance') !== f.maintenanceRead) return null;
  if (raw.clues.includes('photo') !== f.photoFound) return null;

  if (raw.scene === 'morning' && (f.entityMet || (f.trashDisposed && !f.loopStarted))) return null;
  if (raw.scene === 'landing' && (!f.tvWatched || !f.bagTaken || f.loopStarted || f.entityMet)) return null;
  if (raw.scene === 'hotel' && !f.entityMet) return null;
  if (raw.scene === 'return' && (!f.entityMet || !f.power || !f.photoFound)) return null;

  return {
    version: 1,
    scene: raw.scene,
    flags: Object.fromEntries(FLAG_NAMES.map((name) => [name, f[name]])),
    clues: [...raw.clues],
    completed: raw.completed,
  };
}

function inventory(state) {
  const items = [];
  if (state.flags.bagTaken && !state.flags.trashDisposed) items.push('Мусорный пакет');
  if (state.flags.fuseTaken && !state.flags.power) items.push('Керамический предохранитель');
  if (state.flags.photoFound) items.push('Фотография квартиры');
  return items;
}

const NOTES = [{"id":"note1","title":"Запись №1 — Повтор","text":"Если утро повторится, проверь пакет у двери. Я уже выносил его. Часы снова показывают 07:12.","scene":"morning","x":12,"y":7},{"id":"note2","title":"Запись №2 — Тишина","text":"В отеле шаги слышны издалека. Двигайся тихо. Предохранитель я видел в западном коридоре, возле лампы.","scene":"hotel","x":2,"y":1},{"id":"note3","title":"Запись №3 — Лифт","text":"Предохранитель нужен щитку у лифта. Одного света мало: ищи фотографию на тумбе в восточной части этажа.","scene":"hotel","x":6,"y":5},{"id":"note4","title":"Запись №4 — Дом","text":"Если лифт вернёт тебя домой, сравни рисунок на косяке с фотографией. Кто оставил первую запись? Почерк кажется знакомым.","scene":"hotel","x":16,"y":11}];
function noteObjects(state){return NOTES.filter(n=>n.scene===state.scene).map(n=>object(n.id,'note',n.x,n.y,'Прочитать '+n.title));}
function apartmentObjects(state) {
  const f = state.flags;
  const returning = state.scene === 'return';
  return [
    object('tv', 'tv', 6, 3, 'Послушать новости'),
    object('bag', 'bag', 13, 9, f.loopStarted ? 'Осмотреть пакет' : 'Взять мусорный пакет', true, !returning && (!f.bagTaken || f.loopStarted)),
    object('door', 'door', 15, 7, returning ? 'Проверить входную дверь' : 'Выйти из квартиры'),
    object('sigil', 'sigil', 14, 7, returning ? 'Сравнить знак с фотографией' : 'Осмотреть отметку на косяке'),
    object('bed', 'bed', 2, 1, 'Неприбранная кровать', false),
    object('table', 'table', 12, 2, 'Остывший чай', false),
    object('plant', 'plant', 10, 6, 'Старый фикус', false),
    object('lamp', 'lamp', 6, 1, 'Настольная лампа', false),
    object('entity', 'entity', 15, 6, 'Кто-то за дверью', false, !returning && f.anomalyNoticed),
  ];
}

export function getWorld(state) {
  const f = state.flags;
  const common = { inventory: inventory(state) };
  if (state.scene === 'morning') {
    let objective;
    if (f.loopStarted) {
      objective = f.anomalyNoticed ? 'Кто-то стоит за входной дверью. Открой её.' : 'Пакет снова у двери. Проверь его.';
    } else if (!f.tvWatched && !f.bagTaken) {
      objective = 'Послушай новости и возьми мусорный пакет у входа.';
    } else if (!f.tvWatched) {
      objective = 'Послушай утренние новости по телевизору.';
    } else if (!f.bagTaken) {
      objective = 'Возьми мусорный пакет у входной двери.';
    } else {
      objective = 'Выйди из квартиры и вынеси мусор.';
    }
    return {
      ...common, map: [...APARTMENT],
      spawn: f.loopStarted ? { x: 12.5, y: 7.5, angle: Math.PI / 3 } : { x: 3.5, y: 2.5, angle: 0.25 },
      theme: 'morning', title: 'Обычное утро', subtitle: 'Квартира 41 · 07:12',
      objective, objects: [...apartmentObjects(state), ...noteObjects(state)],
    };
  }
  if (state.scene === 'landing') {
    return {
      ...common, map: [...LANDING], spawn: { x: 2.5, y: 1.5, angle: 0 },
      theme: 'landing', title: 'За дверью', subtitle: 'Первый этаж · 07:13',
      objective: f.trashDisposed ? 'Вернись к двери своей квартиры.' : 'Найди мусорный контейнер в дальнем коридоре.',
      objects: [
        object('door', 'door', 1, 1, 'Вернуться в квартиру'),
        object('bin', 'bin', 11, 9, f.trashDisposed ? 'Проверить контейнер' : 'Выбросить мусор'),
        object('lamp', 'lamp', 7, 1, 'Мерцающая лампа', false),
        object('plant', 'plant', 5, 7, 'Высохший фикус', false),
        object('lift', 'elevator', 13, 5, 'Лифт не работает', false),
      ],
    };
  }
  if (state.scene === 'hotel') {
    let objective = 'Найди предохранитель для щитка у лифта. Осматривай знакомые детали.';
    if (f.fuseTaken && !f.power) objective = 'Вставь предохранитель в щиток рядом с лифтом.';
    if (f.power && !f.photoFound) objective = 'Лифт работает. Найди, что связывает этот этаж с твоей квартирой.';
    if (f.photoFound && !f.power) objective = f.fuseTaken ? 'Фотография у тебя. Восстанови питание щитком у лифта.' : 'Найди предохранитель, чтобы включить лифт.';
    if (f.power && f.photoFound) objective = 'Вернись к лифту. На панели появилась кнопка «Домой».';
    return {
      ...common, map: [...HOTEL], spawn: { x: 2.5, y: 1.5, angle: 0 },
      theme: 'hotel', title: 'Сто этажей', subtitle: 'Этаж 41 · время неизвестно',
      objective,
      objects: [
        object('elevator', 'elevator', 1, 2, 'Вызвать лифт'),
        object('panel', 'panel', 4, 1, f.power ? 'Проверить щиток' : 'Осмотреть электрический щиток'),
        object('fuse', 'fuse', 5, 5, 'Взять предохранитель', true, !f.fuseTaken),
        object('photo', 'photo', 15, 11, 'Осмотреть фотографию', true, !f.photoFound),
        object('maintenance', 'note', 17, 15, 'Прочитать записку технику'),
        ...noteObjects(state),
        object('hotelmark', 'sigil', 5, 3, 'Осмотреть знакомую отметку'),
        object('lamp-west', 'lamp', 3, 5, 'Жёлтый свет', false),
        object('lamp-east', 'lamp', 15, 9, 'Дрожащий свет', false),
        object('table', 'table', 14, 11, 'Тумба из прихожей', false),
        object('plant', 'plant', 3, 7, 'Фикус из квартиры', false),
      ],
    };
  }
  return {
    ...common, map: [...APARTMENT], spawn: { x: 12.5, y: 7.5, angle: 0 },
    theme: 'return', title: 'Снова дома', subtitle: 'Квартира 41 · 07:12',
    objective: state.completed ? 'Фрагмент завершён. Ты уже оставлял себе дорогу.' : 'Сравни отметку у входной двери с фотографией.',
    objects: apartmentObjects(state),
  };
}

function dialogue(eyebrow, title, ...pages) {
  return { eyebrow, title, pages };
}

function discover(state, id, flag) {
  state.flags[flag] = true;
  if (!state.clues.includes(id)) state.clues.push(id);
}

/** Return a fresh state; renderers can safely retain the previous snapshot. */
export function interact(input, id) {
  const state = restoreState(input) || createState();
  const f = state.flags;
  const result = { state, dialog: null };
  const target = getWorld(state).objects.find((item) => item.id === id && item.interactive && item.active !== false);
  if (!target || state.completed) return result;
  result.cue = 'interact';
  const note=NOTES.find(n=>n.id===id);
  if(note){if(!state.clues.includes(id))state.clues.push(id);result.cue='clue';result.dialog=dialogue('Записи неизвестного игрока',note.title,note.text);return result;}

  if ((id === 'sigil' && state.scene === 'morning') || id === 'hotelmark') {
    discover(state, 'earlymark', 'sigilExamined');
    result.cue = 'clue';
    result.dialog = dialogue('Улика · дом без стены', 'Старая царапина',
      id === 'hotelmark' ? 'Такой же незаконченный домик, как на дверном косяке квартиры. Даже скол краски в том же месте.' : 'Под слоем старой краски — маленький домик. У него нет правой стены. Я каждый день прохожу мимо.',
      'По одной линии проведено несколько раз. Кто-то очень хотел, чтобы она сохранилась.');
    return result;
  }

  if (state.scene === 'morning') {
    if (id === 'tv') {
      f.tvWatched = true;
      result.dialog = f.loopStarted
        ? dialogue('Местные новости · 07:12', 'Те же самые слова', '«В районе участились сообщения о странных шумах и исчезающих проходах. Управляющая компания связывает их с перебоями освещения».', 'Та же пауза. Тот же щелчок. Часы снова показывают 07:12.')
        : dialogue('Местные новости · 07:12', 'Привычный голос', '«В районе участились сообщения о странных шумах и исчезающих проходах. Управляющая компания связывает их с перебоями освещения».', 'Передача прерывается щелчком. На секунду слышно: «После того как вы вынесете мусор…» Затем снова начинается прогноз погоды.');
    }
    if (id === 'bag') {
      if (f.loopStarted) {
        f.anomalyNoticed = true;
        result.cue = 'knock';
        result.dialog = dialogue('Повтор', 'Я уже выбросил его',
          'Тот же узел. Та же порванная ручка. Внутри — моя разбитая кружка. Я только что оставил этот пакет в контейнере.',
          'Телевизор снова произносит начало прогноза. Будто кто-то запустил утро заново. За входной дверью раздаются три медленных удара.');
      } else {
        f.bagTaken = true;
        result.dialog = dialogue('Обычное дело', 'Вынести мусор', 'Ручка пакета надорвана. Внутри тихо звякают осколки вчерашней кружки. Контейнер стоит в дальнем коридоре первого этажа.');
      }
    }
    if (id === 'door') {
      if (!f.loopStarted && (!f.tvWatched || !f.bagTaken)) {
        result.dialog = dialogue('Перед выходом', 'Утренняя привычка', !f.tvWatched ? 'Из телевизора доносится сообщение о нашем районе. Стоит дослушать.' : 'Я собирался вынести мусор. Пакет остался у двери.');
      } else if (!f.loopStarted) {
        state.scene = 'landing';
        result.transition = true;
        result.dialog = null;
      } else if (!f.anomalyNoticed) {
        result.dialog = dialogue('Что-то не так', 'Пакет у двери', 'Я уже выносил мусор. Прежде чем уйти, нужно проверить пакет.');
      } else {
        f.entityMet = true;
        state.scene = 'hotel';
        result.transition = true;
        result.cue = 'outage';
        result.dialog = dialogue('За пределами утра', 'Ты заметил порядок',
          'За дверью нет лестничной площадки. В темноте стоит высокая фигура. Она говорит голосом диктора: «Ты должен был просто продолжить».',
          '«Проснуться. Вынести мусор. Вернуться. Ты ведь знал, что делать». Пальцы касаются дверного косяка, и свет гаснет.',
          'Пахнет мокрым ковролином. Где-то далеко приезжает лифт. На стене написано: «Этаж 41».');
      }
    }
    return result;
  }

  if (state.scene === 'landing') {
    if (id === 'bin') {
      if (f.trashDisposed) {
        result.dialog = dialogue('Контейнер', 'Пакет всё ещё здесь', 'Надорванная ручка видна под крышкой. Возвращаюсь домой.');
      } else {
        f.trashDisposed = true;
        result.dialog = dialogue('Обычное дело', 'Готово', 'Крышка закрывается с глухим стуком. Где-то за стеной останавливается лифт, хотя его двери заколочены. Пора вернуться.');
      }
    }
    if (id === 'door') {
      if (!f.trashDisposed) {
        result.dialog = dialogue('Ручка пакета режет пальцы', 'Сначала мусор', 'Контейнер в дальнем коридоре. Я ещё не выбросил пакет.');
      } else {
        f.loopStarted = true;
        state.scene = 'morning';
        result.transition = true;
        result.cue = 'outage';
        result.dialog = dialogue('Квартира 41 · 07:12', 'Утро начинается снова', 'За дверью щёлкает телевизор. «В районе участились сообщения…» У стены стоит мусорный пакет.');
      }
    }
    return result;
  }

  if (state.scene === 'hotel') {
    if (id === 'fuse') {
      f.fuseTaken = true;
      result.dialog = dialogue('Найден предмет', 'Керамический предохранитель', 'Чуть тёплый, будто его только что вынули. Такой же лежал в ящике у отца. Должен подойти к щитку рядом с лифтом.');
    }
    if (id === 'panel') {
      if (f.power) {
        result.dialog = dialogue('Электрический щиток', 'Питание есть', 'Индикатор горит. За стеной слышно движение лифта.');
      } else if (!f.fuseTaken) {
        result.dialog = dialogue('Электрический щиток', 'Пустое гнездо', 'Не хватает керамического предохранителя. Без него лифт не включится.');
      } else {
        f.power = true;
        result.cue = 'lift';
        result.dialog = dialogue('Питание восстановлено', 'Кто-то тоже услышал', 'Лампы загораются одна за другой. Лифт звенит. В дальнем конце коридора отвечают шаги.');
      }
    }
    if (id === 'photo') {
      discover(state, 'photo', 'photoFound');
      result.cue = 'clue';
      result.dialog = dialogue('Улика · вчерашний снимок', 'Моя рука. Мой карандаш.',
        'На фотографии — моя входная дверь. Человек в моей куртке рисует на косяке дом с незамкнутой стеной. На его руке тот же шрам, что у меня.',
        'На обороте: «Вчера. Если снова забудешь — ищи то, чего не хватает». Я не помню, как делал этот снимок.');
    }
    if (id === 'maintenance') {
      discover(state, 'maintenance', 'maintenanceRead');
      result.cue = 'clue';
      result.dialog = dialogue('Улика · записка технику', 'Разрыв нужно оставить',
        '«Не заделывай разрыв. После отключения всё снова станет на место. Отметку у двери оставь: иначе я опять не вспомню».',
        'Край с подписью оторван. Бумага сложена ровно так, как я всегда складываю записки.');
    }
    if (id === 'elevator') {
      if (!f.power) {
        result.dialog = dialogue('Лифт', 'Нет питания', 'Кнопка не отвечает. Рядом с дверями расположен электрический щиток.');
      } else if (!f.photoFound) {
        result.dialog = dialogue('Лифт', 'Пустая панель', 'Лифт прибыл, но на панели нет кнопок. На месте таблички — выцветший прямоугольник размером с фотографию. Нужно осмотреть этаж.');
      } else {
        state.scene = 'return';
        result.transition = true;
        result.cue = 'lift';
        result.dialog = dialogue('Кнопка «Домой»', 'Знакомый этаж', 'Подношу фотографию к пустому месту на панели. Загорается одна кнопка: «Домой».', 'Двери открываются прямо в мою прихожую. Телевизор уже начинает прогноз погоды.');
      }
    }
    return result;
  }

  if (state.scene === 'return') {
    if (id === 'tv') {
      result.dialog = dialogue('Местные новости · 07:12', 'Теперь я знаю паузу', 'Прогноз погоды. Щелчок. Всё повторяется, но фотография остаётся у меня в руке.');
    }
    if (id === 'door') {
      result.dialog = dialogue('Входная дверь', 'Сначала сравнить', 'На фотографии виден знак на косяке. Нужно рассмотреть его здесь, прежде чем снова открывать дверь.');
    }
    if (id === 'sigil') {
      discover(state, 'earlymark', 'sigilExamined');
      f.returnSigilExamined = true;
      state.completed = true;
      result.cue = 'end';
      result.ending = true;
      result.dialog = dialogue('Конец тестовой главы', 'Ты уже оставлял себе дорогу',
        'Прикладываю фотографию к косяку. Линии совпадают. На снимке под рукой видны свежие царапины. Здесь они уже скрыты несколькими слоями краски.',
        'Это утро уже случалось. И знак оставил я. Дом без стены — напоминание искать проход, которого здесь не должно быть.',
        'Из-за незаконченной линии доносится тихий стук. На этот раз — мой собственный голос: «Не начинай сначала». История продолжится.');
    }
  }
  return result;
}
