/* Conector del Power-Up: añade el botón del tablero y el botón «Otro plato» en las tarjetas del menú. */
(function () {
  var MENU_LIST = "Menú de la semana";
  var base = window.location.href.replace(/[^/]*$/, "");
  var ICON_DARK = base + "icon.svg";
  var ICON_WHITE = base + "icon-white.svg";

  window.TrelloPowerUp.initialize({
    "board-buttons": function () {
      return [{
        icon: { dark: ICON_WHITE, light: ICON_DARK },
        text: "Generar menú",
        condition: "edit",
        callback: function (t) {
          return t.popup({ title: "Menú semanal", url: "./popup.html", height: 420 });
        }
      }];
    },
    "card-buttons": function (t) {
      return Promise.all([t.card("idList"), t.lists("id", "name")]).then(function (r) {
        var list = r[1].find(function (l) { return l.id === r[0].idList; });
        if (!list || list.name !== MENU_LIST) return [];
        return [{
          icon: ICON_DARK,
          text: "Otro plato",
          condition: "edit",
          callback: function (t) {
            return t.popup({ title: "Otro plato", url: "./popup.html", args: { mode: "swap" }, height: 160 });
          }
        }];
      });
    }
  }, { appKey: window.MENU_CONFIG.appKey, appName: window.MENU_CONFIG.appName });
})();
