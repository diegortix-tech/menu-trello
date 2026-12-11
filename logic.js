/* Lógica pura del menú (sin Trello): fechas, rotación y lista de compras. */
(function (root) {
  var CATS = ["Carne", "Pollo", "Pescado", "Vegetariano", "Pasta", "Legumbres", "Sopa", "Otro"];
  var DAYN = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  var MON = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DEFAULT_CFG = { days: [0, 1, 2, 3, 4, 5, 6], avoid: 2, maxCat: 2, quick: true };

  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function dayNum(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  function weekLabel(d) {
    var e = addDays(d, 6);
    return d.getMonth() === e.getMonth() ? d.getDate() + "–" + e.getDate() + " " + MON[d.getMonth()]
      : d.getDate() + " " + MON[d.getMonth()] + " – " + e.getDate() + " " + MON[e.getMonth()];
  }
  function cardName(dayIdx, date, mealName) { return DAYN[dayIdx] + " " + date.getDate() + " · " + mealName; }

  // Quita de la historia las fechas de la semana objetivo (para poder regenerarla).
  function histWithoutWeek(hist, startNum) {
    var out = {};
    Object.keys(hist || {}).forEach(function (id) {
      var ds = (hist[id] || []).filter(function (n) { return n < startNum || n > startNum + 6; });
      if (ds.length) out[id] = ds;
    });
    return out;
  }
  function recordUse(hist, id, num) {
    var ds = (hist[id] || []).filter(function (n) { return n !== num; });
    ds.push(num); ds.sort(function (a, b) { return b - a; });
    hist[id] = ds.slice(0, 2);
  }

  /* Elige un plato para un día.
     meals: [{id, name, cat, effort}], chosen: array(7) de ids o null, hist: {id: [dayNums]} sin la semana objetivo. */
  function pickMeal(o) {
    var date = o.startNum + o.dayIdx, cfg = o.cfg, meals = o.meals, chosen = o.chosen;
    var byId = {}; meals.forEach(function (m) { byId[m.id] = m; });
    var inWeek = {}, catCount = {};
    chosen.forEach(function (id, i) {
      if (i === o.dayIdx || !id) return; inWeek[id] = true;
      var m = byId[id]; if (m) catCount[m.cat] = (catCount[m.cat] || 0) + 1;
    });
    var prevCat = o.dayIdx > 0 && byId[chosen[o.dayIdx - 1]] ? byId[chosen[o.dayIdx - 1]].cat : null;
    var nextCat = o.dayIdx < 6 && byId[chosen[o.dayIdx + 1]] ? byId[chosen[o.dayIdx + 1]].cat : null;
    var exclude = o.exclude || {};
    var pool = meals.filter(function (m) { return !exclude[m.id]; });
    var levels = [
      { quick: true, cat: true, avoid: true, uniq: true },
      { quick: false, cat: true, avoid: true, uniq: true },
      { quick: false, cat: false, avoid: true, uniq: true },
      { quick: false, cat: false, avoid: false, uniq: true },
      { quick: false, cat: false, avoid: false, uniq: false }];
    var rnd = o.random || Math.random;
    for (var L = 0; L < levels.length; L++) {
      var lv = levels[L];
      var cands = pool.filter(function (m) {
        if (lv.uniq && inWeek[m.id]) return false;
        if (lv.quick && cfg.quick && o.dayIdx <= 3 && m.effort === "elaborada") return false;
        if (lv.cat && (catCount[m.cat] || 0) >= cfg.maxCat) return false;
        if (lv.avoid && cfg.avoid > 0 && (o.hist[m.id] || []).some(function (n) { return Math.abs(n - date) < cfg.avoid * 7; })) return false;
        return true;
      });
      if (!cands.length) continue;
      var w = cands.map(function (m) {
        var ds = o.hist[m.id] || [], x;
        if (!ds.length) x = 6;
        else x = Math.min(8, 1 + Math.min.apply(null, ds.map(function (n) { return Math.abs(n - date); })) / 7);
        if (m.cat && (m.cat === prevCat || m.cat === nextCat)) x *= 0.35;
        return x;
      });
      var r = rnd() * w.reduce(function (a, b) { return a + b; }, 0);
      for (var i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) return cands[i].id; }
      return cands[cands.length - 1].id;
    }
    return null;
  }

  // Ingredientes = descripción del plato hasta una línea «---» o «Notas:»; separados por comas o saltos de línea.
  function ingredientsOf(desc) {
    var text = String(desc || "").split(/\n\s*(?:---+|notas?:)/i)[0];
    return text.split(/[,;\n]+/).map(function (s) { return s.replace(/^[\s\-*•]+/, "").trim(); })
      .filter(function (s) { return s && !/^https?:\/\//i.test(s); });
  }
  function shoppingList(descs) {
    var map = {};
    descs.forEach(function (d) { ingredientsOf(d).forEach(function (s) { var k = s.toLowerCase(); if (!map[k]) map[k] = { label: s, n: 0 }; map[k].n++; }); });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.label.localeCompare(b.label, "es"); })
      .map(function (x) { return x.n > 1 ? x.label + " (×" + x.n + ")" : x.label; });
  }

  root.MenuLogic = { CATS: CATS, DAYN: DAYN, DEFAULT_CFG: DEFAULT_CFG, mondayOf: mondayOf, addDays: addDays, dayNum: dayNum,
    weekLabel: weekLabel, cardName: cardName, histWithoutWeek: histWithoutWeek, recordUse: recordUse, pickMeal: pickMeal,
    ingredientsOf: ingredientsOf, shoppingList: shoppingList };
})(typeof window !== "undefined" ? window : globalThis);
