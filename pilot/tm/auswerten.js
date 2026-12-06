// TM-Erweiterung, Teil 5: Zahlen je Projekt (Rahmen, abgerechnet, offen) und die Seite «Projekte → Auswertung».
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
// Zeitraum-Regel: von Januar bis Juni die letzten sechs Monate, von Juli bis Dezember das laufende Kalenderjahr
X.zeitraum = (mode) => { const t = new Date(), y = t.getFullYear(); mode = mode || X.aw.periode;
  if (mode === "alles") return { von: "0000-00-00", bis: "9999-12-31", label: "Alle Einträge" };
  if (mode === "jahr" || (mode === "auto" && t.getMonth() >= 6)) return { von: y + "-01-01", bis: y + "-12-31", label: "Kalenderjahr " + y };
  const von = U.iso(new Date(y, t.getMonth() - 6, t.getDate())); return { von, bis: U.today(), label: "Letzte sechs Monate" };
};
X.awRows = (z) => { const inR = (d) => { const s = h.toDateInput(d); return s >= z.von && s <= z.bis; }, t = U.today();
  return state.enriched.projekte.filter((p) => !p.archiviert).sort((a, b) => (a.firmaName + a.title).localeCompare(b.firmaName + b.title)).map((p) => {
    const alle = (p.einsaetze || []).filter((e) => !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)), es = alle.filter((e) => inR(e.datum)), ks = (p.konzeintraege || []).filter((k) => inR(k.datum));
    // Der Rahmen gilt für das ganze Projekt, darum zählt für den Balken der Aufwand über alle Jahre
    const std = (p.konzeintraege || []).reduce((s, k) => s + (k.aufwandStunden || 0), 0), done = es.filter((e) => h.toDateInput(e.datum) < t).length;
    // Beträge wie in der Abrechnung: Ein Einsatz «abgesagt mit Kostenfolge» wird verrechnet und zählt mit, als Einsatz gezählt wird er nicht
    const geld = (p.einsaetze || []).filter((e) => e.einsatzStatus !== "abgesagt" && inR(e.datum));
    const posten = geld.filter((e) => e.abrechnung !== "keine Verrechnung").map((e) => [(e.totalBetrag || 0) + (e.spesenBerechnet || 0), e.abrechnung === "abgerechnet", h.toDateInput(e.datum) < t]) // mit Wegspesen, wie die Abrechnung
      .concat(ks.filter((k) => k.verrechenbar === "verrechenbar").map((k) => [k.anzeigeBetrag || 0, k.abrechnung === "abgerechnet", true]));
    const sum = (f) => posten.filter(f).reduce((s, x) => s + x[0], 0);
    const next = alle.map((e) => h.toDateInput(e.datum)).filter((d) => d >= t).sort()[0] || null;
    return { p, n: es.length, done, std, rw: X.richtwert(p.id), rahmen: p.konzeptionsrahmenTage, abg: sum((x) => x[1]), off: sum((x) => !x[1]), offDone: sum((x) => !x[1] && x[2]), next };
  }); };
X.awSet = (k, v) => { X.aw[k] = v; ctrl.render(); };

