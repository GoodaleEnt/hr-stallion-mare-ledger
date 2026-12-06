// Quick commands for the address bar ("hrl vet", "hrl comps arabian", "hrl shows club friesian lowest entry") and the Commands page.
// Shared by background.js (importScripts) and commands.html, so the two always agree. The list of game pages and the numbers
// of the breeds follow HRToolkit's "Quick Search Commands".
(function (global) {
  'use strict';
  var V2 = 'https://v2.horsereality.com', WWW = 'https://www.horsereality.com';
  // [category, command, address, what it opens]; @V2 and @WWW stand for the two Horse Reality addresses
  var RAW = [
    ["General", "stalls", "@WWW/horses", "Your stalls - Your horses in stalls at your stable"],
    ["General", "store", "@WWW/equistore", "Equistore - Shop for items and tack"],
    ["General", "inventory", "@WWW/inventory", "Inventory - Your items, equipment, and backgrounds"],
    ["General", "fitting", "@V2/fitting-room", "Fitting room - View and equip backgrounds"],
    ["General", "bank", "@V2/bank", "Bank - Your savings account"],
    ["General", "exchange", "@V2/currency-exchange", "Currency Exchange - Buy and sell DP/HRC"],
    ["General", "vet", "@V2/veterinary", "Veterinary - Ultrasounds and other tests"],
    ["General", "school", "@V2/ridingschool", "Riding school - Train your account"],
    ["General", "lab", "@V2/laboratory", "Laboratory - Colour/genetics testing"],
    ["General", "foundation", "@WWW/foundation-breeder", "Foundation breeder"],
    ["General", "clubs", "@V2/clubs", "Clubs - Browse and join clubs"],
    ["General", "retirement", "@V2/retirement", "Retirement - Retire and view your retired horses"],
    ["General", "airport", "@V2/airport", "Airport - Travel between continents"],
    ["General", "wildlife", "@V2/wildlife-park", "Wildlife park - The wildlife park"],
    ["General", "office", "@V2/market/office", "Your office - Manage your sales, offers, and stud listings"],
    ["General", "noti", "@WWW/notifications", "Notifications - Your notifications"],
    ["General", "messages", "@WWW/messages", "Messages - Inbox and conversations"],
    ["Settings", "settings", "@V2/user/settings/account", "Settings - Manage your account settings"],
    ["Settings", "settings billing", "@V2/user/settings/billing", "Settings - Manage billing settings and premium membership history"],
    ["Settings", "settings noti", "@V2/user/settings/notifications", "Settings - Manage your notification settings"],
    ["Settings", "settings blocked", "@V2/user/settings/blocked", "Settings - Manage your blocked users"],
    ["Bookmarks", "bookmarks", "@V2/bookmarks", "Bookmarks - All your bookmarks"],
    ["Bookmarks", "bookmarks horses", "@V2/bookmarks/horse", "Horses - Your bookmarked horses"],
    ["Bookmarks", "bookmarks players", "@V2/bookmarks/player", "Players - Your bookmarked players"],
    ["Foals", "foal pasture", "@V2/foal-pastures", "Foal pasture - Your foal pasture"],
    ["Foals", "foal calendar", "@V2/foal-calendar", "Foal calendar - Your foal calendar"],
    ["Shows", "shows", "@V2/conformation-shows/game-hosted", "Conformation shows - All game hosted conformation shows"],
    ["Shows", "shows club", "@V2/conformation-shows/club-hosted", "Conformation shows - All club hosted conformation shows"],
    ["Competitions", "comps all", "@V2/competitions/all/discipline", "Competitions - All discipline competitions open to all breeds"],
    ["Sales", "sales", "@V2/market/office/my-sales/horses", "Sales & Trades - All your horses listed for sale or trade"],
    ["Sales", "sales vials", "@V2/market/office/my-sales/semen", "Sales & Trades - All your semen vials listed for sale"],
    ["Sales", "sales items", "@V2/market/office/my-sales/items", "Sales & Trades - All your items listed for sale"],
    ["Sales", "offers", "@V2/market/office/my-offers", "Offers - All your active offers on auctions"],
    ["Studs", "studs", "@V2/market/office/my-studs", "Studs - Your stallions listed for public stud"],
    ["Studs", "studs priv", "@V2/market/office/my-studs?show_private=0&show_private=1", "Studs - Your stallions listed for private stud"],
    ["Studs", "studs in", "@V2/market/office/incoming-private/studs", "Studs - Your incoming private studs"],
    ["Studs", "studs vials", "@V2/freezer", "Studs - Your semen vial freezer"],
    ["Incoming Trades", "priv", "@V2/market/office/incoming-private", "Incoming Trades & Sales - Your incoming private trades"],
    ["Incoming Trades", "priv studs", "@V2/market/office/incoming-private/studs", "Incoming Trades & Sales - Your incoming private studs"],
    ["Incoming Trades", "priv sales", "@V2/market/office/incoming-private/horses", "Incoming Trades & Sales - Your incoming private horse trades"],
    ["Incoming Trades", "priv vials", "@V2/market/office/incoming-private/semen", "Incoming Trades & Sales - Your incoming private semen vial trades"],
    ["Marketplace", "market", "@V2/market/explore/horses", "Marketplace - All horses for sale on the market"],
    ["Marketplace", "market studs", "@V2/market/explore/studs-and-semen", "Marketplace - All studs & vials for sale on the market"],
    ["Marketplace", "market items", "@V2/market/explore/items", "Marketplace - All items for sale on the market"],
    ["Create Listings", "list", "@V2/market/office/my-sales/horses/create", "Create Listings - List a horse for sale"],
    ["Create Listings", "list vial", "@V2/market/office/my-sales/items/create", "Create Listings - List a semen vial for sale"],
    ["Create Listings", "list item", "@V2/market/office/my-sales/items/create", "Create Listings - List an item for sale"],
    ["Create Listings", "list stud", "@V2/market/office/my-studs/create", "Create Listings - List a stallion for stud"]
  ];
  var BREED_IDS = {"akhal teke":"1","arabian":"2","brabant":"4","brumby":"30","camargue":"22","cleveland bay":"26","exmoor pony":"6","finnhorse":"29","fjord":"7","friesian":"5","haflinger":"8","icelandic":"20","irish cob":"10","kathiawari":"35","kladruber":"25","knabstrupper":"27","lipizzaner":"3","lusitano":"28","mongolian":"34","mustang":"15","namib":"32","noriker":"17","norman cob":"19","oldenburg":"18","pantaneiro":"33","pura raza española":"11","quarter horse":"13","shetland pony":"14","shire":"12","suffolk punch":"24","thoroughbred":"31","trakehner":"23","welsh pony":"21"};
  var CLUB_SORTS = { 'highest prize': 'highest-day-champion', 'lowest entry': 'lowest-entry-fee' };
  var CATEGORIES = ['General', 'Shows', 'Competitions', 'Sales', 'Foals', 'Studs', 'Incoming Trades', 'Create Listings', 'Marketplace', 'Settings', 'Bookmarks'];
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9à-ɏ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function fix(u) { return String(u).replace('@V2', V2).replace('@WWW', WWW); }
  function title(s) { return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }); }
  var all = null;
  // every command: { category, comm, url, desc }; "commands" opens the Commands page of the ledger itself (url '')
  function list() {
    if (all) return all;
    all = [{ category: 'General', comm: 'commands', url: '', desc: 'Commands - the list of everything you can type here' }];
    RAW.forEach(function (r) { all.push({ category: r[0], comm: r[1], url: fix(r[2]), desc: r[3] }); });
    all.push({ category: 'Shows', comm: 'shows club', url: V2 + '/conformation-shows/club-hosted', desc: 'Conformation shows - All club hosted conformation shows (add a breed and a sort: shows club friesian lowest entry)' });
    all.push({ category: 'Competitions', comm: 'comps', url: V2 + '/competitions', desc: 'Competitions - All discipline competitions (add a breed: comps arabian)' });
    all.push({ category: 'Settings', comm: 'account', url: V2 + '/user/settings/account', desc: 'Settings - Manage your account settings (the game’s; "settings" alone opens the ledger’s own Settings)' });
    Object.keys(BREED_IDS).forEach(function (b) {
      all.push({ category: 'Competitions', comm: 'comps ' + b, url: V2 + '/competitions/' + BREED_IDS[b] + '/discipline', desc: 'Competitions - ' + title(b) + ' discipline competitions' });
    });
    all.push({ category: 'Competitions', comm: 'comps all', url: V2 + '/competitions/all/discipline', desc: 'Competitions - All discipline competitions open to all breeds' });
    return all;
  }
  var breedNames = null, sortNames = null;
  function names() {
    if (!breedNames) {
      breedNames = Object.keys(BREED_IDS).sort(function (a, b) { return b.length - a.length; });
      sortNames = Object.keys(CLUB_SORTS).sort(function (a, b) { return b.length - a.length; });
    }
  }
  // "shows club friesian lowest entry" (breed and sort in any order) -> the club shows address, or null when it is not about club shows
  function clubUrl(text) {
    names();
    var t = norm(text);
    if (t.indexOf('shows club') !== 0) return null;
    t = t.replace('shows club', '').trim();
    var q = ['clubs=all'], i, n;
    for (i = 0; i < sortNames.length; i++) if (t.indexOf(sortNames[i]) > -1) { q.push('sort=' + CLUB_SORTS[sortNames[i]]); t = t.replace(sortNames[i], '').trim(); break; }
    for (i = 0; i < breedNames.length; i++) { n = norm(breedNames[i]); if (t.indexOf(n) > -1) { q.push('breed=' + BREED_IDS[breedNames[i]]); t = t.replace(n, '').trim(); break; } }
    return V2 + '/conformation-shows/club-hosted?' + q.join('&');
  }
  // what to suggest while "shows club ..." is being typed: the next breeds or sorts that can be added
  function clubSuggest(text) {
    names();
    var t = norm(text);
    if (t.indexOf('shows club') !== 0) return [];
    var rest = t.replace('shows club', '').trim(), out = [], base = String(text).trim();
    var hasBreed = breedNames.some(function (b) { return rest.indexOf(norm(b)) > -1; }), hasSort = sortNames.some(function (s) { return rest.indexOf(s) > -1; });
    if (!rest) {
      ['friesian', 'arabian', 'mustang'].forEach(function (b) { out.push({ comm: base + ' ' + b, desc: 'Club shows - only ' + title(b) }); });
      sortNames.slice().reverse().forEach(function (s) { out.push({ comm: base + ' ' + s, desc: 'Club shows - sorted by ' + s }); });
      return out;
    }
    if (!hasBreed) {
      var word = rest; sortNames.forEach(function (s) { word = word.replace(s, ''); }); word = word.trim();
      breedNames.filter(function (b) { return word && norm(b).indexOf(word) > -1; }).slice(0, 5).forEach(function (b) {
        out.push({ comm: 'shows club ' + b + (hasSort ? ' ' + sortNames.filter(function (s) { return rest.indexOf(s) > -1; })[0] : ''), desc: 'Club shows - only ' + title(b) });
      });
    }
    if (!hasSort && (hasBreed || !out.length)) sortNames.slice().reverse().forEach(function (s) { out.push({ comm: base + ' ' + s, desc: 'Club shows - sorted by ' + s }); });
    return out;
  }
  // The commands that fit what was typed, best first: the whole command, then commands that start with it, then ones where each
  // typed word starts a word of the command or its description, then ones that contain it.
  function search(text, limit) {
    var q = norm(text), words = q.split(' ').filter(Boolean), res = [];
    if (!q) return [];
    list().forEach(function (c) {
      var name = norm(c.comm), desc = norm(c.desc), rank = -1;
      if (name === q) rank = 0;
      else if (name.indexOf(q) === 0) rank = 1;
      else if (words.every(function (w) { return (' ' + name).indexOf(' ' + w) > -1; })) rank = 2;
      else if (name.indexOf(q) > -1) rank = 3;
      else if (words.every(function (w) { return (' ' + desc).indexOf(' ' + w) > -1; })) rank = 4;
      if (rank > -1) res.push({ c: c, rank: rank });
    });
    res.sort(function (a, b) { return a.rank - b.rank || a.c.comm.length - b.c.comm.length || a.c.comm.localeCompare(b.c.comm); });
    return res.slice(0, limit || 8).map(function (x) { return x.c; });
  }
  // what pressing Enter on a typed command does: { url } for a Horse Reality page, { page: 'commands' } for the list, or null
  function resolve(text, exactOnly) {
    var t = norm(text);
    if (!t) return null;
    var club = clubUrl(text);
    if (club) return { url: club };
    var exact = list().filter(function (c) { return norm(c.comm) === t; })[0];
    if (exact) return exact.url ? { url: exact.url } : { page: 'commands' };
    if (exactOnly) return null;
    // "comps arab" and the like: the first command that starts with what was typed
    var hit = search(text, 1)[0];
    if (hit && norm(hit.comm).indexOf(t) === 0) return hit.url ? { url: hit.url } : { page: 'commands' };
    return null;
  }

  global.HRCommands = { list: list, search: search, resolve: resolve, clubSuggest: clubSuggest, clubUrl: clubUrl, norm: norm, BREEDS: BREED_IDS, CLUB_SORTS: CLUB_SORTS, CATEGORIES: CATEGORIES };
})(typeof self !== 'undefined' ? self : this);
