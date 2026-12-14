// Small helpers shared by every page. All leader information arrives through /api/hub,
// which needs a sign-in, and is drawn with textContent so nothing in the data can run as code.
(function () {
  async function api(path, opts) {
    const r = await fetch(path, { credentials: 'same-origin', ...opts });
    if (r.status === 401 && path.startsWith('/api/hub')) { location.href = '/login'; throw new Error('Signed out'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  }

  // h('div', { class: 'card', text: 'Hi' }, child, child)
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return e;
  }

  const SVG = {
    ready: '<circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 10.4 L9 13.2 L14.2 7.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    draft: '<path d="M3 17 L4 13 L13.5 3.5 L16.5 6.5 L7 16Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    missing: '<path d="M10 2.5 L18.5 17 H1.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 8 V12 M10 14.2 V14.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    open: '<circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/>',
    done: '<circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 10.4 L9 13.2 L14.2 7.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  // An icon plus a word, so status never depends on color alone. The icon markup is fixed here, not from data.
  function pill(kind, word) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = SVG[kind] || '';
    return h('span', { class: 'pill ' + kind }, svg, word);
  }

  function wireTopbar(me) {
    const who = document.getElementById('who');
    if (who && me) who.textContent = 'Signed in as ' + me.name;
    const out = document.getElementById('logout');
    if (out) out.addEventListener('click', async () => {
      try { await api('/api/logout', { method: 'POST' }); } catch (e) { /* leaving anyway */ }
      location.href = '/login';
    });
  }

  async function load() {
    const data = await api('/api/hub');
    wireTopbar(data.me);
    return data;
  }

  function showError(where, err) {
    where.replaceChildren(h('p', { class: 'error', role: 'alert', text: err.message || 'Something went wrong.' }));
  }

  window.Hub = { api, h, pill, load, wireTopbar, showError };
})();
