// TM-Erweiterung, Teil 6: «Übersicht». Die Startseite beantwortet zwei Fragen: Was steht an? Was ist zu erledigen?
// Kennzahlen und die Tabelle je Projekt stehen unter «Projekte → Auswertung».
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
const chf0 = (n) => "CHF " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
const vor = (id) => U.name(id).split(" ")[0];
const icon = (k) => (X.icon && X.icon[k]) || "";
const datum = (d) => { const o = U.pd(d); return '<span class="tmx-date"><small>' + U.wt(d) + "</small><b>" + o.getDate() + "</b><small>" + U.monat(o.getMonth()).slice(0, 3) + "</small></span>"; };
const MAX_E = 10, MAX_A = 6;
X.ueb = { wer: "", mehr: false };

// Offene Aufgaben aus beiden Quellen in einer Form: Pendenzen zum Projekt und Aufgaben beim Kunden.
// «Meine» sind Pendenzen, für die ich zuständig bin, und Kundenaufgaben mit meinem Kürzel.
// «Alle» sind alle Pendenzen und die Kundenaufgaben bei Firmen mit einem aktiven Projekt.
const aufgaben = (nurIch, me, kz) => {
  const aktiv = new Set(state.enriched.projekte.filter((p) => !p.archiviert).map((p) => p.firmaLookupId).filter(Boolean));
  const pend = !X.feat.aufgaben ? [] : X.d.aufgaben.filter((a) => a.Status === "offen" && U.proj(a.ProjektId) && (!nurIch || a.ZustaendigId === me)).map((a) => { const p = U.proj(a.ProjektId);
    return { titel: a.Title, d: a.FaelligAm || "", ort: p ? p.title + " · " + p.firmaName : "Projekt", wer: a.ZustaendigId ? vor(a.ZustaendigId) : "", ab: "TMX.taskToggle(" + a.id + ")", auf: "TMX.pdNext='planauf';ctrl.openProjekt(" + a.ProjektId + ")" }; });
  const kunde = state.data.tasks.filter((a) => X.aufgOffen(a.status)).map((a) => { const c = U.contact(a.kontaktId); return { a, c, f: c ? state.data.firms.find((y) => y.id === c.firmaLookupId) : null }; })
    .filter((k) => nurIch ? !!kz && k.a.leadbbz === kz : !!k.c && aktiv.has(k.c.firmaLookupId))
    .map((k) => ({ titel: k.a.title, d: U.dat(k.a.deadline), ort: [k.f ? k.f.title : "", k.c ? U.name(k.c.id) : ""].filter(Boolean).join(" · "), wer: k.a.leadbbz || "", ab: "TMX.aufgToggle(" + k.a.id + ")", auf: "TMX.aufgOpen({id:" + k.a.id + "})" }));
  return pend.concat(kunde);
};

