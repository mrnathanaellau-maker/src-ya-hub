// Tests for the Notion rules, run on made-up sample rows (no network). Run: node test/plan.test.js
const assert = require('assert');
const P = require('../api/_plan');
const N = require('../api/_notion');
const Dt = require('../api/_dates');

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

const fri = (date, o = {}) => ({ id: 'x' + date, url: 'u', name: 'Row ' + date, date, type: 'Bible study', status: 'Not started', leader: '', topic: '', passage: '', speaker: '', food: null, worship: false, runOfShow: '', prep: '', ...o });
const TODAY = '2027-01-04'; // a Monday
const LEADERS = ['Avery', 'Rowan', 'Jordan'];
const build = (fridays, tasks = []) => P.buildHub({ fridays, tasks }, TODAY, LEADERS);

test('date helpers: real Fridays, weekday, validity', () => {
  assert.deepStrictEqual(Dt.fridaysBetween('2027-01-04', '2027-01-29'), ['2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29']);
  assert.strictEqual(Dt.weekday('2027-01-08'), 5);
  assert.ok(!Dt.isDateKey('2027-02-30') && !Dt.isDateKey('Jan 8') && Dt.isDateKey('2027-02-28'));
  assert.strictEqual(Dt.addDays('2027-01-01', -1), '2026-12-31');
  assert.strictEqual(Dt.label('2027-01-08'), 'Fri Jan 8');
});

test('Notion pages map to plain rows by property name', () => {
  const page = { id: 'p1', url: 'https://x', properties: {
    Name: { title: [{ plain_text: 'Fri Jan 8' }] }, Date: { date: { start: '2027-01-08' } },
    'Week type': { select: { name: 'Pastor teaching' } }, Status: { select: { name: 'Ready' } },
    Leader: { rich_text: [{ plain_text: 'Av' }, { plain_text: 'ery' }] }, Worship: { checkbox: true }, Food: { select: null } } };
  const r = N.fridayFromPage(page);
  assert.deepStrictEqual([r.name, r.date, r.type, r.status, r.leader, r.worship, r.food], ['Fri Jan 8', '2027-01-08', 'Pastor teaching', 'Ready', 'Avery', true, null]);
  assert.strictEqual(N.fridayFromPage({ id: 'e', properties: {} }).date, null);
  const t = N.taskFromPage({ id: 't', properties: { Task: { title: [{ plain_text: 'Book room' }] }, Owner: { rich_text: [] }, Due: { date: { start: '2027-01-06T10:00:00Z' } }, Status: { select: { name: 'Open' } } } });
  assert.deepStrictEqual([t.title, t.owner, t.due, t.status], ['Book room', '', '2027-01-06', 'Open']);
});

test('settings complain, by name, about missing Notion settings', () => {
  assert.throws(() => N.settings({ NOTION_TOKEN: 'x' }), /NOTION_FRIDAYS_DB, NOTION_TASKS_DB/);
});

test('a token made of hidden dots gets a plain-English error before any network call', async () => {
  const keep = process.env.NOTION_TOKEN;
  process.env.NOTION_TOKEN = '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';
  await N.notion('/users/me').then(() => assert.fail('should have thrown'), e => assert.ok(/not a real Notion secret/.test(e.message)));
  if (keep === undefined) delete process.env.NOTION_TOKEN; else process.env.NOTION_TOKEN = keep;
});

test('shows the next four real Fridays, filling gaps with "Not planned yet"', () => {
  const hub = build([fri('2027-01-08', { status: 'Ready' }), fri('2027-01-22', { status: 'Draft' })]);
  assert.deepStrictEqual(hub.weeks.map(w => w.date), ['Fri Jan 8', 'Fri Jan 15', 'Fri Jan 22', 'Fri Jan 29']);
  assert.deepStrictEqual(hub.weeks.map(w => w.st), ['ready', 'missing', 'draft', 'missing']);
  assert.strictEqual(hub.weeks[1].name, 'Not planned yet');
  assert.strictEqual(hub.source, 'notion');
});

test('the outline is due exactly 7 days before, and overdue only if not ready', () => {
  const on = (day, rows) => P.buildHub({ fridays: rows, tasks: [] }, day, LEADERS);
  // Monday Jan 18: Friday Jan 22's outline was due Fri Jan 15, which has passed.
  const late = on('2027-01-18', [fri('2027-01-22')]);
  assert.strictEqual(late.weeks[0].due, 'Fri Jan 15');
  assert.strictEqual(late.weeks[0].overdue, true);
  assert.ok(late.summary[1].sub.includes('overdue'));
  assert.strictEqual(on('2027-01-18', [fri('2027-01-22', { status: 'Ready' })]).weeks[0].overdue, false);
  // The due day itself is not yet overdue.
  assert.strictEqual(on('2027-01-15', [fri('2027-01-22')]).weeks.find(w => w.date === 'Fri Jan 22').overdue, false);
});

