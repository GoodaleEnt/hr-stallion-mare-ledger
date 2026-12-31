// Hands horse details to the HR Breeding Partners tool, if the player has it, so they need no backup file.
// Only when that tool asks, and only horse details, private stud fees and how partner horses fit your goals: no earnings, purchase prices, notes or breeding records.
// It goes through the page itself (the two are separate extensions), so it stays in this browser.
(function () {
  'use strict';
  var INFO = ['name', 'sex', 'breed', 'ownerName', 'ownerUrl', 'geneticPotential', 'conformation', 'confTraits',
    'geneStats', 'testedColours', 'health', 'fertility', 'coi', 'ageMonths', 'pedigreeTree', 'capturedAt'];
  var META = ['confScores', 'confBest', 'status', 'genes'];

  function pick(from, keys) {
    var out = {};
    keys.forEach(function (k) { if (from && from[k] !== undefined) out[k] = from[k]; });
    return out;
  }
  function send() {
    HRStorage.getState(function (state) {
      var info = {}, meta = {};
      Object.keys(state.horseInfo || {}).forEach(function (life) {
        info[life] = pick(state.horseInfo[life], INFO);
        meta[life] = pick((state.horseMeta || {})[life], META);
        // the private stud fee only, so partners can be told it
        var terms = ((state.horseMeta || {})[life] || {}).studTerms;
        if (terms && terms.private) meta[life].studTerms = { private: terms.private };
      });
      var detail = JSON.stringify({ username: (state.settings || {}).myUsername || '', horseInfo: info, horseMeta: meta });
      document.dispatchEvent(new CustomEvent('hrbp-ledger-data', { detail: detail }));
    });
  }
  document.addEventListener('hrbp-ledger-request', send);

  // How partner horses fit your goals. Only the answer goes back, not your goals.
  document.addEventListener('hrbp-fit-request', function (e) {
    var horses;
    try { horses = JSON.parse(e.detail).horses || []; } catch (err) { return; }
    HRStorage.getState(function (state) {
      var fits = {};
      horses.forEach(function (x) { fits[x.life] = HRLib.partnerFit(state, x); });
      document.dispatchEvent(new CustomEvent('hrbp-fit-reply', { detail: JSON.stringify({ goals: HRLib.anyGoals(state), fits: fits }) }));
    });
  });

  // "Try in Foal Calculator" in that tool: open the calculator with the pair picked
  document.addEventListener('hrbp-calc-request', function (e) {
    var ask;
    try { ask = JSON.parse(e.detail); } catch (err) { return; }
    var mare = String(ask.mare || '').replace(/[^0-9]/g, ''), stallion = String(ask.stallion || '').replace(/[^0-9]/g, '');
    // answered at once; the ledger is not loaded here first, and the calculator says if it lacks a horse
    document.dispatchEvent(new CustomEvent('hrbp-calc-reply', { detail: JSON.stringify({ missing: [] }) }));
    if (window.HRMobileOverlay && window.HRLedgerOpenCalc) {
      // pick first, then show: the hidden ledger then draws the calculator only, not the page you were last on as well
      var start = performance.now();
      window.HRLedgerOpenCalc(mare, stallion);
      window.HRMobileOverlay.show();
      var drawn = performance.now();
      // the frame after the drawing is when it appears on screen
      requestAnimationFrame(function () {
        setTimeout(function () { if (window.HRLedgerShowTime) window.HRLedgerShowTime(drawn - start, performance.now() - drawn); }, 0);
      });
    } else {
      chrome.runtime.sendMessage({ type: 'HR_OPEN_CALC', mare: mare, stallion: stallion });
    }
  });
  document.dispatchEvent(new CustomEvent('hrbp-ledger-ready'));
})();
