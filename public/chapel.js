(async function () {
  const { h, pill, load, showError } = window.Hub;
  const app = document.getElementById('app');
  try {
    const d = await load();
    const asked = parseInt(new URLSearchParams(location.search).get('w'), 10);
    const idx = Number.isInteger(asked) && asked >= 1 && asked <= d.weeks.length ? asked - 1 : 0;
    const w = d.weeks[idx];

    const tabs = d.weeks.map((x, i) => h('a', { href: '/chapel?w=' + (i + 1), 'aria-current': i === idx ? 'page' : null, text: `${x.week} · ${x.date}` }));
    const kv = (rows, cls) => rows.map(r => h('div', { class: 'kv' + (cls ? ' ' + cls : '') }, h('b', { text: r.k }), h('span', { text: r.t })));

    app.replaceChildren(
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '24px' } },
        h('header', {},
          h('h1', { text: `${w.name}: the night` }),
          h('p', { class: 'lede', text: `${w.week} · ${w.date}. ${w.topic}.` }),
          d.source === 'demo' ? h('p', { class: 'demo-note', text: 'Demo data: the dates, topics and statuses are examples. The timelines follow the group\'s planning notes.' }) : null),
        h('nav', { class: 'tabs', 'aria-label': 'Choose a Friday' }, tabs),
        h('div', { class: 'row', style: { alignItems: 'flex-start' } },
          h('section', { class: 'card', style: { flex: '1.4 1 420px', padding: '24px 26px' }, 'aria-label': 'Timeline' },
            h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
              h('h2', { text: 'Timeline' }), pill(w.st, w.status)),
            h('div', { class: 'rows' }, kv(w.timeline))),
          h('div', { style: { flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '16px' } },
            h('section', { class: 'card', 'aria-label': 'Food and worship' }, h('h3', { text: 'Food and worship' }), kv(w.logistics, 'small')),
            h('section', { class: 'card', 'aria-label': 'Before the night' }, h('h3', { text: 'Before the night' }),
              h('p', { style: { margin: 0, fontSize: '15px', lineHeight: 1.5, color: 'var(--ink2)' }, text: w.prep }),
              h('p', { class: 'demo-note', style: { margin: 0 }, text: `Leading: ${w.leader} · outline due ${w.due}` }))))));
  } catch (err) { if (err.message !== 'Signed out') showError(app, err); }
})();