test('the Clock Tower sign counts Fridays with no outline', () => {
  const hub = build([fri('2027-01-08', { status: 'Ready' }), fri('2027-01-15', { status: 'Done' })]);
  assert.strictEqual(hub.buildings.find(b => b.id === 'tower').badge, 2);
});

test('the two-month warning counts unplanned Fridays beyond the first four', () => {
  const rows = ['2027-01-08', '2027-01-15', '2027-01-22', '2027-01-29', '2027-02-05'].map(d => fri(d, { status: 'Ready' }));
  const hub = build(rows);
  const tile = hub.summary[2];
  assert.strictEqual(tile.label, 'Next two months');
  assert.ok(tile.flag, 'Feb 12 to Mar 5 have no rows');
  assert.strictEqual(hub.later.length, hub.later.filter(l => l.date).length);
  assert.strictEqual(hub.later[0].status, 'Ready'); // Feb 5
  assert.strictEqual(hub.later[1].status, 'No row yet');
});

test('"No meeting" Fridays are skipped, not counted as missing', () => {
  const hub = build([fri('2027-01-08', { type: 'No meeting' }), fri('2027-01-15', { status: 'Ready' })]);
  assert.ok(!hub.weeks.some(w => w.date === 'Fri Jan 8'));
  assert.strictEqual(hub.weeks[0].date, 'Fri Jan 15');
  assert.ok(hub.later.some(l => l.date === 'Fri Jan 8' && l.status === 'No meeting'));
});

test('rows missing a date, duplicates, non-Fridays and unknown names produce notices, not crashes', () => {
  const hub = build([fri(null, { name: 'Undated' }), fri('2027-01-08', { leader: 'Zed' }), fri('2027-01-08'), fri('2027-01-09'), fri('2027-01-15', { type: 'Karaoke' })],
    [{ id: 't', title: 'x', owner: 'Quinn', due: null, status: 'Open' }]);
  const text = hub.notices.join('\n');
  assert.ok(/Undated.*no date/.test(text) && /share Fri Jan 8/.test(text) && /not on a Friday/.test(text) && /Karaoke/.test(text));
  assert.ok(/"Zed"/.test(text) && /"Quinn"/.test(text));
});

test('leader names match without caring about capital letters', () => {
  const hub = build([fri('2027-01-08', { leader: 'avery' })]);
  assert.ok(!hub.notices.some(x => /avery/i.test(x)));
});

test('run of show: custom lines win, bad lines are ignored, blank uses the standard night', () => {
  assert.deepStrictEqual(P.parseRunOfShow('7:00 | Start\nnonsense\n8:15|Games\n 9:00 | '), [{ k: '7:00', t: 'Start' }, { k: '8:15', t: 'Games' }]);
  const hub = build([fri('2027-01-08', { runOfShow: '7:00 | Custom' }), fri('2027-01-15', { type: 'Bible study' })]);
  assert.deepStrictEqual(hub.weeks[0].timeline, [{ k: '7:00', t: 'Custom' }]);
  assert.ok(hub.weeks[1].timeline.length >= 4);
});

test('tasks map to to-dos; the Workshop sign counts open ones', () => {
  const hub = build([], [
    { id: 'a', title: 'Book room', owner: 'Avery', due: '2027-01-06', status: 'Open' },
    { id: 'b', title: 'Old', owner: '', due: null, status: 'Done' },
    { id: 'c', title: '', owner: 'x', due: null, status: 'Open' }]);
  assert.strictEqual(hub.todos.length, 2);
  assert.deepStrictEqual(hub.todos[0], { id: 'a', who: 'Avery', t: 'Book room', due: 'Due Wed Jan 6', st: 'open' });
  assert.strictEqual(hub.todos[1].who, 'Unassigned');
  assert.strictEqual(hub.buildings.find(b => b.id === 'workshop').badge, 1);
});

test('an empty Notion still gives a working hub', () => {
  const hub = build([]);
  assert.strictEqual(hub.weeks.length, 4);
  assert.ok(hub.weeks.every(w => w.st === 'missing'));
  assert.deepStrictEqual(hub.buildings.map(b => b.id), ['hall', 'tower', 'chapel', 'workshop', 'post', 'craft']);
});

test('getHub is demo with no token, and fails loudly (never demo) when Notion is on but broken', async () => {
  const D = require('../api/_data');
  const keep = { ...process.env };
  delete process.env.NOTION_TOKEN;
  D.getHub().then(h => assert.strictEqual(h.source, 'demo'));
  process.env.NOTION_TOKEN = 'x'; delete process.env.NOTION_FRIDAYS_DB; delete process.env.NOTION_TASKS_DB;
  D.getHub({ refresh: true }).then(() => assert.fail('should have thrown'), e => { assert.ok(/NOTION_FRIDAYS_DB/.test(e.message)); Object.assign(process.env, keep); delete process.env.NOTION_TOKEN; });
});

console.log(`\n${n} plan tests passed`);
