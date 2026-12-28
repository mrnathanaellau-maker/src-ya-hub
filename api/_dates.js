// Date helpers. Days are written "YYYY-MM-DD" and always counted in New York time,
// so "today" means the same thing for every leader no matter where the server runs.
const TZ = 'America/New_York';
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dayKey(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
const parse = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fmt = ms => new Date(ms).toISOString().slice(0, 10);

// True only for real calendar days written as YYYY-MM-DD (rejects "2027-02-30").
function isDateKey(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fmt(parse(s)) === s;
}
function addDays(k, n) { return fmt(parse(k) + n * 864e5); }
function daysBetween(a, b) { return Math.round((parse(b) - parse(a)) / 864e5); }
function weekday(k) { return new Date(parse(k)).getUTCDay(); }
function label(k) { const d = new Date(parse(k)); return `${DOW[d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; }
function short(k) { const d = new Date(parse(k)); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; }

// Every Friday from `from` to `to`, both included.
function fridaysBetween(from, to) {
  const out = [];
  let k = addDays(from, (5 - weekday(from) + 7) % 7);
  while (k <= to) { out.push(k); k = addDays(k, 7); }
  return out;
}

module.exports = { TZ, dayKey, isDateKey, addDays, daysBetween, weekday, label, short, fridaysBetween };
