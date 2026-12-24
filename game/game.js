(() => {
  const $ = (s) => document.querySelector(s);
  const game = $('#game'),
    cover = $('#cover'),
    draw = HotelView($('#view'));
  const score = HotelMusic($('#music'), $('#musicValue'));
  const touchScreen = matchMedia('(pointer:coarse)');
  let world,
    started = false,
    paused = false,
    angle = 0,
    pitch = 0,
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
  let prank = null;
  const relay = Pranks.createRelay();
  const prankPanel = createPrankPanel(
    () => world.players,
    me,
    (to, kind) => {
      panel();
      if (to === me()) playPrank(me(), kind);
      else if (remote()) broadcast({ t: 'prank', round, to, kind });
      else routePrank(me(), to, kind);
    },
  );
  const prankMessages = {
    ok: 'Пранк отправлен!',
    wait: 'Слишком рано. Между пранками для друга нужно 10 секунд.',
    off: 'У этого игрока пранки выключены.',
    missing: 'Игрок уже вышел из комнаты.',
  };
  function playPrank(from, kind) {
    if (!Pranks.valid(kind) || !Object.hasOwn(world.players, from)) return;
    if (from !== me() && !$('#allowPranks').checked) return;
    prank = { kind, from, at: performance.now() };
    if (from !== me()) tell('#toast', 'Пранк · ' + Hotel.label(world.players[from]), Pranks.duration);
  }
  function routePrank(from, to, kind) {
    if (!Pranks.valid(kind)) return;
    const result = relay(world.players, from, to, kind, performance.now());
    if (result === 'ok') {
      if (to === me()) playPrank(from, kind);
      else {
        const recipient = links.find((c) => c.peer === to);
        if (recipient) send(recipient, { t: 'prank', round, from, kind });
      }
    }
    if (from === me()) tell('#toast', prankMessages[result]);
    else {
      const sender = links.find((c) => c.peer === from);
      if (sender) send(sender, { t: 'prankResult', round, result });
    }
  }
  $('#allowPranks').onchange = () => {
    if (!$('#allowPranks').checked && prank?.from !== me()) prank = null;
    if (host) world.players[me()].pranksOff = !$('#allowPranks').checked;
  };
  const nickSlot = '100-etazhey-nickname-v1';
  let nick = '';
  try {
    nick = Hotel.nickname(localStorage.getItem(nickSlot));
  } catch {}
  const leaders = Leaders.create(() => (peer && started ? Object.values(world.players) : null));
  function openLeaders() {
    resetControls();
    leaders.open();
  }
  const bagSlot = '100-etazhey-bag-v1';
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(bagSlot));
  } catch {}
  let practiceBag = null;
  let bag = Gear.restore(saved?.bag);
  let search = Array.isArray(saved?.search?.got) ? saved.search : null;
  let previousSave = '';
  const shop = createShop({
    profile: () => bag,
    inRoom: () => !!peer,
    bindControl,
    reset: resetControls,
    avatarSlot: () => (started ? world.players[me()]?.slot || 1 : 1),
    useItem: (id) => action(id === 'lamp' ? 'lamp' : 'item:' + id),
    purchase: (id) => {
      if (remote()) {
        broadcast({ t: 'act', button: 'buy:' + id, round });
      } else {
        shop.receipt(Gear.buy(bag, id));
        storeProgress();
      }
    },
  });
  function storeProgress() {
    if (practiceBag) return;
    if (started && !peer) search = Hotel.checkpoint(world);
    const value = JSON.stringify({ bag, search });
    if (previousSave === value) return;
    previousSave = value;
    try {
      localStorage.setItem(bagSlot, value);
    } catch {}
    shop.refresh();
  }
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
    if (practiceBag) return;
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
      if (e.sound) score.search(e.sound);
      if (e.entry) {
        journal.record(e.entry, world.story.skin, world.story.slot);
        if (!peer && !shop.active() && !leaders.active()) openJournal(e.entry);
      }
      if (e.text) {
        if (shop.active()) shop.receipt(e.text);
        else tell('#toast', e.text + (peer && e.entry ? ' · Дневник' : ''), e.entry ? 4600 : 2800);
      }
      if (!practiceBag && e.award && Object.hasOwn(Hotel.achievements, e.award) && !earned.has(e.award)) {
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
        b.textContent =
          (world?.players[id] ? Hotel.label(world.players[id]) : 'Игрок ' + (i + 1)) +
          (voiceMuted.has(id) ? ' 🔇' : ' 🔊');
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
      seed: world.seed,
      night: world.night,
      below: world.below,
      story: world.story,
      openedAt: world.openedAt,
      slamAt: world.slamAt,
      panelRow: grid[3],
      searched: world.loot.map((o) => [o.got, o.opened]),
      empty: world.empty,
      lastKeyTime: world.lastKeyTime,
      freeze: world.freeze,
      monsters: monsters.map(({ x, y, kind, copy, reveal, travel, facing, rush, hover }) => ({
        x,
        y,
        kind,
        copy,
        reveal,
        travel,
        facing,
        rush,
        hover,
      })),
    };
  }
  function receive(m) {
    if (!Number.isInteger(m.floor) || m.floor < 1 || m.floor > 100 || !m.players?.[me()]) return;
    if (!m.players[me()].bag) {
      broadcast({ t: 'inventory', bag, nick });
      return;
    }
    const fresh = !started || round !== m.round;
    if (fresh) {
      world = Hotel.create(m.floor, true, m.seed);
      round = m.round;
    }
    const changedLevel = world.below !== !!m.below;
    world.below = !!m.below;
    world.openedAt = m.openedAt;
    world.slamAt = m.slamAt;
    world.story = m.story || {};
    world.night = m.night;
    world.grid[3] = m.panelRow;
    world.loot.forEach((o, i) => {
      [o.got, o.opened] = m.searched[i];
    });
    world.empty = m.empty;
    world.lastKeyTime = m.lastKeyTime;
    world.freeze = m.freeze;
    bag = Gear.restore(m.players[me()].bag);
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
    else {
      if (changedLevel) faceLanding();
      rememberStory();
    }
    storeProgress();
    if (!practiceBag && (world.phase === 'next' || world.phase === 'won')) leaders.save(world);
    if (world.players[me()].caught) shop.close();
    if (world.phase === 'won') finish();
  }
  function resetControls() {
    keys.clear();
    touches.clear();
    quietStep = false;
  }
  function rememberStory() {
    for (const entry of journal.ids)
      if (world.story[entry]) journal.record(entry, world.story.skin, world.story.slot);
  }
  function faceLanding() {
    const p = world.players[me()];
    angle = p.angle;
    pitch = p.pitch;
    resetControls();
  }
  function begin() {
    journal.close();
    shop.close();
    leaders.close();
    prankPanel.reset();
    prank = null;
    if (host) world.players[me()].pranksOff = !$('#allowPranks').checked;
    started = true;
    score.start();
    paused = false;
    faceLanding();
    rememberStory();
    retryAt = 0;
    resetControls();
    cover.hidden = true;
    $('#play').hidden = false;
    $('#options').hidden = true;
    $('#panel').setAttribute('aria-expanded', 'false');
    $('#exit').hidden = !!peer;
    voiceUI();
    tell(
      '#toast',
      world.below
        ? 'Найди часы, застывшие в 07:12.'
        : world.floor === 1 && !world.open
          ? 'Три ключа в тумбочках. Выдвини ящик, затем забери находку.'
          : world.night.boss
            ? ''
            : Night.intro(world) ||
              Hotel.special[world.floor]?.[1] ||
              'Обыщи тумбочки. Найди три ключа и дверь.',
      4800,
    );
    shop.refresh(true);
    hud();
  }
  function startFloor(floor, freshRun = false) {
    round++;
    const retrySearch =
      peer && world?.phase === 'retry' && world.floor === floor ? Hotel.checkpoint(world) : null;
    const resume = !practiceBag && !freshRun && !peer && search?.floor === floor ? search : null;
    // A new game discards the old route. Retries reuse it, including in a room.
    const carry = peer || (started && world?.phase === 'next');
    const run = freshRun ? null : carry ? world : resume;
    world = Hotel.create(floor, !!peer, Number.isInteger(run?.seed) ? run.seed : undefined, run?.story);
    if (resume) Hotel.restoreSearch(world, resume);
    if (retrySearch) Hotel.restoreSearch(world, retrySearch);
    inputs = Object.create(null);
    Hotel.join(world, me(), bag, nick);
    for (const c of links) if (c.open) Hotel.join(world, c.peer, c.inventory ?? null, c.nick);
    begin();
    saveFloor(floor);
    storeProgress();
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
          Hotel.join(world, c.peer, null);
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
        if (m.t === 'inventory' && started && !c.inventory && world.players[c.peer]) {
          c.inventory = Gear.restore(m.bag);
          world.players[c.peer].bag = c.inventory;
          c.nick = Hotel.nickname(m.nick);
          world.players[c.peer].nick = c.nick;
          voiceUI();
          send(c, snapshot());
          return;
        }
        if (!started || !c.inventory || m.round !== round) return;
        if (m.t === 'prank') routePrank(c.peer, m.to, m.kind);
        if (m.t === 'input') {
          world.players[c.peer].pranksOff = !!m.pranksOff;
          inputs[c.peer] = {
            x: m.x,
            y: m.y,
            angle: m.angle,
            pitch: m.pitch,
            sneak: !!m.sneak,
            at: performance.now(),
          };
        }
        if (m.t === 'act') perform(world.players[c.peer], m.button);
      } else {
        if (m.t === 'voiceRoster' && Array.isArray(m.ids)) {
          voiceRoster = m.ids.filter((id) => typeof id === 'string').slice(0, 4);
          voiceSync();
        }
        if (m.t === 'world') receive(m);
        if (started && m.round === round) {
          if (m.t === 'prank') playPrank(m.from, m.kind);
          if (m.t === 'prankResult' && Object.hasOwn(prankMessages, m.result))
            tell('#toast', prankMessages[m.result]);
        }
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
  function perform(p, button) {
    const wasBelow = world.below;
    Hotel.act(world, p, button);
    if (wasBelow !== world.below) {
      inputs = Object.create(null);
      faceLanding();
      if (host) broadcast(snapshot());
    }
  }
  function action(button) {
    if (!started || paused || journal.active()) return;
    if (practiceBag && world.night.done) return;
    if (button === 'use' && Hotel.actionTarget(world, world.players[me()])?.type === 'pin') {
      resetControls();
      NightUI.pin(world, action);
      return;
    }
    if (remote()) broadcast({ t: 'act', button, round });
    else {
      perform(world.players[me()], button);
      storeProgress();
    }
  }
  function input(dt) {
    const p = world.players[me()];
    if (p.caught) return { angle, pitch };
    let f = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    let s = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const stick = [...touches.values()].find((t) => t.move);
    if (stick) {
      f -= (stick.y - stick.sy) / 48;
      s += (stick.x - stick.sx) / 48;
    }
    if (!p.hidden) {
      angle += (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2.35;
      pitch = Hotel.clampPitch(
        pitch + (Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'))) * dt * 1.6,
      );
    }
    return {
      x: Math.cos(angle) * f - Math.sin(angle) * s,
      y: Math.sin(angle) * f + Math.cos(angle) * s,
      angle,
      pitch,
      sneak: quietStep || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    };
  }
  function update(t, dt) {
    if (!started || paused) return;
    const viewing =
      NightUI.keypad.open || journal.active() || shop.active() || leaders.active() || !$('#options').hidden;
    if (!peer && viewing) return;
    const local = viewing ? { x: 0, y: 0, angle, pitch } : input(dt);
    const due = t - netTick >= 50;
    if (due) netTick = t;
    if (remote()) {
      if (due) broadcast({ t: 'input', round, ...local, pranksOff: !$('#allowPranks').checked });
      return;
    }
    for (const id in inputs) if (t - inputs[id].at > 500) delete inputs[id];
    inputs[me()] = local;
    Hotel.tick(world, inputs, dt);
    if (world.players[me()].caught) shop.close();
    if (world.events.length || world.phase === 'lost') storeProgress();
    if (world.events.length) {
      const events = world.events.splice(0);
      notify(events);
      if (host) broadcast({ t: 'events', round, events });
    }
    if (!practiceBag && (world.phase === 'next' || world.phase === 'won')) leaders.save(world);
    if (practiceBag && world.night.done && world.time - world.night.boss.hit > 0.85) {
      endScreen(
        'Победа!',
        Night.bossList[world.night.boss.id].name + ' повержен. Это была тренировка.',
        world.floor,
      );
      return;
    }
    if (world.phase === 'next') {
      // Guests need the completed floor's time before receiving the new map.
      if (host) broadcast(snapshot());
      startFloor(world.floor + 1);
      return;
    }
    if (host && (due || world.phase === 'won')) broadcast(snapshot());
    if (world.phase === 'won') finish();
    if (world.phase === 'lost')
      endScreen(
        world.killer === 'Обвал' ? 'Коридор рухнул' : 'Тебя нашли',
        world.killer === 'Обвал'
          ? 'Держись просвета между завалами.'
          : world.night.boss
            ? Night.bossList[world.night.boss.id].tip
            : 'Тебя настиг монстр «' + world.killer + '».',
        world.floor,
      );
    if (world.phase === 'retry') {
      if (!retryAt) retryAt = t + 3000;
      if (t >= retryAt) startFloor(world.floor);
    }
  }
  function guide(p) {
    const target = Hotel.activeKeys(world);
    if (world.night.mode !== 'keys') target.push(Night.next(world, p));
    if (!target.length) target.push(Hotel.count(world) === 3 ? world.door : { x: 16.5, y: 5.5 });
    const paths = target
      .map((o) => ({ o, path: Hotel.route(world, p, o) }))
      .sort((a, b) => a.path.length - b.path.length);
    const { o, path } = paths[0],
      step = path[0] || o;
    const a = Math.atan2(step.y - p.y, step.x - p.x) - angle;
    const dir = ['вперёд', 'вправо', 'назад', 'влево'][((Math.round((a * 2) / Math.PI) % 4) + 4) % 4];
    const label = Hotel.unlocked(world)
      ? 'Выход'
      : world.night.mode !== 'keys'
        ? 'Цель'
        : world.floor === 13 && !Hotel.activeKeys(world).length
          ? 'Новый круг'
          : 'Тумбочка с ключом';
    return label + ' · ' + dir + ' · ' + Math.ceil(p.compass) + ' с';
  }
  function hud() {
    const p = world.players[me()];
    const n = world.floor;
    const effects = [
      ['Защита', world.below ? 0 : p.shield],
      ['Тишина', p.silence],
      ['Скорость', p.speed],
      ['Время замерло', world.freeze],
    ];
    set(
      '#effects',
      effects
        .filter(([, t]) => t > 0)
        .map(([v, t]) => v + ' ' + Math.ceil(t) + ' с')
        .join(' · '),
    );
    set('#route', !world.below && p.compass && !p.caught ? guide(p) : '');
    function set(selector, text) {
      const node = $(selector);
      if (node.textContent !== text) node.textContent = text;
    }
    leaders.refresh();
    set('#myNick', p.nick || '');
    set('#floor', world.below ? 'ЭТАЖ −1' : 'ЭТАЖ ' + String(n).padStart(3, '0'));
    const a = world.night;
    const title = a.boss
      ? practiceBag
        ? 'Тренировка'
        : 'Арена'
      : Hotel.special[n]?.[0] || Night.rooms[a.room] || Hotel.name(world.monsters[0]?.kind);
    const counter = NightUI.update(world, p);
    set(
      '#theme',
      world.below
        ? 'Часовая мастерская'
        : title + (n === 13 ? ' · круг ' + (world.loop + 1) : '') + (peer ? ' · Ты №' + p.slot : ''),
    );
    if (!world.below && !p.hidden && !p.caught)
      for (const m of world.monsters) {
        const a = Math.atan2(m.y - p.y, m.x - p.x) - angle;
        if (
          (m.kind !== Hotel.twinKind || m.reveal) &&
          Math.cos(a) > 0.9 &&
          Hotel.distance(m, p) < 5 &&
          Hotel.linesClear(world, p, m) &&
          journal.record('shadow' + m.kind)
        )
          tell('#award', 'Дневник · ' + Hotel.name(m.kind));
      }
    set(
      '#keys',
      world.below
        ? world.story.brass
          ? 'Ключ VII'
          : '07:12'
        : counter || (a.mode === 'keys' ? 'Ключи ' + Hotel.count(world) + '/3' : '—'),
    );
    set('#charge', Math.ceil(p.charge) + '%');
    $('#lamp').setAttribute('aria-pressed', String(p.lamp));
    $('#shift').setAttribute('aria-pressed', String(p.sneak));
    $('#lamp').disabled = p.hidden || p.caught;
    $('#wallet').disabled = p.caught;
    $('#belt').hidden = p.caught || p.hidden;
    $('#act').disabled = $('#shift').disabled = p.caught;
    const charging =
      !p.caught &&
      !p.hidden &&
      !world.freeze &&
      world.phase === 'playing' &&
      world.monsters.find((m) => m.rush && Hotel.distance(m, p) < 10 && Hotel.linesClear(world, m, p));
    const phase = charging?.rush?.phase || '';
    const warning = $('#rush');
    if (warning.dataset.phase !== phase) {
      warning.dataset.phase = phase;
      if (phase === 'aim') score.warn();
      set(
        '#rush',
        {
          aim: 'Тень №3 готовит рывок! Сверни или крадись',
          dash: 'Тень №3 · Рывок!',
          rest: 'Тень №3 замерла · Уходи!',
        }[phase] || '',
      );
    }
    if (world.slamAt != null && world.time - world.slamAt < 1.5 && !world.heardSlam && !journal.active()) {
      world.heardSlam = true;
      score.shut();
      tell('#toast', 'За спиной тихо закрылась дверь.');
    }
    set('#anomaly', !world.below && world.anomaly ? 'Аномалия · ' + Hotel.anomalies[world.anomaly.kind] : '');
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
        'Спаси · ' + Hotel.label(waiting) + ' · ' + dir + ', ' + Math.ceil(Hotel.distance(p, waiting)) + ' м';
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
    const icon = $('#findIcon');
    const item =
      target?.type === 'take'
        ? target.spot.item
        : target?.memory === 'clock2' && world.story.clockDrawer
          ? 'key'
          : '';
    const art = item === 'mirage' && p.lamp ? 'blue' : item;
    if (icon.dataset.item !== art) {
      icon.dataset.item = art;
      icon.hidden = !item;
      if (item) {
        const c = icon.getContext('2d');
        c.clearRect(0, 0, 96, 96);
        c.drawImage(Props.token(item, art === 'blue'), -20, -20, 136, 136);
      }
    }
    set(
      '#hintText',
      target
        ? target.label + (target.type === 'mark' ? '' : touchScreen.matches ? ' · Действие' : ' · E')
        : p.caught
          ? ''
          : world.below
            ? world.story.brass
              ? 'Выход у лестницы с табличкой «1»'
              : 'Найди часы 07:12 · Выход у лестницы'
            : world.night.boss || world.night.mode === 'chase'
              ? ''
              : world.time < 7
                ? touchScreen.matches
                  ? 'Слева ходи · справа смотри в любую сторону'
                  : 'WASD · обзор мышью или ← ↑ ↓ → · R выровнять · F фонарь'
                : Hotel.activeKeys(world).length &&
                    world.time - world.lastKeyTime >= 25 &&
                    world.time - world.lastKeyTime < 31
                  ? 'Ищи золотой отблеск на тумбочках'
                  : !p.lamp && n === 66
                    ? touchScreen.matches
                      ? 'Нажми на значок фонаря'
                      : 'Включи фонарь · F'
                    : '',
    );
  }
  function panel() {
    if (!started) return;
    const open = $('#options').hidden;
    $('#options').hidden = !open;
    if (open) $('#options').scrollTop = 0;
    else prankPanel.reset();
    $('#panel').setAttribute('aria-expanded', String(open));
    paused = !peer && open;
    resetControls();
  }
  bindControl($('#panel'), panel);
  $('#resume').onclick = panel;
  $('#exit').onclick = mainMenu;
  $('#showLeaders').onclick = openLeaders;
  $('#showJournal').onclick = () => openJournal();
  $('#centerLook').onclick = () => {
    pitch = 0;
    panel();
  };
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
    if (NightUI.keypad.open || prankPanel.active() || e.isComposing) return;
    if (journal.active()) {
      if (!e.repeat && (e.code === 'KeyJ' || e.code === 'KeyE')) journal.close();
      return;
    }
    if (leaders.active()) {
      if (e.code === 'KeyL' && !e.repeat) leaders.close();
      return;
    }
    if (shop.active()) {
      if (!e.repeat && ['Escape', 'KeyB'].includes(e.code)) shop.close();
      return;
    }
    if (
      e.code === 'KeyJ' &&
      !e.repeat &&
      !(e.target instanceof HTMLInputElement) &&
      (started || $('#journalMenu'))
    )
      return openJournal();
    if (!started) return;
    if (e.code === 'Escape' && !e.repeat) {
      panel();
      return;
    }
    if (e.target instanceof HTMLInputElement) return;
    if (e.code === 'KeyL' && !e.repeat) return openLeaders();
    if (e.code === 'KeyR') {
      pitch = 0;
      return;
    }
    if (paused) return;
    if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyB' && !world.players[me()].caught) {
      shop.open();
      return;
    }
    if (/^Digit[1-9]$/.test(e.code)) {
      shop.select(Number(e.code.slice(-1)) - 1);
      return;
    }
    if (e.code === 'KeyQ') {
      shop.activate();
      return;
    }
    keys.add(e.code);
    if (e.code === 'KeyE') action('use');
    if (e.code === 'KeyF') action('lamp');
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', resetControls);
  const canvas = $('#view');
  game.addEventListener(
    'wheel',
    (e) => {
      if (
        !started ||
        paused ||
        journal.active() ||
        shop.active() ||
        leaders.active() ||
        !$('#options').hidden ||
        !e.deltaY
      )
        return;
      e.preventDefault();
      shop.scroll(e.deltaY);
    },
    { passive: false },
  );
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
    if (!touch.move && !world.players[me()].hidden && !world.players[me()].caught) {
      angle += (e.clientX - touch.x) * 0.006;
      pitch = Hotel.clampPitch(pitch - (e.clientY - touch.y) * 0.0045);
    }
    touch.x = e.clientX;
    touch.y = e.clientY;
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, (e) => touches.delete(e.pointerId));
  function endScreen(title, text, retry) {
    NightUI.keypad.close();
    journal.close();
    shop.close();
    leaders.close();
    prankPanel.reset();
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
      '<button id="leadersMenu">Таблица лидеров</button><button id="back">Главное меню</button></div>';
    $('#leadersMenu').onclick = openLeaders;
    if (retry) $('#retry').onclick = () => startFloor(retry);
    $('#back').onclick = mainMenu;
    if (practiceBag) {
      $('#leadersMenu').textContent = 'Выбор босса';
      $('#leadersMenu').onclick = bossMenu;
    }
  }
  function finish() {
    saveFloor(0);
    endScreen(
      'Победа!',
      'Ты прошёл все 100 этажей. Тени оказались отголосками воспоминаний отеля. Цикл разорван.',
    );
  }
  function roomMenu(create) {
    score.prepare();
    cover.innerHTML =
      '<h1>' +
      (create ? 'Твоя комната' : 'Вход в комнату') +
      '</h1><div class="subtitle">Совместная игра</div><div class="menu">' +
      (create
        ? '<p>Отправь код друзьям</p>'
        : '<input id="roomcode" aria-label="Код комнаты" inputmode="numeric" maxlength="6" placeholder="000000"><button class="primary" id="join">Подключиться</button>') +
      '<div id="netstatus" aria-live="polite"></div><button class="primary" id="netstart" hidden>Играть вместе</button><button id="back">Назад</button></div>';
    $('#back').onclick = mainMenu;
    $('#netstart').onclick = () => startFloor(1, true);
    if (create) connectRoom(true);
    else $('#join').onclick = () => connectRoom(false);
  }
  const lore = [
    'Прячься в шкафу, если Тень тебя заметила.',
    'Слышит шаги за стеной. Пройди мимо тихо.',
    'Перед рывком замирает. Сверни за угол или крадись. После рывка у тебя две секунды на побег.',
    'Ищи настоящую дверь с номером этажа.',
    'Источник повторений. На сотом этаже тебя ждёт Хозяин отеля.',
    'Копирует ник, номер и скин друга. В одиночку встречается на 41-м и 99-м этажах. Направь на него луч фонаря, чтобы остановить.',
  ];
  const journal = createJournal(lore);
  function openJournal(entry) {
    resetControls();
    journal.open(entry, started ? world.story : search?.story, !!peer);
  }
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
      '</div><div class="menu" ' +
      (badges ? '' : 'id="creatures"') +
      '>' +
      (badges
        ? ''
        : '<div id="modelControls"><button id="motion"></button><button id="artToggle">Рисунки</button><small>Поверни модель пальцем, мышью или стрелками</small></div>') +
      entries
        .map(([id, [title, description]]) => {
          const done = badges && earned.has(id);
          return (
            '<p class="record ' +
            (done ? 'done' : '') +
            '">' +
            (badges ? '' : '<canvas width="440" height="336" data-kind="' + (id + 1) + '"></canvas>') +
            '<b>' +
            (done ? '✓ ' : '') +
            title +
            '</b>' +
            description +
            '</p>'
          );
        })
        .join('') +
      '<button id="back">Назад</button></div>';
    if (!badges) illustrateRecords(bindControl);
    cover.scrollTop = 0;
    $('#back').onclick = mainMenu;
  }
  function leavePractice() {
    if (practiceBag) {
      bag = practiceBag;
      practiceBag = null;
      shop.refresh(true);
    }
  }
  function bossMenu() {
    leavePractice();
    NightUI.menu(
      cover,
      (n) => {
        practiceBag = bag;
        bag = Gear.restore({ skin: bag.skin, owned: bag.owned });
        startFloor(n, true);
        if (!document.fullscreenElement) game.requestFullscreen?.().catch(() => {});
      },
      mainMenu,
    );
  }
  function mainMenu() {
    NightUI.keypad.close();
    leavePractice();
    prankPanel.reset();
    journal.close();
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
  <label class="nickname">Ник<input id="nickname" autocomplete="off" spellcheck="false" maxlength="16" placeholder="Придумай ник" /></label>
  <button class="primary" id="start">Новая игра</button>
  <button id="continueGame">Продолжить</button>
  <button id="bossMenu">Битвы с боссами · Тренировка</button>
  <button class="half" id="createMenu">Создать комнату</button>
  <button class="half" id="joinMenu">Присоединиться</button>
  <button class="half" id="shopMenu">Магазин</button>
  <button class="half" id="leadersMenu">Таблица лидеров</button>
  <button class="half" id="best">Бестиарий</button>
  <button class="half" id="badges">Достижения</button>
  <button id="journalMenu" class="half">Дневник · 07:12</button>
  <a class="story-link half" href="./demo/">Сюжетная демоверсия</a>
 </div>
 <p class="instructions">Один или в комнате до 4 игроков<br>Ищи ключи в тумбочках. Посвети на домик на шкафу, чтобы найти тайник.</p>`;
    const field = $('#nickname');
    field.value = nick;
    field.oninput = () => {
      nick = Hotel.nickname(field.value);
      try {
        localStorage.setItem(nickSlot, nick);
      } catch {}
    };
    field.onblur = () => {
      field.value = nick;
    };
    $('#leadersMenu').onclick = openLeaders;
    const checkpoint = savedFloor();
    $('#continueGame').hidden = !checkpoint;
    $('#continueGame').textContent =
      'Продолжить · этаж ' + (checkpoint === 1 && search?.below ? '−1' : checkpoint);
    $('#shopMenu').onclick = () => shop.open();
    shop.refresh(true);
    async function solo(n, freshRun = false) {
      startFloor(n, freshRun);
      try {
        if (!document.fullscreenElement) await game.requestFullscreen();
        if (screen.orientation?.lock) await screen.orientation.lock('landscape');
      } catch {}
    }
    $('#start').onclick = () => {
      if (checkpoint > 1 && !confirm('Начать заново? Сохранённый этаж будет заменён.')) return;
      solo(1, true);
    };
    $('#continueGame').onclick = () => solo(checkpoint);
    $('#journalMenu').onclick = () => openJournal();
    $('#bossMenu').onclick = bossMenu;
    $('#best').onclick = () => records(false);
    $('#badges').onclick = () => records(true);
    $('#createMenu').onclick = () => roomMenu(true);
    $('#joinMenu').onclick = () => roomMenu(false);
    const bg = Hotel.create(1, false, 712);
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
    score.update(
      started && !paused && !journal.active() && !shop.active() && !leaders.active() && $('#options').hidden
        ? world
        : null,
      me(),
    );
    if (started && t - painted >= 30) {
      painted = t;
      hud();
      draw(world, me(), angle, pitch);
      if (prank) {
        const elapsed = t - prank.at;
        if (elapsed >= Pranks.duration) prank = null;
        else Pranks.draw(canvas, prank.kind, elapsed);
      }
    }
    requestAnimationFrame(frame);
  }
  mainMenu();
  requestAnimationFrame(frame);
})();
