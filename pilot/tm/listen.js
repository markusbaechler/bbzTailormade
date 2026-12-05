// TM-Erweiterung, Teil 7: kleine Ergänzungen in den bestehenden Listen und beim Erstellen einer Abrechnung
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;

X.deselect = () => { const u = state.ui; u.selectedProjektEinsatzId = u.selectedProjektKonzId = u.selectedEinsatzId = u.selectedKonzId = u.selectedAbrId = u.selectedFirmaId = null; ctrl.render(); };
X.after.push(() => {
  // Einzelheiten-Spalte: erscheint erst bei Auswahl (per CSS) und lässt sich wieder schliessen
  document.querySelectorAll(".pd-dp-head, .ei-dp-head, .kz-dp-head, .abr-dp-head, .fi-dp-head").forEach((hd) => { if (!hd.querySelector(".tmx-x")) hd.insertAdjacentHTML("beforeend", '<button class="tmx-x" onclick="TMX.deselect()" aria-label="Einzelheiten schliessen">✕</button>'); });

  // «Referent offen» statt Strich, überall wo die bestehende App Einsätze auflistet
  document.querySelectorAll('tr[data-action="pd-select-einsatz"], tr[data-action="select-einsatz"]').forEach((tr) => {
    const e = state.enriched.einsaetze.find((x) => x.id === Number(tr.dataset.id)); if (!e || e.personLookupId) return;
    const cell = tr.querySelector(".pd-av, .ei-av"); if (!cell) return;
    const co = e.coPersonName && e.coPersonName !== "—" ? " · Co-Lead " + esc(e.coPersonName) : "";
    cell.parentElement.innerHTML = '<span class="tmx-z red">Referent offen</span><span style="font-size:11px;color:#8896a5">' + co + "</span>";
  });
});

// Abrechnung erstellen: Einsätze ohne Referent werden nicht abgerechnet. Die Seite sagt, wie viele deshalb fehlen.
// Die Seite zeichnet sich bei jedem Reiterwechsel selbst neu, darum hängt der Hinweis an ui.render.
const render0 = ui.render.bind(ui);
ui.render = function (html) {
  render0(html);
  if (state.filters.route !== "abrechnung-erstellen") return;
  const pid = state.selection.projektId, tabs = document.querySelector(".ae-tabs"); if (!tabs || document.getElementById("tmx-ae-hinweis")) return;
  const ohne = state.enriched.einsaetze.filter((e) => e.projektLookupId === pid && e.einsatzStatus !== "abgesagt" && ["offen", "zur Abrechnung"].includes(e.abrechnung) && !e.personLookupId)
    .sort((x, y) => (h.toDateInput(x.datum) < h.toDateInput(y.datum) ? -1 : 1)), n = ohne.length;
  if (n) tabs.insertAdjacentHTML("afterend", '<div id="tmx-ae-hinweis" class="tmx-ae-hinweis"><span>' + (n === 1 ? "1 Einsatz ohne Referent ist hier nicht aufgeführt." : n + " Einsätze ohne Referent sind hier nicht aufgeführt.") +
    ' Abgerechnet wird erst, wenn jemand zugeteilt ist.</span><button class="tmx-btn" onclick="TMX.calJump(' + ohne[0].id + ",'" + h.toDateInput(ohne[0].datum) + '\')">Im Kalender zuteilen</button></div>');
};
})();