X.views.uebersicht = () => {
  const F = X.feat, t = U.today(), me = U.me(), mo = U.montag(t), ende = U.add(mo, 13);
  const kommend = U.einsaetze().filter((x) => x.d >= t).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

  // ── Nächste Einsätze: diese und nächste Woche. Fehlt etwas, steht es direkt am Einsatz. ──
  let fenster = kommend.filter((x) => x.d <= ende); const ersatz = !fenster.length && kommend.length > 0;
  if (ersatz) fenster = kommend.slice(0, 5);
  const gezeigt = fenster.slice(0, MAX_E), spaeterOffen = kommend.filter((x) => !x.lead && x.d > ende && x.d <= U.add(t, 60) && !gezeigt.includes(x));
  const zeile = (x) => { const flag = !x.lead ? '<span class="tmx-z red">Referent offen</span>' : U.zOffen(x) ? '<span class="tmx-z plan">Zusage offen</span>' : "";
    return '<button class="tmx-drow" onclick="TMX.calJump(' + x.id + ",'" + x.d + '\')">' + datum(x.d) + '<span class="main"><b>' + esc(x.p ? x.p.title : "") + "</b><small>" +
      esc([x.p ? x.p.firmaName : "", x.e.title, x.beginn ? U.zeit(x) : U.umfang(x.e)].filter(Boolean).join(" · ")) + '</small></span><span class="who">' +
      (x.lead ? '<span class="n">' + esc([x.lead, x.co].filter(Boolean).map(vor).join(", ")) + "</span>" : "") + flag + "</span></button>"; };
  const gruppe = (titel, liste) => liste.length ? '<div class="tmx-wk">' + titel + "</div>" + liste.map(zeile).join("") : "";
  const so = U.add(mo, 6);
  const eHtml = !kommend.length ? '<div class="tmx-hint" style="padding:10px 0 4px">Kein kommender Einsatz geplant.</div>'
    : (ersatz ? gruppe("In den nächsten zwei Wochen ist nichts geplant. Danach:", gezeigt)
      : gruppe("Diese Woche · KW " + U.kw(t), gezeigt.filter((x) => x.d <= so)) + gruppe("Nächste Woche · KW " + U.kw(U.add(mo, 7)), gezeigt.filter((x) => x.d > so))) +
      gruppe("Später · noch ohne Referent", spaeterOffen.slice(0, 3)) +
      (fenster.length > MAX_E ? '<div class="tmx-hint" style="padding:10px 0 0">und ' + (fenster.length - MAX_E) + " weitere in diesen zwei Wochen. Sie stehen im Kalender.</div>" : "");

  // ── Aufgaben: überfällig oder in den nächsten 14 Tagen fällig ──
  const kz = X.meinLead ? X.meinLead("tasks", "Leadbbz") : "", kannIch = !!((me && F.aufgaben) || kz), u = X.ueb;
  if (!u.wer || (u.wer === "ich" && !kannIch)) u.wer = kannIch ? "ich" : "alle";
  const nurIch = u.wer === "ich", alle = aufgaben(nurIch, me, kz), bis = U.add(t, 14);
  const faellig = alle.filter((a) => a.d && a.d <= bis).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0), rest = alle.length - faellig.length;
  const aZeile = (a) => { const spaet = a.d < t;
    return '<div class="tmx-taskrow"><label class="tmx-task"><input type="checkbox" onchange="' + a.ab + '" aria-label="Als erledigt markieren"><span><b>' + esc(a.titel) + "</b><small>" + esc([a.ort, nurIch ? "" : a.wer].filter(Boolean).join(" · ")) +
      '</small><small class="' + (spaet ? "late" : "") + '">' + (spaet ? "überfällig seit " + U.dm(a.d) : a.d === t ? "heute fällig" : "fällig am " + U.dm(a.d)) + '</small></span></label><button class="tmx-btn link" onclick="' + a.auf + '">Öffnen</button></div>'; };
  const aHtml = (faellig.length ? (u.mehr ? faellig : faellig.slice(0, MAX_A)).map(aZeile).join("") +
      (faellig.length > MAX_A && !u.mehr ? '<button class="tmx-btn link tmx-mehr" onclick="TMX.uebSet(\'mehr\',true)">Alle ' + faellig.length + " anzeigen</button>" : "")
    : '<div class="tmx-ok">' + icon("haken") + "<span>Nichts fällig in den nächsten 14 Tagen.</span></div>") +
    (rest ? '<div class="tmx-hint" style="padding:10px 0 0">' + rest + (rest === 1 ? " weitere Aufgabe ist später fällig oder ohne Termin. Sie steht" : " weitere Aufgaben sind später fällig oder ohne Termin. Sie stehen") + " im Projekt oder bei der Firma.</div>" : "");
  const seg = (v, text) => '<button class="' + (u.wer === v ? "active" : "") + '" aria-pressed="' + (u.wer === v) + '" onclick="TMX.uebSet(\'wer\',\'' + v + "')\">" + text + "</button>";

  // ── Abrechnung: eine Zeile, der Rest steht im Bereich «Abrechnung» ──
  const ab = state.enriched.projekte.filter((p) => !p.archiviert).map((p) => X.abrStand(p)).filter((s) => s.e.length || s.k.length), abSumme = ab.reduce((s, x) => s + x.betrag, 0);

  const heute = U.pd(t), tag = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][heute.getDay()] + ", " + heute.getDate() + ". " + U.monat(heute.getMonth()) + " " + heute.getFullYear();
  const std = new Date().getHours(), wer = me ? vor(me) : U.meName().split(/[\s,]+/)[0] || "", gruss = (std < 11 ? "Guten Morgen" : std < 18 ? "Guten Tag" : "Guten Abend") + (wer ? ", " + esc(wer) : "");

  ui.render('<div class="tmx-dash tmx-start"><div class="tmx-dash-in">' +
    '<header class="tmx-dash-h"><div><p>' + tag + " · KW " + U.kw(t) + "</p><h1>" + gruss + "</h1></div></header>" +
    '<div class="tmx-dgrid"><div class="tmx-dcol">' +
      '<section class="tmx-dcard" id="tmx-ueb-einsaetze"><div class="tmx-dcard-h"><b>Nächste Einsätze</b><button class="tmx-dlink" onclick="TMX.go(\'planen\')">Zum Kalender' + icon("pfeil") + '</button></div><div class="tmx-dcard-b">' + eHtml + "</div></section></div>" +
    '<div class="tmx-dcol">' +
      '<section class="tmx-dcard" id="tmx-ueb-aufgaben"><div class="tmx-dcard-h"><b>' + (nurIch ? "Meine Aufgaben" : "Aufgaben") + ' <span class="cnt">' + faellig.length + "</span></b>" +
        (kannIch ? '<div class="tmx-seg klein" role="group" aria-label="Aufgaben von">' + seg("ich", "Meine") + seg("alle", "Alle") + "</div>" : "") + '</div><div class="tmx-dcard-b">' + aHtml + "</div></section>" +
      (ab.length ? '<button class="tmx-dcard tmx-kurzkarte" id="tmx-ueb-abr" onclick="TMX.admin()"><span><small>Bereit zur Abrechnung</small><b>' + chf0(abSumme) + "</b><small>in " + ab.length + (ab.length === 1 ? " Projekt" : " Projekten") + '</small></span><span class="go">Abrechnen' + icon("pfeil") + "</span></button>" : "") +
    "</div></div></div></div>");
};
X.uebSet = (k, v) => { X.ueb[k] = v; if (k === "wer") X.ueb.mehr = false; ctrl.render(); };
})();
