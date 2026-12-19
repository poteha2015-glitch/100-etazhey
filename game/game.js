(() => {
  const $ = (s) => document.querySelector(s);
  const game = $('#game'),
    cover = $('#cover'),
    draw = HotelView($('#view'));
  const touchScreen = matchMedia('(pointer:coarse)');
  let world,
    started = false,
    paused = false,
    angle = 0,
    round = 0,
    retryAt = 0;
  let peer = null,
    host = false,
    room = '',
    links = [],
    netTick = 0;
  let inputs = Object.create(null),
    keys = new Set(),
    touches = new Map(),
    quietStep = false;
  const me = () => peer?.id || 'solo';
  const remote = () => peer && !host;
  const saveSlot = '100-etazhey-main-checkpoint-v1';
  const badgeSlot = '100-etazhey-achievements-v1';
  function savedFloor() {
    try {
      const n = Number(localStorage.getItem(saveSlot));
      return Number.isInteger(n) && n >= 1 && n <= 100 ? n : 0;
    } catch {
      return 0;
    }
  }
  function saveFloor(n) {
    if (peer) return;
    try {
      if (n) localStorage.setItem(saveSlot, String(n));
      else localStorage.removeItem(saveSlot);
    } catch {}
  }
  const earned = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem(badgeSlot));
    if (Array.isArray(stored))
      for (const id of stored) if (Object.hasOwn(Hotel.achievements, id)) earned.add(id);
  } catch {}
  const timers = {};
  function tell(selector, text, ms = 2800) {
    const node = $(selector);
    node.textContent = text;
    clearTimeout(timers[selector]);
    timers[selector] = setTimeout(() => (node.textContent = ''), ms);
  }
  function notify(events) {
    for (const e of events) {
      if (e.to && world.players[me()]?.slot !== e.to) continue;
      if (e.text) tell('#toast', e.text);
      if (e.award && Object.hasOwn(Hotel.achievements, e.award) && !earned.has(e.award)) {
        earned.add(e.award);
        try {
          localStorage.setItem(badgeSlot, JSON.stringify([...earned]));
        } catch {}
        tell('#award', 'Достижение · ' + Hotel.achievements[e.award][0], 3700);
      }
    }
  }
  let voiceStream = null,
    voiceBusy = false,
    voiceEpoch = 0,
    voiceRoster = [],
    voiceReady = new Set(),
    voiceCalls = new Map(),
    voiceMuted = new Set(),
    voiceQuiet = false;
  function voiceUI() {
    $('#panel').classList.toggle('mic-on', !!voiceStream);
    $('#voice').hidden = !(peer && started);
    $('#mic').textContent = voiceStream ? '🎙 Микр. вкл.' : '🎙 Микр. выкл.';
    $('#quiet').textContent = voiceQuiet ? '🔇 Звук выкл.' : '🔊 Звук вкл.';
    const list = $('#voicePlayers');
    list.replaceChildren();
    voiceRoster
      .filter((id) => id !== peer?.id)
      .forEach((id, i) => {
        const b = document.createElement('button');
        b.textContent = 'Игрок ' + (world?.players[id]?.slot ?? i + 1) + (voiceMuted.has(id) ? ' 🔇' : ' 🔊');
        b.onclick = () => {
          if (voiceMuted.has(id)) voiceMuted.delete(id);
          else voiceMuted.add(id);
          voiceUI();
        };
        list.append(b);
      });
    for (const [id, v] of voiceCalls) if (v.audio) v.audio.muted = voiceQuiet || voiceMuted.has(id);
  }
  function voiceDrop(id) {
    const v = voiceCalls.get(id);
    if (!v) return;
    voiceCalls.delete(id);
    if (v.audio) {
      v.audio.srcObject = null;
      v.audio.remove();
    }
    v.call.close();
  }
  function voiceAttach(call) {
    const id = call.peer;
    if (voiceCalls.has(id)) {
      call.close();
      return;
    }
    const v = { call, audio: null };
    voiceCalls.set(id, v);
    call.on('stream', (stream) => {
      if (voiceCalls.get(id) !== v) return;
      if (!v.audio) {
        v.audio = document.createElement('audio');
        v.audio.autoplay = true;
        v.audio.playsInline = true;
        document.body.append(v.audio);
      }
      v.audio.srcObject = stream;
      v.audio.muted = voiceQuiet || voiceMuted.has(id);
      v.audio.play().catch(() => {
        $('#voiceStatus').textContent = 'Нажми «Звук», чтобы разрешить воспроизведение.';
      });
    });
    call.on('close', () => {
      if (voiceCalls.get(id) === v) voiceDrop(id);
    });
    call.on('error', () => {
      if (voiceCalls.get(id) === v) voiceDrop(id);
    });
  }
  function voiceSync() {
    for (const id of voiceCalls.keys()) if (!voiceStream || !voiceRoster.includes(id)) voiceDrop(id);
    if (voiceStream && peer && started)
      for (const id of voiceRoster)
        if (id !== peer.id && peer.id < id && !voiceCalls.has(id)) {
          try {
            voiceAttach(peer.call(id, voiceStream));
          } catch {}
        }
    voiceUI();
  }
  function voicePublish() {
    if (!peer) return;
    if (host) {
      voiceRoster = [peer.id, ...links.filter((c) => c.open).map((c) => c.peer)].filter((id) =>
        voiceReady.has(id),
      );
      broadcast({ t: 'voiceRoster', ids: voiceRoster });
      voiceSync();
    } else links.forEach((c) => send(c, { t: 'voiceReady', on: !!voiceStream }));
  }
  function voiceStop() {
    voiceEpoch++;
    if (voiceStream) voiceStream.getTracks().forEach((t) => t.stop());
    voiceStream = null;
    if (peer) voiceReady.delete(peer.id);
    for (const id of voiceCalls.keys()) voiceDrop(id);
    voicePublish();
    voiceUI();
  }
  $('#mic').onclick = async () => {
    if (voiceStream) {
      voiceStop();
      return;
    }
    if (voiceBusy || !peer || !started) return;
    if (
      !confirm(
        'Включить голосовой чат? Общайся только со знакомыми друзьями. Голос передаётся участникам комнаты.',
      )
    )
      return;
    voiceBusy = true;
    const epoch = ++voiceEpoch;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (epoch !== voiceEpoch || !peer || !started || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      voiceStream = stream;
      voiceReady.add(peer.id);
      $('#voiceStatus').textContent = 'Голосовой чат включён.';
      voicePublish();
      voiceUI();
    } catch {
      $('#voiceStatus').textContent = 'Микрофон недоступен или запрещён настройками.';
    } finally {
      voiceBusy = false;
    }
  };
  $('#quiet').onclick = () => {
    voiceQuiet = !voiceQuiet;
    voiceUI();
    if (!voiceQuiet) for (const v of voiceCalls.values()) v.audio?.play().catch(() => {});
  };
  $('#voiceLeave').onclick = () => {
    voiceStop();
    if (peer) peer.destroy();
    location.reload();
  };
  window.addEventListener('pagehide', voiceStop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) voiceStop();
  });
  const send = (c, m) => {
    if (c.open) c.send(m);
  };
  function broadcast(m) {
    links.forEach((c) => send(c, m));
  }

  // Clients send input only. Movement, light, captures, pickups and floor changes
  // are resolved once on the host. A snapshot is enough to join mid-floor.
  function snapshot() {
    const { floor, players, monsters, keys, batteries, open, phase, anomaly, loop, time, grid } = world;
    return {
      t: 'world',
      round,
      floor,
      players: { ...players },
      keys,
      batteries,
      open,
      phase,
      anomaly,
      loop,
      time,
      panelRow: grid[3],
      monsters: monsters.map(({ x, y, kind, copy, reveal }) => ({ x, y, kind, copy, reveal })),
    };
  }
  function receive(m) {
    if (!Number.isInteger(m.floor) || m.floor < 1 || m.floor > 100 || !m.players?.[me()]) return;
    const fresh = !started || round !== m.round;
    if (fresh) {
      world = Hotel.create(m.floor, true);
      round = m.round;
    }
    world.grid[3] = m.panelRow;
    for (const key of [
      'players',
      'keys',
      'batteries',
      'open',
      'phase',
      'anomaly',
      'loop',
      'time',
      'monsters',
    ])
      world[key] = m[key];
    if (fresh) begin();
    if (world.phase === 'won') finish();
  }
  function resetControls() {
    keys.clear();
    touches.clear();
    quietStep = false;
  }
  function begin() {
    started = true;
    paused = false;
    angle = 0;
    retryAt = 0;
    resetControls();
    cover.hidden = true;
    $('#play').hidden = false;
    $('#options').hidden = true;
    $('#panel').setAttribute('aria-expanded', 'false');
    $('#exit').hidden = !!peer;
    voiceUI();
    tell('#toast', Hotel.special[world.floor]?.[1] || 'Найди три ключа и дверь с номером этажа.', 3500);
    hud();
  }
  function startFloor(floor) {
    round++;
    world = Hotel.create(floor, !!peer);
    inputs = Object.create(null);
    Hotel.join(world, me());
    for (const c of links) if (c.open) Hotel.join(world, c.peer);
    begin();
    saveFloor(floor);
    if (host) broadcast(snapshot());
  }
  function lobbyStatus(t) {
    const el = $('#netstatus');
    if (el) el.textContent = t;
  }
  function updateLobby() {
    lobbyStatus('Код: ' + room + ' · Игроков: ' + (links.length + 1) + '/4');
  }
  function wire(c) {
    const session = peer;
    c.on('open', () => {
      if (session !== peer) return;
      if (host && links.length >= 3) {
        send(c, { t: 'full' });
        setTimeout(() => c.close(), 300);
        return;
      }
      links.push(c);
      if (host) {
        updateLobby();
        if (started) {
          Hotel.join(world, c.peer);
          send(c, snapshot());
          voicePublish();
        }
      } else lobbyStatus('Подключено. Ждём начала игры.');
    });
    c.on('data', (m) => {
      if (session !== peer || !links.includes(c) || !m || typeof m !== 'object') return;
      if (host) {
        if (m.t === 'voiceReady') {
          if (m.on === true) voiceReady.add(c.peer);
          else voiceReady.delete(c.peer);
          voicePublish();
          return;
        }
        if (!started || m.round !== round) return;
        if (m.t === 'input') {
          inputs[c.peer] = { x: m.x, y: m.y, angle: m.angle, sneak: !!m.sneak, at: performance.now() };
        }
        if (m.t === 'act') Hotel.act(world, world.players[c.peer], m.button);
      } else {
        if (m.t === 'voiceRoster' && Array.isArray(m.ids)) {
          voiceRoster = m.ids.filter((id) => typeof id === 'string').slice(0, 4);
          voiceSync();
        }
        if (m.t === 'world') receive(m);
        if (m.t === 'events' && started && m.round === round) notify(m.events);
        if (m.t === 'full') lobbyStatus('Комната заполнена');
      }
    });
    c.on('close', () => {
      if (session !== peer || !links.includes(c)) return;
      links = links.filter((x) => x !== c);
      if (host && started) {
        Hotel.leave(world, c.peer);
        delete inputs[c.peer];
      }
      voiceReady.delete(c.peer);
      voiceDrop(c.peer);
      if (host) {
        voicePublish();
        updateLobby();
      } else if (started) {
        voiceStop();
        endScreen('Связь потеряна', 'Создай комнату заново или подключись по коду.');
      } else voiceStop();
    });
    c.on('error', () => lobbyStatus('Ошибка соединения.'));
  }
  function connectRoom(create) {
    if (peer) return;
    if (typeof Peer === 'undefined') {
      lobbyStatus('Сетевой сервис не загрузился.');
      return;
    }
    host = create;
    room = create ? String(100000 + Math.floor(Math.random() * 900000)) : $('#roomcode').value.trim();
    if (!/^\d{6}$/.test(room)) {
      lobbyStatus('Введи 6 цифр.');
      return;
    }
    peer = create ? new Peer('etazhey-room-' + room) : new Peer();
    lobbyStatus('Подключение…');
    const session = peer;
    peer.on('call', (call) => {
      if (
        peer !== session ||
        !voiceStream ||
        !started ||
        !voiceRoster.includes(call.peer) ||
        call.peer >= peer.id ||
        voiceCalls.has(call.peer)
      ) {
        call.close();
        return;
      }
      voiceAttach(call);
      call.answer(voiceStream);
    });
    peer.on('error', () => {
      if (peer !== session) return;
      voiceStop();
      if (started) {
        endScreen('Связь потеряна', 'Попробуй подключиться снова.');
        return;
      }
      lobbyStatus('Не удалось подключиться. Проверь код и попробуй снова.');
      disconnect();
    });
    peer.on('open', () => {
      if (peer !== session) return;
      if (create) {
        lobbyStatus('Код: ' + room + ' · Игроков: 1/4');
        $('#netstart').hidden = false;
        peer.on('connection', wire);
      } else wire(peer.connect('etazhey-room-' + room, { reliable: true }));
    });
  }
  function disconnect() {
    if (peer) {
      voiceStop();
      const old = peer;
      peer = null;
      links = [];
      old.destroy();
    }
    voiceRoster = [];
    voiceReady.clear();
    voiceMuted.clear();
    host = false;
  }
  function action(button) {
    if (!started || paused) return;
    if (remote()) broadcast({ t: 'act', button, round });
    else Hotel.act(world, world.players[me()], button);
  }
  function input(dt) {
    const p = world.players[me()];
    if (p.caught) return { angle };
    let f =
      Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    let s = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const stick = [...touches.values()].find((t) => t.move);
    if (stick) {
      f -= (stick.y - stick.sy) / 48;
      s += (stick.x - stick.sx) / 48;
    }
    if (!p.hidden) angle += (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2.35;
    return {
      x: Math.cos(angle) * f - Math.sin(angle) * s,
      y: Math.sin(angle) * f + Math.cos(angle) * s,
      angle,
      sneak: quietStep || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    };
  }
  function update(t, dt) {
    if (!started || paused) return;
    const local = input(dt);
    const due = t - netTick >= 50;
    if (due) netTick = t;
    if (remote()) {
      if (due) broadcast({ t: 'input', round, ...local });
      return;
    }
    for (const id in inputs) if (t - inputs[id].at > 500) delete inputs[id];
    inputs[me()] = local;
    Hotel.tick(world, inputs, dt);
    if (world.events.length) {
      const events = world.events.splice(0);
      notify(events);
      if (host) broadcast({ t: 'events', round, events });
    }
    if (world.phase === 'next') {
      startFloor(world.floor + 1);
      return;
    }
    if (host && (due || world.phase === 'won')) broadcast(snapshot());
    if (world.phase === 'won') finish();
    if (world.phase === 'lost')
      endScreen('Тебя нашли', 'Тебя настиг монстр «' + world.killer + '».', world.floor);
    if (world.phase === 'retry') {
      if (!retryAt) retryAt = t + 3000;
      if (t >= retryAt) startFloor(world.floor);
    }
  }
  function hud() {
    const p = world.players[me()];
    const n = world.floor;
    const set = (selector, text) => {
      const node = $(selector);
      if (node.textContent !== text) node.textContent = text;
    };
    set('#floor', 'ЭТАЖ ' + String(n).padStart(3, '0'));
    const title = Hotel.special[n]?.[0] || Hotel.name(world.monsters[0].kind);
    set('#theme', title + (n === 13 ? ' · круг ' + (world.loop + 1) : '') + (peer ? ' · Ты №' + p.slot : ''));
    set('#keys', 'Ключи ' + Hotel.count(world) + '/3');
    set('#charge', Math.ceil(p.charge) + '%');
    $('#lamp').setAttribute('aria-pressed', String(p.lamp));
    $('#shift').setAttribute('aria-pressed', String(p.sneak));
    $('#lamp').disabled = p.hidden || p.caught;
    $('#act').disabled = $('#shift').disabled = p.caught;
    set('#anomaly', world.anomaly ? 'Аномалия · ' + Hotel.anomalies[world.anomaly.kind] : '');
    const waiting = Object.values(world.players)
      .filter((v) => v.caught)
      .sort((a, b) => Hotel.distance(a, p) - Hotel.distance(b, p))[0];
    let rescue = '';
    if (waiting && !p.caught) {
      const a = Math.atan2(waiting.y - p.y, waiting.x - p.x) - angle;
      const dir = [
        'впереди',
        'впереди справа',
        'справа',
        'сзади справа',
        'сзади',
        'сзади слева',
        'слева',
        'впереди слева',
      ][((Math.round((a * 4) / Math.PI) % 8) + 8) % 8];
      rescue =
        'Спаси игрока ' + waiting.slot + ' · ' + dir + ', ' + Math.ceil(Hotel.distance(p, waiting)) + ' м';
    }
    set('#rescue', rescue);
    const condition =
      world.phase === 'retry'
        ? 'Все пойманы<small>Этаж начнётся заново</small>'
        : p.caught
          ? 'Ты в ловушке<small>Друг может подойти и нажать «Действие»</small>'
          : p.hidden
            ? 'Ты в шкафу<small>Здесь тебя не видно</small>'
            : '';
    if ($('#condition').dataset.mode !== condition) {
      $('#condition').dataset.mode = condition;
      $('#condition').innerHTML = condition;
    }
    const target = Hotel.actionTarget(world, p);
    set(
      '#hint',
      target
        ? target.label + (target.type === 'mark' ? '' : touchScreen.matches ? ' · Действие' : ' · E')
        : p.caught
          ? ''
          : world.time < 7
            ? touchScreen.matches
              ? 'Слева ходи · справа поворачивайся'
              : 'WASD · обзор перетаскиванием или ← → · F фонарь'
            : !p.lamp && n === 66
              ? touchScreen.matches
                ? 'Нажми на значок фонаря'
                : 'Включи фонарь · F'
              : p.shield > 0
                ? 'Защита · ' + Math.ceil(p.shield) + ' с'
                : '',
    );
  }
  function panel() {
    if (!started) return;
    const open = $('#options').hidden;
    $('#options').hidden = !open;
    $('#panel').setAttribute('aria-expanded', String(open));
    paused = !peer && open;
    resetControls();
  }
  $('#panel').onclick = $('#resume').onclick = panel;
  $('#exit').onclick = mainMenu;
  // A second finger can press a button while the first is still moving.
  // Browsers can suppress click after a drag or multi-touch gesture.
  function bindControl(button, activate) {
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || button.disabled) return;
      event.preventDefault();
      activate();
    });
    button.onclick = (event) => {
      if (event.detail === 0) activate();
    };
  }
  bindControl($('#lamp'), () => action('lamp'));
  bindControl($('#act'), () => action('use'));
  bindControl($('#shift'), () => {
    quietStep = !quietStep;
  });
  window.addEventListener('keydown', (e) => {
    if (!started) return;
    if (e.code === 'Escape' && !e.repeat) {
      panel();
      return;
    }
    if (paused) return;
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyE') action('use');
    if (e.code === 'KeyF') action('lamp');
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', resetControls);
  const canvas = $('#view');
  canvas.addEventListener('pointerdown', (e) => {
    if (!started || paused || !$('#options').hidden) return;
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, {
      move: e.pointerType !== 'mouse' && e.clientX < canvas.clientWidth / 2,
      sx: e.clientX,
      sy: e.clientY,
      x: e.clientX,
      y: e.clientY,
    });
  });
  canvas.addEventListener('pointermove', (e) => {
    const touch = touches.get(e.pointerId);
    if (!touch) return;
    if (!touch.move && !world.players[me()].hidden && !world.players[me()].caught)
      angle += (e.clientX - touch.x) * 0.006;
    touch.x = e.clientX;
    touch.y = e.clientY;
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, (e) => touches.delete(e.pointerId));
  function endScreen(title, text, retry) {
    started = false;
    paused = false;
    resetControls();
    voiceStop();
    $('#play').hidden = true;
    cover.hidden = false;
    cover.innerHTML =
      '<h1>' +
      title +
      '</h1><p>' +
      text +
      '</p><div class="menu">' +
      (retry ? '<button class="primary" id="retry">Повторить этаж</button>' : '') +
      '<button id="back">Главное меню</button></div>';
    if (retry) $('#retry').onclick = () => startFloor(retry);
    $('#back').onclick = mainMenu;
  }
  function finish() {
    saveFloor(0);
    endScreen(
      'Победа!',
      'Ты прошёл все 100 этажей. Тени оказались отголосками воспоминаний отеля. Цикл разорван.',
    );
  }
  function roomMenu(create) {
    cover.innerHTML =
      '<h1>' +
      (create ? 'Твоя комната' : 'Вход в комнату') +
      '</h1><div class="subtitle">Совместная игра</div><div class="menu">' +
      (create
        ? '<p>Отправь код друзьям</p>'
        : '<input id="roomcode" aria-label="Код комнаты" inputmode="numeric" maxlength="6" placeholder="000000"><button class="primary" id="join">Подключиться</button>') +
      '<div id="netstatus" aria-live="polite"></div><button class="primary" id="netstart" hidden>Играть вместе</button><button id="back">Назад</button></div>';
    $('#back').onclick = mainMenu;
    $('#netstart').onclick = () => startFloor(1);
    if (create) connectRoom(true);
    else $('#join').onclick = () => connectRoom(false);
  }
  const lore = [
    'Прячься в шкафу, если Тень тебя заметила.',
    'Слышит шаги за стеной. Пройди мимо тихо.',
    'Преследует по коридорам. Сверни за угол и крадись.',
    'Ищи настоящую дверь с номером этажа.',
    'Источник повторений. Собери три ключа.',
    'Копирует номер и цвет друга. В одиночку встречается на 41-м и 99-м этажах. Направь на него луч фонаря, чтобы остановить.',
  ];
  function records(badges) {
    const entries = badges
      ? Object.entries(Hotel.achievements).sort(
          ([a], [b]) =>
            Number(earned.has(b)) - Number(earned.has(a)) || Number(isFinite(a)) - Number(isFinite(b)),
        )
      : lore.map((description, i) => [i, [Hotel.name(i + 1), description]]);
    cover.innerHTML =
      '<h1>' +
      (badges ? 'Достижения' : 'Бестиарий') +
      '</h1><div class="subtitle">' +
      (badges ? earned.size + ' из ' + entries.length : 'Обитатели отеля') +
      '</div><div class="menu">' +
      entries
        .map(([id, [title, description]]) => {
          const done = badges && earned.has(id);
          return (
            '<p class="record ' +
            (done ? 'done' : '') +
            '"><b>' +
            (done ? '✓ ' : '') +
            title +
            '</b>' +
            description +
            '</p>'
          );
        })
        .join('') +
      '<button id="back">Назад</button></div>';
    cover.scrollTop = 0;
    $('#back').onclick = mainMenu;
  }
  function mainMenu() {
    started = false;
    paused = false;
    resetControls();
    disconnect();
    $('#play').hidden = true;
    cover.hidden = false;
    cover.innerHTML = `
 <svg class="roof" viewBox="0 0 46 40" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
 <path d="M1 22 23 3l22 19M8 16v21h30M23 15v13m-5-5 5 5 5-5"/></svg>
 <h1 class="brand">100 этажей</h1>
 <div class="subtitle">Не оглядывайся</div>
 <div class="menu">
  <button class="primary" id="start">Новая игра</button>
  <button id="continueGame">Продолжить</button>
  <button class="half" id="createMenu">Создать комнату</button>
  <button class="half" id="joinMenu">Присоединиться</button>
  <button class="half" id="best">Бестиарий</button>
  <button class="half" id="badges">Достижения</button>
  <a class="story-link" href="./demo/">Сюжетная демоверсия</a>
 </div>
 <p class="instructions">Один или в комнате до 4 игроков<br>Свети фонарём на знаки домика, чтобы найти тайник.</p>`;
    const checkpoint = savedFloor();
    $('#continueGame').hidden = !checkpoint;
    $('#continueGame').textContent = 'Продолжить · этаж ' + checkpoint;
    async function solo(n) {
      startFloor(n);
      try {
        if (!document.fullscreenElement) await game.requestFullscreen();
        if (screen.orientation?.lock) await screen.orientation.lock('landscape');
      } catch {}
    }
    $('#start').onclick = () => {
      if (checkpoint > 1 && !confirm('Начать заново? Сохранённый этаж будет заменён.')) return;
      solo(1);
    };
    $('#continueGame').onclick = () => solo(checkpoint);
    $('#best').onclick = () => records(false);
    $('#badges').onclick = () => records(true);
    $('#createMenu').onclick = () => roomMenu(true);
    $('#joinMenu').onclick = () => roomMenu(false);
    const bg = Hotel.create(1);
    Hotel.join(bg, 'solo');
    bg.players.solo.y = 5.5;
    draw(bg, 'solo', -0.04);
  }
  let last = 0,
    painted = 0;
  function frame(t) {
    const dt = Math.max(0, Math.min(0.08, (t - last) / 1000));
    last = t;
    update(t, dt);
    if (started && t - painted >= 30) {
      painted = t;
      hud();
      draw(world, me(), angle);
    }
    requestAnimationFrame(frame);
  }
  mainMenu();
  requestAnimationFrame(frame);
})();
