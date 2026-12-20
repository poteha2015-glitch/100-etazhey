// Fixed slots keep the same shortcuts on desktop, touch and in the shop.
const Gear = (() => {
  // Pickups pay 3 or 6 coins, up to 24 per floor. Keep prices in multiples of 3.
  const items = [
    { id: 'lamp', name: 'Фонарь', description: 'Входит в снаряжение.' },
    { id: 'cell', name: 'Батарейка', cost: 9, description: 'Полностью заряжает фонарь.' },
    { id: 'shield', name: 'Оберег', cost: 30, seconds: 10, description: 'Защищает от поимки 10 секунд.' },
    {
      id: 'speed',
      name: 'Быстрый шаг',
      cost: 18,
      seconds: 12,
      description: 'Ускоряет движение на 12 секунд.',
    },
    {
      id: 'compass',
      name: 'Компас',
      cost: 15,
      seconds: 25,
      description: '25 секунд указывает путь к ключу или выходу.',
    },
    {
      id: 'silence',
      name: 'Мягкие подошвы',
      cost: 24,
      seconds: 15,
      description: '15 секунд тихого бега без потери скорости.',
    },
    {
      id: 'freeze',
      name: 'Песочные часы',
      cost: 36,
      seconds: 6,
      description: 'Останавливают всех монстров на 6 секунд.',
    },
    { id: 'pass', name: 'Отмычка', cost: 48, description: 'Заменяет один недостающий ключ на этаже.' },
    {
      id: 'return',
      name: 'Кнопка лифта',
      cost: 12,
      description: 'Возвращает к началу этажа с защитой на 3 секунды.',
    },
  ];
  const skins = [
    { id: 'classic', name: 'Постоялец', cost: 0, description: 'Твой первый образ.' },
    {
      id: 'porter',
      name: 'Портье',
      cost: 96,
      color: '#b33843',
      trim: '#ffcf69',
      description: 'Бордовый китель и золотая отделка.',
    },
    {
      id: 'scout',
      name: 'Следопыт',
      cost: 192,
      color: '#388474',
      trim: '#b2e8b3',
      description: 'Капюшон и походная сумка.',
    },
    {
      id: 'night',
      name: 'Полночь',
      cost: 360,
      color: '#51459a',
      trim: '#bdb6ff',
      description: 'Плащ со знаком луны.',
    },
    {
      id: 'royal',
      name: 'Хозяин отеля',
      cost: 600,
      color: '#252c40',
      trim: '#ffd272',
      description: 'Тёмный фрак и корона.',
    },
  ];
  const limit = 99;
  function restore(raw) {
    const bag = { coins: 0, stock: {}, owned: ['classic'], skin: 'classic' };
    if (Number.isSafeInteger(raw?.coins) && raw.coins >= 0) bag.coins = Math.min(999999, raw.coins);
    for (const { id } of items.slice(1)) {
      const n = raw?.stock?.[id];
      bag.stock[id] = Number.isInteger(n) && n > 0 ? Math.min(limit, n) : 0;
    }
    for (const { id } of skins.slice(1))
      if (Array.isArray(raw?.owned) && raw.owned.includes(id)) bag.owned.push(id);
    if (bag.owned.includes(raw?.skin)) bag.skin = raw.skin;
    return bag;
  }
  function buy(bag, id) {
    const skin = skins.find((s) => s.id === id);
    const goods = skin || items.find((item) => item.cost && item.id === id);
    if (!goods) return '';
    if (skin && bag.owned.includes(id)) {
      bag.skin = id;
      return 'Выбран скин «' + skin.name + '»';
    }
    if (!skin && bag.stock[id] >= limit) return 'В ячейке уже 99 предметов';
    if (bag.coins < goods.cost) return 'Не хватает монет';
    bag.coins -= goods.cost;
    if (skin) {
      bag.owned.push(id);
      bag.skin = id;
      return 'Скин «' + skin.name + '» куплен и надет';
    }
    bag.stock[id]++;
    return goods.name + ' · в ячейке ' + bag.stock[id];
  }
  return { items, skins, restore, buy, limit };
})();
if (typeof module !== 'undefined') module.exports = Gear;
