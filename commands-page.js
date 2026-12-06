// The "Address-bar commands" page: the ledger's own words first, then every Horse Reality page the address bar can open
// (the list comes from hr-commands.js, the same one the address bar uses).
(function () {
  'use strict';
  try { var th = localStorage.getItem('hrLedgerTheme'); if (th === 'light' || th === 'dark') document.documentElement.setAttribute('data-theme', th); } catch (e) { /* default */ }
  var C = window.HRCommands;
  var LEDGER = [
    ['a horse’s name', 'Open that horse in the ledger (any saved horse whose name contains what you typed)'],
    ['a life number', 'Open the horse with that life number in the ledger'],
    ['stallions', 'The Stallions tab'], ['mares', 'The Mares tab'], ['colts', 'The Colts tab'], ['fillies', 'The Fillies tab'],
    ['herd', 'My Herd'], ['retired', 'Retired horses'], ['others', 'Other players’ horses'], ['analytics', 'Analytics'],
    ['calc', 'The Foal Calculator'], ['settings', 'The ledger’s own Settings (for the game’s account settings use account)'],
    ['panel', 'Open the ledger in the browser’s side panel']
  ];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function title(s) { return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); }
  var list = document.getElementById('list'), nav = document.getElementById('nav'), box = document.getElementById('q');
  var groups = [{ id: 'ledger', name: 'In the ledger', rows: LEDGER.map(function (r) { return { comm: r[0], desc: r[1], url: '', ledger: true }; }) }];
  C.CATEGORIES.forEach(function (cat) {
    var rows = C.list().filter(function (c) { return c.category === cat && !/^comps /.test(c.comm); }).concat(cat === 'Competitions' ? C.list().filter(function (c) { return c.comm === 'comps all'; }) : []);
    if (rows.length) groups.push({ id: cat.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: cat === 'General' ? 'Horse Reality: general' : 'Horse Reality: ' + cat.toLowerCase(), rows: rows });
  });
  function draw() {
    var q = C.norm(box.value), shown = 0;
    list.innerHTML = ''; nav.innerHTML = '';
    groups.forEach(function (g) {
      var rows = q ? g.rows.filter(function (r) { return C.norm(r.comm + ' ' + r.desc).indexOf(q) > -1; }) : g.rows;
      if (!rows.length) return;
      shown += rows.length;
      var a = document.createElement('a'); a.href = '#' + g.id; a.textContent = g.name; nav.appendChild(a);
      list.insertAdjacentHTML('beforeend', '<h2 id="' + g.id + '">' + esc(g.name) + '</h2><ul class="cmds">' + rows.map(function (r) {
        return '<li><code>' + 'hrl ' + esc(r.comm) + '</code><span class="d">' + esc(r.desc) + '</span>' +
          (r.url ? '<a class="go" href="' + esc(r.url) + '" target="_blank" rel="noopener">Open</a>' : '') + '</li>';
      }).join('') + '</ul>');
    });
    if (!shown) list.innerHTML = '<p class="none">No command fits “' + esc(box.value) + '”.</p>';
  }
  box.addEventListener('input', draw);
  draw();
  document.getElementById('sorts').innerHTML = Object.keys(C.CLUB_SORTS).map(function (s) { return '<code>' + esc(s) + '</code>'; }).join(' ');
  var breeds = Object.keys(C.BREEDS).sort().map(function (b) { return '<code>' + esc(b) + '</code>'; }).join(' ');
  document.getElementById('breeds').innerHTML = breeds;
  document.getElementById('compBreeds').innerHTML = breeds;
})();
