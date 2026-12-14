(async function () {
  const { h, load, showError } = window.Hub;
  const $ = id => document.getElementById(id);

  // Where each building stands in the picture (percent of the scene). Art, not leader data.
  const POS = {
    hall:     { x: 11.9, ly: 49.5, hx: 7,    hy: 55.3, hw: 9.75, hh: 17.4 },
    tower:    { x: 29.4, ly: 36.5, hx: 26.75, hy: 40.7, hw: 5.25, hh: 32.1 },
    chapel:   { x: 47.5, ly: 39.5, hx: 43.6, hy: 44.2, hw: 7.75, hh: 28.6 },
    workshop: { x: 65.6, ly: 55,   hx: 61.1, hy: 60.2, hw: 9,    hh: 12.6 },
    post:     { x: 81.3, ly: 56,   hx: 77.7, hy: 61.3, hw: 9.4,  hh: 11.7 },
    craft:    { x: 93.8, ly: 58,   hx: 90.6, hy: 63.5, hw: 6.9,  hh: 9.2 },
  };
  const NPCS = [
    { l: 17.5, t: 80,   c: '#8e8aa3' }, { l: 33, t: 79.5, c: '#a39a8a' }, { l: 44.8, t: 80.5, c: '#8e8aa3' },
    { l: 46.4, t: 79.4, c: '#9aa68a' }, { l: 69, t: 80,   c: '#a39a8a' }, { l: 90,   t: 80.5, c: '#8e8aa3' },
  ];
  const WALK = 16;      // percent of the scene per second when walking with the keys
  const FAST = 34;      // percent per second when walking to a building you clicked
  const MIN_X = 3, MAX_X = 97;

  let data;
  try { data = await load(); } catch (err) {
    if (err.message !== 'Signed out') showError($('card'), err);
    return;
  }
  const B = data.buildings.map(b => ({ ...b, ...POS[b.id] })).filter(b => POS[b.id]);
  const byId = Object.fromEntries(B.map(b => [b.id, b]));

  $('who-mini').textContent = data.me.name;
  $('me-name').textContent = data.me.name;
  $('logout-mini').addEventListener('click', () => $('logout').click());
  if (data.source === 'demo') $('demo-chip').textContent = 'Leaders only · demo data';

  /* ---------- build the clickable parts ---------- */
  const hits = B.map(b => h('button', {
    class: 'hit', type: 'button', tabindex: '-1', 'aria-hidden': 'true',
    style: { left: b.hx + '%', top: b.hy + '%', width: b.hw + '%', height: b.hh + '%' },
    onclick: () => walkTo(b.id),
  }));
  $('hits').replaceChildren(...hits);

  const labels = B.map(b => {
    const badge = b.badge ? h('span', { class: 'badge', text: String(b.badge) }) : null;
    return h('button', {
      class: 'label' + (b.soon ? ' soon' : ''), type: 'button',
      style: { left: b.x + '%', top: b.ly + '%' },
      'aria-label': `Walk to the ${b.name}: ${b.sub}${b.badge ? ', ' + b.badge + ' need attention' : ''}${b.soon ? ', coming soon' : ''}`,
      onclick: () => walkTo(b.id),
    }, b.name, badge);
  });
  $('labels').replaceChildren(...labels);

  const navButtons = B.map(b => h('button', { type: 'button', text: b.nav, onclick: () => walkTo(b.id) }));
  $('nav-buttons').replaceChildren(...navButtons);

  $('npcs').replaceChildren(...NPCS.map(n => {
    const wrap = h('div', { class: 'npc', style: { left: n.l + '%', top: n.t + '%' } });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 40');
    svg.innerHTML = `<ellipse cx="12" cy="38" rx="9" ry="2" fill="#2a2733" opacity=".18"/><rect x="6.5" y="15" width="11" height="20" rx="5.5" fill="${n.c}"/><circle cx="12" cy="9" r="6.2" fill="#e8c9ae"/><path d="M5.8 9 a6.2 6.2 0 0 1 12.4 0 c-3 -2.5 -9.4 -2.5 -12.4 0z" fill="#5a5160"/>`;
    wrap.append(svg);
    return wrap;
  }));

  // the plain list for small screens
  $('list').replaceChildren(
    h('h1', { text: 'The valley' }),
    ...B.map(b => {
      const inner = [
        h('span', { class: 't' }, b.name, b.badge ? h('span', { class: 'badge', text: String(b.badge) }) : null),
        h('span', { class: 's', text: b.soon ? `${b.sub}. Coming in ${b.ms}.` : b.sub }),
      ];
      const cls = 'li' + (b.soon ? ' soon' : '');
      return b.href ? h('a', { class: cls, href: b.href }, inner) : h('div', { class: cls }, inner);
    }));

  /* ---------- the clock shows the real time ---------- */
  function setClock() {
    const d = new Date();
    const hr = (d.getHours() % 12) * 30 + d.getMinutes() * 0.5, mn = d.getMinutes() * 6;
    for (const [id, deg] of [['hand-h', hr], ['hand-m', mn]]) {
      const el = $(id);
      el.style.transformOrigin = '470px 482px';
      el.style.transform = `rotate(${deg}deg)`;
    }
  }
  setClock();
  setInterval(setClock, 30000);

  /* ---------- the card ---------- */
  let current = null;
  function showCard(b) {
    current = b.id;
    $('c-sub').textContent = b.sub;
    $('c-ms').textContent = b.soon ? 'Coming in ' + b.ms : b.ms;
    $('c-title').textContent = b.title;
    $('c-items').replaceChildren(...b.items.map(it => h('div', { class: 'c-row' }, h('b', { text: it.k }), h('span', { text: it.t }))));
    $('c-note').textContent = b.note;
    const a = $('c-inside');
    if (b.href) { a.href = b.href; a.textContent = b.hrefLabel; a.classList.remove('hidden'); }
    else a.classList.add('hidden');
    $('here').textContent = b.name;
    hits.forEach((el, i) => el.classList.toggle('on', B[i].id === b.id));
    labels.forEach((el, i) => el.classList.toggle('on', B[i].id === b.id));
    navButtons.forEach((el, i) => el.classList.toggle('on', B[i].id === b.id));
  }

  /* ---------- walking ---------- */
  const me = $('me'), flip = $('me-flip');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let x = POS.hall.x, target = null, dir = 1, raf = 0, last = 0;
  const keys = new Set();

  function nearest() {
    let best = B[0];
    for (const b of B) if (Math.abs(b.x - x) < Math.abs(best.x - x)) best = b;
    return best;
  }
  function draw(moving) {
    me.style.left = x + '%';
    flip.style.transform = `scaleX(${dir})`;
    me.classList.toggle('walking', moving && !reduce.matches);
    const n = nearest();
    if (n.id !== current) showCard(n);
  }
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const hold = (keys.has('left') ? -1 : 0) + (keys.has('right') ? 1 : 0);
    let dx = 0;
    if (hold) target = null;
    if (target != null) {
      const d = target - x;
      if (Math.abs(d) < 0.25) { x = target; target = null; }
      else dx = Math.sign(d) * Math.min(Math.abs(d), FAST * dt);
    } else dx = hold * WALK * dt;
    if (dx) { x = Math.min(MAX_X, Math.max(MIN_X, x + dx)); dir = dx > 0 ? 1 : -1; }
    draw(!!dx);
    raf = (dx || hold || target != null) ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function walkTo(id) { target = byId[id].x; dir = target >= x ? 1 : -1; kick(); }
  function step(d) {
    const i = B.findIndex(b => b.id === current);
    walkTo(B[Math.min(B.length - 1, Math.max(0, i + d))].id);
  }

  const KEYS = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (KEYS[e.key]) { keys.add(KEYS[e.key]); e.preventDefault(); kick(); }
    else if (e.key === 'Enter') {
      // Enter opens the building you are standing at, from the page itself or from the walking controls.
      // Sign out, the card's own link and the start button keep their normal Enter behavior.
      const inScene = !tag || tag === 'BODY' || (e.target.closest && e.target.closest('#labels, #nav-buttons, .controls'));
      const b = byId[current];
      if (inScene && b && b.href) { e.preventDefault(); location.href = b.href; }
    }
  });
  document.addEventListener('keyup', e => { if (KEYS[e.key]) keys.delete(KEYS[e.key]); });
  window.addEventListener('blur', () => keys.clear());

  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  $('start').addEventListener('click', () => walkTo('tower'));

  draw(false);
})();