// ── Seite «Auswertung»: Umsatz im Zeitraum und je Projekt der Stand von Einsätzen, Konzeption und Abrechnung ──
const zahl = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
const chf0 = (n) => "CHF " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
// Balken: Füllung trägt die Dringlichkeit, die Spur ist dieselbe Farbe in hell
const meter = (pct, titel, sev) => '<span class="tmx-meter' + (sev ? " " + sev : "") + '" role="img" aria-label="' + esc(titel) + '" title="' + esc(titel) + '"><i style="width:' + Math.max(0, Math.min(100, Math.round(pct))) + '%"></i></span>';
X.meter = meter;
X.views.auswertung = () => {
  const z = X.zeitraum(), rows = X.awRows(z), sum = (k) => rows.reduce((s, r) => s + r[k], 0);
  const abg = sum("abg"), off = sum("off"), offDone = sum("offDone"), geplant = off - offDone, total = abg + off;
  const opt = (v, text) => '<option value="' + v + '"' + (X.aw.periode === v ? " selected" : "") + ">" + text + "</option>";
  const teil = (v, cls, label) => v > 0 ? '<i class="' + cls + '" style="flex:' + Math.round(v) + ' 1 0" title="' + label + ": " + chf0(v) + '"></i>' : "";
  const leg = (cls, label, v) => '<div class="tmx-leg"><i class="' + cls + '"></i><span>' + label + "</span><b>" + chf0(v) + "</b></div>";
  const tabelle = rows.map((r) => { const p = r.p, tage = r.std / 8, kp = r.rahmen ? tage / r.rahmen * 100 : 0;
    return '<tr class="click" tabindex="0" role="link" onclick="ctrl.openProjekt(' + p.id + ')" onkeydown="if(event.key===\'Enter\')ctrl.openProjekt(' + p.id + ')"><td><span class="tmx-zl">' + X.firmaKachel(p.firmaName) + '<span class="tmx-zl-t"><b>' + esc(p.title) + "</b><small>" + esc(p.firmaName) + " · #" + esc(p.projektNr || p.id) + "</small></span></span></td>" +
      '<td class="bar">' + (r.n ? meter(r.done / r.n * 100, r.done + " von " + r.n + " Einsätzen durchgeführt") + "<small>" + r.done + " von " + r.n + " durchgeführt</small>" : '<small class="solo">kein Einsatz im Zeitraum</small>') + "</td>" +
      '<td class="bar">' + (r.rahmen ? meter(kp, zahl(tage) + " von " + zahl(r.rahmen) + " Tagen Konzeption erfasst (" + Math.round(kp) + " %)", kp >= 100 ? "crit" : kp >= 80 ? "warn" : "") + "<small>" + zahl(tage) + " von " + zahl(r.rahmen) + " Tagen" + (kp >= 100 ? " · Rahmen überschritten" : "") + "</small>"
        : '<small class="solo">' + zahl(tage) + " Tage erfasst · Rahmen offen</small>") + "</td>" +
      '<td class="num">' + chf0(r.abg) + '</td><td class="num">' + chf0(r.off) + "</td></tr>"; }).join("");
  ui.render('<div class="tmx-dash tmx-seite"><div class="tmx-dash-in">' +
    '<div data-kopf="k">' + rows.length + (rows.length === 1 ? " aktives Projekt" : " aktive Projekte") + " · " + esc(z.label) + "</div>" +
    '<div data-kopf="r" hidden><label class="tmx-fwahl tmx-zr"><span>Zeitraum</span><select id="tmx-aw-zeit" aria-label="Zeitraum" onchange="TMX.awSet(\'periode\', this.value)">' + opt("auto", "Standard (" + X.zeitraum("auto").label + ")") + opt("halb", "Letzte sechs Monate") + opt("jahr", "Kalenderjahr " + new Date().getFullYear()) + opt("alles", "Alle Einträge") + "</select></label></div>" +
    '<section class="tmx-stat wide tmx-umsatz"><div class="u-l"><span class="tmx-stat-l">Umsatz der aktiven Projekte · ' + esc(z.label) + '</span><span class="tmx-stat-v">' + chf0(total) + '</span></div><div class="u-r">' +
      (total > 0 ? '<div class="tmx-split" role="img" aria-label="Umsatz nach Stand der Abrechnung">' + teil(abg, "s1", "Abgerechnet") + teil(offDone, "s2", "Durchgeführt, noch nicht abgerechnet") + teil(geplant, "s0", "Geplant") + "</div>" : "") +
      '<div class="tmx-legs">' + leg("s1", "Abgerechnet", abg) + leg("s2", "Durchgeführt, noch nicht abgerechnet", offDone) + leg("s0", "Geplant", geplant) + "</div></div></section>" +
    '<section class="tmx-dcard flush"><div class="tmx-dcard-h"><b>Je Projekt <span class="cnt">' + rows.length + '</span></b><span class="tmx-dnote">' + esc(z.label) + '</span></div><div class="tmx-dcard-b">' +
      (rows.length ? '<div class="tmx-tscroll"><table class="tmx-table tmx-awtab"><thead><tr><th>Projekt</th><th>Einsätze</th><th>Konzeption</th><th class="num">Abgerechnet</th><th class="num">Noch nicht abgerechnet</th></tr></thead><tbody>' + tabelle + "</tbody></table></div>"
        : '<div class="tmx-hint" style="padding:6px 20px 14px">Kein aktives Projekt.</div>') + "</div></section></div></div>");
};
})();
