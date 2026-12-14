(async function () {
  const { h, pill, load, showError } = window.Hub;
  const app = document.getElementById('app');
  try {
    const d = await load();
    const open = d.todos.filter(t => t.st === 'open');
    const done = d.todos.filter(t => t.st === 'done');
    const row = t => h('div', { class: 'todo' },
      h('span', { class: 'who', text: t.who }),
      h('span', {}, t.t, h('span', { class: 'due', text: t.due })),
      pill(t.st, t.st === 'open' ? 'Open' : 'Done'));
    const list = (title, items, empty) => h('section', { class: 'card', 'aria-label': title },
      h('h2', { text: `${title} (${items.length})` }),
      items.length ? h('div', {}, items.map(row)) : h('p', { class: 'demo-note', text: empty }));

    app.replaceChildren(
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '24px' } },
        h('header', {}, h('h1', { text: 'On the bench' }),
          h('p', { class: 'lede', text: 'What each leader has picked up for the coming Fridays.' }),
          d.source === 'demo' ? h('p', { class: 'demo-note', text: 'Demo data: these tasks are examples and cannot be checked off yet. Live to-dos arrive in the next milestone.' }) : null),
        list('Still open', open, 'Nothing open. The bench is clear.'),
        list('Done', done, 'Nothing finished yet.')));
  } catch (err) { if (err.message !== 'Signed out') showError(app, err); }
})();
