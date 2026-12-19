// Device records are best completed floors, with floor time as a tiebreaker.
// Room scores reset at the start of each floor attempt.
const Leaders = (() => {
  const key = '100-etazhey-leaders-v1';
  function best(rows) {
    const byName = new Map();
    for (const row of rows) {
      if (
        !row ||
        typeof row.nick !== 'string' ||
        !row.nick.trim() ||
        row.nick.length > 20 ||
        !Number.isInteger(row.floor) ||
        row.floor < 1 ||
        row.floor > 100 ||
        !Number.isSafeInteger(row.ms) ||
        row.ms < 0
      )
        continue;
      const id = row.nick.trim().toLowerCase();
      const current = byName.get(id);
      if (!current || rank(row, current) < 0)
        byName.set(id, { nick: row.nick, floor: row.floor, ms: row.ms });
    }
    return [...byName.values()].sort(rank).slice(0, 30);
  }
  function rank(a, b) {
    return b.floor - a.floor || a.ms - b.ms;
  }
  function room(players) {
    return players
      .map(({ nick, slot, stats = { keys: 0, rescues: 0, coins: 0 } }) => ({
        nick,
        slot,
        ...stats,
        points: stats.keys * 10 + stats.rescues * 15 + stats.coins,
      }))
      .sort((a, b) => b.points - a.points || a.slot - b.slot);
  }
  function clock(ms) {
    const seconds = Math.floor(ms / 1000);
    return (
      Math.floor(seconds / 60) +
      ':' +
      String(seconds % 60).padStart(2, '0') +
      '.' +
      String(Math.floor((ms % 1000) / 10)).padStart(2, '0')
    );
  }
  function create(getRoom) {
    let rows = [],
      live = false,
      previous = '';
    function readRecords() {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(data)) rows = best([...rows, ...data]);
      } catch {}
    }
    const dialog = document.querySelector('#leaders');
    const table = dialog.querySelector('table');
    const empty = dialog.querySelector('.no-results');
    const roomTab = dialog.querySelector('#roomTab');
    const localTab = dialog.querySelector('#localTab');
    function save(world) {
      readRecords();
      const ms = Math.round(world.time * 1000);
      const records = Object.values(world.players)
        .filter((p) => p.bag)
        .map((p) => ({
          nick: p.nick || 'Игрок ' + p.slot,
          floor: world.floor,
          ms,
        }));
      rows = best([...rows, ...records]);
      try {
        localStorage.setItem(key, JSON.stringify(rows));
      } catch {}
    }
    function refresh() {
      if (!dialog.open) return;
      const players = getRoom();
      roomTab.hidden = !players;
      dialog.classList.toggle('live', live && !!players);
      if (!players) live = false;
      const ranked = live ? room(players) : rows;
      const signature = JSON.stringify([live, ranked]);
      if (previous === signature) return;
      previous = signature;
      roomTab.setAttribute('aria-pressed', String(live));
      localTab.setAttribute('aria-pressed', String(!live));
      dialog.querySelector('.rules').textContent = live
        ? 'За этот этаж · ключ +10, спасение +15, каждая найденная монета +1.'
        : 'Топ-30 в этом браузере. Для каждого ника учитывается самый высокий пройденный этаж. При равенстве решает время на этом этаже.';
      empty.hidden = ranked.length > 0;
      table.hidden = !ranked.length;
      table.replaceChildren();
      const head = table.createTHead().insertRow();
      const labels = live
        ? ['№', 'Ник', 'Ключи', 'Спасения', 'Монеты', 'Очки']
        : ['№', 'Ник', 'Этаж', 'Время'];
      for (const label of labels) {
        const th = document.createElement('th');
        th.textContent = label;
        head.append(th);
      }
      const body = table.createTBody();
      ranked.forEach((v, i) => {
        const tr = body.insertRow();
        const cells = live
          ? [i + 1, Hotel.label(v), v.keys, v.rescues, v.coins, v.points]
          : [i + 1, v.nick, v.floor, clock(v.ms)];
        for (const value of cells) tr.insertCell().textContent = value;
        if (live)
          tr.cells[1].dataset.stats = 'Ключи ' + v.keys + ' · Спасения ' + v.rescues + ' · Монеты ' + v.coins;
      });
    }
    function open() {
      readRecords();
      live = !!getRoom();
      previous = '';
      dialog.showModal();
      refresh();
      dialog.querySelector('.ranks').scrollTop = 0;
    }
    roomTab.onclick = () => {
      live = true;
      refresh();
    };
    localTab.onclick = () => {
      live = false;
      refresh();
    };
    dialog.querySelector('#closeLeaders').onclick = () => dialog.close();
    return { open, refresh, save, active: () => dialog.open, close: () => dialog.close() };
  }
  return { create, best, room, clock };
})();
if (typeof module !== 'undefined') module.exports = Leaders;
