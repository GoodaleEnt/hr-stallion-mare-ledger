// Hands horse details to the HR Breeding Partners tool, if the player has it, so they need no backup file.
// Only when that tool asks, and only horse details and private stud fees: no earnings, purchase prices, notes or breeding records.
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
  document.dispatchEvent(new CustomEvent('hrbp-ledger-ready'));
})();
