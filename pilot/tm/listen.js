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

// ── Filterleiste oben statt Filterspalte links ─────────────────────────
// Die bestehende App führt ihre Filter in einer Spalte links. Hier stehen sie als Leiste über der Liste: gelesen wird aus der
// (versteckten) Spalte, gesetzt wird derselbe Filter-Zustand. Suche, Sortierung, Einzelheiten und Export bleiben die der bestehenden App.
const FL = {
  einsaetze: { pre: "ei", sel: "selectedEinsatzId", weg: "reset-einsatz-filters", suche: "Einsätze durchsuchen" },
  konzeption: { pre: "kz", sel: "selectedKonzId", weg: "kz-reset-filters", suche: "Aufwand durchsuchen" },
  abrechnungen: { pre: "abr", sel: "selectedAbrId", weg: "abr-reset-filters", suche: "Abrechnungen durchsuchen" },
  // Firmen: Klassifizierung und VIP sind keine Filter mehr (sortieren geht über die Tabelle). Vorn steht der Umschalter nach Kategorie.
  firmen: { pre: "fi", sel: "selectedFirmaId", weg: "fi-reset-filters", suche: "Firma oder Ort suchen", titel: "Firmen", ohne: ["klassifizierung", "vip"], art: { anzeigen: "wahl" }, vor: () => X.fiKatLeiste ? X.fiKatLeiste() : "" },
};
// Wenige feste Werte stehen offen als Knöpfe, lange Listen (Firma, Person) als Auswahl
const ART = { jahr: "chips", anzeigen: "seg" };
X.fSet = (k, v) => { const r = state.filters.route, c = FL[r]; if (!c) return; const f = state.filters[r]; f[k] = f[k] === v ? "" : v; state.ui[c.sel] = null; ctrl.render(); };
X.after.push((r) => { const c = FL[r]; if (!c) return;
  const wrap = document.querySelector("." + c.pre + "-wrap"), sb = wrap && wrap.querySelector("." + c.pre + "-sidebar"); if (!sb || wrap.querySelector(".tmx-fbar")) return;
  const f = state.filters[r], gr = new Map(), q = (el, kl) => el && el.querySelector("." + c.pre + kl), ohne = c.ohne || [];
  // Ein Filter, den es in der Leiste nicht mehr gibt, darf nicht unsichtbar weiterwirken
  if (ohne.some((k) => f[k])) { ohne.forEach((k) => { f[k] = ""; }); return ctrl.render(); }
  sb.querySelectorAll("[data-fkey]").forEach((it) => { const k = it.dataset.fkey, lbl = q(it.closest("." + c.pre + "-sb-sec"), "-sb-lbl");
    if (ohne.includes(k)) return;
    if (!gr.has(k)) gr.set(k, { k, titel: lbl ? lbl.textContent.trim() : k, werte: [] });
    gr.get(k).werte.push([k === "vip" ? "ja" : it.dataset.fval, (q(it, "-sb-iname") || it).textContent.trim()]); });
  const ist = (k, v) => String(f[k] || "") === v;
  const knopf = (k, v, t, an) => '<button class="' + (ist(k, v) ? an : "") + '" aria-pressed="' + ist(k, v) + '" data-v="' + esc(v) + '" onclick="TMX.fSet(\'' + k + "',this.dataset.v)\">" + esc(t) + "</button>";
  const teil = (g) => { const art = (c.art && c.art[g.k]) || ART[g.k], k = g.k;
    if (art === "seg") return '<div class="tmx-seg" role="group" aria-label="' + esc(g.titel) + '">' + g.werte.map((w) => knopf(k, w[0], w[1], "active")).join("") + "</div>";
    if (art === "chips") return '<div class="tmx-chips tmx-jahre" role="group" aria-label="' + esc(g.titel) + '">' + (k === "jahr" ? knopf(k, "", "Alle Jahre", "on") : "") + g.werte.map((w) => knopf(k, w[0], w[1], "on")).join("") + "</div>";
    return '<label class="tmx-fwahl' + (f[k] ? " on" : "") + '"><span>' + esc(g.titel) + '</span><select aria-label="' + esc(g.titel) + '" data-fwahl="' + k + '" onchange="TMX.fSet(\'' + k + "',this.value)\"><option value=\"\">alle</option>" +
      g.werte.filter((w) => w[0] !== "").map((w) => '<option value="' + esc(w[0]) + '"' + (ist(k, w[0]) ? " selected" : "") + ">" + esc(w[1]) + "</option>").join("") + "</select></label>"; };
  const bar = document.createElement("div"); bar.className = "tmx-leiste tmx-fbar" + (c.titel ? " solo" : ""); bar.id = "tmx-fbar";
  bar.innerHTML = (c.titel ? '<span class="tmx-sub-l">' + c.titel + "</span>" : "") + '<i id="tmx-fsuche"></i><div class="tmx-ffilter">' + (c.vor ? c.vor() : "") + [...gr.values()].filter((g) => g.werte.length).map(teil).join("") +
    (Object.values(f).some(Boolean) ? '<button class="tmx-fweg" data-action="' + c.weg + '">Filter löschen</button>' : "") + "</div>";
  // Das Suchfeld der bestehenden App zieht mit um: Eingabe, Verzögerung und Cursor bleiben damit dieselben
  const inp = sb.querySelector("input[data-search-key]"), platz = bar.querySelector("#tmx-fsuche");
  if (inp) { inp.className = "tmx-in tmx-suche"; inp.removeAttribute("style"); inp.placeholder = c.suche; inp.setAttribute("aria-label", c.suche); platz.replaceWith(inp); } else platz.remove();
  const neu = wrap.querySelector("." + c.pre + "-toolbar [data-action^='new-'], ." + c.pre + "-toolbar .tmx-neu-firma");
  // Rechts: Drucken (bei den Firmen auch der Export) und der Knopf für Neues
  const rechts = document.createElement("div"); rechts.className = "tmx-leiste-r tmx-btns";
  rechts.innerHTML = r === "firmen" ? X.ausKnopf("tmx-liste-aus", "TMX.listeAus(this)") : X.ausKnopf("tmx-liste-aus", "TMX.listeDruck()", "Drucken");
  if (neu) { neu.className = "tmx-btn pri" + (neu.classList.contains("tmx-neu-firma") ? " tmx-neu-firma" : ""); rechts.appendChild(neu); }
  bar.appendChild(rechts);
  wrap.insertBefore(bar, wrap.firstElementChild);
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
