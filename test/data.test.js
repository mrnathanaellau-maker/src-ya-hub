// Tests for the hub's data rules. Run: node test/data.test.js
const assert = require('assert');
const D = require('../api/_data');

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

const hub = D.demoHub();
const byId = Object.fromEntries(hub.buildings.map(b => [b.id, b]));

test('the hub says its data is demo data', () => {
  assert.strictEqual(hub.source, 'demo');
});

test('all six buildings exist, in walking order', () => {
  assert.deepStrictEqual(hub.buildings.map(b => b.id), ['hall', 'tower', 'chapel', 'workshop', 'post', 'craft']);
});

test('only Milestone 1 buildings open; the rest are marked coming soon', () => {
  for (const b of hub.buildings) {
    if (b.ms === 'Milestone 1') { assert.strictEqual(b.soon, false, b.id); }
    else { assert.strictEqual(b.soon, true, b.id); assert.strictEqual(b.href, '', b.id); }
  }
});

test('every building a leader can open points at a real page', () => {
  const fs = require('fs'), path = require('path');
  for (const b of hub.buildings.filter(x => x.href)) {
    const page = b.href.split('?')[0].replace(/^\//, '');
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', page + '.html')), b.href);
  }
});

test('every card has a title, rows and a note', () => {
  for (const b of hub.buildings) {
    assert.ok(b.title && b.sub && b.note, b.id);
    assert.ok(b.items.length >= 2, b.id);
    for (const it of b.items) assert.ok(it.k && it.t, b.id);
  }
});

test('the Clock Tower sign counts weeks with no outline', () => {
  const missing = hub.weeks.filter(w => w.st === 'missing').length;
  assert.strictEqual(byId.tower.badge, missing);
});

test('the Workshop sign counts open to-dos', () => {
  assert.strictEqual(byId.workshop.badge, hub.todos.filter(t => t.st === 'open').length);
  assert.ok(byId.workshop.badge > 0);
});

test('every week has a timeline, a status word and a leader', () => {
  assert.strictEqual(hub.weeks.length, 4);
  for (const w of hub.weeks) {
    assert.ok(['ready', 'draft', 'missing'].includes(w.st), w.week);
    assert.ok(w.status && w.leader && w.due && w.prep, w.week);
    assert.ok(w.timeline.length >= 4, w.week);
    assert.ok(w.logistics.length === 2, w.week);
  }
});

test('timelines run in clock order', () => {
  const mins = t => { const [h, m] = t.split(':').map(Number); return (h < 7 ? h + 12 : h) * 60 + m; };
  for (const w of hub.weeks) {
    const times = w.timeline.map(x => mins(x.k));
    assert.deepStrictEqual(times, [...times].sort((a, b) => a - b), w.week);
  }
});

test('the Chapel card shows Week 1', () => {
  assert.deepStrictEqual(byId.chapel.items, hub.weeks[0].timeline);
});

test('the summary tiles add up', () => {
  const [ready, need] = hub.summary;
  const r = hub.weeks.filter(w => w.st === 'ready').length;
  assert.strictEqual(ready.big, `${r} of ${hub.weeks.length}`);
  assert.strictEqual(need.big, `${hub.weeks.length - r} weeks`);
  assert.ok(need.flag);
});

test('the summary names the soonest due outline, not the last', () => {
  const need = hub.summary[1];
  const firstNeeding = hub.weeks.find(w => w.st !== 'ready');
  assert.ok(need.sub.includes(firstNeeding.due), need.sub);
});

test('the summary wording handles one ready week and a clean month', () => {
  const one = D.summary([{ week: 'Week 1', st: 'ready', due: 'Fri Jan 1' }, { week: 'Week 2', st: 'draft', due: 'Fri Jan 8' }]);
  assert.strictEqual(one[0].sub, 'Week 1 is set.');
  assert.strictEqual(one[1].big, '1 week');
  const clean = D.summary([{ week: 'Week 1', st: 'ready', due: 'x' }]);
  assert.strictEqual(clean[1].sub, 'Everything is on track.');
  assert.ok(!clean[1].flag);
});

test('demo data holds no real-looking contact details', () => {
  const text = JSON.stringify(hub);
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(text), 'looks like an email address');
  assert.ok(!/\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/.test(text), 'looks like a phone number');
});

console.log(`\n${n} data tests passed`);
