// bench.js - automated checks for <nadipaar-departures>. Do not edit; the reviewer runs this exact file.
// Each check mounts widgets in #stage, inspects them, then removes them.
(async function () {
  'use strict';
  var B = window.__bench;
  var stage = document.getElementById('stage');
  var summary = document.getElementById('summary');
  var results = [];
  var TAG = 'nadipaar-departures';
  var NOW = '2027-01-15T07:42:00+05:30';

  var sleep = function (ms) { return new Promise(function (r) { B.orig.setTimeout(r, ms); }); };
  var text = function (node) { return node ? node.textContent.replace(/\s+/g, ' ') : ''; };
  var defined = function () { return !!customElements.get(TAG); };
  var rowsOf = function (el) { return el.shadowRoot ? Array.prototype.slice.call(el.shadowRoot.querySelectorAll('[part~="row"]')) : []; };
  var part = function (el, name) { return el.shadowRoot ? el.shadowRoot.querySelector('[part~="' + name + '"]') : null; };
  var activeTimers = function () { return B.intervals.size + B.timeouts.size; };

  var expected, strings;
  try {
    expected = await (await B.orig.fetch('expected.json', { cache: 'no-store' })).json();
    strings = await (await B.orig.fetch('../spec/strings.json', { cache: 'no-store' })).json();
  } catch (e) {
    summary.dataset.result = 'fail';
    summary.textContent = 'Could not load bench/expected.json or spec/strings.json. Serve the folder over http and keep the kit folders unchanged.';
    return;
  }
  var S = expected.scenarios;

  function mount(attrs, parent) {
    var el = document.createElement(TAG);
    Object.keys(attrs).forEach(function (k) {
      if (attrs[k] !== undefined && attrs[k] !== null) el.setAttribute(k, attrs[k]);
    });
    (parent || stage).appendChild(el);
    return el;
  }

  async function settle(el, timeout) {
    var start = performance.now();
    var end = start + (timeout || 5000);
    while (performance.now() < end) {
      var s = el.getAttribute('state');
      if (s && s !== 'loading') { await sleep(80); return el.getAttribute('state'); }
      if (s === null && performance.now() - start > 1500) return null; // never set a state: not implemented
      await sleep(40);
    }
    return el.getAttribute('state');
  }

  async function until(fn, timeout) {
    var end = performance.now() + (timeout || 3000);
    while (performance.now() < end) {
      try { if (fn()) return true; } catch (e) { /* keep waiting */ }
      await sleep(50);
    }
    return false;
  }

  function attrsFor(sc) { return { src: sc.src, now: sc.now, limit: sc.limit, labels: sc.labels }; }

  // Mount, wait for a final state, and report early if the widget is not built yet.
  async function mountSettled(attrs, parent) {
    var el = mount(attrs, parent);
    // connectedCallback runs as soon as the element is added, so a missing shadow root will not appear later.
    if (!el.shadowRoot) return { el: el, state: el.getAttribute('state'), problem: 'no open shadowRoot (use attachShadow({ mode: "open" }))' };
    var st = await settle(el);
    var problem = null;
    if (!el.shadowRoot) problem = 'no open shadowRoot (use attachShadow({ mode: "open" }))';
    else if (st === null) problem = 'the widget never set its "state" attribute';
    return { el: el, state: st, problem: problem };
  }

  async function scenario(id, extra) {
    var sc = S[id];
    var m = await mountSettled(attrsFor(sc));
    if (m.problem) return m.problem;
    var el = m.el;
    var st = m.state;
    if (st !== sc.state) return 'state: expected "' + sc.state + '", got "' + st + '"';
    var rows = rowsOf(el);
    var trips = rows.map(function (r) { return r.dataset.trip; });
    if (JSON.stringify(trips) !== JSON.stringify(sc.trips)) {
      return 'rows in order (data-trip): expected ' + JSON.stringify(sc.trips) + ', got ' + JSON.stringify(trips);
    }
    for (var i = 0; i < rows.length; i += 1) {
      var r = rows[i];
      var t = r.dataset.trip;
      if (r.dataset.status !== sc.statuses[t]) return t + ': data-status expected "' + sc.statuses[t] + '", got "' + r.dataset.status + '"';
      if (!r.querySelector('time[datetime]')) return t + ': no <time datetime="..."> in the row';
      var rt = text(r);
      var frags = sc.row_fragments[t];
      for (var k = 0; k < frags.length; k += 1) {
        if (rt.indexOf(frags[k]) === -1) return t + ': row text should include "' + frags[k] + '". Row text: "' + rt.trim().slice(0, 160) + '"';
      }
    }
    if (sc.message_fragments.length) {
      var m = part(el, 'message');
      if (!m) return 'no element with part="message"';
      for (var j = 0; j < sc.message_fragments.length; j += 1) {
        if (text(m).indexOf(sc.message_fragments[j]) === -1) return 'message should include "' + sc.message_fragments[j] + '", got "' + text(m).trim() + '"';
      }
    }
    if (sc.jetty) {
      var h = part(el, 'header');
      if (!h) return 'no element with part="header"';
      if (text(h).indexOf(sc.jetty) === -1) return 'header should include "' + sc.jetty + '", got "' + text(h).trim() + '"';
    }
    return extra ? extra(el) : null;
  }

  var TOTAL = 27;
  async function check(name, fn, needsElement) {
    var problem;
    summary.textContent = 'Running check ' + (results.length + 1) + ' of ' + TOTAL + '...';
    if (needsElement !== false && !defined()) {
      problem = 'the <nadipaar-departures> element is not defined, so this check could not run';
    } else {
      try { problem = await fn(); } catch (e) { problem = 'threw: ' + (e && e.message ? e.message : e); }
    }
    results.push({ name: name, pass: !problem, detail: problem || '' });
    stage.textContent = '';
    await sleep(30);
  }

  // ---------------------------------------------------------------- checks
  await check('C01 The element <nadipaar-departures> is defined', function () {
    return defined() ? null : 'customElements.get("nadipaar-departures") is undefined. Is ../nadipaar-departures.js there and free of errors?';
  }, false);

  await check('C02 It uses an open Shadow DOM', async function () {
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    return m.el.shadowRoot && m.el.shadowRoot.mode === 'open' ? null : 'element.shadowRoot is null (use attachShadow({ mode: "open" }))';
  });

  await check('C03 Bhuvanghat, limit 5: filtered, sorted, labelled (W6, W7)', function () { return scenario('bhg_limit5'); });
  await check('C04 Bhuvanghat, limit 8: sorted by expected time; delayed, boarding, cancelled', function () { return scenario('bhg_limit8'); });
  await check('C05 labels="short": short labels and jetty name', function () { return scenario('bhg_short'); });
  await check('C06 limit="50" is clamped to 10 rows', function () { return scenario('bhg_limit50'); });
  await check('C07 limit="abc" falls back to 5 rows', function () { return scenario('bhg_limit_abc'); });
  await check('C08 Stale feed: state "stale", rows kept, last update shown', function () { return scenario('mjt_stale'); });
  await check('C09 Nothing left today: state "empty" with first boat tomorrow', function () { return scenario('chc_empty'); });
  await check('C10 Schema version 2: UTC shown as IST, departed hidden', function () { return scenario('ktg_v2'); });
  await check('C11 Broken JSON: state "error"', function () { return scenario('ppt_broken'); });
  await check('C12 Missing feed (404): state "error"', function () { return scenario('missing'); });
  await check('C13 Unsupported schema version 3: state "error"', function () { return scenario('ssc_v3'); });

  await check('C14 Feed text is shown as text, never run as HTML (W11)', function () {
    return scenario('nyb_xss', async function (el) {
      await sleep(600);
      if (el.shadowRoot.querySelector('img')) return 'an <img> from the feed was created inside the widget';
      if (window.__nadipaarXss) return 'code from the feed ran (window.__nadipaarXss is set)';
      var alert = part(el, 'alert');
      if (!alert || text(alert).indexOf('<img') === -1) return 'the alert should show the text "<img ..." literally';
      return null;
    });
  });

  await check('C15 Inherited host CSS does not change the rows (W3)', async function () {
    var box = document.createElement('div');
    box.className = 'hostile';
    stage.appendChild(box);
    var m = await mountSettled(attrsFor(S.bhg_limit5), box);
    if (m.problem) return m.problem;
    var el = m.el;
    var row = rowsOf(el)[0];
    if (!row) return 'no rows rendered';
    var cs = getComputedStyle(row);
    if (cs.color === 'rgb(255, 0, 0)') return 'row text colour comes from the host page (red)';
    if (cs.fontSize === '30px') return 'row font-size comes from the host page (30px)';
    if (cs.whiteSpace === 'nowrap') return 'white-space: nowrap comes from the host page';
    var h = part(el, 'header');
    if (h && getComputedStyle(h).fontFamily.indexOf('Courier') !== -1) return 'header font-family comes from the host page';
    return null;
  });

  await check('C16 The widget adds no global styles and does not restyle the host page', async function () {
    mount(attrsFor(S.bhg_limit5));
    mount(attrsFor(S.ktg_v2));
    await sleep(800);
    var now = document.head.querySelectorAll('style, link[rel="stylesheet"]').length;
    if (now !== B.headSheets) return 'stylesheets in <head> changed from ' + B.headSheets + ' to ' + now;
    if (document.adoptedStyleSheets && document.adoptedStyleSheets.length) return 'document.adoptedStyleSheets is not empty';
    var c = getComputedStyle(document.getElementById('probe')).color;
    if (c !== 'rgb(1, 2, 3)') return 'the host paragraph with class "status" changed colour to ' + c;
    return null;
  });

  await check('C17 Theming: --nadipaar-accent sets the header background (W4)', async function () {
    var box = document.createElement('div');
    box.style.setProperty('--nadipaar-accent', 'rgb(0, 128, 0)');
    stage.appendChild(box);
    var m = await mountSettled(attrsFor(S.bhg_limit5), box);
    if (m.problem) return m.problem;
    var h = part(m.el, 'header');
    if (!h) return 'no element with part="header"';
    var bg = getComputedStyle(h).backgroundColor;
    return bg === 'rgb(0, 128, 0)' ? null : 'header background is ' + bg + ', expected rgb(0, 128, 0)';
  });

  await check('C18 Parts exist: header, clock (shows 07:42), alert, row, time, status', async function () {
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    if (m.problem) return m.problem;
    var el = m.el;
    var names = ['header', 'clock', 'alert', 'row', 'time', 'status'];
    for (var i = 0; i < names.length; i += 1) if (!part(el, names[i])) return 'no element with part="' + names[i] + '"';
    if (text(part(el, 'clock')).indexOf('07:42') === -1) return 'clock should show 07:42 when now="' + NOW + '"';
    return null;
  });

  await check('C19 Changing src loads the new feed', async function () {
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    if (m.problem) return m.problem;
    var el = m.el;
    el.setAttribute('src', S.mjt_stale.src);
    var ok = await until(function () {
      return el.getAttribute('state') === 'stale' && text(part(el, 'header')).indexOf('Majhi Tapu') !== -1;
    }, 4000);
    return ok ? null : 'after changing src to MJT-stale.json the widget did not show Majhi Tapu in state "stale"';
  });

  await check('C20 Changing labels re-draws without fetching again', async function () {
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    if (m.problem) return m.problem;
    var el = m.el;
    var count = function () { return B.fetches.filter(function (u) { return u.indexOf('BHG.json') !== -1; }).length; };
    var before = count();
    el.setAttribute('labels', 'short');
    var ok = await until(function () { return text(part(el, 'header')).indexOf('Bhuvanghat Jetty') !== -1; }, 3000);
    if (!ok) return 'header did not switch to the short name after setting labels="short"';
    await sleep(300);
    return count() === before ? null : 'the feed was fetched again (' + (count() - before) + ' extra fetches)';
  });

  await check('C21 Changing limit re-draws', async function () {
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    if (m.problem) return m.problem;
    var el = m.el;
    el.setAttribute('limit', '2');
    var ok = await until(function () { return rowsOf(el).length === 2; }, 3000);
    return ok ? null : 'after limit="2" the widget shows ' + rowsOf(el).length + ' rows';
  });

  await check('C22 Fires "nadipaar-departures:render" (bubbles, composed) with detail', async function () {
    var got = null;
    var listener = function (e) { if (e.detail && e.detail.state === 'ready') got = e; };
    document.addEventListener('nadipaar-departures:render', listener);
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    if (m.problem) { document.removeEventListener('nadipaar-departures:render', listener); return m.problem; }
    await until(function () { return got; }, 2000);
    document.removeEventListener('nadipaar-departures:render', listener);
    if (!got) return 'no render event with detail.state "ready" reached document';
    if (!got.bubbles || !got.composed) return 'the event must have bubbles: true and composed: true';
    if (got.detail.rows !== 5) return 'detail.rows should be 5, got ' + got.detail.rows;
    return null;
  });

  await check('C23 With "now" set, no timers are left running (W2)', async function () {
    var base = activeTimers();
    var el = mount(attrsFor(S.bhg_limit5));
    await settle(el);
    await sleep(400);
    var after = activeTimers();
    return after === base ? null : (after - base) + ' timer(s) still active for a widget with a fixed "now"';
  });

  await check('C24 Without "now": refresh timers start, and stop on removal (W13)', async function () {
    var base = activeTimers();
    var a = mount({ src: S.bhg_limit5.src, refresh: '30' });
    var b = mount({ src: S.ktg_v2.src, refresh: '45' });
    await settle(a);
    await settle(b);
    await sleep(200);
    if (activeTimers() <= base) return 'no timers were started for live widgets (countdown and refresh)';
    a.remove();
    b.remove();
    await sleep(400);
    var left = activeTimers() - base;
    return left === 0 ? null : left + ' timer(s) still active after the widgets were removed';
  });

  await check('C25 Fits a 240 px column with no overflow (W14)', async function () {
    var box = document.createElement('div');
    box.className = 'narrow';
    stage.appendChild(box);
    var m = await mountSettled(attrsFor(S.bhg_limit8), box);
    if (m.problem) return m.problem;
    var el = m.el;
    var outer = box.getBoundingClientRect();
    var parts = rowsOf(el).concat([part(el, 'header'), part(el, 'alert')]).filter(Boolean);
    for (var i = 0; i < parts.length; i += 1) {
      var r = parts[i].getBoundingClientRect();
      if (r.right > outer.right + 1 || r.left < outer.left - 1) return 'an element with part="' + parts[i].getAttribute('part') + '" is wider than the 240 px column';
      if (parts[i].scrollWidth > parts[i].clientWidth + 1) return 'content overflows inside part="' + parts[i].getAttribute('part') + '"';
    }
    return parts.length ? null : 'nothing rendered';
  });

  await check('C26 Named region and a live region without the rows (W12)', async function () {
    var m = await mountSettled(attrsFor(S.bhg_limit5));
    if (m.problem) return m.problem;
    var el = m.el;
    var sr = el.shadowRoot;
    var named = sr.querySelector('[role="region"][aria-label], section[aria-label], [role="region"][aria-labelledby], section[aria-labelledby]');
    var name = '';
    if (named) {
      name = named.getAttribute('aria-label') || '';
      var ids = (named.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
      ids.forEach(function (id) { var n = sr.getElementById(id); if (n) name += ' ' + n.textContent; });
    } else if (el.getAttribute('aria-label')) {
      name = el.getAttribute('aria-label');
    }
    if (name.indexOf('Bhuvanghat Main Jetty') === -1) return 'no region whose name includes the jetty name (expected "Next boats from Bhuvanghat Main Jetty")';
    if (!sr.querySelector('[aria-live], [role="status"], [role="alert"], [role="log"]')) return 'no live region';
    var row = rowsOf(el)[0];
    if (row && row.closest('[aria-live], [role="status"], [role="alert"], [role="log"]')) return 'the rows are inside the live region; countdowns would be announced every 30 seconds';
    return null;
  });

  await check('C27 One file under 30 KB that can be loaded twice safely (W1)', async function () {
    var res = await B.orig.fetch('../nadipaar-departures.js', { cache: 'no-store' });
    if (!res.ok) return 'could not load ../nadipaar-departures.js (HTTP ' + res.status + ')';
    var size = (await res.blob()).size;
    if (size > 30720) return 'file is ' + size + ' bytes; the limit is 30720';
    var errorsBefore = B.errors.length;
    var s = document.createElement('script');
    s.src = '../nadipaar-departures.js?second-load';
    document.body.appendChild(s);
    await sleep(700);
    s.remove();
    if (B.errors.length > errorsBefore) return 'loading the file a second time threw: ' + B.errors[B.errors.length - 1];
    return null;
  });

  // ---------------------------------------------------------------- report
  var tbody = document.getElementById('rows');
  results.forEach(function (r) {
    var tr = document.createElement('tr');
    tr.className = r.pass ? 'pass' : 'fail';
    [[r.pass ? 'PASS' : 'FAIL', 'r'], [r.name, ''], [r.detail, '']].forEach(function (c) {
      var td = document.createElement('td');
      if (c[1]) td.className = c[1];
      td.textContent = c[0];
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  var failed = results.filter(function (r) { return !r.pass; }).length;
  summary.dataset.result = failed ? 'fail' : 'pass';
  summary.textContent = failed
    ? failed + ' of ' + results.length + ' checks FAILED'
    : 'ALL ' + results.length + ' CHECKS PASSED';
})();
