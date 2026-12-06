// TM-Erweiterung, Teil 11: «Abrechnung». Was sich jetzt abrechnen lässt und was zuletzt abgerechnet wurde.
// Erstellt wird die Abrechnung weiterhin auf der bestehenden Seite «Abrechnung erstellen».
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
const chf0 = (n) => "CHF " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
const OFFEN = ["offen", "zur Abrechnung"], sum = (l, f) => l.reduce((s, x) => s + (f(x) || 0), 0);
const anz = (n, eins, viele) => n + " " + (n === 1 ? eins : viele);

// Dieselbe Auswahl wie auf «Abrechnung erstellen», eingeschränkt auf Geleistetes:
// Einsätze mit Referent, die vorbei oder ausdrücklich «zur Abrechnung» markiert sind, und verrechenbarer Aufwand.
X.abrStand = (p) => { const t = U.today();
  const es = (p.einsaetze || []).filter((e) => e.einsatzStatus !== "abgesagt" && OFFEN.includes(e.abrechnung) && e.personLookupId);
  // Ein Einsatz ohne Datum gilt nicht als vorbei. Der Betrag enthält wie die Abrechnung selbst die Wegspesen.
  const vorbei = (x) => { const d = h.toDateInput(x.datum); return !!d && d < t; }, mitSpesen = (x) => (x.totalBetrag || 0) + (x.spesenBerechnet || 0);
  const e = es.filter((x) => vorbei(x) || x.abrechnung === "zur Abrechnung"), spaeter = es.filter((x) => !e.includes(x));
  const ks = p.konzeintraege || [], k = ks.filter((x) => x.verrechenbar === "verrechenbar" && OFFEN.includes(x.abrechnung));
  return { e, k, klaer: ks.filter((x) => x.verrechenbar === "Klärung nötig").length, betrag: sum(e, mitSpesen) + sum(k, (x) => x.anzeigeBetrag), spaeter: sum(spaeter, mitSpesen) };
};
// Öffnet die bestehende Seite «Abrechnung erstellen» für ein Projekt. Angekreuzt ist genau, was hier als bereit gezählt wurde.
X.abrStart = (pid) => { const p = U.proj(pid), s = p ? X.abrStand(p) : { e: [], k: [] };
  X.abrVon = pid; state.selection.projektId = pid; state.ui.aeTab = "einsaetze";
  state.ui.aeSelected = Object.assign(h.newAeSelected(), { einsaetze: new Set(s.e.map((x) => x.id)), konzeption: new Set(s.k.map((x) => x.id)) });
  ctrl.navigate("abrechnung-erstellen"); };
X.abrZeige = (id) => { state.ui.selectedAbrId = id; ctrl.navigate("abrechnungen"); };
// Wer von «Abzurechnen» kommt, geht mit «Zurück» und «Abbrechen» wieder dorthin. Aus dem Projekt bleibt der Weg wie bisher.
// Die Seite zeichnet sich bei jedem Reiterwechsel selbst neu, darum hängt das an ui.render.
X.abrVon = null;
const render0 = ui.render.bind(ui);
ui.render = function (html) { render0(html);
  if (state.filters.route !== "abrechnung-erstellen") { X.abrVon = null; return; }
  if (X.abrVon !== state.selection.projektId) return;
  const b = document.querySelector(".ae-back"), c = document.querySelector(".ae-btn-c");
  if (b) { b.textContent = "← Abzurechnen"; b.setAttribute("onclick", "ctrl.navigate('abrechnen')"); }
  if (c) c.setAttribute("onclick", "ctrl.navigate('abrechnen')");
};

