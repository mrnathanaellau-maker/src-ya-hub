(async function () {
  const { h, pill, load, showError } = window.Hub;
  const app = document.getElementById('app');
  try {
    const d = await load();
    const tiles = d.summary.map((s, i) => h('div', { class: 'card tile' },
      h('span', { class: 'label', text: s.label }),
      h('span', { class: 'big' + (i === 2 ? ' small' : ''), text: s.big }),
      h('span', { class: 'sub', text: s.sub })));

    const weeks = d.weeks.map((w, i) => h('a', { class: 'card week', href: '/chapel?w=' + (i + 1), 'aria-label': `${w.week}, ${w.date}, ${w.name}, ${w.status}. Open the run-of-show.` },
      h('span', { class: 'top' }, h('span', { class: 'wk', text: w.week }), h('span', { text: w.date })),
      h('span', { class: 'name', text: w.name }),
      h('span', { class: 'topic', text: w.topic }),
      pill(w.st, w.status),
      h('span', { class: 'meta', text: `Leading: ${w.leader} · outline due ${w.due}${w.overdue ? ' (overdue)' : ''}` })));

    const later = d.later.map(x => h('div', { class: 'dashed' }, h('span', { text: x.date }), h('span', { text: x.status })));
    const notices = (d.notices || []).map(n => h('p', { class: 'demo-note', text: 'Needs fixing in Notion: ' + n }));

    app.replaceChildren(
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '24px' } },
        h('header', {}, h('h1', { text: 'Four Fridays, one rhythm' }),
          h('p', { class: 'lede', text: `${d.month}. Every Friday needs an outline a week ahead, and the next two months should be planned before they arrive.` }),
          d.source === 'demo' ? h('p', { class: 'demo-note', text: 'Demo data: the names, dates and statuses are examples.' }) : null),
        ...notices,
        h('section', { class: 'row', 'aria-label': 'Summary' }, tiles),
        h('section', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
          h('h2', { text: 'Pick a week to open its run-of-show' }),
          h('div', { class: 'row' }, weeks)),
        h('section', { style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
          h('h2', { text: 'Next two months' }),
          h('p', { class: 'lede', style: { fontSize: '15px', margin: 0 }, text: 'Fridays further out. Anything not started shows here so leaders are never planning a week ahead in a rush.' }),
          h('div', { class: 'row', style: { gap: '12px' } }, later))));
  } catch (err) { if (err.message !== 'Signed out') showError(app, err); }
})();
