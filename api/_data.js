// The hub's data. For Milestone 1 this is DEMO data (made-up names, tasks and dates) kept in one
// place, so the real Notion and database connections can replace it later without touching the pages.
// The wording of the mission, the four-Friday rhythm and the night timelines comes from the group's
// own Notion planning pages. Names, dates, statuses and to-dos are examples.

const MONTH = 'January 2027';

const WEEKS = [
  {
    week: 'Week 1', date: 'Fri Jan 8', name: 'Pastor teaching', topic: 'Prayer: why we pray',
    st: 'ready', leader: 'Avery', due: 'Fri Jan 1',
    timeline: [
      { k: '7:00', t: 'Start and food.' },
      { k: '7:30', t: 'Worship.' },
      { k: '7:45', t: 'Pastor\'s sermon or teaching.' },
      { k: '8:15', t: 'Reflection questions.' },
      { k: '9:00', t: 'Announcements.' },
    ],
    logistics: [{ k: 'Food', t: 'Buy with the budget.' }, { k: 'Worship', t: 'Yes, before the teaching.' }],
    prep: 'Tell the pastor the topic early and ask them to prepare reflection questions.',
  },
  {
    week: 'Week 2', date: 'Fri Jan 15', name: 'Bible study', topic: 'Prayer: how to pray, from the passage',
    st: 'ready', leader: 'Rowan', due: 'Fri Jan 8',
    timeline: [
      { k: '7:00', t: 'Start.' },
      { k: '7:15', t: 'Games and snacks.' },
      { k: '7:45', t: 'Discussion groups. Read the passage as a big group, then again in small groups, with an ice breaker.' },
      { k: '8:30', t: 'Corporate confession and prayer.' },
      { k: '9:00', t: 'Announcements.' },
    ],
    logistics: [{ k: 'Food', t: 'None.' }, { k: 'Worship', t: 'None. Games and snacks instead.' }],
    prep: 'Each discussion leader prepares questions and understands the passage well. Link verses to other parts of the Bible where it helps.',
  },
  {
    week: 'Week 3', date: 'Fri Jan 22', name: 'Variable night', topic: 'Open testimony or adult panel (pick one)',
    st: 'draft', leader: 'Avery', due: 'Fri Jan 15',
    timeline: [
      { k: '7:00', t: 'Start and food.' },
      { k: '7:30', t: 'Worship.' },
      { k: '7:45', t: 'The activity: open testimony, adult panel, discussion or mentorship day.' },
      { k: '8:45', t: 'End.' },
      { k: '9:00', t: 'Announcements.' },
    ],
    logistics: [{ k: 'Food', t: 'Home-cooked.' }, { k: 'Worship', t: 'Yes.' }],
    prep: 'Plan this night the month before. It changes the most, so it needs the most lead time.',
  },
  {
    week: 'Week 4', date: 'Fri Jan 29', name: 'Prayer and testimony', topic: 'Corporate prayer. Testimony speaker needed',
    st: 'missing', leader: 'Rowan', due: 'Fri Jan 22',
    timeline: [
      { k: '7:00', t: 'Start and everyone writes a prayer request.' },
      { k: '7:15', t: 'Games and snacks.' },
      { k: '7:45', t: 'Testimony. Everyone then picks a prayer request out of a hat.' },
      { k: '8:00', t: 'Mini prayer huddles of 3 to 4 people.' },
    ],
    logistics: [{ k: 'Food', t: 'None.' }, { k: 'Worship', t: 'None. Games and snacks instead.' }],
    prep: 'Reach out to the testimony speaker at least one week before. Bring pens and index cards.',
  },
];

const LATER = ['Fri Feb 5', 'Fri Feb 12', 'Fri Feb 19', 'Fri Feb 26'].map(date => ({ date, status: 'Not started', st: 'missing' }));

const TODOS = [
  { who: 'Avery', t: 'Book the room for Friday.', due: 'Due Wed', st: 'open' },
  { who: 'Avery', t: 'Create the sign-up form for helpers.', due: 'Due Fri', st: 'open' },
  { who: 'Jordan', t: 'Send the monthly calendar.', due: 'Due Sun', st: 'open' },
  { who: 'Rowan', t: 'Line up a testimony speaker for Jan 29.', due: 'Done', st: 'done' },
];

const STATUS_WORD = { ready: 'Ready', draft: 'Draft', missing: 'No outline' };

function weeks() { return WEEKS.map(w => ({ ...w, status: STATUS_WORD[w.st] })); }

function summary(ws = weeks(), extra = {}) {
  const ready = ws.filter(w => w.st === 'ready');
  const need = ws.filter(w => w.st !== 'ready');
  const needText = need.map(w => `${w.week} ${w.st === 'draft' ? 'is a draft' : 'has no outline'}${w.overdue ? ' and is overdue' : ''}`).join('. ');
  const firstDue = need.length ? need[0] : null; // weeks are in date order, so the first one needing work is due soonest
  const readyNums = ready.map(w => w.week.replace('Week ', ''));
  const readyText = ready.length ? `Week ${readyNums.join(', ')} ${ready.length === 1 ? 'is' : 'are'} set.` : 'None are set yet.';
  return [
    { label: 'Outlines ready', big: `${ready.length} of ${ws.length}`, sub: readyText, flag: false },
    { label: 'Needs attention', big: need.length === 1 ? '1 week' : `${need.length} weeks`, sub: need.length ? `${needText}. Next outline due ${firstDue.due}.` : 'Everything is on track.', flag: need.length > 0 },
    extra.farUnplanned === undefined
      ? { label: 'Planning day', big: 'Needs a date', sub: 'Not on the calendar yet. Bring pens, post-its and index cards.', flag: true }
      : { label: 'Next two months', big: extra.farUnplanned === 0 ? 'On track' : `${extra.farUnplanned} to plan`, sub: extra.farUnplanned === 0 ? 'Every Friday in the next two months has a plan.' : 'Fridays further out with no outline started. Plan them before they arrive.', flag: extra.farUnplanned > 0 },
  ];
}