const STATUS = { erstellt: "blue", versendet: "plan", bezahlt: "ok" };
X.views.abrechnen = () => {
  // Auch ein archiviertes Projekt steht hier, solange darin etwas abzurechnen ist: Sonst verschwände der Betrag mit dem Archivieren.
  const zeilen = state.enriched.projekte.map((p) => ({ p, s: X.abrStand(p) })).filter((x) => x.s.e.length || x.s.k.length)
    .sort((a, b) => b.s.betrag - a.s.betrag || String(a.p.title || "").localeCompare(String(b.p.title || ""), "de"));
  const total = sum(zeilen, (x) => x.s.betrag), jahr = new Date().getFullYear();
  const heute = U.today(), ohneRef = state.enriched.projekte.filter((p) => !p.archiviert).flatMap((p) => (p.einsaetze || []).filter((e) => !e.personLookupId && e.einsatzStatus !== "abgesagt" && OFFEN.includes(e.abrechnung) && h.toDateInput(e.datum) && h.toDateInput(e.datum) < heute));
  const abr = state.enriched.abrechnungen.slice().sort((a, b) => (h.toDate(b.datum) || 0) - (h.toDate(a.datum) || 0));
  const imJahr = abr.filter((a) => { const d = h.toDate(a.datum); return d && d.getFullYear() === jahr; }), unbezahlt = abr.filter((a) => (a.status || "erstellt") !== "bezahlt");
  const tile = (label, val, sub) => '<div class="tmx-stat"><span class="tmx-stat-l">' + label + '</span><span class="tmx-stat-v">' + val + '</span><span class="tmx-stat-s">' + sub + "</span></div>";

  const bereit = zeilen.length ? '<div class="tmx-tscroll"><table class="tmx-table tmx-atab bereit"><thead><tr><th>Projekt</th><th>Umfang</th><th class="num">Betrag</th><th></th></tr></thead><tbody>' +
    zeilen.map(({ p, s }) => '<tr><td><span class="tmx-zl">' + X.firmaKachel(p.firmaName) + '<span class="tmx-zl-t"><b>' + esc(p.title) + "</b><small>" + esc(p.firmaName || "") + " · #" + esc(p.projektNr || p.id) + (p.archiviert ? ' · <span class="tmx-z gray">archiviert</span>' : "") + "</small></span></span></td>" +
      "<td>" + [s.e.length ? anz(s.e.length, "Einsatz", "Einsätze") : "", s.k.length ? anz(s.k.length, "Aufwand", "Aufwände") : ""].filter(Boolean).join(" · ") +
        (s.klaer ? '<small class="warn">' + anz(s.klaer, "Aufwand", "Aufwände") + " mit «Klärung nötig»</small>" : "") + (s.spaeter ? "<small>später dazu: " + chf0(s.spaeter) + " geplant</small>" : "") + "</td>" +
      '<td class="num"><b>' + chf0(s.betrag) + "</b></td>" +
      '<td class="akt"><button class="tmx-btn pri" onclick="TMX.abrStart(' + p.id + ')">Abrechnung erstellen</button></td></tr>').join("") + "</tbody></table></div>"
    : '<div class="tmx-hint" style="padding:6px 20px 14px">Zurzeit ist nichts abzurechnen. Durchgeführte Einsätze und verrechenbarer Aufwand erscheinen hier von selbst.</div>';

  const letzte = abr.length ? '<div class="tmx-tscroll"><table class="tmx-table tmx-atab letzte"><thead><tr><th class="dat">Datum</th><th>Abrechnung</th><th>Stand</th><th class="num">Betrag</th></tr></thead><tbody>' +
    abr.slice(0, 6).map((a) => { const p = U.proj(a.projektLookupId), st = a.status || "erstellt";
      return '<tr class="click" tabindex="0" role="link" onclick="TMX.abrZeige(' + a.id + ')" onkeydown="if(event.key===\'Enter\')TMX.abrZeige(' + a.id + ')"><td class="dat">' + (h.toDateInput(a.datum) ? X.datumKachel(h.toDateInput(a.datum)) : "") + "</td>" +
        "<td><b>" + esc(a.title || "Abrechnung") + "</b><small>" + esc([p ? p.firmaName : "", a.projektTitle || (p ? p.title : "")].filter(Boolean).join(" · ")) + "</small></td>" +
        '<td><span class="tmx-z ' + (STATUS[st] || "gray") + '">' + esc(st) + '</span></td><td class="num">' + chf0(a.totalBetrag || 0) + "</td></tr>"; }).join("") + "</tbody></table></div>"
    : '<div class="tmx-hint" style="padding:6px 20px 14px">Noch keine Abrechnung erstellt.</div>';

  ui.render('<div class="tmx-dash tmx-seite"><div class="tmx-dash-in">' +
    '<div data-kopf="k">' + (zeilen.length ? anz(zeilen.length, "Projekt", "Projekte") + " bereit zur Abrechnung" : "Zurzeit ist nichts abzurechnen") + "</div>" +
    '<div class="tmx-stats drei">' + tile("Bereit zur Abrechnung", chf0(total), zeilen.length ? "in " + anz(zeilen.length, "Projekt", "Projekten") : "nichts offen") +
      tile("Abgerechnet " + jahr, chf0(sum(imJahr, (a) => a.totalBetrag)), anz(imJahr.length, "Abrechnung", "Abrechnungen")) +
      tile("Noch nicht bezahlt", chf0(sum(unbezahlt, (a) => a.totalBetrag)), anz(unbezahlt.length, "Abrechnung", "Abrechnungen")) + "</div>" +
    '<section class="tmx-dcard flush"><div class="tmx-dcard-h"><b>Bereit zur Abrechnung <span class="cnt">' + zeilen.length + '</span></b><span class="tmx-dnote">Durchgeführt und noch nicht abgerechnet</span></div><div class="tmx-dcard-b">' + bereit +
      // Durchgeführt, aber ohne Referent: Das lässt sich nicht abrechnen und soll nicht still fehlen
      (ohneRef.length ? '<div class="tmx-hint tmx-ohneref" style="padding:10px 20px 14px"><b>' + anz(ohneRef.length, "vergangener Einsatz", "vergangene Einsätze") + " ohne Referent</b> " + (ohneRef.length === 1 ? "fehlt" : "fehlen") + " hier (" + chf0(sum(ohneRef, (x) => (x.totalBetrag || 0) + (x.spesenBerechnet || 0))) +
        "). Abrechnen lässt sich ein Einsatz erst, wenn ein Referent eingetragen ist: " + ohneRef.slice(0, 6).map((x) => '<button class="tmx-klink" onclick="TMX.calJump(' + x.id + ",'" + h.toDateInput(x.datum) + "')\">" + esc(U.dmy(h.toDateInput(x.datum))) + "</button>").join(", ") + (ohneRef.length > 6 ? " und weitere" : "") + ".</div>" : "") + "</div></section>" +
    '<section class="tmx-dcard flush"><div class="tmx-dcard-h"><b>Zuletzt erstellt <span class="cnt">' + abr.length + "</span></b>" +
      (abr.length ? '<button class="tmx-dlink" onclick="ctrl.navigate(\'abrechnungen\')">Alle Abrechnungen →</button>' : "") + '</div><div class="tmx-dcard-b">' + letzte + "</div></section></div></div>");
};
})();
