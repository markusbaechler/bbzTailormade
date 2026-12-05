// TM-Erweiterung, Teil 10: Projektliste. Alle Projekte auf einer Seite, nach Firma gruppiert, mit Suche, Jahr und Status.
// Die bestehende App öffnet unter «Projekte» sofort das erste Projekt und führt die übrigen in einer Seitenspalte.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
const chf0 = (n) => "CHF " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
const AUS = ["abgesagt", "abgesagt-chf"];
const nachTitel = (a, b) => String(a.title || "").localeCompare(String(b.title || ""), "de"); // ein Projekt ohne Titel darf die Liste nicht abbrechen
X.pl = { q: "", status: "aktiv", jahr: "" };

// Jahre eines Projekts: jedes Jahr mit einem Einsatz oder Aufwand, dazu das Jahr aus der Projektnummer
const jahre = X.pJahre = (p) => { const s = new Set();
  (p.einsaetze || []).concat(p.konzeintraege || []).forEach((e) => { const d = h.toDateInput(e.datum); if (d) s.add(d.slice(0, 4)); });
  const m = /\b(20\d\d)\b/.exec(p.projektNr || ""); if (m) s.add(m[1]);
  return [...s].sort(); };
const stand = (p) => { const t = U.today(), alle = (p.einsaetze || []).filter((e) => !AUS.includes(e.einsatzStatus));
  return { n: alle.length, done: alle.filter((e) => h.toDateInput(e.datum) < t).length, next: alle.map((e) => h.toDateInput(e.datum)).filter((d) => d >= t).sort()[0] || null, offen: X.abrStand(p).betrag }; };
const imStatus = (p) => X.pl.status === "alle" || (X.pl.status === "archiviert") === !!p.archiviert;
const treffer = () => { const q = X.pl.q.trim().toLowerCase();
  return state.enriched.projekte.filter((p) => imStatus(p) && (!X.pl.jahr || jahre(p).includes(X.pl.jahr)) && (!q || [p.title, p.projektNr, p.firmaName].some((s) => String(s || "").toLowerCase().includes(q)))); };

const zeile = (p) => { const s = stand(p), pct = s.n ? Math.round(s.done / s.n * 100) : 0, text = s.done + " von " + s.n + " durchgeführt";
  return '<tr class="click" tabindex="0" role="link" data-pid="' + p.id + '" onclick="ctrl.openProjekt(' + p.id + ')" onkeydown="if(event.key===\'Enter\')ctrl.openProjekt(' + p.id + ')">' +
    "<td><b>" + esc(p.title) + "</b>" + (p.archiviert ? ' <span class="tmx-z gray">archiviert</span>' : "") + "<small>#" + esc(p.projektNr || p.id) + "</small></td>" +
    '<td class="jahr">' + jahre(p).map((j) => '<span class="tmx-z gray">' + j + "</span>").join(" ") + "</td>" +
    '<td class="bar">' + (s.n ? '<span class="tmx-meter" role="img" aria-label="' + text + '"><i style="width:' + pct + '%"></i></span><small>' + text + "</small>" : "<small>noch kein Einsatz</small>") + "</td>" +
    "<td>" + (s.next ? U.wt(s.next) + ", " + U.dmy(s.next) : '<span class="tmx-mute">—</span>') + "</td>" +
    '<td class="num">' + (s.offen ? chf0(s.offen) : '<span class="tmx-mute">—</span>') + "</td></tr>"; };
const liste = () => { const ps = treffer();
  if (!ps.length) return '<div class="tmx-hint" style="padding:22px 20px">' + (state.enriched.projekte.some(imStatus) ? "Kein Projekt passt zu dieser Auswahl." : "Noch kein Projekt vorhanden.") + "</div>";
  const g = {}; ps.forEach((p) => { const k = p.firmaName || "Ohne Firma"; (g[k] = g[k] || []).push(p); });
  return '<div class="tmx-tscroll"><table class="tmx-table tmx-ptab"><thead><tr><th>Projekt</th><th class="jahr">Jahr</th><th class="bar">Einsätze</th><th>Nächster Einsatz</th><th class="num">Bereit zur Abrechnung</th></tr></thead><tbody>' +
    Object.keys(g).sort((a, b) => a.localeCompare(b, "de")).map((fn) => { const fid = g[fn][0].firmaLookupId;
      return '<tr class="grp"><td colspan="5">' + (fid ? '<button class="tmx-klink" onclick="ctrl.openFirma(' + fid + ')">' + esc(fn) + "</button>" : "<b>" + esc(fn) + "</b>") + (g[fn].length > 1 ? '<span class="cnt">' + g[fn].length + " Projekte</span>" : "") + "</td></tr>" +
        g[fn].sort(nachTitel).map(zeile).join(""); }).join("") + "</tbody></table></div>"; };
