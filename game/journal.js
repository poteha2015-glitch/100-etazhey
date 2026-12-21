// The notebook survives a new run. Only the current run's story can operate a lock,
// return a coin or reveal a negative. No personal data or image blobs are stored.
function createJournal(lore) {
  const $ = (id) => document.getElementById(id);
  const book = $('journal');
  const paper = $('paper');
  const storage = '100-etazhey-journal-v1';
  const entries = {
    start: [
      'Вестибюль',
      'Дом без стены',
      'В кармане куртки лежала записка. Почерк мой, но я не помню, как её писал.',
      '«Слева в первом коридоре найди шкаф с рисунком дома. Посвети на рисунок и сдвинь шкаф. Если услышишь тиканье, иди на звук».',
    ],
    brass: [
      'Этаж −1',
      'Латунный ключ',
      'Двое часов ещё идут. Под застывшими часами в ящике тумбочки лежал ключ. На бирке римская семёрка.',
      'Под биркой проступили слова «Шкатулка справа у входа в квартиру».',
    ],
    box: [
      'Этаж 7',
      'Утро в квартире',
      'Снимок из шкатулки. На часах 07:12. Пакет опять у двери, хотя я вынес его ещё вчера.',
      'На обороте написано «На тринадцатом оставь монету в правой тумбочке. Так мы узнаем друг друга».',
    ],
    deposit: [
      'Этаж 13',
      'Правый ящик',
      'Монета звякнула дважды. Один раз рядом со мной. Второй раз где-то по ту сторону стены.',
      'Внутри ящика нацарапано «41». Если снова окажусь дома, проверю тумбочку слева.',
    ],
    film: [
      'Этаж 27',
      'Обрывок плёнки',
      'Телевизор шипел, пока я не вытянул из щели узкую полоску плёнки. Пакета у двери больше нет.',
      'На краю плёнки вижу цифры «41». Надо приложить её к светящемуся экрану в квартире.',
    ],
    empty: [
      'Этаж 41',
      'Пустой ящик',
      'В пыли остался круглый отпечаток. Размером с монету. Я ничего здесь не оставлял.',
      'На внутренней стороне крышки вырезано «Этаж 13. Правый ящик».',
    ],
    photo: [
      'Этаж 41',
      'Снимок из ящика',
      'Моя монета. Рядом снимок, где я кладу её в тумбочку. Откуда фотограф знал, что я буду здесь?',
      '«Ты уже был здесь. В прошлый раз ты тоже думал, что это впервые».',
    ],
    print: [
      'Этаж 41',
      'Второе лицо',
      'На свету появилось моё лицо. А над моим плечом ещё одно. Точно такое же. Только смотрит прямо на меня.',
      'Теперь я вспомнил, кто всё это время держал фотоаппарат.',
    ],
  };
  const ids = Object.keys(entries);
  const shadows = lore.map((_, i) => 'shadow' + (i + 1));
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storage)) || {};
  } catch {}
  const seen = new Set(['start']);
  if (Array.isArray(saved.found))
    for (const id of [...ids, ...shadows]) if (saved.found.includes(id)) seen.add(id);
  let skin = saved.skin,
    slot = saved.slot,
    current = 'start';
  function record(id, outfit, player) {
    if (!ids.includes(id) && !shadows.includes(id)) return false;
    const fresh = !seen.has(id);
    if (!fresh && (id !== 'photo' || (outfit === skin && player === slot))) return false;
    seen.add(id);
    if (id === 'photo') {
      skin = outfit;
      slot = player;
    }
    try {
      localStorage.setItem(storage, JSON.stringify({ found: [...seen], skin, slot }));
    } catch {}
    return fresh;
  }
  // Stage a photograph with the same meshes, clothing and furniture as the run.
  function photograph(id) {
    const canvas = document.createElement('canvas');
    canvas.width = 680;
    canvas.height = 400;
    const floor = id === 'photo' ? 13 : id === 'print' ? 41 : 7;
    const scene = Hotel.create(floor, false, 712, { deposit: true, print: true });
    scene.time = 4;
    scene.loot = [];
    scene.batteries = [];
    scene.keys = [];
    scene.monsters = [];
    Hotel.join(scene, 'camera');
    const p = scene.players.camera;
    let yaw = 0;
    if (id === 'photo') {
      Object.assign(p, { x: 6.86, y: 4.66, lamp: true });
      yaw = 0.76;
      Hotel.join(scene, 'guest');
      const guest = scene.players.guest;
      Object.assign(guest, { x: 8.51, y: 6.03, angle: Math.PI * 0.52, deposit: true, slot: slot || 1 });
      guest.bag.skin = skin;
      scene.monsters = [];
    } else if (id === 'print') {
      Object.assign(p, { x: 9.2, y: 6.9, lamp: true });
      yaw = -0.84;
      Hotel.join(scene, 'copy');
      Object.assign(scene.players.copy, { x: 10.72, y: 6.09, angle: 2.52, reveal: true });
      scene.monsters = [];
    } else {
      Object.assign(p, { x: 13.6, y: 6.44, lamp: true });
      yaw = -2.56;
    }
    HotelView(canvas, true)(scene, 'camera', yaw, -0.085);
    const c = canvas.getContext('2d');
    const image = c.getImageData(0, 0, canvas.width, canvas.height);
    let seed = 77;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const d = image.data;
      const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      const base = (l - 65) * 0.76 + 58 + (seed / 4294967296 - 0.5) * 25;
      d[i] = base * 1.08 + d[i] * 0.32 + 8;
      d[i + 1] = base + d[i + 1] * 0.32 + 3;
      d[i + 2] = base * 0.87 + d[i + 2] * 0.34 + 5;
    }
    c.putImageData(image, 0, 0);
    c.fillStyle = '#ffcb84';
    c.font = '23px monospace';
    c.textAlign = 'right';
    c.fillText('07:12:0' + (id === 'photo' ? 3 : 1), 654, 373);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', entries[id][2]);
    return canvas;
  }
  function show(id) {
    current = id;
    const shadow = shadows.includes(id);
    const list = shadow ? shadows : ids;
    const index = $('bookIndex');
    index.replaceChildren();
    $('notesTab').setAttribute('aria-pressed', String(!shadow));
    $('shadowTab').setAttribute('aria-pressed', String(shadow));
    $('bookCount').textContent = list.filter((key) => seen.has(key)).length + ' / ' + list.length;
    const element = (tag, cls, text, where = paper) => {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      where.append(el);
      return el;
    };
    for (const [i, key] of list.entries()) {
      const found = seen.has(key);
      const button = element('button', 'leaf', '', index);
      const title = shadow ? Hotel.name(i + 1) : entries[key][1];
      element('span', 'leafNo', shadow ? '0' + (i + 1) : entries[key][0], button);
      element('span', '', found ? title : '···', button);
      button.disabled = !found;
      button.setAttribute('aria-pressed', String(id === key));
      button.setAttribute('aria-label', found ? title : 'Ещё не найдено');
      button.onclick = () => {
        show(key);
        index.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
      };
    }
    paper.replaceChildren();
    if (shadow) {
      const kind = shadows.indexOf(id) + 1;
      element('div', 'dateLine', 'Наблюдения за Тенями');
      element('h3', '', seen.has(id) ? Hotel.name(kind) : 'Пока тихо');
      if (seen.has(id)) {
        const canvas = element('canvas', 'specimen', '');
        canvas.width = 540;
        canvas.height = 290;
        const c = canvas.getContext('2d');
        if (kind === 6) drawPortrait(canvas, 'classic', 1, true);
        else {
          c.translate(270, 145);
          drawShadow(c, kind, 268);
        }
        element('p', '', lore[kind - 1]);
      } else
        element(
          'p',
          '',
          'Посмотри на Тень с близкого расстояния. Чтобы записать Двойника, разоблачи его фонарём.',
        );
    } else {
      const [location, title, description, quote] = entries[id];
      element('div', 'dateLine', location + '   /   07:12');
      element('h3', '', title);
      if (['box', 'photo', 'print'].includes(id)) {
        const frame = element('div', 'instant', '');
        const image = photograph(id);
        if (id === 'photo' || id === 'box') {
          const turn = element('button', 'turnPrint', '', frame);
          turn.append(image);
          const back = element(
            'span',
            'backPrint',
            id === 'box' ? quote.replace('На обороте написано ', '') : quote,
            turn,
          );
          const caption = element('span', 'caption', 'Перевернуть снимок', turn);
          back.hidden = true;
          turn.onclick = () => {
            image.hidden = !image.hidden;
            back.hidden = !image.hidden;
            caption.textContent = image.hidden ? 'Посмотреть снимок' : 'Перевернуть снимок';
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
              frame.animate(
                [{ transform: 'rotate(-2deg) rotateY(80deg)' }, { transform: 'rotate(-2deg) rotateY(0deg)' }],
                { duration: 280, easing: 'ease-out' },
              );
          };
        } else {
          frame.append(image);
          element('span', '', 'Второй отпечаток', frame);
        }
      } else if (['brass', 'deposit'].includes(id)) {
        const canvas = element('canvas', 'keepsake', '');
        canvas.width = 412;
        canvas.height = 140;
        const c = canvas.getContext('2d');
        c.translate(206, 70);
        c.rotate(-0.8);
        Props.pickup(c, id === 'brass' ? 'key' : 'coin', 119, 0.2, false);
      } else if (id === 'start') {
        const mark = element('div', 'sketch', '');
        mark.innerHTML =
          '<svg viewBox="0 0 170 92" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.4" aria-hidden="true"><path d="M37 50 86 9l46 40M50 40l2 39 69-2M38 52 85 12l44 38M53 39l-2 37 61 4M83 34v26m-10-9 10 10 10-10"/></svg>';
      }
      element('p', '', description);
      if (id !== 'box' && id !== 'photo') element('blockquote', '', quote);
    }
    paper.scrollTop = 0;
    revealSelection();
  }
  function revealSelection() {
    const index = $('bookIndex');
    const active = index.querySelector('[aria-pressed=true]');
    if (active) {
      index.scrollTop = active.offsetTop - index.clientHeight / 2 + active.offsetHeight / 2;
      index.scrollLeft = active.offsetLeft - index.clientWidth / 2 + active.offsetWidth / 2;
    }
  }
  function open(entry, story = {}, coop = false) {
    const pocket = [];
    if (story.brass) pocket.push('Ключ VII');
    if (story.deposit && !story.photo) pocket.push('Монета в ящике');
    if (story.film) pocket.push('Негатив');
    if (story.photo) pocket.push('Снимок');
    $('pocket').textContent =
      (pocket.length ? pocket.join('  ·  ') : 'Сюжетные вещи появятся здесь') +
      (coop ? '  ·  Игра продолжается' : '');
    if (!book.open) book.showModal();
    show(seen.has(entry) ? entry : current);
  }
  window.addEventListener('resize', () => {
    if (book.open) revealSelection();
  });
  const close = () => book.close();
  $('closeBook').onclick = close;
  $('notesTab').onclick = () => show(ids.filter((id) => seen.has(id)).at(-1));
  $('shadowTab').onclick = () => show(shadows.find((id) => seen.has(id)) || shadows[0]);
  return { open, close, record, ids, active: () => book.open };
}
