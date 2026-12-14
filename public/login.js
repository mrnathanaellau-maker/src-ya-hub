(function () {
  const { api, h } = window.Hub;
  const $ = id => document.getElementById(id);
  let token = null;

  function fail(el, msg) { el.textContent = msg; el.classList.remove('hidden'); }

  // Already signed in? Skip straight to the valley.
  fetch('/api/hub', { credentials: 'same-origin' }).then(r => { if (r.ok) location.replace('/'); }).catch(() => {});

  $('step1').addEventListener('submit', async e => {
    e.preventDefault();
    $('err1').classList.add('hidden');
    const btn = $('go1');
    btn.disabled = true;
    try {
      const j = await api('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: $('passcode').value }) });
      token = j.token;
      $('name').replaceChildren(...j.names.map(n => h('option', { value: n, text: n })));
      $('passcode').value = '';
      $('step1').classList.add('hidden');
      $('step2').classList.remove('hidden');
      $('name').focus();
    } catch (err) {
      fail($('err1'), err.message);
      $('passcode').select();
    } finally { btn.disabled = false; }
  });

  $('step2').addEventListener('submit', async e => {
    e.preventDefault();
    $('err2').classList.add('hidden');
    const btn = $('go2');
    btn.disabled = true;
    try {
      await api('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, name: $('name').value }) });
      location.href = '/';
    } catch (err) {
      fail($('err2'), err.message);
      btn.disabled = false;
    }
  });
})();
