// TM-Erweiterung, Teil 7: kleine Ergänzungen in den bestehenden Listen und beim Erstellen einer Abrechnung
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;

X.deselect = () => { const u = state.ui; u.selectedProjektEinsatzId = u.selectedProjektKonzId = u.selectedEinsatzId = u.selectedKonzId = u.selectedAbrId = u.selectedFirmaId = null; ctrl.render(); };
X.after.push(() => {
  // Einzelheiten-Spalte: erscheint erst bei Auswahl (per CSS) und lässt sich wieder schliessen
  document.querySelectorAll(".pd-dp-head, .ei-dp-head, .kz-dp-head, .abr-dp-head, .fi-dp-head").forEach((hd) => { if (!hd.querySelector(".tmx-x")) hd.insertAdjacentHTML("beforeend", '<button class="tmx-x" onclick="TMX.deselect()" aria-label="Einzelheiten schliessen">✕</button>'); });

  // «Referent offen» statt Strich, überall wo die bestehende App Einsätze auflistet
  // Nachgeschlagen wird über eine Tabelle, nicht je Zeile durch alle Einsätze: Bei langen Listen zählt das.
  const offene = new Map(state.enriched.einsaetze.filter((x) => !x.personLookupId).map((x) => [x.id, x]));
  if (offene.size) document.querySelectorAll('tr[data-action="pd-select-einsatz"], tr[data-action="select-einsatz"]').forEach((tr) => {
    const e = offene.get(Number(tr.dataset.id)); if (!e) return;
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
  firmen: { pre: "fi", sel: "selectedFirmaId", weg: "fi-reset-filters", suche: "Firma oder Ort suchen", ohne: ["klassifizierung", "vip"], art: { anzeigen: "wahl" }, vor: () => X.fiKatLeiste ? X.fiKatLeiste() : "" },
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
  const bar = document.createElement("div"); bar.className = "tmx-leiste tmx-fbar"; bar.id = "tmx-fbar";
  bar.innerHTML = '<i id="tmx-fsuche"></i><div class="tmx-ffilter">' + (c.vor ? c.vor() : "") + [...gr.values()].filter((g) => g.werte.length).map(teil).join("") +
    (Object.values(f).some(Boolean) ? '<button class="tmx-fweg" data-action="' + c.weg + '">Filter löschen</button>' : "") + "</div>";
  // Das Suchfeld der bestehenden App zieht mit um: Eingabe, Verzögerung und Cursor bleiben damit dieselben
  const inp = sb.querySelector("input[data-search-key]"), platz = bar.querySelector("#tmx-fsuche");
  if (inp) { inp.className = "tmx-in tmx-suche"; inp.removeAttribute("style"); inp.placeholder = c.suche; inp.setAttribute("aria-label", c.suche); platz.replaceWith(inp); } else platz.remove();
  const tb = q(wrap, "-toolbar"), meta = q(wrap, "-meta"), neu = tb && tb.querySelector("[data-action^='new-'], .tmx-neu-firma"); if (!tb) return;
  // In den Seitenkopf: die Zählzeile (über dem Titel) und rechts ein Knopf für Drucken und Export sowie der Knopf für Neues
  const rechts = document.createElement("div"); rechts.dataset.kopf = "r"; rechts.hidden = true;
  rechts.innerHTML = X.ausKnopf("tmx-liste-aus", "TMX.listeAus(this)");
  if (neu) { neu.className = "tmx-btn pri" + (neu.classList.contains("tmx-neu-firma") ? " tmx-neu-firma" : ""); rechts.appendChild(neu); }
  if (meta) { meta.dataset.kopf = "k"; tb.appendChild(meta); }
  // Die Leiste steht im Kopf der Karte, an der Stelle des alten Titels
  const alt = tb.firstElementChild; tb.insertBefore(bar, alt); if (alt && alt.querySelector("[class$='-title']")) alt.remove();
  tb.appendChild(rechts);
});

// Spaltenköpfe der bestehenden Tabellen: der Sortierpfeil bekommt ein eigenes Element, damit er sich zurücknehmen lässt
X.after.push(() => { document.querySelectorAll(":is(.ei-tbl, .kz-tbl, .fi-tbl) thead th").forEach((th) => { if (th.querySelector(".tmx-sorti")) return;
  const m = /^(.*?)\s*([↕↑↓])\s*$/.exec(th.textContent.trim()); if (m && !th.children.length) th.innerHTML = esc(m[1]) + '<span class="tmx-sorti' + (m[2] === "↕" ? " frei" : "") + '" aria-hidden="true">' + m[2] + "</span>"; }); });
// Erstellte Abrechnungen: das Datum als Kachel
X.after.push((r) => { if (r !== "abrechnungen") return;
  document.querySelectorAll(".abr-card[data-action='abr-select']").forEach((k) => { const a = state.enriched.abrechnungen.find((x) => x.id === Number(k.dataset.id)), dz = k.querySelector(".abr-card-date"), d = a ? h.toDateInput(a.datum) : "";
    if (dz && d && !dz.querySelector(".tmx-date")) dz.innerHTML = X.datumKachel(d); }); });

// Einsätze und Aufwand: Zeilen wie auf der Übersicht. Vorn das Datum als Kachel, dann das Projekt mit der Firma darunter.
// Das Jahr steht nur in der Kachel, wenn es nicht das laufende ist.
X.datumKachel = (d) => { const o = U.pd(d), j = o.getFullYear() === U.pd(U.today()).getFullYear() ? "" : " ’" + String(o.getFullYear()).slice(2);
  return '<span class="tmx-date" data-druck="' + U.wt(d) + ", " + U.dmy(d) + '"><small>' + U.wt(d) + "</small><b>" + o.getDate() + "</b><small>" + U.monat(o.getMonth()).slice(0, 3) + j + "</small></span>"; };
// Kachel mit zwei Buchstaben für eine Firma. Rechtsformen zählen nicht mit.
const FORM = /^(ag|gmbh|sa|sarl|ltd|inc|co|kg|&|und|der|die|das|von|st\.?)$/i;
X.firmaKachel = (name) => { const w = String(name || "").split(/[\s.\-/]+/).filter((x) => x && !FORM.test(x)), a = w[0] || String(name || "?");
  return '<span class="tmx-kachel" aria-hidden="true">' + esc((w.length > 1 ? a[0] + w[1][0] : a.slice(0, 2)).toUpperCase()) + "</span>"; };
X.after.push((r) => { const art = r === "einsaetze" ? ["ei", state.enriched.einsaetze] : r === "konzeption" ? ["kz", state.enriched.konzeption] : null; if (!art) return;
  document.querySelectorAll("tr." + art[0] + "-row[data-id]").forEach((tr) => { const e = art[1].find((x) => x.id === Number(tr.dataset.id)), dz = tr.querySelector("." + art[0] + "-td-date"), pz = tr.querySelector("." + art[0] + "-td-proj");
    if (!e || !dz || dz.querySelector(".tmx-date")) return;
    const d = h.toDateInput(e.datum), p = U.proj(e.projektLookupId);
    if (d) dz.innerHTML = X.datumKachel(d);
    if (pz && p) { const rest = [...pz.querySelectorAll("div")];
      pz.innerHTML = '<span class="tmx-zl-t"><b>' + esc(p.title) + "</b><small>" + esc([p.firmaName, p.projektNr ? "#" + p.projektNr : ""].filter(Boolean).join(" · ")) + "</small></span>";
      rest.forEach((x) => pz.firstElementChild.appendChild(x)); }
    // Kein Strich, wo nichts steht
    tr.querySelectorAll("td, td > div, td > span").forEach((el) => { if (!el.children.length && el.textContent.trim() === "—") { if (el.tagName === "TD") el.textContent = ""; else el.remove(); } });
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
