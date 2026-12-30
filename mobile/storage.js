// Mobile (userscript) drop-in replacement for storage.js — same HRStorage
// interface, backed by GM.getValue/GM.setValue instead of chrome.storage.local,
// so content.js and dashboard.js (both loaded via @require, unmodified) don't
// need to know the difference.
(function (global) {
  'use strict';

  function defaultState() {
    return { stallions: [], breedings: {}, horseInfo: {}, horseMeta: {}, settings: { autoDeleteRetired: false, myUsername: '' } };
  }

  // content.js fires several independent read-modify-write cycles at once
  // (passport merge, diagnostics note, stale-covering sweep, image attach...).
  // Each used to read its own copy of the ledger straight from storage, so a
  // slow writer could silently overwrite a faster one's changes — the horse
  // was reported "added" and then vanished. getState() callbacks now run one
  // at a time, in call order, against the newest state this context has
  // written (kept in `cache` for a short burst, then re-read from storage so
  // writes made by another context — the dashboard, another tab — are picked up).
  var CACHE_MS = 2000;
  var cache = null, cacheAt = 0, gate = Promise.resolve();
  function clone(o) { return typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)); }
  function readFromStorage() {
    return GM.getValue('hrLedger', defaultState()).then(normalize);
  }
  function normalize(state) {
    state = state || defaultState();
    if (!state.breedings) state.breedings = {};
    if (!state.horseInfo) state.horseInfo = {};
    if (!state.horseMeta) state.horseMeta = {};
    if (!state.settings) state.settings = { autoDeleteRetired: false, myUsername: '' };
    if (state.settings.myUsername == null) state.settings.myUsername = '';
    // A ledger brought over from the extension can say a picture is saved when this build has none (the extension keeps
    // them apart, and restoring drops them). Mark those, so they are fetched again.
    Object.keys(state.horseInfo).forEach(function (l) {
      var info = state.horseInfo[l];
      if (info && info.imageStored && !info.imageUrl) info.imageLost = true;
    });
    return state;
  }
  function getState(cb) {
    gate = gate.then(function () {
      if (cache && Date.now() - cacheAt < CACHE_MS) return cache;
      return readFromStorage().then(function (s) { cache = s; cacheAt = Date.now(); return s; });
    }).then(function (s) {
      try { cb(clone(s)); } catch (e) { console.error('HR Ledger:', e); }
    }).catch(function (e) { console.error('HR Ledger storage error:', e); });
  }

  // Like getState, but hands over the shared copy instead of cloning the whole ledger. For code that only READS: it
  // must not change the object it is given.
  function peekState(cb) {
    gate = gate.then(function () {
      if (cache && Date.now() - cacheAt < CACHE_MS) return cache;
      return readFromStorage().then(function (s) { cache = s; cacheAt = Date.now(); return s; });
    }).then(function (s) {
      try { if (global.HRLib && HRLib.markStable) HRLib.markStable(s); cb(s); } catch (e) { console.error('HR Ledger:', e); }
    }).catch(function (e) { console.error('HR Ledger storage error:', e); });
  }

  // A save made in another tab: forget the shared copy at once, and tell this tab's ledger, so it does not put its older
  // copy back over it. (Not every userscript manager offers this; without it the copy is re-read after CACHE_MS.)
  var watch = (typeof GM !== 'undefined' && GM.addValueChangeListener) ? GM.addValueChangeListener.bind(GM)
    : (typeof GM_addValueChangeListener === 'function' ? GM_addValueChangeListener : null);
  if (watch) watch('hrLedger', function (key, oldValue, newValue, remote) {
    if (!remote || !newValue) return;
    cache = null;
    var onChanged = window.chrome && window.chrome.storage && window.chrome.storage.onChanged;
    if (onChanged && onChanged._listeners) {
      var fresh = normalize(clone(newValue));
      onChanged._listeners.forEach(function (fn) { fn({ hrLedger: { newValue: fresh } }, 'local'); });
    }
  });

  // Pictures are links kept in the ledger itself. Only older desktop versions saved copies apart from it, so there is
  // nothing to move or read back here.
  function extractImages(state) { return { items: {}, stripped: state }; }
  function applyImages(state) { return state; }
  function hydrateImages(cb) { if (cb) cb(0); }
  function migrateImages(cb) { if (cb) cb(0); }
  function noteImageChange() { return false; }

  // dashboard.js listens via chrome.storage.onChanged for live refresh (e.g.
  // content.js scraping new data while the dashboard overlay is open) — the
  // scaffold's chrome shim turns that into a real pub-sub instead of a
  // no-op specifically so this can notify it, matching what
  // chrome.storage.local.set would do for real in the extension.
  function setState(state, cb) {
    cache = clone(state);
    cacheAt = Date.now();
    GM.setValue('hrLedger', state).then(function () {
      var onChanged = window.chrome && window.chrome.storage && window.chrome.storage.onChanged;
      if (onChanged && onChanged._listeners) {
        onChanged._listeners.forEach(function (fn) { fn({ hrLedger: { newValue: state } }, 'local'); });
      }
      if (cb) cb();
    });
  }

  function allBreedingsFlat(state) {
    var out = [];
    state.stallions.forEach(function (s) {
      (state.breedings[s.id] || []).forEach(function (b) {
        out.push(Object.assign({}, b, { stallionId: s.id, stallionName: s.name, stallionLifeNumber: s.lifeNumber }));
      });
    });
    return out;
  }

  function upsertStallionByMatch(state, partial) {
    var matchId = HRLib.findStallionMatch(state.stallions, { stallionName: partial.name, stallionLifeNumber: partial.lifeNumber });
    if (matchId) return { id: matchId, created: false };
    var id = HRLib.uid();
    state.stallions.push(Object.assign({ id: id, createdAt: Date.now(), status: 'Active' }, partial));
    state.breedings[id] = [];
    return { id: id, created: true };
  }

  function upsertBreeding(state, stallionId, rowData) {
    if (!state.breedings[stallionId]) state.breedings[stallionId] = [];
    var list = state.breedings[stallionId];
    var key = HRLib.breedingMatchKey(rowData);
    var existing = list.find(function (b) { return HRLib.breedingMatchKey(b) === key; });
    if (existing) {
      Object.assign(existing, rowData);
      return 'updated';
    }
    list.push(Object.assign({ id: HRLib.uid(), createdAt: Date.now() }, rowData));
    return 'added';
  }

  function upsertHorseInfo(state, lifeNumber, data) {
    if (!lifeNumber) return;
    state.horseInfo[lifeNumber] = Object.assign({}, state.horseInfo[lifeNumber], data, { capturedAt: Date.now() });
  }

  global.HRStorage = {
    defaultState: defaultState,
    getState: getState,
    peekState: peekState,
    extractImages: extractImages,
    applyImages: applyImages,
    hydrateImages: hydrateImages,
    migrateImages: migrateImages,
    noteImageChange: noteImageChange,
    setState: setState,
    allBreedingsFlat: allBreedingsFlat,
    upsertStallionByMatch: upsertStallionByMatch,
    upsertBreeding: upsertBreeding,
    upsertHorseInfo: upsertHorseInfo
  };
})(typeof window !== 'undefined' ? window : this);