const kopf = () => { const ps = treffer(), f = new Set(ps.map((p) => p.firmaName || "")).size; return [ps.length, ps.length ? "bei " + f + (f === 1 ? " Firma" : " Firmen") : ""]; };

X.views.projekte = () => { const f = X.pl, js = [...new Set(state.enriched.projekte.filter(imStatus).flatMap(jahre))].sort().reverse();
  if (f.jahr && !js.includes(f.jahr)) f.jahr = "";
  const k = kopf(), seg = (v, t) => '<button class="' + (f.status === v ? "active" : "") + '" aria-pressed="' + (f.status === v) + '" onclick="TMX.plSet(\'status\',\'' + v + "')\">" + t + "</button>";
  const chip = (v, t) => '<button class="' + (f.jahr === v ? "on" : "") + '" aria-pressed="' + (f.jahr === v) + '" onclick="TMX.plSet(\'jahr\',\'' + v + "')\">" + t + "</button>";
  ui.render('<div class="tmx-dash tmx-seite"><div class="tmx-dash-in">' +
    '<div class="tmx-leiste"><input class="tmx-in tmx-suche" id="tmx-pl-q" type="search" placeholder="Projekt, Nummer oder Firma suchen" value="' + esc(f.q) + '" oninput="TMX.plSuche(this.value)" aria-label="Projekte durchsuchen">' +
      '<div class="tmx-seg" role="group" aria-label="Status">' + seg("aktiv", "Aktive") + seg("archiviert", "Archivierte") + seg("alle", "Alle") + "</div>" +
      '<button class="tmx-btn pri tmx-leiste-r" data-action="new-projekt">+ Neues Projekt</button></div>' +
    (js.length ? '<div class="tmx-chips tmx-jahre" role="group" aria-label="Jahr">' + chip("", "Alle Jahre") + js.map((j) => chip(j, j)).join("") + "</div>" : "") +
    '<section class="tmx-dcard flush"><div class="tmx-dcard-h"><b>Projekte <span class="cnt" id="tmx-pl-n">' + k[0] + '</span></b><span class="tmx-dnote" id="tmx-pl-sub">' + k[1] + '</span></div><div class="tmx-dcard-b" id="tmx-pl-body">' + liste() + "</div></section></div></div>");
};
X.plSet = (k, v) => { X.pl[k] = v; ctrl.render(); };
// Suche: nur die Liste neu zeichnen, damit das Suchfeld den Cursor behält
X.plSuche = (v) => { X.pl.q = v; const b = document.getElementById("tmx-pl-body"), k = kopf(); if (!b) return; b.innerHTML = liste();
  document.getElementById("tmx-pl-n").textContent = k[0]; document.getElementById("tmx-pl-sub").textContent = k[1]; };

// Projektseite: Die Seitenspalte entfällt. Zurück führt zur Liste, Schwesterprojekte derselben Firma liegen einen Klick entfernt.
const open1 = ctrl.openProjekt.bind(ctrl);
ctrl.openProjekt = function (id) { state.ui.pdMobDetail = true; return open1(id); };
X.after.push((r) => { if (r !== "projekt-detail") return;
  const p = U.proj(state.selection.projektId), hd = document.querySelector(".pd-proj-header"); if (!p || !hd || hd.querySelector(".tmx-pkopf")) return;
  const andere = state.enriched.projekte.filter((x) => x.id !== p.id && x.firmaLookupId && x.firmaLookupId === p.firmaLookupId && (!x.archiviert || p.archiviert)).sort(nachTitel);
  // Der Projektkopf klappt bei einem Klick die Kennzahlen ein. Die Knöpfe hier halten den Klick deshalb bei sich.
  hd.insertAdjacentHTML("afterbegin", '<div class="tmx-pkopf"><button class="tmx-back" onclick="event.stopPropagation();TMX.go(\'projekte\')">← Alle Projekte</button>' +
    (andere.length ? '<span class="tmx-geschw"><span>Weitere Projekte von ' + esc(p.firmaName) + ":</span>" + andere.map((x) => '<button class="tmx-z blue tmx-ptag" onclick="event.stopPropagation();ctrl.openProjekt(' + x.id + ')">' + esc(x.title) + "</button>").join("") + "</span>" : "") + "</div>");
});
})();
