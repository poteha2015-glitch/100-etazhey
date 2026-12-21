function createShop({ profile, purchase, useItem, reset, avatarSlot, inRoom, bindControl }) {
  const $ = (selector) => document.querySelector(selector);
  const shop = $('#shop');
  const coin =
    '<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#b8782b" stroke="#ffe2a0" stroke-width="1.5"/><circle cx="16" cy="15" r="11" fill="#f3bc50" stroke="#a46316" stroke-width="2"/><path d="M16 6l6 9-6 9-6-9z" fill="#9c5e1c"/><path d="M16 8v12l-4-5z" fill="#ffe698"/></svg>';
  const paths = {
    lamp: '<path fill="#557f85" d="M13 18H9L4 13l9-9 5 5v4l10 10-5 5z"/><path stroke="#fff3c4" stroke-width="4" d="M4 13l9-9"/><path d="M15 20l5-5m1 11 5-5"/>',
    cell: '<rect x="8" y="6" width="16" height="23" rx="3" fill="#295d5a"/><path d="M13 3h6v3h-6z"/><path fill="#a2ffe4" d="M16 10l-5 9h5l-1 6 6-10h-5l2-5z"/>',
    shield:
      '<path fill="#5b4281" d="M16 3l11 5v9q-1 7-11 12Q6 24 5 17V8z"/><path fill="#e1c2ff" d="M16 8l2 6 5 2-5 2-2 6-2-6-5-2 5-2z"/>',
    speed: '<path fill="#fcb74a" d="M16 3h9l-7 11h7L10 30l4-12H7z"/><path d="M3 8h6M2 12h4"/>',
    compass:
      '<circle cx="16" cy="16" r="13" fill="#324859"/><circle cx="16" cy="16" r="10" stroke="#b3d5d9"/><path fill="#ff8573" d="M22 8l-3 11-6-6z"/><path fill="#fff1cd" d="M10 24l9-5-6-6z"/>',
    silence: '<path fill="#74a772" d="M5 6h12l1 10 8 3 2 4H5z"/><path d="M4 26h24M12 10l5 1m-5 3 5 1"/>',
    freeze:
      '<path d="M7 3h18M7 29h18"/><path fill="#3c728e" d="M9 5h14c0 10-7 9-7 11s7 1 7 11H9c0-10 7-9 7-11S9 15 9 5Z"/><path fill="#adf0ff" d="M12 10h8l-4 5zm0 15 4-5 4 5z"/>',
    pass: '<circle cx="10" cy="10" r="7" fill="#b46d28"/><circle cx="10" cy="10" r="3" fill="#301e14"/><path stroke="#ffda74" stroke-width="3" d="M15 15l12 12m-7-7 4-4m0 8 4-4"/>',
    return:
      '<rect x="4" y="4" width="24" height="24" rx="6" fill="#873a3c"/><path stroke-width="3" d="M16 9v14m-6-6 6 6 6-6"/>',
  };
  const icon = (id) =>
    '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="#ffe8b7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    paths[id] +
    '</svg>';
  let selection = 0,
    skins = false,
    last = '',
    focus,
    statusTimer,
    hintTimer;
  const active = () => !shop.hidden;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  function showModels() {
    const goods = skins ? Gear.skins : Gear.items.slice(1);
    const cards = [...$('#goods').querySelectorAll('canvas')];
    let last = 0;
    function frame(t) {
      if (!active()) return;
      if (!last || t - last >= 90) {
        for (const [i, canvas] of cards.entries()) {
          const { top, bottom } = canvas.getBoundingClientRect();
          if (!last || (top < innerHeight && bottom > 0))
            Props.display(canvas, goods[i], avatarSlot(), still.matches ? 0 : t / 1000);
        }
        last = t;
      }
      if (!still.matches) animation = requestAnimationFrame(frame);
    }
    cancelAnimationFrame(animation);
    frame(performance.now());
  }
  const selected = () => Gear.items[selection];
  $('#wallet').innerHTML = coin + '<span></span><kbd>B</kbd>';
  $('#wallet').onclick = () => open();
  $('#closeShop').onclick = close;
  $('#itemTab').onclick = () => tab(false);
  $('#skinTab').onclick = () => tab(true);
  function receipt(text) {
    if (!active()) return;
    clearTimeout(statusTimer);
    $('#receipt').textContent = text;
    if (text) statusTimer = setTimeout(() => receipt(''), 2600);
    else
      $('#receipt').textContent = inRoom()
        ? 'В комнате игра продолжается, пока открыт магазин.'
        : skins
          ? 'Купленный скин остаётся у тебя.'
          : 'Ищи монеты на столах и в ящиках тумбочек.';
  }
  function open(id) {
    if (active()) return;
    focus = document.activeElement;
    reset();
    $('#play').inert = $('#cover').inert = true;
    shop.hidden = false;
    tab(false);
    $('#closeShop').focus({ preventScroll: true });
    const card = id && document.getElementById('goods-' + id);
    if (card) {
      card.scrollIntoView({ block: 'nearest' });
      card.classList.add('wanted');
    }
  }
  function close() {
    if (!active()) return;
    cancelAnimationFrame(animation);
    shop.hidden = true;
    reset();
    $('#play').inert = $('#cover').inert = false;
    focus?.focus({ preventScroll: true });
  }
  function tab(showSkins) {
    skins = showSkins;
    $('#itemTab').setAttribute('aria-pressed', String(!skins));
    $('#skinTab').setAttribute('aria-pressed', String(skins));
    $('#goods').replaceChildren();
    for (const g of skins ? Gear.skins : Gear.items.slice(1)) {
      const card = document.createElement('article');
      card.id = 'goods-' + g.id;
      card.innerHTML =
        '<div class="picture"><canvas width="114" height="142" aria-hidden="true"></canvas></div>' +
        '<div class="description"><b>' +
        g.name +
        '</b><p>' +
        g.description +
        '</p><div class="deal"><span></span><button></button></div></div>';
      card.querySelector('button').onclick = () => purchase(g.id);
      $('#goods').append(card);
    }
    $('#goods').scrollTop = 0;
    showModels();
    receipt('');
    refresh(true);
  }
  function updateStore(bag) {
    $('#balance').innerHTML = coin + bag.coins;
    for (const g of skins ? Gear.skins : Gear.items.slice(1)) {
      const card = $('#goods-' + g.id),
        button = card.querySelector('button');
      const own = bag.owned.includes(g.id),
        equipped = bag.skin === g.id;
      const full = !skins && bag.stock[g.id] >= Gear.limit;
      card.querySelector('.deal span').textContent = skins
        ? equipped
          ? 'Надет'
          : own
            ? 'Куплен'
            : bag.coins < g.cost
              ? 'Не хватает ' + (g.cost - bag.coins)
              : ''
        : 'Есть ' + bag.stock[g.id];
      button.innerHTML = own
        ? equipped
          ? 'Выбран'
          : 'Надеть'
        : full
          ? 'Максимум'
          : '<span class="buyLabel">Купить</span>' + coin + g.cost;
      button.disabled = equipped || full || (!own && bag.coins < g.cost);
      button.setAttribute(
        'aria-label',
        (own ? 'Выбрать ' : 'Купить ') + g.name + (own ? '' : ' за ' + g.cost),
      );
      card.classList.toggle('equipped', equipped);
    }
  }
  const slots = Gear.items.map((g, i) => {
    const button = document.createElement('button');
    button.innerHTML = '<kbd>' + (i + 1) + '</kbd>' + icon(g.id) + '<strong></strong>';
    button.title = g.name + ' · ' + g.description;
    bindControl(button, () => (i === selection ? activate() : select(i)));
    $('#hotbar').append(button);
    return button;
  });
  function select(i) {
    selection = (i + slots.length) % slots.length;
    refresh(true);
    clearTimeout(hintTimer);
    $('#applyItem').hidden = false;
    if (!selection) hintTimer = setTimeout(() => ($('#applyItem').hidden = true), 2400);
  }
  function activate() {
    const g = selected();
    if (g.cost && !profile().stock[g.id]) return open(g.id);
    useItem(g.id);
  }
  bindControl($('#applyItem'), activate);
  function refresh(force = false) {
    const bag = profile(),
      slot = avatarSlot();
    const signature = JSON.stringify([bag, slot, selection]);
    if (!force && last === signature) return;
    last = signature;
    $('#wallet span').textContent = bag.coins;
    const lobby = $('#shopMenu');
    if (lobby) lobby.innerHTML = 'Магазин <span>' + coin + bag.coins + '</span>';
    drawPortrait($('#portrait'), bag.skin, slot);
    $('#portrait').setAttribute('aria-label', Gear.skins.find((s) => s.id === bag.skin).name);
    slots.forEach((b, i) => {
      const g = Gear.items[i],
        n = bag.stock[g.id];
      b.setAttribute('aria-pressed', String(i === selection));
      b.setAttribute('aria-label', g.name + (i ? ' · ' + n : ''));
      b.classList.toggle('empty', n === 0);
      b.querySelector('strong').textContent = n || '';
    });
    const g = selected();
    const text = !selection
      ? 'Фонарь'
      : bag.stock[g.id]
        ? 'Использовать · ' + g.name
        : 'В магазин · ' + g.name;
    $('#applyItem').innerHTML = text + ' <kbd>Q</kbd>';
    if (active()) updateStore(bag);
  }
  return {
    open,
    close,
    active,
    refresh,
    activate,
    select,
    receipt,
    scroll: (delta) => select(selection + Math.sign(delta)),
  };
}