function openTodos(ts = TODOS) { return ts.filter(t => t.st === 'open').length; }
const plural = (n, one, many) => n === 1 ? one : many;

function buildings(ws = weeks(), todos = TODOS, live = false) {
  const noOutline = ws.filter(w => w.st === 'missing').length;
  return [
    {
      id: 'hall', name: 'Town Hall', nav: 'Town Hall', sub: 'Home', ms: 'Milestone 1', title: 'What we are here for',
      items: [
        { k: 'Mission', t: 'Fostering a Christ-centered family where young adults (18-29) can be seen and known.' },
        { k: 'Vision', t: 'For Long Island to be a place where God is known.' },
        { k: 'LOVE', t: 'Vulnerability and accountability. Christ-led disciples who make disciples. Biblical teaching. Community and fellowship.' },
      ],
      note: 'Also here, soon: this Friday at a glance and who is leading it.', href: '', hrefLabel: '', badge: 0, soon: false,
    },
    {
      id: 'tower', name: 'Clock Tower', nav: 'Calendar', sub: 'Month planner', ms: 'Milestone 1', title: 'Four Fridays, one rhythm',
      items: [
        { k: 'Week 1', t: 'Pastor kicks off the topic with a teaching and reflection questions.' },
        { k: 'Week 2', t: 'Bible study. Walk through the passage, then discussion groups.' },
        { k: 'Week 3', t: 'Variable night: open testimony, adult panel, discussion or mentorship day.' },
        { k: 'Week 4', t: 'Prayer and testimony night with mini prayer huddles of 3 to 4.' },
      ],
      note: 'The number on the sign counts weeks with no outline. Leaders owe an outline one week ahead and plan two months out.',
      href: '/tower', hrefLabel: 'Go inside the tower →', badge: noOutline, soon: false,
    },
    {
      id: 'chapel', name: 'Chapel', nav: 'Night plan', sub: 'Friday night run-of-show', ms: 'Milestone 1', title: ws[0] ? `${ws[0].name}: ${ws[0].date}` : 'No Fridays planned',
      items: ws[0] ? ws[0].timeline : [{ k: '-', t: 'Add a Friday in Notion.' }, { k: '-', t: 'It will show up here.' }],
      note: 'Each week has its own timeline, food and worship plan. Open the chapel to switch weeks.',
      href: '/chapel?w=1', hrefLabel: 'Open the run-of-show →', badge: 0, soon: false,
    },
    {
      id: 'workshop', name: 'Workshop', nav: 'To-dos', sub: 'Leader to-dos', ms: 'Milestone 1', title: 'Open on the bench',
      items: todos.filter(t => t.st === 'open').slice(0, 6).map(t => ({ k: t.who, t: `${t.t} ${t.due}.` })),
      note: live ? 'From the Tasks list in Notion. The number on the sign counts what is still open.' : 'Demo tasks for now. The number on the sign counts what is still open.',
      href: '/workshop', hrefLabel: 'Open the workshop →', badge: openTodos(todos), soon: false,
    },
    {
      id: 'post', name: 'Post Office', nav: 'Requests', sub: 'Requests and messages', ms: 'Milestone 2', title: 'Live request board',
      items: [
        { k: 'What', t: 'Leaders send each other requests, like "Can someone bring food Friday?"' },
        { k: 'Live', t: 'New requests appear the moment they are sent, with a number on the sign.' },
      ],
      note: 'Coming in Milestone 2, together with seeing other leaders walk around in real time.', href: '', hrefLabel: '', badge: 0, soon: true,
    },
    {
      id: 'craft', name: 'Craft Shed', nav: 'Guests', sub: 'Guest helper area', ms: 'Milestone 2', title: 'Limited access for helpers',
      items: [
        { k: 'What', t: 'Temporary helpers, like decorators or social media volunteers, get their own code.' },
        { k: 'Sees', t: 'Only this shed and the requests sent to their crew.' },
        { k: 'Ends', t: 'Codes expire, and a leader can end one at any time.' },
      ],
      note: 'Coming in Milestone 2.', href: '', hrefLabel: '', badge: 0, soon: true,
    },
  ];
}

// Builds the whole payload from weeks, later Fridays and to-dos. Demo and Notion data both go through here.
function assemble({ source, month, ws, later, todos, extra = {} }) {
  return { source, month, buildings: buildings(ws, todos, source === 'notion'), weeks: ws, summary: summary(ws, extra), later, todos };
}

function demoHub() { return assemble({ source: 'demo', month: MONTH, ws: weeks(), later: LATER, todos: TODOS }); }

// The real hub reads Notion when it is switched on (NOTION_TOKEN is set). It never quietly falls back to demo data:
// if Notion is on and fails, the error reaches the page. With no token at all, it is the demo.
let cache = null;
async function getHub({ refresh = false, today, leaders = [] } = {}) {
  if (!process.env.NOTION_TOKEN) return demoHub();
  const Dates = require('./_dates'), Notion = require('./_notion'), Plan = require('./_plan');
  const day = today || Dates.dayKey();
  if (!refresh && cache && cache.day === day && Date.now() - cache.at < 60000) return cache.hub;
  const hub = Plan.buildHub(await Notion.loadFromNotion(day), day, leaders);
  cache = { at: Date.now(), day, hub };
  return hub;
}

module.exports = { getHub, demoHub, assemble, weeks, summary, buildings, openTodos, TODOS, WEEKS };
