const NightUI = (() => {
  const $ = (s) => document.querySelector(s);
  const box = $('#orders'),
    bar = $('#timerBar'),
    meter = $('#bossLife'),
    title = $('#orderTitle'),
    hint = $('#orderHint');
  const keypad = $('#keypad');
  function text(node, t) {
    if (node.textContent !== t) node.textContent = t;
  }
  function direction(p, o) {
    const angle = Math.atan2(o.y - p.y, o.x - p.x) - p.angle;
    return ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((angle * 4) / Math.PI) + 8) % 8];
  }
  function route(w, p, o) {
    if (Hotel.distance(p, o) < 1.52 && Hotel.linesClear(w, p, o)) return 'рядом';
    const path = Hotel.route(w, p, o);
    const target =
      path
        .slice(0, 4)
        .reverse()
        .find((v) => Hotel.linesClear(w, p, v)) || o;
    return direction(p, target) + ' ' + path.length + ' м';
  }
  function bossHint(w, p, b) {
    const d = Hotel.distance(p, b),
      arrow = direction(p, b);
    switch (b.phase) {
      case 'intro':
        return 'Уклонись, затем свети в ядро';
      case 'warn': {
        const where = ['far', 'near'].includes(b.attack)
          ? ' · ' + d.toFixed(1) + ' м ' + arrow
          : ['watch', 'dash'].includes(b.attack)
            ? ' ' + arrow
            : '';
        return (
          (Night.safe(p, b) ? '✓ ' : '') +
          Night.attacks[b.attack][1] +
          where +
          ' · ' +
          Math.ceil(b.left) +
          ' с'
        );
      }
      case 'strike':
        return p.evaded ? 'Уклонение!' : 'Удар! −1 жизнь';
      case 'expose':
        return (
          (p.lamp ? 'Наведи луч на ядро' : 'Включи фонарь') + ' ' + arrow + ' · ' + Math.ceil(b.left) + ' с'
        );
      case 'recoil':
        return 'Попадание! Следи за боссом ' + arrow;
      case 'dead':
        return 'Выход ' + route(w, p, w.door);
    }
  }
  function update(w, p) {
    const a = w.night,
      b = a.boss;
    if (keypad.open && (w.phase !== 'playing' || p.caught || a.done || Hotel.distance(p, w.door) >= 1.6))
      keypad.close();
    let heading = '',
      message = '',
      tone = '',
      fraction = 0,
      counter = '';
    if (!w.below && !p.caught && !p.hidden) {
      if (b) {
        const def = Night.bossList[b.id];
        const attack = b.phase === 'warn' || b.phase === 'strike';
        heading =
          def.name +
          (b.combo ? ' · Двойной удар' : '') +
          (attack ? ' · ' + Night.attacks[b.attack][0] : b.phase === 'expose' ? ' · Ядро открыто' : '');
        message = bossHint(w, p, b);
        counter = '♥ ' + p.hearts + '/3';
        tone = attack && !Night.safe(p, b) ? 'red' : b.phase === 'expose' ? 'blue' : 'gold';
        fraction = b.phase === 'expose' ? b.charge : b.left / b.duration;
        const key = b.id + ':' + b.hp;
        if (meter.dataset.key !== key) {
          meter.dataset.key = key;
          meter.innerHTML = Array.from(
            { length: def.hp },
            (_, i) => '<i' + (i >= b.hp ? ' class="spent"' : '') + '></i>',
          ).join('');
          meter.setAttribute('aria-label', 'Жизни босса ' + b.hp + ' из ' + def.hp);
        }
      } else if (a.mode === 'chase') {
        counter = a.done ? 'Выход' : Math.max(0, Math.ceil(21.8 - p.x)) + ' м';
        heading = a.done
          ? 'Обвал стих'
          : a.started
            ? 'Обвал · ' + Math.max(0, p.x - a.front).toFixed(1) + ' м позади'
            : 'Обвал';
        const barrier = [7, 13, 18].find((x) => p.x < x + 1);
        const gap = barrier ? (w.grid[4][barrier] === '.' ? 4.5 : 6.5) : 5.5;
        message = a.done
          ? 'К двери ' + route(w, p, w.door)
          : p.x >= 21.8
            ? 'Жди команду'
            : a.started
              ? 'Беги ' +
                direction(p, { x: barrier ? barrier + 1 : 23.5, y: gap }) +
                (barrier ? (gap < 5 ? ' · Проход слева' : ' · Проход справа') : ' · К выходу')
              : 'Беги вперёд и обходи завалы';
        tone = 'red';
        fraction = (p.x - 1.5) / 20.3;
      } else if (a.mode !== 'keys') {
        const o = Night.next(w, p);
        const path = route(w, p, o);
        if (a.done) {
          counter = 'Готово';
          message = (a.mode === 'lift' ? 'К лифту ' : 'К выходу ') + path;
        } else if (a.mode === 'power') {
          counter = 'Ток ' + a.step + '/3';
          message = 'Щитки ' + a.order.map((v, i) => (i < a.step ? '✓' : v + 1)).join(' → ') + '  ·  ' + path;
        } else if (a.mode === 'code') {
          counter = a.heard ? 'Замок' : 'Звонок';
          message = a.heard
            ? 'Справа налево · ' + Night.digits(a) + '  ·  Дверь ' + path
            : 'Найди телефон ' + path;
        } else {
          counter = 'Лифт ' + (a.first == null ? 0 : 1) + '/2';
          message =
            (a.until && p.slot === a.operator ? 'Позови друга к рычагу ' : 'Рычаг ') +
            (o.i ? 'Б' : 'А') +
            ' ' +
            path +
            (a.until ? ' · ' + Math.ceil(a.until - w.time) + ' с' : '');
        }
        tone = 'blue';
      } else if (a.gaze && !w.freeze) {
        const m = w.monsters[0];
        if (m && Hotel.distance(m, p) < 6.5 && Hotel.linesClear(w, p, m)) {
          message =
            (a.gaze === 'turn' ? 'Отвернись от Тени!' : 'Смотри на Тень ' + direction(p, m)) +
            (p.stare ? ' · ' + Math.max(0, 2.65 - p.stare).toFixed(1) + ' с' : '');
          tone = p.stare ? 'red' : 'blue';
          fraction = (p.stare || 0) / 2.65;
        }
      }
    }
    box.hidden = !message;
    if (message) {
      box.dataset.tone = tone;
      text(title, heading);
      text(hint, message);
      meter.hidden = !b;
      bar.hidden = !(b || fraction);
      bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, fraction)) + ')';
    }
    return counter;
  }
  function menu(cover, play, back) {
    cover.innerHTML =
      '<div class="subtitle">100 этажей · Тренировка</div><h1>Боссы отеля</h1><p>Уклонись по подсказке. Когда откроется ядро, направь на него луч фонаря. У тебя три жизни. Прогресс и монеты основной игры сохранятся.</p><div id="bossGrid"></div><button id="back">Назад</button>';
    const grid = $('#bossGrid');
    Night.bossList.forEach((s, id) => {
      const button = document.createElement('button');
      button.dataset.boss = id;
      button.style.setProperty('--aura', s.color);
      button.innerHTML =
        '<canvas width="248" height="180" aria-hidden="true"></canvas><small>ЭТАЖ ' +
        (id + 1) * 10 +
        '</small><b>' +
        s.name +
        '</b><span>' +
        s.tip +
        '</span>';
      grid.append(button);
      const ctx = button.firstChild.getContext('2d');
      ctx.translate(124, 92);
      Guardians.paint(ctx, { id, clock: id, phase: 'intro' }, 159, 0, true);
      button.onclick = () => play((id + 1) * 10);
    });
    $('#back').onclick = back;
    cover.scrollTop = 0;
  }
  function pin(w, send) {
    if (keypad.open) return;
    text($('#dialHint'), 'Справа налево · ' + Night.digits(w.night));
    let digits = '';
    function press(k) {
      if (k === '×') return keypad.close();
      if (k === '⌫') digits = digits.slice(0, -1);
      if (/^\d$/.test(k)) digits += k;
      text($('#dialValue'), digits.padEnd(3, '·'));
      if (digits.length === 3) {
        keypad.close();
        send('pin:' + digits);
      }
    }
    keypad.onkeydown = (e) => {
      if (e.key === 'Escape') return;
      if (e.key === 'Backspace' || /^\d$/.test(e.key)) {
        e.preventDefault();
        if (!e.repeat) press(e.key === 'Backspace' ? '⌫' : e.key);
      }
    };
    const pad = $('#dialPad');
    pad.replaceChildren();
    for (const digit of '123456789⌫0×') {
      const key = document.createElement('button');
      key.textContent = digit;
      key.onclick = () => press(digit);
      pad.append(key);
    }
    press('');
    keypad.showModal();
  }
  return { menu, update, pin, keypad };
})();
