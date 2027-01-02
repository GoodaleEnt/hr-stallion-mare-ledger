(function () {
  'use strict';

  // "Extension context invalidated": after the extension is updated or reloaded, a Horse Reality tab that was already open keeps
  // the old script, which can no longer reach the extension. That is harmless (reload the page), so it must not fill the
  // extension's error list.
  window.addEventListener('error', function (e) { if (/Extension context invalidated/i.test(String((e && e.message) || ''))) e.preventDefault(); });
  window.addEventListener('unhandledrejection', function (e) { if (/Extension context invalidated/i.test(String((e && e.reason && e.reason.message) || (e && e.reason) || ''))) e.preventDefault(); });

  // --- Horse Reality's own JSON API, fetched directly — same technique
  // HRToolkit (a well-established community extension) uses instead of
  // scraping the rendered page: read the CSRF token HR already exposes to
  // its own page JS via a cookie, and call the same endpoints its SPA
  // calls. This sidesteps the shadow-DOM markup entirely.
  function getAuthData() {
    try {
      var cookies = document.cookie.split(';');
      for (var i = 0; i < cookies.length; i++) {
        var eq = cookies[i].indexOf('=');
        if (eq === -1) continue;
        var name = cookies[i].slice(0, eq).trim();
        if (name !== 'hr_auth_production_access_payload') continue;
        var jwt = cookies[i].slice(eq + 1);
        var payloadB64 = jwt.split('.')[1];
        var b64 = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
        var json = decodeURIComponent(atob(b64).split('').map(function (c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(json);
      }
    } catch (e) {}
    return {};
  }
  function parseHorseIdFromUrl() {
    var m = location.pathname.match(/\/horses\/(\d+)(?:\/|$)/);
    return m ? m[1] : null;
  }
  function fetchHorseJson(path) {
    var auth = getAuthData();
    return fetch('https://v2.horsereality.com' + path, {
      method: 'GET',
      credentials: 'include',
      headers: { 'x-csrf-token': auth.hr_csrf || '', accept: 'application/json', 'content-type': 'application/json' }
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function cleanText(el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function lifeNumberFromUrl(url) {
    if (!url) return '';
    var m = url.match(/\/horses\/(\d+)\//);
    return m ? m[1] : '';
  }
  function parseHorseLabel(a) {
    if (!a) return '';
    var text = a.textContent || '';
    text = text.replace(/ↆ/g, '');
    text = text.replace(/^\s*!/, '').replace(/\s*\|\s*$/, '');
    return text.replace(/\s+/g, ' ').trim();
  }
  function parseScore(strongEl) {
    var text = cleanText(strongEl);
    if (!text) return { score: null, raw: '' };
    var parts = text.split('|');
    var last = parseFloat(parts[parts.length - 1]);
    // a foal's score is out of 100; a larger number means the wrong figure was read
    return { score: isNaN(last) || last > 100 ? null : last, raw: text };
  }
  function parseBankDate(text) {
    var m = text.match(/(\d{2})-(\d{2})-(\d{4})/);
    if (!m) return '';
    return m[3] + '-' + m[2] + '-' + m[1];
  }
  function currencyFromCell(cell) {
    var img = cell ? cell.querySelector('img') : null;
    var src = img ? (img.getAttribute('src') || '') : '';
    if (/delta/i.test(src)) return 'DP';
    if (/foundation/i.test(src)) return 'FT';
    if (/wildlife/i.test(src)) return 'WT';
    return 'HRC';
  }

  // --- Source 1: a stallion's Offspring table (.stable_block .row_960) ---
  function scrapeOffspringRows() {
    var rows = document.querySelectorAll('.stable_block .row_960');
    var out = [];
    rows.forEach(function (row) {
      var col200 = row.querySelectorAll(':scope > .col_200');
      var col150 = row.querySelectorAll(':scope > .col_150');
      var col100 = row.querySelectorAll(':scope > .col_100');

      var foalA = col200[0] ? col200[0].querySelector('a') : null;
      var damA = col200[1] ? col200[1].querySelector('a') : null;
      var breederA = col150[1] ? col150[1].querySelector('a') : null;
      var statusText = col100[1] ? cleanText(col100[1]) : '';
      var scoreInfo = col200[0] ? parseScore(col200[0].querySelector('strong')) : { score: null, raw: '' };
      var foalImg = col100[0] ? col100[0].querySelector('.himage_tiny img') : null;

      if (!damA) return;

      out.push({
        mareName: parseHorseLabel(damA),
        mareUrl: damA.href || '',
        mareLifeNumber: lifeNumberFromUrl(damA.href),
        breederName: cleanText(breederA),
        breederUrl: breederA ? breederA.href : '',
        foalName: parseHorseLabel(foalA),
        foalUrl: foalA ? foalA.href : '',
        foalImageUrl: foalImg ? (foalImg.getAttribute('src') || '') : '',
        foalScore: scoreInfo.score,
        status: statusText || 'Foal Born'
      });
    });
    return out;
  }

  // --- Source 2: the account Bank/transactions table (tr.bank-table) ---
  function scrapeBankRows() {
    var rows = document.querySelectorAll('tr.bank-table');
    var out = [];
    rows.forEach(function (row) {
      var cells = row.querySelectorAll('td');
      if (cells.length < 4) return;
      if (cleanText(cells[0]) !== 'IN') return;
      var descCell = cells[2];
      var descText = descCell.textContent || '';
      if (descText.indexOf('used your stud service to breed') === -1) return;
      var links = descCell.querySelectorAll('a');
      if (links.length < 3) return;
      var breederA = links[0], mareA = links[1], stallionA = links[2];
      var price = parseInt(cleanText(cells[1]).replace(/\D/g, ''), 10);

      out.push({
        stallionName: cleanText(stallionA),
        stallionUrl: stallionA.href,
        stallionLifeNumber: lifeNumberFromUrl(stallionA.href),
        mareName: cleanText(mareA),
        mareUrl: mareA.href,
        mareLifeNumber: lifeNumberFromUrl(mareA.href),
        breederName: cleanText(breederA),
        breederUrl: breederA.href,
        price: isNaN(price) ? null : price,
        currency: currencyFromCell(cells[1]),
        date: parseRowDate(cleanText(cells[3]))
      });
    });
    return out;
  }

  // Purchases show up on the bank page as OUTgoing rows: "You have bought
  // <horse> from <seller> for 50 000 HRC and paid an additional 500 HRC for
  // transport." Only the horse link, price and (optional) transport fee are
  // needed. Amounts use spaces/NBSP as thousands separators.
  function parseAmountAndCurrency(m, fallback) {
    var amount = parseInt(m[1].replace(/\D/g, ''), 10);
    var cur = (m[2] || '').toUpperCase();
    return { amount: isNaN(amount) ? 0 : amount, currency: (HRLib.CURRENCIES || []).indexOf(cur) > -1 ? cur : fallback };
  }
  // Breeding a mare to someone else's stallion shows as an OUTgoing bank row:
  // "You paid 35 000 HRC + 1 000 HRC for transport to Ambre to breed !Its A Sign with the stud 73.4 | JS Antares."
  function toInt(text) { var n = parseInt(String(text || '').replace(/[^0-9]/g, ''), 10); return isNaN(n) ? 0 : n; }
  function scrapeStudFeesPaid() {
    var out = [];
    document.querySelectorAll('tr.bank-table').forEach(function (row) {
      var cells = row.querySelectorAll('td');
      if (cells.length < 4 || cleanText(cells[0]) !== 'OUT') return;
      var text = cleanText(cells[2]);
      var m = /You paid ([0-9\s\u00a0]+?)\s*([A-Z]{2,4})(?: \+ ([0-9\s\u00a0]+?)\s*[A-Z]{2,4} for transport)? to (.+?) to breed (.+?) with the stud (.+?)\.?$/.exec(text);
      if (!m) return;
      var horseLinks = [];
      cells[2].querySelectorAll('a').forEach(function (a) { if (lifeNumberFromUrl(a.href || '')) horseLinks.push(a); });
      var stallionA = horseLinks.length ? horseLinks[horseLinks.length - 1] : null;
      var mareA = horseLinks.length > 1 ? horseLinks[0] : null;
      out.push({
        fee: toInt(m[1]), currency: (HRLib.CURRENCIES || []).indexOf(m[2]) > -1 ? m[2] : 'HRC', transport: m[3] ? toInt(m[3]) : 0,
        studOwner: m[4].trim(), mareName: m[5].trim(), mareLife: mareA ? lifeNumberFromUrl(mareA.href) : '',
        stallionName: m[6].trim(), stallionLife: stallionA ? lifeNumberFromUrl(stallionA.href) : '', date: parseRowDate(cleanText(cells[3]))
      });
    });
    return out;
  }
  // Sales appear as INcoming bank rows naming one of your horses (not a stud fee).
  // The amount column is what you were paid. The wording isn't relied on beyond
  // "sold"/"bought" plus a link to a horse; the first /user/ link is taken as the buyer.
  function scrapeSales() {
    var out = [];
    document.querySelectorAll('tr.bank-table').forEach(function (row) {
      var cells = row.querySelectorAll('td');
      if (cells.length < 4 || cleanText(cells[0]) !== 'IN') return;
      var text = cleanText(cells[2]);
      if (text.indexOf('used your stud service to breed') > -1) return;
      if (!/sold|bought/i.test(text)) return;
      var horseA = null, buyerA = null;
      cells[2].querySelectorAll('a').forEach(function (a) {
        var href = a.href || '';
        if (!horseA && lifeNumberFromUrl(href)) horseA = a;
        else if (!buyerA && href.indexOf('/user/') > -1) buyerA = a;
      });
      if (!horseA) return;
      var price = parseInt(cleanText(cells[1]).replace(/[^0-9]/g, ''), 10);
      if (!price) return;
      var when = cleanText(cells[3]);
      out.push({
        lifeNumber: lifeNumberFromUrl(horseA.href), name: parseHorseLabel(horseA), price: price,
        currency: currencyFromCell(cells[1]), date: parseRowDate(when), buyer: buyerA ? cleanText(buyerA) : ''
      });
    });
    return out;
  }
  // Rows that look like a purchase but could not be read (the wording is reported once, so it can be fixed)
  var unreadPurchases = [];
  function scrapePurchases() {
    var out = [];
    unreadPurchases = [];
    document.querySelectorAll('tr.bank-table').forEach(function (row) {
      var cells = row.querySelectorAll('td');
      if (cells.length < 4 || cleanText(cells[0]) !== 'OUT') return;
      var text = cleanText(cells[2]);
      // "You have bought ..." or, for a horse you made an offer on, "You placed an offer of 300 000 HRC on <horse> with foal <foal>
      // and paid an additional 500 HRC for transport"
      var isOffer = /\bplaced an offer of\b/i.test(text);
      if (!isOffer && !/\b(bought|purchased)\b/i.test(text)) return;
      // the horse is the first link that points at a horse (the seller's link may come before it)
      var horseA = null;
      cells[2].querySelectorAll('a').forEach(function (a) { if (!horseA && lifeNumberFromUrl(a.href || '')) horseA = a; });
      var life = horseA ? lifeNumberFromUrl(horseA.href) : '';
      if (!life) { unreadPurchases.push(text); return; }
      var fallback = currencyFromCell(cells[1]);
      // take the horse's own name out first, so a name with "for" in it cannot be taken for the price
      var clean = text.split(cleanText(horseA)).join(' ');
      var money = '([0-9\\s\\u00a0.,]+?)\\s*([A-Za-z]{2,4})\\b';
      var price = (isOffer ? new RegExp('\\boffer of\\s+' + money, 'i') : new RegExp('\\bfor\\s+' + money, 'i')).exec(clean);
      var ship = new RegExp('(?:additional|extra|plus|and|\\+)\\s+' + money + '\\s*(?:for\\s+)?(?:the\\s+)?(?:transport|shipping|delivery)', 'i').exec(clean)
        || new RegExp('(?:transport|shipping|delivery)(?:\\s+fee)?(?:\\s+of)?\\s+' + money, 'i').exec(clean);
      var sh = ship ? parseAmountAndCurrency(ship, fallback) : { amount: 0, currency: fallback };
      var p = price ? parseAmountAndCurrency(price, fallback) : { amount: 0, currency: fallback };
      // the wording was not recognised: the amount column is what was paid in all
      if (!p.amount) {
        var total = toInt(cleanText(cells[1]));
        if (total) p = { amount: Math.max(0, total - sh.amount), currency: fallback };
      }
      if (!p.amount && !sh.amount) { unreadPurchases.push(text); return; }
      out.push({ lifeNumber: life, name: parseHorseLabel(horseA), price: p.amount, currency: p.currency, shipping: sh.amount, shippingCurrency: sh.currency, offer: isOffer });
    });
    if (unreadPurchases.length) console.warn('HR Ledger: bank rows that look like purchases but could not be read:', unreadPurchases);
    return out;
  }

  // --- Source 3: Horse Reality's own horse-detail JSON API ---
  // Names look like "!ↆMonte Cristo|f?" in both the API and the rendered
  // page — the display name is always the first "|"-separated segment once
  // the leading icon-font markers are stripped.
  function parseHorseNameHeader(text) {
    text = String(text || '').replace(/^!/, '');
    text = text.replace(/ↆ/g, '');
    text = text.replace(/\s*\|\s*$/, '');
    return text.replace(/\s+/g, ' ').trim();
  }
  // Runs an optional-enrichment step in isolation: if the API response ever
  // drifts from what this was built against, that must degrade to a
  // missing field, never blow up the whole fetch.
  function safeExtract(fn, fallback) {
    try { return fn(); } catch (e) {
      console.warn('HR Ledger: passport field skipped —', e);
      return fallback;
    }
  }
  var DISCIPLINE_LABELS = {
    reining: 'Western Reining', dressage: 'Dressage', driving: 'Driving',
    endurance: 'Endurance', eventing: 'Eventing', racing: 'Flat Racing',
    showjumping: 'Show Jumping', jumping: 'Show Jumping'
  };
  function disciplineLabel(id) {
    if (DISCIPLINE_LABELS[id]) return DISCIPLINE_LABELS[id];
    return String(id || '').replace(/[-_]/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function buildTrainingText(disciplines) {
    if (!Array.isArray(disciplines) || !disciplines.length) return '';
    return disciplines.map(function (d) {
      var level = (Number(d.currentLevel) || 0) + 1;
      var pct = Math.round((Number(d.currentLevelProgress) || 0) * 100);
      return disciplineLabel(d.id) + ' - Level ' + level + '/10 - ' + pct + '%';
    }).join(', ');
  }
  function buildPredicatesText(predicates) {
    if (!Array.isArray(predicates) || !predicates.length) return '';
    return predicates.map(function (p) {
      return typeof p === 'string' ? p : (p && p.name) || JSON.stringify(p);
    }).join(', ');
  }
  // Local time, not UTC — Horse Reality's own UI renders dates in the
  // viewer's local timezone (a "22:00:00Z" timestamp can already read as
  // the next calendar day for players ahead of UTC), and this always runs
  // in the same browser/timezone as the person viewing the dashboard.
  // The API's birthdate may carry the exact time of birth. Kept as milliseconds when it does, so a horse's age can
  // follow Horse Reality's own 32-hour months exactly.
  function parseBirthAt(iso) {
    if (!iso || !/\d{1,2}:\d{2}/.test(String(iso))) return null;
    var t = new Date(iso).getTime();
    return isNaN(t) ? null : t;
  }
  function formatBirthdate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return String(d.getDate()).padStart(2, '0') + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }
  // Location isn't its own API field — it's encoded in the profile
  // background image's filename (".../profilebg_north-america.jpg").
  function parseLocationFromImages(imageFull) {
    if (!Array.isArray(imageFull)) return '';
    for (var i = 0; i < imageFull.length; i++) {
      var m = /profilebg_([a-z0-9-]+)\.\w+/i.exec((imageFull[i] && imageFull[i].url) || '');
      if (m) {
        return m[1].split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
      }
    }
    return '';
  }
  function horseProfileUrl(lifeNumber) {
    return 'https://www.horsereality.com/horses/' + lifeNumber + '/';
  }
  function userProfileUrl(id) {
    return id ? 'https://v2.horsereality.com/user/' + id + '/' : '';
  }
  // The passport's pedigree only carries each ancestor's life number — the
  // actual name/score/breeder comes from the sibling `related.horses` list.
  function resolveAncestor(ref, relatedHorses) {
    if (!ref || !ref.lifeNumber) return null;
    var full = (relatedHorses || []).find(function (h) { return h.lifeNumber === ref.lifeNumber; });
    return {
      name: full ? parseHorseNameHeader(full.name) : '',
      url: horseProfileUrl(ref.lifeNumber),
      lifeNumber: ref.lifeNumber,
      scoreRaw: full ? (full.tagline || '') : '',
      estate: full && full.breeder ? (full.breeder.estateName || '') : ''
    };
  }
  // The passport's pedigree is walked as deep as the API provides it (each
  // ancestor node may carry its own sire/dam), keeping only life numbers —
  // names come from the sibling `related.horses` list. Drives the dashboard's
  // Foal Calculator; if the API only returns parents this is simply shallow.
  function buildPedigreeTree(node, depthLeft) {
    if (!node || !node.lifeNumber || depthLeft < 1) return null;
    var out = { l: String(node.lifeNumber) };
    var s = buildPedigreeTree(node.sire, depthLeft - 1);
    var d = buildPedigreeTree(node.dam, depthLeft - 1);
    if (s) out.s = s;
    if (d) out.d = d;
    return out;
  }
  function buildPedigreeNames(relatedHorses) {
    var out = {};
    (relatedHorses || []).forEach(function (h) {
      if (h && h.lifeNumber) out[String(h.lifeNumber)] = parseHorseNameHeader(h.name);
    });
    return out;
  }
  function foalSexLabel(sex) {
    if (sex === 'stallion') return 'Colt';
    if (sex === 'mare') return 'Filly';
    return '';
  }
  function toIsoDate(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function buildPregnancyInfo(horse, passportRoot, relatedHorses) {
    if (horse.pregnancyStatus !== 'pregnant') {
      return horse.pregnancyStatus ? { status: horse.pregnancyStatus, dueText: '', sireName: '', sireUrl: '', sireLifeNumber: '' } : null;
    }
    var preg = passportRoot.pregnancy || {};
    var sireInfo = resolveAncestor(preg.sire ? { lifeNumber: preg.sire } : null, relatedHorses);
    var foalLabel = foalSexLabel(preg.sex);
    // Horse Reality gives a delivery date; a covering date is used only if the
    // API happens to expose one under a recognisable name.
    var startKey = ['coveringDate', 'coveredAt', 'inseminationDate', 'inseminatedAt', 'breedingDate', 'startDate', 'startedAt'].find(function (k) { return preg[k]; });
    return {
      deliveryDate: toIsoDate(preg.deliveryDate),
      // the full times, for the time of day the foal is due
      deliveryAt: String(preg.deliveryDate || ''),
      coveredAt: String(preg.coveredDate || ''),
      coveredDate: startKey ? toIsoDate(preg[startKey]) : '',
      status: 'Pregnant' + (foalLabel ? ' (Unborn ' + foalLabel + ')' : ''),
      dueText: preg.deliveryDate ? ('Due ' + formatBirthdate(preg.deliveryDate)) : '',
      sireName: sireInfo ? sireInfo.name : '',
      sireUrl: sireInfo ? sireInfo.url : '',
      sireLifeNumber: preg.sire || ''
    };
  }
  function buildHorseInfoFromApi(lifeNumber, horseResp, passportResp) {
    var horse = horseResp && horseResp.horse ? horseResp.horse : null;
    if (!horse) return null;
    var passportRoot = passportResp && passportResp.horsePassport ? passportResp.horsePassport : {};
    var passport = passportRoot.passport || {};
    var ancestry = passportRoot.ancestry || {};
    var relatedHorses = (passportResp && passportResp.related && passportResp.related.horses) || [];
    var pedigree = ancestry.pedigree || {};
    var genetics = horse.geneticSummary || {};
    var coiValue = (typeof ancestry.coi === 'number') ? ancestry.coi : null;
    var geneticPotential = parseInt(genetics.potential, 10);
    // The horse endpoint's own `related.estates.location` is the direct
    // source; the background-image filename is only a fallback for horses
    // where that isn't present.
    var location = (horseResp.related && horseResp.related.estates && horseResp.related.estates.location) || parseLocationFromImages(horse.imageFull);

    return {
      name: parseHorseNameHeader(horse.name),
      lifeNumber: lifeNumber,
      sex: horse.sex || '',
      breed: horse.breed ? horse.breed.name : '',
      imageUrl: (horse.imagePassport && horse.imagePassport[0] && horse.imagePassport[0].url) || '',
      height: passport.height != null ? (passport.height + ' cm') : '',
      location: location,
      dateOfBirth: formatBirthdate(passport.birthdate),
      birthAt: parseBirthAt(passport.birthdate),
      ownerName: horse.owner ? horse.owner.name : '',
      ownerUrl: horse.owner ? userProfileUrl(horse.owner.id) : '',
      ownerStable: horse.estate ? horse.estate.name : '',
      horseBreederName: horse.breeder ? horse.breeder.name : '',
      horseBreederUrl: horse.breeder ? userProfileUrl(horse.breeder.id) : '',
      horseBreederStable: horse.breeder ? horse.breeder.estateName : '',
      geneticPotential: isNaN(geneticPotential) ? null : geneticPotential,
      conformation: genetics.conformation || '',
      testedColours: genetics.colour || '',
      training: buildTrainingText(horse.disciplines),
      predicates: buildPredicatesText(passport.predicates),
      coi: coiValue,
      coiRaw: coiValue != null ? coiValue.toFixed(2) + '%' : '',
      sire: resolveAncestor(pedigree.sire, relatedHorses),
      dam: resolveAncestor(pedigree.dam, relatedHorses),
      pregnancy: buildPregnancyInfo(horse, passportRoot, relatedHorses),
      pedigreeTree: safeExtract(function () {
        var s = buildPedigreeTree(pedigree.sire, 5), d = buildPedigreeTree(pedigree.dam, 5);
        if (!s && !d) return null;
        var root = { l: String(lifeNumber) };
        if (s) root.s = s;
        if (d) root.d = d;
        return root;
      }, null),
      pedigreeNames: safeExtract(function () { return buildPedigreeNames(relatedHorses); }, {})
    };
  }
  // Recorded into state so a *screenshot of the dashboard* is enough to
  // diagnose a failure on someone else's machine — asking a non-technical
  // player to open DevTools and read the console isn't realistic.
  function fetchAndMergeHorseInfo() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    var auth = getAuthData();
    var hasToken = !!auth.hr_csrf;
    var errors = [];
    Promise.all([
      fetchHorseJson('/api/player/horse/' + id).catch(function (e) { errors.push('horse: ' + (e && e.message || e)); return null; }),
      fetchHorseJson('/api/player/horse/' + id + '/passport').catch(function (e) { errors.push('passport: ' + (e && e.message || e)); return null; })
    ]).then(function (results) {
      var horseInfo = safeExtract(function () { return buildHorseInfoFromApi(id, results[0], results[1]); }, null);
      if (horseInfo) mergeHorseInfo(horseInfo);

      HRStorage.getState(function (state) {
        state.apiDiagnostics = {
          lastCheckedAt: Date.now(),
          lastHorseId: id,
          csrfTokenFound: hasToken,
          ok: hasToken && !errors.length && !!horseInfo,
          errors: errors
        };
        HRStorage.setState(state);
      });
    });
  }

  // --- Source 4: the Notifications log (tr.notifications-table) ---
  // "The covering between [mare] and [stud] has failed, your mare is not
  // pregnant." — this is the only reliable source of failure data, since
  // neither the bank nor the offspring table ever mentions an attempt that
  // didn't result in a foal.
  // Scoped to `tr` generally rather than `tr.notifications-table`
  // specifically — Horse Reality's markup has shifted before (the passport
  // pages moved to a shadow-DOM component entirely), and the notification
  // text itself is distinctive enough that a broader net costs nothing.
  function scrapeFailedCoverings() {
    var out = [];
    document.querySelectorAll('tr').forEach(function (row) {
      var text = row.textContent || '';
      if (text.indexOf('has failed, your mare is not pregnant') === -1) return;
      var links = row.querySelectorAll('a');
      if (links.length < 2) return;
      out.push({
        mareName: parseHorseLabel(links[0]),
        mareUrl: links[0].href,
        mareLifeNumber: lifeNumberFromUrl(links[0].href),
        stallionName: parseHorseLabel(links[1]),
        stallionUrl: links[1].href,
        stallionLifeNumber: lifeNumberFromUrl(links[1].href),
        date: parseRowDate(text)
      });
    });
    return out;
  }
  // The notification's own date: "dd-mm-yyyy" if shown, else "Today"/"Yesterday".
  function parseRowDate(text) {
    var iso = parseBankDate(text || '');
    if (iso) return iso;
    var offset = /\bYesterday\b/i.test(text) ? 1 : (/\bToday\b/i.test(text) ? 0 : null);
    if (offset == null) return '';
    var d = new Date();
    d.setDate(d.getDate() - offset);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function showToast(msg) {
    var el = document.createElement('div');
    el.textContent = msg;
    el.style.cssText = [
      'position:fixed', 'bottom:16px', 'right:16px', 'background:#46592C', 'color:#fff',
      'padding:10px 16px', 'border-radius:8px', 'font:14px system-ui,sans-serif',
      'z-index:2147483647', 'box-shadow:0 4px 14px rgba(0,0,0,.25)'
    ].join(';');
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4000);
  }

  // Pictures are linked, not copied: the ledger saves the address Horse Reality shows the picture at, and the browser loads
  // it from there when the dashboard draws it (the image server allows that). Returns a full https address, or ''.
  function pictureLink(url) {
    if (!url) return '';
    try { var u = new URL(url, location.href); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; }
  }

  // A stallion can first be saved as a lightweight `owned: false` stub (a
  // failed-covering notification or a mare's pregnancy named him). When a
  // page later PROVES he's yours (a bank fee, or his own passport naming you
  // as owner), the stub must be promoted — otherwise the match is found, no
  // new stud is created, and he never appears on the Stallions tab.
  function promoteStubStallion(state, stallionId) {
    var rec = state.stallions.find(function (x) { return x.id === stallionId; });
    if (!rec || rec.owned !== false) return false;
    rec.owned = true;
    return true;
  }

  function mergeIntoLedger() {
    var offspring = scrapeOffspringRows();
    var bank = scrapeBankRows();
    var failedCoverings = scrapeFailedCoverings();
    var purchases = scrapePurchases();
    var sales = scrapeSales();
    var studFees = scrapeStudFeesPaid();
    if (!offspring.length && !bank.length && !failedCoverings.length && !purchases.length && !sales.length && !studFees.length) return;

    HRStorage.getState(function (state) {
      var added = 0, updated = 0, newStuds = 0, failuresMarked = 0, purchasesSaved = 0, salesSaved = 0, feesPaid = 0;
      var offspringStallionId = null;

      // Bank transactions are the one page that PROVES the stud is yours
      // (the fee landed in your own account) — safe to auto-create from.
      bank.forEach(function (row) {
        var stallionId = HRLib.findStallionMatch(state.stallions, row);
        if (!stallionId) {
          var res = HRStorage.upsertStallionByMatch(state, { name: row.stallionName, lifeNumber: row.stallionLifeNumber });
          stallionId = res.id;
          if (res.created) newStuds++;
        } else if (promoteStubStallion(state, stallionId)) {
          newStuds++;
        }
        var result = HRStorage.upsertBreeding(state, stallionId, {
          mareName: row.mareName, mareLifeNumber: row.mareLifeNumber, mareUrl: row.mareUrl,
          breederName: row.breederName, breederUrl: row.breederUrl,
          price: row.price, currency: row.currency, feeType: 'Public',
          date: row.date, status: 'Pending'
        });
        if (result === 'added') added++; else updated++;
      });

      // Viewing a horse's Offspring tab does NOT prove you own it — you
      // could just be browsing someone else's stud. The URL itself carries
      // this horse's life number, so match against that; only UPDATE an
      // already-tracked stallion, never create one from this page alone.
      if (offspring.length) {
        var urlId = parseHorseIdFromUrl();
        var matchId = urlId ? HRLib.findStallionMatch(state.stallions, { stallionLifeNumber: urlId }) : null;
        if (matchId) {
          offspringStallionId = matchId;
          offspring.forEach(function (row) {
            // a foal already recorded another way: line its address up so this row merges instead of doubling
            var rowLife = lifeNumberFromUrl(row.foalUrl);
            (state.breedings[matchId] || []).forEach(function (b) {
              if (rowLife && b.foalUrl && b.foalUrl !== row.foalUrl && HRLib.foalLifeOf(b.foalUrl) === rowLife) b.foalUrl = row.foalUrl;
            });
            // this foal already sits on a covering of this stallion (joined to it earlier): only fill in what is missing
            var have = rowLife && (state.breedings[matchId] || []).find(function (b) { return b.foalUrl && HRLib.foalLifeOf(b.foalUrl) === rowLife; });
            if (have) {
              if (row.foalName && !have.foalName) { have.foalName = row.foalName; updated++; }
              if (row.foalScore && !have.foalScore) { have.foalScore = row.foalScore; updated++; }
              if (have.status !== 'Foal Born' && row.status === 'Foal Born') { have.status = 'Foal Born'; updated++; }
              return;
            }
            var result = HRStorage.upsertBreeding(state, matchId, {
              mareName: row.mareName, mareLifeNumber: row.mareLifeNumber, mareUrl: row.mareUrl,
              breederName: row.breederName, breederUrl: row.breederUrl,
              price: null, currency: 'HRC', feeType: 'Public',
              date: '', status: row.status,
              foalName: row.foalName, foalUrl: row.foalUrl, foalScore: row.foalScore
            });
            if (result === 'added') added++; else updated++;
          });
          // a foal row that belongs to a covering you already have joins it instead of standing alone
          if (HRLib.mergeFoalCoverings(state)) updated++;
        }
      }

      // Only fires when the failed covering used one of YOUR tracked studs —
      // this notification appears on the MARE owner's own feed regardless of
      // whose stud was used, so it's the one reliable signal for tracking a
      // covering that didn't involve one of your own studs. Unlike the rest
      // of this function, it's allowed to create both a lightweight
      // external stud stub (marked `owned: false`, kept out of your own
      // Stallions grid) and the breeding record itself — otherwise a mare
      // bred outside your own studs, or a free self-breeding that never
      // generated a bank transaction, would never get recorded at all.
      failedCoverings.forEach(function (f) {
        if (!f.stallionLifeNumber) return;
        var sid = HRLib.findStallionMatch(state.stallions, { stallionLifeNumber: f.stallionLifeNumber });
        if (!sid) {
          var res = HRStorage.upsertStallionByMatch(state, { name: f.stallionName, lifeNumber: f.stallionLifeNumber, owned: false });
          sid = res.id;
        }
        var list = state.breedings[sid] || [];
        var match = list.find(function (b) {
          return f.mareLifeNumber && b.mareLifeNumber === f.mareLifeNumber && b.status !== 'Failed' && b.status !== 'Foal Born';
        });
        if (match) {
          match.status = 'Failed';
          if (!match.date && f.date) match.date = f.date;
        } else {
          HRStorage.upsertBreeding(state, sid, {
            mareName: f.mareName || '', mareLifeNumber: f.mareLifeNumber, mareUrl: f.mareUrl,
            breederName: state.settings.myUsername || '', breederUrl: '',
            price: null, currency: 'HRC', feeType: 'Public',
            date: f.date || '', status: 'Failed'
          });
        }
        failuresMarked++;
      });

      // What you paid for a horse. Never overwrites a figure you typed in
      // yourself — only fills in a price/shipping that isn't recorded yet.
      purchases.forEach(function (pu) {
        var meta = state.horseMeta[pu.lifeNumber] = Object.assign({}, state.horseMeta[pu.lifeNumber]);
        if (pu.offer) {
          // an offer may have been outbid: keep it aside until the horse is seen to be yours
          var oi = state.horseInfo && state.horseInfo[pu.lifeNumber], oMe = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
          var mine = oi && oMe && String(oi.ownerName || '').trim().toLowerCase() === oMe;
          if (!mine) {
            var pend = { price: pu.price, currency: pu.currency, shipping: pu.shipping, shippingCurrency: pu.shippingCurrency };
            if (JSON.stringify(meta.purchaseOffer) !== JSON.stringify(pend)) { meta.purchaseOffer = pend; purchasesSaved++; }
            return;
          }
        }
        var rec = meta.purchase = Object.assign({}, meta.purchase);
        var changed = false;
        if (pu.price && !rec.price) { rec.price = pu.price; rec.currency = pu.currency; rec.recordedAt = Date.now(); changed = true; }
        if (pu.shipping && !rec.shipping) { rec.shipping = pu.shipping; rec.shippingCurrency = pu.shippingCurrency; changed = true; }
        if (changed) purchasesSaved++;
      });

      // A horse you sold: record the price and date and mark it Sold. A sale already
      // recorded is never overwritten (so restoring a horse to Active sticks).
      sales.forEach(function (sa) {
        var meta = state.horseMeta[sa.lifeNumber] = Object.assign({}, state.horseMeta[sa.lifeNumber]);
        if (meta.sale && meta.sale.price) return;
        meta.sale = { price: sa.price, currency: sa.currency, date: sa.date, buyer: sa.buyer, recordedAt: Date.now() };
        meta.status = 'Sold';
        var rec = state.stallions.find(function (x) { return x.lifeNumber && String(x.lifeNumber) === String(sa.lifeNumber); });
        if (rec) rec.status = 'Sold';
        salesSaved++;
      });

      // Stud fees you paid to breed to someone else's stallion (and the transport)
      studFees.forEach(function (sf) { if (HRLib.applyStudFee(state, sf)) feesPaid++; });

      if (added || updated || newStuds || failuresMarked || purchasesSaved || salesSaved || feesPaid) {
        HRStorage.setState(state, function () {
          var parts = [];
          if (added) parts.push(added + ' new');
          if (updated) parts.push(updated + ' updated');
          if (newStuds) parts.push(newStuds + ' new stud' + (newStuds === 1 ? '' : 's'));
          if (failuresMarked) parts.push(failuresMarked + ' marked failed');
          if (purchasesSaved) parts.push(purchasesSaved + ' purchase' + (purchasesSaved === 1 ? '' : 's') + ' recorded');
          if (salesSaved) parts.push(salesSaved + ' sale' + (salesSaved === 1 ? '' : 's') + ' recorded');
          if (feesPaid) parts.push(feesPaid + ' stud fee' + (feesPaid === 1 ? '' : 's') + ' paid recorded');
          if (unreadPurchases.length) parts.push(unreadPurchases.length + ' purchase row' + (unreadPurchases.length === 1 ? '' : 's') + ' could not be read (see the console)');
          if (parts.length) showToast('HR Ledger: ' + parts.join(', '));
        });
      }

      // Images are fetched and attached afterward, independently — a slow or
      // failed image fetch must never block the data above from saving.
      attachOffspringImages(offspringStallionId, offspring);
      cacheFoalBirthdates(offspringStallionId, offspring);
    });
  }

  // The Offspring table doesn't show when a foal was born. Look each foal up
  // once (Horse Reality's own horse API, same as visiting its page) and keep
  // its birthdate on the breeding record. Capped per page load, skipped for
  // foals already known, and failures are silent.
  var FOAL_LOOKUP_CAP = 12;
  function cacheFoalBirthdates(stallionId, offspring) {
    if (!stallionId) return;
    HRStorage.getState(function (state) {
      var list = state.breedings[stallionId] || [];
      var todo = [];
      offspring.forEach(function (row) {
        var life = lifeNumberFromUrl(row.foalUrl);
        var rec = list.find(function (b) { return HRLib.breedingMatchKey(b) === HRLib.breedingMatchKey(Object.assign({ price: null, date: '' }, row)); });
        if (!life || !rec || rec.dateBorn || todo.some(function (t) { return t.life === life; })) return;
        var info = state.horseInfo[life];
        if (info && info.dateOfBirth) { rec.dateBorn = info.dateOfBirth; if (info.birthAt) rec.bornAt = info.birthAt; todo.changed = true; return; }
        if (todo.length < FOAL_LOOKUP_CAP) todo.push({ life: life, key: HRLib.breedingMatchKey(rec) });
      });
      if (todo.changed) HRStorage.setState(state);
      if (!todo.length) return;
      Promise.all(todo.map(function (t) {
        return fetchHorseJson('/api/player/horse/' + t.life + '/passport').then(function (resp) {
          var root = resp && resp.horsePassport ? resp.horsePassport : {};
          return { life: t.life, key: t.key, birth: root.passport && root.passport.birthdate, bornAt: parseBirthAt(root.passport && root.passport.birthdate) };
        }).catch(function () { return null; });
      })).then(function (results) {
        var found = results.filter(function (r) { return r && r.birth; });
        if (!found.length) return;
        HRStorage.getState(function (fresh) {
          var rows = fresh.breedings[stallionId] || [];
          found.forEach(function (r) {
            var rec = rows.find(function (b) { return HRLib.breedingMatchKey(b) === r.key; });
            var d = new Date(r.birth);
            if (rec && !isNaN(d.getTime())) { rec.dateBorn = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (r.bornAt) rec.bornAt = r.bornAt; }
          });
          HRStorage.setState(fresh);
        });
      });
    });
  }

  // The horse-info API fetch runs on its own schedule (triggered by URL,
  // not DOM readiness), so it merges into storage independently of the
  // synchronous bank/offspring/notifications flow above.
  // Without a username the extension can't tell your horses from anyone
  // else's, and caching a horse page is otherwise silent — so a fresh
  // install would look dead. Nudge once per page load.
  var usernameNudged = false;
  function mergeHorseInfo(horseInfo) {
    HRStorage.getState(function (state) {
      // a horse you removed from the ledger is not saved again (until you allow it under Removed horses)
      if (state.settings && state.settings.ignored && state.settings.ignored[horseInfo.lifeNumber]) return;
      var infoRefreshed = false, passportCached = false, newStud = false;
      var infoStallionId = null;

      // Caching a horse's passport snapshot is NOT an ownership claim — it's
      // just reference data (genetics, pedigree, pregnancy...), so this runs
      // for every horse page you view, yours or not. Skip the write when
      // nothing actually changed, so re-visiting the same horse repeatedly
      // doesn't spam storage writes.
      var existing = state.horseInfo[horseInfo.lifeNumber];
      var existingComparable = existing ? Object.assign({}, existing) : null;
      if (existingComparable) delete existingComparable.capturedAt;
      if (!existingComparable || JSON.stringify(existingComparable) !== JSON.stringify(horseInfo)) {
        HRStorage.upsertHorseInfo(state, horseInfo.lifeNumber, horseInfo);
        passportCached = true;
      }
      // an offer made on this horse that was kept aside is her purchase once she is yours
      (function () {
        var pm = state.horseMeta && state.horseMeta[horseInfo.lifeNumber], pOwn = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
        if (pm && pm.purchaseOffer && pOwn && String(horseInfo.ownerName || '').trim().toLowerCase() === pOwn) {
          var po = pm.purchaseOffer, cur = Object.assign({}, pm.purchase);
          if (po.price && !cur.price) { cur.price = po.price; cur.currency = po.currency; cur.recordedAt = Date.now(); }
          if (po.shipping && !cur.shipping) { cur.shipping = po.shipping; cur.shippingCurrency = po.shippingCurrency; }
          state.horseMeta[horseInfo.lifeNumber] = Object.assign({}, pm, { purchase: cur });
          delete state.horseMeta[horseInfo.lifeNumber].purchaseOffer;
          passportCached = true;
        }
      })();
      // a horse that has been renamed (a name you gave her, or the seller's tagline replaced): breeding records that
      // were saved under the old name take the new one
      if (horseInfo.name) {
        Object.keys(state.breedings || {}).forEach(function (sid) {
          (state.breedings[sid] || []).forEach(function (b) {
            if (String(b.mareLifeNumber) === String(horseInfo.lifeNumber) && b.mareName !== horseInfo.name) { b.mareName = horseInfo.name; passportCached = true; }
          });
        });
      }
      // a horse you had listed that now belongs to someone else has been sold
      if (HRLib.recordSoldByOwner(state, horseInfo.lifeNumber)) passportCached = true;

      var matchId = HRLib.findStallionMatch(state.stallions, { stallionName: horseInfo.name, stallionLifeNumber: horseInfo.lifeNumber });

      // The horse's own API data names its owner directly — if that matches
      // the username configured in Settings, viewing the page IS proof of
      // ownership (stronger than waiting for a bank transaction to land).
      // Only stallions get auto-tracked here; mares surface via "My Mares"
      // once a breeding record exists for them.
      var myName = (state.settings.myUsername || '').trim().toLowerCase();
      if (!myName && !usernameNudged) {
        usernameNudged = true;
        setTimeout(function () { showToast('HR Ledger: set your Horse Reality username in the dashboard so it can track your horses'); }, 4500);
      }
      if (!matchId && horseInfo.sex === 'stallion' && myName && horseInfo.ownerName && horseInfo.ownerName.trim().toLowerCase() === myName) {
        var created = HRStorage.upsertStallionByMatch(state, {
          name: horseInfo.name, lifeNumber: horseInfo.lifeNumber,
          breed: horseInfo.breed, imageUrl: horseInfo.imageUrl
        });
        matchId = created.id;
        newStud = created.created;
      }

      if (matchId && horseInfo.sex === 'stallion' && myName && horseInfo.ownerName && horseInfo.ownerName.trim().toLowerCase() === myName && promoteStubStallion(state, matchId)) {
        newStud = true;
      }

      if (matchId) {
        infoStallionId = matchId;
        var s = state.stallions.find(function (x) { return x.id === matchId; });
        if (horseInfo.name && s.name !== horseInfo.name) { s.name = horseInfo.name; infoRefreshed = true; }
        if (horseInfo.breed && s.breed !== horseInfo.breed) { s.breed = horseInfo.breed; infoRefreshed = true; }
      }

      // A mare's own pregnancy status is a direct, reliable signal for a
      // SUCCESSFUL covering — same reasoning as the failure-notification
      // handling in mergeIntoLedger: track it even when the sire isn't one
      // of your own studs, via a lightweight external stud stub if needed,
      // so a mare bred outside your own studs still shows her history.
      var pregnancyMarked = false;
      if (horseInfo.sex === 'mare' && horseInfo.pregnancy && horseInfo.pregnancy.sireLifeNumber && (horseInfo.pregnancy.status || '').indexOf('Pregnant') === 0) {
        var sireId = HRLib.findStallionMatch(state.stallions, { stallionLifeNumber: horseInfo.pregnancy.sireLifeNumber });
        if (!sireId) {
          var sireRes = HRStorage.upsertStallionByMatch(state, { name: horseInfo.pregnancy.sireName, lifeNumber: horseInfo.pregnancy.sireLifeNumber, owned: false });
          sireId = sireRes.id;
        }
        var sireList = state.breedings[sireId] || [];
        // the newest open covering of her by this stallion (older ones are settled below)
        var pregMatch = null;
        sireList.forEach(function (b) {
          if (b.mareLifeNumber !== horseInfo.lifeNumber || b.status === 'Failed' || b.status === 'Foal Born') return;
          if (!pregMatch || HRLib.coveredAtOf(b) >= HRLib.coveredAtOf(pregMatch)) pregMatch = b;
        });
        if (pregMatch) {
          if (pregMatch.status !== 'Succeeded') { pregMatch.status = 'Succeeded'; pregnancyMarked = true; }
          if (!pregMatch.date) {
            // No covering date anywhere on the page: use the day the mare was
            // first seen in foal (usually the day you bred her), flagged approximate.
            pregMatch.date = horseInfo.pregnancy.coveredDate || toIsoDate(Date.now());
            if (!horseInfo.pregnancy.coveredDate) pregMatch.dateApprox = true;
            pregnancyMarked = true;
          }
        } else {
          HRStorage.upsertBreeding(state, sireId, {
            mareName: horseInfo.name, mareLifeNumber: horseInfo.lifeNumber, mareUrl: horseProfileUrl(horseInfo.lifeNumber),
            // The mare's real owner, not you — otherwise any pregnant mare you
            // merely look at would be listed under My Mares.
            breederName: horseInfo.ownerName || '', breederUrl: '',
            price: null, currency: 'HRC', feeType: 'Public',
            date: horseInfo.pregnancy.coveredDate || toIsoDate(Date.now()), dateApprox: !horseInfo.pregnancy.coveredDate, status: 'Succeeded'
          });
          pregnancyMarked = true;
        }
      }

      if (HRLib.settleCoverings(state)) pregnancyMarked = true;

      // This horse is a foal of one of your mares: make sure her breeding history lists it.
      var foalRecorded = HRLib.recordFoalFromHorse(state, horseInfo);

      if (infoRefreshed || passportCached || newStud || pregnancyMarked || foalRecorded) {
        HRStorage.setState(state, function () {
          if (newStud) {
            showToast('HR Ledger: added ' + horseInfo.name + ' as a new stud');
            // Offspring rows on this same page may have been scraped before
            // the stud existed to attach to — retry now that it does.
            mergeIntoLedger();
          } else if (foalRecorded) {
            showToast('HR Ledger: recorded ' + (horseInfo.name || 'foal') + ' as a foal of ' + ((horseInfo.dam && horseInfo.dam.name) || 'your mare'));
          } else if (pregnancyMarked) {
            showToast('HR Ledger: ' + horseInfo.name + ' marked in foal');
          } else if (passportCached && !existing) {
            showToast('HR Ledger: saved ' + (horseInfo.name || 'horse') + ' to your ledger');
          } else if (infoRefreshed) {
            // A bare passport-cache refresh (no ledger change) stays silent —
            // showing a toast on every single horse page you browse would be noise.
            showToast('HR Ledger: info refreshed');
          }
        });
      }

      attachHorseImage(infoStallionId, horseInfo);

      // Not yours (and not already tracked or dismissed): offer to add it.
      var ownedByMe = myName && horseInfo.ownerName && horseInfo.ownerName.trim().toLowerCase() === myName;
      var meta = state.horseMeta[horseInfo.lifeNumber] || {};
      var s2 = matchId ? state.stallions.find(function (x) { return x.id === matchId; }) : null;
      var alreadyTracked = meta.tracked || (s2 && s2.owned !== false);
      if (myName && !ownedByMe && !alreadyTracked && !meta.declined && !offeredFor[horseInfo.lifeNumber]) {
        offeredFor[horseInfo.lifeNumber] = true;
        showAddPrompt(horseInfo);
      }
    });
  }

  var offeredFor = {};
  function showAddPrompt(horseInfo) {
    var old = document.getElementById('hr-ledger-add-prompt');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'hr-ledger-add-prompt';
    box.style.cssText = [
      'position:fixed', 'bottom:16px', 'right:16px', 'max-width:320px', 'background:#fff', 'color:#222',
      'padding:14px 16px', 'border-radius:8px', 'border:2px solid #46592C', 'font:14px system-ui,sans-serif',
      'z-index:2147483647', 'box-shadow:0 4px 14px rgba(0,0,0,.3)'
    ].join(';');
    var msg = document.createElement('div');
    msg.style.cssText = 'margin-bottom:10px;line-height:1.4';
    var strong = document.createElement('strong');
    strong.textContent = horseInfo.name || ('#' + horseInfo.lifeNumber);
    msg.appendChild(strong);
    msg.appendChild(document.createTextNode(' isn’t one of your horses. Add to your ledger?'));
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
    function btn(label, primary) {
      var b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = 'cursor:pointer;border-radius:6px;padding:6px 12px;font:inherit;border:1px solid #46592C;' +
        (primary ? 'background:#46592C;color:#fff' : 'background:#fff;color:#46592C');
      return b;
    }
    var no = btn('No thanks', false), yes = btn('Add to ledger', true);
    no.onclick = function () { box.remove(); markHorse(horseInfo, false); };
    yes.onclick = function () { box.remove(); markHorse(horseInfo, true); };
    row.appendChild(no);
    row.appendChild(yes);
    box.appendChild(msg);
    box.appendChild(row);
    document.body.appendChild(box);
  }

  function markHorse(horseInfo, add) {
    HRStorage.getState(function (state) {
      var life = horseInfo.lifeNumber;
      var meta = state.horseMeta[life] = Object.assign({}, state.horseMeta[life]);
      if (!add) {
        meta.declined = true;
        HRStorage.setState(state);
        return;
      }
      meta.tracked = true;
      delete meta.declined;
      HRStorage.setState(state, function () {
        showToast('HR Ledger: added ' + (horseInfo.name || 'horse') + ' to Other Horses');
      });
    });
  }

  // Best-effort, fire-and-forget. Re-reads a FRESH copy of state once the
  // fetches resolve (rather than reusing the closure above) so this can
  // never race a write that happened while the fetches were in flight.
  function attachOffspringImages(stallionId, offspring) {
    if (!stallionId) return;
    var jobs = [];
    HRStorage.peekState(function (pst) {
      var plist = pst.breedings[stallionId] || [];
      offspring.forEach(function (row) {
        var k = HRLib.breedingMatchKey(row), rec = plist.find(function (b) { return HRLib.breedingMatchKey(b) === k; });
        // already linked, or an older saved copy that is still good: nothing to write
        if (rec && ((rec.foalImageStored && !rec.foalImageUrl) || (rec.foalImageUrl && rec.foalImageUrl === pictureLink(row.foalImageUrl)))) row.__stored = true;
      });
      runOffspringImages(stallionId, offspring);
    });
  }
  function runOffspringImages(stallionId, offspring) {
    var links = offspring.filter(function (row) { return !row.__stored && pictureLink(row.foalImageUrl); });
    if (!links.length) return;
    HRStorage.getState(function (state) {
      var list = state.breedings[stallionId] || [], changed = false;
      links.forEach(function (row) {
        var key = HRLib.breedingMatchKey(row);
        var rec = list.find(function (b) { return HRLib.breedingMatchKey(b) === key; });
        if (rec) { rec.foalImageUrl = pictureLink(row.foalImageUrl); changed = true; }
      });
      if (changed) HRStorage.setState(state);
    });
  }

  // Saves the link to the horse's picture, not just — not just
  // onto a tracked stallion record (if any), but onto its state.horseInfo
  // entry too, so a horse's portrait renders reliably everywhere it's
  // shown (My Mares, Colts & Fillies, search results), not only for owned
  // stallions.
  function attachHorseImage(stallionId, horseInfo) {
    if (!horseInfo || !horseInfo.lifeNumber || !horseInfo.imageUrl) return;
    HRStorage.peekState(function (pst) {
      var cur = pst.horseInfo[horseInfo.lifeNumber];
      // the picture is already saved: do not write it again on every visit, unless the site's
      // picture is a different one now (a horse that has grown up gets a new picture), the saved one was taken while
      // the horse was young and it no longer is, or it was saved before the ledger noted where it came from
      if (cur && !(cur.imageLost && !cur.imageUrl) && (cur.imageStored || cur.imageUrl) && cur.imageSrc === horseInfo.imageUrl && !(cur.imageYoung && !HRLib.isYoungInfo(cur))) return;
      fetchHorseImageNow(stallionId, horseInfo);
    });
  }
  function fetchHorseImageNow(stallionId, horseInfo) {
    var link = pictureLink(horseInfo.imageUrl);
    if (!link) return;
    HRStorage.getState(function (state) {
      var changed = false;
      if (stallionId) {
        var s = state.stallions.find(function (x) { return x.id === stallionId; });
        if (s) { s.imageUrl = link; changed = true; }
      }
      var info = state.horseInfo[horseInfo.lifeNumber];
      if (info) { info.imageUrl = link; info.imageSrc = horseInfo.imageUrl; info.imageYoung = HRLib.isYoungInfo(info); delete info.imageStored; delete info.imageTried; changed = true; }
      if (changed) HRStorage.setState(state);
    });
  }

  // Horse Reality's pages are a client-rendered (Svelte) app: the
  // bank/offspring/notifications markup can take longer than a fixed
  // timeout to hydrate behind all the analytics/ad scripts also loading,
  // and navigating to another horse via the prev/next arrows changes the
  // URL via the History API without a full page reload — so content
  // scripts never re-inject for it. A short, give-up-after-N-tries poll
  // (the old approach) fails on both counts. Instead: watch indefinitely
  // for the trigger elements via MutationObserver (reacts the instant they
  // appear, no matter how slow hydration is), run the merge once, then
  // disconnect — and separately watch the URL itself so an in-app
  // navigation re-arms everything for the next page.
  function tryMergeOnce() {
    var ready = document.querySelector('.stable_block .row_960') || document.querySelector('tr.bank-table') || document.querySelector('tr.notifications-table');
    if (!ready) return false;
    mergeIntoLedger();
    return true;
  }

  function watchForContent() {
    if (tryMergeOnce()) return;

    var observer = new MutationObserver(observerDebounce(function () {
      if (tryMergeOnce()) observer.disconnect();
    }));
    observer.observe(document.documentElement, { childList: true, subtree: true });

    // Safety net so a page that will never show any of our trigger
    // elements doesn't leave an observer running forever.
    setTimeout(function () { observer.disconnect(); }, 60000);
  }

  // A stud owner never gets the "covering has failed" notification for a
  // CUSTOMER's mare — that notification only ever reaches the mare's own
  // owner. Horse Reality resolves a covering within about 6 days, so a
  // "Pending" record that old with no matching "Foal Born" record for the
  // same mare almost certainly failed. Runs on every page load — it's pure
  // computation over already-stored data, no scraping needed.
  var STALE_PENDING_DAYS = 6;
  function sweepStaleFailedCoverings(state) {
    // between day 5 and day 17 a Pending covering may be a real pregnancy not seen yet: only call it failed when her page
    // (saved on day 5 or later) shows she is not in foal, or the longest pregnancy has passed
    return HRLib.settleCoverings(state);
  }
  function sweepAndPersistStaleFailures() {
    HRStorage.getState(function (state) {
      var marked = sweepStaleFailedCoverings(state);
      if (marked) {
        HRStorage.setState(state, function () {
          showToast('HR Ledger: ' + marked + ' marked failed (her page shows no pregnancy, or no foal after 17 days)');
        });
      }
    });
  }

  // Horse Reality's own age display (e.g. "3 years 1 month", in a `#age`
  // element on the horse's own page) is ground truth — it already accounts
  // for aging boosts/Delta Points that a birthdate-based estimate can't
  // see, and matches what the player sees in-game exactly. Scraped
  // straight from the DOM (like the bank/offspring tables) rather than the
  // API, since the API's passport data only exposes a raw birthdate.
  // The age shown on a horse's own page (<p id="age">6 years 3 months</p>) is its real age: owners can age horses up with
  // Delta Points, so it can be well above what the birth date says. The page draws inside shadow roots (web components),
  // so the search goes through them, and it is repeated by the one-second tick until the age has appeared.
  var ageDone = {};
  function findAgeText() {
    var el = deepQuery('#age') || deepQuery('.breed-and-age .age.desktop') || deepQuery('[data-age]');
    var text = el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
    if (text) return text;
    // a table row labelled "Age" (the horse information box)
    var rows = deepQueryAll('tr');
    for (var i = 0; i < rows.length; i++) {
      var cells = rows[i].querySelectorAll('th, td');
      if (cells.length >= 2 && /^age:?$/i.test((cells[0].textContent || '').trim())) { var t = (cells[1].textContent || '').replace(/\s+/g, ' ').trim(); if (t) return t; }
    }
    return '';
  }
  function scrapeAgeFromProfile() {
    var id = parseHorseIdFromUrl();
    if (!id || ageDone[id]) return;
    var text = findAgeText();
    if (!text) return;
    var months = HRLib.parseAgeText(text);
    if (months == null) return;
    ageDone[id] = text;
    HRStorage.getState(function (state) {
      if (!state.horseInfo) state.horseInfo = {};
      var info = state.horseInfo[id];
      if (!info) { info = { lifeNumber: id }; state.horseInfo[id] = info; }
      if (info.ageMonths === months && info.ageText === text) return;
      info.ageMonths = months;
      info.ageText = text;
      info.ageAt = Date.now();
      info.capturedAt = Date.now();
      HRStorage.setState(state);
    });
  }
  function scrapeAndMergeAgeText() {
    var id = parseHorseIdFromUrl();
    if (id) delete ageDone[id]; // a fresh visit reads it again
    scrapeAgeFromProfile();
  }

  // A horse's stats page lists only its latest 25 shows. The best conformation
  // score is kept in the ledger and only ever raised, so it survives once that
  // score drops off the list. Two sources, both feeding the same maximum:
  //  1. Horse Reality's own "Latest 25 show results" rows (.row_460), points in
  //     the third column — breed-type (BT) categories are skipped.
  //  2. If the HRToolkit extension is also installed, its injected "All-time
  //     Confo" / "Current Confo" summary rows — its all-time figure can reach
  //     further back than the 25 listed shows.
  // Show date from a results-row cell: "dd-mm-yyyy", "Today"/"Yesterday",
  // "yyyy-mm-dd" or "5 Mar 2026". Empty string when it isn't a date.
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function parseShowDate(text) {
    text = String(text || '');
    var iso = parseRowDate(text);
    if (iso) return iso;
    var m = /([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(text);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = /([0-9]{1,2}) ([A-Za-z]{3,9}) ([0-9]{4})/.exec(text);
    if (m) {
      var mi = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
      if (mi > -1) return m[3] + '-' + String(mi + 1).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
    }
    return '';
  }
  function readConfoHighs() {
    var highs = [], lows = [];
    highs.lows = lows;
    function number(text) {
      var m = /\d+(?:\.\d+)?/.exec(String(text || '').replace(/,/g, ''));
      return m ? parseFloat(m[0]) : NaN;
    }
    document.querySelectorAll('.half_block').forEach(function (block) {
      var top = block.querySelector('.top');
      if (!top || !/show results/i.test(top.textContent || '')) return;
      block.querySelectorAll('.row_460').forEach(function (row) {
        var cols = row.querySelectorAll(':scope > div');
        if (cols.length < 3) return;
        var category = (cols[1].textContent || '').replace(/\s+/g, ' ').trim();
        if (/\bBT\b|breed\s*type/i.test(category)) return;
        var value = number(cols[2].textContent);
        if (!(isFinite(value) && value > 0)) return;
        // Whatever isn't the points column: the first date-like cell is the
        // show date, the rest (show / category) is kept as the details.
        var date = '', details = [];
        for (var i = 0; i < cols.length; i++) {
          if (i === 2) continue;
          var t = (cols[i].textContent || '').replace(/\s+/g, ' ').trim();
          if (!t) continue;
          var d = parseShowDate(t);
          if (d && !date) date = d; else if (!d) details.push(t);
        }
        highs.push({ value: value, date: date, event: details.join(' · ').slice(0, 90) });
        lows.push({ value: value, date: date, event: details.join(' · ').slice(0, 90) });
      });
    });
    document.querySelectorAll('tr').forEach(function (tr) {
      // not the ledger's own tables: the summary it draws here, or (userscript) the open ledger, which may show another horse
      if (tr.closest('.hr-ledger-score-summary, #hr-ledger-overlay')) return;
      var cells = tr.querySelectorAll('th, td');
      if (cells.length < 2) return;
      var label = (cells[0].textContent || '').replace(/\s+/g, ' ').trim();
      var isLow = /^all-time low( confo)?$/i.test(label);
      if (!/^(all-time|current) confo$/i.test(label) && !isLow) return;
      var value = number(cells[1].textContent);
      if (!(isFinite(value) && value > 0)) return;
      if (isLow) lows.push({ value: value, date: '', event: 'HRToolkit all-time low' }); else highs.push({ value: value, date: '', event: 'HRToolkit all-time' });
    });
    return highs;
  }
  function scrapeConfoStats() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    function tryCapture() {
      var highs = readConfoHighs();
      if (!highs.length) return false;
      // Highest score wins; on a tie prefer the entry that knows its date.
      var top = highs.reduce(function (a, b) {
        return b.value > a.value || (b.value === a.value && b.date && !a.date) ? b : a;
      });
      var best = top.value;
      HRStorage.getState(function (state) {
        if (!state.horseMeta) state.horseMeta = {};
        var meta = Object.assign({}, state.horseMeta[id]);
        var prev = Number(meta.confBest) || 0;
        var raised = best > prev;
        // the lowest of the scores listed (and HRToolkit's all-time low) counts as the low when it is within the range guard
        var lowMoved = false;
        (highs.lows || []).forEach(function (lv) { if (HRLib.recordLowScore(meta, lv.value, Math.max(best, prev), 'show results', false, state.horseInfo[id], { date: lv.date, event: lv.event })) lowMoved = true; });
        // A same-score re-read can still fill in a date/details that were missing.
        var fillsDetails = best === prev && ((top.date && !meta.confBestDate) || (top.event && !meta.confBestEvent));
        if (!raised && !fillsDetails) { if (lowMoved) { state.horseMeta[id] = meta; HRStorage.setState(state); } return; }
        meta.confBest = best;
        if (raised) meta.confBestAt = Date.now();
        if (top.date || raised) meta.confBestDate = top.date || '';
        if (top.event || raised) meta.confBestEvent = top.event || '';
        state.horseMeta[id] = meta;
        HRLib.refreshBreedTotals(state);
        var name = (state.horseInfo[id] && state.horseInfo[id].name) || 'this horse';
        HRStorage.setState(state, function () {
          if (raised) showToast('HR Ledger: best conformation score ' + best + ' saved for ' + name);
        });
      });
      return true;
    }
    if (tryCapture()) return;
    var observer = new MutationObserver(observerDebounce(function () {
      if (tryCapture()) observer.disconnect();
    }));
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { observer.disconnect(); }, 60000);
  }

  // ---- market board: colour the rows of horses you have already looked at ----
  // On the Explore pages of the market, a row whose horse is saved in the ledger gets a green background if it would
  // lift your herd (compared with your own horses of the same breed) and a red one if it would not. The horse is found
  // from a market listing you opened (the listing's number is remembered with the horse), from a life number written in
  // its name, or from an exact name + breed + sex that only one saved horse has.
  var marketTimers = [], marketDebounce = null;
  function rememberTrade(tradeId, life) {
    if (!tradeId || !life) return;
    HRStorage.getState(function (state) {
      var tr = Object.assign({}, state.marketTrades);
      if (tr[tradeId] === life) return;
      tr[tradeId] = life;
      var keys = Object.keys(tr);
      if (keys.length > 600) keys.slice(0, keys.length - 600).forEach(function (k) { delete tr[k]; });
      state.marketTrades = tr;
      HRStorage.setState(state);
    });
  }
  function scrapeTradePage() {
    var m = /\/market\/trade\/(\d+)/.exec(location.pathname);
    if (!m) return;
    var a = document.querySelector('a[href*="/horses/"]');
    var lm = a && /\/horses\/(\d+)/.exec(a.getAttribute('href') || '');
    if (lm) rememberTrade(m[1], lm[1]);
  }
  function normName(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function highlightMarket(force) {
    if (!force && !/\/market\//.test(location.pathname)) return;
    var outers = document.querySelectorAll('.market-office-table-row-outer');
    if (!outers.length) return;
    HRStorage.peekState(function (state) {
      var off = state.settings && state.settings.marketHighlight === false;
      var trades = state.marketTrades || {}, me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      var index = null;
      function findByName(name, breed, sex) {
        if (!index) {
          index = {};
          Object.keys(state.horseInfo || {}).forEach(function (l) {
            var n = normName(state.horseInfo[l].name);
            if (n.length >= 3) (index[n] = index[n] || []).push(l);
          });
        }
        // market names often carry extras ("Name/68.4", "Name | 1E-5G", "Name - GP 556"): try the whole name, then the part before them
        var tries = [name, name.split(/s*[/|]s*/)[0], name.split(/s+-s+/)[0]];
        for (var t = 0; t < tries.length; t++) {
          var hits = (index[normName(tries[t])] || []).filter(function (l) {
            var i = state.horseInfo[l];
            return (!breed || HRLib.breedKeyOf(i.breed) === HRLib.breedKeyOf(breed)) && (!sex || !i.sex || i.sex === sex);
          });
          if (hits.length === 1) return hits[0];
        }
        return '';
      }
      outers.forEach(function (outer) {
        var row = outer.querySelector('.market-office-table-row') || outer;
        row.setAttribute('data-hr-mk', '1');
        row.style.background = '';
        row.style.boxShadow = '';
        row.removeAttribute('data-hr-fit');
        row.removeAttribute('title');
        outer.querySelectorAll('[data-hr-info]').forEach(function (e) { e.remove(); });
        // a row of the Studs & Semen market: the life number is in the link
        var studLink = outer.querySelector('a[href*="/market/studs-and-semen/"]');
        if (studLink) { if (!off) studRow(state, outer, row, studLink, me); return; }
        var link = outer.querySelector('.market-office-table-row-horse-info a[href*="/market/trade/"]') || outer.querySelector('a[href*="/market/trade/"]');
        if (!link) return;
        var tm = /\/market\/trade\/(\d+)/.exec(link.getAttribute('href') || '');
        bidMark(outer, tm && state.marketBids && state.marketBids[tm[1]]);
        if (tm) noteHighest(state, tm[1], outer);
        if (off) return;
        var name = (link.textContent || '').replace(/\s+/g, ' ').trim();
        var life = (tm && trades[tm[1]]) || '';
        if (!life) { var nm = /(?:^|\D)(\d{8})(?:\D|$)/.exec(name); if (nm && state.horseInfo && state.horseInfo[nm[1]]) life = nm[1]; }
        if (!life) {
          var p = outer.querySelector('.market-office-table-row-horse-info p');
          var breed = p ? (p.firstChild && p.firstChild.textContent || '').replace(/\s+/g, ' ').trim() : '';
          var sexImg = outer.querySelector('img.sex');
          var sex = sexImg ? (sexImg.getAttribute('alt') || '').toLowerCase() : '';
          life = findByName(name, breed, sex);
        }
        if (life && state.marketBids && state.marketBids['life:' + life] && !(tm && state.marketBids[tm[1]])) bidMark(outer, state.marketBids['life:' + life]);
        var info = life && state.horseInfo && state.horseInfo[life];
        if (!info) return;
        if (me && String(info.ownerName || '').trim().toLowerCase() === me) return;
        var b = HRLib.herdBenefit(state, life);
        var ri = HRLib.marketRowInfo(state, life, { asking: rowMoney(outer, '.market-office-table-row-autobuy'), highest: rowMoney(outer, '.market-office-table-row-highestbid') });
        if (ri) infoBadge(outer, ri, b);
        if (b.verdict === 'unknown') {
          // say why the row isn't coloured (usually: fewer than 3 of your horses of this breed are saved)
          var why = b.lines && b.lines.length ? b.lines[0].text : 'the ledger cannot compare this horse with your herd yet';
          var herdNote = '\nNot coloured: ' + why + ' (' + (HRLib.ownedHorses ? HRLib.ownedHorses(state).length + ' of your horses saved' : 'your herd') + ', username "' + ((state.settings && state.settings.myUsername) || '') + '").';
          if (ri) row.title = ri.hover + herdNote;
          return;
        }
        var good = b.verdict === 'helps' || b.verdict === 'maybe';
        var counts = HRLib.fitSummary(state, life).counts;
        var judged = counts.total > 0;
        var frac = judged ? counts.matched / counts.total : 1;
        var allMet = judged && counts.matched === counts.total;
        var state2 = good && allMet ? 'gold' : good ? 'lifts' : 'no';
        paintRow(row, state2, frac, false, !!(ri && ri.noConf));
        var head = state2 === 'gold' ? 'would lift your herd and fits all ' + counts.total + ' of your criteria' :
          good ? 'would lift your herd; fits ' + counts.matched + ' of ' + counts.total + ' criteria' + (counts.missing.length ? ' (missing ' + counts.missing.slice(0, 3).join(', ') + ')' : '') : 'would not lift your herd';
        row.title = (ri ? ri.hover + '\n\n' : '') + 'Overall: ' + head;
      });
    });
  }
  // ---- retiring a horse from your barn ----
  // The Retire button (on a horse's Edit tab in your barn, or anywhere on the site) is noticed when you press it. If a
  // confirmation box opens, the ledger waits for you to confirm it; if the button just submits, it is taken as done. The
  // horse is then marked Retired (replacing For Sale) and moves to the Retired tab. Which horse it was comes from the page
  // address, a link to the horse on the page, or a life number written in its header.
  var RETIRE_KEY = 'hrRetirePending';
  function lifeFromContext(el) {
    var life = parseHorseIdFromUrl();
    if (life) return life;
    var um = /\/horses?\/(\d{6,})/.exec(location.href);
    if (um) return um[1];
    var scope = (el && el.closest && (el.closest('form') || el.closest('.modal,[role=dialog],.component,.frame,main'))) || document;
    var a = scope.querySelector('a[href*="/horses/"]') || document.querySelector('a[href*="/horses/"]');
    var lm = a && /\/horses\/(\d{6,})/.exec(a.getAttribute('href') || '');
    if (lm) return lm[1];
    var nm = /(?:#|life number[:\s]*)(\d{8})/i.exec(String((document.body && document.body.innerText) || '').slice(0, 5000));
    return nm ? nm[1] : '';
  }
  function commitRetire(life) {
    try { sessionStorage.removeItem(RETIRE_KEY); } catch (e) { /* no storage */ }
    if (!life) return;
    HRStorage.getState(function (state) {
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      var info = state.horseInfo && state.horseInfo[life];
      if (info && me && info.ownerName && String(info.ownerName).trim().toLowerCase() !== me) return;
      if (HRLib.recordRetired(state, life)) {
        HRStorage.setState(state, function () { showToast('HR Ledger: ' + ((info && info.name) || ('#' + life)) + ' marked Retired'); });
      }
    });
  }
  // a visible confirmation box (a hidden one does not count)
  function dialogOpen() {
    return [].slice.call(document.querySelectorAll('.modal.show, .modal.in, .modal[style*="display: block"], [role=dialog]:not([aria-hidden="true"])')).some(function (el) { return el.getClientRects().length > 0 && el.offsetWidth > 0; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button,a,input[type=submit],.btn,[role=button]') : null;
    if (!b) return;
    var label = String(b.textContent || b.value || '').replace(/\s+/g, ' ').trim();
    if (!/\bretire\b/i.test(label) || label.length > 45 || /breeding|unretire|un-retire|retired horses|cancel/i.test(label)) {
      // a confirmation button in an open box, after a Retire press
      var p0 = null;
      try { p0 = JSON.parse(sessionStorage.getItem(RETIRE_KEY) || 'null'); } catch (err) { /* ignore */ }
      if (p0 && Date.now() - p0.at < 180000 && b.closest('.modal,[role=dialog]') && /^(yes|confirm|ok|continue|proceed|retire)\b/i.test(label) && !/cancel|no\b/i.test(label)) commitRetire(p0.life);
      return;
    }
    var life = lifeFromContext(b);
    if (!life) { showToast('HR Ledger: could not tell which horse you retired. Open its page to update it.'); return; }
    var isSubmit = (b.type === 'submit') || (b.closest && b.closest('form') && !dialogOpen());
    try { sessionStorage.setItem(RETIRE_KEY, JSON.stringify({ life: life, at: Date.now(), confirmed: !!isSubmit })); } catch (err) { /* no storage */ }
    if (isSubmit) { commitRetire(life); return; }
    // not a form button: if no confirmation box appears shortly, the press itself did it
    setTimeout(function () { if (!dialogOpen()) commitRetire(life); }, 1500);
  }, true);
  function checkPendingRetire() {
    var p = null;
    try { p = JSON.parse(sessionStorage.getItem(RETIRE_KEY) || 'null'); } catch (e) { /* ignore */ }
    if (p && p.confirmed && Date.now() - p.at < 180000) commitRetire(p.life);
    else if (p && Date.now() - p.at >= 180000) { try { sessionStorage.removeItem(RETIRE_KEY); } catch (e) { /* ignore */ } }
  }

  // ---- your sales: asking prices of horses you list ----
  // On your My Sales page (rows like the Explore rows) each listing's buyout price is saved with the horse, the horse is
  // marked For Sale, and a price change adds a line to its asking-price history. On the New sale form, pressing the
  // button that creates the listing saves the horse and the prices typed in the form.
  function lifeForRow(state, outer, idx) {
    var link = outer.querySelector('.market-office-table-row-horse-info a[href*="/market/trade/"]') || outer.querySelector('a[href*="/market/trade/"]');
    if (!link) return '';
    var tm = /\/market\/trade\/(\d+)/.exec(link.getAttribute('href') || '');
    var trades = state.marketTrades || {};
    var name = (link.textContent || '').replace(/\s+/g, ' ').trim();
    var life = (tm && trades[tm[1]]) || '';
    if (!life) { var nm = /(?:^|\D)(\d{8})(?:\D|$)/.exec(name); if (nm && state.horseInfo && state.horseInfo[nm[1]]) life = nm[1]; }
    if (!life) {
      var tries = [name, name.split(/\s*[\/|]\s*/)[0], name.split(/\s+-\s+/)[0]];
      for (var t = 0; t < tries.length && !life; t++) {
        var hits = (idx[normName(tries[t])] || []);
        if (hits.length === 1) life = hits[0];
      }
    }
    return life;
  }
  function scrapeMySales() {
    if (!(window.__HR_TEST__ && window.__HR_TEST_SALES__) && (!/\/market\/office\/my-sales/.test(location.pathname) || /\/(create|edit)/.test(location.pathname))) return;
    var outers = document.querySelectorAll('.market-office-table-row-outer');
    if (!outers.length) return;
    HRStorage.getState(function (state) {
      var idx = {};
      Object.keys(state.horseInfo || {}).forEach(function (l) { var i = state.horseInfo[l]; if (String(i.ownerName || '').trim().toLowerCase() === String((state.settings && state.settings.myUsername) || '').trim().toLowerCase()) { var n = normName(i.name); if (n.length >= 3) (idx[n] = idx[n] || []).push(l); } });
      var changed = 0, names = [];
      outers.forEach(function (outer) {
        var life = lifeForRow(state, outer, idx);
        if (!life) return;
        var ab = outer.querySelector('.market-office-table-row-autobuy');
        var buyout = ab && !/n\/a/i.test(ab.textContent || '') ? parseInt(String(ab.textContent || '').replace(/[^0-9]/g, ''), 10) || 0 : 0;
        if (HRLib.recordAsk(state, life, { buyout: buyout })) { changed++; names.push((state.horseInfo[life] && state.horseInfo[life].name) || ('#' + life)); }
      });
      if (!changed) return;
      HRStorage.setState(state, function () { showToast('HR Ledger: ' + changed + ' sale listing' + (changed === 1 ? '' : 's') + ' updated in the ledger'); });
    });
  }
  document.addEventListener('click', function (e) {
    if (!(window.__HR_TEST__ && window.__HR_TEST_SALES__) && !/\/market\/office\/my-sales\/horses\/create|\/market\/office\/my-sales\/.*\/edit/.test(location.pathname)) return;
    var b = e.target && e.target.closest ? e.target.closest('button,input[type=submit],.btn') : null;
    if (!b) return;
    var label = String(b.textContent || b.value || '').toLowerCase();
    if (/cancel|back|delete|remove/.test(label)) return;
    var scope = b.closest('form') || document, life = '', buyout = 0, bid = 0, any = 0;
    scope.querySelectorAll('input,select').forEach(function (el) {
      var nm = String(el.name || el.id || '').toLowerCase();
      if (/horse/.test(nm)) { var v = String(el.value || '').match(/\d{6,}/); if (v) life = v[0]; }
      var n = parseInt(String(el.value || '').replace(/[^0-9]/g, ''), 10) || 0;
      if (!n || el.type === 'hidden' || el.type === 'checkbox') return;
      if (/autobuy|buyout|buy_out|buy-out/.test(nm)) buyout = n;
      else if (/start|bid|minimum|min_price/.test(nm)) bid = n;
      else if (/price/.test(nm) && !buyout) buyout = n;
      if (n) any++;
    });
    if (!life) { var um = /horses?\/(\d{6,})|[?&]horse[_a-z]*=(\d{6,})/.exec(location.href); if (um) life = um[1] || um[2]; }
    if (!life || !(buyout || bid)) return;
    HRStorage.getState(function (state) {
      if (HRLib.recordAsk(state, life, { buyout: buyout, bid: bid })) HRStorage.setState(state, function () { showToast('HR Ledger: marked For Sale, asking ' + (buyout || bid).toLocaleString('en-US')); });
    });
  }, true);
  var salesTimers = [];
  function scheduleSales() {
    salesTimers.forEach(clearTimeout);
    salesTimers = [1500, 4000].map(function (ms) { return setTimeout(scrapeMySales, ms); });
  }

  // ---- your offers: a $ on listings you bid on, an X when you have been outbid ----
  // The ledger notes an offer when you press a Bid / Offer button on a listing page (with the amount in the box), and
  // reads the listing page's own wording ("outbid", "you are the highest bidder"). On the Explore pages a listing you
  // bid on shows a green $ while your offer is the highest and a red X once someone's highest bid is above yours.
  function tradeIdFromPath() {
    if (typeof window !== 'undefined' && window.__HR_TEST__ && window.__HR_TEST_TRADE__) return window.__HR_TEST_TRADE__;
    var m = /\/market\/trade\/(\d+)/.exec(location.pathname);
    return m ? m[1] : '';
  }
  function saveBid(tradeId, patch) {
    if (!tradeId) return;
    HRStorage.getState(function (state) {
      var mb = Object.assign({}, state.marketBids);
      mb[tradeId] = Object.assign({}, mb[tradeId], patch, { seenAt: Date.now() });
      var keys = Object.keys(mb);
      if (keys.length > 300) keys.sort(function (a, b) { return (mb[a].seenAt || 0) - (mb[b].seenAt || 0); }).slice(0, keys.length - 300).forEach(function (k) { delete mb[k]; });
      state.marketBids = mb;
      HRStorage.setState(state);
    });
  }
  function scanTradeStatus() {
    var id = tradeIdFromPath();
    if (!id) return;
    var low = String((document.body && document.body.innerText) || '').slice(0, 30000).toLowerCase();
    var status = '';
    if (/\boutbid\b|no longer the highest|someone (else )?(has )?(placed )?a higher/.test(low)) status = 'outbid';
    else if (/(you are|you're|you have) the highest (bid|offer|bidder)|your (bid|offer) is the highest|highest (bid|offer) is yours/.test(low)) status = 'leading';
    if (status) saveBid(id, { status: status });
  }
  document.addEventListener('click', function (e) {
    var id = tradeIdFromPath();
    if (!id) return;
    var b = e.target && e.target.closest ? e.target.closest('button,input[type=submit],a.button,.btn') : null;
    if (!b) return;
    var label = String(b.textContent || b.value || '').toLowerCase();
    if (!/\b(bid|offer)\b/.test(label) || /buyout|buy out|autobuy|buy now|cancel/.test(label)) return;
    var scope = b.closest('form') || document, amt = 0;
    scope.querySelectorAll('input').forEach(function (i) {
      if (i.type === 'hidden' || i.type === 'submit' || i.type === 'checkbox' || i.type === 'radio') return;
      var v = parseInt(String(i.value || '').replace(/[^0-9]/g, ''), 10);
      if (v > amt) amt = v;
    });
    saveBid(id, { amount: amt || null, status: 'placed', placedAt: Date.now() });
  }, true);
  // Offers made on your sale horses, read from the notifications page and listed on the ledger's Today screen
  function scrapeSaleOffers() {
    if (!/notif/i.test(location.pathname)) return;
    var found = [];
    document.querySelectorAll('a[href*="/market/trade/"]').forEach(function (a) {
      var trade = (/\/market\/trade\/(\d+)/.exec(a.getAttribute('href') || '') || [])[1];
      var row = a, offer = null;
      // no higher than the link's own notification: a box holding several would give this link another one's offer
      for (var i = 0; i < 4 && row && !offer && row.querySelectorAll('a[href*="/market/trade/"]').length <= 1; i++) {
        offer = HRLib.parseSaleOffer(row.textContent);
        if (offer) offer.date = parseRowDate(row.textContent) || today10Local();
        row = row.parentElement;
      }
      if (trade && offer) found.push(Object.assign({ trade: trade }, offer));
    });
    if (!found.length) return;
    HRStorage.getState(function (state) {
      var all = Object.assign({}, state.saleOffers), mine = HRLib.ownedHorses(state), fresh = 0;
      found.forEach(function (f) {
        var cur = all[f.trade];
        if (cur && cur.amount >= f.amount) return;
        var same = mine.filter(function (h) { return HRLib.plainOfferName(h.info.name) === HRLib.plainOfferName(f.name); });
        all[f.trade] = Object.assign({}, f, { life: same.length === 1 ? same[0].lifeNumber : '', seenAt: Date.now() });
        fresh++;
      });
      if (!fresh) return;
      var keys = Object.keys(all);
      if (keys.length > 100) keys.sort(function (a, b) { return all[a].seenAt - all[b].seenAt; }).slice(0, keys.length - 100).forEach(function (k) { delete all[k]; });
      state.saleOffers = all;
      HRStorage.setState(state, function () { showToast('HR Ledger: ' + fresh + ' offer' + (fresh === 1 ? '' : 's') + ' on your horses noted'); });
    });
  }
  var bidTimers = [];
  function scheduleBidScan() {
    bidTimers.forEach(clearTimeout);
    bidTimers = [1500, 4000, 9000].map(function (ms) { return setTimeout(function () { scanTradeStatus(); scrapeBidNotifications(); scrapeSaleOffers(); }, ms); });
  }
  // The site's notifications say when an auction you bid on is over: that you were outbid or lost it, or that you won it.
  // The listing (or the horse) the notification links to gets the outcome, which turns the mark on its Explore row into
  // a red X or a green $ and puts the price into the sale price numbers.
  function scrapeBidNotifications() {
    var rows = document.querySelectorAll('tr.notifications-table, .notifications-table tr, .notification');
    if (!rows.length && /notif/i.test(location.pathname)) rows = document.querySelectorAll('tr');
    if (!rows.length) return;
    var found = [];
    rows.forEach(function (row) {
      var text = String(row.textContent || '').replace(/\s+/g, ' ');
      var kind = /\bout-?bid\b|lost (the |your )?(auction|bid|offer)|did not win|was not the highest|higher (bid|offer)|auction (has )?(ended|closed).*(another|someone)/i.test(text) ? 'lost'
        : /\byou (have )?won\b|won the (auction|bid)|successfully (bought|purchased|won)|(bid|offer) (was )?(accepted|successful)/i.test(text) ? 'won' : '';
      if (!kind) return;
      var tl = row.querySelector('a[href*="/market/trade/"]'), hl = row.querySelector('a[href*="/horses/"]');
      var tid = tl && (/\/market\/trade\/(\d+)/.exec(tl.getAttribute('href') || '') || [])[1];
      var life = hl && (/\/horses\/(\d+)/.exec(hl.getAttribute('href') || '') || [])[1];
      if (!tid && !life) return;
      found.push({ kind: kind, tid: tid || '', life: life || '', name: ((tl || hl).textContent || '').replace(/\s+/g, ' ').trim(), date: parseRowDate(text) });
    });
    if (!found.length) return;
    HRStorage.getState(function (state) {
      var mb = Object.assign({}, state.marketBids), trades = state.marketTrades || {}, changed = [];
      found.forEach(function (f) {
        var key = f.tid;
        if (!key && f.life) { key = Object.keys(trades).find(function (t) { return trades[t] === f.life && mb[t]; }) || ('life:' + f.life); }
        var cur = mb[key] || {};
        if (cur.outcome === f.kind) return;
        mb[key] = Object.assign({}, cur, { outcome: f.kind, outcomeAt: f.date || today10Local(), status: f.kind === 'lost' ? 'outbid' : 'leading', seenAt: Date.now() }, f.life ? { life: f.life } : {}, f.kind === 'won' && !cur.amount && cur.highest ? { amount: cur.highest } : {});
        changed.push(f);
      });
      if (!changed.length) return;
      state.marketBids = mb;
      HRStorage.setState(state, function () {
        var lost = changed.filter(function (c) { return c.kind === 'lost'; }).length, won = changed.length - lost;
        showToast('HR Ledger: ' + (lost ? lost + ' lost bid' + (lost === 1 ? '' : 's') : '') + (lost && won ? ' and ' : '') + (won ? won + ' won' : '') + ' noted from your notifications');
      });
    });
  }
  // Show and competition prizes from the notifications page: "Your horse X became 1st in the Y show (category: Mares). You
  // received 30 [coin icon]!" or "...became Day Champion in the Y. You received 250". Each one goes into that horse's earnings
  // (once: the time on the row and the show make its key), so the totals on the profiles are what the horse has won.
  var prizeSig = '';
  function scrapePrizeNotifications() {
    if (!/notif/i.test(location.pathname)) return;
    var rows = document.querySelectorAll('tr.notifications-table');
    if (!rows.length) return;
    var sig = rows.length + '|' + (rows[0].textContent || '').length;
    if (sig === prizeSig) return;
    prizeSig = sig;
    var found = [];
    rows.forEach(function (row) {
      var cells = row.querySelectorAll('td');
      var text = String((cells[0] || row).textContent || '').replace(/\s+/g, ' ').trim();
      var m = /Your horse .+? became (Day Champion|\d+(?:st|nd|rd|th)|[A-Za-z ]+?) in (?:the )?(.+?)(?: \(category: ([^)]+)\))?\.\s*You received ([\d,]+)/i.exec(text);
      var hl = row.querySelector('a[href*="/horses/"]');
      var life = hl && (/\/horses\/(\d+)/.exec(hl.getAttribute('href') || '') || [])[1];
      if (!m || !life) return;
      var icon = row.querySelector('img.currency-icon, img[src*="/icon/"]'), src = icon ? String(icon.getAttribute('src') || '') : '';
      var currency = /coin/i.test(src) || !icon ? 'HRC' : '';
      if (!currency) return;
      var when = String((cells[1] || {}).textContent || '').replace(/\s+/g, ' ').trim();
      var date = parseRowDate(when), time = (/\d{1,2}:\d{2}/.exec(when) || [''])[0];
      var place = m[1], show = m[2].trim(), cat = m[3] || '';
      found.push({ life: life, prize: { key: [life, date, time, show, place, cat].join('|'), date: date, amount: parseInt(m[4].replace(/,/g, ''), 10), currency: currency, note: place + ' \u00b7 ' + show + (cat ? ' (' + cat + ')' : '') } });
    });
    if (!found.length) return;
    HRStorage.getState(function (state) {
      var added = 0;
      found.forEach(function (f) { if (HRLib.recordPrize(state, f.life, f.prize)) added++; });
      if (!added) return;
      HRStorage.setState(state, function () { showToast('HR Ledger: ' + added + ' prize' + (added === 1 ? '' : 's') + ' added to your horses\' earnings'); });
    });
  }
  function today10Local() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function bidMark(outer, bid) {
    var host = outer.querySelector('.market-office-table-row-horse-info') || outer;
    host.querySelectorAll('[data-hr-bid]').forEach(function (e) { e.remove(); });
    if (!bid) return;
    var hb = outer.querySelector('.market-office-table-row-highestbid');
    var highest = 0;
    if (hb && !/n\/a/i.test(hb.textContent || '')) highest = parseInt(String(hb.textContent || '').replace(/[^0-9]/g, ''), 10) || 0;
    var mine = Number(bid.amount) || 0;
    var won = bid.outcome === 'won';
    var out = bid.outcome === 'lost' || (!won && (bid.status === 'outbid' || (mine > 0 && highest > mine && bid.status !== 'leading')));
    var tag = document.createElement('span');
    tag.setAttribute('data-hr-bid', out ? 'outbid' : 'mine');
    tag.textContent = out ? 'X' : '$';
    tag.title = won ? 'HR Ledger: you won this listing' + (mine ? ' with ' + mine.toLocaleString('en-US') : '') : out ? (bid.outcome === 'lost' ? 'HR Ledger: you lost this bid' : 'HR Ledger: you have been outbid') + (mine ? ' (your offer ' + mine.toLocaleString('en-US') + (highest || bid.highest ? ', highest bid ' + (highest || bid.highest).toLocaleString('en-US') : '') + ')' : '') : 'HR Ledger: you made an offer' + (mine ? ' of ' + mine.toLocaleString('en-US') : '') + ' and it is the highest so far';
    tag.style.cssText = 'display:inline-block;margin-left:6px;min-width:22px;height:22px;line-height:22px;text-align:center;border-radius:50%;font:700 14px system-ui,sans-serif;color:#fff;vertical-align:middle;background:' + (out ? '#C0281E' : '#1E8449') + ';box-shadow:0 0 0 2px #fff;';
    var link = host.querySelector('a');
    if (link && link.parentNode) link.parentNode.insertBefore(tag, link.nextSibling); else host.appendChild(tag);
  }
  // row colours: gold = fits everything, green fading to a colour for how many criteria are met, red = no, grey = about the same
  var ROW_GREEN = [34, 160, 84], ROW_RED = [204, 48, 40], ROW_ORANGE = [236, 140, 30], ROW_GOLD = [255, 196, 0], ROW_GREY = [130, 134, 120], ROW_PALE = [170, 214, 150];
  function rowRgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function rowMix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  // pale: the horse has no conformation score yet, so its green is a paler green than a horse that has one
  function paintRow(row, st, frac, plain, pale) {
    var bar, mc;
    if (plain) { bar = ROW_GREY; row.style.background = rowRgb(ROW_GREY, 0.35); }
    else if (st === 'gold') { bar = ROW_GOLD; row.style.background = rowRgb(ROW_GOLD, pale ? 0.3 : 0.7); }
    else if (st === 'lifts') {
      mc = frac < 0.5 ? rowMix(ROW_RED, ROW_ORANGE, frac / 0.5) : rowMix(ROW_ORANGE, ROW_GOLD, (frac - 0.5) / 0.5); bar = mc;
      var gc = pale ? rowRgb(ROW_PALE, 0.85) : rowRgb(ROW_GREEN, 0.7);
      row.style.background = 'linear-gradient(90deg,' + gc + ' 0%,' + gc + ' 30%,' + rowRgb(mc, 0.7) + ' 100%)';
    } else { bar = ROW_RED; row.style.background = rowRgb(ROW_RED, pale ? 0.22 : 0.6); }
    row.style.boxShadow = 'inset 8px 0 0 ' + rowRgb(bar, pale ? 0.5 : 1);
    row.setAttribute('data-hr-fit', plain ? 'same' : st);
    if (pale && !plain && st === 'lifts') row.setAttribute('data-hr-pale', '1'); else row.removeAttribute('data-hr-pale');
  }
  // a stallion on the Studs & Semen market: his numbers, the fee, and whether he is better or worse than your own
  // stallions for your free mares; the hover lists the mares that would suit him best and why
  function studRow(state, outer, row, studLink, me) {
    var m = /studs-and-semen\/(\d+)/.exec(studLink.getAttribute('href') || '');
    if (!m) return;
    var info = state.horseInfo && state.horseInfo[m[1]];
    if (!info || (me && String(info.ownerName || '').trim().toLowerCase() === me)) return;
    cleanMark(row, HRLib.limitMark(state, m[1]), HRLib.presetIcons(state));
    var fees = {};
    [['hrc', 'HRC'], ['dp', 'DP'], ['ft', 'FT'], ['wt', 'WT']].forEach(function (p) {
      var td = outer.querySelector('tr.market-item-price td.item-price-' + p[0]);
      if (td && !td.classList.contains('disabled')) { var n = parseInt(String(td.textContent || '').replace(/[^0-9]/g, ''), 10); if (n) fees[p[1]] = n; }
    });
    var ri = HRLib.studRowInfo(state, m[1], fees);
    if (!ri) return;
    infoBadge(outer, ri, null);
    row.title = ri.hover;
    if (ri.paint) paintRow(row, ri.paint.state, ri.paint.frac, ri.paint.plain, !!ri.noConf);
  }
  // the clean-pedigree mark in the upper left of a stud's row: the clean icon (clean), a red X (a horse on your limit list
  // is within 6 generations) or an orange circle (the first 6 generations are clean, but one is further back)
  function cleanMark(row, mk, icons) {
    if (!mk) return;
    var el = document.createElement('span');
    el.setAttribute('data-hr-info', '1');
    el.setAttribute('data-hr-clean', mk.kind);
    var who = mk.names.slice(0, 4).join(', ') + (mk.names.length > 4 ? ' and ' + (mk.names.length - 4) + ' more' : '');
    var look = mk.kind === 'clean' ? { t: icons.clean, bg: '#fff', fg: '#1E8449', bd: '#1E8449' } : mk.kind === 'x' ? { t: 'X', bg: '#C0281E', fg: '#fff', bd: '#C0281E' } : { t: '', bg: '#EC8C1E', fg: '#fff', bd: '#EC8C1E' };
    el.textContent = look.t;
    el.title = 'HR Ledger: ' + (mk.kind === 'clean' ? 'clean pedigree - none of the horses on your limit list are in it' + (mk.complete ? '' : ' (so far: some ancestors are not saved yet)') :
      mk.kind === 'x' ? 'not clean - ' + who + ' on your limit list within ' + mk.gens + ' generations' :
      'the first ' + mk.gens + ' generations are clean, but ' + who + ' on your limit list is further back');
    el.style.cssText = 'position:absolute;left:12px;top:4px;z-index:3;box-sizing:border-box;width:22px;height:22px;line-height:18px;text-align:center;border-radius:50%;font:700 14px system-ui,sans-serif;pointer-events:auto;' +
      'background:' + look.bg + ';color:' + look.fg + ';border:2px solid ' + look.bd + ';box-shadow:0 0 0 2px #fff;';
    if (getComputedStyle(row).position === 'static') row.style.position = 'relative';
    row.appendChild(el);
  }
  function rowMoney(outer, sel) {
    var el = outer.querySelector(sel);
    return el && !/n\/a/i.test(el.textContent || '') ? parseInt(String(el.textContent || '').replace(/[^0-9]/g, ''), 10) || 0 : 0;
  }
  // a small line under the horse's name on a market row: GP, conformation, traits, a typical price and the herd verdict,
  // each green when it meets your purchase criteria for that sex and red when it does not
  function infoBadge(outer, ri, benefit) {
    var host = outer.querySelector('.market-office-table-row-horse-info') || outer;
    var box = document.createElement('div');
    box.setAttribute('data-hr-info', '1');
    box.style.cssText = 'margin-top:3px;font:600 12px system-ui,sans-serif;line-height:1.6;';
    box.title = ri.hover;
    function pill(text, ok, bg) {
      var sp = document.createElement('span');
      sp.textContent = text;
      sp.style.cssText = 'display:inline-block;margin:0 4px 2px 0;padding:0 6px;border-radius:9px;color:#fff;background:' + (bg || (ok === true ? '#1E8449' : ok === false ? '#C0281E' : '#6E7260')) + ';';
      box.appendChild(sp);
    }
    ri.chips.forEach(function (c) { pill(c.label + ' ' + c.text + (c.ok === true ? ' ✓' : c.ok === false ? ' ✗' : ''), c.ok); });
    if (ri.bench) pill('$ ~' + ri.bench.est.toLocaleString('en-US'), null, '#46592C');
    (ri.extraPills || []).forEach(function (x) { pill(x.text, null, x.bg); });
    var hv = benefit && benefit.verdict;
    if (hv && hv !== 'unknown') pill(hv === 'helps' ? 'Helps herd' : hv === 'maybe' ? 'May help herd' : 'No herd lift', hv === 'no' ? false : true);
    host.appendChild(box);
    // the row has a fixed height that would hide the badges: let it and the boxes around the horse's details grow
    var row = outer.querySelector('.market-office-table-row') || outer;
    for (var el = box.parentElement; el; el = el.parentElement) {
      el.style.overflow = 'visible';
      if (el === outer.parentElement) break;
      if (el === row || el.contains(host) || host.contains(el)) { el.style.height = 'auto'; el.style.maxHeight = 'none'; }
    }
    // if it is still cut off, make the row tall enough for what is inside it
    setTimeout(function () {
      var need = box.getBoundingClientRect().bottom - row.getBoundingClientRect().top + 8;
      if (need > row.getBoundingClientRect().height) { row.style.minHeight = Math.ceil(need) + 'px'; outer.style.minHeight = Math.ceil(need) + 'px'; }
    }, 50);
  }
  // the highest bid seen on a listing you bid on is kept with the bid, so a lost bid still tells what the horse went for
  function noteHighest(state, tradeId, outer) {
    var bid = state.marketBids && state.marketBids[tradeId];
    var hi = bid ? rowMoney(outer, '.market-office-table-row-highestbid') : 0;
    if (hi > (Number(bid && bid.highest) || 0)) saveBid(tradeId, { highest: hi });
  }
  // ---- ranch page: a keep / sell verdict and the best stallion on each horse's card ----
  // The ranch page lists horses as li.horse-item[data-horse="<life number>"]. Each of yours that is saved in the ledger
  // gets a small block under its name: a coloured Keep / Consider selling / Sell / For sale tag, and for a mare that is
  // free to breed the stallion the ledger would pick. Hover it for the reasons. A checkbox in My notes turns it off.
  // Keep the site fast: heavy drawing waits for the browser to be idle, and page watchers run at most every 300 ms
  function whenIdle(fn) {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(function () { try { fn(); } catch (e) { console.error('HR Ledger:', e); } }, { timeout: 4000 });
    else setTimeout(fn, 50);
  }
  function observerDebounce(fn) {
    var t = null;
    return function () { if (t) return; t = setTimeout(function () { t = null; if (!storageAlive()) return; try { fn(); } catch (e) { if (storageAlive()) throw e; } }, 300); };
  }
  // ---- stallions on the Studs & Semen market are saved for you ----
  // Opening the market lists many studs the ledger has never seen. A few at a time (5 per pass, a pause between each, only
  // while the browser is idle) the stallions listed on the page are looked up the way a visit to their page would, and
  // their fee is kept with them, so they show up in the Foal Calculator, the mare cards' suggestions and the market rows.
  // A checkbox in My notes turns it off.
  var studCacheTimers = [], studCacheBusy = false;
  function cacheMarketStuds() {
    if (studCacheBusy || !/\/market\/studs-and-semen/.test(location.pathname) || /\/(edit|create)/.test(location.pathname)) return;
    var rows = document.querySelectorAll('.market-office-table-row-outer');
    if (!rows.length || !getAuthData().hr_csrf) return;
    var wanted = [];
    rows.forEach(function (outer) {
      var a = outer.querySelector('a[href*="/market/studs-and-semen/"]'), m = a && /studs-and-semen\/(\d+)/.exec(a.getAttribute('href') || '');
      if (!m) return;
      var fees = {};
      [['hrc', 'HRC'], ['dp', 'DP'], ['ft', 'FT'], ['wt', 'WT']].forEach(function (p) {
        var td = outer.querySelector('tr.market-item-price td.item-price-' + p[0]);
        if (td && !td.classList.contains('disabled')) { var n = parseInt(String(td.textContent || '').replace(/[^0-9]/g, ''), 10); if (n) fees[p[1]] = n; }
      });
      if (!wanted.some(function (w) { return w.life === m[1]; })) wanted.push({ life: m[1], fees: fees });
    });
    if (!wanted.length) return;
    studCacheBusy = true;
    HRStorage.peekState(function (state) {
      if (state.settings && state.settings.saveMarketStuds === false) { studCacheBusy = false; return; }
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase(), week = Date.now() - 7 * 86400000;
      // new ones first, then ones last saved over a week ago (fee and details change)
      var todo = wanted.filter(function (w) { var i = state.horseInfo && state.horseInfo[w.life]; return !i; })
        .concat(wanted.filter(function (w) { var i = state.horseInfo && state.horseInfo[w.life]; return i && (!i.capturedAt || i.capturedAt < week) && String(i.ownerName || '').trim().toLowerCase() !== me; })).slice(0, 5);
      if (!todo.length) { studCacheBusy = false; return; }
      var got = [];
      (function next(i) {
        if (i >= todo.length) { finish(); return; }
        var id = todo[i].life;
        Promise.all([
          fetchHorseJson('/api/player/horse/' + id).catch(function () { return null; }),
          fetchHorseJson('/api/player/horse/' + id + '/passport').catch(function () { return null; })
        ]).then(function (res) {
          var info = safeExtract(function () { return buildHorseInfoFromApi(id, res[0], res[1]); }, null);
          if (info) got.push({ info: info, fees: todo[i].fees });
          setTimeout(function () { next(i + 1); }, 800);
        });
      })(0);
      function finish() {
        if (!got.length) { studCacheBusy = false; return; }
        HRStorage.getState(function (st) {
          got.forEach(function (g) {
            HRStorage.upsertHorseInfo(st, g.info.lifeNumber, g.info);
            if (g.info.sex === 'stallion' && Object.keys(g.fees).length) {
              var meta = st.horseMeta[g.info.lifeNumber] = Object.assign({}, st.horseMeta[g.info.lifeNumber]);
              meta.studTerms = Object.assign({}, meta.studTerms, { cheapest: g.fees, seenAt: toIsoDate(Date.now()) });
            }
          });
          HRStorage.setState(st, function () { studCacheBusy = false; showToast('HR Ledger: ' + got.length + ' stud' + (got.length === 1 ? '' : 's') + ' from the market saved'); });
        });
      }
    });
  }
  function scheduleStudCache() {
    studCacheTimers.forEach(clearTimeout);
    if (!/\/market\/studs-and-semen/.test(location.pathname)) return;
    studCacheTimers = [4000, 16000, 30000].map(function (ms) { return setTimeout(function () { whenIdle(cacheMarketStuds); }, ms); });
  }
  // ---- pictures of horses that have grown up ----
  // A picture is saved the first time a horse's page is opened, so a horse opened as a foal kept its foal picture. A visit
  // now saves the new one when the site's picture has changed. For horses you have not opened since they grew up, a few
  // (4 per pass, a pause between each, only while the browser is idle) are looked up from any Horse Reality page: your own
  // horses aged 3 or more first. A checkbox in My notes turns it off.
  var picTimers = [], picBusy = false;
  function schedulePictureRefresh() {
    picTimers.forEach(clearTimeout);
    picTimers = [12000, 40000].map(function (ms) { return setTimeout(function () { whenIdle(refreshStalePictures); }, ms); });
  }
  function refreshStalePictures() {
    if (picBusy || !getAuthData().hr_csrf) return;
    HRStorage.peekState(function (state) {
      if (state.settings && state.settings.refreshPictures === false) return;
      var todo = HRLib.stalePictures(state, 4);
      if (!todo.length) return;
      picBusy = true;
      var got = [];
      (function next(i) {
        if (i >= todo.length) { finish(); return; }
        var id = todo[i];
        fetchHorseJson('/api/player/horse/' + id).then(function (resp) {
          var horse = resp && resp.horse, url = horse && horse.imagePassport && horse.imagePassport[0] && horse.imagePassport[0].url;
          if (!url) { got.push({ life: id, failed: true }); return null; }
          var link = pictureLink(url);
          got.push({ life: id, url: url, link: link, failed: !link });
        }).catch(function () { got.push({ life: id, failed: true }); }).then(function () { setTimeout(function () { next(i + 1); }, 900); });
      })(0);
      function finish() {
        HRStorage.getState(function (st) {
          got.forEach(function (g) {
            var info = st.horseInfo[g.life];
            if (!info) return;
            // a picture that could not be fetched is tried again in a few days
            if (g.failed) { info.imageTried = Date.now(); return; }
            info.imageUrl = g.link; delete info.imageStored; info.imageSrc = g.url; info.imageYoung = HRLib.isYoungInfo(info); delete info.imageTried;
            (st.stallions || []).forEach(function (sr) { if (String(sr.lifeNumber) === String(g.life)) sr.imageUrl = g.link; });
          });
          HRStorage.setState(st, function () { picBusy = false; });
        });
      }
    });
  }
  // ---- ranch page: the age Horse Reality shows on each card ----
  // Owners can age horses up with Delta Points, so the birth date alone is not the age. The ranch page lists every horse's
  // real age ("9 years, 2 months"): it is saved as the horse's age, and the months it was aged up are worked out from it.
  var ranchAgeDone = '';
  function scrapeRanchAges() {
    var items = document.querySelectorAll('li.horse-item[data-horse]');
    if (!items.length) return;
    var seen = [];
    items.forEach(function (li) {
      var el = li.querySelector('.breed-and-age .age.desktop') || li.querySelector('.breed-and-age .age');
      var text = el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
      var months = HRLib.parseAgeText(text);
      // HRToolkit's tagline and private stable tag on the card
      var tagline = null, priv = null;
      li.querySelectorAll('.name-and-tagline .tagline').forEach(function (t) {
        var tt = (t.textContent || '').trim();
        if (t.hasAttribute('data-hrtoolkit-stable-private-tag')) priv = priv || HRLib.parseToolkitPrivateTag(tt);
        else tagline = tagline || HRLib.parseToolkitTagline(tt);
      });
      if (months != null || tagline || priv) seen.push({ life: li.getAttribute('data-horse'), text: text, months: months, tagline: tagline, priv: priv });
    });
    var sig = seen.map(function (s) { return s.life + ':' + s.months + ':' + JSON.stringify(s.tagline) + JSON.stringify(s.priv); }).join(',');
    if (!seen.length || sig === ranchAgeDone) return;
    HRStorage.getState(function (state) {
      var changed = 0;
      seen.forEach(function (s) {
        var info = state.horseInfo && state.horseInfo[s.life];
        if (!info) return;
        var did = false;
        if (s.months != null && !(info.ageMonths === s.months && info.ageText === s.text)) { info.ageMonths = s.months; info.ageText = s.text; info.ageAt = Date.now(); did = true; }
        if ((s.tagline || s.priv) && HRLib.applyToolkitTags(state, s.life, s.tagline, s.priv)) did = true;
        if (did) changed++;
      });
      ranchAgeDone = sig;
      if (!changed) return;
      HRStorage.setState(state, function () { showToast('HR Ledger: ' + changed + ' horse' + (changed === 1 ? '' : 's') + ' updated from the ranch page (age, scores, tags)'); });
    });
  }
  // ---- ranch page (and its View all): the picture on each card ----
  // Each card already shows the horse's picture, so it is saved from there: no page to open and nothing to ask the game
  // for. A mare with her foal shows both, so the foal's card takes the foal's and any other card the other one.
  function scrapeRanchPictures() {
    var seen = [];
    document.querySelectorAll('li.horse-item[data-horse]').forEach(function (li) {
      var own = li.classList.contains('is_foal') ? '.horse-image.is-foal' : '.horse-image:not(.is-foal)';
      var img = li.querySelector(own + ' img[src*="horse-img.horsereality.com/"]') || li.querySelector('.horse-image img[src*="horse-img.horsereality.com/"]');
      // the card's picture is the small size; the same one is there in the size the ledger uses
      var url = img && pictureLink(img.getAttribute('src').replace('/medium/', '/large/'));
      if (url) seen.push({ life: li.getAttribute('data-horse'), url: url });
    });
    if (!seen.length) return;
    var wants = function (state, s) {
      var info = state.horseInfo && state.horseInfo[s.life];
      return !!info && info.imageSrc !== s.url || !!info && !info.imageUrl && (!info.imageStored || !!info.imageLost);
    };
    HRStorage.peekState(function (now) {
      if (!seen.some(function (s) { return wants(now, s); })) return;
      HRStorage.getState(function (state) {
        var changed = 0;
        seen.forEach(function (s) {
          if (!wants(state, s)) return;
          var info = state.horseInfo[s.life];
          info.imageUrl = s.url; info.imageSrc = s.url; info.imageYoung = HRLib.isYoungInfo(info);
          delete info.imageStored; delete info.imageLost; delete info.imageTried;
          (state.stallions || []).forEach(function (sr) { if (String(sr.lifeNumber) === String(s.life)) sr.imageUrl = s.url; });
          changed++;
        });
        if (changed) HRStorage.setState(state, function () { showToast('HR Ledger: ' + changed + ' picture' + (changed === 1 ? '' : 's') + ' saved from this page'); });
      });
    });
  }
  var ranchTimers = [], ranchObserver = null, ranchDebounce = null;
  // ---- breeding suggestions on the ranch cards are collapsed until you open them ----
  // Each free mare's card has a "Breeding suggestions" toggle; Expand all / Close all buttons sit above and below the horses.
  var ranchSuggOpen = {};
  var ranchSuggPending = {}; // life number -> works out and draws that mare's suggestions
  // one open mare at a time, with the browser free in between
  function workRanchSugg() {
    var life = Object.keys(ranchSuggPending).filter(function (l) { return ranchSuggOpen[l]; })[0];
    if (!life) return;
    var work = ranchSuggPending[life];
    delete ranchSuggPending[life];
    try { work(life); } catch (e) { /* skip this mare */ }
    setTimeout(function () { whenIdle(workRanchSugg); }, 50);
  }
  function syncRanchSugg() {
    document.querySelectorAll('li.horse-item[data-horse]').forEach(function (li) {
      var sub = li.querySelector('[data-hr-sugg]'), tg = li.querySelector('[data-hr-sugg-toggle]');
      if (!sub || !tg) return;
      var open = !!ranchSuggOpen[li.getAttribute('data-horse')];
      sub.style.display = open ? 'flex' : 'none';
      tg.textContent = (open ? '\u25BE ' : '\u25B8 ') + 'Breeding suggestions';
    });
    evenRanchCards();
  }
  function setAllRanchSugg(open) {
    document.querySelectorAll('li.horse-item[data-horse]').forEach(function (li) { ranchSuggOpen[li.getAttribute('data-horse')] = open; });
    syncRanchSugg();
    whenIdle(workRanchSugg);
  }
  // the two buttons as a group pushed to the right of the screen; the top one sits in the sort bar, the bottom one under the horses
  function ranchSuggBar(id, inSortBar) {
    var bar = document.createElement('div');
    bar.id = id;
    bar.style.cssText = inSortBar ? 'display:flex;align-items:center;gap:8px;margin-left:auto;font:600 13px system-ui,sans-serif;'
      : 'display:flex;align-items:center;justify-content:flex-end;gap:8px;margin:6px 0 10px;font:600 13px system-ui,sans-serif;';
    [['Expand all suggestions', true], ['Close all suggestions', false]].forEach(function (b) {
      var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = b[0];
      btn.style.cssText = 'padding:3px 10px;font:inherit;cursor:pointer;border:1px solid #888;border-radius:6px;background:#fff;color:#222;';
      btn.addEventListener('click', function (e) { e.preventDefault(); setAllRanchSugg(b[1]); });
      bar.appendChild(btn);
    });
    return bar;
  }
  // ---- sorting the ranch page by what the ledger knows ----
  // A small "Sort" box above the horse grid orders the cards by a conformation score recorded in the ledger (top, lowest, range),
  // Breed Total, genetic potential or the keep/sell rank. Horses with no value for it go last; ties keep the site's own order.
  var lstFacetListeners = []; // called when a list filter changes (the Market / Horses / Sales lists and the ranch page)
  var RANCH_SORTS = [
    ['', 'Site order'], ['conf', 'Conformation score: high to low'], ['conf:asc', 'Conformation score: low to high'],
    ['stats', 'Conformation stats: better first'], ['stats:asc', 'Conformation stats: weaker first'],
    ['bt', 'Breed Total: high to low'], ['bt:asc', 'Breed Total: low to high'], ['gp', 'Genetic potential: high to low'], ['gp:asc', 'Genetic potential: low to high'],
    ['range', 'Conformation range: widest first'], ['ranged', 'Ranged first'], ['rank', 'Keep / sell rank: best first']
  ];
  function ranchSortValue(key, state, life, advice) {
    key = String(key).replace(':asc', '');
    var meta = (state.horseMeta && state.horseMeta[life]) || {}, info = (state.horseInfo && state.horseInfo[life]) || {};
    var hi = HRLib.bestConformation(meta).best, lo = Number(meta.confLow) || 0;
    if (key === 'conf') return hi > 0 ? hi : null;
    if (key === 'stats') {
      // the trait ratings (the 2G 8A 2BA on the card): average rating, Below average = 0 ... Very good = 4; fewer Below average breaks a tie
      var tc = HRLib.traitCounts(info);
      var n = tc ? tc.VG + tc.GP + tc.G + tc.A + tc.BA : 0;
      return n > 0 ? (4 * tc.VG + 3 * tc.GP + 2 * tc.G + tc.A) / n * 1000 - tc.BA : null;
    }
    if (key === 'range') return hi > 0 && lo > 0 && lo <= hi ? hi - lo : null;
    if (key === 'ranged') { var rs = HRLib.rangeStatus(state, life); return rs ? (rs.ranged ? 1000 : 0) + rs.range : null; }
    if (key === 'gp') { var g = Number(info.geneticPotential); return g > 0 ? g : null; }
    if (key === 'bt') { var b = Math.max(Number(meta.btBest) || 0, HRLib.breedTotal(info.geneticPotential, hi)); return b > 0 ? b : null; }
    if (key === 'rank') { var a = advice && advice[life]; return a && a.level ? a.level * 1000 - (a.rank || 0) : null; }
    return null;
  }
  function applyRanchSort(state, advice) {
    var grid = document.querySelector('ul.horse-grid, ul.horses');
    if (!grid) return;
    var key = ''; try { key = localStorage.getItem('hrLedgerRanchSort') || ''; } catch (e) { /* no storage */ }
    var bar = document.getElementById('hr-ranch-sort');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'hr-ranch-sort';
      bar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px;font:600 13px system-ui,sans-serif;';
      var lab = document.createElement('label'); lab.textContent = 'HR Ledger sort'; lab.htmlFor = 'hr-ranch-sort-sel';
      var sel = document.createElement('select'); sel.id = 'hr-ranch-sort-sel'; sel.style.cssText = 'padding:3px 6px;font:inherit;';
      RANCH_SORTS.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
      sel.addEventListener('change', function () { try { localStorage.setItem('hrLedgerRanchSort', sel.value); } catch (e) { /* no storage */ } renderRanchAdvice(); });
      bar.appendChild(lab); bar.appendChild(sel); bar.appendChild(enhancedSwitch());
      grid.parentNode.insertBefore(bar, grid);
    }
    if (!document.getElementById('hr-ranch-sugg-top')) bar.appendChild(ranchSuggBar('hr-ranch-sugg-top', true));
    if (!document.getElementById('hr-ranch-sugg-bottom')) grid.parentNode.insertBefore(ranchSuggBar('hr-ranch-sugg-bottom'), grid.nextSibling);
    var selEl = document.getElementById('hr-ranch-sort-sel');
    if (selEl && selEl.value !== key) selEl.value = key;
    var items = Array.prototype.slice.call(grid.querySelectorAll(':scope > li.horse-item[data-horse]'));
    items.forEach(function (li, i) { if (li.getAttribute('data-hr-pos') == null) li.setAttribute('data-hr-pos', String(i)); });
    var rows = items.map(function (li) { return { li: li, pos: Number(li.getAttribute('data-hr-pos')), v: key ? ranchSortValue(key, state, li.getAttribute('data-horse'), advice) : null }; });
    rows.sort(function (a, b) {
      if (!key) return a.pos - b.pos;
      if ((a.v == null) !== (b.v == null)) return a.v == null ? 1 : -1;
      if (a.v !== b.v) return /:asc$/.test(key) ? a.v - b.v : b.v - a.v;
      return a.pos - b.pos;
    });
    var disp = getComputedStyle(grid).display, useOrder = /flex|grid/.test(disp);
    rows.forEach(function (r, i) { if (useOrder) r.li.style.order = String(i); else if (grid.children[i] !== r.li) grid.insertBefore(r.li, grid.children[i] || null); });
    // the filters (clean pedigree, predicates, tested genes), the same as on the Market and Horses pages
    var fb = document.getElementById('hr-ranch-facet');
    if (!fb) {
      fb = document.createElement('div'); fb.id = 'hr-ranch-facet';
      fb.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 10px;padding:6px 10px;border-radius:6px;background:#46592C;color:#fff;font:13px/1.5 system-ui,sans-serif;';
      bar.parentNode.insertBefore(fb, bar.nextSibling);
    }
    var fsig = JSON.stringify(lstFacet) + '#' + HRLib.limitList(state).length + '#' + Object.keys(state.horseInfo || {}).length;
    if (fb.getAttribute('data-sig') !== fsig) {
      fb.textContent = '';
      var ft = document.createElement('span'); ft.textContent = 'HR Ledger filter'; ft.style.fontWeight = '600'; fb.appendChild(ft);
      lstFacetControls(fb, state);
      var ct2 = lstCleanText(state);
      if (ct2) { var cs2 = document.createElement('span'); cs2.textContent = ct2; cs2.style.fontWeight = '600'; fb.appendChild(cs2); }
      var fc = document.createElement('span'); fc.id = 'hr-ranch-facet-count'; fb.appendChild(fc);
      fb.setAttribute('data-sig', fsig);
    }
    var shownN = 0, unknownN = 0;
    items.forEach(function (li) {
      var life = li.getAttribute('data-horse'), known = !!(state.horseInfo && state.horseInfo[life]), ok = true;
      if (lstFacetOn() && known) { try { ok = HRLib.facetMatch(state, life, lstFacet); } catch (e) { ok = true; } }
      if (!known) unknownN++;
      lstMarkUnknown(li, lstFacetOn() && !known);
      if (ok) shownN++;
      if (!ok) { li.setAttribute('data-hr-hid', '1'); li.style.display = 'none'; }
      else if (li.getAttribute('data-hr-hid')) { li.removeAttribute('data-hr-hid'); li.style.display = ''; }
    });
    var cnt = document.getElementById('hr-ranch-facet-count');
    if (cnt) cnt.textContent = lstFacetOn() ? 'Showing ' + shownN + ' of ' + items.length + (unknownN ? ' \u00b7 ' + unknownN + ' not in the ledger yet have a dashed outline: they cannot be filtered' : '') : '';
  }
  lstFacetListeners.push(function () { renderRanchAdvice(); });
  // ---- the look of everything the ledger adds to a ranch card ----
  // All of it is one section at the bottom of the card (.hr-kit) plus the badges in the corner (.hr-kit-badges). Every rule
  // starts with one of those two classes, so nothing of Horse Reality's own is touched.
  var RANCH_CSS = [
    '.hr-kit{display:flex;flex-direction:column;gap:4px;width:100%;box-sizing:border-box;margin:0;padding:6px 10px 8px;position:relative;z-index:2;clear:both;flex:0 0 auto;border-top:1px solid rgba(70,89,44,.16);font:500 12px/1.35 system-ui,sans-serif;color:#2E3B1F;text-align:left;}',
    '.hr-kit:empty{display:none;}',
    '.hr-kit *{box-sizing:border-box;letter-spacing:normal;text-transform:none;text-shadow:none;}',
    '.hr-kit [data-hr-limit],.hr-kit [data-hr-advice]{display:flex;flex-direction:column;gap:4px;min-width:0;margin:0;}',
    '.hr-kit .hr-kit-row{display:flex;align-items:center;gap:6px;min-width:0;margin:0;}',
    '.hr-kit .hr-kit-icon{flex:0 0 12px;text-align:center;font-size:12px;line-height:1;color:var(--hr-kit-accent);}',
    '.hr-kit .hr-kit-text{flex:1 1 auto;min-width:0;white-space:normal;overflow-wrap:anywhere;}',
    '.hr-kit .hr-kit-status{font-weight:600;}',
    '.hr-kit .hr-kit-warn,.hr-kit .hr-kit-amber{padding:3px 7px;border-radius:5px;}',
    '.hr-kit .hr-kit-warn{background:#FBEDEB;color:#8E2A20;--hr-kit-accent:#C0281E;cursor:help;}',
    '.hr-kit .hr-kit-warn .hr-kit-text{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}',
    '.hr-kit .hr-kit-amber{background:#FCF3DF;color:#6F4A06;--hr-kit-accent:#B9770E;}',
    '.hr-kit .hr-kit-clean{padding:0 7px;color:#2F6B40;--hr-kit-accent:#2F7D4A;cursor:help;}',
    '.hr-kit .hr-kit-rank{display:flex;align-items:center;gap:8px;}',
    '.hr-kit .hr-kit-segs{display:flex;flex:1 1 auto;gap:3px;}',
    '.hr-kit .hr-kit-seg{flex:1 1 0;height:4px;border-radius:1px;background:#CFD3C8;}',
    '.hr-kit .hr-kit-seg.on{background:var(--hr-kit-accent);}',
    '.hr-kit .hr-kit-count{flex:0 0 auto;min-width:38px;text-align:right;font-weight:600;font-size:11px;font-variant-numeric:tabular-nums;}',
    '.hr-kit .hr-kit-tags{display:flex;flex-wrap:wrap;gap:4px;}',
    '.hr-kit .hr-kit-tag{display:inline-block;height:18px;padding:0 6px;border-radius:4px;font-size:11px;font-weight:600;line-height:18px;white-space:nowrap;}',
    '.hr-kit button.hr-kit-toggle{display:block;width:100%;height:auto;min-height:0;margin:0;padding:2px 7px;border:1px solid #D9CFEA;border-radius:5px;background:#F6F3FB;color:#5B3E8A;font:600 11px/1.5 system-ui,sans-serif;text-align:left;cursor:pointer;box-shadow:none;}',
    '.hr-kit button.hr-kit-toggle:hover{background:#EEE8F8;}',
    '.hr-kit button.hr-kit-toggle:focus-visible{outline:2px solid #5B3E8A;outline-offset:1px;}',
    '.hr-kit [data-hr-sugg]{flex-direction:column;gap:3px;}',
    '.hr-kit .hr-kit-sugg{padding:2px 7px;border-left:3px solid var(--hr-kit-accent);background:rgba(0,0,0,.035);overflow-wrap:anywhere;}',
    '.hr-kit-badges{position:absolute;top:8px;left:8px;display:flex;gap:4px;z-index:20;pointer-events:auto;}',
    '.hr-kit-badges .hr-kit-badge{display:flex;align-items:center;justify-content:center;width:22px;height:22px;box-sizing:border-box;border:1.5px solid rgba(255,255,255,.9);border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.35);font:800 10px/1 system-ui,sans-serif;color:#fff;text-shadow:none;cursor:help;}'
  ].join('\n');
  function ranchKit(li) {
    if (!document.getElementById('hr-kit-css')) {
      var st = document.createElement('style'); st.id = 'hr-kit-css'; st.textContent = RANCH_CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    var kit = li.querySelector('.hr-kit');
    if (!kit) {
      kit = document.createElement('div'); kit.className = 'hr-kit';
      (li.querySelector('.content-wrapper') || li.querySelector('.content') || li).appendChild(kit);
    }
    return kit;
  }
  // Every card is made as tall as the tallest one, with energy, health and care level across them. The ledger's section is
  // made the same height on every card, and whatever a card is still short of goes in as space above those three numbers.
  var evenTimer = null, evenListening = false;
  function evenRanchCards() {
    clearTimeout(evenTimer);
    evenTimer = setTimeout(function () {
      var items = [].slice.call(document.querySelectorAll('li.horse-item[data-horse]'));
      // back to natural heights before measuring
      items.forEach(function (li) {
        var k = li.querySelector('.hr-kit'), info = li.querySelector('.information');
        if (k) { k.style.minHeight = ''; k.style.display = ''; }
        if (info) info.style.paddingTop = '';
      });
      if (!document.querySelector('.hr-kit:not(:empty)')) return; // the ledger is showing nothing on these cards
      var cards = items.filter(function (li) { return li.getClientRects().length; }).map(function (li) { // not the filtered-out ones
        var kit = ranchKit(li);
        kit.style.display = 'flex'; // also on a card with nothing from the ledger
        return { li: li, kit: kit, info: li.querySelector('.information') };
      });
      var section = Math.max.apply(null, cards.map(function (c) { return c.kit.getBoundingClientRect().height; }));
      cards.forEach(function (c) { c.kit.style.minHeight = section + 'px'; });
      // measured to the foot of the section, not the row's height: the grid may already have stretched the row
      cards.forEach(function (c) { c.tall = c.kit.getBoundingClientRect().bottom - c.li.getBoundingClientRect().top; });
      var max = Math.max.apply(null, cards.map(function (c) { return c.tall; }));
      cards.forEach(function (c) {
        var short = max - c.tall;
        if (short < 0.5) return;
        if (c.info) c.info.style.paddingTop = ((parseFloat(getComputedStyle(c.info).paddingTop) || 0) + short) + 'px';
        else c.kit.style.minHeight = (section + short) + 'px';
      });
    }, 50);
    if (!evenListening) {
      evenListening = true;
      window.addEventListener('resize', function () { if (document.querySelector('.hr-kit')) evenRanchCards(); });
      // a picture that arrives late changes its card's height
      document.addEventListener('load', function (e) { if (e.target && e.target.closest && e.target.closest('li.horse-item')) evenRanchCards(); }, true);
    }
  }
  function kitEl(into, tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    into.appendChild(el);
    return el;
  }
  // a line with a small icon and its text; 'accent' colours the icon
  function kitRow(into, cls, icon, text, accent) {
    var row = kitEl(into, 'div', 'hr-kit-row ' + cls);
    if (accent) row.style.setProperty('--hr-kit-accent', accent);
    kitEl(row, 'span', 'hr-kit-icon', icon).setAttribute('aria-hidden', 'true');
    kitEl(row, 'span', 'hr-kit-text', text);
    return row;
  }
  // ---- Enhanced Card Mode (optional, off unless you turn it on) ----
  // A different look for the ranch cards. Horse Reality's own elements stay where they are: they are only restyled, every rule
  // under li.hr-enh, and everything added carries data-hr-enh. Turning it off removes the class and those elements.
  var CARD_ICONS = {
    female: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#D34F91" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="16" r="10"/><path d="M24 26V42M17 34H31"/></svg>',
    male: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#367CC4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="19" cy="29" r="11"/><path d="M27 21L40 8M30 8H40V18"/></svg>',
    gelding: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#32845B" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="19" cy="29" r="11"/><path d="M27 21L40 8M30 8H40V18M11 21L27 37"/></svg>',
    energy: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#C49A28" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14 2-10 12h7l-1 8 10-12h-7z"/></svg>',
    activity: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#80A139" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h5l3-8 4 16 3-8h5"/></svg>',
    heart: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#D36298" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21S2 15 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 7-10 13-10 13z"/></svg>',
    warning: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#A14436" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 21h20zM12 9v5M12 17v.1"/></svg>',
    star: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#31563E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 3 6.5 7 .9-5.1 5 1.3 7.1-6.2-3.4-6.2 3.4 1.3-7.1-5.1-5 7-.9z"/></svg>',
    recommendation: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#896421" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/></svg>',
    pedigree: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E3E9DE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/></svg>',
    analytics: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E3E9DE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18M7 16l5-6 4 3 5-7"/></svg>',
    breeding: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#E3E9DE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21S2 15 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 7-10 13-10 13z"/></svg>'
  };
  var ENH = 'li.horse-item.hr-enh';
  var ENH_CSS = [
    ENH + ' .content{background:#F6F5EF;border:1px solid #D4D9CE;border-radius:10px;overflow:hidden;color:#263F33;}',
    ENH + ' .content-wrapper{padding:10px 10px 0;}',
    ENH + ' .text{display:flex;flex-direction:column;align-items:stretch;position:relative;text-align:left;}',
    ENH + ' .name-and-tagline{display:contents;}',
    ENH + ' .name-and-tagline > a{order:1;display:block;min-height:34px;padding-right:42px;}',
    ENH + ' h2{margin:0;font-size:17px;font-weight:700;line-height:20px;color:#263F33;text-align:left;height:40px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;}',
    ENH + ' .content-wrapper,' + ENH + ' .text,' + ENH + ' .name-and-tagline > a{min-width:0;}',
    ENH + ' .breed-and-age .breed{display:block;}',
    ENH + ' .hr-enh-has-sex img.sex{display:none;}',
    ENH + ' .breed-and-age{order:2;display:block;padding-right:42px;font-size:12px;color:#68776B;text-align:left;}',
    ENH + ' .hr-enh-tiles{order:3;display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:4px;margin:6px 0 4px;}',
    ENH + ' .hr-enh-tile{min-width:0;background:#E5EADE;border:1px solid #D4D9CE;border-radius:6px;padding:2px 3px;text-align:center;}',
    ENH + ' .hr-enh-tile b{display:block;font-size:13px;line-height:1.25;font-variant-numeric:tabular-nums;}',
    ENH + ' .hr-enh-tile small{display:block;font-size:9px;line-height:1.3;color:#4F5D52;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    ENH + ' .name-and-tagline > .tagline{order:4;display:block;font-size:11px;text-align:center;color:#263F33;overflow-wrap:anywhere;}',
    ENH + ' .hr-enh-coi{order:5;font-size:11px;text-align:center;color:#68776B;}',
    ENH + ' .hr-enh-sex{position:absolute;top:0;right:0;width:40px;display:flex;flex-direction:column;align-items:center;font-size:10px;line-height:1.1;color:#68776B;}',
    ENH + ' .hr-enh-sex svg{width:28px;height:28px;}',
    ENH + ' ul.horse-stats{display:flex;flex-direction:column;gap:3px;width:100%;margin:8px 0 0;padding:0;}',
    ENH + ' li.horse-stat{display:flex;align-items:center;gap:6px;width:100%;margin:0;padding:0;}',
    ENH + ' li.horse-stat hr-icon{display:none;}',
    ENH + ' li.horse-stat .hr-enh-ico{order:1;display:flex;}',
    ENH + ' li.horse-stat .hr-enh-ico svg{width:14px;height:14px;}',
    ENH + ' li.horse-stat::after{content:"";order:2;flex:1 1 auto;height:5px;border-radius:3px;background:linear-gradient(90deg,#31563E var(--hr-v,0%),#D4D9CE var(--hr-v,0%));}',
    ENH + ' li.horse-stat > span:not(.hr-enh-ico){order:3;min-width:26px;margin:0;text-align:right;font-size:11px;font-variant-numeric:tabular-nums;}',
    ENH + ' .hr-kit{color:#263F33;border-top-color:#D4D9CE;}',
    ENH + ' .content-wrapper > .hr-kit{margin:0 -10px;width:calc(100% + 20px);align-self:center;}',
    ENH + ' .hr-kit .hr-kit-warn{background:#F3E5DF;color:#A14436;}',
    ENH + ' .hr-kit .hr-kit-amber{background:#F1E6CC;color:#896421;}',
    ENH + ' .hr-kit .hr-kit-icon svg{display:block;width:12px;height:12px;}',
    ENH + ' .hr-kit button.hr-kit-toggle{display:none;}',
    ENH + ' .hr-kit [data-hr-limit] [role=button]{cursor:pointer;}',
    ENH + ' .hr-kit .hr-enh-detail{padding:4px 7px;border:1px solid #D4D9CE;border-radius:5px;background:#fff;font-size:11px;white-space:pre-line;overflow-wrap:anywhere;}',
    ENH + ' .hr-kit .hr-enh-detail[hidden]{display:none;}',
    ENH + ' .hr-kit .hr-enh-foot{display:flex;justify-content:space-around;margin:auto -10px -8px;padding:4px 0;background:#263F33;}',
    ENH + ' .hr-kit .hr-enh-foot button{display:flex;align-items:center;justify-content:center;width:36px;height:28px;margin:0;padding:0;border:0;border-radius:6px;background:transparent;box-shadow:none;cursor:pointer;}',
    ENH + ' .hr-kit .hr-enh-foot button:hover,' + ENH + ' .hr-kit .hr-enh-foot button[aria-expanded=true]{background:#31563E;}',
    ENH + ' .hr-kit .hr-enh-foot button:focus-visible{outline:2px solid #E3E9DE;outline-offset:-2px;}',
    ENH + ' .hr-kit .hr-enh-foot svg{width:18px;height:18px;}'
  ].join('\n');
  function cardIcon(name) {
    var svg = document.importNode(new DOMParser().parseFromString(CARD_ICONS[name], 'image/svg+xml').documentElement, true);
    svg.setAttribute('aria-hidden', 'true');
    return svg;
  }
  function enhEl(into, tag, cls, text) {
    var el = kitEl(into, tag, cls, text);
    el.setAttribute('data-hr-enh', '1');
    return el;
  }
  function plainCard(li) {
    li.querySelectorAll('[data-hr-enh]').forEach(function (e) { e.remove(); });
    li.querySelectorAll('li.horse-stat').forEach(function (e) { e.style.removeProperty('--hr-v'); });
    li.querySelectorAll('.hr-enh-has-sex').forEach(function (e) { e.classList.remove('hr-enh-has-sex'); });
    li.classList.remove('hr-enh');
    li.querySelectorAll('h2').forEach(function (h) { h.removeAttribute('title'); });
  }
  function enhanceCard(li, state) {
    plainCard(li);
    var text = li.querySelector('.content-wrapper .text');
    if (!text) return; // not a card this knows: it stays as it is
    var life = li.getAttribute('data-horse'), info = (state.horseInfo || {})[life], meta = (state.horseMeta || {})[life] || {};
    li.classList.add('hr-enh');
    var heading = text.querySelector('h2');
    if (heading) heading.title = (heading.textContent || '').trim(); // the full name, should two lines not hold it
    // sex: only what the site's own icon says (a gelding is never guessed)
    var img = text.querySelector('img.sex'), sex = img ? String(img.getAttribute('alt') || '').toLowerCase() : '';
    var age = li.querySelector('.breed-and-age .age.desktop') || li.querySelector('.breed-and-age .age');
    var months = age ? HRLib.parseAgeText((age.textContent || '').replace(/\s+/g, ' ').trim()) : null, young = months != null && months < 36;
    var kind = sex === 'mare' ? ['female', young ? 'Filly' : 'Mare'] : sex === 'stallion' ? ['male', young ? 'Colt' : 'Stallion'] : sex === 'gelding' ? ['gelding', 'Gelding'] : null;
    if (kind) {
      text.classList.add('hr-enh-has-sex');
      var g = enhEl(text, 'div', 'hr-enh-sex');
      g.appendChild(cardIcon(kind[0]));
      kitEl(g, 'span', '', kind[1]);
    }
    // from the ledger's record, and from the grade line on the card itself (geldings and horses not saved yet have it too)
    var line = text.querySelector('.tagline:not([data-hrtoolkit-stable-private-tag])');
    var tag = line ? HRLib.parseToolkitTagline(line.textContent) : null;
    var gp = (info && Number(info.geneticPotential)) || (tag && tag.gp) || 0;
    var conf = Math.max(info ? HRLib.bestConformation(meta).best : 0, tag ? tag.conf : 0);
    var tiles = enhEl(text, 'div', 'hr-enh-tiles');
    var disc = cardDiscipline(state, life, info);
    [['GP', gp > 0 ? String(gp) : '\u2013', 'Genetic potential'], ['Conf', conf > 0 ? String(Math.round(conf * 1000) / 1000) : '\u2013', 'Conformation'], [disc.label, disc.score, disc.title]].forEach(function (t) {
      var tile = kitEl(tiles, 'div', 'hr-enh-tile');
      tile.title = t[2];
      kitEl(tile, 'small', '', t[0]); kitEl(tile, 'b', '', t[1]); // what it is just above the number
    });
    if (info && info.coi != null && info.coiRaw) enhEl(text, 'div', 'hr-enh-coi', 'COI ' + info.coiRaw);
    li.querySelectorAll('li.horse-stat').forEach(function (s) {
      var icon = s.querySelector('hr-icon'), which = icon ? String(icon.getAttribute('icon')) : '';
      var name = /bolt/.test(which) ? 'energy' : /wave/.test(which) ? 'activity' : /heart/.test(which) ? 'heart' : '';
      var value = parseFloat(s.textContent);
      if (!name || !isFinite(value)) return;
      s.style.setProperty('--hr-v', Math.max(0, Math.min(100, value)) + '%');
      enhEl(s, 'span', 'hr-enh-ico').appendChild(cardIcon(name));
    });
    var kit = ranchKit(li);
    kit.querySelectorAll('.hr-kit-row').forEach(function (row) {
      var ic = row.querySelector('.hr-kit-icon');
      var name = row.classList.contains('hr-kit-warn') ? 'warning' : row.classList.contains('hr-kit-amber') ? 'recommendation' : ic && ic.textContent === '\u2605' ? 'star' : '';
      if (ic && name) { ic.textContent = ''; ic.appendChild(cardIcon(name)); }
    });
    // the pedigree line opens to the whole list
    var ped = kit.querySelector('[data-hr-limit] .hr-kit-row'), openPed = null;
    if (ped) {
      var detail = enhEl(ped.parentNode, 'div', 'hr-enh-detail', ped.title.replace(/^HR Ledger \u2014 /, ''));
      detail.hidden = true;
      openPed = function () {
        detail.hidden = !detail.hidden;
        ped.setAttribute('aria-expanded', String(!detail.hidden));
        evenRanchCards();
      };
      ped.setAttribute('role', 'button'); ped.tabIndex = 0; ped.setAttribute('aria-expanded', 'false');
      ped.onclick = function (e) { e.preventDefault(); openPed(); };
      ped.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPed(); } };
    }
    // the footer: only buttons that do something on this horse
    var sugg = kit.querySelector('[data-hr-sugg-toggle]'), acts = [];
    if (openPed) acts.push(['pedigree', 'Pedigree details', openPed]);
    if (info) acts.push(['analytics', 'Open in HR Ledger', function () { openInLedger(life); }]);
    if (sugg) acts.push(['breeding', 'Breeding suggestions', function () { sugg.click(); }]);
    if (!acts.length) return;
    var foot = enhEl(kit, 'div', 'hr-enh-foot');
    acts.forEach(function (a) {
      var b = kitEl(foot, 'button');
      b.type = 'button'; b.title = a[1]; b.setAttribute('aria-label', a[1]);
      if (a[0] === 'breeding') b.setAttribute('aria-expanded', String(!!ranchSuggOpen[life]));
      b.appendChild(cardIcon(a[0]));
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); a[2]();
        if (a[0] !== 'analytics') b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
      });
    });
  }
  // the discipline tile: the one with the horse's best score, and its training level there. With no score saved yet, the
  // discipline it is trained furthest in.
  var SHORT_DISCIPLINE = { 'Show Jumping': 'Jumping', 'Flat Racing': 'Racing', 'Western Reining': 'Reining', 'Basic Training': 'Basic' };
  function cardDiscipline(state, life, info) {
    var levels = {}, trained = '';
    String((info && info.training) || '').split(',').forEach(function (part) {
      var m = /^\s*(.*?)\s*-\s*Level\s*(\d+)/i.exec(part), name = m && HRLib.disciplineNameOf(m[1]);
      if (!name) return;
      levels[name] = Number(m[2]);
      if (!trained || levels[name] > levels[trained]) trained = name;
    });
    var comp = HRLib.compSummary(state, life), best = comp && comp.by[0];
    var name = best ? best.discipline : trained, high = best ? best.high : comp ? comp.high : 0, level = name ? levels[name] : 0;
    return {
      label: name ? (SHORT_DISCIPLINE[name] || name) + (level ? ' \u00b7 L' + level : '') : comp ? 'Best score' : 'Discipline',
      score: high > 0 ? String(Math.round(high * 1000) / 1000) : '\u2013',
      title: (name ? name + (level ? ', level ' + level : '') : 'Discipline') + (high > 0 ? ': high score ' + high : ': no score saved yet')
    };
  }
  function renderRanchEnhanced(state) {
    var on = !!(state.settings && state.settings.enhancedCards);
    if (on && !document.getElementById('hr-enh-css')) {
      var st = document.createElement('style'); st.id = 'hr-enh-css'; st.textContent = ENH_CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    document.querySelectorAll('li.horse-item[data-horse]').forEach(function (li) { if (on) enhanceCard(li, state); else plainCard(li); });
    var box = document.getElementById('hr-ranch-enh');
    if (box) box.checked = on;
    evenRanchCards();
  }
  // the switch in the sort bar above the cards (it is also in the ledger's Settings)
  function enhancedSwitch() {
    var label = document.createElement('label');
    label.style.cssText = 'display:inline-flex;align-items:center;gap:4px;margin:0;cursor:pointer;';
    var box = document.createElement('input'); box.type = 'checkbox'; box.id = 'hr-ranch-enh';
    box.addEventListener('change', function () {
      HRStorage.getState(function (state) {
        state.settings = state.settings || {};
        state.settings.enhancedCards = box.checked;
        HRStorage.setState(state, function () { renderRanchAdvice(); renderRanchLimitPills(); });
      });
    });
    label.appendChild(box); label.appendChild(document.createTextNode('Enhanced cards'));
    return label;
  }
  function renderRanchAdvice() {
    var items = document.querySelectorAll('li.horse-item[data-horse]');
    if (!items.length) return;
    HRStorage.peekState(function (state) {
      if (state.settings && state.settings.ranchAdvice === false) { items.forEach(function (li) { li.querySelectorAll('[data-hr-advice]').forEach(function (e) { e.remove(); }); }); renderRanchEnhanced(state); return; }
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      var lives = [];
      items.forEach(function (li) {
        var l = li.getAttribute('data-horse'), info = state.horseInfo && state.horseInfo[l];
        if (info && (!me || String(info.ownerName || '').trim().toLowerCase() === me)) lives.push(l);
      });
      var advice;
      try { advice = HRLib.herdAdvice(state, lives, { noBreeding: true }); } catch (e) { return; }
      // one colour per level, from a dark green (top keeper) to red (sell)
      var COL = { top: '#146C3B', keep: '#1E8449', middle: '#7D8A2B', consider: '#B9770E', sell: '#C0281E', forsale: '#6E7260', nodata: '#8A8F85' };
      ranchSuggPending = {};
      try { applyRanchSort(state, advice); } catch (e) { /* sorting is optional */ }
      items.forEach(function (li) {
        li.querySelectorAll('[data-hr-advice]').forEach(function (e) { e.remove(); });
        var a = advice[li.getAttribute('data-horse')];
        if (!a) return;
        // this horse's part of the ledger section at the bottom of the card, so it never covers the horse or the name
        var box = document.createElement('div');
        box.setAttribute('data-hr-advice', '1');
        box.title = 'HR Ledger\n' + a.reasons.join('\n');
        var accent = COL[a.action] || COL.nodata;
        var label = a.label + (a.price ? ' \u00b7 ~' + a.price.toLocaleString('en-US') : '') + (a.infoal ? ' \u00b7 ' + a.infoal : '');
        var starred = a.protectedHorse || a.action === 'top' || a.action === 'keep';
        if (a.action === 'consider' || a.action === 'sell') kitRow(box, 'hr-kit-amber hr-kit-status', starred ? '\u2605' : '\u25CF', label, accent);
        else kitRow(box, 'hr-kit-status', starred ? '\u2605' : '\u25CF', label, accent);
        var rb = [];
        try { rb = HRLib.replacementBadges(state, li.getAttribute('data-horse')); } catch (e) { /* the mark is optional */ }
        rb.forEach(function (b) {
          var keep = b.kind !== 'sell';
          var row = kitRow(box, keep ? 'hr-kit-status' : 'hr-kit-amber', keep ? '\u2605' : '\u21C4', b.text.replace(/^\u2605 /, ''), keep ? COL.keep : '');
          if (b.title) row.title = b.title;
        });
        // five segments: how far up the herd the horse really sits by rank (all filled = top of the herd, one = bottom)
        if (a.pips) {
          var bar = kitEl(box, 'div', 'hr-kit-rank');
          bar.style.setProperty('--hr-kit-accent', COL[['', 'sell', 'consider', 'middle', 'keep', 'top'][a.pips]] || COL.nodata);
          var segs = kitEl(bar, 'span', 'hr-kit-segs');
          for (var i = 1; i <= 5; i++) kitEl(segs, 'span', 'hr-kit-seg' + (i <= a.pips ? ' on' : ''));
          if (a.rank && a.of) kitEl(bar, 'span', 'hr-kit-count', a.rank + '/' + a.of);
        }
        var tags = [];
        if (a.ranged) tags.push(['\u25C6 Ranged', '#E4EEF9', '#1F5C99']);
        var tcg = HRLib.traitCounts(state.horseInfo && state.horseInfo[li.getAttribute('data-horse')]);
        if (tcg && tcg.GP > 0) tags.push(['G+ \u00d7' + tcg.GP, HRLib.gradeColour('G+'), '#1b1b1b']);
        if (tcg && tcg.VG > 0) tags.push(['VG \u00d7' + tcg.VG, HRLib.gradeColour('VG'), '#1b1b1b']);
        if (tags.length) {
          var tagRow = kitEl(box, 'div', 'hr-kit-tags');
          tags.forEach(function (t) { var el = kitEl(tagRow, 'span', 'hr-kit-tag', t[0]); el.style.background = t[1]; el.style.color = t[2]; });
        }
        function suggestion(into, text, colour) { kitEl(into, 'div', 'hr-kit-sugg', text).style.setProperty('--hr-kit-accent', colour); }
        function stud(b) { return b.name + (b.estBT != null ? ' \u00b7 BT ' + b.estBT : '') + (b.limit === 'clean' ? ' \u00b7 clean' : b.limit === 'hit' ? ' \u00b7 \u26A0 limit' : ''); }
        // the best stallion for a free mare is only worked out when her suggestions are opened: it takes long enough to freeze
        // the page, and for a whole herd of mares it did so dozens of times after every visit
        if (a.freeMare) {
          // a toggle, and the suggestions inside a box that is closed until you open it
          var tg = document.createElement('button');
          tg.type = 'button'; tg.className = 'hr-kit-toggle'; tg.setAttribute('data-hr-sugg-toggle', '1');
          var subBox = document.createElement('div');
          subBox.setAttribute('data-hr-sugg', '1');
          subBox.style.display = 'none';
          tg.addEventListener('click', function (e) { e.preventDefault(); var l = li.getAttribute('data-horse'); ranchSuggOpen[l] = !ranchSuggOpen[l]; syncRanchSugg(); whenIdle(workRanchSugg); });
          box.appendChild(tg); box.appendChild(subBox);
        }
        if (a.freeMare) ranchSuggPending[li.getAttribute('data-horse')] = function (life) {
          var pa = HRLib.partnerAdvice(state, life);
          var subBox2 = box.querySelector('[data-hr-sugg]');
          subBox2.textContent = '';
          if (pa.bestOwn) suggestion(subBox2, '\u2192 Yours: ' + stud(pa.bestOwn), '#2E3B1F');
          if (pa.best && !pa.best.yours) suggestion(subBox2, '\u2192 Other: ' + stud(pa.best) + (pa.best.partner ? ' (partner)' : '') + (pa.best.unlisted ? ' (no fee saved)' : (pa.best.cost ? ' \u00b7 ' + pa.best.cost : '')), '#5B3E8A');
          if (pa.cleanOwn) suggestion(subBox2, '\u2192 Yours, clean: ' + stud(pa.cleanOwn), '#1E8449');
          if (pa.cleanOther) suggestion(subBox2, '\u2192 Other, clean: ' + stud(pa.cleanOther), '#1E8449');
          if (!pa.bestOwn && !(pa.best && !pa.best.yours)) suggestion(subBox2, 'No stallion suggestion yet', '#6E7260');
          syncRanchSugg();
          if (pa.reasons.length) box.title = box.title + '\n\n' + pa.reasons.join('\n');
        };
        // the very bottom of the card, so it sits in the same place on every card
        ranchKit(li).appendChild(box);
        // badges in the top-left corner of the horse's picture (limits are set in the ledger's Settings)
        var stars = HRLib.starsOf(state, li.getAttribute('data-horse'));
        if (stars.length) {
          // on the card itself, so they sit in the corner of the picture whatever layers the horse is drawn in
          if (getComputedStyle(li).position === 'static') li.style.position = 'relative';
          var sb = document.createElement('span');
          sb.className = 'hr-kit-badges';
          sb.setAttribute('data-hr-advice', '1');
          stars.forEach(function (x) {
            var badge = kitEl(sb, 'span', 'hr-kit-badge', x.label || '\u2605');
            badge.title = 'HR Ledger: ' + x.title;
            badge.style.background = { conf: '#C99400', gp: '#14807F', bt: '#7A3DBA' }[x.key];
            if (!x.label) badge.style.fontSize = '13px';
          });
          li.appendChild(sb);
        }
      });
      syncRanchSugg(); // label the closed toggles
      // the ones already open (the page was redrawn)
      renderRanchEnhanced(state);
      whenIdle(workRanchSugg);
    });
  }
  function scheduleRanch() {
    ranchTimers.forEach(clearTimeout);
    ranchTimers = [2000].map(function (ms) { return setTimeout(function () { whenIdle(scrapeRanchAges); whenIdle(scrapeRanchPictures); whenIdle(renderRanchAdvice); whenIdle(renderRanchLimitPills); }, ms); });
    var grid = document.querySelector('ul.horse-grid, ul.horses');
    if (grid && !ranchObserver) {
      // the list can be redrawn (filters, search): watch its direct children only, so adding our block never retriggers it
      ranchObserver = new MutationObserver(function () { clearTimeout(ranchDebounce); ranchDebounce = setTimeout(function () { whenIdle(scrapeRanchAges); whenIdle(scrapeRanchPictures); whenIdle(renderRanchAdvice); whenIdle(renderRanchLimitPills); }, 900); });
      ranchObserver.observe(grid, { childList: true });
    }
  }
  // The page can redraw its rows after the ledger has marked them (for example when it is restored with the Back button): any
  // row without the ledger's mark means the rows are new, so they are marked again.
  var marketCheckAt = 0;
  function marketRecheck() {
    if (!/\/market\//.test(location.pathname) || Date.now() - marketCheckAt < 2500) return;
    var outers = document.querySelectorAll('.market-office-table-row-outer');
    if (!outers.length) return;
    var fresh = [].some.call(outers, function (o) { return !(o.querySelector('.market-office-table-row') || o).hasAttribute('data-hr-mk'); });
    if (!fresh) return;
    marketCheckAt = Date.now();
    highlightMarket(true);
  }
  // A page restored from the browser's back/forward cache keeps its scripts but may have lost or redrawn its rows: draw again.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || !storageAlive()) return;
    marketCheckAt = 0; lstSig = '';
    setTimeout(function () { marketRecheck(); lstRender(true); decoratePedigree(); }, 500);
  });
  function scheduleMarket() {
    marketTimers.forEach(clearTimeout);
    marketTimers = [2000, 6000].map(function (ms) { return setTimeout(function () { whenIdle(highlightMarket); }, ms); });
  }
  // (No storage-change listener here: Chrome would copy the whole ledger into every open Horse Reality tab on every
  // save. The rows are refreshed on load and when the tab is shown again.)
  if (typeof window !== 'undefined' && window.__HR_TEST__) window.__hrMarket = { highlightMarket: highlightMarket, scanTradeStatus: scanTradeStatus, scrapeMySales: scrapeMySales, scrapeBidNotifications: scrapeBidNotifications, checkPendingRetire: checkPendingRetire };

  // ---- fit summary on a horse's page ----
  // A small card in the corner of a Horse Reality horse page saying whether the horse fits your criteria and why
  // (goal boxes, preferred and unwanted genes, notes, producer record). Click it to open the reasons, x to dismiss.
  var fitTimers = [], fitDismissed = '', fitDebounce = null;
  function removeFitBanner() { var e = document.getElementById('hr-fit-banner'); if (e) e.remove(); }
  function renderFitBanner() {
    var life = (window.__HR_TEST__ && window.__HR_TEST_LIFE__) || parseHorseIdFromUrl();
    if (!life) { removeFitBanner(); return; }
    if (fitDismissed === life) return;
    HRStorage.peekState(function (state) {
      if (state.settings && state.settings.fitBanner === false) { removeFitBanner(); return; }
      var f = HRLib.fitSummary(state, life), marks = [];
      try { marks = HRLib.replacementBadges(state, life); } catch (e) { /* the mark is optional */ }
      var noGoals = f.verdict === 'nogoals';
      if (noGoals && !marks.length) { removeFitBanner(); return; }
      var colours = { fits: '#4C7A52', near: '#3A78C2', misses: '#9C4A3B', unknown: '#6E7260' };
      var open = false;
      try { open = sessionStorage.getItem('hrFitOpen') === '1'; } catch (e) { /* no storage */ }
      var box = document.getElementById('hr-fit-banner');
      if (!box) { box = document.createElement('div'); box.id = 'hr-fit-banner'; document.body.appendChild(box); }
      else { open = box.getAttribute('data-open') === '1'; }
      box.setAttribute('data-open', open ? '1' : '0');
      box.style.cssText = 'position:fixed;left:12px;bottom:64px;max-width:340px;z-index:2147483646;background:#fff;color:#262A1E;border:1px solid #DBD5BE;border-left:6px solid ' + (colours[f.verdict] || colours.unknown) + ';border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.2);font:13px/1.4 system-ui,sans-serif;';
      while (box.firstChild) box.removeChild(box.firstChild);
      var head = document.createElement('div');
      head.style.cssText = 'display:flex;gap:8px;align-items:center;padding:8px 10px;cursor:pointer;';
      var title = document.createElement('div');
      title.style.cssText = 'flex:1;font-weight:600;';
      title.textContent = noGoals ? 'HR Ledger' : 'HR Ledger: ' + f.headline;
      var arrow = document.createElement('span');
      arrow.textContent = open ? '\u25be' : '\u25b8';
      var close = document.createElement('span');
      close.textContent = '\u00d7';
      close.title = 'Hide for this page';
      close.style.cssText = 'font-size:18px;line-height:1;padding:0 2px;';
      head.appendChild(title); head.appendChild(arrow); head.appendChild(close);
      head.addEventListener('click', function (e) {
        if (e.target === close) { fitDismissed = life; removeFitBanner(); return; }
        var nowOpen = box.getAttribute('data-open') !== '1';
        box.setAttribute('data-open', nowOpen ? '1' : '0');
        try { sessionStorage.setItem('hrFitOpen', nowOpen ? '1' : '0'); } catch (err) { /* no storage */ }
        renderFitBanner();
      });
      box.appendChild(head);
      marks.forEach(function (b) {
        var mark = document.createElement('div');
        mark.style.cssText = 'margin:0 10px 8px;padding:3px 9px;border-radius:8px;font-weight:600;color:#fff;background:' + (b.kind === 'sell' ? '#B9770E' : '#1E8449') + ';';
        mark.textContent = b.text;
        mark.title = b.title;
        box.appendChild(mark);
        if (open) {
          var why = document.createElement('div');
          why.style.cssText = 'margin:-4px 10px 8px;white-space:pre-wrap;font-size:12px;';
          why.textContent = b.title;
          box.appendChild(why);
        }
      });
      if (open && !noGoals) {
        var list = document.createElement('div');
        list.style.cssText = 'padding:0 10px 8px;border-top:1px solid #EEE9D6;';
        f.lines.forEach(function (l) {
          var row = document.createElement('div');
          row.style.cssText = 'padding:3px 0;color:' + (l.ok === true ? '#46592C' : l.ok === false ? '#9C4A3B' : '#6E7260') + ';';
          row.textContent = (l.ok === true ? '\u2713 ' : l.ok === false ? '\u2717 ' : '\u2022 ') + l.text;
          list.appendChild(row);
        });
        box.appendChild(list);
      }
    });
  }
  function scheduleFit() {
    fitTimers.forEach(clearTimeout);
    fitTimers = [2000, 6000, 14000].map(function (ms) { return setTimeout(function () { whenIdle(renderFitBanner); }, ms); });
  }
  // Refresh when you come back to this tab (for example after changing a setting in the dashboard)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !storageAlive()) return;
    clearTimeout(fitDebounce);
    fitDebounce = setTimeout(function () { renderFitBanner(); highlightMarket(); }, 2300);
  });

  // ---- competition results: scores of your horses in the disciplines ----
  // Two places are read: a competition's results page (a list of horses with a score, like the conformation show results; the
  // discipline is taken from the page title or address), and the "competition results" block of a horse's stats page. Only
  // horses that are yours (or already saved) are recorded. Because these pages can be laid out differently from the show
  // pages, a message says how many scores were read; if none appears on a competition page, tell the developer.
  var lastCompSig = '';
  function readCompetitionPage() {
    // a competition's results page is /competitions/<id> (the entry page, ending /enter, is not read); older layouts had /results
    if (/conformation-shows/.test(location.pathname) || /\/enter\/?$/.test(location.pathname) || !/\/competitions\/|results/.test(location.pathname)) return null;
    var h1 = document.querySelector('.competition-title') || document.querySelector('h1'), title = h1 ? (h1.textContent || '').replace(/\s+/g, ' ').trim() : '';
    var discipline = HRLib.disciplineNameOf(title) || HRLib.disciplineNameOf(location.pathname);
    if (!discipline) return null;
    var rows = [];
    document.querySelectorAll('.responsive-tr, tr').forEach(function (tr) {
      var link = tr.querySelector('a[href*="/horses/"]'), m = link && /\/horses\/(\d+)\//.exec(link.getAttribute('href') || '');
      if (!m) return;
      var scoreEl = tr.querySelector('.text-right strong.fontbigger') || tr.querySelector('strong.fontbigger') || tr.querySelector('.text-right strong');
      var sm = scoreEl && /\d+(?:\.\d+)?/.exec((scoreEl.textContent || '').replace(/,/g, ''));
      if (!sm) return;
      var owner = tr.querySelector('a[href*="/user/"]');
      rows.push({ life: m[1], score: parseFloat(sm[0]), owner: owner ? (owner.textContent || '').trim() : '', mine: tr.classList.contains('mine'), el: tr });
    });
    return rows.length ? { name: title, discipline: discipline, rows: rows, id: ((/\/competitions\/([0-9a-f-]{8,})/i.exec(location.pathname) || /\/([0-9a-f-]{8,})\/results/i.exec(location.pathname) || [])[1]) || title } : null;
  }
  function scrapeCompetitionResults() {
    var res = readCompetitionPage();
    if (!res) return;
    var sig = res.id + '|' + res.rows.map(function (r) { return r.life + ':' + r.score; }).join(',');
    if (sig === lastCompSig) return;
    lastCompSig = sig;
    HRStorage.getState(function (state) {
      if (!state.horseMeta) state.horseMeta = {};
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase(), saved = 0;
      res.rows.forEach(function (r) {
        if (!(r.mine || (me && r.owner.toLowerCase() === me)) && !(state.horseInfo && state.horseInfo[r.life])) return;
        var meta = Object.assign({}, state.horseMeta[r.life]);
        var log = Array.isArray(meta.compLog) ? meta.compLog.slice() : [];
        if (log.some(function (e) { return e.comp === res.id && e.score === r.score; })) return;
        log.push({ comp: res.id, name: res.name, discipline: res.discipline, score: r.score, seenAt: Date.now() });
        meta.compLog = log.slice(-40);
        HRLib.recordCompScore(meta, r.score, res.discipline, { event: res.name });
        var by = Object.assign({}, meta.comp && meta.comp.by), rec = Object.assign({}, by[res.discipline]);
        rec.n = (rec.n || 0) + 1; by[res.discipline] = rec; meta.comp = Object.assign({}, meta.comp, { by: by });
        state.horseMeta[r.life] = meta; saved++;
      });
      if (!saved) return;
      HRStorage.setState(state, function () { showToast('HR Ledger: ' + saved + ' ' + res.discipline + ' score' + (saved === 1 ? '' : 's') + ' saved'); });
    });
  }
  // the "Latest 25 competition results" block on a horse's stats page: rows of date, level ("BRE - Training Level"), score and
  // position; the HRToolkit summary table above it (All-time high / low) is read too. The discipline is the one named in the
  // row or the block; a short code like "BRE" is matched to the discipline the horse is in training for (and remembered).
  var lastCompStatsSig = '';
  function isoFromDmy(t) { var m = /(\d{1,2})-(\d{1,2})-(\d{4})/.exec(t || ''); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; }
  function scrapeCompetitionStats() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    var rows = [], sum = null, blockDisc = '';
    document.querySelectorAll('.half_block').forEach(function (block) {
      var top = block.querySelector('.top');
      if (!top || !/competition/i.test(top.textContent || '') || /show results/i.test(top.textContent || '')) return;
      blockDisc = HRLib.disciplineNameOf(top.textContent || '') || blockDisc;
      var all = block.querySelector('.hrtoolkit-summary-alltime');
      if (all) {
        var tds = all.querySelectorAll('td'), hi = parseFloat((tds[1] && tds[1].textContent) || ''), lo = parseFloat((tds[2] && tds[2].textContent) || '');
        if (hi > 0) sum = { high: hi, low: lo > 0 ? lo : 0 };
      }
      block.querySelectorAll('.row_460').forEach(function (row) {
        var cols = row.querySelectorAll(':scope > div');
        if (cols.length < 3) return;
        var dateText = (cols[0].textContent || '').trim(), level = (cols[1].textContent || '').replace(/\s+/g, ' ').trim();
        var vm = /\d+(?:\.\d+)?/.exec((cols[2].textContent || '').replace(/,/g, ''));
        // older layout: category, score; current layout: date, level, score, position
        if (!/\d{1,2}-\d{1,2}-\d{4}/.test(dateText)) { level = dateText; dateText = ''; vm = /\d+(?:\.\d+)?/.exec((cols[2].textContent || '').replace(/,/g, '')) || vm; }
        if (!vm) return;
        var cm = /^\s*([A-Za-z]{2,5})\s*-/.exec(level);
        rows.push({ level: level, date: isoFromDmy(dateText), score: parseFloat(vm[0]), code: cm ? cm[1].toUpperCase() : '', named: HRLib.disciplineNameOf(level) });
      });
    });
    if (!rows.length && !sum) return;
    var sig = id + '|' + rows.map(function (r) { return r.date + r.score; }).join(',') + '|' + (sum ? sum.high + '/' + sum.low : '');
    if (sig === lastCompStatsSig) return;
    lastCompStatsSig = sig;
    HRStorage.getState(function (state) {
      if (!state.horseMeta) state.horseMeta = {};
      var info = (state.horseInfo && state.horseInfo[id]) || {};
      var trainedAll = String(info.training || '').split(',').map(function (t) { return HRLib.disciplineNameOf(t); }).filter(Boolean);
      var trained = trainedAll.length === 1 ? trainedAll[0] : '';
      var codes = Object.assign({}, state.settings && state.settings.compCodes), codesChanged = false;
      function discOf(r) {
        if (r.named) return r.named;
        if (blockDisc) return blockDisc;
        if (r.code && codes[r.code]) return codes[r.code];
        if (trained) { if (r.code) { codes[r.code] = trained; codesChanged = true; } return trained; }
        return r.code ? 'Other (' + r.code + ')' : '';
      }
      var meta = Object.assign({}, state.horseMeta[id]), changed = false, fallback = '';
      rows.forEach(function (r) {
        var disc = discOf(r);
        if (!disc) return;
        fallback = fallback || disc;
        if (HRLib.recordCompScore(meta, r.score, disc, { event: r.level, date: r.date })) changed = true;
      });
      if (sum) {
        var sd = fallback || trained || blockDisc;
        if (sd) {
          if (HRLib.recordCompScore(meta, sum.high, sd, { event: 'HRToolkit all-time high' })) changed = true;
          if (sum.low && HRLib.recordCompScore(meta, sum.low, sd, { event: 'HRToolkit all-time low' })) changed = true;
        }
      }
      if (codesChanged) { state.settings = Object.assign({}, state.settings, { compCodes: codes }); changed = true; }
      if (!changed) return;
      state.horseMeta[id] = meta;
      HRStorage.setState(state, function () { showToast('HR Ledger: competition scores saved for this horse'); });
    });
  }

  // ---- conformation show results page ----
  // A show's results page lists every horse in each category (Foals / Mares / Stallions / Geldings) with its rank and
  // score. The score of each horse that is in the ledger (or is yours) raises its top conformation score, and the
  // result is kept in a short per-horse log of shows (used for the Star predicate count on the horse's page).
  var lastShowSig = '';
  function readShowResults() {
    var frames = document.querySelectorAll('.component.frame.show-table');
    if (!frames.length) return null;
    var h1 = document.querySelector('h1');
    var out = {
      showId: ((/\/show\/([0-9a-f-]{8,})\//i.exec(location.pathname) || [])[1]) || '',
      name: h1 ? (h1.textContent || '').replace(/\s+/g, ' ').trim() : 'Conformation show',
      rows: []
    };
    frames.forEach(function (fr) {
      var t = fr.querySelector('.title');
      var category = t ? (t.textContent || '').replace(/\s+/g, ' ').trim() : '';
      fr.querySelectorAll('.responsive-tr').forEach(function (tr) {
        var link = tr.querySelector('a[href*="/horses/"]');
        var m = link && /\/horses\/(\d+)\//.exec(link.getAttribute('href') || '');
        if (!m) return;
        var scoreEl = tr.querySelector('.text-right strong.fontbigger') || tr.querySelector('strong.fontbigger');
        var sm = scoreEl && /\d+(?:\.\d+)?/.exec((scoreEl.textContent || '').replace(/,/g, ''));
        if (!sm) return;
        var rankEl = tr.querySelector('.text-bold');
        var rank = 0;
        if (rankEl) {
          var rimg = rankEl.querySelector('img[alt$="Prize"]');
          var rm = rimg ? /(\d+)/.exec(rimg.getAttribute('alt') || '') : /#\s*(\d+)/.exec(rankEl.textContent || '');
          rank = rm ? parseInt(rm[1], 10) : 0;
        }
        var pm = /(\d)(?:st|nd|rd|th) Premium/i.exec((scoreEl.innerHTML || ''));
        var owner = tr.querySelector('a[href*="/user/"]');
        out.rows.push({
          life: m[1], score: parseFloat(sm[0]), rank: rank, premium: pm ? parseInt(pm[1], 10) : 0,
          category: category, owner: owner ? (owner.textContent || '').trim() : '',
          mine: tr.classList.contains('mine'), el: tr
        });
      });
    });
    return out.rows.length ? out : null;
  }
  // ---- the conformation show entry page: warn before entering horses that are not ready ----
  // A horse that "needs caretaking" or has no show halter on gets a small badge in its row, and pressing "Enter for ... each" or
  // "Enter ALL" first lists the horses concerned (only the ticked ones for "Enter for", every horse for "Enter ALL") and asks
  // whether to go on, because an unprepared horse may score worse. Switch: Settings > On Horse Reality > Conformation shows.
  var careOn = true, careBound = false, carePassUntil = 0, careScope = 'selected', careSig = '';
  var CARE_BOX = 'input[name="participant[]"][type="checkbox"]';
  function isShowEntryPage() { return /^\/conformation-shows\/.+\/enter\/?$/.test(location.pathname); }
  function careRows() {
    var out = [];
    document.querySelectorAll(CARE_BOX).forEach(function (b) { var r = b.closest('.responsive-tr'); if (r && out.indexOf(r) < 0) out.push(r); });
    return out;
  }
  function careText(el) {
    var parts = [el.textContent || ''];
    [el].concat(Array.prototype.slice.call(el.querySelectorAll('*'))).forEach(function (n) {
      ['title', 'aria-label', 'alt', 'data-original-title', 'src', 'class'].forEach(function (a) { var v = n.getAttribute && n.getAttribute(a); if (v) parts.push(v); });
    });
    return parts.join(' ').replace(/\s+/g, ' ').toLowerCase();
  }
  // What is missing for this entry row: [] when it is ready.
  function careIssues(row) {
    var c = row.cloneNode(true), out = [];
    c.querySelectorAll('[data-hrl-care]').forEach(function (n) { n.remove(); });
    if (/need(?:s)?[\s_-]*caretaking/.test(careText(c))) out.push('needs caretaking');
    var cell = c.querySelector('.tack') || c.querySelector('[class*="col-3"]');
    if (cell) { var t = careText(cell); if (/no halter|without halter|no tack/.test(t) || t.indexOf('halter') < 0) out.push('no halter'); }
    return out;
  }
  function careName(row) { var a = row.querySelector('a[href*="/horses/"]'); var t = a && a.textContent.replace(/\s+/g, ' ').trim(); return t || (row.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Unknown horse'; }
  function unpreparedRows(scope) {
    var res = [];
    careRows().forEach(function (row) {
      var box = row.querySelector(CARE_BOX);
      if (!box || box.disabled || (scope !== 'all' && !box.checked)) return;
      var is = careIssues(row);
      if (is.length) res.push({ name: careName(row), issues: is });
    });
    return res;
  }
  function paintCareBadges(on) {
    var rows = careRows(), sig = (on ? 1 : 0) + '|' + rows.length;
    if (sig === careSig) return;
    careSig = sig;
    document.querySelectorAll('[data-hrl-care]').forEach(function (n) { n.remove(); });
    if (!on) return;
    rows.forEach(function (row) {
      var is = careIssues(row);
      if (!is.length) return;
      var host = row.querySelector('.tack') || row.querySelector('[class*="col-3"]') || row;
      var b = document.createElement('span');
      b.setAttribute('data-hrl-care', '1');
      b.textContent = '⚠ ' + is.join(' · ');
      b.title = 'The ledger: this horse may get a worse show result until this is fixed';
      b.style.cssText = 'margin-left:6px;padding:1px 6px;border-radius:9px;background:#FBE9C6;color:#7A4B00;font-size:11px;font-weight:600;white-space:nowrap;align-self:center;';
      host.appendChild(b);
    });
  }
  function careDialog(list, onGo) {
    var old = document.getElementById('hrl-care-dialog'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'hrl-care-dialog';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px;';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#222;max-width:440px;width:100%;border-radius:12px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.35);font:14px/1.45 system-ui,sans-serif;';
    var shown = list.slice(0, 12);
    var h = document.createElement('div');
    h.style.cssText = 'font-size:17px;font-weight:700;margin-bottom:6px;';
    h.textContent = list.length + (list.length === 1 ? ' horse is' : ' horses are') + ' not ready for the show';
    var p = document.createElement('div');
    p.style.cssText = 'color:#555;margin-bottom:10px;';
    p.textContent = 'Horses that are missing care or tack may get worse show results.';
    var ul = document.createElement('ul');
    ul.style.cssText = 'margin:0 0 14px;padding-left:18px;max-height:240px;overflow:auto;';
    shown.forEach(function (x) { var li = document.createElement('li'); var s = document.createElement('strong'); s.textContent = x.name; li.appendChild(s); li.appendChild(document.createTextNode(' — ' + x.issues.join(', '))); ul.appendChild(li); });
    if (list.length > shown.length) { var more = document.createElement('li'); more.textContent = 'and ' + (list.length - shown.length) + ' more'; ul.appendChild(more); }
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';
    function btn(txt, primary) { var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.style.cssText = 'padding:8px 14px;border-radius:8px;border:1px solid ' + (primary ? '#B26A00' : '#bbb') + ';background:' + (primary ? '#F0A020' : '#fff') + ';color:#222;font:inherit;font-weight:600;cursor:pointer;'; return b; }
    var back = btn('Go back', false), go = btn('Enter anyway', true);
    function close() { wrap.remove(); document.removeEventListener('keydown', onKey, true); }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    back.addEventListener('click', close);
    go.addEventListener('click', function () { close(); onGo(); });
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey, true);
    row.appendChild(back); row.appendChild(go);
    box.appendChild(h); box.appendChild(p); box.appendChild(ul); box.appendChild(row);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    back.focus();
  }
  function bindCareGuard() {
    if (careBound) return;
    careBound = true;
    document.addEventListener('click', function (e) {
      if (!careOn || Date.now() < carePassUntil) return;
      var b = e.target && e.target.closest && e.target.closest('button');
      if (!b) return;
      var label = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase(), all = b.classList.contains('selectAllHorses');
      if (!all && label.indexOf('enter for') !== 0 && label !== 'enter all') return;
      careScope = all ? 'all' : 'selected';
      var bad = unpreparedRows(careScope);
      if (!bad.length) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      careDialog(bad, function () { carePassUntil = Date.now() + 4000; b.click(); });
    }, true);
    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (!careOn || Date.now() < carePassUntil || !(f instanceof HTMLFormElement) || !f.querySelector(CARE_BOX)) return;
      var bad = unpreparedRows(careScope);
      if (!bad.length) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      careDialog(bad, function () { carePassUntil = Date.now() + 4000; if (f.requestSubmit) f.requestSubmit(); else f.submit(); });
    }, true);
  }
  function watchShowEntryCare() {
    if (!isShowEntryPage()) return;
    bindCareGuard();
    HRStorage.peekState(function (state) {
      careOn = !(state.settings && state.settings.showEntryWarn === false);
      paintCareBadges(careOn);
    });
  }
  // ---- type to search in Horse Reality's long drop-downs ----
  // The horse and breed pickers (Breed page mares, Fitting Room, Foal Pastures, Market and task forms) are plain lists of up to
  // hundreds of horses. A list of 8 or more entries gets a box you can type in: it narrows as you type (every word must match the
  // name, the life number or the label), the arrow keys and Enter pick, Esc puts the old choice back. The real list stays on the
  // page (hidden) and gets the same change, so the site and the ledger carry on as before. The list is read each time it opens,
  // so the ledger's own labels on the Breed page mares (IN FOAL, COVERED, BELOW GOALS) show here too. Settings turn it off.
  var TA_SELECTORS = ['horse', 'fittingRoomHorseSelect', 'breed-id', 'breed_id-id', 'horseSelectForMarket', 'itemSelectForMarket', 'horseSelectForLaboratory', 'semenSelectForMarket', 'itemId', 'breed', 'secondhorse'].map(function (id) { return 'select#' + id; }).concat(['select.selectHorseForFoalPasture', 'select[id^="horseSelectForTask-"]']).join(',');
  var TA_MIN = 8, taOn = true;
  function taStyleOnce() {
    if (document.getElementById('hrl-ta-style')) return;
    var st = document.createElement('style');
    st.id = 'hrl-ta-style';
    st.textContent = '.hrl-ta-list{position:absolute;top:100%;left:0;right:0;max-height:300px;overflow-y:auto;background:#fff;color:#222;border:1px solid #bbb;border-top:none;border-radius:0 0 4px 4px;z-index:1000;display:none;box-shadow:0 4px 10px rgba(0,0,0,.18);text-align:left;font-weight:400;}' +
      '.hrl-ta-item{padding:6px 9px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.hrl-ta-item:hover{background:#f0f0f0;}.hrl-ta-item.cur{background:#e4ecf3;}.hrl-ta-item[aria-selected="true"]{background:#cfe0f0;}' +
      '.hrl-ta-item.off{color:#999;cursor:default;}.hrl-ta-item.none{color:#777;font-style:italic;}.hrl-ta-empty{padding:6px 9px;color:#777;font-style:italic;}';
    document.head.appendChild(st);
  }
  function taOptions(sel) {
    return Array.prototype.map.call(sel.options, function (o, i) {
      return { i: i, value: o.value, text: (o.textContent || '').replace(/\s+/g, ' ').trim(), color: o.style.color, weight: o.style.fontWeight, off: o.disabled };
    });
  }
  function taUnwrap(box) {
    var sel = box.nextElementSibling;
    if (sel && sel.getAttribute('data-hrl-typeahead')) { sel.style.display = ''; sel.removeAttribute('data-hrl-typeahead'); sel.removeAttribute('data-hrtk-typeahead'); }
    box.remove();
  }
  function taSync(sel, box) {
    var input = box.querySelector('input'), cur = sel.options[sel.selectedIndex], blank = sel.options[0] && sel.options[0].value === '' ? sel.options[0] : null;
    var text = cur && cur.value !== '' ? (cur.textContent || '').replace(/\s+/g, ' ').trim() : '';
    var ph = blank ? (blank.textContent || '').replace(/\s+/g, ' ').trim() : 'Type to search...';
    if (input.placeholder !== ph) input.placeholder = ph;
    if (document.activeElement !== input && input.value !== text) input.value = text;
    if (sel.disabled) { input.disabled = true; } else if (input.disabled) input.disabled = false;
  }
  function taWrap(sel) {
    taStyleOnce();
    var width = sel.offsetWidth;
    var box = document.createElement('div');
    box.className = 'hrl-ta';
    box.style.cssText = 'position:relative;display:inline-block;vertical-align:top;max-width:100%;width:' + (width > 120 ? width + 'px' : '100%') + ';';
    var input = document.createElement('input');
    input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false;
    input.className = String(sel.className || '').split(/\s+/).filter(function (c) { return c && !/^col-/.test(c); }).join(' ');
    input.style.cssText = 'width:100%;box-sizing:border-box;';
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false');
    var list = document.createElement('div');
    list.className = 'hrl-ta-list'; list.setAttribute('role', 'listbox');
    box.appendChild(input); box.appendChild(list);
    sel.parentNode.insertBefore(box, sel);
    sel.style.display = 'none';
    // marked as handled, so another extension that offers the same thing does not wrap this list a second time
    sel.setAttribute('data-hrl-typeahead', '1'); sel.setAttribute('data-hrtk-typeahead', 'true');
    var shown = [], hi = -1, typed = false;
    function close() { list.style.display = 'none'; input.setAttribute('aria-expanded', 'false'); hi = -1; }
    function mark(n) {
      var rows = list.querySelectorAll('.hrl-ta-item');
      rows.forEach(function (r) { r.setAttribute('aria-selected', 'false'); });
      hi = n;
      if (n >= 0 && n < rows.length) { rows[n].setAttribute('aria-selected', 'true'); if (rows[n].scrollIntoView) rows[n].scrollIntoView({ block: 'nearest' }); }
    }
    function pick(o) {
      if (!o || o.off) return;
      sel.selectedIndex = o.i;
      close(); typed = false;
      input.value = o.value === '' ? '' : o.text;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      input.blur();
    }
    function open(q) {
      var terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
      shown = taOptions(sel).filter(function (o) {
        if (o.value === '') return !terms.length;
        var hay = (o.text + ' ' + o.value).toLowerCase();
        return terms.every(function (t) { return hay.indexOf(t) > -1; });
      }).slice(0, 300);
      list.textContent = '';
      var curIdx = sel.selectedIndex;
      shown.forEach(function (o, n) {
        var d = document.createElement('div');
        d.className = 'hrl-ta-item' + (o.i === curIdx ? ' cur' : '') + (o.off ? ' off' : '') + (o.value === '' ? ' none' : '');
        d.setAttribute('role', 'option'); d.setAttribute('aria-selected', 'false'); d.setAttribute('data-n', String(n));
        d.textContent = o.text || '—';
        d.title = o.text;
        if (o.color) d.style.color = o.color;
        if (o.weight) d.style.fontWeight = o.weight;
        list.appendChild(d);
      });
      if (!shown.length) { var e = document.createElement('div'); e.className = 'hrl-ta-empty'; e.textContent = 'Nothing matches'; list.appendChild(e); }
      list.style.display = 'block'; input.setAttribute('aria-expanded', 'true');
      hi = -1;
    }
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) { var d = e.target.closest ? e.target.closest('.hrl-ta-item') : null; if (d) pick(shown[Number(d.getAttribute('data-n'))]); });
    input.addEventListener('focus', function () { typed = false; input.select(); open(''); });
    input.addEventListener('input', function () { typed = true; open(input.value); });
    input.addEventListener('blur', function () { close(); typed = false; taSync(sel, box); });
    input.addEventListener('keydown', function (e) {
      var isOpen = list.style.display === 'block';
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen) { open(typed ? input.value : ''); return; }
        var n = shown.length; if (!n) return;
        mark(e.key === 'ArrowDown' ? (hi < n - 1 ? hi + 1 : 0) : (hi > 0 ? hi - 1 : n - 1));
      } else if (e.key === 'Enter') {
        if (!isOpen) return;
        e.preventDefault();
        if (hi >= 0) pick(shown[hi]); else if (shown.length === 1) pick(shown[0]);
      } else if (e.key === 'Escape') {
        if (isOpen) { e.preventDefault(); e.stopPropagation(); close(); typed = false; taSync(sel, box); }
      }
    });
    taSync(sel, box);
  }
  function watchTypeahead() {
    if (!document.querySelector(TA_SELECTORS) && !document.querySelector('.hrl-ta')) return;
    document.querySelectorAll('.hrl-ta').forEach(function (b) { var n = b.nextElementSibling; if (!n || n.tagName !== 'SELECT' || !n.getAttribute('data-hrl-typeahead')) b.remove(); }); // the page replaced its list
    HRStorage.peekState(function (state) {
      taOn = !(state.settings && state.settings.typeahead === false);
      if (!taOn) { document.querySelectorAll('.hrl-ta').forEach(taUnwrap); return; }
      document.querySelectorAll(TA_SELECTORS).forEach(function (sel) {
        if (sel.multiple) return;
        var prev = sel.previousElementSibling;
        if (prev && prev.classList.contains('hrl-ta')) { taSync(sel, prev); return; }
        if (sel.getAttribute('data-hrtk-typeahead') || (prev && /typeahead/.test(prev.className || ''))) return;
        if (sel.disabled || !sel.offsetParent) return;
        var real = Array.prototype.filter.call(sel.options, function (o) { return o.value !== ''; }).length;
        if (real >= TA_MIN) taWrap(sel);
      });
    });
  }
  // ---- backgrounds: a picture of your own behind the site, and behind the horse on its page ----
  // Each is a list of addresses (one picked at random per page load). A picture is only used once it has loaded here, so a
  // blocked or broken address never leaves the page blank. Skipped while HR Tools' own page background is in place.
  var bgState = {}, bgSlotPage = { sig: '', url: '' }, bgSlotHorse = { sig: '', url: '' };
  function bgLoad(u) {
    if (!bgState[u]) {
      bgState[u] = 'wait';
      try { var im = new Image(); im.onload = function () { bgState[u] = 'ok'; }; im.onerror = function () { bgState[u] = 'bad'; }; im.src = u; } catch (e) { bgState[u] = 'bad'; }
    }
    return bgState[u];
  }
  function bgChoose(slot, urls) {
    var sig = urls.join('\n');
    if (slot.sig !== sig) { slot.sig = sig; slot.url = ''; }
    if (slot.url && bgState[slot.url] === 'bad') slot.url = '';
    if (!slot.url) {
      var ok = urls.filter(function (u) { return bgState[u] !== 'bad'; });
      if (!ok.length) return '';
      slot.url = ok[Math.floor(Math.random() * ok.length)];
    }
    return bgLoad(slot.url) === 'ok' ? slot.url : '';
  }
  function bgPageClear() {
    var l = document.getElementById('hrl-page-bg');
    if (l) l.remove();
    if (document.body) document.body.removeAttribute('data-hrl-pagebg');
  }
  function bgPageApply(url, blur, skipCustom) {
    var body = document.body;
    if (!body) return;
    if (document.getElementById('hrtoolkit-page-background-layer')) { bgPageClear(); return; } // HR Tools already does this
    if (skipCustom && body.classList.contains('user-profile') && /background/.test(body.getAttribute('style') || '')) { bgPageClear(); return; } // a profile with its own
    if (!document.getElementById('hrl-bg-style')) {
      var st = document.createElement('style');
      st.id = 'hrl-bg-style';
      st.textContent = 'body[data-hrl-pagebg]{background:none !important;position:relative;isolation:isolate;}' +
        '#hrl-page-bg{position:fixed;inset:0;z-index:-1;pointer-events:none;background-position:center;background-size:cover;background-repeat:no-repeat;transform-origin:center;}';
      (document.head || document.documentElement).appendChild(st);
    }
    var layer = document.getElementById('hrl-page-bg');
    if (!layer) { layer = document.createElement('div'); layer.id = 'hrl-page-bg'; body.appendChild(layer); }
    var bg = 'url("' + url + '")';
    if (layer.style.backgroundImage !== bg) layer.style.backgroundImage = bg;
    layer.style.filter = blur > 0 ? 'blur(' + blur + 'px)' : 'none';
    layer.style.transform = blur > 0 ? 'scale(1.06)' : 'none';
    body.setAttribute('data-hrl-pagebg', '1');
  }
  // the default backdrop layers of the horse picture on a horse's page (the ones the game supplies, not an equipped background)
  function bgHorseLayers() {
    var host = document.querySelector('horsereality-horse'), root = host && host.shadowRoot;
    if (!root) return [];
    return Array.prototype.filter.call(root.querySelectorAll('hr-horse-image-layer'), function (l) {
      return l.shadowRoot && l.shadowRoot.querySelector('img') && (l.hasAttribute('data-hrl-bg') || /\/images\/profilebg/.test(l.getAttribute('url') || ''));
    });
  }
  function bgHorseApply(url) {
    bgHorseLayers().forEach(function (l) {
      var img = l.shadowRoot.querySelector('img');
      if (!url) {
        if (l.hasAttribute('data-hrl-bg')) { var was = l.getAttribute('data-hrl-bg'); if (was) img.setAttribute('src', was); l.removeAttribute('data-hrl-bg'); }
        return;
      }
      if (!l.hasAttribute('data-hrl-bg')) l.setAttribute('data-hrl-bg', img.getAttribute('src') || '');
      if (img.getAttribute('src') !== url) img.setAttribute('src', url);
      if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
    });
  }
  function watchBackgrounds() {
    var onHorse = /^\/horses\/\d+/.test(location.pathname);
    HRStorage.peekState(function (state) {
      var s = state.settings || {}, L = HRLib;
      var pageUrls = s.pageBgOn ? L.bgParse(s.pageBgUrls).urls : [], horseUrls = s.horseBgOn && onHorse ? L.bgParse(s.horseBgUrls).urls : [];
      if (!pageUrls.length && !document.getElementById('hrl-page-bg') && !horseUrls.length && !(onHorse && document.querySelector('[data-hrl-bg], horsereality-horse'))) return;
      var pu = pageUrls.length ? bgChoose(bgSlotPage, pageUrls) : '';
      if (pu) bgPageApply(pu, L.bgBlur(s.pageBgBlur), s.pageBgSkipCustom !== false);
      else if (!pageUrls.length) bgPageClear();
      if (onHorse) bgHorseApply(horseUrls.length ? bgChoose(bgSlotHorse, horseUrls) : '');
    });
  }
  // ---- the conformation show entry page: who is ranged, and how far the others have to go ----
  // Each horse in the entry list gets its range (highest minus lowest score) out of the full range for its breed, and
  // "Ranged" once it is complete, so the horses that still need showing stand out. A button ticks the ones not ranged yet.
  // the one account that gets the "Tick the ones not ranged" button. Both the username in Settings and the saved owner of a
  // horse in the entry list (read from Horse Reality, not typed) have to be this one.
  var TICK_OWNER = 'nemoriamini';
  var entrySig = '';
  function annotateShowEntry() {
    if (!/\/(conformation-shows|competitions)\//.test(location.pathname) || !/\/enter\/?$/.test(location.pathname)) return;
    var rows = document.querySelectorAll('.responsive-table-body .responsive-tr');
    if (!rows.length) return;
    var sig = rows.length + '|' + document.querySelectorAll('.hr-range-badge').length;
    if (sig === entrySig && document.getElementById('hr-range-bar')) return;
    HRStorage.peekState(function (state) {
      var L = HRLib, counts = { ranged: 0, open: 0, unknown: 0 }, todo = [], tagRows = [];
      var isTickOwner = function (name) { return String(name || '').trim().toLowerCase() === TICK_OWNER; };
      var ownsListed = false;
      rows.forEach(function (row) {
        var a = row.querySelector('a[href*="/horses/"]');
        var m = a && /\/horses\/(\d+)/.exec(a.getAttribute('href') || '');
        var tag = row.querySelector('.horse-tagline');
        if (!m || !tag) return;
        var life = m[1], meta = (state.horseMeta && state.horseMeta[life]) || {}, info = (state.horseInfo && state.horseInfo[life]) || {};
        if (isTickOwner(info.ownerName)) ownsListed = true;
        var tl = L.parseToolkitTagline(tag.textContent);
        if (tl && state.horseInfo && state.horseInfo[life]) tagRows.push({ life: life, tagline: tl });
        var stats = 0;
        (tag.textContent.match(/\d+(?:\+\d+)?(?:VG|GP|G|BA|A)\b/g) || []).forEach(function (t) { (t.match(/\d+/g) || []).forEach(function (n) { stats += Number(n); }); });
        var full = L.fullScoreRange(info) || L.fullScoreRange({ tagCounts: { G: stats } });
        var high = Number(meta.confBest) || 0, low = Number(meta.confLow) || 0;
        var kind, text, title;
        if (high > 0 && low > 0 && low <= high) {
          var range = Math.round((high - low) * 1000) / 1000;
          if (full && range >= full - 0.002) { kind = 'ranged'; text = '◆ Ranged ' + range + (full ? ' / ' + full : ''); }
          else { kind = 'open'; text = 'Range ' + range + (full ? ' / ' + full : '') + (full ? ' — ' + Math.round((full - range) * 1000) / 1000 + ' to go' : ''); }
          title = 'High ' + high + ', low ' + low + '. A horse is ranged when high minus low reaches the full range for its breed' + (full ? ' (' + full + ')' : ' (not known for this breed)') + '.';
        } else {
          kind = 'unknown'; text = 'Range unknown' + (high > 0 ? ' — high ' + high + ', no low yet' : ' — no scores saved');
          title = 'The ledger has no lowest score for this horse yet. Show it, or enter its high and low on its page.';
        }
        counts[kind]++;
        if (kind !== 'ranged') todo.push(row);
        var old = row.querySelector('.hr-range-badge');
        if (old) old.remove();
        var b = document.createElement('div');
        b.className = 'hr-range-badge';
        var colour = kind === 'ranged' ? '#3A78C2' : kind === 'open' ? '#C77700' : '#777';
        b.style.cssText = 'display:inline-block;margin-top:3px;padding:1px 7px;border-radius:9px;font-size:11px;font-weight:600;color:#fff;background:' + colour;
        b.textContent = text; b.title = title;
        tag.appendChild(b);
        row.style.boxShadow = 'inset 4px 0 0 ' + colour;
        row.dataset.hrRange = kind;
      });
      var bar = document.getElementById('hr-range-bar');
      if (!bar) {
        var first = document.querySelector('.horse-enter .row.mb-15');
        if (!first) return;
        bar = document.createElement('div');
        bar.id = 'hr-range-bar';
        bar.style.cssText = 'margin:0 0 12px;padding:8px 12px;border-radius:6px;background:rgba(58,120,194,.12);border:1px solid #3A78C2;font-size:13px;';
        first.parentNode.insertBefore(bar, first.nextSibling);
      }
      bar.innerHTML = '';
      var span = document.createElement('span');
      span.textContent = 'HR Ledger — ranged: ' + counts.ranged + ' · still to range: ' + counts.open + ' · range unknown: ' + counts.unknown + '   ';
      bar.appendChild(span);
      if (ownsListed && isTickOwner(state.settings && state.settings.myUsername)) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'btn btn-sm btn-warning'; btn.textContent = 'Tick the ones not ranged';
        btn.title = 'Ticks every horse in the list that is not ranged yet (and unticks the ranged ones). Nothing is entered until you press the Enter button.';
        btn.addEventListener('click', function (ev) {
          ev.preventDefault();
          document.querySelectorAll('.responsive-table-body .responsive-tr').forEach(function (row) {
            var cb = row.querySelector('input[type=checkbox]');
            if (!cb) return;
            var want = row.dataset.hrRange !== 'ranged';
            if (cb.checked !== want) cb.click();
          });
        });
        bar.appendChild(btn);
      }
      entrySig = rows.length + '|' + document.querySelectorAll('.hr-range-badge').length;
      // the tag's Good/Good+ split for horses the ledger knows (kept apart so the badges above never wait on it)
      if (tagRows.length) HRStorage.getState(function (st2) {
        var did = false;
        tagRows.forEach(function (r) { if (HRLib.applyToolkitTags(st2, r.life, r.tagline, null)) did = true; });
        if (did) HRStorage.setState(st2);
      });
    });
  }
  function scrapeShowResults(force) {
    if (!force && !(/conformation-shows/.test(location.pathname) && /\/results\/?$/.test(location.pathname))) return;
    var res = readShowResults();
    if (!res) return;
    var sig = res.showId + '|' + res.rows.map(function (r) { return r.life + ':' + r.score; }).join(',');
    if (sig === lastShowSig) return;
    lastShowSig = sig;
    HRStorage.getState(function (state) {
      if (!state.horseMeta) state.horseMeta = {};
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      var ignored = (state.settings && state.settings.ignored) || {};
      var saved = 0, raisedCount = 0, names = [];
      res.rows.forEach(function (r) {
        if (ignored[r.life]) return;
        var mine = r.mine || (me && r.owner.toLowerCase() === me);
        if (!mine && !(state.horseInfo && state.horseInfo[r.life])) return;
        var meta = Object.assign({}, state.horseMeta[r.life]);
        var log = Array.isArray(meta.showLog) ? meta.showLog.slice() : [];
        var key = res.showId || res.name;
        var existing = log.find(function (e) { return e.show === key; });
        var entry = { show: key, name: res.name, score: r.score, rank: r.rank, premium: r.premium, category: r.category, seenAt: Date.now() };
        var changed = false;
        if (existing) { if (existing.score !== r.score || existing.rank !== r.rank) { Object.assign(existing, entry); changed = true; } }
        else { log.push(entry); changed = true; }
        var prev = Number(meta.confBest) || 0;
        if (HRLib.recordLowScore(meta, r.score, Math.max(r.score, prev), 'show results', false, state.horseInfo && state.horseInfo[r.life], { date: '', event: res.name.slice(0, 90) })) changed = true;
        if (r.score > prev) {
          meta.confBest = r.score; meta.confBestAt = Date.now(); meta.confBestDate = ''; meta.confBestEvent = res.name.slice(0, 90);
          raisedCount++; changed = true;
          names.push((state.horseInfo[r.life] && state.horseInfo[r.life].name) || ('#' + r.life));
        }
        if (!changed) return;
        meta.showLog = log.slice(-40);
        state.horseMeta[r.life] = meta;
        saved++;
      });
      if (!saved) return;
      HRLib.refreshBreedTotals(state);
      HRStorage.setState(state, function () {
        showToast('HR Ledger: ' + saved + ' show score' + (saved === 1 ? '' : 's') + ' saved' + (raisedCount ? ' (' + raisedCount + ' new best)' : ''));
      });
    });
  }
  // ---- the conformation show results page: your horse's line is blue when it matches the highest score the ledger has recorded
  // for it, gold when it matches the lowest ----
  var SHOW_BLUE = ['#B4D2F0', '#3A78C2'], SHOW_GOLD = ['#F5D8A0', '#C99A2E'];
  function paintShowResults() {
    if (!(/conformation-shows/.test(location.pathname) && /\/results\/?$/.test(location.pathname))) return;
    var res = readShowResults();
    if (!res) return;
    HRStorage.peekState(function (state) {
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      res.rows.forEach(function (r) {
        var mine = r.mine || (me && r.owner.toLowerCase() === me), record = null;
        if (mine) {
          record = HRLib.showRecord(state, r.life);
          // the horse's tagline on this row carries its top score too, which may not be saved yet
          var top = rowTopScore(r.el);
          if (top) record = { best: Math.max(top, record ? record.best : top), low: record ? record.low : r.score };
        }
        paintScoreRow(r.el, mine ? HRLib.showVerdict(r.score, record) : '', record, r.score);
      });
    });
  }
  // the top conformation score written in a row's tagline (like 2G|9A|1BA|585|65|72.398), 0 when there is none
  function rowTopScore(tr) {
    var els = tr.querySelectorAll('*'), top = 0;
    for (var i = 0; i < els.length; i++) {
      if (els[i].children.length) continue;
      var tag = HRLib.parseToolkitTagline(els[i].textContent);
      if (tag && tag.conf > top) top = tag.conf;
    }
    return top;
  }
  // colour one results line: blue for the highest recorded score, gold for the lowest, with a note under the horse's name
  function paintScoreRow(tr, verdict, record, score) {
    if (!tr) return;
    var sig = verdict + ':' + score + ':' + (record ? record.best + '/' + record.low : '');
    if ((tr.getAttribute('data-hr-show') || '') === sig) return;
    tr.setAttribute('data-hr-show', sig);
    var old = tr.querySelector('[data-hr-show-badge]'); if (old) old.remove();
    if (!verdict) { tr.style.removeProperty('background'); tr.style.removeProperty('box-shadow'); tr.removeAttribute('title'); return; }
    var c = verdict === 'best' ? SHOW_BLUE : SHOW_GOLD;
    tr.style.setProperty('background', c[0], 'important');
    tr.style.setProperty('box-shadow', 'inset 6px 0 0 ' + c[1], 'important');
    var text = (verdict === 'best' ? 'Highest' : 'Lowest') + ' recorded score: ' + score;
    tr.title = 'HR Ledger — ' + text;
    var link = tr.querySelector('a[href*="/horses/"]');
    if (link && link.parentNode) {
      var b = document.createElement('div');
      b.setAttribute('data-hr-show-badge', '1');
      b.textContent = (verdict === 'best' ? '▲ ' : '▼ ') + text;
      b.style.cssText = 'font:700 11.5px/1.3 system-ui,sans-serif;color:' + c[1] + ';margin-top:2px;';
      link.parentNode.appendChild(b);
    }
  }
  // ---------- shortcuts in Horse Reality's side menu ----------
  // A "Shortcuts" group (the same markup as the site's own groups) is put above "My Estate" in the side menu and the
  // phone menu, from the links chosen in the ledger's Settings.
  function injectShortcuts() {
    var menus = Array.prototype.slice.call(document.querySelectorAll('li.special')).filter(function (li) {
      var sub = li.querySelector(':scope > .subtitle');
      return sub && /my estate/i.test(sub.textContent || '') && !li.hasAttribute('data-hrl-shortcuts');
    });
    var existing = document.querySelectorAll('li[data-hrl-shortcuts]');
    if (!menus.length && !existing.length) return;
    HRStorage.peekState(function (state) {
      var list = HRLib.shortcutList(state), sig = JSON.stringify(list);
      if (!list.length) { existing.forEach(function (e) { e.remove(); }); return; }
      // rebuild when the links changed or the site dropped our group
      existing.forEach(function (e) { if (e.getAttribute('data-hrl-shortcuts') !== sig || !e.parentNode) e.remove(); });
      Array.prototype.slice.call(document.querySelectorAll('li.special')).forEach(function (li) {
        var sub = li.querySelector(':scope > .subtitle');
        if (!sub || !/my estate/i.test(sub.textContent || '')) return;
        var prev = li.previousElementSibling;
        if (prev && prev.hasAttribute('data-hrl-shortcuts')) return;
        var grp = document.createElement('li');
        grp.className = 'special';
        grp.setAttribute('data-hrl-shortcuts', sig);
        var title = document.createElement('div');
        title.className = 'subtitle';
        var ic = document.createElement('i'); ic.className = 'fa-solid fa-star';
        title.appendChild(ic); title.appendChild(document.createTextNode(' Shortcuts'));
        var ul = document.createElement('ul');
        list.forEach(function (x) {
          var item = document.createElement('li'), a = document.createElement('a');
          a.href = x.url; a.textContent = x.label;
          item.appendChild(a); ul.appendChild(item);
        });
        grp.appendChild(title); grp.appendChild(ul);
        li.parentNode.insertBefore(grp, li);
      });
    });
  }
  // ---------- market listings: when each one ends, in your own time ----------
  // Horse Reality only counts a listing down ("0d 03:12:40"; "This trade will expire in 2 hours from now"). Next to it we write
  // the clock time it ends at in the computer's own time zone. The end moment is worked out once, from the count when the
  // row was first seen, and kept; if the count later disagrees by more than a minute (the listing was extended) it is redone.
  function endClock(ms) {
    var d = new Date(ms), now = new Date();
    var day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var diff = Math.round((day(d) - day(now)) / 86400000);
    var t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diff === 0) return 'today ' + t;
    if (diff === 1) return 'tomorrow ' + t;
    return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + t;
  }
  function stampEnd(el, remainingMs, host) {
    var end = Date.now() + remainingMs, kept = Number(el.getAttribute('data-hrl-end') || 0);
    if (!kept || Math.abs(kept - end) > 60000) { kept = end; el.setAttribute('data-hrl-end', String(kept)); }
    var sp = host.querySelector(':scope > .hrl-endtime');
    if (!sp) { sp = document.createElement('span'); sp.className = 'hrl-endtime'; sp.style.cssText = 'margin-left:6px;font-size:11px;font-weight:600;color:#2F6B8A;white-space:nowrap;'; host.appendChild(sp); }
    var txt = 'ends ' + endClock(kept);
    if (sp.textContent !== txt) sp.textContent = txt;
    sp.title = 'This listing ends ' + new Date(kept).toLocaleString() + ' in your own time zone';
  }
  function paintMarketEndTimes() {
    var rows = deepQueryAll('.market-office-table-row-timer'), alerts = /\/market\/trade\//.test(location.pathname) ? Array.prototype.slice.call(document.querySelectorAll('.alert')).filter(function (a) { return /will expire in/i.test(a.textContent || ''); }) : [];
    if (!rows.length && !alerts.length) return;
    HRStorage.peekState(function (state) {
      var on = !(state.settings && state.settings.marketEndTimes === false);
      if (!on) { document.querySelectorAll('.hrl-endtime').forEach(function (e) { e.remove(); }); return; }
      rows.forEach(function (el) {
        var m = /(\d+)\s*d\s*(\d+):(\d{2}):(\d{2})/.exec((el.textContent || '').replace(/\s+/g, ' '));
        if (!m) return;
        stampEnd(el, (((Number(m[1]) * 24 + Number(m[2])) * 60 + Number(m[3])) * 60 + Number(m[4])) * 1000, el);
      });
      alerts.forEach(function (el) {
        var kept = Number(el.getAttribute('data-hrl-end') || 0);
        if (kept) { var hh = el.querySelector('.hrl-endtime-wrap') || el.appendChild(document.createElement('div')); hh.className = 'hrl-endtime-wrap'; stampEnd(el, kept - Date.now(), hh); return; }
        var mm = /will expire in\s+(.+?)\s+from now/i.exec((el.textContent || '').replace(/\s+/g, ' '));
        if (!mm) return;
        var ms = 0, found = false;
        mm[1].replace(/(\d+)\s*(day|hour|minute|second)s?/gi, function (_, n, u) { found = true; ms += Number(n) * ({ day: 86400, hour: 3600, minute: 60, second: 1 })[u.toLowerCase()] * 1000; return ''; });
        if (found) { var host = document.createElement('div'); host.className = 'hrl-endtime-wrap'; el.appendChild(host); stampEnd(el, ms, host); }
      });
    });
  }
  // the "Latest 25 competition results" block on one of your horse's Stats tab: each line is judged against the highest and lowest
  // score the ledger has recorded for the horse in that discipline (and the lines listed here, in case they are not saved yet):
  // blue matches the highest, gold the lowest
  // The Conformation panel's header on a horse page carries the totals, e.g. "Conformation - 1G 5A 6BA" with "581GP" at the right,
  // unless the page (or HR Tools) already says so. Good+ comes from what the ledger has saved: the page's table says plain Good.
  function paintConfHeader() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    var heads = [];
    (function visit(root) {
      var all = root.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.shadowRoot) visit(el.shadowRoot);
        var t = el.firstChild;
        if (t && t.nodeType === 3 && t.textContent.trim() === 'Conformation') heads.push(el);
      }
    })(document);
    heads.forEach(function (head) {
      // the panel is the nearest box around the header that holds the trait table
      var box = head.parentElement, found = {};
      for (var up = 0; box && up < 4; up++, box = box.parentElement) {
        found = {};
        box.querySelectorAll('*').forEach(function (el) {
          if (el.children.length) return;
          var name = (el.textContent || '').trim();
          if (CONF_TRAIT_NAMES.indexOf(name) === -1) return;
          var cell = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
          var rating = cell ? (cell.textContent || '').replace(/\s+/g, ' ').trim() : '';
          if (CONF_RATING_RE.test(rating)) found[name] = rating;
        });
        if (Object.keys(found).length >= 8) break;
      }
      if (!box || Object.keys(found).length < 8) return;
      var mine = head.querySelector('[data-hrl-conf]');
      var others = (head.parentElement === box ? head : head.parentElement).textContent || '';
      if (!mine && /\d\s*(VG|G\+|BA|G|A)(?![A-Za-z])|\d\s*GP/.test(others)) return;
      HRStorage.peekState(function (state) {
        var info = (state.horseInfo || {})[id] || {}, traits = {};
        Object.keys(found).forEach(function (k) {
          var saved = String((info.confTraits || {})[k] || '');
          traits[k] = /^good$/i.test(found[k]) && /^good\s*\+$/i.test(saved) ? saved : found[k];
        });
        var c = HRLib.traitCounts({ confTraits: traits });
        if (!c) return;
        var grades = [['VG', 'VG'], ['GP', 'G+'], ['G', 'G'], ['A', 'A'], ['BA', 'BA']].filter(function (p) { return c[p[0]]; });
        var counts = grades.map(function (p) { return c[p[0]] + p[1]; }).join(' ');
        if (!counts) return;
        var gp = Number(info.geneticPotential) > 0 ? info.geneticPotential + 'GP' : '';
        var span = head.querySelector('[data-hrl-conf]');
        if (!span) {
          span = document.createElement('span');
          span.setAttribute('data-hrl-conf', '1');
          head.insertBefore(span, head.firstChild.nextSibling);
        }
        var key = counts + '|' + gp;
        if (span.getAttribute('data-key') === key) return;
        span.setAttribute('data-key', key);
        span.textContent = ' -';
        // each total in the ledger's colour for that grade
        grades.forEach(function (p) {
          var part = document.createElement('span');
          part.textContent = c[p[0]] + p[1];
          part.style.color = HRLib.gradeColour(p[1]);
          span.appendChild(document.createTextNode(' '));
          span.appendChild(part);
        });
        if (gp) {
          var right = document.createElement('span');
          right.textContent = gp;
          right.style.cssText = 'float:right;margin-left:16px;';
          span.appendChild(right);
        }
      });
    });
  }

  function paintCompetitionStatsRows() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    var lines = [];
    document.querySelectorAll('.half_block').forEach(function (block) {
      var top = block.querySelector('.top');
      if (!top || !/competition/i.test(top.textContent || '') || /show results/i.test(top.textContent || '')) return;
      var blockDisc = HRLib.disciplineNameOf(top.textContent || '') || '';
      block.querySelectorAll('.row_460').forEach(function (row) {
        var cols = row.querySelectorAll(':scope > div');
        if (cols.length < 3) return;
        var dateText = (cols[0].textContent || '').trim(), level = (cols[1].textContent || '').replace(/\s+/g, ' ').trim();
        var vm = /\d+(?:\.\d+)?/.exec((cols[2].textContent || '').replace(/,/g, ''));
        if (!/\d{1,2}-\d{1,2}-\d{4}/.test(dateText)) { level = dateText; dateText = ''; }
        if (!vm) return;
        var cm = /^\s*([A-Za-z]{2,5})\s*-/.exec(level);
        lines.push({ el: row, cell: cols[2], score: parseFloat(vm[0]), date: isoFromDmy(dateText), idx: lines.length, named: HRLib.disciplineNameOf(level) || blockDisc, code: cm ? cm[1].toUpperCase() : '' });
      });
    });
    if (!lines.length) return;
    HRStorage.peekState(function (state) {
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase(), info = (state.horseInfo && state.horseInfo[id]) || {};
      var mine = !!me && String(info.ownerName || '').trim().toLowerCase() === me;
      // the same discipline names the scraper saves the scores under
      var meta = (state.horseMeta && state.horseMeta[id]) || {}, codes = (state.settings && state.settings.compCodes) || {};
      var trained = String(info.training || '').split(',').map(function (t) { return HRLib.disciplineNameOf(t); }).filter(Boolean);
      lines.forEach(function (ln) {
        ln.group = ln.named || (ln.code && codes[ln.code]) || (trained.length === 1 ? trained[0] : '') || (ln.code ? 'Other (' + ln.code + ')' : '');
      });
      lines.forEach(function (ln) {
        var verdict = '', high = 0, low = 0;
        if (mine) {
          var rec = (meta.comp && meta.comp.by && meta.comp.by[ln.group]) || {};
          var sc = lines.filter(function (o) { return o.group === ln.group; }).map(function (o) { return o.score; });
          if (Number(rec.high) > 0) sc.push(Number(rec.high));
          if (Number(rec.low) > 0) sc.push(Number(rec.low));
          high = Math.max.apply(null, sc); low = Math.min.apply(null, sc);
          // nothing to compare while there is only one score
          if (high > low) verdict = ln.score >= high - 1e-9 ? 'best' : ln.score <= low + 1e-9 ? 'worst' : '';
        }
        var sig = verdict + ':' + ln.score + ':' + high + '/' + low;
        if ((ln.el.getAttribute('data-hr-show') || '') === sig) return;
        ln.el.setAttribute('data-hr-show', sig);
        var old = ln.cell.querySelector('[data-hr-show-badge]'); if (old) old.remove();
        if (!verdict) { ln.el.style.removeProperty('background'); ln.el.style.removeProperty('box-shadow'); ln.el.removeAttribute('title'); return; }
        var c = verdict === 'best' ? SHOW_BLUE : SHOW_GOLD;
        ln.el.style.setProperty('background', c[0], 'important');
        ln.el.style.setProperty('box-shadow', 'inset 6px 0 0 ' + c[1], 'important');
        ln.el.title = 'HR Ledger — ' + (verdict === 'best' ? 'Highest ' : 'Lowest ') + 'score the ledger has recorded for this horse in this discipline: ' + ln.score;
        var b = document.createElement('span');
        b.setAttribute('data-hr-show-badge', '1');
        b.textContent = (verdict === 'best' ? ' ▲' : ' ▼');
        b.style.cssText = 'font-weight:700;color:' + c[1] + ';';
        ln.cell.appendChild(b);
      });
    });
  }
  // the same on a competition's results page, judged against the horse's earlier scores in that discipline
  function paintCompetitionResults() {
    var res = readCompetitionPage();
    if (!res) return;
    HRStorage.peekState(function (state) {
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase(), done = [];
      res.rows.forEach(function (r) {
        var tr = r.el;
        if (!tr || done.some(function (d) { return d.contains(tr) || tr.contains(d); })) return;
        done.push(tr);
        var mine = r.mine || (me && r.owner.toLowerCase() === me), record = null;
        if (mine) record = HRLib.compRecord(state, r.life, res.discipline);
        paintScoreRow(tr, mine ? HRLib.showVerdict(r.score, record) : '', record, r.score);
      });
    });
  }
  if (typeof window !== 'undefined' && window.__HR_TEST__) window.__hrTest = { scrapeShowResults: scrapeShowResults, readShowResults: readShowResults, renderFitBanner: renderFitBanner };

  // Per-trait conformation ratings from the horse page's genetics table
  // (.genetic_table_row: a trait name element, then its rating element —
  // Good / Average / Below average). Saved as horseInfo[id].confTraits.
  var CONF_TRAIT_NAMES = ['Walk', 'Trot', 'Canter', 'Gallop', 'Posture', 'Head', 'Neck', 'Back', 'Shoulders', 'Frontlegs', 'Hindquarters', 'Socks'];
  function readConfTraits() {
    var out = {};
    document.querySelectorAll('.genetic_table_row').forEach(function (row) {
      row.querySelectorAll('.genetic_potential').forEach(function (label) {
        var name = (label.textContent || '').replace(/\s+/g, ' ').trim();
        if (CONF_TRAIT_NAMES.indexOf(name) === -1) return;
        var value = label.nextElementSibling;
        if (!value || !value.classList.contains('genetic_stats')) return;
        var rating = (value.textContent || '').replace(/\s+/g, ' ').trim();
        if (rating) out[name] = rating;
      });
    });
    if (Object.keys(out).length >= 8) return out;
    return readConfTraitsByText();
  }
  // The Stats tab's Conformation panel (a trait name, then its rating, e.g. Hindquarters | Good+) whatever its markup: find the
  // trait names and read the rating next to each. Ratings: Very good, Good+, Good, Average, Below average, Poor.
  var CONF_RATING_RE = /^(very good|good\s*\+|good|average|below average|poor)$/i;
  function readConfTraitsByText() {
    var out = {};
    function visit(root) {
      var all = root.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.shadowRoot) visit(el.shadowRoot);
        if (el.children.length) continue;
        var name = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (CONF_TRAIT_NAMES.indexOf(name) === -1 || out[name]) continue;
        // the rating is in the next cell, or in the cell next to this one's container
        var cand = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
        var rating = cand ? (cand.textContent || '').replace(/\s+/g, ' ').trim() : '';
        if (CONF_RATING_RE.test(rating)) out[name] = rating.replace(/\s+/g, '').replace(/^good\+$/i, 'Good+').replace(/^verygood$/i, 'Very good').replace(/^belowaverage$/i, 'Below average').replace(/^average$/i, 'Average').replace(/^good$/i, 'Good').replace(/^poor$/i, 'Poor');
      }
    }
    try { visit(document); } catch (e) { return null; }
    return Object.keys(out).length >= 8 ? out : null;
  }
  // The genetic potential panel (a stat name, then its number: Acceleration | 49 ...), whatever its markup. Saved as
  // horseInfo[id].geneStats = { Acceleration: 49, ... } and shown on the horse's profile in the ledger.
  var GENE_STAT_NAMES = ['Acceleration', 'Agility', 'Balance', 'Bascule', 'Pulling Power', 'Speed', 'Sprint', 'Stamina', 'Strength', 'Surefootedness'];
  var lastGeneScan = 0;
  function readGeneStats() {
    var now = Date.now();
    if (now - lastGeneScan < 1500) return null;
    lastGeneScan = now;
    var out = {};
    function canon(t) {
      var low = t.toLowerCase().replace(/\s+/g, ' ').trim();
      for (var i = 0; i < GENE_STAT_NAMES.length; i++) if (GENE_STAT_NAMES[i].toLowerCase() === low) return GENE_STAT_NAMES[i];
      return '';
    }
    function visit(root) {
      var all = root.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.shadowRoot) visit(el.shadowRoot);
        if (el.children.length) continue;
        var name = canon(el.textContent || '');
        if (!name || out[name] != null) continue;
        var cand = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
        var m = cand && /^\s*(\d+(?:\.\d+)?)/.exec(cand.textContent || '');
        if (m && parseFloat(m[1]) <= 100) out[name] = parseFloat(m[1]);
      }
    }
    try { visit(document); } catch (e) { return null; }
    return Object.keys(out).length >= 8 ? out : null;
  }
  // ---- the Update horse form: presets for Change name, Change tagline, Private notes and Public notes ----
  // Each of those fields gets a "Ledger preset" box next to it. Choosing a preset fills the field with the preset's template, with the
  // {tokens} replaced by what the ledger knows about this horse (set the presets in the ledger's Settings).
  var PRESET_FIELDS = { 'change name': 'name', 'change tagline': 'tagline', 'private notes': 'private', 'public notes': 'public' };
  function findFormField(labelEl) {
    if (labelEl.control) return labelEl.control;
    var el = labelEl, hops = 0;
    while (el && hops < 4) {
      var sib = el.nextElementSibling;
      while (sib) {
        if (/^(INPUT|TEXTAREA)$/.test(sib.tagName) && sib.type !== 'hidden' && sib.type !== 'submit') return sib;
        var inner = sib.querySelector && sib.querySelector('textarea, input[type=text], input:not([type])');
        if (inner) return inner;
        sib = sib.nextElementSibling;
      }
      el = el.parentElement; hops++;
    }
    return null;
  }
  function injectPresetPickers() {
    var life = parseHorseIdFromUrl();
    if (!life || !/Update horse/i.test((document.body && document.body.textContent) || '')) return;
    var labels = [];
    document.querySelectorAll('label, td, th, div, span, b, strong, p').forEach(function (el) {
      if (el.children.length > 1) return;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (PRESET_FIELDS[t]) labels.push({ el: el, kind: PRESET_FIELDS[t] });
    });
    if (!labels.length) return;
    HRStorage.peekState(function (state) {
      var presets = HRLib.presetsOf(state);
      labels.forEach(function (lb) {
        var field = findFormField(lb.el);
        if (!field || field.getAttribute('data-hr-presets') === '1') return;
        var mine = presets.filter(function (p) { return p.kind === lb.kind; });
        if (!mine.length) return;
        field.setAttribute('data-hr-presets', '1');
        var sel = document.createElement('select');
        sel.className = 'hr-ledger-preset';
        sel.title = 'HR Ledger: fill this field from a preset (edit the presets in the ledger\'s Settings)';
        sel.style.cssText = 'margin:0 0 0 6px;font:inherit;max-width:260px;' + (field.tagName === 'TEXTAREA' ? 'display:block;margin:4px 0;' : '');
        var first = document.createElement('option'); first.value = ''; first.textContent = 'Ledger preset\u2026'; sel.appendChild(first);
        mine.forEach(function (p) { var o = document.createElement('option'); o.value = p.id; o.textContent = p.title || p.template; sel.appendChild(o); });
        sel.addEventListener('change', function () {
          var p = mine.find(function (x) { return x.id === sel.value; });
          sel.value = '';
          if (!p) return;
          HRStorage.peekState(function (st2) {
            var fit = HRLib.presetFit(HRLib.presetRender(p.template, HRLib.presetTokens(st2, life, field.value)), p.kind, field.maxLength > 0 ? field.maxLength : 0);
            field.value = fit.text;
            sel.title = fit.cut ? 'HR Ledger: this was ' + fit.len + ' characters and Horse Reality allows ' + (fit.len - fit.cut) + ' here, so the last ' + fit.cut + ' were cut off. Shorten the preset in the ledger’s Settings.' : 'HR Ledger: fill this field from a preset (edit the presets in the ledger' + String.fromCharCode(39) + 's Settings)';
            if (fit.cut) showToast('HR Ledger: the ' + (p.kind === 'name' ? 'name' : 'tagline') + ' was ' + fit.len + ' characters; Horse Reality takes ' + (fit.len - fit.cut) + ', so it was cut to fit.');
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
          });
        });
        field.parentNode.insertBefore(sel, field.nextSibling);
      });
    });
  }
  // ---- the show results summary on the Stats tab (when HRToolkit is not drawing it) ----
  function injectShowSummary() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    var block = null;
    document.querySelectorAll('.half_block').forEach(function (b) {
      var top = b.querySelector('.top');
      if (top && /show results/i.test(top.textContent || '') && !/competition/i.test(top.textContent || '')) block = b;
    });
    if (!block || block.querySelector('.hrtoolkit-score-summary')) return;
    var scores = [];
    block.querySelectorAll('.row_460').forEach(function (row) {
      var cols = row.querySelectorAll(':scope > div');
      var m = cols.length >= 3 && /\d+(?:\.\d+)?/.exec((cols[2].textContent || '').replace(/,/g, ''));
      if (m) scores.push(parseFloat(m[0]));
    });
    var sig = id + '|' + scores.join(',');
    var old = block.querySelector('.hr-ledger-score-summary');
    if (old && old.getAttribute('data-sig') === sig) return;
    // keep the 25 scores for the profile's "Current" rows
    if (scores.length) HRStorage.getState(function (st0) {
      var m0 = Object.assign({}, st0.horseMeta && st0.horseMeta[id]);
      if (JSON.stringify(m0.showWindow || null) === JSON.stringify(scores.slice(0, 25))) return;
      m0.showWindow = scores.slice(0, 25);
      if (!st0.horseMeta) st0.horseMeta = {};
      st0.horseMeta[id] = m0;
      HRStorage.setState(st0);
    });
    HRStorage.peekState(function (state) {
      var rows = HRLib.showSummary(state, id, scores);
      if (old) old.remove();
      if (!rows.length) return;
      var t = document.createElement('table');
      t.className = 'hr-ledger-score-summary'; t.setAttribute('data-sig', sig);
      t.style.cssText = 'width:100%;border-collapse:collapse;';
      var cell = function (txt, head, first) { return '<' + (head ? 'th' : 'td') + ' style="padding:6px 10px;text-align:left;border:0;' + (head ? 'background:#4a7a9b;color:#fff;font-weight:bold;' : (first ? 'color:#4a7a9b;font-weight:bold;white-space:nowrap;' : '')) + '">' + txt + '</' + (head ? 'th' : 'td') + '>'; };
      var f = function (n) { return n == null ? '\u2013' : String(n); };
      t.innerHTML = '<tr>' + ['', 'High', 'Low', 'Max Range', 'Gap'].map(function (h) { return cell(h, true); }).join('') + '</tr>' +
        rows.map(function (r, i) { return '<tr style="background:' + (i % 2 ? '#eef1f4' : '#fff') + ';">' + cell(r.label, false, true) + cell(f(r.high)) + cell(f(r.low)) + cell(f(r.max)) + cell(f(r.gap)) + '</tr>'; }).join('');
      t.title = 'HR Ledger: Max Range is the highest score this horse can reach (its lowest score plus the full range for its breed); Gap is how far its high is from it.';
      var top = block.querySelector('.top');
      top.parentNode.insertBefore(t, top.nextSibling);
    });
  }
  function scrapeConformationTraits() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    var savedGenes = false;
    function tryCapture() {
      var traits = readConfTraits();
      var genes = savedGenes ? null : readGeneStats();
      if (!traits && !genes) return false;
      HRStorage.getState(function (state) {
        var info = state.horseInfo[id];
        if (!info) { info = { lifeNumber: id }; state.horseInfo[id] = info; }
        var changed = false;
        // The Info page (passport) says plain "Good" for every Good+ trait: only HRToolkit's mark on the Stats tab says Good+. A horse's
        // conformation does not change, so a Good+ already saved is kept when the Info page is read afterwards.
        if (traits && info.confTraits) Object.keys(traits).forEach(function (k) { if (/^good\s*\+$/i.test(String(info.confTraits[k] || '')) && /^good$/i.test(String(traits[k]))) traits[k] = info.confTraits[k]; });
        if (traits && JSON.stringify(info.confTraits || null) !== JSON.stringify(traits)) { info.confTraits = traits; changed = true; }
        if (genes && JSON.stringify(info.geneStats || null) !== JSON.stringify(genes)) { info.geneStats = genes; changed = true; }
        if (changed) HRStorage.setState(state);
      });
      if (genes) savedGenes = true;
      return !!traits && savedGenes;
    }
    if (tryCapture()) return;
    var observer = new MutationObserver(observerDebounce(function () {
      if (tryCapture()) observer.disconnect();
    }));
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { observer.disconnect(); }, 60000);
  }

  function healOwnedStubs() {
    HRStorage.getState(function (state) {
      var btChanged = HRLib.refreshBreedTotals(state) + HRLib.dedupeFoals(state) + HRLib.purgeIgnored(state);
      var fixed = HRLib.adoptOwnedStallions(state);
      if (btChanged && !fixed) HRStorage.setState(state);
      if (fixed) {
        HRStorage.setState(state, function () {
          showToast('HR Ledger: ' + fixed + ' stallion' + (fixed === 1 ? '' : 's') + ' of yours added to the Stallions tab');
        });
      }
    });
  }

  // The Breed page (/breed/<stallion life number>/) has a mare dropdown and a
  // "Breed" button. Clicking Breed reloads the site onto the stallion's page,
  // so the click is saved straight to extension storage (not the page) and
  // recorded a moment later, or on the next page load. If Horse Reality shows
  // an error pop-up instead, the covering is dropped.
  // false once the extension has been reloaded under an already-open tab (the mobile build has no such check)
  function storageAlive() { return typeof HRStorage.alive !== 'function' || HRStorage.alive(); }
  var PENDING_KEY = 'hrPendingCoverings';
  function readPendingCoverings(cb) {
    if (!storageAlive()) return;
    try { chrome.storage.local.get(PENDING_KEY, function (res) { cb(Array.isArray(res[PENDING_KEY]) ? res[PENDING_KEY] : []); }); } catch (e) { /* extension was reloaded */ }
  }
  function writePendingCoverings(list, cb) {
    if (!storageAlive()) return;
    var o = {}; o[PENDING_KEY] = list;
    try { chrome.storage.local.set(o, cb || function () {}); } catch (e) { /* extension was reloaded */ }
  }
  // The mare's Info tab, "Pregnancy" panel: "Covered 1 day ago" with "Sire: <stallion>". Read it for the
  // covering's date and sire, and make sure the ledger has that covering.
  function deepFindLeavesMatching(re, root, out) {
    root = root || document;
    out = out || [];
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.children.length === 0 && re.test((el.textContent || '').trim())) out.push(el);
      if (el.shadowRoot) deepFindLeavesMatching(re, el.shadowRoot, out);
    }
    return out;
  }
  var lastCoveredSig = '', lastCoveredAt = 0;
  function scrapeCoveredPanel() {
    var life = parseHorseIdFromUrl();
    if (!life || Date.now() - lastCoveredAt < 3000) return;
    lastCoveredAt = Date.now();
    var re = /^Covered (a|an|[0-9]+) (second|minute|hour|day)s? ago$/i;
    var hit = deepFindLeavesMatching(re)[0];
    if (!hit) return;
    var m = re.exec((hit.textContent || '').trim());
    var n = /^an?$/i.test(m[1]) ? 1 : parseInt(m[1], 10);
    var d = new Date();
    if (/day/i.test(m[2])) d.setDate(d.getDate() - n);
    var date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    // the sire is named in the same panel
    var box = hit, sireA = null;
    for (var up = 0; up < 6 && box && !sireA; up++) {
      box = box.parentElement || (box.getRootNode && box.getRootNode().host) || null;
      if (box && /Sire/i.test(box.textContent || '')) {
        var links = box.querySelectorAll('a');
        for (var k = 0; k < links.length; k++) if (lifeNumberFromUrl(links[k].href) && lifeNumberFromUrl(links[k].href) !== life) { sireA = links[k]; break; }
      }
    }
    var sireLife = sireA ? lifeNumberFromUrl(sireA.href) : '';
    var sireName = sireA ? parseHorseNameHeader(sireA.textContent) : '';
    var sig = [life, date, sireLife].join('|');
    if (sig === lastCoveredSig) return;
    HRStorage.getState(function (state) {
      var info = state.horseInfo[life];
      if (!info) return; // wait until the horse has been saved
      info.coveredInfo = { date: date, sireName: sireName, sireLife: sireLife, seenAt: Date.now() };
      var res = HRLib.recordCoveringFromPage(state, { mareLife: life, mareName: info.name || '', sireLife: sireLife, sireName: sireName, date: date });
      lastCoveredSig = sig;
      HRStorage.setState(state, function () {
        if (res === 'added') showToast('HR Ledger: recorded ' + (info.name || 'her') + ' as covered' + (sireName ? ' by ' + sireName : ''));
      });
    });
  }

  // Horse Reality shows a horse's state as pills in its picture (<hr-status-pill status="covered">).
  // They are saved on the horse (statusPills + when they were seen) so the ledger can show a mare as
  // covered or in foal straight from the site, even when it never recorded the breeding itself.
  var lastPillSig = '', lastPillAt = 0;
  function scrapeStatusPills() {
    var id = parseHorseIdFromUrl();
    if (!id || Date.now() - lastPillAt < 3000) return;
    lastPillAt = Date.now();
    if (!deepQuery('#name')) return; // wait until the horse's header has drawn
    var pills = deepQueryAll('hr-status-pill').map(function (el) { return String(el.getAttribute('status') || '').toLowerCase(); }).filter(Boolean).sort();
    var sig = id + ':' + pills.join(',');
    if (sig === lastPillSig) return;
    HRStorage.getState(function (state) {
      var info = state.horseInfo[id];
      if (!info) { info = { lifeNumber: id }; state.horseInfo[id] = info; }
      info.statusPills = pills;
      info.statusPillsAt = Date.now();
      lastPillSig = sig;
      // your own horse showing a Retired pill: mark it Retired in the ledger
      var me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      if (me && String(info.ownerName || '').trim().toLowerCase() === me && pills.some(function (p) { return p.indexOf('retire') > -1; })) HRLib.recordRetired(state, id);
      HRStorage.setState(state);
    });
  }

  // The Breed page's mare dropdown: mares you have covered, or that are in foal, say so in the list.
  // The option's own text is kept in data-hr-name; the page only reads the option's value.
  var lastAnnotateAt = 0;
  function annotateBreedDropdown() {
    var select = document.getElementById('secondhorse');
    if (!select) return;
    if (Date.now() - lastAnnotateAt < 4000) return;
    lastAnnotateAt = Date.now();
    HRStorage.getState(function (state) {
      for (var i = 0; i < select.options.length; i++) {
        var opt = select.options[i];
        if (!opt.value) continue;
        if (!opt.hasAttribute('data-hr-name')) opt.setAttribute('data-hr-name', (opt.textContent || '').trim());
        var base = opt.getAttribute('data-hr-name');
        var st = HRLib.mareBreedStatus(state, opt.value);
        var label = st.status === 'pregnant' ? '  \u2014  \u2665 IN FOAL' + (st.due ? ' (' + st.due.replace(/^Due /, 'due ') + ')' : '')
          : st.status === 'covered' ? '  \u2014  \u2714 COVERED' + (st.stallion ? ' by ' + st.stallion : '') : '';
        var misses = st.status ? HRLib.goalMisses(state, opt.value) : [];
        if (misses.length) label += '  \u2014  \u26a0 BELOW GOALS (' + misses.join(', ') + ')';
        var text = base + label;
        if (opt.textContent !== text) opt.textContent = text;
        opt.style.fontWeight = label ? '700' : '';
        opt.style.color = misses.length ? '#b3261e' : st.status === 'pregnant' ? '#b0407a' : st.status === 'covered' ? '#a06a00' : '';
      }
    });
  }

  // Links on the Breed page to each parent's own page: the chosen mare (follows the dropdown) and the stallion.
  function addBreedParentLinks() {
    var select = document.getElementById('secondhorse');
    if (!select || !select.parentElement) return;
    var box = document.getElementById('hr-parent-links');
    if (!box) {
      box = document.createElement('span');
      box.id = 'hr-parent-links';
      box.style.cssText = 'margin-left:12px;font-size:13px;';
      var a = document.createElement('a');
      a.id = 'hr-mare-link'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open mare \u2197';
      var b = document.createElement('a');
      b.id = 'hr-stallion-link'; b.target = '_blank'; b.rel = 'noopener'; b.textContent = 'Open stallion \u2197'; b.style.marginLeft = '12px';
      box.appendChild(a); box.appendChild(b);
      select.parentElement.appendChild(box);
    }
    var mare = document.getElementById('hr-mare-link'), stal = document.getElementById('hr-stallion-link');
    if (select.value) { mare.href = 'https://www.horsereality.com/horses/' + select.value + '/'; mare.style.display = ''; }
    else { mare.removeAttribute('href'); mare.style.display = 'none'; }
    var btn = document.querySelector('button.breedmare');
    var parts = location.pathname.split('/').filter(Boolean);
    var stallionLife = (btn && btn.getAttribute('lang')) || (parts[0] === 'breed' ? parts[1] : '');
    if (stallionLife) { stal.href = 'https://www.horsereality.com/horses/' + stallionLife + '/'; stal.style.display = ''; }
    else stal.style.display = 'none';
  }

  // ---- stud terms: what it costs to breed to a stallion ----
  // 1) The stallion's own page has "Public Stud Service" / "Private Stud Service" (and any semen) boxes, each
  //    with a price row: HRC, Delta Points, Foundation and Wildlife tickets (a greyed price is not offered).
  // 2) His Breed page states the owner, the transport fee ("An additional transport fee of 1000 HRC ...") and
  //    the cheapest price per currency as radio buttons. Both are saved on the stallion (horseMeta[life].studTerms).
  var CURRENCY_NAMES = { 'hrc': 'HRC', 'delta points': 'DP', 'dp': 'DP', 'foundation tickets': 'FT', 'ft': 'FT', 'wildlife tickets': 'WT', 'wt': 'WT' };
  function currencyCode(name) { return CURRENCY_NAMES[String(name || '').trim().toLowerCase()] || ''; }
  function toAmount(text) { var n = parseInt(String(text || '').replace(/[^0-9]/g, ''), 10); return isNaN(n) ? 0 : n; }
  function parseBreedPageTerms(area) {
    var text = (area.textContent || '').replace(/\s+/g, ' ');
    var cheapest = {};
    area.querySelectorAll('input[name="price"]').forEach(function (inp) {
      var code = currencyCode(inp.value);
      var label = inp.closest('label') || inp.parentElement;
      var amt = toAmount(label ? label.textContent : '');
      if (code && amt) cheapest[code] = amt;
    });
    if (!Object.keys(cheapest).length) return null; // your own stud, or no price shown
    var terms = { cheapest: cheapest, transport: 0, transportCurrency: 'HRC', owner: '' };
    var tm = /transport fee of ([0-9\s\u00a0]+?)\s*(HRC|DP|FT|WT|Delta Points|Foundation Tickets|Wildlife Tickets)/i.exec(text);
    if (tm) { terms.transport = toAmount(tm[1]); terms.transportCurrency = currencyCode(tm[2]) || 'HRC'; }
    var owner = area.querySelector('a[href*="/user/"]');
    if (owner) terms.owner = (owner.textContent || '').trim();
    return terms;
  }
  function parseStudFrames() {
    var out = {}, found = false;
    deepQueryAll('.component.frame').forEach(function (fr) {
      var titleEl = fr.querySelector('.title');
      var title = titleEl ? (titleEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
      var row = fr.querySelector('tr.market-item-price');
      if (!title || !row) return;
      var key = /private/i.test(title) ? 'private' : /semen|vial/i.test(title) ? 'semen' : /stud/i.test(title) ? 'public' : '';
      if (!key) return;
      var prices = {};
      [['hrc', 'HRC'], ['dp', 'DP'], ['ft', 'FT'], ['wt', 'WT']].forEach(function (p) {
        var td = row.querySelector('td.item-price-' + p[0]);
        if (td && !td.classList.contains('disabled')) { var n = toAmount(td.textContent); if (n) prices[p[1]] = n; }
      });
      out[key] = prices;
      found = true;
      var o = fr.querySelector('a[href*="/user/"]');
      if (o) out.owner = (o.textContent || '').trim();
    });
    return found ? out : null;
  }
  var lastTermsSig = '', lastTermsAt = 0;
  function scrapeStudTerms() {
    if (Date.now() - lastTermsAt < 2000) return;
    lastTermsAt = Date.now();
    var parts = location.pathname.split('/').filter(Boolean);
    var onBreedPage = parts[0] === 'breed' && parts[1];
    var life = onBreedPage ? parts[1] : parseHorseIdFromUrl();
    if (!life) return;
    var found = null;
    if (onBreedPage) {
      var area = document.querySelector('.breeding');
      found = area ? parseBreedPageTerms(area) : null;
    } else {
      found = parseStudFrames();
    }
    if (!found) return;
    var sig = life + ':' + JSON.stringify(found);
    if (sig === lastTermsSig) return;
    HRStorage.getState(function (state) {
      if (onBreedPage) {
        var meta = state.horseMeta[life] = Object.assign({}, state.horseMeta[life]);
        meta.studTerms = Object.assign({}, meta.studTerms, found, { seenAt: toIsoDate(Date.now()) });
      } else {
        // the stud boxes on his own page: his Public / Private fee fields are filled in from them
        HRLib.applyStudFrames(state, life, found);
      }
      lastTermsSig = sig;
      HRStorage.setState(state, function () { showToast('HR Ledger: stud fees saved for this stallion'); });
    });
  }

  // Your own stud offers: the market office page "My Studs" (/market/office/my-studs). Its Overview lists one
  // row per offer (a link to /market/studs-and-semen/<life number>, the name, and a price row with HRC, Delta
  // Points, Foundation and Wildlife prices; greyed = not offered). With the "Private" switch off it shows your
  // public offers; switched on it shows your private offers ("To 4 players"). Because these are YOUR offers they
  // prove the stallion is yours. Several offers for one stallion: the lowest price per currency is kept.
  var lastMyStudsSig = '', lastMyStudsAt = 0;
  function scrapeMyStuds() {
    if (location.pathname.indexOf('/market/office/my-studs') === -1 || /\/(edit|create)/.test(location.pathname)) return;
    if (Date.now() - lastMyStudsAt < 2000) return;
    lastMyStudsAt = Date.now();
    var rows = deepQueryAll('.market-office-table-row-outer');
    if (!rows.length) return;
    var toggle = deepQuery('#checkboxForshow_private');
    var privateView = !!(toggle && toggle.checked);
    var found = {};
    rows.forEach(function (row) {
      var link = row.querySelector('a[href*="/market/studs-and-semen/"]');
      var m = link ? /studs-and-semen\/([0-9]+)/.exec(link.href) : null;
      var priceRow = row.querySelector('tr.market-item-price');
      if (!m || !priceRow) return;
      var life = m[1];
      var nameA = row.querySelector('.market-office-table-row-horse-info a');
      var prices = {};
      [['hrc', 'HRC'], ['dp', 'DP'], ['ft', 'FT'], ['wt', 'WT']].forEach(function (p) {
        var td = priceRow.querySelector('td.item-price-' + p[0]);
        if (td && !td.classList.contains('disabled')) { var n = toAmount(td.textContent); if (n) prices[p[1]] = n; }
      });
      var isPrivate = privateView || /\bTo\s+[0-9]+\s+players?\b/i.test(row.textContent || '');
      var entry = found[life] = found[life] || { name: nameA ? parseHorseNameHeader(nameA.textContent) : '' };
      var key = isPrivate ? 'private' : 'public';
      var into = entry[key] = entry[key] || {};
      Object.keys(prices).forEach(function (c) { into[c] = into[c] ? Math.min(into[c], prices[c]) : prices[c]; });
    });
    var lives = Object.keys(found);
    if (!lives.length) return;
    var sig = (privateView ? 'private:' : 'public:') + JSON.stringify(found);
    if (sig === lastMyStudsSig) return;
    HRStorage.getState(function (state) {
      var n = 0;
      lives.forEach(function (life) {
        var f = found[life];
        // an offer of yours: the stallion is yours, so add him or promote an outside-stud entry
        var res = HRStorage.upsertStallionByMatch(state, { name: f.name, lifeNumber: life });
        promoteStubStallion(state, res.id);
        var frames = {};
        if (f.public) frames.public = f.public;
        if (f.private) frames.private = f.private;
        if (HRLib.applyStudFrames(state, life, frames) || res.created) n++;
      });
      lastMyStudsSig = sig;
      HRStorage.setState(state, function () {
        if (n) showToast('HR Ledger: ' + (privateView ? 'private' : 'public') + ' stud fees saved for ' + n + ' of your stallion' + (n === 1 ? '' : 's'));
      });
    });
  }

  // ---- the Breed page: a proper pedigree for each horse, and a cross check for the pair ----
  // Each horse's Pedigree tab is redrawn as a tree (parents, grandparents, great-grandparents) with marks on the cells:
  //  - a coloured edge on the left for a horse that appears more than once on that side,
  //  - a magenta edge on the right (and a "both" tag) for a horse that is in BOTH pedigrees: the foal would be inbred to it,
  //  - a red tag for a horse on your limit list, an amber one for a horse that carries one further back,
  //  - a green tick when the ledger has traced that horse back to the Foundation horses.
  // Under the cards, a "Cross check" box lists the shared ancestors, the limit-list horses on each side, and where the
  // stallion is stronger or weaker than the mare. The shared ancestors and limit-list hits also use the ledger's saved
  // pedigrees, so they reach past the three generations the page draws.
  // One colour per ancestor that is in both pedigrees, the same on her side, on his side and in the cross check list.
  var CO_COLOURS = ['#ffa200', '#e85d75', '#3f8fdb', '#2fa67b', '#8d63d2', '#d16b1d', '#198f96', '#c94f9d'];
  var BREED_EDGE = ['#3A7CA5', '#F5A623', '#16A085', '#8D6E63', '#607D8B', '#FF7043', '#2E86C1'];
  var breedSig = '';
  function breedStyleOnce() {
    if (document.getElementById('hr-breed-style')) return;
    var st = document.createElement('style');
    st.id = 'hr-breed-style';
    st.textContent =
      '.hr-ped-on > .minipcon, .hr-ped-on > .gp_treecon, .hr-ped-on > .minigpcon, .hr-ped-on > .ggp_treecon, .hr-ped-on > .miniggpcon { display: none !important; }' +
      '.hr-ped { display: grid; grid-template-columns: 1.25fr 1fr 1fr; grid-template-rows: repeat(8, minmax(46px, auto)); gap: 4px; padding: 6px 4px; text-align: left; }' +
      '.hr-ped-cell { position: relative; box-sizing: border-box; background: #e8edf1; border-radius: 6px; padding: 5px 8px 5px 9px; font-size: 11.5px; line-height: 1.25; overflow: hidden; display: flex; gap: 6px; align-items: center; min-width: 0; }' +
      '.hr-ped-cell.unk { color: #7b8794; justify-content: center; font-style: italic; }' +
      '.hr-ped-cell a { color: #1a2733; text-decoration: none; display: block; min-width: 0; }' +
      '.hr-ped-cell a:hover { text-decoration: underline; }' +
      '.hr-ped-cell img { width: 52px; height: auto; flex: 0 0 auto; }' +
      '.hr-ped-cell .nm { font-weight: 700; word-break: break-word; }' +
      '.hr-ped-cell .st { color: #52606d; word-break: break-word; }' +
      '.hr-ped-cell .tg { font-size: 10.5px; font-weight: 700; margin-top: 2px; }' +
      '.hr-ped-cell.has-tk { padding-right: 24px; } .hr-ped-cell .tk { position: absolute; right: 4px; top: 4px; width: 15px; height: 15px; border-radius: 50%; background: #2F7D4A; color: #fff; font: 700 10px/15px system-ui, sans-serif; text-align: center; }' +
      '.hr-ped-legend { font-size: 11px; color: #52606d; padding: 2px 6px 8px; }' +
      '#hr-breed-helper .hr-h { font-weight: 700; margin: 10px 0 4px; }' +
      '#hr-breed-helper ul { margin: 2px 0 6px 18px; padding: 0; list-style: disc; }' +
      '#hr-breed-helper li { margin: 2px 0; }' +
      '#hr-breed-helper .sub { color: #52606d; font-size: 12px; }';
    document.head.appendChild(st);
  }
  function breedCellOf(el) {
    var a = el.querySelector('a[href]'), m = a && /\/horses\/(\d+)/.exec(a.getAttribute('href') || '');
    var p = el.querySelector('p'), img = el.querySelector('img'), name = '', stats = '';
    if (p) {
      var strong = p.querySelector('strong');
      stats = strong ? (strong.textContent || '').replace(/\s+/g, ' ').trim() : '';
      Array.prototype.forEach.call(p.childNodes, function (n) { if (n.nodeType === 3) name += n.textContent; });
      name = name.replace(/\s+/g, ' ').trim();
    }
    return { life: m ? m[1] : '', name: name, stats: stats, img: img ? img.getAttribute('src') : '' };
  }
  function breedParse(tab) {
    function list(sel) { var box = tab.querySelector(':scope > ' + sel); return box ? Array.prototype.map.call(box.children, breedCellOf) : []; }
    return { p: list('.minipcon'), g: list('.minigpcon'), gg: list('.miniggpcon') };
  }
  function breedMap(state, life, tree) {
    // life -> { n, hits: [{ gen, path }] } from the ledger's saved pedigree, plus whatever the page draws that the ledger lacks
    var occ = {}, names = {};
    try { var p = HRLib.fullPedigree(state, life); occ = p.occ || {}; names = p.names || {}; } catch (e) { occ = {}; }
    var out = {};
    Object.keys(occ).forEach(function (l) { out[l] = { n: occ[l].n, hits: occ[l].hits.slice() }; });
    [['p', 1], ['g', 2], ['gg', 3]].forEach(function (pair) {
      tree[pair[0]].forEach(function (c) { if (c.life && !out[c.life]) out[c.life] = { n: 1, hits: [{ gen: pair[1], path: '' }] }; });
    });
    return { occ: out, names: names };
  }
  function breedWhere(hits, n) {
    var bits = hits.slice(0, 3).map(function (h) { return HRLib.pedGenLabel(h.gen) + (h.path ? ' (' + HRLib.pedPathText(h.path) + ')' : ''); });
    return bits.join(', ') + (n > bits.length ? ' +' + (n - bits.length) + ' more' : '');
  }
  function breedRender(state, side, tab, tree, otherTree, ctx) {
    var life = side.life, mine = side.map, other = side.other;
    var grid = document.createElement('div');
    grid.className = 'hr-ped'; grid.setAttribute('data-hr-sig', side.sig);
    var counts = {}, colorOf = {}, next = 0;
    [].concat(tree.p, tree.g, tree.gg).forEach(function (c) { if (c.life) counts[c.life] = (counts[c.life] || 0) + 1; });
    [].concat(tree.p, tree.g, tree.gg).forEach(function (c) { if (c.life && counts[c.life] > 1 && !(c.life in colorOf)) colorOf[c.life] = BREED_EDGE[next++ % BREED_EDGE.length]; });
    var limitRef = ctx.limitRef;
    function cell(c, row, span) {
      var d = document.createElement('div');
      d.className = 'hr-ped-cell' + (c.life ? '' : ' unk');
      d.style.gridRow = row + ' / span ' + span;
      if (!c.life) { d.textContent = 'Unknown'; grid.appendChild(d); return; }
      var shadows = [];
      if (colorOf[c.life]) shadows.push('inset 6px 0 0 ' + colorOf[c.life]);
      var both = other.occ[c.life], coCol = both && ctx.coColor[c.life];
      if (both) shadows.push('inset -6px 0 0 ' + (coCol || '#C2185B'));
      if (coCol) { d.style.outline = '2px solid ' + coCol; d.style.outlineOffset = '-2px'; }
      if (shadows.length) d.style.boxShadow = shadows.join(',');
      var onList = limitRef[c.life];
      if (onList != null) d.style.background = '#fbe3e0';
      var txt = document.createElement('div'); txt.style.minWidth = '0';
      var a = document.createElement('a');
      a.href = 'https://www.horsereality.com/horses/' + c.life + '/'; a.target = '_blank'; a.rel = 'noopener';
      var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = c.name || ('#' + c.life);
      var stt = document.createElement('div'); stt.className = 'st'; stt.textContent = c.stats;
      a.appendChild(nm); a.appendChild(stt); txt.appendChild(a);
      function tag(text, color, title, fill) {
        var t = document.createElement('div'); t.className = 'tg'; t.style.color = color; t.textContent = text; if (title) t.title = title;
        if (fill) { t.style.cssText += ';background:' + fill + ';color:#fff;border-radius:9px;padding:1px 7px;display:inline-block;text-shadow:0 1px 1px rgba(0,0,0,.25);'; }
        txt.appendChild(t);
      }
      if (onList != null) tag('\u26A0 On your limit list' + (onList ? ': ' + onList : ''), '#B03A2E');
      else {
        var sum = null; try { sum = HRLib.limitSummary(state, c.life); } catch (e) { sum = null; }
        if (sum && sum.rows.length) tag('\u26A0 carries ' + sum.rows.slice(0, 2).map(function (r) { return r.ref + ' \u00d7' + r.n; }).join(', '), '#B26A00', 'Limit-list horses behind this horse');
      }
      if (span === 1) { var tt = ''; try { tt = HRLib.pedTrailText(HRLib.pedTrail(state, c.life, 3)); } catch (e) { tt = ''; } if (tt) tag(tt, '#2F6B8A', 'Where this line ends, from the ledger\u2019s saved pedigrees'); }
      if (both) tag((coCol ? 'Co-ancestor \u00b7 ' : '\u21C4 ') + 'also in ' + (side.isMare ? 'his' : 'her') + ' pedigree', '#C2185B', 'This horse is in both parents\u2019 pedigrees, so a foal would be inbred to it', coCol);
      if (c.img && !/^\s*$/.test(c.img) && span >= 4) { var im = document.createElement('img'); im.src = c.img; im.alt = ''; d.appendChild(im); }
      d.appendChild(txt);
      var kind = ''; try { kind = HRLib.pedTraced(state, c.life); } catch (e) { kind = ''; }
      if (kind) { var tk = document.createElement('span'); tk.className = 'tk'; tk.textContent = '\u2713'; tk.title = kind === 'foundation' ? 'HR Ledger \u2014 a Foundation horse (no sire or dam)' : 'HR Ledger \u2014 already traced back to the Foundation horses'; d.appendChild(tk); d.classList.add('has-tk'); }
      grid.appendChild(d);
    }
    tree.p.forEach(function (c, i) { cell(c, i * 4 + 1, 4); });
    tree.g.forEach(function (c, i) { cell(c, i * 2 + 1, 2); });
    tree.gg.forEach(function (c, i) { cell(c, i + 1, 1); });
    var legend = document.createElement('div');
    legend.className = 'hr-ped-legend';
    legend.textContent = 'HR Ledger: coloured left edge = repeated on this side \u00b7 ' + (Object.keys(ctx.coColor).length ? 'right edge and Co-ancestor tag (one colour per horse)' : 'magenta right edge') + ' = in both pedigrees \u00b7 red = on your limit list \u00b7 \u2713 = traced to Foundation';
    var wrap = document.createElement('div'); wrap.setAttribute('data-hr-wrap', '1');
    wrap.appendChild(grid); wrap.appendChild(legend);
    var old = tab.querySelector(':scope > [data-hr-wrap]'); if (old) old.remove();
    tab.classList.add('hr-ped-on');
    tab.insertBefore(wrap, tab.firstChild);
  }
  function breedHelperHtml(state, ctx) {
    var esc = HRLib.esc;
    var mi = state.horseInfo[ctx.mare] || {}, si = state.horseInfo[ctx.stud] || {};
    var mn = mi.name || ('the mare'), sn = si.name || 'the stallion';
    var h = '';
    // shared ancestors
    var shared = Object.keys(ctx.mareMap.occ).filter(function (l) { return !!ctx.studMap.occ[l]; });
    h += '<div class="hr-h">Shared ancestors \u2014 what the foal would be inbred to</div>';
    if (shared.length) {
      h += '<ul>' + shared.map(function (l) {
        var m = ctx.mareMap.occ[l], s = ctx.studMap.occ[l], nm = ctx.names[l] || ctx.mareMap.names[l] || ctx.studMap.names[l] || ('#' + l);
        var dot = ctx.coColor[l] ? '<span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;background:' + ctx.coColor[l] + ';"></span>' : '';
        return '<li>' + dot + '<strong>' + esc(nm) + '</strong> <a class="sub" href="https://www.horsereality.com/horses/' + esc(l) + '/" target="_blank" rel="noopener">#' + esc(l) + '</a><div class="sub">her side: ' + esc(breedWhere(m.hits, m.n)) + ' \u00b7 his side: ' + esc(breedWhere(s.hits, s.n)) + '</div></li>';
      }).join('') + '</ul>';
    } else h += '<div class="sub">None in what the ledger and this page know. The page\u2019s own figure above (\u201ccoefficient of inbreeding\u201d) is the exact one.' + (ctx.gaps ? ' ' + ctx.gaps + ' ancestor' + (ctx.gaps === 1 ? ' is' : 's are') + ' not traced back yet, so one could still be hiding.' : '') + '</div>';
    // limit list
    if (ctx.limitCount) {
      var rows = HRLib.limitList(state).map(function (w) {
        var l = String(w.life), m = ctx.mareMap.occ[l], s = ctx.studMap.occ[l];
        var mn2 = m ? m.n - (m.hits.some(function (x) { return x.gen === 0; }) ? 1 : 0) : 0, sn2 = s ? s.n - (s.hits.some(function (x) { return x.gen === 0; }) ? 1 : 0) : 0;
        var selfM = m && m.hits.some(function (x) { return x.gen === 0; }), selfS = s && s.hits.some(function (x) { return x.gen === 0; });
        return { ref: w.ref || ctx.names[l] || ('#' + l), life: l, m: m, s: s, mn: mn2, sn: sn2, selfM: selfM, selfS: selfS };
      }).filter(function (r) { return r.mn || r.sn || r.selfM || r.selfS; });
      h += '<div class="hr-h">Horses to limit</div>';
      if (!rows.length) h += '<div class="sub" style="color:#2F7D4A;font-weight:700;">\u2713 None of your ' + ctx.limitCount + ' listed horse' + (ctx.limitCount === 1 ? ' is' : 's are') + ' in either pedigree' + (ctx.gaps ? ' (as far as the ledger can see)' : '') + '.</div>';
      else h += '<ul>' + rows.map(function (r) {
        var bits = [];
        if (r.selfM) bits.push('she is on your list herself'); if (r.selfS) bits.push('he is on your list himself');
        if (r.mn) bits.push('her side \u00d7' + r.mn + ' (' + breedWhere(r.m.hits.filter(function (x) { return x.gen > 0; }), r.mn) + ')');
        if (r.sn) bits.push('his side \u00d7' + r.sn + ' (' + breedWhere(r.s.hits.filter(function (x) { return x.gen > 0; }), r.sn) + ')');
        var both = (r.mn || r.selfM) && (r.sn || r.selfS);
        return '<li><strong style="color:#B03A2E;">' + esc(r.ref) + '</strong>' + (both ? ' <strong style="color:#C2185B;">\u2014 on both sides: the foal would carry it twice</strong>' : (r.sn || r.selfS ? ' <span class="sub">\u2014 using him adds it</span>' : ' <span class="sub">\u2014 only her side already has it</span>')) + '<div class="sub">' + esc(bits.join(' \u00b7 ')) + '</div></li>';
      }).join('') + '</ul>';
    }
    // horses your herd already leans on
    var ou = []; try { ou = HRLib.overuseIn(state, ctx.stud); } catch (e) { ou = []; }
    if (ou.length) {
      h += '<div class="hr-h">Already common in your herd</div><ul>' + ou.map(function (r) {
        var self = r.hits.some(function (x) { return x.gen === 0; }), rest = r.hits.filter(function (x) { return x.gen > 0; });
        return '<li><strong style="color:#B26A00;">' + esc(r.name) + '</strong> <span class="sub">— in ' + r.carriers + ' of your horses (' + r.share + '%); ' + (self ? 'he is that horse himself' : 'in his pedigree: ' + esc(breedWhere(rest, r.n))) + ' — using him puts it in your pedigrees again</span></li>';
      }).join('') + '</ul>';
    }
    // where the stallion helps
    var help = HRLib.stallionHelp(state, ctx.mare, ctx.stud);
    h += '<div class="hr-h">Where ' + esc(sn) + ' can help ' + esc(mn) + '</div>';
    if (help.traitsKnown) {
      var names = function (rows) { return rows.map(function (r) { return esc(r.trait) + ' <span class="sub">(' + esc(r.mare) + ' \u2192 ' + esc(r.stud) + ')</span>'; }).join(', '); };
      h += '<ul>';
      h += '<li><strong style="color:#2F7D4A;">He is stronger in ' + help.helps.length + '</strong>' + (help.helps.length ? ': ' + names(help.helps) : '') + '</li>';
      if (help.bothWeak.length) h += '<li><strong style="color:#B26A00;">Both weak</strong>: ' + names(help.bothWeak) + '</li>';
      if (help.hurts.length) h += '<li><strong style="color:#B03A2E;">He could pull down</strong>: ' + names(help.hurts) + '</li>';
      h += '</ul>';
    } else h += '<div class="sub">Open ' + esc(help.missing.join(' and ') || 'both horses') + '\u2019s own page on Horse Reality once and the trait comparison appears here.</div>';
    if (help.overall.length) h += '<div class="sub">' + help.overall.map(function (o) { var d = Math.round(o.diff * Math.pow(10, o.dec)) / Math.pow(10, o.dec); return esc(o.label) + ': ' + (d > 0 ? '+' : '') + d + ' for her'; }).join(' \u00b7 ') + '</div>';
    return h;
  }
  function breedPage() {
    var first = document.getElementById('first_horseinfo');
    if (!first) return;
    var btn = document.querySelector('button.breedmare'), select = document.getElementById('secondhorse');
    var stud = (btn && btn.getAttribute('lang')) || first.getAttribute('data-value') || '', mare = select ? select.value : '';
    var second = document.getElementById('second_horseinfo');
    var tabs = [
      { card: second, life: mare, isMare: true, tab: second && second.querySelector('#tab_pedigree3') },
      { card: first, life: stud, isMare: false, tab: first.querySelector('#tab_pedigree2') }
    ];
    // what the pedigree tabs hold right now (the page redraws them when another mare is picked)
    var trees = tabs.map(function (t) { return t.tab && t.tab.querySelector(':scope > .minipcon') ? breedParse(t.tab) : null; });
    var sig = [stud, mare, trees.map(function (t) { return t ? [].concat(t.p, t.g, t.gg).map(function (c) { return c.life || '-'; }).join('.') : 'x'; }).join('|')].join('#');
    var helperBox = document.getElementById('hr-breed-helper');
    var drawn = tabs.every(function (t, i) { return !trees[i] || (t.tab.querySelector(':scope > [data-hr-wrap] > .hr-ped') && t.tab.querySelector(':scope > [data-hr-wrap] > .hr-ped').getAttribute('data-hr-sig') === sig); });
    var helperOk = !!helperBox && helperBox.getAttribute('data-hr-sig') === sig;
    if (drawn && helperOk && sig === breedSig) return;
    HRStorage.peekState(function (state) {
      if (!trees[1]) return; // the stallion's pedigree has not drawn yet
      breedStyleOnce();
      var limitRef = {};
      HRLib.limitList(state).forEach(function (w) { limitRef[String(w.life)] = w.ref || ''; });
      var maps = tabs.map(function (t, i) { return t.life && trees[i] ? breedMap(state, t.life, trees[i]) : { occ: {}, names: {} }; });
      var names = Object.assign({}, maps[0].names, maps[1].names);
      var gaps = 0;
      try { gaps = (mare ? HRLib.fullPedigree(state, mare).gaps.length : 0) + HRLib.fullPedigree(state, stud).gaps.length; } catch (e) { gaps = 0; }
      var ctx = { mare: mare, stud: stud, mareMap: maps[0], studMap: maps[1], names: names, limitRef: limitRef, limitCount: Object.keys(limitRef).length, gaps: gaps, coColor: {} };
      if (!(state.settings && state.settings.breedCoColours === false)) {
        // the ancestors drawn on the page first (nearest generation first), so the ones you can see get the first colours
        var drawn = [], seenCo = {};
        [0, 1].forEach(function (i) { var t = trees[i]; if (t) [].concat(t.p, t.g, t.gg).forEach(function (c) { if (c.life && !seenCo[c.life]) { seenCo[c.life] = 1; drawn.push(c.life); } }); });
        var coList = Object.keys(maps[0].occ).filter(function (l) { return !!maps[1].occ[l]; });
        coList.sort(function (a, b) { var ia = drawn.indexOf(a), ib = drawn.indexOf(b); if (ia < 0) ia = 1e9; if (ib < 0) ib = 1e9; return ia - ib || Number(a) - Number(b); });
        coList.forEach(function (l, i) { ctx.coColor[l] = CO_COLOURS[i % CO_COLOURS.length]; });
      }
      tabs.forEach(function (t, i) {
        if (!t.tab || !trees[i]) return;
        var emptyOther = { occ: {}, names: {} };
        breedRender(state, { life: t.life, isMare: t.isMare, map: maps[i], other: mare ? maps[1 - i] : emptyOther, sig: sig }, t.tab, trees[i], trees[1 - i], ctx);
      });
      // the cross check, under the page's own top box
      var top = document.querySelector('.grid_12.breeding');
      if (!top) return;
      var box = document.getElementById('hr-breed-helper');
      if (!box) {
        box = document.createElement('div');
        box.id = 'hr-breed-helper'; box.className = 'grid_12 breeding';
        top.parentNode.insertBefore(box, top.nextSibling);
      }
      box.setAttribute('data-hr-sig', sig);
      if (!mare) { box.innerHTML = '<div class="top">HR Ledger \u2014 cross check</div><div class="row_960 even" style="padding:8px 12px;font-size:13px;">Pick a mare above and the shared ancestors, limit-list horses and trait comparison for this pair appear here.</div>'; breedSig = sig; return; }
      box.style.display = '';
      var html = '<div class="top">HR Ledger \u2014 cross check</div><div class="row_960 even" style="padding:8px 12px;font-size:13px;">';
      try { html += breedHelperHtml(state, ctx); } catch (e) { html += '<div class="sub">The cross check could not be drawn (' + HRLib.esc(String(e && e.message || e)) + ').</div>'; }
      box.innerHTML = html + '</div>';
      breedSig = sig;
    });
  }

  function setupBreedCapture() {
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button.breedmare') : null;
      if (!btn) return;
      var select = document.getElementById('secondhorse');
      var mareLife = select ? select.value : '';
      if (!mareLife) return;
      var opt = select.options[select.selectedIndex];
      var urlPart = location.pathname.split('/').filter(Boolean);
      var stallionLife = btn.getAttribute('lang') || (urlPart[0] === 'breed' ? urlPart[1] : '');
      if (!stallionLife) return;
      var stallionTop = document.querySelector('#first_horseinfo .top');
      var covering = {
        mareLife: mareLife,
        mareName: parseHorseNameHeader(opt ? (opt.getAttribute('data-hr-name') || opt.textContent) : ''),
        stallionLife: stallionLife,
        stallionName: parseHorseNameHeader(stallionTop ? stallionTop.textContent : ''),
        at: Date.now()
      };
      // the price option ticked on a stallion that is not yours (HRC, Delta Points, ...) and the transport fee
      var chosen = document.querySelector('input[name="price"]:checked');
      if (chosen) {
        var chosenLabel = chosen.closest('label') || chosen.parentElement;
        covering.price = toAmount(chosenLabel ? chosenLabel.textContent : '');
        covering.currency = currencyCode(chosen.value) || 'HRC';
        var tfm = /transport fee of ([0-9\s\u00a0]+?)\s*(HRC|DP|FT|WT|Delta Points|Foundation Tickets|Wildlife Tickets)/i.exec((document.querySelector('.breeding') || document.body).textContent.replace(/\s+/g, ' '));
        covering.transport = tfm ? toAmount(tfm[1]) : 0;
        var ownerLink = (document.querySelector('.breeding') || document).querySelector('a[href*="/user/"]');
        covering.studOwner = ownerLink ? (ownerLink.textContent || '').trim() : '';
      }
      // Written immediately and without waiting: the page is about to unload.
      readPendingCoverings(function (list) {
        list = list.filter(function (p) { return p.mareLife !== covering.mareLife; });
        list.push(covering);
        writePendingCoverings(list);
      });
      var observer = new MutationObserver(function () {
        if (!document.querySelector('.notifyjs-bootstrap-error, .notifyjs-corner [class*="error"]')) return;
        observer.disconnect();
        readPendingCoverings(function (list) {
          writePendingCoverings(list.filter(function (p) { return p.mareLife !== covering.mareLife; }));
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { observer.disconnect(); }, 8000);
      setTimeout(confirmPendingCoverings, 4000);
    }, true);
  }
  function confirmPendingCoverings() {
    readPendingCoverings(function (list) {
      var fresh = list.filter(function (p) { return Date.now() - p.at < 120000; });
      if (list.length) writePendingCoverings([]);
      fresh.forEach(recordCovering);
    });
  }
  function recordCovering(c) {
    HRStorage.getState(function (state) {
      // never record a stallion as the mare, or a horse as bred to itself
      var mi = state.horseInfo && state.horseInfo[c.mareLife], si = state.horseInfo && state.horseInfo[c.stallionLife];
      if (String(c.mareLife) === String(c.stallionLife)) return;
      // the Breed page was opened from the mare's side: the "mare" chosen is really the stallion, so turn the pair round
      if (mi && mi.sex === 'stallion' && (!si || si.sex === 'mare')) {
        c = Object.assign({}, c, { mareLife: c.stallionLife, mareName: c.stallionName, stallionLife: c.mareLife, stallionName: c.mareName });
        mi = si;
      }
      if (mi && mi.sex === 'stallion') return;
      var sid = HRLib.findStallionMatch(state.stallions, { stallionLifeNumber: c.stallionLife, stallionName: c.stallionName });
      if (!sid) sid = HRStorage.upsertStallionByMatch(state, { name: c.stallionName, lifeNumber: c.stallionLife, owned: false }).id;
      HRStorage.upsertBreeding(state, sid, {
        mareName: c.mareName, mareLifeNumber: c.mareLife, mareUrl: horseProfileUrl(c.mareLife),
        breederName: state.settings.myUsername || '', breederUrl: '',
        price: c.price > 0 ? c.price : null, currency: c.currency || 'HRC', feeType: 'Public',
        transport: c.transport || 0, studOwner: c.studOwner || '', feeSource: c.price > 0 ? 'breed page' : '',
        date: toIsoDate(c.at || Date.now()), coveredAt: c.at || Date.now(), status: 'Pending'
      });
      HRStorage.setState(state, function () {
        showToast('HR Ledger: breeding recorded for ' + (c.mareName || ('#' + c.mareLife)) + (c.price > 0 ? ' (fee ' + c.price + ' ' + (c.currency || 'HRC') + (c.transport ? ' + ' + c.transport + ' transport' : '') + ')' : ''));
      });
    });
  }
  setupBreedCapture();
  setTimeout(confirmPendingCoverings, 2500);

  // The horse page's "Health" box lists five health traits and, once tested,
  // fertility, as "<strong>Label:</strong> Rating" (Poor / Fair / Average /
  // Good / Excellent). Saved as horseInfo[id].health and horseInfo[id].fertility.
  function readHealth() {
    var health = {}, fertility = '', count = 0;
    document.querySelectorAll('.half_block').forEach(function (block) {
      var top = block.querySelector('.top');
      if (!top || (top.textContent || '').trim().toLowerCase() !== 'health') return;
      block.querySelectorAll('strong').forEach(function (st) {
        var label = (st.textContent || '').replace(':', '').trim();
        var next = st.nextSibling;
        var value = next && next.nodeType === 3 ? (next.textContent || '').trim() : '';
        if (!label || !value) return;
        if (/fertil/i.test(label)) { fertility = value; return; }
        health[label] = value;
        count++;
      });
    });
    return count >= 3 || fertility ? { health: count >= 3 ? health : null, fertility: fertility } : null;
  }
  function scrapeHealth() {
    var id = parseHorseIdFromUrl();
    if (!id) return;
    function tryCapture() {
      var found = readHealth();
      if (!found) return false;
      HRStorage.getState(function (state) {
        var info = state.horseInfo[id];
        if (!info) { info = { lifeNumber: id }; state.horseInfo[id] = info; }
        var same = JSON.stringify(info.health || null) === JSON.stringify(found.health || info.health || null) &&
          (info.fertility || '') === (found.fertility || info.fertility || '');
        if (same) return;
        if (found.health) info.health = found.health;
        if (found.fertility) info.fertility = found.fertility;
        HRStorage.setState(state);
      });
      return true;
    }
    if (tryCapture()) return;
    var observer = new MutationObserver(observerDebounce(function () {
      if (tryCapture()) observer.disconnect();
    }));
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { observer.disconnect(); }, 60000);
  }

  // The mare's "Foals" tab: a table with the columns Horse | Name | Sire | Owner | Breeder | Status,
  // one row per foal. The Name cell holds the foal's link and its score line ("2G|7A|3BA|569|63|69.499",
  // the last number is its score). Found by the header words rather than by class names, and the page
  // is searched inside open shadow roots too.
  function deepFindAllText(text, root, out) {
    root = root || document;
    out = out || [];
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.children.length === 0 && (el.textContent || '').trim() === text) out.push(el);
      if (el.shadowRoot) deepFindAllText(text, el.shadowRoot, out);
    }
    return out;
  }
  function readFoalsTable() {
    // the header cell "Sire" whose row also has "Name" and "Breeder" cells
    var headRow = null, heads = null;
    deepFindAllText('Sire').forEach(function (el) {
      if (headRow || !el.parentElement) return;
      var h = Array.prototype.slice.call(el.parentElement.children).map(function (c) { return (c.textContent || '').trim(); });
      if (h.indexOf('Name') > -1 && h.indexOf('Breeder') > -1) { headRow = el.parentElement; heads = h; }
    });
    if (!headRow) return null;
    var sireIdx = heads.indexOf('Sire'), nameIdx = heads.indexOf('Name');
    var rowEls;
    var section = headRow.parentElement;
    if (section && section.tagName === 'THEAD') rowEls = Array.prototype.slice.call(section.parentElement.querySelectorAll('tbody tr'));
    else rowEls = Array.prototype.slice.call(section ? section.children : []).filter(function (r) { return r !== headRow; });
    var out = [];
    rowEls.forEach(function (row) {
      var cells = row.children;
      if (cells.length <= Math.max(sireIdx, nameIdx)) return;
      function horseLink(cell) {
        var links = cell.querySelectorAll('a');
        for (var i = 0; i < links.length; i++) if (lifeNumberFromUrl(links[i].href)) return links[i];
        return null;
      }
      var foalA = horseLink(cells[nameIdx]);
      if (!foalA) return;
      var sireA = horseLink(cells[sireIdx]);
      var tag = (cells[nameIdx].textContent || '').replace(/\s+/g, ' ').trim();
      var m = /([0-9]+(?:\.[0-9]+)?)\s*$/.exec(tag);
      out.push({
        foalLife: lifeNumberFromUrl(foalA.href), foalName: parseHorseLabel(foalA),
        sireLife: sireA ? lifeNumberFromUrl(sireA.href) : '', sireName: sireA ? parseHorseLabel(sireA) : (cells[sireIdx].textContent || '').trim(),
        score: m ? parseFloat(m[1]) : 0
      });
    });
    return out;
  }
  var lastFoalsSig = '', lastFoalsAt = 0;
  function scrapeFoalsTab() {
    var damLife = parseHorseIdFromUrl();
    if (!damLife || Date.now() - lastFoalsAt < 2000) return;
    lastFoalsAt = Date.now();
    var rows = readFoalsTable();
    if (!rows || !rows.length) return;
    var sig = damLife + ':' + rows.map(function (r) { return r.foalLife + ':' + r.score; }).join(',');
    if (sig === lastFoalsSig) return;
    HRStorage.getState(function (state) {
      var n = HRLib.recordFoalsFromList(state, damLife, rows);
      if (n < 0) return; // not one of your mares (or not cached yet): try again later
      lastFoalsSig = sig;
      if (n > 0) HRStorage.setState(state, function () { showToast('HR Ledger: ' + n + ' foal' + (n === 1 ? '' : 's') + ' added to her history'); });
    });
  }

  // An "Open in Ledger" pill on every horse page, inside the horse's picture box in the top-left
  // corner, styled like the site's own status pills. It goes beside those pills ("Covered",
  // "Stud or semen", ...) when the page has them; when it doesn't, it is placed in the same
  // corner of the picture itself. Only if the picture box can't be found is a plain vertical
  // tab drawn on the right edge of the screen. On desktop the click asks the extension to open (or focus) the dashboard
  // on this horse's profile; on mobile it opens the on-page overlay.
  var LEDGER_BTN_ID = 'hr-ledger-open-btn';
  var LEDGER_PILL_ID = 'hr-ledger-open-pill';
  // which version of the extension is running on this page (shown in the button's tooltip and the console)
  var LEDGER_VERSION = '';
  try { LEDGER_VERSION = chrome.runtime.getManifest().version; } catch (e) {}
  try { console.info('HR Ledger content script v' + (LEDGER_VERSION || '?')); } catch (e) {}
  var areaFailed = false, pillHiddenTicks = 0;
  // The horse page's content can live inside open shadow roots, where document.querySelector
  // can't see it, so these search the page and every open shadow root below it.
  function deepQuery(selector, root) {
    root = root || document;
    var hit = root.querySelector(selector);
    if (hit) return hit;
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      if (all[i].shadowRoot) {
        hit = deepQuery(selector, all[i].shadowRoot);
        if (hit) return hit;
      }
    }
    return null;
  }
  function deepQueryAll(selector, root) {
    root = root || document;
    var out = Array.prototype.slice.call(root.querySelectorAll(selector));
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      if (all[i].shadowRoot) out = out.concat(deepQueryAll(selector, all[i].shadowRoot));
    }
    return out;
  }
  function openInLedger(id) {
    if (window.HRMobileOverlay && window.HRLedgerOpenProfile) {
      window.HRLedgerOpenProfile(id);   // before showing, so only the horse is drawn
      window.HRMobileOverlay.show();
      return;
    }
    // after the extension is updated or reloaded this page's copy of the script loses its connection: reload the page to get the new one
    if (!storageAlive()) { location.reload(); return; }
    try {
      chrome.runtime.sendMessage({ type: 'HR_OPEN_PROFILE', life: id }, function () { if (chrome.runtime.lastError) { showToast('HR Ledger could not reach the extension — reloading this page'); setTimeout(function () { location.reload(); }, 900); } });
    } catch (e) { location.reload(); }
  }
  function removeLedgerButton() {
    deepQueryAll('#' + LEDGER_PILL_ID + ', #' + LEDGER_BTN_ID).forEach(function (el) { el.remove(); });
  }
  function injectLedgerButton() {
    var life = parseHorseIdFromUrl();
    if (!life) { removeLedgerButton(); return; }

    // 1) in the picture's status-pill area (top-left), or 2) in that corner of the picture itself
    var area = areaFailed ? null : deepQuery('div.horse-status');
    var picture = deepQuery('#top');
    var home = area || picture;
    if (home) {
      document.querySelectorAll('#' + LEDGER_BTN_ID).forEach(function (el) { el.remove(); });
      var pill = deepQuery('#' + LEDGER_PILL_ID);
      if (pill && pill.parentNode === home) {
        pill.setAttribute('data-life', life);
        // the status area can exist but draw nothing; if our pill is invisible there, use the picture corner
        if (area && pill.getBoundingClientRect().width === 0) {
          if (++pillHiddenTicks >= 3) { areaFailed = true; pill.remove(); }
        } else {
          pillHiddenTicks = 0;
        }
        return;
      }
      if (pill) pill.remove();
      pill = document.createElement('button');
      pill.id = LEDGER_PILL_ID;
      pill.type = 'button';
      pill.title = 'Open this horse in HR Stallion & Mare Ledger' + (LEDGER_VERSION ? ' (v' + LEDGER_VERSION + ')' : '');
      pill.setAttribute('data-life', life);
      var dot = document.createElement('span');
      dot.style.cssText = 'width:9px;height:9px;border-radius:50%;background:#46592C;display:inline-block;';
      pill.appendChild(dot);
      pill.appendChild(document.createTextNode('Open in Ledger'));
      pill.style.cssText = [
        'display:inline-flex', 'align-items:center', 'gap:7px', 'height:32px', 'padding:0 14px',
        'border-radius:999px', 'border:1px solid rgba(255,255,255,.7)', 'background:rgba(255,255,255,.88)',
        'color:#081b28', 'font:500 13px Roboto,system-ui,sans-serif', 'cursor:pointer',
        'box-shadow:0 1px 4px rgba(0,0,0,.25)', 'white-space:nowrap'
      ].concat(area ? ['margin:0 0 0 8px'] : ['position:absolute', 'left:16px', 'top:16px', 'z-index:5', 'margin:0']).join(';');
      pill.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openInLedger(pill.getAttribute('data-life'));
      });
      if (!area && window.getComputedStyle(picture).position === 'static') picture.style.position = 'relative';
      home.appendChild(pill);
      return;
    }
    deepQueryAll('#' + LEDGER_PILL_ID).forEach(function (el) { el.remove(); });

    // 3) no picture box found: a vertical tab on the right edge of the screen
    var edge = document.getElementById(LEDGER_BTN_ID);
    if (edge) { edge.setAttribute('data-life', life); return; }
    var host = document.body || document.documentElement;
    if (!host) return;
    edge = document.createElement('button');
    edge.id = LEDGER_BTN_ID;
    edge.type = 'button';
    edge.textContent = 'Open in Ledger';
    edge.title = 'Open this horse in HR Stallion & Mare Ledger' + (LEDGER_VERSION ? ' (v' + LEDGER_VERSION + ')' : '') + ' \u2014 edge tab: the picture box was not found on this page';
    edge.setAttribute('data-life', life);
    edge.style.cssText = [
      'position:fixed', 'right:0', 'top:38%', 'z-index:2147483000', 'cursor:pointer',
      'background:#46592C', 'color:#fff', 'border:none', 'border-radius:10px 0 0 10px',
      'padding:16px 9px', 'writing-mode:vertical-rl', 'text-orientation:mixed',
      'font:600 14px system-ui,sans-serif', 'letter-spacing:.03em',
      'box-shadow:-2px 2px 10px rgba(0,0,0,.3)'
    ].join(';');
    edge.addEventListener('click', function () { openInLedger(edge.getAttribute('data-life')); });
    host.appendChild(edge);
  }

  // ---- limit list: a pill for each stallion ----
  // The horses you put on the ledger's limit list (Foal Calculator > Horses to limit) are looked for in a stallion's whole
  // pedigree. A stallion that has any gets a red pill with each horse's name and how many times it appears; one that has
  // none gets a green "Clean pedigree" pill. Shown under the status pills on his own page and on his card on a ranch page.
  // Nothing shows while the list is empty.
  var LIMIT_PILL_ID = 'hr-ledger-limit-pill';
  function limitPillSpec(state, life) {
    var info = state.horseInfo && state.horseInfo[life];
    if (!info || (info.sex !== 'stallion' && info.sex !== 'mare')) return null;
    var isMare = info.sex === 'mare', he = isMare ? 'She' : 'He', his = isMare ? 'her' : 'his', him = isMare ? 'her' : 'him', reflex = isMare ? 'herself' : 'himself';
    var sum = HRLib.limitSummary(state, life);
    if (!sum.listed) return null;
    if (sum.rows.length || sum.self) {
      var txt = sum.rows.slice(0, 2).map(function (r) { return r.ref + ' \u00d7' + r.n; }).join(', ') + (sum.rows.length > 2 ? ' +' + (sum.rows.length - 2) + ' more' : '');
      return {
        him: him, text: '\u26A0 ' + (txt || 'On your limit list'), bg: '#B03A2E',
        title: 'HR Ledger \u2014 your limit list\n' + (sum.self ? he + ' is on the list ' + reflex + '\n' : '') + sum.rows.map(function (r) { return r.ref + (r.name && r.name !== r.ref ? ' (' + r.name + ')' : '') + ': ' + r.n + ' time' + (r.n === 1 ? '' : 's') + ' in ' + his + ' pedigree'; }).join('\n') + (sum.gaps ? '\n(' + sum.gaps + ' ancestor' + (sum.gaps === 1 ? '' : 's') + ' not traced back yet)' : '')
      };
    }
    return {
      him: him, text: '\u2713 Clean pedigree' + (sum.complete ? '' : ' (so far)'), bg: '#2F7D4A',
      title: 'HR Ledger \u2014 none of the ' + sum.listed + ' horse' + (sum.listed === 1 ? '' : 's') + ' on your limit list ' + (sum.listed === 1 ? 'is' : 'are') + ' in ' + his + ' pedigree' + (sum.complete ? '' : ', as far as the ledger can see (' + sum.gaps + ' ancestor' + (sum.gaps === 1 ? '' : 's') + ' not traced back yet)')
    };
  }
  function limitPillEl(spec, life, big) {
    var el = document.createElement('span');
    if (big) el.id = LIMIT_PILL_ID;
    el.setAttribute('data-hr-limit-text', spec.text);
    el.textContent = spec.text;
    el.title = spec.title + (big ? '\n\nClick to open ' + (spec.him || 'him') + ' in the ledger' : '');
    el.style.cssText = 'display:inline-flex;align-items:center;max-width:100%;box-sizing:border-box;padding:' + (big ? '0 14px;height:30px' : '1px 9px') + ';border-radius:999px;background:' + spec.bg + ';color:#fff;font:' + (big ? '600 13px' : '700 12px/1.4') + ' system-ui,sans-serif;white-space:normal;text-align:center;' + (big ? 'cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.25);' : '');
    if (big) el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openInLedger(life); });
    return el;
  }
  // on the stallion's own page: its own line under the status pills (Stud or semen, Open in Ledger)
  var limitPillCache = { life: '', at: 0, spec: null };
  function removeLimitPill() { deepQueryAll('#' + LIMIT_PILL_ID).forEach(function (el) { el.remove(); }); }
  function placeLimitPill(spec, life) {
    var existing = deepQuery('#' + LIMIT_PILL_ID);
    if (!spec) { if (existing) existing.remove(); return; }
    var area = areaFailed ? null : deepQuery('div.horse-status'), picture = deepQuery('#top');
    // The line under the status pills. It is placed by position (not as a neighbour of the pills, where the site's own layout
    // can squeeze or move it): inside the element the pills are positioned against, just below them. With no status area it
    // goes in the corner of the picture, below where the ledger's own pill would be.
    var host = null, left = 16, top = 56;
    if (area && area.offsetWidth > 0 && area.offsetHeight > 0) {
      host = area.offsetParent;
      if (!host || host.getRootNode() !== area.getRootNode()) host = picture && picture.getRootNode() === area.getRootNode() ? picture : area.parentNode;
      if (host === area.offsetParent) { left = area.offsetLeft; top = area.offsetTop + area.offsetHeight + 6; }
      else if (host) { var ar = area.getBoundingClientRect(), hr = host.getBoundingClientRect(); left = Math.max(0, Math.round(ar.left - hr.left)); top = Math.round(ar.bottom - hr.top + 6); }
    } else host = picture;
    if (!host) return;
    if (existing && existing.getAttribute('data-hr-limit-text') !== spec.text) { existing.remove(); existing = null; }
    var el = existing || limitPillEl(spec, life, true);
    if (host.nodeType === 1 && getComputedStyle(host).position === 'static') host.style.position = 'relative';
    el.style.position = 'absolute'; el.style.left = left + 'px'; el.style.top = top + 'px'; el.style.zIndex = '5'; el.style.margin = '0';
    el.style.width = 'max-content'; el.style.whiteSpace = 'nowrap';
    if (el.parentNode !== host) host.appendChild(el);
  }
  function injectLimitPill() {
    var life = parseHorseIdFromUrl();
    if (!life) { removeLimitPill(); return; }
    if (limitPillCache.life === life && Date.now() - limitPillCache.at < 4000) { placeLimitPill(limitPillCache.spec, life); return; }
    HRStorage.peekState(function (state) {
      var spec = null;
      try { spec = limitPillSpec(state, life); } catch (e) { /* no pill */ }
      limitPillCache = { life: life, at: Date.now(), spec: spec };
      if (parseHorseIdFromUrl() === life) placeLimitPill(spec, life);
    });
  }
  // on a ranch page: the first line of the ledger section on the card; the full list of horses is in the hover text
  function renderRanchLimitPills() {
    var items = document.querySelectorAll('li.horse-item[data-horse]');
    if (!items.length) return;
    HRStorage.peekState(function (state) {
      items.forEach(function (li) { li.querySelectorAll('[data-hr-limit]').forEach(function (e) { e.remove(); }); });
      // reservations show whether or not the Keep / Sell advice is switched on
      items.forEach(function (li) {
        li.querySelectorAll('[data-hr-reserve]').forEach(function (e) { e.remove(); });
        var held = HRLib.reservationOf(state, li.getAttribute('data-horse'));
        if (!held.horse && !held.breeding) return;
        var box = document.createElement('div');
        box.setAttribute('data-hr-reserve', '1');
        if (held.horse) kitRow(box, 'hr-kit-amber', '\u2691', 'Reserved for ' + held.horse).title = 'This horse is reserved for ' + held.horse;
        if (held.breeding) kitRow(box, 'hr-kit-amber', '\u2691', 'Breeding reserved: ' + held.breeding).title = 'A breeding is reserved for ' + held.breeding;
        var kit = ranchKit(li);
        kit.insertBefore(box, kit.firstChild);
      });
      if (state.settings && state.settings.ranchAdvice === false) { renderRanchEnhanced(state); return; }
      items.forEach(function (li) {
        var life = li.getAttribute('data-horse'), spec;
        try { spec = limitPillSpec(state, life); } catch (e) { spec = null; }
        if (!spec) return;
        var box = document.createElement('div');
        box.setAttribute('data-hr-limit', '1');
        var warn = spec.text.charAt(0) === '\u26A0';
        var row = kitRow(box, warn ? 'hr-kit-warn' : 'hr-kit-clean', warn ? '\u26A0' : '\u2713', spec.text.slice(2));
        row.title = spec.title;
        var kit = ranchKit(li);
        kit.insertBefore(box, kit.firstChild);
      });
      renderRanchEnhanced(state);
    });
  }
  // ---- the Pedigree box on a horse's page: repeated horses and horses already traced back to Foundation ----
  // The site already draws a blue edge on the cells of a horse that appears more than once (a "repeated" cell, coloured by
  // its --highlight-colour). The first repeated horse keeps that blue; each further repeated horse gets a colour of its own, so
  // the copies of each can be matched by eye. A horse whose whole line the ledger has traced back to Foundation horses (or that
  // is a Foundation horse itself) gets a small green tick in the corner of its cell.
  var PED_COLORS = ['#F5A623', '#8E44AD', '#E6194B', '#8D6E63', '#D81B60', '#607D8B', '#FF7043'];
  var pedCache = { key: '', at: 0, state: null };
  function pedNodeLife(node) {
    var a = node.querySelector('a.pedigree-link[href]');
    var m = a && /\/horses\/(\d+)/.exec(a.getAttribute('href') || '');
    return m ? m[1] : '';
  }
  // on a great-grandparent cell (generation 3, where the page's pedigree stops): which Foundation horse its line goes back to, and how far
  function paintTrail(node, state, life) {
    var want = '';
    if (life && /\bgreat-grandparent\b/.test(node.className) && !/\bunknown\b/.test(node.className)) {
      try { want = HRLib.pedTrailText(HRLib.pedTrail(state, life, 3)); } catch (e) { want = ''; }
    }
    var cur = node.querySelector('[data-hr-trail]');
    if (!want) { if (cur) cur.remove(); return; }
    if (cur && cur.textContent === want) return;
    if (!cur) {
      cur = document.createElement('div');
      cur.setAttribute('data-hr-trail', '1');
      cur.style.cssText = 'margin-top:2px;font:600 10.5px/1.3 system-ui,sans-serif;color:#2F6B8A;white-space:normal;overflow-wrap:anywhere;';
      var host = node.querySelector('.ancestor-text') || node.querySelector('.ancestor-info') || node;
      host.appendChild(cur);
    }
    cur.textContent = want;
    cur.title = 'HR Ledger — where this line ends, from the ledger’s saved pedigrees';
  }
  function decoratePedigree() {
    var nodes = deepQueryAll('.pedigree-node');
    if (!nodes.length) return;
    var lives = nodes.map(pedNodeLife), counts = {}, colorOf = {}, next = 0, first = true;
    lives.forEach(function (l) { if (l) counts[l] = (counts[l] || 0) + 1; });
    lives.forEach(function (l) {
      if (!l || counts[l] < 2 || l in colorOf) return;
      colorOf[l] = first ? '' : PED_COLORS[next++ % PED_COLORS.length]; // '' = leave the site's own blue
      first = false;
    });
    nodes.forEach(function (node, i) {
      var life = lives[i], col = life && counts[life] > 1 ? colorOf[life] : null;
      var site = node.classList.contains('repeated');
      // an edge of our own is only drawn when the site does not mark the cell itself
      var shadow = col && !site ? 'inset -7px 0 0 ' + col : '';
      if (node.style.boxShadow !== shadow) node.style.boxShadow = shadow;
      if (site) {
        var cur = node.style.getPropertyValue('--highlight-colour');
        if (col) {
          if (!node.hasAttribute('data-hr-col')) node.setAttribute('data-hr-col', cur || 'var(--colour-primary-500)'); // keep the site's own value to put back
          if (cur !== col) node.style.setProperty('--highlight-colour', col);
        } else if (node.hasAttribute('data-hr-col')) {
          node.style.setProperty('--highlight-colour', node.getAttribute('data-hr-col')); node.removeAttribute('data-hr-col');
        }
      }
    });
    var key = lives.join(',');
    function paint(state) {
      nodes.forEach(function (node, i) {
        var life = lives[i], kind = '';
        try { kind = life ? HRLib.pedTraced(state, life) : ''; } catch (e) { kind = ''; }
        var old = node.querySelector(':scope > [data-hr-traced]');
        paintTrail(node, state, life);
        if (!kind) { if (old) old.remove(); return; }
        if (old && old.getAttribute('data-hr-traced') === kind) return;
        if (old) old.remove();
        if (getComputedStyle(node).position === 'static') node.style.position = 'relative';
        var b = document.createElement('span');
        b.setAttribute('data-hr-traced', kind);
        b.textContent = '\u2713';
        b.title = kind === 'foundation' ? 'HR Ledger \u2014 a Foundation horse (no sire or dam)' : 'HR Ledger \u2014 already traced back to the Foundation horses';
        b.style.cssText = 'position:absolute;right:6px;top:6px;width:18px;height:18px;border-radius:50%;background:#2F7D4A;color:#fff;font:700 12px/18px system-ui,sans-serif;text-align:center;z-index:3;pointer-events:auto;';
        node.appendChild(b);
      });
      // the page's rows are a fixed 62px, which clips the extra line: let each row grow to fit its cells instead
      var grid = nodes[0] && nodes[0].parentElement;
      if (grid && /pedigree-grid/.test(grid.className)) {
        var want = nodes.some(function (n) { return n.querySelector('[data-hr-trail]'); }) ? 'repeat(8, minmax(62px, auto))' : '';
        if (grid.style.gridTemplateRows !== want) grid.style.gridTemplateRows = want;
      }
    }
    if (pedCache.key === key && pedCache.state && Date.now() - pedCache.at < 4000) { paint(pedCache.state); return; }
    HRStorage.peekState(function (state) {
      pedCache = { key: key, at: Date.now(), state: state };
      paint(state);
    });
  }

  // ---- horse lists on a player's Horses and Sales pages (/user/<id>/horses, /user/<id>/sales) ----
  // Under each horse's own row the ledger adds a box: its numbers against your criteria, whether it would lift your herd
  // (the box is coloured like the Market rows), the limit-list pill, and the best crosses with your own horses. Horses the
  // ledger has not seen yet are filled in on request: the bar above the list has a "Load the rest" button that fetches them
  // one at a time (about one a second), so nothing is requested until you press it.
  var LST_BOX = 'data-hr-box', LST_BAR = 'hr-lst-bar';
  var lstSig = '', lstToken = 0, lstJob = { running: false, stop: false, done: 0, total: 0, note: '' };
  function lstKind() {
    var m = /^\/user\/\d+\/(horses|sales)(?:\/|$)/.exec(location.pathname);
    if (m) return m[1];
    return /^\/market(?:\/|$)/.test(location.pathname) ? 'market' : '';
  }
  function lstRows(kind) {
    var out = [];
    if (kind === 'horses') {
      deepQueryAll('table tr').forEach(function (tr) {
        var a = tr.querySelector('td.horse-name-cell a[href*="/horses/"]');
        var m = a && /\/horses\/(\d+)/.exec(a.getAttribute('href') || '');
        if (m) out.push({ el: tr, kind: kind, life: m[1], trade: '', name: (a.textContent || '').replace(/\s+/g, ' ').trim(), breed: ((tr.children[2] && tr.children[2].textContent) || '').replace(/\s+/g, ' ').trim() });
      });
    } else if (kind === 'market') {
      // the Market's trade rows and Studs & Semen rows (the same rows the ledger colours)
      deepQueryAll('.market-office-table-row-outer').forEach(function (outer) {
        var stud = outer.querySelector('a[href*="/market/studs-and-semen/"]'), sm = stud && /studs-and-semen\/(\d+)/.exec(stud.getAttribute('href') || '');
        if (sm) { out.push({ el: outer, kind: kind, life: sm[1], trade: '', name: (stud.textContent || '').replace(/\s+/g, ' ').trim(), breed: '' }); return; }
        var link = outer.querySelector('.market-office-table-row-horse-info a[href*="/market/trade/"]') || outer.querySelector('a[href*="/market/trade/"]');
        var tm = link && /\/market\/trade\/(\d+)/.exec(link.getAttribute('href') || '');
        if (!tm) return;
        var p = outer.querySelector('.market-office-table-row-horse-info p'), sexImg = outer.querySelector('img.sex');
        out.push({ el: outer, kind: kind, life: '', trade: tm[1], name: (link.textContent || '').replace(/\s+/g, ' ').trim(), breed: p && p.firstChild ? (p.firstChild.textContent || '').replace(/\s+/g, ' ').trim() : '',
          foal: !!outer.querySelector('.horse-row-image .container.foal, .horse-row-image-outer .foal') });
      });
    } else {
      deepQueryAll('.sales-table-row').forEach(function (r) {
        var a = r.querySelector('a.horse-name'), m = a && /\/market\/trade\/(\d+)/.exec(a.getAttribute('href') || '');
        if (!m) return;
        var br = r.querySelector('.horse-breed');
        out.push({ el: r, kind: kind, life: '', trade: m[1], name: (a.textContent || '').replace(/\s+/g, ' ').trim(), breed: br && br.firstChild ? (br.firstChild.textContent || '').replace(/\s+/g, ' ').trim() : '' });
      });
    }
    return out;
  }
  // A mare sold with her foal: the row only shows the pair's picture. The foal's horse number is on the sale page, so it is
  // read there once (when you press "Load the rest") and kept in this site's local storage, keyed by the sale number.
  var FOAL_KEY = 'hrTradeFoals';
  function lstFoalMap() { try { return JSON.parse(localStorage.getItem(FOAL_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function lstFoalLife(trade) { return (trade && lstFoalMap()[trade]) || ''; }
  function lstRememberFoal(trade, life) {
    if (!trade || !life) return;
    var m = lstFoalMap(); m[trade] = life;
    var keys = Object.keys(m); if (keys.length > 300) keys.slice(0, keys.length - 300).forEach(function (k) { delete m[k]; });
    try { localStorage.setItem(FOAL_KEY, JSON.stringify(m)); } catch (e) { /* storage full or blocked */ }
  }
  // the mare and the foal a sale page offers ("View horse" and "View foal" links)
  function lstTradeHorses(trade) {
    return fetch('/market/trade/' + trade, { credentials: 'include' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      html = html || '';
      var foal = /\/horses\/(\d{6,10})[^"'<>]*["'][^>]*>\s*View foal/i.exec(html);
      var mare = /\/horses\/(\d{6,10})[^"'<>]*["'][^>]*>\s*View horse/i.exec(html) || /\/horses\/(\d{6,10})/.exec(html);
      return { mare: mare ? mare[1] : '', foal: foal ? foal[1] : '' };
    }).catch(function () { return { mare: '', foal: '' }; });
  }
  // the bar down the left of a foal's box: blue colt/stallion, pink filly/mare, black gelding, grey when not known yet
  function lstSexColour(state, life) {
    var info = life && state.horseInfo && state.horseInfo[life], sx = String((info && info.sex) || '').toLowerCase();
    if (/gelding/.test(sx)) return '#1A1A1A';
    if (/stallion|colt|male/.test(sx) && !/fe/.test(sx)) return '#2F7BD0';
    if (/mare|filly|female/.test(sx)) return '#E0679A';
    return '#9A9A9A';
  }
  function lstLife(state, row) {
    if (row.life) return row.life;
    var t = state.marketTrades && state.marketTrades[row.trade];
    if (t) return t;
    var nm = /(?:^|\D)(\d{8})(?:\D|$)/.exec(row.name);
    if (nm && state.horseInfo && state.horseInfo[nm[1]]) return nm[1];
    var tries = [row.name, row.name.split(/\s*[/|]\s*/)[0], row.name.split(/\s+-\s+/)[0]], hits = [];
    var want = HRLib.breedKeyOf(row.breed);
    for (var i = 0; i < tries.length && hits.length !== 1; i++) {
      var n = normName(tries[i]);
      if (n.length < 3) continue;
      hits = Object.keys(state.horseInfo || {}).filter(function (l) { var inf = state.horseInfo[l]; return normName(inf.name) === n && (!row.breed || HRLib.breedKeyOf(inf.breed) === want); });
    }
    return hits.length === 1 ? hits[0] : '';
  }
  function lstFit(state, life) {
    var b = HRLib.herdBenefit(state, life), fs = HRLib.fitSummary(state, life), c = fs.counts || { total: 0, matched: 0, missing: [] };
    var judged = c.total > 0, good = b.verdict === 'helps' || b.verdict === 'maybe';
    if (b.verdict === 'unknown') return { st: '', head: 'Not enough of your herd of this breed saved to compare it with', frac: 1 };
    var frac = judged ? c.matched / c.total : 1, all = judged && c.matched === c.total;
    var st = good && all ? 'gold' : good ? 'lifts' : 'no';
    var head = st === 'gold' ? '\u2713 Would lift your herd and fits all ' + c.total + ' of your criteria' :
      good ? '\u2191 Would lift your herd; fits ' + c.matched + ' of ' + c.total + ' criteria' + (c.missing && c.missing.length ? ' (missing ' + c.missing.slice(0, 3).join(', ') + ')' : '') : '\u2717 Would not lift your herd';
    return { st: st, head: head, frac: frac };
  }
  function lstBox(state, row, life, me, label) {
    var info = state.horseInfo && state.horseInfo[life];
    var inner = document.createElement('div');
    inner.style.cssText = 'box-sizing:border-box;width:100%;max-width:100%;min-width:0;overflow:hidden;overflow-wrap:anywhere;margin:2px 0 6px;padding:6px 10px;border-radius:6px;background:#f3f1e8;font:12.5px/1.5 system-ui,sans-serif;color:#262A1E;';
    function line(parent) { var d = document.createElement('div'); d.style.cssText = 'margin:1px 0;'; parent.appendChild(d); return d; }
    if (!info || info.geneticPotential == null) {
      line(inner).textContent = 'HR Ledger: ' + (label ? 'the foal' : 'this horse') + ' is not in the ledger yet' + (row.trade && !life ? ' (its horse number is read from its sale page)' : '') + '. Use \u201cLoad the rest\u201d in the bar above, or open it once.';
      return inner;
    }
    if (me && String(info.ownerName || '').trim().toLowerCase() === me) { line(inner).textContent = 'HR Ledger: one of your own horses.'; return inner; }
    var fit = lstFit(state, life);
    var ri = null; try { ri = HRLib.marketRowInfo(state, life, {}); } catch (e) { ri = null; }
    if (fit.st) paintRow(inner, fit.st, fit.frac, false, !!(ri && ri.noConf));
    var l1 = line(inner);
    var head = document.createElement('strong'); head.textContent = (label ? label + (info.name ? ' (' + info.name + ')' : '') + ': ' : '') + fit.head; l1.appendChild(head);
    if (ri) {
      // the Market rows already carry these chips themselves
      (row.kind === 'market' ? [] : ri.chips).forEach(function (c) {
        var sp = document.createElement('span');
        sp.textContent = c.label + ' ' + c.text + (c.ok === true ? ' \u2713' : c.ok === false ? ' \u2717' : '');
        sp.style.cssText = 'display:inline-block;margin:0 0 0 6px;padding:0 6px;border-radius:9px;color:#fff;font-weight:600;background:' + (c.ok === true ? '#1E8449' : c.ok === false ? '#C0281E' : '#6E7260') + ';';
        l1.appendChild(sp);
      });
      inner.title = ri.hover;
    }
    var spec = null; try { spec = limitPillSpec(state, life); } catch (e) { spec = null; }
    if (spec) { var pill = limitPillEl(spec, life, false); pill.style.marginLeft = '8px'; l1.appendChild(pill); }
    // the best crosses with your own horses
    var l2 = line(inner), ideas = null;
    l2.style.cssText = 'margin:1px 0;display:flex;flex-wrap:wrap;gap:0 12px;min-width:0;';
    try { ideas = HRLib.pairIdeas(state, life, 3, { young: true }); } catch (e) { ideas = null; }
    var label = document.createElement('span'); label.style.cssText = 'font-weight:600;white-space:nowrap;';
    l2.appendChild(label);
    if (!ideas || ideas.error === 'unknown') { label.textContent = 'Crosses: not enough known about this horse yet.'; }
    else if (ideas.error === 'no-breed') { label.textContent = 'Crosses: your notes say not to breed this horse.'; }
    else if (!ideas.mine.length) { label.textContent = ideas.young ? 'Crosses once grown: not enough known about it yet to judge it as a future breeder (its genetic potential is needed).' : 'Crosses: no good partner found among your ' + ideas.kind + '.'; }
    else {
      label.textContent = (ideas.young ? 'Best crosses once grown, with your ' : 'Best crosses with your ') + ideas.kind + ':';
      ideas.mine.slice(0, 3).forEach(function (s, i) {
        var a = document.createElement('span');
        a.style.cssText = 'cursor:help;min-width:0;';
        var f = s.foal || {};
        a.textContent = (i + 1) + '. ' + s.name + ' (foal ' + (f.conf != null ? f.conf + ' conf, ' : '') + 'GP ' + f.gp + (s.coi ? ', COI ' + s.coi + '%' : '') + ')';
        a.title = (s.reasons || []).join('\n');
        l2.appendChild(a);
      });
    }
    return inner;
  }
  // Filters in the bar above the list (the same ones as the dashboard lists): clean pedigree, predicates, tested genes. A row is
  // hidden unless the ledger knows the horse and it matches, so "Load the rest" also fills in horses the filter cannot judge yet.
  var LST_FACET_KEY = 'hrLstFacet';
  function lstFacetBlank() { return { clean: '', pred: '', genes: [], match: 'all' }; }
  var lstFacet = (function () {
    try {
      var o = JSON.parse(sessionStorage.getItem(LST_FACET_KEY) || 'null');
      if (o && typeof o === 'object') return { clean: o.clean || '', pred: o.pred || '', genes: HRLib.facetGenes(o), match: o.match === 'any' ? 'any' : 'all' };
    } catch (e) { /* no storage */ }
    return lstFacetBlank();
  })();
  function lstFacetOn() { return HRLib.facetOn(lstFacet); }
  // after a change: remember it for this tab and draw again (the Market / Horses / Sales lists and the ranch page both listen)
  function lstFacetChanged() {
    try { if (lstFacetOn()) sessionStorage.setItem(LST_FACET_KEY, JSON.stringify(lstFacet)); else sessionStorage.removeItem(LST_FACET_KEY); } catch (e) { /* no storage */ }
    lstFacetListeners.forEach(function (fn) { fn(); });
  }
  // A horse the ledger does not know cannot be judged, so the filter never hides it: it gets a dashed amber outline instead.
  function lstRowUnknown(state, r) { var l = lstLife(state, r); return !l || !(state.horseInfo && state.horseInfo[l]); }
  function lstRowShown(state, r) {
    if (!lstFacetOn() || lstRowUnknown(state, r)) return true;
    try { return HRLib.facetMatch(state, lstLife(state, r), lstFacet); } catch (e) { return true; }
  }
  function lstMarkUnknown(el, on) {
    if (on) { el.style.outline = '3px dashed #C28A1E'; el.style.outlineOffset = '-3px'; el.setAttribute('data-hr-unk', '1'); }
    else if (el.getAttribute('data-hr-unk')) { el.style.outline = ''; el.style.outlineOffset = ''; el.removeAttribute('data-hr-unk'); }
  }
  // The filter controls, added to a bar (the Market / Horses / Sales bar and the ranch page's bar share them).
  // "Clean pedigrees: 112 of 142 horses · not clean: 30" for all the horses you keep, or '' when there is no limit list
  function lstCleanText(state) {
    var t = null; try { t = HRLib.cleanTotals(state); } catch (e) { t = null; }
    if (!t || !t.total) return '';
    if (!t.listed) return 'Clean pedigrees: add horses to your Horses to limit list (in the ledger) to count them';
    return 'Your ' + t.total + ' horses: ' + t.clean + ' clean pedigree' + (t.clean === 1 ? '' : 's') + ' · ' + t.dirty + ' not clean' + (t.partial ? ' (' + t.partial + ' of the clean ones not fully traced yet)' : '');
  }
  function lstFacetControls(bar, state) {
    var styleSel = 'padding:1px 4px;border-radius:5px;border:0;background:#fff;color:#262A1E;font:12.5px system-ui,sans-serif;max-width:200px;';
    function sel(cur, opts, title, onPick) {
      var el = document.createElement('select');
      el.title = title; el.style.cssText = styleSel;
      opts.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (o[2]) op.disabled = true; if (o[0] === cur) op.selected = true; el.appendChild(op); });
      el.addEventListener('change', function () { onPick(el.value); });
      return el;
    }
    var hasList = HRLib.limitList(state).length > 0, genes = [];
    try { genes = HRLib.geneFilterOptions(state); } catch (e) { genes = []; }
    var chosen = lstFacet.genes;
    function glabel(v) { var g = genes.find(function (x) { return x.value === v; }); return g ? g.label : v; }
    bar.appendChild(sel(lstFacet.clean, [['', 'Pedigree: any'], ['yes', 'Clean pedigree', !hasList], ['no', 'Not clean', !hasList]], hasList ? 'Clean = none of the horses on your Horses to limit list are in its pedigree' : 'Add horses to your Horses to limit list (in the ledger) to use this', function (v) { lstFacet.clean = v; lstFacetChanged(); }));
    bar.appendChild(sel(lstFacet.pred, [['', 'Predicate: any'], ['any', 'Has any predicate'], ['star', 'Star'], ['proven', 'Proven'], ['clinical', 'Clinical Approved'], ['otherpred', 'Any other predicate']], 'Predicates the horse has earned', function (v) { lstFacet.pred = v; lstFacetChanged(); }));
    bar.appendChild(sel('', [['', chosen.length ? '+ Add another gene\u2026' : 'Gene: any']].concat(genes.map(function (g) { return [g.value, g.label]; })), 'Pick a gene copy to filter by; pick more to combine them', function (v) {
      if (v && !chosen.some(function (c) { return c.gene === v; })) { lstFacet.genes = chosen.concat([{ gene: v, mode: 'has' }]); lstFacetChanged(); }
    }));
    chosen.forEach(function (c, i) {
      var chip = document.createElement('span');
      chip.style.cssText = 'display:inline-flex;gap:4px;align-items:center;padding:1px 6px;border-radius:9px;background:rgba(255,255,255,.18);';
      chip.appendChild(document.createTextNode(glabel(c.gene)));
      chip.appendChild(sel(c.mode || 'has', [['has', 'has at least one copy'], ['two', 'has two copies'], ['without', 'tested, does not have it'], ['untested', 'not tested for it']], 'What to look for', function (v) {
        lstFacet.genes = chosen.map(function (x, k) { return k === i ? { gene: x.gene, mode: v } : x; }); lstFacetChanged();
      }));
      var del = document.createElement('button'); del.type = 'button'; del.textContent = '\u2715'; del.title = 'Remove this gene from the filter';
      del.style.cssText = 'border:0;background:transparent;color:#fff;cursor:pointer;font:600 13px system-ui,sans-serif;padding:0 2px;';
      del.addEventListener('click', function () { lstFacet.genes = chosen.filter(function (x, k) { return k !== i; }); lstFacetChanged(); });
      chip.appendChild(del);
      bar.appendChild(chip);
    });
    if (chosen.length > 1) bar.appendChild(sel(lstFacet.match, [['all', 'must match all genes'], ['any', 'match any gene']], 'With several genes: a horse must have all of them, or just one', function (v) { lstFacet.match = v; lstFacetChanged(); }));
    if (lstFacetOn()) {
      var clr = document.createElement('button'); clr.type = 'button'; clr.textContent = 'Clear filters';
      clr.style.cssText = 'padding:2px 10px;border-radius:5px;border:0;background:#fff;color:#262A1E;font:600 12.5px system-ui,sans-serif;cursor:pointer;';
      clr.addEventListener('click', function () { lstFacet = lstFacetBlank(); lstFacetChanged(); });
      bar.appendChild(clr);
    }
  }
  lstFacetListeners.push(function () { lstSig = ''; lstRender(true); });
  function lstBar(rows, state) {
    var bar = document.getElementById(LST_BAR);
    var known = rows.filter(function (r) {
      var l = lstLife(state, r), i = l && state.horseInfo[l];
      if (!(i && i.geneticPotential != null)) return false;
      if (!r.foal) return true;
      var fl = lstFoalLife(r.trade), fi = fl && state.horseInfo[fl];
      return !!(fi && fi.geneticPotential != null);
    }).length;
    var first = rows[0] && rows[0].el;
    if (!first) return;
    if (!bar) {
      bar = document.createElement('div'); bar.id = LST_BAR;
      bar.style.cssText = 'margin:6px 0;padding:6px 10px;border-radius:6px;background:#46592C;color:#fff;font:13px/1.5 system-ui,sans-serif;display:flex;gap:10px;align-items:center;flex-wrap:wrap;';
      var tbl = first.closest('table');
      if (tbl) tbl.parentNode.insertBefore(bar, tbl); else first.parentNode.insertBefore(bar, first);
    }
    while (bar.firstChild) bar.removeChild(bar.firstChild);
    var t = document.createElement('span');
    t.textContent = 'HR Ledger \u2014 ' + known + ' of ' + rows.length + ' horses are in the ledger' + (lstJob.running ? ' \u00b7 loading ' + lstJob.done + ' of ' + lstJob.total + '\u2026' : '') + (lstJob.note ? ' \u00b7 ' + lstJob.note : '');
    bar.appendChild(t);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = 'padding:2px 10px;border-radius:5px;border:0;background:#fff;color:#262A1E;font:600 12.5px system-ui,sans-serif;cursor:pointer;';
    if (lstJob.running) { btn.textContent = 'Stop'; btn.addEventListener('click', function () { lstJob.stop = true; }); bar.appendChild(btn); }
    else if (known < rows.length) {
      btn.textContent = rows.length - known > 40 ? 'Load the next 25' : 'Load the rest';
      btn.title = 'Reads each horse’s page data, about one a second, from the top of the list';
      btn.addEventListener('click', function () { lstLoadRest(25); }); bar.appendChild(btn);
      if (rows.length - known > 40) {
        var all = document.createElement('button'); all.type = 'button'; all.textContent = 'Load all ' + (rows.length - known);
        all.title = 'About one horse a second; Stop ends it at any time';
        all.style.cssText = btn.style.cssText; all.addEventListener('click', function () { lstLoadRest(); }); bar.appendChild(all);
      }
    }
    if (lstCompactOn(state) && rows[0].kind !== 'market') {
      var lg = document.createElement('span'); lg.style.cssText = 'font-size:12px;opacity:.9;';
      lg.textContent = 'Row colour = how well the horse fits your criteria; pale = no conformation score known yet';
      bar.appendChild(lg);
    }
    lstFacetControls(bar, state);
    if (rows[0] && rows[0].kind === 'horses') {
      var ct = lstCleanText(state);
      if (ct) { var cs = document.createElement('span'); cs.textContent = ct; cs.style.cssText = 'font-weight:600;'; bar.appendChild(cs); }
    }
    if (lstFacetOn()) {
      var shown = rows.filter(function (r) { return lstRowShown(state, r); }).length, unk = rows.filter(function (r) { return lstRowUnknown(state, r); }).length;
      var c = document.createElement('span');
      c.textContent = 'Showing ' + shown + ' of ' + rows.length + (unk ? ' · ' + unk + ' not in the ledger yet have a dashed outline: they cannot be filtered' : '');
      bar.appendChild(c);
    }
  }
  // ---- compact lists (the default): the row itself is coloured by how well the horse fits your criteria, with one short line
  // in the row; nothing is added under it and the heavy work (the best crosses) is done only when you open a horse's details.
  // Green-gold = lifts your herd and fits the criteria, red = would not lift it; a pale colour = no conformation score known yet.
  function lstCompactOn(state) { return !(state.settings && state.settings.listCompact === false); }
  function lstShortHead(fit) {
    var m = /fits (\d+) of (\d+)/.exec(fit.head);
    if (fit.st === 'gold') return '\u2713 fits all ' + (/fits all (\d+)/.exec(fit.head) || [0, ''])[1] + ' criteria \u00b7 would lift your herd';
    if (fit.st === 'lifts') return '\u2191 fits ' + (m ? m[1] + ' of ' + m[2] : 'some') + ' criteria \u00b7 would lift your herd';
    return fit.st === 'no' ? '\u2717 would not lift your herd' : fit.head;
  }
  function lstChip(host, text, title) {
    var d = document.createElement('div');
    d.setAttribute(LST_BOX, '1'); d.className = 'hr-lst-chip';
    d.style.cssText = 'margin:2px 0 0;font:600 12px/1.4 system-ui,sans-serif;color:#46592C;display:flex;flex-wrap:wrap;gap:0 10px;align-items:center;';
    var t = document.createElement('span'); t.textContent = text; if (title) t.title = title; d.appendChild(t);
    host.appendChild(d);
    return d;
  }
  function lstCompactRow(state, r, me) {
    var life = lstLife(state, r), info = life && state.horseInfo && state.horseInfo[life], el = r.el;
    el.setAttribute('data-hr-cmp', '1');
    var rowShown = lstRowShown(state, r);
    lstMarkUnknown(el, lstFacetOn() && lstRowUnknown(state, r));
    if (!rowShown) { el.setAttribute('data-hr-hid', '1'); el.style.display = 'none'; }
    else if (el.getAttribute('data-hr-hid')) { el.removeAttribute('data-hr-hid'); el.style.display = ''; }
    if (r.kind === 'market') return; // the Market's own rows are already coloured and carry their chips
    var host = r.kind === 'horses' ? el.querySelector('td.horse-name-cell') : (el.querySelector('a.horse-name') || {}).parentNode;
    if (!host) return;
    if (!info || info.geneticPotential == null) { lstChip(host, 'not in the ledger yet', 'Use \u201cLoad\u201d in the bar above, or open the horse once.').firstChild.style.cssText = 'color:#8a8d7a;font-weight:500;'; return; }
    if (me && String(info.ownerName || '').trim().toLowerCase() === me) return;
    var fit = lstFit(state, life), meta = (state.horseMeta && state.horseMeta[life]) || {};
    var noConf = !(HRLib.bestConformation(meta).best > 0);
    if (fit.st) {
      paintRow(el, fit.st, fit.frac, false, noConf);
      if (fit.st === 'no') el.style.background = 'rgba(204,48,40,' + (noConf ? 0.12 : 0.28) + ')'; // a long list should not be a wall of red
      if (r.kind === 'horses') Array.prototype.forEach.call(el.children, function (td) { td.style.boxShadow = 'none'; td.style.background = 'transparent'; }); // the site's stripes would hide the colour
    }
    var chip = lstChip(host, lstShortHead(fit) + (noConf ? ' \u00b7 no conformation score yet' : ''), fit.head);
    var more = document.createElement('button');
    more.type = 'button'; more.textContent = 'Details \u25be';
    more.style.cssText = 'border:0;background:transparent;color:#46592C;text-decoration:underline;cursor:pointer;font:600 12px system-ui,sans-serif;padding:0;';
    more.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var open = el.nextElementSibling && el.nextElementSibling.hasAttribute('data-hr-more');
      if (open) { el.nextElementSibling.remove(); more.textContent = 'Details \u25be'; return; }
      HRStorage.peekState(function (st2) {
        var box = lstMakeBox(st2, r, lstLife(st2, r), me);
        box.setAttribute('data-hr-more', '1');
        el.parentNode.insertBefore(box, el.nextSibling);
        more.textContent = 'Details \u25b4';
      });
    });
    chip.appendChild(more);
  }
  function lstRenderCompact(rows, state) {
    var token = ++lstToken, me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
    deepQueryAll('[' + LST_BOX + '],[data-hr-more]').forEach(function (e) { e.remove(); });
    lstBar(rows, state);
    var i = 0;
    (function step() {
      if (token !== lstToken) return;
      var t0 = Date.now();
      while (i < rows.length && Date.now() - t0 < 12) { lstCompactRow(state, rows[i], me); i++; }
      if (i < rows.length) setTimeout(step, 0);
    })();
  }
  // the box under a row: its numbers against your criteria, the limit pill and the best crosses (made only when asked for)
  function lstMakeBox(state, r, life, me) {
    var inner = lstBox(state, r, life, me), box;
    if (r.kind === 'horses') { box = document.createElement('tr'); var td = document.createElement('td'); td.colSpan = 12; td.style.padding = '0 6px'; td.appendChild(inner); box.appendChild(td); }
    else if (r.kind === 'market') { box = document.createElement('div'); box.style.cssText = 'clear:both;box-sizing:border-box;width:100%;max-width:100%;min-width:0;overflow:hidden;padding:0 6px;'; box.appendChild(inner); }
    else { box = document.createElement('div'); box.className = 'row'; var col = document.createElement('div'); col.className = 'col-12'; col.appendChild(inner); box.appendChild(col); }
    return box;
  }
  function lstRender(force) {
    var kind = lstKind();
    if (!kind) return;
    var rows = lstRows(kind);
    if (!rows.length) return;
    HRStorage.peekState(function (state) {
      if (lstCompactOn(state)) {
        var csig = ['c', rows.map(function (r) { return r.life || r.trade; }).join(','), Object.keys(state.horseInfo || {}).length, Object.keys(state.marketTrades || {}).length, HRLib.limitList(state).length, JSON.stringify(lstFacet), lstJob.running ? lstJob.done : 'idle'].join('#');
        var cdrawn = rows[0].el.hasAttribute('data-hr-cmp') && rows[rows.length - 1].el.hasAttribute('data-hr-cmp');
        if (!force && csig === lstSig && cdrawn && document.getElementById(LST_BAR)) return;
        lstSig = csig;
        lstRenderCompact(rows, state);
        return;
      }
      var sig = [rows.map(function (r) { return r.life || r.trade; }).join(','), Object.keys(state.horseInfo || {}).length, Object.keys(state.marketTrades || {}).length, HRLib.limitList(state).length, JSON.stringify(lstFacet), Object.keys(lstFoalMap()).length, lstJob.running ? lstJob.done : 'idle'].join('#');
      var firstNext = rows[0].el.nextElementSibling, lastNext = rows[rows.length - 1].el.nextElementSibling;
      var drawn = !!(firstNext && firstNext.hasAttribute(LST_BOX) && lastNext && lastNext.hasAttribute(LST_BOX));
      if (!force && sig === lstSig && drawn && document.getElementById(LST_BAR)) return;
      lstSig = sig;
      var token = ++lstToken, me = String((state.settings && state.settings.myUsername) || '').trim().toLowerCase();
      // clear every box from an earlier draw (the site may have redrawn its rows, leaving boxes behind)
      deepQueryAll('[' + LST_BOX + ']').forEach(function (e) { e.remove(); });
      lstBar(rows, state);
      var i = 0;
      (function step() {
        if (token !== lstToken) return;
        for (var n = 0; n < 5 && i < rows.length; n++, i++) {
          var r = rows[i], life = lstLife(state, r);
          var inner = lstBox(state, r, life, me), box;
          if (r.kind === 'horses') {
            box = document.createElement('tr'); var td = document.createElement('td'); td.colSpan = 12; td.style.padding = '0 6px'; td.appendChild(inner); box.appendChild(td);
          } else if (r.kind === 'market') {
            box = document.createElement('div'); box.style.cssText = 'clear:both;box-sizing:border-box;width:100%;max-width:100%;min-width:0;overflow:hidden;padding:0 6px;'; box.appendChild(inner);
          } else {
            box = document.createElement('div'); box.className = 'row'; var col = document.createElement('div'); col.className = 'col-12'; col.appendChild(inner); box.appendChild(col);
          }
          box.setAttribute(LST_BOX, '1');
          r.el.parentNode.insertBefore(box, r.el.nextSibling);
          var rowShown = lstRowShown(state, r);
          lstMarkUnknown(r.el, lstFacetOn() && lstRowUnknown(state, r));
          if (!rowShown) { r.el.setAttribute('data-hr-hid', '1'); r.el.style.display = 'none'; box.style.display = 'none'; }
          else if (r.el.getAttribute('data-hr-hid')) { r.el.removeAttribute('data-hr-hid'); r.el.style.display = ''; }
          if (r.foal && r.kind === 'market') {
            var fl = lstFoalLife(r.trade), fin = document.createElement('div'), fbox = document.createElement('div');
            if (fl) fin = lstBox(state, r, fl, me, 'Foal');
            else {
              fin.style.cssText = 'box-sizing:border-box;width:100%;max-width:100%;overflow:hidden;margin:2px 0 6px;padding:6px 10px;border-radius:6px;background:#f3f1e8;font:12.5px/1.5 system-ui,sans-serif;color:#262A1E;';
              fin.textContent = 'HR Ledger: sold with her foal. Use “Load the rest” in the bar above to read the foal’s details.';
            }
            fin.style.borderLeft = '7px solid ' + lstSexColour(state, fl);
            fin.style.marginLeft = '18px';
            fin.style.width = 'calc(100% - 18px)';
            fbox.style.cssText = 'clear:both;box-sizing:border-box;width:100%;max-width:100%;min-width:0;overflow:hidden;padding:0 6px;';
            fbox.appendChild(fin); fbox.setAttribute(LST_BOX, '1');
            if (!rowShown) fbox.style.display = 'none';
            box.parentNode.insertBefore(fbox, box.nextSibling);
          }
        }
        if (i < rows.length) setTimeout(step, 0);
      })();
    });
  }
  function lstFetchInfo(id) {
    return Promise.all([
      fetchHorseJson('/api/player/horse/' + id).catch(function () { return null; }),
      fetchHorseJson('/api/player/horse/' + id + '/passport').catch(function () { return null; })
    ]).then(function (res) {
      var info = safeExtract(function () { return buildHorseInfoFromApi(id, res[0], res[1]); }, null);
      if (info) mergeHorseInfo(info);
      return !!info;
    });
  }
  function lstLoadRest(limit) {
    if (lstJob.running) return;
    var kind = lstKind();
    if (!kind) return;
    HRStorage.getState(function (state) {
      var rows = lstRows(kind), todo = [];
      rows.forEach(function (r) {
        var l = lstLife(state, r), i = l && state.horseInfo[l];
        var fl = r.foal ? lstFoalLife(r.trade) : '', fi = fl && state.horseInfo[fl];
        var needMare = !i || i.geneticPotential == null, needFoal = !!r.foal && (!fl || !fi || fi.geneticPotential == null);
        if (needMare || needFoal) todo.push({ life: l, trade: r.trade, foal: !!r.foal, foalLife: fl, needMare: needMare, needFoal: needFoal });
      });
      todo = todo.slice(0, Math.min(Number(limit) || 200, 200));
      if (!todo.length) return;
      lstJob = { running: true, stop: false, done: 0, total: todo.length, note: '' };
      lstSig = ''; lstRender(true);
      var path = location.pathname, idx = 0;
      function finish(note) { lstJob.running = false; lstJob.note = note || ''; lstSig = ''; setTimeout(function () { lstRender(true); }, 600); }
      (function next() {
        if (lstJob.stop || location.pathname !== path || !storageAlive()) { finish(lstJob.stop ? 'stopped' : ''); return; }
        if (idx >= todo.length) { finish('done'); return; }
        var t = todo[idx++];
        // the sale page gives the mare's number, and the foal's when she is sold with one
        var getLives = (t.life && !(t.foal && !t.foalLife)) ? Promise.resolve({ mare: t.life, foal: t.foalLife }) : lstTradeHorses(t.trade).then(function (h) {
          if (h.mare && t.trade) rememberTrade(t.trade, h.mare);
          if (h.foal) lstRememberFoal(t.trade, h.foal);
          return { mare: t.life || h.mare, foal: h.foal || t.foalLife };
        });
        getLives.then(function (h) {
          return (h.mare && t.needMare ? lstFetchInfo(h.mare) : Promise.resolve(false)).then(function () {
            return h.foal && t.needFoal ? lstFetchInfo(h.foal) : false;
          });
        }).then(function () {
          lstJob.done++;
          if (lstJob.done % 4 === 0) { lstSig = ''; setTimeout(function () { lstRender(true); }, 500); }
          setTimeout(next, 1000);
        });
      })();
    });
  }

  // ---- too much of one horse in your herd's pedigrees: a short note when it first shows (or the list changes) ----
  var overuseTimer = null;
  function scheduleOveruse() {
    clearTimeout(overuseTimer);
    overuseTimer = setTimeout(function () {
      if (!storageAlive()) return;
      HRStorage.peekState(function (state) {
        var ov = null; try { ov = HRLib.herdOveruse(state); } catch (e) { ov = null; }
        if (!ov || !ov.rows.length) return;
        var sig = ov.rows.map(function (r) { return r.life; }).join(',');
        var seen = ''; try { seen = localStorage.getItem('hrOveruseSig') || ''; } catch (e) { seen = ''; }
        if (seen === sig) return;
        try { localStorage.setItem('hrOveruseSig', sig); } catch (e) { /* storage blocked */ }
        var top = ov.rows[0];
        showToast('HR Ledger: your herd leans on ' + top.name + ' (in ' + top.carriers + ' of ' + ov.counted + ' horses)' + (ov.rows.length > 1 ? ' and ' + (ov.rows.length - 1) + ' more' : '') + ' — see the dashboard.');
      });
    }, 5000);
  }

  function onPageReady() {
    scheduleFit();
    scheduleMarket();
    scheduleRanch();
    scheduleStudCache();
    schedulePictureRefresh();
    scheduleBidScan();
    scheduleSales();
    checkPendingRetire();
    scrapeTradePage();
    var refTrade = parseHorseIdFromUrl() && /\/market\/trade\/(\d+)/.exec(document.referrer || '');
    if (refTrade) rememberTrade(refTrade[1], parseHorseIdFromUrl());
    injectLedgerButton();
    injectLimitPill();
    decoratePedigree();
    lstRender();
    scheduleOveruse();
    healOwnedStubs();
    scrapeHealth();
    scrapeConfoStats();
    scrapeConformationTraits();
    watchForContent();
    fetchAndMergeHorseInfo();
    scrapeAndMergeAgeText();
    sweepAndPersistStaleFailures();
  }

  // ---------- bank: keep every row and the balance, read the Riding School timer, remind when a chore is due ----------
  // Reads only what the page shows. Nothing here presses a game button or moves money.
  var bankSeen = '', bankButtonBusy = false, bankButtonNote = '', ridingSince = 0, bankTicks = 0;
  function headerText() { var h = deepQuery('header'); return h ? (h.innerText || h.textContent || '') : ''; }
  function bankRowsIn(doc) {
    var out = [];
    doc.querySelectorAll('tr.bank-table').forEach(function (row) {
      var cells = row.querySelectorAll('td');
      if (cells.length < 4) return;
      out.push({ type: cleanText(cells[0]), amount: cleanText(cells[1]), currency: currencyFromCell(cells[1]), desc: cleanText(cells[2]), when: cleanText(cells[3]) });
    });
    return out;
  }
  function saveBank(rows, balance, done) {
    var now = Date.now(), header = headerText(), offset = HRLib.bankOffset(header, now);
    HRStorage.getState(function (state) {
      var off = offset != null ? offset : state.bank && state.bank.now && state.bank.now.offset;
      var added = HRLib.bankMerge(state, rows, now, off), changed = !!added;
      if (balance) {
        var next = Object.assign({}, balance), old = state.bank.now || {};
        // the header lists HRC, DP, FT and WT before the game's clock; only trusted when its HRC matches the balance
        var nums = (header.split(/HR Time/)[0].match(/\d{1,3}(?:[ \u00a0]\d{3})+|\b\d+\b/g) || []).slice(-4).map(HRLib.bankNumber);
        if (nums.length === 4 && nums[0] === next.balance) next.other = { DP: nums[1], FT: nums[2], WT: nums[3] };
        else if (old.other) next.other = old.other;
        next.offset = off != null ? off : 60;
        var same = ['balance', 'savings', 'rate', 'offset'].every(function (k) { return old[k] === next[k]; }) && JSON.stringify(old.other) === JSON.stringify(next.other);
        if (!same || now - (old.capturedAt || 0) > 3600000) { next.capturedAt = now; state.bank.now = next; changed = true; }
      }
      if (changed) HRStorage.setState(state, function () { if (done) done(added); });
      else if (done) done(0);
    });
  }
  function captureBankPage() {
    var rows = bankRowsIn(document);
    if (!rows.length) return;
    var main = document.querySelector('main') || document.body;
    var balance = HRLib.bankParseBalance(main.innerText || '');
    var sig = location.href + '|' + rows.length + '|' + JSON.stringify(rows[0]) + '|' + JSON.stringify(balance);
    if (sig === bankSeen) return;
    bankSeen = sig;
    saveBank(rows, balance);
  }
  // The bank lists ten pages. This reads them one after another, only when you press the button.
  async function readAllBankPages(button) {
    if (bankButtonBusy) return;
    bankButtonBusy = true;
    var all = [], failed = false;
    try {
      for (var page = 1; page <= 10; page++) {
        bankButtonNote = button.textContent = 'Reading page ' + page + ' of 10\u2026';
        var res = await fetch('/bank?page=' + page, { credentials: 'same-origin' });
        if (!res.ok) { failed = true; break; }
        var rows = bankRowsIn(new DOMParser().parseFromString(await res.text(), 'text/html'));
        if (!rows.length) break;
        all = all.concat(rows);
        await new Promise(function (r) { setTimeout(r, 700); });
      }
    } catch (e) { failed = true; console.warn('HR Ledger: bank pages', e); }
    saveBank(all, null, function (added) {
      bankButtonNote = (failed ? 'Stopped early. ' : '') + added + ' new transaction' + (added === 1 ? '' : 's') + ' saved to your Ledger bank';
      var b = document.getElementById('hrl-bank-all');
      if (b) b.textContent = bankButtonNote;
      bankButtonBusy = false;
    });
    if (!all.length) { bankButtonBusy = false; bankButtonNote = button.textContent = 'Could not read the bank pages'; }
  }
  function injectBankButton() {
    var row = document.querySelector('tr.bank-table');
    if (!row || document.getElementById('hrl-bank-all')) return;
    var table = row.closest('table');
    if (!table || !table.parentNode) return;
    var b = document.createElement('button');
    b.id = 'hrl-bank-all';
    b.type = 'button';
    b.textContent = bankButtonNote || 'Save all 10 pages to the Ledger bank';
    b.style.cssText = 'display:block;margin:0 0 8px auto;background:#46592C;color:#fff;border:0;border-radius:999px;padding:7px 14px;font:600 13px system-ui,sans-serif;cursor:pointer';
    b.addEventListener('click', function () { readAllBankPages(b); });
    table.parentNode.insertBefore(b, table);
  }
  function captureRidingSchool() {
    var timer = deepQuery('.timer_jobs'), now = Date.now(), readyAt = null;
    var m = timer && /(\d{1,3}):(\d{2}):(\d{2})/.exec(timer.textContent || '');
    if (m) readyAt = now + ((+m[1]) * 3600 + (+m[2]) * 60 + (+m[3])) * 1000;
    else {
      // no countdown: ready, but only once the page has had time to draw its chores
      if (!ridingSince) ridingSince = now;
      var main = document.querySelector('main');
      if (now - ridingSince < 5000 || !main || !/Tasks[\s\S]*\bWork\b/.test(main.innerText || '')) return;
      readyAt = now;
    }
    HRStorage.getState(function (state) {
      var bank = state.bank = Object.assign({ tx: {} }, state.bank), old = bank.rs;
      // ready already known, or the same countdown as before
      if (old && (m ? Math.abs(old.readyAt - readyAt) < 90000 : old.readyAt <= now)) return;
      bank.rs = { readyAt: readyAt, capturedAt: now };
      HRStorage.setState(state);
    });
  }
  function showReminderBanner() {
    HRStorage.peekState(function (state) {
      var old = document.getElementById('hrl-reminders');
      var now = Date.now(), settings = HRLib.bankReminders(state);
      var due = settings.banner ? HRLib.remindersDue(state, now) : [];
      if (/^\/ridingschool/.test(location.pathname)) due = due.filter(function (r) { return r.id !== 'riding'; });
      chrome.storage.local.get({ hrBankDismiss: {} }, function (res) {
        var gone = (res && res.hrBankDismiss) || {}, today = HRLib.bankDay(now, state.bank && state.bank.now && state.bank.now.offset);
        function mark(r) { return r.readyAt ? String(r.readyAt) : today; }
        due = due.filter(function (r) { return gone[r.id] !== mark(r); });
        var sig = due.map(function (r) { return r.id + mark(r); }).join(',');
        old = document.getElementById('hrl-reminders');
        if (old && old.getAttribute('data-sig') === sig) return;
        if (old) old.remove();
        if (!due.length) return;
        var box = document.createElement('div');
        box.id = 'hrl-reminders';
        box.setAttribute('data-sig', sig);
        box.setAttribute('role', 'status');
        box.style.cssText = 'position:fixed;right:16px;top:62px;z-index:2147482990;max-width:min(320px,calc(100vw - 32px));background:#fff;color:#262A1E;border:1px solid #C7C0A4;border-left:4px solid #D97706;border-radius:10px;padding:8px 12px;font:13px/1.5 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)';
        due.forEach(function (r) {
          var line = document.createElement('div'), a = document.createElement(r.url ? 'a' : 'span'), x = document.createElement('button');
          line.style.cssText = 'display:flex;gap:10px;align-items:center;justify-content:space-between';
          a.textContent = r.name + ' is due';
          if (r.url && HRLib.safeUrl(r.url)) { a.href = r.url; a.style.cssText = 'color:#46592C;font-weight:600'; }
          x.type = 'button';
          x.textContent = '\u00d7';
          x.title = 'Hide this reminder until next time';
          x.style.cssText = 'border:0;background:transparent;color:#6E7260;font-size:18px;cursor:pointer;padding:0 2px';
          x.addEventListener('click', function () {
            gone[r.id] = mark(r);
            line.remove();
            if (!box.children.length) box.remove();
            chrome.storage.local.set({ hrBankDismiss: gone });
          });
          line.appendChild(a);
          line.appendChild(x);
          box.appendChild(line);
        });
        document.body.appendChild(box);
      });
    });
  }
  // ---------- foal calendar: the time each foal is due, in the player's own time ----------
  function annotateFoalCalendar() {
    if (!/^\/foal-calendar\/?$/.test(location.pathname)) return;
    var found = {};
    deepQueryAll('.foal-calendar-table tr').forEach(function (row) {
      var covered = row.querySelector('.subtitle');
      var body = Array.prototype.slice.call(row.querySelectorAll('.info-body')).find(function (b) { return /\bDue\s+(on|today|tomorrow)\b/i.test(b.textContent || ''); });
      if (!covered || !body) return;
      var at = HRLib.foalTimeFromCalendar(covered.textContent, body.textContent);
      if (!at) return;
      var mare = Array.prototype.slice.call(row.querySelectorAll('a[href]')).map(function (a) { return /\/horses\/(\d+)/.exec(a.getAttribute('href')); }).filter(Boolean)[0];
      if (mare) found[mare[1]] = at;
      if (body.querySelector('.hr-ledger-foal-time')) return;
      if (!document.getElementById('hr-ledger-foal-style')) {
        var style = document.createElement('style');
        style.id = 'hr-ledger-foal-style';
        // HR Tools writes the same time itself: then only theirs shows
        style.textContent = '.hr-ledger-foal-time{display:block;flex-basis:100%;font-size:.85em;font-weight:600;opacity:.8}.hrtk-has-foaling-time .hr-ledger-foal-time{display:none}';
        document.head.appendChild(style);
      }
      var line = document.createElement('span');
      line.className = 'hr-ledger-foal-time';
      line.textContent = 'Foals ' + HRLib.foalTimeText(at);
      body.style.flexWrap = 'wrap';
      body.appendChild(line);
    });
    var lives = Object.keys(found), sig = lives.map(function (l) { return l + ':' + found[l]; }).join(',');
    if (!lives.length || sig === foalCalendarSaved) return;
    foalCalendarSaved = sig;
    HRStorage.getState(function (state) {
      var times = state.foalTimes || {}, changed = false;
      lives.forEach(function (l) {
        if (times[l] && times[l].at === found[l]) return;
        times[l] = { at: found[l] };
        changed = true;
      });
      if (!changed) return;
      state.foalTimes = times;
      HRStorage.setState(state);
    });
  }
  var foalCalendarSaved = '';

  function bankTick() {
    if (/^\/bank\b/.test(location.pathname)) { captureBankPage(); injectBankButton(); }
    if (/^\/ridingschool\b/.test(location.pathname)) captureRidingSchool(); else ridingSince = 0;
    if (bankTicks++ % 15 === 1) showReminderBanner();
  }

  onPageReady();

  var lastHref = location.href;
  var tickTimer = setInterval(function () {
    // after the extension is reloaded or updated this old copy of the script is orphaned: stop quietly
    if (!storageAlive()) {
      clearInterval(tickTimer);
      // the extension was updated: say so on the button, which then reloads the page
      var dead = deepQuery('#' + LEDGER_PILL_ID); if (dead) { var tn = dead.lastChild; if (tn && tn.nodeType === 3) tn.textContent = 'Ledger updated — click to reload'; }
      return;
    }
    injectLedgerButton(); // put it back if the site's own scripts removed it
    annotateFoalCalendar();
    injectLimitPill();
    decoratePedigree();
    lstRender();
    marketRecheck();
    scrapeFoalsTab();
    scrapeStatusPills();
    scrapeCoveredPanel();
    scrapeStudTerms();
    scrapeMyStuds();
    annotateBreedDropdown();
    addBreedParentLinks();
    breedPage();
    scrapeShowResults();
    paintShowResults();
    paintCompetitionResults();
    paintCompetitionStatsRows();
    paintConfHeader();
    paintMarketEndTimes();
    injectShortcuts();
    watchShowEntryCare();
    watchTypeahead();
    watchBackgrounds();
    annotateShowEntry();
    scrapeCompetitionResults();
    scrapeCompetitionStats();
    scrapePrizeNotifications();
    injectPresetPickers();
    injectShowSummary();
    scrapeAgeFromProfile();
    bankTick();
    if (location.href !== lastHref) {
      lastHref = location.href;
      onPageReady();
    }
  }, 1000);
})();
