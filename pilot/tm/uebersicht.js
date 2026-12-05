// TM-Erweiterung, Teil 6: «Übersicht». Startseite mit Kennzahlen, dem, was Aufmerksamkeit braucht, und allen aktiven Projekten.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
const zahl = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
const chf0 = (n) => "CHF " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
const vor = (id) => U.name(id).split(" ")[0];
const icon = (k) => (X.icon && X.icon[k]) || "";
const av = (id, cls) => '<span class="tmx-av ' + (cls || "") + '" title="' + esc(U.name(id)) + '">' + esc(U.ini(id)) + "</span>";
const tile = (ic, label, val, sub, warn, js) => "<" + (js ? 'button onclick="' + js + '"' : "div") + ' class="tmx-stat"><span class="tmx-stat-ic">' + icon(ic) + '</span><span class="tmx-stat-l">' + label + '</span><span class="tmx-stat-v">' + val + '</span><span class="tmx-stat-s' + (warn ? " warn" : "") + '">' + sub + "</span></" + (js ? "button" : "div") + ">";
const card = (titel, cnt, body, link, cls) => '<section class="tmx-dcard' + (cls ? " " + cls : "") + '"><div class="tmx-dcard-h"><b>' + titel + (cnt == null ? "" : ' <span class="cnt">' + cnt + "</span>") + "</b>" + (link || "") + '</div><div class="tmx-dcard-b">' + body + "</div></section>";
const link = (text, js) => '<button class="tmx-dlink" onclick="' + js + '">' + text + icon("pfeil") + "</button>";
// Balken: Füllung trägt die Dringlichkeit, die Spur ist dieselbe Farbe in hell
const meter = (pct, titel, sev) => '<span class="tmx-meter' + (sev ? " " + sev : "") + '" role="img" aria-label="' + esc(titel) + '" title="' + esc(titel) + '"><i style="width:' + Math.max(0, Math.min(100, Math.round(pct))) + '%"></i></span>';
const datum = (d) => { const o = U.pd(d); return '<span class="tmx-date"><small>' + U.wt(d) + "</small><b>" + o.getDate() + "</b><small>" + U.monat(o.getMonth()).slice(0, 3) + "</small></span>"; };

