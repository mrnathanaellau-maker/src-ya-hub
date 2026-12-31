// Talks to Notion. Reading only for now. Written the same way as the Practice Hub's Notion code.
const NOTION_VERSION = '2022-06-28';
const MAX_ROWS = 500; // a safety stop, far more than this group will ever have

async function notion(path, method = 'GET', payload, tries = 0) {
  const token = (process.env.NOTION_TOKEN || '').trim();
  if (!token) throw new Error('NOTION_TOKEN is not set.');
  // A real Notion secret is plain letters and numbers. Dots or other symbols mean the hidden "••••" was copied by mistake.
  if (/[^\x21-\x7E]/.test(token)) throw new Error('NOTION_TOKEN in Vercel is not a real Notion secret (it has symbols such as dots in it). In Notion, click Show on the secret, use the Copy button, and paste it into Vercel again.');
  const r = await fetch('https://api.notion.com/v1' + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  // Asked too fast, or Notion hiccuped: wait as long as it says (up to 5 seconds) and ask again, three times at most.
  if ((r.status === 429 || r.status >= 500) && tries < 3) {
    const ra = Number(r.headers.get('retry-after'));
    const wait = Number.isFinite(ra) ? Math.min(ra, 5) : 1;
    await new Promise(go => setTimeout(go, wait * 1000));
    return notion(path, method, payload, tries + 1);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const hint = r.status === 404 || r.status === 403
      ? ' Make sure the "SRC YA Hub" connection is added to the "SRC College Group Planning Page" in Notion.' : '';
    throw new Error((j.message || 'Notion returned an error ' + r.status) + hint);
  }
  return j;
}

async function queryAll(db, extra = {}) {
  const out = [];
  let cursor = null;
  do {
    const j = await notion(`/databases/${db}/query`, 'POST', { page_size: 100, ...extra, ...(cursor ? { start_cursor: cursor } : {}) });
    out.push(...j.results);
    cursor = j.has_more ? j.next_cursor : null;
  } while (cursor && out.length < MAX_ROWS);
  return out;
}

/* ---------- reading one Notion property ---------- */
const rd = {
  title: p => ((p && p.title) || []).map(t => t.plain_text).join('').trim(),
  text: p => ((p && p.rich_text) || []).map(t => t.plain_text).join('').trim(),
  select: p => (p && p.select && p.select.name) || null,
  date: p => (p && p.date && p.date.start ? String(p.date.start).slice(0, 10) : null),
  checkbox: p => !!(p && p.checkbox),
};

// One page in the "Hub: Fridays" database -> a plain row. The property names must match Notion exactly.
function fridayFromPage(p) {
  const pr = p.properties || {};
  return {
    id: p.id, url: p.url || null,
    name: rd.title(pr['Name']), date: rd.date(pr['Date']), type: rd.select(pr['Week type']), status: rd.select(pr['Status']),
    leader: rd.text(pr['Leader']), topic: rd.text(pr['Topic']), passage: rd.text(pr['Passage']), speaker: rd.text(pr['Speaker']),
    food: rd.select(pr['Food']), worship: rd.checkbox(pr['Worship']), runOfShow: rd.text(pr['Run of show']), prep: rd.text(pr['Prep notes']),
  };
}
// One page in the "Hub: Tasks" database -> a plain row.
function taskFromPage(p) {
  const pr = p.properties || {};
  return { id: p.id, url: p.url || null, title: rd.title(pr['Task']), owner: rd.text(pr['Owner']), due: rd.date(pr['Due']), status: rd.select(pr['Status']) };
}

function settings(env = process.env) {
  const need = ['NOTION_TOKEN', 'NOTION_FRIDAYS_DB', 'NOTION_TASKS_DB'].filter(k => !env[k]);
  if (need.length) throw new Error('Notion is switched on but these settings are missing on Vercel: ' + need.join(', ') + '.');
  return { fridays: env.NOTION_FRIDAYS_DB, tasks: env.NOTION_TASKS_DB };
}

// Reads both databases. Fridays: only from `today` onward, plus any row with no date (so it can be flagged).
async function loadFromNotion(today) {
  const db = settings();
  const [fr, tk] = await Promise.all([
    queryAll(db.fridays, {
      filter: { or: [{ property: 'Date', date: { is_empty: true } }, { property: 'Date', date: { on_or_after: today } }] },
      sorts: [{ property: 'Date', direction: 'ascending' }],
    }),
    queryAll(db.tasks),
  ]);
  return { fridays: fr.map(fridayFromPage), tasks: tk.map(taskFromPage) };
}

module.exports = { notion, queryAll, rd, fridayFromPage, taskFromPage, settings, loadFromNotion };
