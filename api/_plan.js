// Turns the rows read from Notion into what the pages show. No network in here, so it is easy to test.
const Dates = require('./_dates');
const Demo = require('./_data');

const SHOWN = 4;          // Fridays shown in the Clock Tower and Chapel
const LOOKAHEAD = 60;     // "plan two months ahead" means about 60 days
const OUTLINE_DAYS = 7;   // an outline is due a week before the Friday

// Notion's Status word -> the three states the pages know.
function stateOf(status) {
  if (status === 'Ready' || status === 'Done') return 'ready';
  if (status === 'Draft') return 'draft';
  return 'missing'; // Not started, or empty
}
const WORD = { ready: 'Ready', draft: 'Draft', missing: 'No outline' };

// The standard night for each week type comes from the group's planning notes (kept in the demo data).
const BY_TYPE = Object.fromEntries(Demo.WEEKS.map(w => [w.name, w]));
const TYPES = Object.keys(BY_TYPE);

// "7:00 | Start and food" per line -> [{k, t}]. Returns [] if no line is usable.
function parseRunOfShow(text) {
  return String(text || '').split(/\r?\n/).map(line => {
    const i = line.indexOf('|');
    if (i < 1) return null;
    const k = line.slice(0, i).trim(), t = line.slice(i + 1).trim();
    return /^\d{1,2}:\d{2}$/.test(k) && t ? { k, t } : null;
  }).filter(Boolean);
}

function leaderCheck(name, leaders) {
  return !name || leaders.map(x => x.toLowerCase()).includes(name.toLowerCase());
}

function weekFromRow(row, date, today) {
  const std = BY_TYPE[row && row.type] || null;
  const st = stateOf(row && row.status);
  const custom = row ? parseRunOfShow(row.runOfShow) : [];
  const due = Dates.addDays(date, -OUTLINE_DAYS);
  const day = Number(date.slice(8));
  const food = (row && row.food) || (std ? std.logistics[0].t.replace(/\.$/, '') : 'Not set');
  return {
    week: 'Week ' + Math.ceil(day / 7),
    date: Dates.label(date),
    name: row ? (row.type || 'Type not set') : 'Not planned yet',
    topic: row ? ([row.topic, row.passage && `(${row.passage})`].filter(Boolean).join(' ') || 'No topic yet') : 'No row in Notion for this Friday yet',
    st, status: WORD[st],
    leader: (row && row.leader) || 'Nobody yet',
    due: Dates.label(due),
    overdue: st !== 'ready' && due < today,
    timeline: custom.length ? custom : (std ? std.timeline : [{ k: '7:00', t: 'Start.' }, { k: '9:00', t: 'Announcements.' }]),
    logistics: [{ k: 'Food', t: food }, { k: 'Worship', t: row && row.worship ? 'Yes.' : 'None.' }],
    prep: (row && row.prep) || (std ? std.prep : 'Add a Week type and prep notes in Notion.'),
    url: row ? row.url : null,
  };
}

function buildHub({ fridays, tasks }, today, leaders = []) {
  const notices = [];
  const dated = fridays.filter(f => Dates.isDateKey(f.date));
  const undated = fridays.filter(f => !Dates.isDateKey(f.date));
  for (const f of undated) notices.push(`The row "${f.name || 'Untitled'}" in Notion has no date, so the hub is ignoring it.`);

  const byDate = new Map();
  for (const f of dated) {
    if (byDate.has(f.date)) notices.push(`Two rows in Notion share ${Dates.label(f.date)}. The hub is using the first one.`);
    else byDate.set(f.date, f);
  }
  for (const f of dated) if (Dates.weekday(f.date) !== 5 && f.date >= today) notices.push(`"${f.name}" (${f.date}) is not on a Friday, so the hub is ignoring it.`);

  const end = Dates.addDays(today, LOOKAHEAD);
  const slots = Dates.fridaysBetween(today, end).map(d => ({ d, row: byDate.get(d) || null }));
  const active = slots.filter(s => !(s.row && s.row.type === 'No meeting'));

  const ws = active.slice(0, SHOWN).map(s => weekFromRow(s.row, s.d, today));
  // Everything past the first four Fridays, in date order. "No meeting" Fridays are listed here too.
  const laterSlots = slots.filter(s => (s.row && s.row.type === 'No meeting') || active.indexOf(s) >= SHOWN);
  const later = laterSlots.map(s => {
    if (s.row && s.row.type === 'No meeting') return { date: Dates.label(s.d), status: 'No meeting', st: 'off' };
    const st = stateOf(s.row && s.row.status);
    return { date: Dates.label(s.d), status: s.row ? WORD[st] : 'No row yet', st };
  });

  for (const f of dated) {
    if (f.type && !TYPES.concat('No meeting').includes(f.type)) notices.push(`${Dates.label(f.date)} has an unknown Week type "${f.type}".`);
  }
  const names = [...new Set([...dated.map(f => f.leader), ...tasks.map(t => t.owner)].filter(Boolean))];
  for (const n of names) if (!leaderCheck(n, leaders)) notices.push(`"${n}" is written in Notion but is not in the hub's leader list, so no one can sign in as them.`);

  // Fridays beyond the four shown, with no row or "Not started": the "plan two months ahead" warning.
  const farUnplanned = active.slice(SHOWN).filter(s => stateOf(s.row && s.row.status) === 'missing').length;

  const todos = tasks.filter(t => t.title).map(t => ({
    id: t.id,
    who: t.owner || 'Unassigned', t: t.title,
    due: t.due && Dates.isDateKey(t.due) ? 'Due ' + Dates.label(t.due) : 'No due date',
    st: t.status === 'Done' ? 'done' : 'open',
  }));

  const hub = Demo.assemble({ source: 'notion', month: monthName(active.length ? active[0].d : today), ws, later, todos, extra: { farUnplanned } });
  hub.notices = notices;
  return hub;
}

function monthName(k) {
  return new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

module.exports = { buildHub, parseRunOfShow, stateOf, SHOWN, LOOKAHEAD };
