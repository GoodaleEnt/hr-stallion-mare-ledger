// Mobile (userscript) scaffold — must @require before lib.js/content.js/dashboard.js.
// Sets up everything those unmodified desktop files expect to find:
//   - a `chrome` shim (content.js's one chrome.runtime.sendMessage call, used
//     only for portrait-image fetching, is a no-op here — see README's
//     Mobile section for why image caching is dropped on mobile)
//   - the dashboard's own CSS, copied verbatim from dashboard.html and then
//     scoped programmatically (via CSSOM, not hand-rewritten) to the overlay
//     container so it can never bleed into horsereality.com's own styles
//   - a hidden overlay container with `id="app"` inside it, since
//     dashboard.js does `document.getElementById('app')` at load time
(function () {
  'use strict';

  var OVERLAY_ID = 'hr-ledger-overlay';

  // --- chrome shim --------------------------------------------------------
  window.chrome = window.chrome || {};
  window.chrome.runtime = window.chrome.runtime || {};
  window.chrome.runtime.id = window.chrome.runtime.id || 'hr-ledger-mobile'; // storage.js treats a missing id as a dead extension
  window.chrome.runtime.sendMessage = window.chrome.runtime.sendMessage || function (msg, cb) {
    if (typeof cb === 'function') cb({ dataUrl: '' });
  };
  // dashboard.js registers a real listener here (to live-refresh when
  // content.js writes new data while the overlay is open) — unlike the
  // sendMessage shim above, this one is a real minimal pub-sub, not a no-op.
  // mobile/storage.js's setState() publishes to it after every GM.setValue.
  window.chrome.storage = window.chrome.storage || {};
  window.chrome.storage.onChanged = window.chrome.storage.onChanged || {
    _listeners: [],
    addListener: function (fn) { this._listeners.push(fn); }
  };

  // content.js (coverings waiting to be recorded) and dashboard.js (folder-sync settings, read at startup) keep a few
  // small values of their own in chrome.storage.local, apart from the ledger. Kept in GM storage under "local_" names.
  var local = window.chrome.storage.local = window.chrome.storage.local || {};
  local.get = local.get || function (keys, cb) {
    var defaults = keys && typeof keys === 'object' && !Array.isArray(keys) ? keys : {};
    var list = typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(defaults);
    Promise.all(list.map(function (k) { return GM.getValue('local_' + k); })).then(function (values) {
      var out = {};
      list.forEach(function (k, i) {
        if (values[i] !== undefined && values[i] !== null) out[k] = values[i];
        else if (k in defaults) out[k] = defaults[k];
      });
      cb(out);
    });
  };
  local.set = local.set || function (items, cb) {
    Promise.all(Object.keys(items).map(function (k) { return GM.setValue('local_' + k, items[k]); })).then(function () { if (cb) cb(); });
  };
  // only GM.getValue/GM.setValue are granted, so a removed value is stored as null
  local.remove = local.remove || function (keys, cb) {
    var items = {};
    [].concat(keys).forEach(function (k) { items[k] = null; });
    local.set(items, cb);
  };

  // --- dashboard CSS, verbatim from dashboard.html's <style> block --------
  var DASHBOARD_CSS = [
    ':root{',
    '  --bg:#EEEADB; --surface:#FFFFFF; --surface-2:#F6F1E3; --text:#262A1E; --text-muted:#6E7260;',
    '  --border:#DBD5BE; --border-strong:#C7C0A4; --accent:#5F7A3D; --accent-strong:#46592C;',
    '  --accent-soft:#E3E8D5; --accent-2:#A9822F; --danger:#9C4A3B; --danger-bg:#F1DED7;',
    '  --success:#4C7A52; --success-bg:#E1EEDD; --warn:#A9822F; --warn-bg:#F1E6C9;',
    '  --shadow: 0 1px 2px rgba(38,42,30,0.06), 0 4px 14px rgba(38,42,30,0.05);',
    '  --near:#3A78C2; --near-bg:#E1ECF8;',
    '}',
    '@media (prefers-color-scheme: dark){',
    '  :root{',
    '    --bg:#1B1D15; --surface:#23261C; --surface-2:#2A2D20; --text:#EAE7D6; --text-muted:#9DA48A;',
    '    --border:#3A3D2C; --border-strong:#4A4E37; --accent:#9CBA6C; --accent-strong:#B7CC8C;',
    '    --accent-soft:#2E3B24; --accent-2:#D8B563; --danger:#DB8975; --danger-bg:#3A241E;',
    '    --success:#8FC494; --success-bg:#22321F; --warn:#D9B45C; --warn-bg:#362C18;',
    '    --shadow: 0 1px 2px rgba(0,0,0,0.3), 0 4px 14px rgba(0,0,0,0.25);',
    '    --near:#7FAAE6; --near-bg:#1F2F45;',
    '  }',
    '}',
    '*{ box-sizing:border-box; }',
    'html,body{ margin:0; }',
    'body{',
    '  background:var(--bg); color:var(--text); font-family:"IBM Plex Sans", system-ui, sans-serif;',
    '  padding:0 16px;',
    '}',
    'h1,h2,h3{ font-family:"Fraunces", Georgia, serif; text-wrap:balance; }',
    '.mono{ font-family:"IBM Plex Mono", ui-monospace, monospace; font-variant-numeric:tabular-nums; }',
    'a{ color:inherit; }',
    'button{ font-family:inherit; }',
    ':focus-visible{ outline:2px solid var(--accent); outline-offset:2px; border-radius:4px; }',
    '.wrap{ max-width:960px; margin:0 auto; padding-block:28px 64px; }',
    'header.top{ display:flex; align-items:baseline; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:22px; }',
    'header.top .titles h1{ font-size:32px; font-weight:600; margin:0; line-height:1.1; }',
    'header.top .titles p{ margin:4px 0 0; color:var(--text-muted); font-size:14px; }',
    '.tabs{ display:flex; gap:4px; background:var(--surface-2); border:1px solid var(--border); border-radius:10px; padding:4px; width:fit-content; margin-bottom:20px; }',
    '.tab-btn{ border:none; background:transparent; padding:7px 16px; border-radius:7px; font-size:13.5px; font-weight:500; color:var(--text-muted); cursor:pointer; }',
    '.tab-btn.active{ background:var(--surface); color:var(--text); box-shadow:var(--shadow); }',
    '.link-btn{ background:none; border:none; padding:0; font:inherit; color:var(--accent-strong); text-decoration:underline; text-underline-offset:2px; cursor:pointer; }',
    '.link-btn:hover{ color:var(--accent); }',
    '.search-row{ display:flex; gap:8px; margin-bottom:10px; }',
    '.search-row input{ flex:1; min-width:0; background:var(--surface-2); border:1px solid var(--border); border-radius:9px; padding:9px 12px; font-size:14px; color:var(--text); font-family:inherit; }',
    '.search-row input:focus{ outline:2px solid var(--accent); outline-offset:0; border-color:var(--accent); }',
    '.search-results{ background:var(--surface); border:1px solid var(--border); border-radius:12px; box-shadow:var(--shadow); padding:6px; margin-bottom:16px; display:flex; flex-direction:column; gap:2px; }',
    '.search-result{ display:flex; align-items:center; gap:10px; background:none; border:none; border-radius:8px; padding:8px 10px; text-align:left; cursor:pointer; font:inherit; color:var(--text); }',
    '.search-result:hover{ background:var(--surface-2); }',
    '.search-result img, .search-result-noimg{ width:36px; height:27px; object-fit:cover; border-radius:5px; background:var(--surface-2); flex-shrink:0; }',
    '.search-result .sub{ color:var(--text-muted); font-size:12px; }',
    '.search-empty{ padding:12px 10px; color:var(--text-muted); font-size:13.5px; }',
    '.settings-row{ display:flex; flex-wrap:wrap; gap:16px 28px; align-items:center; margin-bottom:16px; }',
    '.settings-toggle{ display:flex; align-items:center; gap:6px; font-size:12.5px; color:var(--text-muted); cursor:pointer; }',
    '.settings-toggle input{ cursor:pointer; }',
    '.username-setting{ display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-muted); }',
    '.username-setting input{',
    '  background:var(--surface-2); border:1px solid var(--border); border-radius:7px;',
    '  padding:5px 9px; font-size:12.5px; color:var(--text); font-family:inherit; width:160px;',
    '}',
    '.username-setting input:focus{ outline:2px solid var(--accent); outline-offset:0; border-color:var(--accent); }',
    '.stats-bar{ display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:10px; margin-bottom:22px; }',
    '.stat-tile{ background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px 16px; box-shadow:var(--shadow); }',
    '.stat-tile .num{ font-size:22px; font-weight:600; }',
    '.stat-tile .num.multi{ font-size:14.5px; line-height:1.5; font-weight:600; }',
    '.stat-tile .label{ font-size:12px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.05em; margin-top:2px; }',
    '.section-head{ display:flex; align-items:center; justify-content:space-between; gap:12px; margin:26px 0 12px; }',
    '.section-head h2{ font-size:20px; font-weight:600; margin:0; }',
    '.btn{ display:inline-flex; align-items:center; gap:6px; border:1px solid var(--border-strong); background:var(--surface); color:var(--text); padding:9px 14px; border-radius:9px; font-size:14px; font-weight:500; cursor:pointer; min-height:38px; }',
    '.btn:hover{ border-color:var(--accent); }',
    '.btn-primary{ background:var(--accent); border-color:var(--accent); color:#fff; }',
    '.btn-primary:hover{ background:var(--accent-strong); border-color:var(--accent-strong); }',
    '.btn-ghost{ background:transparent; border-color:transparent; padding:8px 10px; }',
    '.btn-ghost:hover{ border-color:var(--border-strong); }',
    '.btn-danger{ color:var(--danger); }',
    '.btn-danger:hover{ border-color:var(--danger); }',
    '.btn-sm{ padding:6px 10px; font-size:13px; min-height:32px; }',
    '.card{ background:var(--surface); border:1px solid var(--border); border-radius:14px; box-shadow:var(--shadow); }',
    '.stallion-grid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:14px; }',
    '.stallion-card{ padding:16px; cursor:pointer; position:relative; transition:border-color .15s; overflow:hidden; }',
    '.stallion-card:hover{ border-color:var(--accent); }',
    '.stallion-card .portrait{ width:100%; aspect-ratio:4/3; object-fit:contain; border-radius:9px; margin-bottom:10px; background:var(--surface-2); }',
    '.stallion-card h3{ font-size:19px; font-weight:600; margin:0 0 2px; padding-right:26px; }',
    '.stallion-card .lifenum{ color:var(--text-muted); font-size:12px; margin-bottom:4px; }',
    '.stallion-card .meta{ color:var(--text-muted); font-size:13px; margin-bottom:12px; }',
    '.stallion-card .row{ display:flex; justify-content:space-between; font-size:13px; padding:3px 0; }',
    '.stallion-card .row .v{ font-weight:600; }',
    '.stallion-card .fee{ color:var(--accent-2); }',
    '.corner-badge{ position:absolute; top:14px; right:14px; }',
    '.empty{ border:1.5px dashed var(--border-strong); border-radius:14px; padding:32px 20px; text-align:center; color:var(--text-muted); }',
    '.empty h3{ color:var(--text); font-size:19px; margin:0 0 6px; }',
    '.empty p{ margin:0 0 16px; font-size:14px; }',
    'form.panel{ padding:16px; margin-bottom:16px; display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); }',
    'form.panel .full{ grid-column:1/-1; }',
    '.import-panel textarea{ min-height:120px; font-family:"IBM Plex Mono", ui-monospace, monospace; font-size:12.5px; }',
    '.import-error{ color:var(--danger); font-size:13px; grid-column:1/-1; }',
    '.import-hint{ color:var(--text-muted); font-size:13px; grid-column:1/-1; margin:0; }',
    '.field{ display:flex; flex-direction:column; gap:5px; }',
    '.field label{ font-size:12px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.04em; }',
    '.field input, .field select, .field textarea{ background:var(--surface-2); border:1px solid var(--border); border-radius:8px; padding:9px 10px; font-size:14px; color:var(--text); font-family:inherit; }',
    '.field textarea{ resize:vertical; min-height:44px; }',
    '.field input:focus, .field select:focus, .field textarea:focus{ outline:2px solid var(--accent); outline-offset:0; border-color:var(--accent); }',
    '.panel-actions{ grid-column:1/-1; display:flex; gap:10px; justify-content:flex-end; }',
    '.fee-row{ display:flex; gap:8px; flex-wrap:wrap; }',
    '.fee-mini{ display:flex; flex-direction:column; gap:3px; width:76px; }',
    '.fee-mini input{ width:100%; }',
    '.fee-mini label{ font-size:11px; text-align:center; color:var(--text-muted); text-transform:uppercase; letter-spacing:.03em; }',
    '.back-link{ display:inline-flex; align-items:center; gap:6px; color:var(--text-muted); font-size:14px; cursor:pointer; background:none; border:none; padding:4px 0; }',
    '.back-link:hover{ color:var(--accent); }',
    '.detail-nav{ display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:16px; }',
    '.detail-nav-btns{ display:flex; gap:8px; }',
    '.detail-head{ display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap; align-items:flex-start; margin-bottom:6px; }',
    '.detail-head h1{ font-size:30px; margin:0; }',
    '.detail-head .portrait{ width:96px; height:96px; object-fit:contain; border-radius:12px; background:var(--surface-2); flex-shrink:0; }',
    '.detail-head .name-row{ display:flex; gap:16px; align-items:flex-start; }',
    '.detail-head .tags{ display:flex; gap:8px; flex-wrap:wrap; margin-top:8px; }',
    '.tag{ background:var(--surface-2); border:1px solid var(--border); border-radius:999px; padding:3px 11px; font-size:12.5px; color:var(--text-muted); }',
    '.detail-actions{ display:flex; gap:8px; flex-shrink:0; }',
    '.notes-line{ color:var(--text-muted); font-size:14px; margin-top:10px; max-width:60ch; }',
    '.ledger{ margin-top:6px; }',
    '.ledger-head{ display:grid; grid-template-columns:92px 1.3fr 1fr 100px 118px 32px; gap:12px; padding:0 14px 8px; font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; color:var(--text-muted); }',
    '.ledger-row{ display:grid; grid-template-columns:92px 1.3fr 1fr 100px 118px 32px; gap:12px; align-items:center; padding:11px 14px; border-top:1px solid var(--border); }',
    '.ledger-row:first-child{ border-top:none; }',
    '.ledger .card{ padding:6px 0; }',
    '.ledger-row .mare{ font-weight:600; }',
    '.ledger-row .sub{ font-size:11.5px; font-weight:400; color:var(--text-muted); margin-top:1px; }',
    '.foal-chip{ display:inline-flex; align-items:center; gap:6px; background:var(--surface-2); border:1px solid var(--border); border-radius:6px; padding:2px 8px 2px 2px; font-size:12px; margin-right:8px; color:var(--text-muted); }',
    '.foal-chip a{ color:var(--accent-strong); }',
    '.foal-thumb{ width:22px; height:22px; object-fit:cover; border-radius:4px; background:var(--border); }',
    '.ledger-row .price{ color:var(--accent-2); font-weight:600; }',
    '.ledger-row .notes-cell{ grid-column:1/-1; color:var(--text-muted); font-size:13px; padding-top:2px; }',
    '.ledger-row a{ color:var(--accent-strong); text-decoration:underline; text-underline-offset:2px; }',
    '.ledger-row a:hover{ color:var(--accent); }',
    '.ext{ font-size:10px; margin-left:2px; opacity:.65; text-decoration:none !important; }',
    '.review-row{ display:grid; grid-template-columns:92px 1.4fr 1fr 90px 140px; gap:12px; align-items:center; padding:11px 14px; border-top:1px solid var(--border); }',
    '.review-row:first-child{ border-top:none; }',
    '.review-row a{ color:var(--accent-strong); text-decoration:underline; text-underline-offset:2px; }',
    '.review-row a:hover{ color:var(--accent); }',
    '.herd-head{ display:grid; grid-template-columns:200px 1.3fr 1.1fr 120px 120px 1fr 1.1fr; gap:12px; padding:0 14px 8px; font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; color:var(--text-muted); }',
    '.herd-row{ display:grid; grid-template-columns:200px 1.3fr 1.1fr 120px 120px 1fr 1.1fr; gap:12px; align-items:center; padding:11px 14px; border-top:1px solid var(--border); }',
    '.herd-row:first-child{ border-top:none; }',
    '.herd-row.other-row{ grid-template-columns:200px 1.8fr 1.4fr 110px; }',
    '.herd-row .name{ min-width:0; display:block; }',
    '.herd-row .name-tags{ display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; }',
    '.herd-row .name-tags .tag{ white-space:normal; line-height:1.35; border-radius:12px; font-weight:400; }',
    '.stallion-card.for-sale, .herd-row.for-sale, .for-sale{ background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20100%20100%22%3E%3Ctext%20x%3D%2250%22%20y%3D%2280%22%20font-size%3D%22100%22%20font-family%3D%22Georgia%2Cserif%22%20font-weight%3D%22700%22%20text-anchor%3D%22middle%22%20fill%3D%22%2346592C%22%20fill-opacity%3D%220.16%22%3E%24%3C%2Ftext%3E%3C%2Fsvg%3E"); background-repeat:no-repeat; background-position:right 12px center; background-size:auto 88%; }',
    '.stallion-card.for-sale{ background-size:contain; background-position:center 92%; }',
    '.stallion-card.mare-covered{ border-color:#d9a21b; box-shadow:0 0 0 2px rgba(217,162,27,.35), var(--shadow); }',
    '.stallion-card.mare-pregnant{ border-color:#c8588f; box-shadow:0 0 0 2px rgba(200,88,143,.35), var(--shadow); }',
    '.stallion-card.mare-below{ border-color:#b3382c; box-shadow:0 0 0 3px rgba(179,56,44,.4), var(--shadow); }',
    '.stallion-card.mare-below .mare-ribbon{ border-color:#b3382c; }',
    '.mare-ribbon.covered{ position:static; display:block; text-align:center; margin:0 0 8px; border-radius:8px; padding:4px 8px; background:#f6e4a8; color:#6b4f00; border:1px solid #d9a21b; font-weight:700; z-index:2; }',
    '.mare-ribbon.pregnant{ position:static; display:block; text-align:center; margin:0 0 8px; border-radius:8px; padding:4px 8px; background:#f6dbe9; color:#8a2a5c; border:1px solid #c8588f; font-weight:700; z-index:2; }',
    '.profile-block{ flex:1 1 100%; width:100%; box-sizing:border-box; margin-left:0; margin-right:0; }',
    '.goal-near{ outline:2px solid var(--near); outline-offset:-2px; }',
    '.herd-row.goal-near, .herd-row.other-row.goal-near{ background-color:var(--near-bg); }',
    '.profile-goal.goal-hit, .profile-goal.goal-near{ padding:10px 12px; border-radius:12px; outline-offset:2px; }',
    '.profile-goal.goal-hit{ background:var(--warn-bg); }',
    '.profile-goal.goal-near{ background:var(--near-bg); }',
    '.goal-hit{ outline:2px solid var(--accent-2); outline-offset:-2px; }',
    '.herd-row.goal-hit, .herd-row.other-row.goal-hit{ background-color:var(--warn-bg); }',
    '.goal-strip{ display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-bottom:8px; }',
    '.stallion-card .goal-strip{ grid-template-columns:repeat(3,1fr); }',
    '.goal-sec{ border-radius:6px; padding:4px 5px; font-size:11px; line-height:1.25; text-align:center; border:1px solid var(--border); background:var(--surface-2); color:var(--text-muted); }',
    '.goal-sec .gl{ display:block; font-weight:700; text-transform:uppercase; letter-spacing:.03em; font-size:10px; }',
    '.goal-sec.ok{ background:var(--success-bg); border-color:var(--success); color:var(--success); }',
    '.goal-sec.gold{ background:linear-gradient(#f8ecb8,#f0d878); border-color:#b8921f; color:#6b4f00; font-weight:600; }',
    '.goal-sec.bad{ background:var(--danger-bg); border-color:var(--danger); color:var(--danger); }',
    '.herd-row > .goal-strip{ grid-column:1/-1; margin-bottom:2px; }',
    '.an-grid{ display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:14px; margin-bottom:18px; }',
    '.an-card{ background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px 16px; box-shadow:var(--shadow); }',
    '.an-card h3{ margin:0 0 8px; font-size:16px; }',
    '.an-table{ width:100%; border-collapse:collapse; font-size:13px; }',
    '.an-table th{ text-align:left; font-size:11px; text-transform:uppercase; letter-spacing:.04em; color:var(--text-muted); padding:4px 6px; }',
    '.an-table th.sortable{ cursor:pointer; user-select:none; white-space:nowrap; }',
    '.an-table th.sortable:hover{ color:var(--text); }',
    '.an-table td{ padding:6px; border-top:1px solid var(--border); }',
    '.an-table td.num, .an-table th.num{ text-align:right; }',
    '.an-bars{ display:flex; align-items:flex-end; gap:6px; height:120px; margin-top:6px; }',
    '.an-bar{ flex:1; background:var(--accent); border-radius:4px 4px 0 0; min-height:2px; position:relative; }',
    '.an-barlabels{ display:flex; gap:6px; font-size:10px; color:var(--text-muted); }',
    '.an-barlabels span{ flex:1; text-align:center; }',
    '.an-tip{ border-left:4px solid var(--border-strong); padding:6px 10px; margin:6px 0; background:var(--surface-2); border-radius:0 8px 8px 0; font-size:13.5px; }',
    '.an-tip.warn{ border-color:var(--danger); }',
    '.an-tip.tip{ border-color:var(--accent-2); }',
    '.an-tip.info{ border-color:var(--accent); }',
    '.buy-panel{ margin:0 0 14px; }',
    '.buy-panel summary{ cursor:pointer; color:var(--text-muted); font-size:13px; }',
    '.notes-panel{ margin:0 0 14px; }',
    '.notes-panel summary{ cursor:pointer; color:var(--text-muted); font-size:13px; }',
    '#overall-notes{ background:var(--surface-2); border:1px solid var(--border); border-radius:7px; padding:7px 10px; font-size:13px; color:var(--text); font-family:inherit; }',
    '.goals-panel{ margin:0 0 14px; }',
    '.goals-panel summary{ cursor:pointer; color:var(--text-muted); font-size:13px; }',
    '#list-filter, #goalset-name, #calc-max-fee, textarea[data-action=update-note], #goalset-del, select[data-action=goalset-load], #compare-a, #compare-b{ background:var(--surface-2); border:1px solid var(--border); border-radius:7px; padding:7px 10px; font-size:13px; color:var(--text); font-family:inherit; }',
    '.goals-grid{ display:grid; gap:10px; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); margin-top:8px; }',
    '.goals-grid input{ width:100%; background:var(--surface-2); border:1px solid var(--border); border-radius:7px; padding:6px 9px; font-size:13px; color:var(--text); font-family:inherit; }',
    '.herd-row .name{ font-weight:600; }',
    '.herd-pic{ width:200px; height:200px; }',
    '.herd-pic img, .herd-pic .nopic{ width:200px; height:200px; object-fit:contain; border-radius:10px; background:var(--surface-2); display:flex; align-items:center; justify-content:center; color:var(--text-muted); font-size:12px; }',
    '.herd-row .sub{ font-size:11.5px; font-weight:400; color:var(--text-muted); }',
    '.herd-row input, .herd-row select.role-select, .herd-filters select{ background:var(--surface-2); border:1px solid var(--border); border-radius:7px; padding:5px 9px; font-size:12.5px; color:var(--text); font-family:inherit; width:100%; min-width:0; }',
    '.herd-filters{ display:flex; flex-wrap:wrap; gap:10px 20px; align-items:center; margin-bottom:14px; font-size:12.5px; color:var(--text-muted); }',
    '.herd-filters label{ display:flex; align-items:center; gap:8px; }',
    '.herd-filters select{ width:auto; }',
    '.pill{ display:inline-block; padding:3px 10px; border-radius:999px; font-size:12px; font-weight:600; }',
    '.pill-select{ border:none; font-family:inherit; appearance:auto; cursor:pointer; padding:3px 8px; border-radius:999px; font-size:12px; font-weight:600; }',
    '.pill-active{ background:var(--surface-2); color:var(--text-muted); border:1px solid var(--border); }',
    '.pill-pending{ background:var(--warn-bg); color:var(--warn); }',
    '.pill-succeeded{ background:var(--accent-soft); color:var(--accent-strong); }',
    '.pill-foal{ background:var(--success-bg); color:var(--success); }',
    '.pill-failed{ background:var(--danger-bg); color:var(--danger); }',
    '@media (max-width:640px){',
    '  .ledger-head{ display:none; }',
    '  .ledger-row{ grid-template-columns:1fr; gap:6px; background:var(--surface); border:1px solid var(--border); border-radius:12px; margin-bottom:10px; border-top:none; box-shadow:var(--shadow); }',
    '  .ledger-row > div{ display:flex; justify-content:space-between; gap:10px; font-size:14px; }',
    '  .ledger-row > div[data-label]::before{ content:attr(data-label); color:var(--text-muted); font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; padding-top:2px; }',
    '  .ledger-row .notes-cell{ display:block; }',
    '  .ledger-row .notes-cell::before{ content:none; }',
    '  .ledger-row .actions-cell{ justify-content:flex-end; }',
    '  .ledger-row .actions-cell::before{ content:none; }',
    '  .review-row{ grid-template-columns:1fr; gap:6px; background:var(--surface); border:1px solid var(--border); border-radius:12px; margin-bottom:10px; border-top:none; box-shadow:var(--shadow); }',
    '  .review-row > div{ display:flex; justify-content:space-between; gap:10px; font-size:14px; }',
    '  .review-row > div[data-label]::before{ content:attr(data-label); color:var(--text-muted); font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; padding-top:2px; }',
    '  .herd-head{ display:none; }',
    '  .herd-row{ grid-template-columns:1fr; gap:6px; background:var(--surface); border:1px solid var(--border); border-radius:12px; margin-bottom:10px; border-top:none; box-shadow:var(--shadow); }',
    '  .herd-row.other-row{ grid-template-columns:1fr; }',
    '  .herd-row > div{ display:flex; justify-content:space-between; align-items:center; gap:10px; font-size:14px; }',
    '  .herd-row > div.herd-pic{ justify-content:center; height:auto; }',
    '  .herd-row > div[data-label]::before{ content:attr(data-label); color:var(--text-muted); font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; }',
    '  .herd-row input, .herd-row select.role-select{ width:60%; }',
    '  .detail-head .name-row{ flex-direction:column; }',
    '}',
    '.overlay{ position:fixed; inset:0; background:rgba(20,20,14,0.45); display:flex; align-items:center; justify-content:center; padding:20px; z-index:50; }',
    '.confirm-box{ background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:20px; max-width:360px; box-shadow:var(--shadow); }',
    '.confirm-box p{ margin:0 0 16px; font-size:14.5px; }',
    '.confirm-box .row{ display:flex; justify-content:flex-end; gap:10px; }',
    '.bank-controls{ display:flex; flex-wrap:wrap; gap:8px 14px; align-items:center; margin:0 0 12px; }',
    '.bank-controls input[type=text], .bank-controls input[type=number], .bank-controls input[type=search], .bank-controls select{ background:var(--surface-2); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:6px 9px; font:inherit; font-size:13.5px; max-width:100%; }',
    '.bank-controls input[type=number]{ width:110px; }',
    '.bank-rem{ display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:6px 12px; padding:7px 0; border-top:1px solid var(--border); }',
    '.bank-rem-acts{ display:flex; gap:6px; }',
    '.bank-due{ color:var(--accent-2); font-weight:600; }',
    '.bank-meter{ margin:10px 0 0; }',
    '.bank-meter-head, .bank-cat-head{ display:flex; justify-content:space-between; gap:10px; font-size:13px; }',
    '.bank-track{ display:block; height:8px; background:var(--surface-2); border-radius:4px; overflow:hidden; margin-top:4px; }',
    '.bank-fill{ display:block; height:100%; background:var(--accent); border-radius:0 4px 4px 0; }',
    '.bank-fill.over{ background:var(--danger); }',
    '.bank-cat{ display:block; width:100%; text-align:left; background:transparent; border:0; padding:5px 0; color:var(--text); font:inherit; cursor:pointer; }',
    '.bank-cat:hover .bank-cat-head{ text-decoration:underline; }',
    '.bank-in{ background:#2a78d6; } .bank-out{ background:#eb6834; }',
    '.bank-legend{ display:flex; flex-wrap:wrap; gap:14px; font-size:12.5px; margin-bottom:6px; }',
    '.bank-legend i{ display:inline-block; width:10px; height:10px; border-radius:2px; margin-right:5px; }',
    '.bank-chart{ display:flex; align-items:flex-end; gap:6px; height:150px; border-bottom:1px solid var(--border-strong); }',
    '.bank-col{ flex:1; min-width:0; height:100%; display:flex; align-items:flex-end; justify-content:center; gap:2px; }',
    '.bank-col:hover, .bank-col:focus{ background:var(--surface-2); }',
    '.bank-col span{ flex:1; max-width:18px; border-radius:4px 4px 0 0; }',
    '.bank-axis{ display:flex; gap:6px; font-size:10px; color:var(--text-muted); margin-top:3px; }',
    '.bank-axis span{ flex:1; min-width:0; white-space:nowrap; }',
    '@media (max-width:640px){ .tabs{ flex-wrap:wrap; width:auto; } .bank-chart, .bank-axis{ gap:1px; } .bank-col{ gap:0; } .bank-axis span{ font-size:8.5px; } }'
  ].join('\n');

  // Rewrites every selector in a freshly-inserted stylesheet to be scoped
  // under #hr-ledger-overlay, so none of it can ever affect horsereality.com's
  // own page — walks @media blocks too. `:root`, `html` and `body` map onto
  // the scope element itself (there's no real <body> inside the overlay);
  // everything else becomes a descendant selector.
  function scopeStylesheet(styleEl, scopeSelector) {
    var sheet = styleEl.sheet;
    if (!sheet) return;
    function scopeRuleList(rules) {
      for (var i = 0; i < rules.length; i++) {
        var rule = rules[i];
        if (rule.type === CSSRule.MEDIA_RULE) {
          scopeRuleList(rule.cssRules);
        } else if (rule.type === CSSRule.STYLE_RULE) {
          var seen = {};
          var scoped = rule.selectorText.split(',').map(function (raw) {
            var sel = raw.trim();
            var mapped = (sel === ':root' || sel === 'html' || sel === 'body') ? scopeSelector : (scopeSelector + ' ' + sel);
            return mapped;
          }).filter(function (sel) {
            if (seen[sel]) return false;
            seen[sel] = true;
            return true;
          });
          rule.selectorText = scoped.join(', ');
        }
      }
    }
    scopeRuleList(sheet.cssRules);
  }

  // --- Google Fonts, same as dashboard.html --------------------------------
  var preconnect = document.createElement('link');
  preconnect.rel = 'preconnect';
  preconnect.href = 'https://fonts.googleapis.com';
  document.head.appendChild(preconnect);

  var fontSheet = document.createElement('link');
  fontSheet.rel = 'stylesheet';
  fontSheet.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap';
  document.head.appendChild(fontSheet);

  var dashboardStyleEl = document.createElement('style');
  dashboardStyleEl.textContent = DASHBOARD_CSS;
  document.head.appendChild(dashboardStyleEl);
  scopeStylesheet(dashboardStyleEl, '#' + OVERLAY_ID);
  // Horse Reality's own styles (headings, labels, buttons, tables...) also reach into the overlay and left titles dark on
  // the dark background. Put everything inside it back to the browser's defaults first: this rule outranks the site's
  // selectors, and every dashboard rule outranks it (it comes first, and :where adds no weight). Drawings are left alone.
  if (dashboardStyleEl.sheet) dashboardStyleEl.sheet.insertRule('#' + OVERLAY_ID + ' :where(*:not(svg, svg *)){ all:revert; }', 0);

  // --- overlay container + #app mount point + close control ---------------
  var container = document.createElement('div');
  container.id = OVERLAY_ID;
  container.style.cssText = 'display:none; position:fixed; inset:0; z-index:2147483000; overflow:auto; padding-bottom:110px; box-sizing:border-box;';

  var closeBtn = document.createElement('button');
  closeBtn.textContent = '✕ Close';
  closeBtn.style.cssText = [
    // in the same corner as the Ledger button that opened it, so the same spot opens and closes
    'position:fixed', 'right:16px', 'bottom:16px', 'z-index:2147483001',
    'background:var(--surface)', 'color:var(--text)', 'border:1px solid var(--border-strong)',
    'border-radius:999px', 'padding:11px 16px', 'font:14px "IBM Plex Sans",system-ui,sans-serif',
    'font-weight:500', 'cursor:pointer', 'box-shadow:var(--shadow)'
  ].join(';');
  closeBtn.addEventListener('click', function () { showOverlay(false); });
  // the page behind stays still while the ledger is open, so there is only one scrollbar
  var pageOverflow = '';
  function showOverlay(on) {
    var root = document.documentElement;
    if (on === (container.style.display !== 'none')) return;
    if (on) { pageOverflow = root.style.overflow; root.style.overflow = 'hidden'; }
    else root.style.overflow = pageOverflow;
    container.style.display = on ? 'block' : 'none';
    if (on) window.dispatchEvent(new CustomEvent('hr-ledger-shown'));
  }

  var app = document.createElement('div');
  app.className = 'wrap';
  app.id = 'app';

  container.appendChild(closeBtn);
  container.appendChild(app);
  (document.body || document.documentElement).appendChild(container);

  window.HRMobileOverlay = {
    show: function () { showOverlay(true); },
    hide: function () { showOverlay(false); },
    toggle: function () { showOverlay(container.style.display === 'none'); },
    isOpen: function () { return container.style.display !== 'none'; }
  };
})();
