/* Ventana del Power-Up: conexión, preparación del tablero, generación del menú y «Otro plato». */
(function () {
  var CFG = window.MENU_CONFIG, ML = window.MenuLogic;
  var t = window.TrelloPowerUp.iframe({ appKey: CFG.appKey, appName: CFG.appName });
  var MENU_LIST = "Menú de la semana", REPO_LIST = "Repertorio", SHOP_PREFIX = "Lista de compras";
  var LABEL_COLORS = { Carne: "red", Pollo: "orange", Pescado: "blue", Vegetariano: "green", Pasta: "yellow",
    Legumbres: "purple", Sopa: "sky", "Rápida": "lime", "Elaborada": "pink", "Fijo": "black" };
  var EXAMPLES = [
    ["Tacos de pescado", "Pescado", "", "tortillas de maíz, pescado blanco, col morada, limones, crema"],
    ["Sopa de lentejas", "Legumbres", "", "lentejas, zanahoria, cebolla, tomate, comino"],
    ["Pasta al pesto", "Pasta", "Rápida", "pasta, albahaca, piñones, parmesano, ajo"],
    ["Pollo al horno con papas", "Pollo", "", "muslos de pollo, papas, romero, limones"],
    ["Enchiladas verdes", "Pollo", "Elaborada", "tortillas de maíz, tomatillos, chiles serranos, pollo, crema, queso fresco"],
    ["Tortilla de papas y ensalada", "Vegetariano", "Rápida", "huevos, papas, cebolla, lechuga, tomate"],
    ["Salmón con arroz y brócoli", "Pescado", "Rápida", "salmón, arroz, brócoli, salsa de soja"],
    ["Albóndigas en chipotle", "Carne", "Elaborada", "carne molida, chipotles, tomate, arroz, huevos"],
    ["Crema de calabaza", "Sopa", "", "calabaza, cebolla, caldo de verduras, pan"],
    ["Quesadillas con frijoles", "Vegetariano", "Rápida", "tortillas de maíz, queso Oaxaca, frijoles, aguacate"],
    ["Espaguetis a la boloñesa", "Pasta", "", "espaguetis, carne molida, tomate, zanahoria, cebolla"],
    ["Curry de garbanzos", "Legumbres", "", "garbanzos, leche de coco, espinacas, curry, arroz"]];

  var token = null, board = null, cfg = null, weekChoice = 0, mode = t.arg("mode") || "main";
  var $ = function (id) { return document.getElementById(id); };

  function show(view) {
    ["v-loading", "v-auth", "v-setup", "v-main"].forEach(function (v) { $(v).hidden = v !== view; });
    resize();
  }
  function status(msg, kind) { var s = $("status"); s.hidden = !msg; s.textContent = msg || ""; s.className = "status" + (kind ? " " + kind : ""); resize(); }
  function resize() { try { t.sizeTo("#content"); } catch (e) { /* fuera de Trello */ } }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- Trello REST ---------- */
  function AuthError() { this.name = "AuthError"; }
  async function api(method, path, body) {
    var url = "https://api.trello.com/1" + path + (path.indexOf("?") >= 0 ? "&" : "?") +
      "key=" + encodeURIComponent(CFG.appKey) + "&token=" + encodeURIComponent(token);
    var res = await fetch(url, { method: method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
    if (res.status === 401) { try { await t.remove("member", "private", "token"); } catch (e) {} throw new AuthError(); }
    if (res.status === 429) { await sleep(1500); return api(method, path, body); }
    if (!res.ok) throw new Error("Trello respondió " + res.status + ": " + (await res.text()).slice(0, 160));
    var txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }
  async function loadToken() {
    var tok = null;
    try { tok = await t.get("member", "private", "token"); } catch (e) {}
    if (!tok) { try { tok = await t.getRestApi().getToken(); if (tok) await t.set("member", "private", "token", tok); } catch (e) {} }
    return tok || null;
  }

  async function loadBoard() {
    var id = (await t.board("id")).id;
    var r = await Promise.all([
      api("GET", "/boards/" + id + "/lists?filter=open&cards=open&card_fields=name,desc,idLabels,due,shortLink,shortUrl,pos"),
      api("GET", "/boards/" + id + "/labels?limit=1000")]);
    var norm = function (s) { return String(s || "").trim().toLowerCase(); };
    var labelsByName = {}, labelsById = {};
    r[1].forEach(function (l) { labelsById[l.id] = l; if (l.name && !labelsByName[norm(l.name)]) labelsByName[norm(l.name)] = l; });
    var menu = r[0].find(function (l) { return norm(l.name) === norm(MENU_LIST); });
    var repo = r[0].find(function (l) { return norm(l.name) === norm(REPO_LIST); });
    var fijo = labelsByName["fijo"];
    var meals = (repo ? repo.cards : []).map(function (c) {
      var names = c.idLabels.map(function (x) { return labelsById[x] ? labelsById[x].name : ""; });
      var cat = names.find(function (n) { return ML.CATS.indexOf(n) >= 0; }) || "Otro";
      var effort = names.some(function (n) { return norm(n) === "rápida" || norm(n) === "rapida"; }) ? "rapida"
        : names.some(function (n) { return norm(n) === "elaborada"; }) ? "elaborada" : "normal";
      return { id: c.shortLink, url: c.shortUrl, name: c.name, desc: c.desc, cat: cat, effort: effort,
        catLabel: labelsByName[norm(cat)] ? labelsByName[norm(cat)].id : null };
    });
    var menuCards = (menu ? menu.cards : []).map(function (c) {
      var m = /trello\.com\/c\/([A-Za-z0-9]+)/.exec(c.desc || "");
      var due = c.due ? new Date(c.due) : null;
      return { id: c.id, name: c.name, idLabels: c.idLabels, mealId: m ? m[1] : null, due: due,
        dayIdx: due ? (due.getDay() + 6) % 7 : null, dayNum: due ? ML.dayNum(due) : null,
        fixed: !!(fijo && c.idLabels.indexOf(fijo.id) >= 0),
        shopping: String(c.name).indexOf(SHOP_PREFIX) === 0 };
    });
    return { id: id, menu: menu, repo: repo, meals: meals, menuCards: menuCards, labelsByName: labelsByName, labelsById: labelsById, norm: norm };
  }

  async function getHist() { try { return (await t.get("board", "shared", "hist")) || {}; } catch (e) { return {}; } }
  async function saveHist(hist) {
    var ids = {}; board.meals.forEach(function (m) { ids[m.id] = true; });
    var out = {}; Object.keys(hist).forEach(function (k) { if (ids[k]) out[k] = hist[k]; });
    try { await t.set("board", "shared", "hist", out); } catch (e) { console.warn("No se pudo guardar el historial", e); }
  }
  function dueFor(weekStart, i) { var d = ML.addDays(weekStart, i); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19, 0, 0); }

  /* ---------- preparar tablero ---------- */
  async function setup() {
    $("btn-setup").disabled = true; status("Preparando el tablero…");
    try {
      var b = board;
      if (!b.menu) await api("POST", "/lists", { name: MENU_LIST, idBoard: b.id, pos: "top" });
      if (!b.repo) await api("POST", "/lists", { name: REPO_LIST, idBoard: b.id, pos: "bottom" });
      for (var name in LABEL_COLORS) {
        if (!b.labelsByName[b.norm(name)]) await api("POST", "/labels", { name: name, color: LABEL_COLORS[name], idBoard: b.id });
      }
      board = await loadBoard();
      if ($("chk-examples").checked && board.meals.length === 0) {
        for (var i = 0; i < EXAMPLES.length; i++) {
          var ex = EXAMPLES[i], ids = [ex[1], ex[2]].filter(Boolean).map(function (n) { var l = board.labelsByName[board.norm(n)]; return l && l.id; }).filter(Boolean);
          await api("POST", "/cards", { idList: board.repo.id, name: ex[0], desc: ex[3], idLabels: ids.join(","), pos: "bottom" });
          status("Añadiendo platos de ejemplo… " + (i + 1) + "/" + EXAMPLES.length);
        }
      }
      board = await loadBoard();
      status("Tablero listo. Ya puedes generar el menú.", "ok");
      renderMain();
    } catch (e) { handleErr(e); $("btn-setup").disabled = false; }
  }

  /* ---------- lista de compras ---------- */
  async function rebuildShopping(weekStart, mealIds) {
    for (var c of board.menuCards) if (c.shopping) await api("PUT", "/cards/" + c.id, { closed: true });
    var byId = {}; board.meals.forEach(function (m) { byId[m.id] = m; });
    var items = ML.shoppingList(mealIds.filter(Boolean).map(function (id) { return byId[id] ? byId[id].desc : ""; }));
    if (!items.length) return 0;
    var card = await api("POST", "/cards", { idList: board.menu.id, name: SHOP_PREFIX + " · " + ML.weekLabel(weekStart), pos: 100000,
      desc: "Generada a partir de los ingredientes de cada plato del Repertorio." });
    var cl = await api("POST", "/checklists", { idCard: card.id, name: "Ingredientes" });
    for (var i = 0; i < items.length; i++) {
      await api("POST", "/checklists/" + cl.id + "/checkItems", { name: items[i] });
      if (i % 5 === 4) status("Creando la lista de compras… " + (i + 1) + "/" + items.length);
    }
    return items.length;
  }

  /* ---------- generar ---------- */
  function weekStarts() {
    var now = new Date(), cur = ML.mondayOf(now);
    return [cur, ML.addDays(cur, 7)];
  }
  async function generate() {
    $("btn-gen").disabled = true; status("Generando el menú…");
    try {
      board = await loadBoard();
      if (!board.meals.length) { status("El Repertorio está vacío. Añade platos como tarjetas en la lista «Repertorio».", "err"); $("btn-gen").disabled = false; return; }
      var weekStart = weekStarts()[weekChoice], startNum = ML.dayNum(weekStart);
      var chosen = [null, null, null, null, null, null, null], keep = {}, fixedCards = {};
      board.menuCards.forEach(function (c) {
        if (c.fixed && c.dayIdx != null && !fixedCards[c.dayIdx]) { fixedCards[c.dayIdx] = c; keep[c.id] = true; chosen[c.dayIdx] = c.mealId || ("manual:" + c.id); }
      });
      var hist = ML.histWithoutWeek(await getHist(), startNum);
      var order = cfg.days.filter(function (i) { return !fixedCards[i]; }).sort(function () { return Math.random() - 0.5; });
      order.forEach(function (i) { chosen[i] = ML.pickMeal({ dayIdx: i, startNum: startNum, chosen: chosen, meals: board.meals, hist: hist, cfg: cfg }); });

      for (var c of board.menuCards) if (!keep[c.id] && !c.shopping) await api("PUT", "/cards/" + c.id, { closed: true });
      var byId = {}; board.meals.forEach(function (m) { byId[m.id] = m; });
      for (var d in fixedCards) {
        var fc = fixedCards[d], i = Number(d), nm = fc.name.replace(/^\S+\s+\d+\s+·\s+/, "");
        await api("PUT", "/cards/" + fc.id, { name: ML.cardName(i, ML.addDays(weekStart, i), nm), due: dueFor(weekStart, i).toISOString(), pos: (i + 1) * 1024 });
      }
      var made = 0;
      for (var k = 0; k < 7; k++) {
        if (fixedCards[k] || !chosen[k]) continue;
        var m = byId[chosen[k]];
        await api("POST", "/cards", { idList: board.menu.id, name: ML.cardName(k, ML.addDays(weekStart, k), m.name),
          desc: "Plato: " + m.url + (m.desc ? "\n\n" + m.desc : ""), due: dueFor(weekStart, k).toISOString(),
          pos: (k + 1) * 1024, idLabels: m.catLabel || "" });
        made++; status("Creando tarjetas… " + made);
      }
      chosen.forEach(function (id, i) { if (id && byId[id]) ML.recordUse(hist, id, startNum + i); });
      await saveHist(hist);
      await t.set("board", "shared", "cfg", cfg);
      status("Creando la lista de compras…");
      var n = await rebuildShopping(weekStart, chosen.filter(function (x) { return x && byId[x]; }));
      status("Listo: menú de la semana del " + ML.weekLabel(weekStart) + (n ? " y lista de compras con " + n + " ingredientes." : "."), "ok");
      setTimeout(function () { t.closePopup(); }, 1800);
    } catch (e) { handleErr(e); $("btn-gen").disabled = false; }
  }

  /* ---------- otro plato ---------- */
  async function swap() {
    show("v-loading"); $("v-loading").textContent = "Buscando otro plato…";
    try {
      var cardId = (await t.card("id")).id;
      var me = board.menuCards.find(function (c) { return c.id === cardId; });
      if (!me || me.dayIdx == null) { $("v-loading").hidden = true; status("Esta tarjeta no tiene fecha. Solo funciona con las tarjetas que crea «Generar menú».", "err"); return; }
      var weekStart = ML.mondayOf(me.due), startNum = ML.dayNum(weekStart);
      var chosen = [null, null, null, null, null, null, null];
      board.menuCards.forEach(function (c) { if (!c.shopping && c.dayNum != null && c.dayNum >= startNum && c.dayNum <= startNum + 6) chosen[c.dayIdx] = c.mealId || ("manual:" + c.id); });
      var full = await getHist(), hist = ML.histWithoutWeek(full, startNum);
      var ex = {}; if (me.mealId) ex[me.mealId] = true;
      var nid = ML.pickMeal({ dayIdx: me.dayIdx, startNum: startNum, chosen: chosen, meals: board.meals, hist: hist, cfg: cfg, exclude: ex });
      if (!nid) { $("v-loading").hidden = true; status("No hay otro plato disponible en el Repertorio.", "err"); return; }
      var m = board.meals.find(function (x) { return x.id === nid; });
      var catIds = {}; ML.CATS.forEach(function (n) { var l = board.labelsByName[n.toLowerCase()]; if (l) catIds[l.id] = true; });
      var labels = me.idLabels.filter(function (x) { return !catIds[x]; }); if (m.catLabel) labels.push(m.catLabel);
      await api("PUT", "/cards/" + me.id, { name: ML.cardName(me.dayIdx, me.due, m.name), desc: "Plato: " + m.url + (m.desc ? "\n\n" + m.desc : ""), idLabels: labels.join(",") });
      if (me.mealId && full[me.mealId]) { full[me.mealId] = full[me.mealId].filter(function (n) { return n !== me.dayNum; }); if (!full[me.mealId].length) delete full[me.mealId]; }
      ML.recordUse(full, nid, me.dayNum);
      await saveHist(full);
      chosen[me.dayIdx] = nid;
      $("v-loading").textContent = "Actualizando la lista de compras…";
      var byId = {}; board.meals.forEach(function (x) { byId[x.id] = x; });
      await rebuildShopping(weekStart, chosen.filter(function (x) { return x && byId[x]; }));
      $("v-loading").hidden = true;
      status("Nuevo plato: " + m.name, "ok");
      setTimeout(function () { t.closePopup(); }, 1400);
    } catch (e) { handleErr(e); }
  }

  /* ---------- interfaz ---------- */
  function renderMain() {
    var ws = weekStarts(), seg = $("seg-week"); seg.innerHTML = "";
    ["Esta semana", "Próxima"].forEach(function (lbl, i) {
      var b = document.createElement("button"); b.type = "button";
      var sm = document.createElement("small"); sm.style.display = "block"; sm.style.fontWeight = "400"; sm.textContent = ML.weekLabel(ws[i]);
      b.textContent = lbl; b.appendChild(sm); b.setAttribute("aria-pressed", String(weekChoice === i));
      b.onclick = function () { weekChoice = i; renderMain(); }; seg.appendChild(b);
    });
    var chips = $("chips-days"); chips.innerHTML = "";
    ["L", "M", "X", "J", "V", "S", "D"].forEach(function (l, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = l;
      b.title = ML.DAYN[i]; b.setAttribute("aria-pressed", String(cfg.days.indexOf(i) >= 0));
      b.onclick = function () { cfg.days = cfg.days.indexOf(i) >= 0 ? cfg.days.filter(function (x) { return x !== i; }) : cfg.days.concat(i).sort(); renderMain(); };
      chips.appendChild(b);
    });
    $("in-avoid").value = cfg.avoid; $("in-maxcat").value = cfg.maxCat; $("in-quick").checked = !!cfg.quick;
    var fixedN = board.menuCards.filter(function (c) { return c.fixed; }).length;
    $("hint").textContent = board.meals.length + " platos en el Repertorio." + (fixedN ? " Se conservan " + fixedN + " tarjeta(s) con la etiqueta «Fijo»." : " Pon la etiqueta «Fijo» a una tarjeta del menú para conservarla al regenerar.");
    show("v-main");
  }
  $("in-avoid").onchange = function (e) { cfg.avoid = Math.max(0, Math.min(8, parseInt(e.target.value, 10) || 0)); };
  $("in-maxcat").onchange = function (e) { cfg.maxCat = Math.max(1, Math.min(7, parseInt(e.target.value, 10) || 1)); };
  $("in-quick").onchange = function (e) { cfg.quick = e.target.checked; };
  $("btn-gen").onclick = generate;
  $("btn-setup").onclick = setup;
  $("btn-auth").onclick = async function () {
    try {
      token = await t.getRestApi().authorize({ scope: "read,write", expiration: "never" });
      await t.set("member", "private", "token", token);
      start();
    } catch (e) { status("No se completó la conexión con Trello. Vuelve a intentarlo.", "err"); }
  };
  function handleErr(e) {
    console.error(e);
    if (e instanceof AuthError) { token = null; show("v-auth"); status("El permiso con Trello caducó. Conéctate de nuevo.", "err"); }
    else status("Algo falló: " + (e && e.message ? e.message : e), "err");
  }

  async function start() {
    status(null); show("v-loading");
    try {
      if (!CFG.appKey || /PEGA_AQUI/.test(CFG.appKey)) { $("v-loading").hidden = true; status("Falta la API key en config.js.", "err"); return; }
      token = await loadToken();
      if (!token) { show("v-auth"); return; }
      var stored = null; try { stored = await t.get("board", "shared", "cfg"); } catch (e) {}
      cfg = Object.assign({}, ML.DEFAULT_CFG, stored || {});
      board = await loadBoard();
      weekChoice = ((new Date().getDay() + 6) % 7) >= 4 ? 1 : 0;
      if (mode === "swap") return swap();
      if (!board.menu || !board.repo) { show("v-setup"); return; }
      renderMain();
    } catch (e) { handleErr(e); }
  }
  t.render(function () { if (!board) start(); });
})();