X.views.uebersicht = () => {
  const F = X.feat, t = U.today(), me = U.me(), z = X.zeitraum(), rows = X.awRows(z), all = U.einsaetze();
  const aktiv = state.enriched.projekte.filter((p) => !p.archiviert), fids = new Set(aktiv.map((p) => p.firmaLookupId).filter(Boolean)), firmen = fids.size;
  const kommend = all.filter((x) => x.d >= t).sort((a, b) => a.d < b.d ? -1 : 1), bald = kommend.filter((x) => x.d <= U.add(t, 30));
  const ohne = kommend.filter((x) => !x.lead), zus = kommend.filter((x) => U.zOffen(x) && x.d <= U.add(t, 14));
  const bis = U.add(t, 14), meine = F.aufgaben ? X.d.aufgaben.filter((a) => a.ZustaendigId === me && a.Status === "offen" && a.FaelligAm && a.FaelligAm <= bis) : [], spaet = meine.filter((a) => a.FaelligAm < t).length;
  const abg = rows.reduce((s, r) => s + r.abg, 0), off = rows.reduce((s, r) => s + r.off, 0), offDone = rows.reduce((s, r) => s + r.offDone, 0), geplant = off - offDone, total = abg + off;
  // Offene CRM-Aufgaben bei Kunden mit aktivem Projekt
  const kundA = state.data.tasks.filter((a) => X.aufgOffen(a.status)).map((a) => { const c = U.contact(a.kontaktId); return c && fids.has(c.firmaLookupId) ? { a, c, d: U.dat(a.deadline) } : null; }).filter(Boolean).sort((x, y) => (x.d || "9") < (y.d || "9") ? -1 : 1);
  const kundSpaet = kundA.filter((k) => k.d && k.d < t).length;

  // Was Aufmerksamkeit braucht: nur Abweichungen, kein Normalfall
  const acht = ohne.map((x) => ['<span class="tmx-z red">Referent offen</span>', U.wt(x.d) + ", " + U.dmy(x.d) + " · " + (x.p ? x.p.title : ""), [x.e.title, x.p ? x.p.firmaName : ""].filter(Boolean).join(" · "), "TMX.calJump(" + x.id + ",'" + x.d + "')"])
    .concat(zus.map((x) => { const wer = [x.zL !== "bestätigt" ? x.lead : null, x.co && x.zC !== "bestätigt" ? x.co : null].filter(Boolean).map(U.name).join(" und ");
      return ['<span class="tmx-z plan">Zusage offen</span>', U.wt(x.d) + ", " + U.dmy(x.d) + " · " + (x.p ? x.p.title : ""), wer + " noch nicht bestätigt", "TMX.calJump(" + x.id + ",'" + x.d + "')"]; }))
    .concat(aktiv.filter((p) => p.konzBudgetH && p.konzStunden / p.konzBudgetH >= 0.8).map((p) => { const pct = Math.round(p.konzStunden / p.konzBudgetH * 100);
      return ['<span class="tmx-z ' + (pct >= 100 ? "red" : "plan") + '">Konzeptionsbudget</span>', p.title + " · " + p.firmaName, zahl(p.konzStunden) + " von " + zahl(p.konzBudgetH) + " Std. erfasst (" + pct + " %)", "TMX.openProjektReal(" + p.id + ",'konzeption')"]; }));
  const zeile = (a) => '<button class="tmx-drow" onclick="' + a[3] + '"><span class="tag">' + a[0] + '</span><span class="main"><b>' + esc(a[1]) + "</b><small>" + esc(a[2]) + '</small></span><span class="go" aria-hidden="true">' + icon("pfeil") + "</span></button>";
  const achtHtml = acht.length ? acht.map(zeile).join("")
    : '<div class="tmx-ok">' + icon("haken") + "<span>Nichts offen. Alle kommenden Einsätze sind besetzt" + (F.zusagen ? ", die Zusagen der nächsten 14 Tage liegen vor." : ".") + "</span></div>";
  const naechste = kommend.slice(0, 5).map((x) => '<button class="tmx-drow" onclick="TMX.calJump(' + x.id + ",'" + x.d + '\')">' + datum(x.d) + '<span class="main"><b>' + esc(x.p ? x.p.title : "") + "</b><small>" + esc([x.beginn ? U.zeit(x) : U.umfang(x.e), x.p ? x.p.firmaName : "", x.e.title].filter(Boolean).join(" · ")) + "</small></span>" +
    '<span class="who">' + (x.lead ? '<span class="tmx-avs">' + av(x.lead) + (x.co ? av(x.co, "co") : "") + "</span><span>" + esc([x.lead, x.co].filter(Boolean).map(vor).join(", ")) + "</span>" : '<span class="tmx-z red">Referent offen</span>') + "</span></button>").join("") || '<div class="tmx-hint" style="padding:10px 0 4px">Kein kommender Einsatz geplant.</div>';
  const kundHtml = kundA.length ? kundA.slice(0, 6).map((k) => { const f = state.data.firms.find((y) => y.id === k.c.firmaLookupId);
      return zeile([!k.d ? '<span class="tmx-z gray">ohne Termin</span>' : k.d < t ? '<span class="tmx-z red">überfällig</span>' : '<span class="tmx-z plan">fällig ' + U.dm(k.d) + "</span>", k.a.title, [f ? f.title : "", U.name(k.c.id), k.a.leadbbz].filter(Boolean).join(" · "), "ctrl.openFirma(" + k.c.firmaLookupId + ")"]); }).join("") +
      (kundA.length > 6 ? '<div class="tmx-hint" style="padding:8px 0 0">und ' + (kundA.length - 6) + " weitere. Sie stehen auf der Seite der jeweiligen Firma.</div>" : "")
    : '<div class="tmx-ok">' + icon("haken") + "<span>Keine offene Aufgabe bei Kunden mit aktivem Projekt.</span></div>";

  const tabelle = rows.map((r) => { const p = r.p, tage = r.std / 8, kp = r.rahmen ? tage / r.rahmen * 100 : 0;
    return '<tr class="click" onclick="ctrl.openProjekt(' + p.id + ')"><td><b>' + esc(p.title) + "</b><small>" + esc(p.firmaName) + " · #" + esc(p.projektNr || p.id) + "</small></td>" +
      "<td>" + (r.next ? U.wt(r.next) + ", " + U.dmy(r.next) : '<span class="tmx-mute">keiner geplant</span>') + "</td>" +
      '<td class="bar">' + meter(r.n ? r.done / r.n * 100 : 0, r.done + " von " + r.n + " Einsätzen durchgeführt") + "<small>" + r.done + " von " + r.n + " durchgeführt</small></td>" +
      '<td class="bar">' + (r.rahmen ? meter(kp, zahl(tage) + " von " + zahl(r.rahmen) + " Tagen Konzeption erfasst (" + Math.round(kp) + " %)", kp >= 100 ? "crit" : kp >= 80 ? "warn" : "") + "<small>" + zahl(tage) + " von " + zahl(r.rahmen) + " Tagen</small>"
        : '<small class="solo">' + zahl(tage) + " Tage erfasst · Rahmen offen</small>") + "</td>" +
      '<td class="num">' + chf0(r.abg) + '</td><td class="num">' + chf0(r.off) + "</td></tr>"; }).join("");
  const opt = (v, text) => '<option value="' + v + '"' + (X.aw.periode === v ? " selected" : "") + ">" + text + "</option>";
  const zeitraum = '<label class="tmx-zr"><span>Zeitraum</span><select class="tmx-in" onchange="TMX.awSet(\'periode\', this.value)">' + opt("auto", "Standard (" + X.zeitraum("auto").label + ")") + opt("halb", "Letzte sechs Monate") + opt("jahr", "Kalenderjahr " + new Date().getFullYear()) + opt("alles", "Alle Einträge") + "</select></label>";
  const heute = U.pd(t), tag = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][heute.getDay()] + ", " + heute.getDate() + ". " + U.monat(heute.getMonth()) + " " + heute.getFullYear();
  const std = new Date().getHours(), wer = me ? vor(me) : U.meName().split(/[\s,]+/)[0] || "", gruss = (std < 11 ? "Guten Morgen" : std < 18 ? "Guten Tag" : "Guten Abend") + (wer ? ", " + esc(wer) : "");

  // Umsatz: eine Zahl, darunter ein Balken mit drei Teilen und den Beträgen daneben
  const teil = (v, cls, label) => v > 0 ? '<i class="' + cls + '" style="flex:' + Math.round(v) + ' 1 0" title="' + label + ": " + chf0(v) + '"></i>' : "";
  const leg = (cls, label, v) => '<div class="tmx-leg"><i class="' + cls + '"></i><span>' + label + "</span><b>" + chf0(v) + "</b></div>";
  const umsatz = '<section class="tmx-stat wide"><span class="tmx-stat-l">Umsatz · ' + esc(z.label) + '</span><span class="tmx-stat-v">' + chf0(total) + "</span>" +
    (total > 0 ? '<div class="tmx-split" role="img" aria-label="Umsatz nach Stand der Abrechnung">' + teil(abg, "s1", "Abgerechnet") + teil(offDone, "s2", "Durchgeführt, noch nicht abgerechnet") + teil(geplant, "s0", "Geplant") + "</div>" : "") +
    '<div class="tmx-legs">' + leg("s1", "Abgerechnet", abg) + leg("s2", "Durchgeführt, noch nicht abgerechnet", offDone) + leg("s0", "Geplant", geplant) + "</div></section>";
  const kachel3 = F.aufgaben ? tile("haken", "Meine Pendenzen", meine.length, spaet ? spaet + " überfällig" : "fällig bis " + U.dm(bis), spaet > 0)
    : tile("haken", "Aufgaben bei Kunden", kundA.length, kundSpaet ? kundSpaet + " überfällig" : "bei Kunden mit aktivem Projekt", kundSpaet > 0);

  ui.render('<div class="tmx-dash"><div class="tmx-dash-in">' +
    '<header class="tmx-dash-h"><div><p>' + tag + " · KW " + U.kw(t) + "</p><h1>" + gruss + "</h1></div>" + zeitraum + "</header>" +
    '<div class="tmx-stats">' +
      tile("projekte", "Aktive Projekte", aktiv.length, "bei " + firmen + (firmen === 1 ? " Firma" : " Firmen"), false, "TMX.go('projekte')") +
      tile("planen", "Einsätze, nächste 30 Tage", bald.length, ohne.length || zus.length ? [ohne.length ? ohne.length + " ohne Referent" : "", zus.length ? zus.length + (zus.length === 1 ? " Zusage offen" : " Zusagen offen") : ""].filter(Boolean).join(" · ") : "alle besetzt", ohne.length > 0, "TMX.go('planen')") +
      kachel3 + umsatz + "</div>" +
    '<div class="tmx-dgrid"><div class="tmx-dcol">' + card("Braucht Aufmerksamkeit", acht.length, achtHtml) + card("Nächste Einsätze", null, naechste, link("Zum Kalender", "TMX.go('planen')")) + "</div>" +
      '<div class="tmx-dcol">' + (F.aufgaben ? card("Meine Pendenzen", meine.length, '<div style="padding-top:4px">' + X.pendenzen(bis) + "</div>") : "") +
        card("Aufgaben bei Projektkunden", kundA.length, kundHtml, link("Zu den Firmen", "TMX.go('firmen')")) + "</div></div>" +
    card("Projekte im Überblick", rows.length, '<div class="tmx-tscroll"><table class="tmx-table"><thead><tr><th>Projekt</th><th>Nächster Einsatz</th><th>Einsätze</th><th>Konzeption</th><th class="num">Abgerechnet</th><th class="num">Noch nicht abgerechnet</th></tr></thead><tbody>' + tabelle + "</tbody></table></div>",
      '<span class="tmx-dnote">' + esc(z.label) + "</span>", "flush") +
    "</div></div>");
};
})();
