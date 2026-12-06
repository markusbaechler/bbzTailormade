// TM-Erweiterung, Teil 10: Projektliste. Alle Projekte in einer Tabelle, eine Zeile je Projekt, mit Suche, Jahr, Status und Sortierung.
// Die bestehende App öffnet unter «Projekte» sofort das erste Projekt und führt die übrigen in einer Seitenspalte.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
const chf0 = (n) => "CHF " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
const AUS = ["abgesagt", "abgesagt-chf"];
const text = (a, b) => String(a || "").localeCompare(String(b || ""), "de"); // ein Projekt ohne Titel darf die Liste nicht abbrechen
const nachTitel = (a, b) => text(a.title, b.title);
X.pl = { q: "", status: "aktiv", jahr: "", sort: "firma", ab: false };

// Jahre eines Projekts: jedes Jahr mit einem Einsatz oder Aufwand, dazu das Jahr aus der Projektnummer
const jahre = X.pJahre = (p) => { const s = new Set();
  (p.einsaetze || []).concat(p.konzeintraege || []).forEach((e) => { const d = h.toDateInput(e.datum); if (d) s.add(d.slice(0, 4)); });
  const m = /\b(20\d\d)\b/.exec(p.projektNr || ""); if (m) s.add(m[1]);
  return [...s].sort(); };
const stand = (p) => { const t = U.today(), alle = (p.einsaetze || []).filter((e) => !AUS.includes(e.einsatzStatus));
  return { n: alle.length, done: alle.filter((e) => h.toDateInput(e.datum) < t).length, next: alle.map((e) => h.toDateInput(e.datum)).filter((d) => d >= t).sort()[0] || null, offen: X.abrStand(p).betrag }; };
const imStatus = (p) => X.pl.status === "alle" || (X.pl.status === "archiviert") === !!p.archiviert;
// Sortierung: ein Klick auf die Spalte. Projekte ohne kommenden Einsatz stehen bei «Nächster Einsatz» immer am Schluss.
const ORD = {
  firma: (a, b) => text(a.p.firmaName, b.p.firmaName) || nachTitel(a.p, b.p),
  titel: (a, b) => nachTitel(a.p, b.p) || text(a.p.firmaName, b.p.firmaName),
  next: (a, b) => (a.s.next || "9") < (b.s.next || "9") ? -1 : (a.s.next || "9") > (b.s.next || "9") ? 1 : nachTitel(a.p, b.p),
  offen: (a, b) => a.s.offen - b.s.offen || nachTitel(b.p, a.p),
};
const treffer = () => { const f = X.pl, q = f.q.trim().toLowerCase();
  const zs = state.enriched.projekte.filter((p) => imStatus(p) && (!f.jahr || jahre(p).includes(f.jahr)) && (!q || [p.title, p.projektNr, p.firmaName].some((s) => String(s || "").toLowerCase().includes(q))))
    .map((p) => ({ p, s: stand(p) })).sort(ORD[f.sort] || ORD.firma);
  if (f.ab) { zs.reverse(); if (f.sort === "next") zs.sort((a, b) => !a.s.next - !b.s.next); }
  return zs; };

const leer = '<span class="tmx-mute">—</span>';
const firmaVon = (p) => p.firmaLookupId && p.firmaName ? p.firmaName : "Ohne Firma";
const zeile = (z, i, alle) => { const p = z.p, s = z.s, fn = firmaVon(p);
  // Die ganze Zeile öffnet das Projekt, auch der Firmenname. Zur Firma führt der Projektkopf.
  // Nach Firma sortiert: der Firmenname steht beim ersten Projekt einer Firma kräftig, bei den folgenden zurückhaltend
  const wdh = X.pl.sort === "firma" && i > 0 && firmaVon(alle[i - 1].p) === fn;
  return '<tr class="click' + (wdh ? " wdh" : "") + '" tabindex="0" role="link" data-pid="' + p.id + '" onclick="ctrl.openProjekt(' + p.id + ')" onkeydown="if(event.key===\'Enter\')ctrl.openProjekt(' + p.id + ')">' +
    '<td class="firma">' + esc(fn) + "</td>" +
    '<td class="titel"><b>' + esc(p.title) + "</b> <small>#" + esc(p.projektNr || p.id) + "</small>" + (p.archiviert ? ' <span class="tmx-z gray">archiviert</span>' : "") + "</td>" +
    '<td class="anz">' + (s.n ? s.done + " von " + s.n : leer) + "</td>" +
    '<td class="next">' + (s.next ? U.wt(s.next) + ", " + U.dmy(s.next) : leer) + "</td>" +
    '<td class="num">' + (s.offen ? chf0(s.offen) : leer) + "</td></tr>"; };
const liste = (zs) => { const f = X.pl;
  if (!zs.length) return '<div class="tmx-hint" style="padding:22px 20px">' + (state.enriched.projekte.some(imStatus) ? "Kein Projekt passt zu dieser Auswahl." : "Noch kein Projekt vorhanden.") + "</div>";
  const th = (k, t, cls) => '<th class="' + cls + '"' + (f.sort === k ? ' aria-sort="' + (f.ab ? "descending" : "ascending") + '"' : "") + '><button class="tmx-sortb' + (f.sort === k ? " on" : "") + '" onclick="TMX.plSort(\'' + k + '\')" title="Nach dieser Spalte sortieren">' + t +
    '<span aria-hidden="true">' + (f.sort === k ? (f.ab ? "↓" : "↑") : "") + "</span></button></th>";
  return '<table class="tmx-table tmx-ptab"><thead><tr>' + th("firma", "Firma", "firma") + th("titel", "Projekt", "titel") + '<th class="anz">Einsätze durchgeführt</th>' + th("next", "Nächster Einsatz", "next") + th("offen", "Abzurechnen", "num") +
    "</tr></thead><tbody>" + zs.map(zeile).join("") + "</tbody></table>"; };
const kopf = (zs) => { const n = zs.length, f = new Set(zs.filter((z) => z.p.firmaLookupId).map((z) => z.p.firmaLookupId)).size; return [n, (n === 1 ? "Projekt" : "Projekte") + (n && f ? " bei " + f + (f === 1 ? " Firma" : " Firmen") : "")]; };

X.views.projekte = () => { const f = X.pl, js = [...new Set(state.enriched.projekte.filter(imStatus).flatMap(jahre))].sort().reverse();
  if (f.jahr && !js.includes(f.jahr)) f.jahr = "";
  const zs = treffer(), k = kopf(zs), seg = (v, t) => '<button class="' + (f.status === v ? "active" : "") + '" aria-pressed="' + (f.status === v) + '" onclick="TMX.plSet(\'status\',\'' + v + "')\">" + t + "</button>";
  const chip = (v, t) => '<button class="' + (f.jahr === v ? "on" : "") + '" aria-pressed="' + (f.jahr === v) + '" onclick="TMX.plSet(\'jahr\',\'' + v + "')\">" + t + "</button>";
  ui.render('<div class="tmx-dash tmx-seite"><div class="tmx-dash-in">' +
    '<div class="tmx-leiste"><input class="tmx-in tmx-suche" id="tmx-pl-q" type="search" placeholder="Projekt, Nummer oder Firma suchen" value="' + esc(f.q) + '" oninput="TMX.plSuche(this.value)" aria-label="Projekte durchsuchen">' +
      (js.length ? '<div class="tmx-chips tmx-jahre" role="group" aria-label="Jahr">' + chip("", "Alle Jahre") + js.map((j) => chip(j, j)).join("") + "</div>" : "") +
      '<div class="tmx-seg" role="group" aria-label="Status">' + seg("aktiv", "Aktive") + seg("archiviert", "Archivierte") + seg("alle", "Alle") + "</div>" +
      '<button class="tmx-btn pri tmx-leiste-r" data-action="new-projekt">+ Neues Projekt</button></div>' +
    '<section class="tmx-dcard flush tmx-plkarte"><div class="tmx-plinfo"><b id="tmx-pl-n">' + k[0] + '</b> <span id="tmx-pl-sub">' + k[1] + '</span></div><div id="tmx-pl-body">' + liste(zs) + "</div></section></div></div>");
};
X.plSet = (k, v) => { X.pl[k] = v; ctrl.render(); };
// Dieselbe Spalte noch einmal: Richtung umkehren. Beträge beginnen mit dem grössten.
X.plSort = (k) => { const f = X.pl; if (f.sort === k) f.ab = !f.ab; else { f.sort = k; f.ab = k === "offen"; } X.plSuche(f.q); };
// Suche und Sortierung: nur die Liste neu zeichnen, damit das Suchfeld den Cursor behält
X.plSuche = (v) => { X.pl.q = v; const b = document.getElementById("tmx-pl-body"); if (!b) return; const zs = treffer(), k = kopf(zs); b.innerHTML = liste(zs);
  document.getElementById("tmx-pl-n").textContent = k[0]; document.getElementById("tmx-pl-sub").textContent = k[1]; };

// Projektseite: Die Seitenspalte entfällt. Zurück führt zur Liste, Schwesterprojekte derselben Firma liegen einen Klick entfernt.
const open1 = ctrl.openProjekt.bind(ctrl);
ctrl.openProjekt = function (id) { state.ui.pdMobDetail = true; return open1(id); };
X.after.push((r) => { if (r !== "projekt-detail") return;
  const p = U.proj(state.selection.projektId), hd = document.querySelector(".pd-proj-header"); if (!p || !hd || hd.querySelector(".tmx-pkopf")) return;
  // Der Firmenname im Projektkopf führt zur Firma (in der Projektliste öffnet er das Projekt)
  const fn = hd.querySelector(".pd-proj-sub span");
  if (fn && p.firmaLookupId) { fn.classList.add("tmx-pfirma"); fn.setAttribute("role", "link"); fn.tabIndex = 0; fn.title = "Firma öffnen";
    fn.onclick = (e) => { e.stopPropagation(); ctrl.openFirma(p.firmaLookupId); }; fn.onkeydown = (e) => { if (e.key === "Enter") fn.onclick(e); }; }
  const andere = state.enriched.projekte.filter((x) => x.id !== p.id && x.firmaLookupId && x.firmaLookupId === p.firmaLookupId && (!x.archiviert || p.archiviert)).sort(nachTitel);
  // Der Projektkopf klappt bei einem Klick die Kennzahlen ein. Die Knöpfe hier halten den Klick deshalb bei sich.
  hd.insertAdjacentHTML("afterbegin", '<div class="tmx-pkopf"><button class="tmx-back" onclick="event.stopPropagation();TMX.go(\'projekte\')">← Alle Projekte</button>' +
    (andere.length ? '<span class="tmx-geschw"><span>Weitere Projekte von ' + esc(p.firmaName) + ":</span>" + andere.map((x) => '<button class="tmx-z blue tmx-ptag" onclick="event.stopPropagation();ctrl.openProjekt(' + x.id + ')">' + esc(x.title) + "</button>").join("") + "</span>" : "") + "</div>");
});
})();
