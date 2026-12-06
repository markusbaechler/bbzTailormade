// TM-Erweiterung, Teil 2: Bereich «Kalender» (Woche, Monat, Quartal, Jahr; Referent offen, Zusagen und Uhrzeiten).
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, FN = window.tmF, E = X.L.einsaetze;
const av = (id, cls) => '<span class="tmx-av ' + (cls || "") + '" title="' + esc(U.name(id)) + '">' + esc(U.ini(id)) + "</span>";
const vor = (id) => U.name(id).split(" ")[0];
// «proj» ist das Projekt, auf das der Kalender eingeschränkt ist; «projTab» das Projekt, das als Reiter angeboten wird
const imProj = (x) => !X.cal.proj || (!!x.p && x.p.id === X.cal.proj);
const visible = (x) => imProj(x) && (!X.cal.person || x.lead === X.cal.person || x.co === X.cal.person);
const roh = (id) => state.data.einsaetze.find((r) => Number(r.id) === id) || {};
const namen = (x) => [x.lead, x.co].filter(Boolean).map(vor).join(", ");
const mit = (x, me) => !!me && (x.lead === me || x.co === me);
const zahlE = (n) => n + (n === 1 ? " Einsatz" : " Einsätze");
// Ein Satz je Einsatz, für Kurzinfo und Vorleseprogramme
const satz = (x) => [x.p ? x.p.title + " (" + x.p.firmaName + ")" : "", x.e.title, x.beginn ? U.zeit(x) : U.umfang(x.e), x.lead ? namen(x) : "Referent offen", U.zOffen(x) ? "Zusage offen" : ""].filter(Boolean).join(", ");

// Karte in Woche und Tagesliste: nur das Nötigste. Ein Hinweis erscheint nur, wenn etwas fehlt.
const card = (x, me) => {
  const flag = !x.lead ? '<span class="tmx-z red">Referent offen</span>' : U.zOffen(x) ? '<span class="tmx-z plan">Zusage offen</span>' : "";
  return '<button class="tmx-card' + (mit(x, me) ? " own" : "") + (x.lead ? "" : " open") + (X.cal.sel === x.id ? " sel" : "") + '" onclick="TMX.calSel(' + x.id + ')" aria-pressed="' + (X.cal.sel === x.id) + '">' +
    '<span class="tmx-card-m">' + esc(x.beginn ? U.zeit(x) : U.umfang(x.e)) + "</span>" +
    '<span class="tmx-card-t">' + esc(x.p ? x.p.title : "") + '</span><span class="tmx-card-s">' + esc(x.p ? x.p.firmaName : "") + "</span>" +
    (x.lead ? '<span class="tmx-card-p">' + esc(namen(x)) + "</span>" : "") + (flag ? '<span class="tmx-card-f">' + flag + "</span>" : "") + "</button>";
};

const detail = (x, imFenster) => {
  const F = X.feat, team = U.team();
  const person = (id, rolle, z, feld) => { const c = U.contact(id) || {};
    return '<div class="tmx-person"><div class="tmx-person-h">' + av(id, rolle === "Co-Lead" ? "co" : "") + "<div><b>" + esc(U.name(id)) + "</b><small>" + esc([rolle, c.funktion].filter(Boolean).join(" · ")) + "</small></div>" + (F.zusagen ? U.zBadge(z) : "") + "</div>" +
      '<div class="tmx-btns">' + (F.zusagen ? '<button class="tmx-btn blue" onclick="TMX.zusage(' + x.id + ",'" + feld + "')\">" + (z === "bestätigt" ? "Auf «geplant» zurücksetzen" : "Zusage bestätigen") + "</button>" : "") +
      (feld === "lead" && F.leadOffen ? '<button class="tmx-btn link" onclick="TMX.unassign(' + x.id + ')">entfernen</button>' : "") + "</div></div>"; };
  return '<div class="tmx-dp-sec"><div class="tmx-dp-title">' + esc(x.p ? x.p.title : "") + '</div><div class="tmx-dp-sub">' + esc(x.p ? x.p.firmaName + " · #" + (x.p.projektNr || x.p.id) : "") + "</div>" +
    '<div class="tmx-row"><span>Datum</span><span>' + U.wt(x.d) + ", " + U.dmy(x.d) + '</span></div><div class="tmx-row"><span>Beschreibung</span><span>' + esc(x.e.title || "—") + "</span></div>" +
    '<div class="tmx-row"><span>Umfang</span><span>' + esc(U.umfang(x.e)) + '</span></div><div class="tmx-row"><span>Ort</span><span>' + esc(x.e.ort || "—") + "</span></div></div>" +
    (F.zeiten ? '<div class="tmx-dp-sec"><div class="tmx-h">Uhrzeit (optional)</div><div class="tmx-time"><label>Beginn<input class="tmx-in" type="time" value="' + esc(x.beginn) + '" onblur="TMX.zeit(' + x.id + ",'BeginnTM',this.value)\"></label>" +
      '<label>Ende<input class="tmx-in" type="time" value="' + esc(x.ende) + '" onblur="TMX.zeit(' + x.id + ",'EndeTM',this.value)\"></label></div>" +
      '<div class="tmx-hint" style="padding:6px 0 0">' + (x.beginn ? "Im Kalender: " + esc(U.zeit(x)) : "Noch keine Uhrzeit. Im Kalender steht der Umfang.") + "</div></div>" : "") +
    '<div class="tmx-dp-sec"><div class="tmx-h">' + (F.zusagen ? "Besetzung und Zusagen" : "Besetzung") + "</div>" +
    (x.lead ? person(x.lead, "Lead", x.zL, "lead") : '<div class="tmx-openbox"><b>Referent noch offen</b><p>Der Einsatz ist geplant, aber noch niemand ist zugeteilt. Sobald jemand gefunden ist, hier zuteilen:</p><div class="tmx-btns">' +
      team.filter((id) => id !== x.co).map((id) => '<button class="tmx-btn" onclick="TMX.assign(' + x.id + "," + id + ')">' + esc(U.name(id)) + "</button>").join("") + '</div><p style="margin-top:8px">Eine andere Person lässt sich über «Bearbeiten» wählen.</p></div>') +
    (x.co ? person(x.co, "Co-Lead", x.zC, "co") : "") +
    (F.zusagen ? '<div class="tmx-hint" style="padding:0">Die Zusage darf auch für eine Netzwerkpartnerin oder einen Netzwerkpartner erfasst werden, zum Beispiel nach einem Telefonat.</div>' : "") + "</div>" +
    (imFenster ? "" : '<div class="tmx-dp-sec"><div class="tmx-btns"><button class="tmx-btn" onclick="ctrl.openEinsatzForm(' + x.id + ')">Bearbeiten</button><button class="tmx-btn" onclick="ctrl.openProjekt(' + (x.p ? x.p.id : 0) + ')">Zum Projekt</button></div></div>');
};
// Derselbe Einsatz als Fenster über der Seite, zum Beispiel im Projektplan: ansehen, zuteilen, Zusage und Uhrzeit ändern, ohne die Seite zu verlassen.
X.einsatzShow = (id) => { const x = U.einsaetze().find((y) => y.id === Number(id)); if (!x) { if (X.eSicht) X.close(); return; }
  X.form = null; X.eSicht = x.id;
  X.modal('<div class="tmx-modal tmx-einsatz" role="dialog" aria-modal="true" aria-label="Einsatz"><div class="tmx-modal-h"><div><b>Einsatz vom ' + U.wt(x.d) + ", " + U.dmy(x.d) + "</b><small>" + esc(x.p ? x.p.title + " · " + x.p.firmaName : "") + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b">' + detail(x, true) + "</div>" +
    '<div class="tmx-modal-f"><button class="tmx-btn" style="margin-right:auto" onclick="TMX.close();TMX.calJump(' + x.id + ",'" + x.d + '\')">Im Kalender zeigen</button><button class="tmx-btn" onclick="TMX.close()">Schliessen</button>' +
    '<button class="tmx-btn pri" id="tmx-e-bearb" onclick="ctrl.openEinsatzForm(' + x.id + ')">Bearbeiten</button></div></div>');
};
// Nach einer Änderung zeigt das offene Fenster den neuen Stand
X.after.push(() => { if (X.eSicht && document.querySelector(".tmx-einsatz")) X.einsatzShow(X.eSicht); });

// ── Ansichten: Woche, Monat, Quartal, Jahr ─────────────────────────────
const MODI = [["woche", "Woche"], ["monat", "Monat"], ["quartal", "Quartal"], ["jahr", "Jahr"]];
const tag1 = (y, m) => U.iso(new Date(y, m, 1)), tagL = (y, m) => U.iso(new Date(y, m + 1, 0));
const bereich = (c) => { const a = U.pd(c.anchor), y = a.getFullYear(), m = a.getMonth();
  if (c.mode === "woche") { const mo = U.montag(c.anchor); return { von: mo, bis: U.add(mo, 6), titel: "KW " + U.kw(mo), zusatz: U.dm(mo) + " bis " + U.dmy(U.add(mo, 6)) }; }
  if (c.mode === "quartal") { const q = Math.floor(m / 3); return { von: tag1(y, q * 3), bis: tagL(y, q * 3 + 2), titel: (q + 1) + ". Quartal " + y, zusatz: U.monat(q * 3) + " bis " + U.monat(q * 3 + 2), y, m: q * 3 }; }
  if (c.mode === "jahr") return { von: y + "-01-01", bis: y + "-12-31", titel: "Jahr " + y, zusatz: "", y, m: 0 };
  return { von: tag1(y, m), bis: tagL(y, m), titel: U.monat(m) + " " + y, zusatz: "", y, m };
};
// Belegung eines Tages als Klassen: Anzahl in drei Stufen, dazu «Referent offen»
const last = (es) => (es.length ? " n" + Math.min(es.length, 3) : "") + (es.some((x) => !x.lead) ? " open" : "");

// Monat gross: jeder Einsatz mit Kunde (oben), Projekt und Namen (darunter)
const monatGross = (y, m, tage, t, me, alle) => { const first = tag1(y, m), lastD = tagL(y, m), start = U.montag(first), c = X.cal;
  const zeile = (x) => '<button class="tmx-ev' + (mit(x, me) ? " own" : "") + (x.lead ? (U.zOffen(x) ? " q" : "") : " open") + (c.sel === x.id ? " sel" : "") + '" onclick="TMX.calSel(' + x.id + ')" title="' + esc(satz(x)) + '">' +
    '<span class="f">' + esc(x.p ? x.p.firmaName : "") + '</span><span class="t">' + esc(x.p ? x.p.title : x.e.title || "") + '</span><span class="p">' + (x.lead ? esc(namen(x)) + (U.zOffen(x) ? " ?" : "") : "offen") + "</span></button>";
  let html = '<div class="tmx-mg"><div class="tmx-mg-h"><span class="kw">KW</span><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>';
  for (let w = 0; w < 6; w++) { const mo = U.add(start, w * 7); if (mo > lastD) break;
    html += '<div class="tmx-mg-w"><button class="kw" onclick="TMX.calWoche(\'' + mo + '\')" title="Woche anzeigen" aria-label="Kalenderwoche ' + U.kw(mo) + ' anzeigen">' + U.kw(mo) + "</button>";
    for (let i = 0; i < 7; i++) { const d = U.add(mo, i), es = tage.get(d) || [], out = d < first || d > lastD;
      html += '<div class="tmx-mc' + (out ? " out" : "") + (i > 4 ? " we" : "") + (d === t ? " today" : "") + (c.tag === d ? " sel" : "") + last(es) + '">' +
        '<button class="tmx-mc-d" onclick="TMX.calDay(\'' + d + '\')" aria-label="' + U.wt(d) + ", " + U.dmy(d) + ", " + zahlE(es.length) + '"><span>' + U.pd(d).getDate() + "</span></button>" +
        (alle ? es : es.slice(0, 3)).map(zeile).join("") + (!alle && es.length > 3 ? '<button class="tmx-mc-mehr" onclick="TMX.calDay(\'' + d + '\')">+ ' + (es.length - 3) + " weitere</button>" : "") + "</div>"; }
    html += "</div>"; }
  return html + "</div>";
};
// Monat klein (Quartal und Jahr): je Tag eine Zelle, die Farbe zeigt die Anzahl Einsätze
const monatKlein = (y, m, tage, t, cls) => { const first = tag1(y, m), n = new Date(y, m + 1, 0).getDate(), leer = (U.pd(first).getDay() + 6) % 7; let zellen = "", summe = 0;
  for (let i = 0; i < leer; i++) zellen += "<span></span>";
  for (let k = 1; k <= n; k++) { const d = U.iso(new Date(y, m, k)), es = tage.get(d) || []; summe += es.length;
    zellen += '<button class="tmx-mk-d' + last(es) + (d === t ? " today" : "") + (X.cal.tag === d ? " sel" : "") + '" onclick="TMX.calDay(\'' + d + '\')" title="' + esc(U.wt(d) + ", " + U.dmy(d) + (es.length ? ": " + es.map(satz).join(" | ") : "")) +
      '" aria-label="' + U.wt(d) + ", " + U.dmy(d) + ", " + zahlE(es.length) + '">' + k + "</button>"; }
  return '<section class="tmx-mk ' + cls + '"><button class="tmx-mk-h" onclick="TMX.calMonat(\'' + first + '\')" title="Monat anzeigen"><b>' + U.monat(m) + "</b><span>" + (summe ? zahlE(summe) : "frei") + "</span></button>" +
    '<div class="tmx-mk-wd" aria-hidden="true"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div><div class="tmx-mk-g">' + zellen + "</div></section>";
};
const tagListe = (d, es, me) => '<div class="tmx-detail" id="tmx-cal-seite"><div class="tmx-dp-head"><span>' + U.wt(d) + ", " + U.dmy(d) + '</span><button class="tmx-x" onclick="TMX.calDay(\'' + d + '\')" aria-label="Tagesliste schliessen">✕</button></div><div class="tmx-dp-scroll">' +
  '<div class="tmx-dp-sec tmx-tagliste">' + (es.length ? es.map((x) => card(x, me)).join("") : '<div class="tmx-hint" style="padding:0">Kein Einsatz an diesem Tag.</div>') + "</div>" +
  '<div class="tmx-dp-sec"><div class="tmx-btns"><button class="tmx-btn" onclick="TMX.calWoche(\'' + d + '\')">Woche anzeigen</button></div></div></div></div>';

// Was der Kalender gerade zeigt: Zeitraum, Einsätze (nach gewählter Person) und die Darstellung dazu. Ansicht, Druck und Export lesen dasselbe.
const lage = (alle) => {
  const c = X.cal, t = U.today(), me = U.me(); if (!c.anchor) c.anchor = t;
  const r = bereich(c), jeder = U.einsaetze(), all = jeder.filter(visible).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.beginn || "99") < (b.beginn || "99") ? -1 : 1);
  const tage = new Map(); all.forEach((x) => { if (!tage.has(x.d)) tage.set(x.d, []); tage.get(x.d).push(x); });
  const inRange = all.filter((x) => x.d >= r.von && x.d <= r.bis), klein = c.mode === "quartal" || c.mode === "jahr";
  let body;
  if (c.mode === "woche") {
    body = '<div class="tmx-week">' + [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = U.add(r.von, i), es = tage.get(d) || [];
      return '<section class="tmx-day' + (d === t ? " today" : "") + '" aria-label="' + U.wt(d) + ", " + U.dmy(d) + '"><div class="tmx-day-h"><span class="wd">' + U.wt(d) + '</span><b class="dn">' + U.pd(d).getDate() + '</b><span class="mo">' + (d === t ? "heute" : U.monat(U.pd(d).getMonth()).slice(0, 3)) + "</span></div>" + es.map((x) => card(x, me)).join("") + "</section>"; }).join("") + "</div>" +
      (inRange.length ? "" : '<div class="tmx-empty">Keine Einsätze in dieser Woche.</div>');
  } else if (c.mode === "monat") body = monatGross(r.y, r.m, tage, t, me, alle);
  else body = '<div class="tmx-mks ' + c.mode + '">' + Array.from({ length: c.mode === "jahr" ? 12 : 3 }, (_, i) => monatKlein(r.y, r.m + i, tage, t, c.mode)).join("") + "</div>";
  const leg = (cls, text) => '<span><i class="' + cls + '"></i>' + text + "</span>";
  // Legende: im Monat die Art der Einträge, in Quartal und Jahr die Anzahl je Tag. Schmale Fenster zeigen auch im Monat die Anzahl.
  const jeTag = "<span>Einsätze je Tag:</span>" + leg("k n1", "1") + leg("k n2", "2") + leg("k n3", "3 und mehr") + leg("k open", "Referent offen");
  const legende = c.mode === "woche" ? "" : klein ? '<div class="tmx-callegende">' + jeTag + "</div>"
    : '<div class="tmx-callegende breit">' + leg("e own", me ? "mit mir" : "eigene") + leg("e", "andere") + (X.feat.zusagen ? leg("e q", "Zusage offen (mit «?»)") : "") + leg("e open", "Referent offen") + '</div><div class="tmx-callegende schmal">' + jeTag + "</div>";
  const pj = c.proj ? U.proj(c.proj) : null;
  const wer = [pj ? "Projekt " + pj.title : "", c.person ? (c.person === me ? "meine Einsätze" : "Einsätze von " + U.name(c.person)) : ""].filter(Boolean).join(", ");
  return { c, t, me, r, jeder, all, tage, inRange, klein, body, legende, wer };
};
X.views.planen = () => {
  const { c, t, me, r, jeder, all, tage, inRange, body, legende } = lage(false);
  // Personen als Knöpfe: nur wer im gezeigten Zeitraum einen Einsatz hat (als Lead oder Co-Lead), mit der Anzahl. Die eigene Person steht vorn.
  const imB = jeder.filter((x) => imProj(x) && x.d >= r.von && x.d <= r.bis), zahl = new Map();
  // Reiter «Projekt» und «Alle Einsätze»: nur wenn der Kalender von einem Einsatz dieses Projekts aus geöffnet wurde
  const pt = c.projTab ? U.proj(c.projTab) : null; if (!pt) c.proj = c.projTab = 0;
  const nP = pt ? jeder.filter((x) => x.p && x.p.id === pt.id && x.d >= r.von && x.d <= r.bis).length : 0, nA = jeder.filter((x) => x.d >= r.von && x.d <= r.bis).length;
  const ptab = (an, id, text, n) => '<button class="' + (an ? "on" : "") + '" aria-pressed="' + an + '" onclick="TMX.calProj(' + id + ')">' + esc(text) + " <small>" + n + "</small></button>";
  const projekt = pt ? '<div class="tmx-chips tmx-jahre tmx-calwer tmx-calproj" id="tmx-cal-proj" role="group" aria-label="Einsätze dieses Projekts oder alle Einsätze">' + ptab(c.proj === pt.id, pt.id, pt.title, nP) + ptab(!c.proj, 0, "Alle Einsätze", nA) + "</div>" : "";
  imB.forEach((x) => [x.lead, x.co].filter(Boolean).forEach((id) => zahl.set(id, (zahl.get(id) || 0) + 1)));
  if (c.person && !zahl.has(c.person)) zahl.set(c.person, 0); // eine gewählte Person bleibt sichtbar, auch wenn sie im neuen Zeitraum frei ist
  const leute = [...zahl.keys()].sort((a, b) => (b === me) - (a === me) || zahl.get(b) - zahl.get(a) || U.name(a).localeCompare(U.name(b), "de"));
  const chip = (id, text, n) => '<button class="' + (c.person === id ? "on" : "") + '" aria-pressed="' + (c.person === id) + '" data-id="' + id + '" onclick="TMX.calPerson(' + id + ')">' + esc(text) + " <small>" + n + "</small></button>";
  const wer = leute.length ? '<div class="tmx-chips tmx-jahre tmx-calwer" id="tmx-cal-wer" role="group" aria-label="Personen mit Einsätzen in diesem Zeitraum">' + chip(0, "Alle", imB.length) +
    leute.map((id) => chip(id, id === me ? "Meine" : U.name(id), zahl.get(id))).join("") + "</div>" : "";
  const sel = all.find((x) => x.id === c.sel) || null;
  // Rechts steht ein gewählter Einsatz oder die Liste eines Tages
  ui.render('<div class="tmx-wrap"><div class="tmx-shell">' +
    '<div class="tmx-main"><div class="tmx-toolbar" data-kopf="weg"><div><div class="tmx-title" data-kopf="t">' + r.titel + '</div><div class="tmx-meta" data-kopf="k">' + [r.zusatz, zahlE(inRange.length), c.proj && pt ? "nur " + esc(pt.title) : "", c.person ? "nur " + (c.person === me ? "meine" : esc(U.name(c.person))) : ""].filter(Boolean).join(" · ") + "</div></div>" +
      '<div class="tmx-tools" data-kopf="r"><div class="tmx-toggle" role="group" aria-label="Ansicht">' + MODI.map((m) => '<button class="' + (c.mode === m[0] ? "active" : "") + '" aria-pressed="' + (c.mode === m[0]) + '" onclick="TMX.calMode(\'' + m[0] + "')\">" + m[1] + "</button>").join("") + "</div>" +
      '<div class="tmx-nav3"><button class="tm-btn tm-btn-sm" onclick="TMX.calNav(-1)" aria-label="Zurück">‹</button><button class="tm-btn tm-btn-sm" onclick="TMX.calNav(0)">Heute</button><button class="tm-btn tm-btn-sm" onclick="TMX.calNav(1)" aria-label="Weiter">›</button></div>' +
      X.ausKnopf("tmx-cal-aus", "TMX.calAus(this)") + '<button class="tm-btn tm-btn-sm tm-btn-primary" data-action="new-einsatz" data-projekt-id="">+ Einsatz</button></div></div>' +
      projekt + wer + '<div class="tmx-body">' + body + legende + "</div></div>" +
    (sel ? '<div class="tmx-detail" id="tmx-cal-seite"><div class="tmx-dp-head"><span>Einsatz</span><button class="tmx-x" onclick="TMX.calSel(' + sel.id + ')" aria-label="Einzelheiten schliessen">✕</button></div><div class="tmx-dp-scroll">' + detail(sel) + "</div></div>"
      : c.tag ? tagListe(c.tag, tage.get(c.tag) || [], me) : "") +
    "</div></div>");
  // Schmale Fenster: die Einzelheiten stehen unter dem Kalender und werden herangeholt
  if (c.zeig) { c.zeig = false; const el = document.getElementById("tmx-cal-seite"); if (el && window.innerWidth < 900 && el.scrollIntoView) el.scrollIntoView({ block: "start" }); }
};

// ── Drucken und Export: genau der gezeigte Zeitraum, mit der gewählten Person ──
const kopfzeile = (l) => [l.r.zusatz, zahlE(l.inRange.length), l.wer].filter(Boolean).join(" · ");
X.calAus = (b) => { const l = lage(false), n = zahlE(l.inRange.length);
  X.ausMenu(b, [["TMX.calDruck()", "drucken", "Drucken", l.r.titel + (l.wer ? ", " + l.wer : "") + ": Kalender und Liste."],
    ["TMX.calExport()", "tabelle", "Excel-Liste", n + " im gezeigten Zeitraum, eine Zeile je Einsatz."],
    ["TMX.calIcs()", "planen", "Outlook-Termine (.ics)", "Dieselben Einsätze zum Einlesen in Outlook."]]); };
X.calDruck = () => { const l = lage(true), A = X.aus;
  X.druck({ titel: "Kalender " + l.r.titel, unter: kopfzeile(l), quer: true, html: '<div class="tmx-druck-cal ' + l.c.mode + '">' + l.body + l.legende + "</div>" +
    (l.inRange.length ? '<h2 class="tmx-druck-h">Einsätze im Zeitraum</h2>' + X.druckTab(A.eKopfDruck(true), l.inRange.map((x) => A.eZeileDruck(x, true))) : '<p class="tmx-druck-leer">Kein Einsatz in diesem Zeitraum.</p>') });
};
X.calExport = () => { const l = lage(false), A = X.aus; X.tabelle("Kalender " + l.r.titel + (l.wer ? " " + l.wer : ""), [{ name: "Einsätze", kopf: A.eKopf(true), zeilen: l.inRange.map((x) => A.eZeile(x, true)) }]); };
X.calIcs = () => { const l = lage(false); X.icsDatei("Einsaetze " + l.r.titel, l.inRange.map((x) => x.e)); };

const SCHRITT = { woche: 0, monat: 1, quartal: 3, jahr: 12 };
X.calMode = (m) => { X.cal.mode = m; ctrl.render(); };
X.calNav = (n) => { const c = X.cal; c.tag = null; c.anchor = n === 0 ? U.today() : c.mode === "woche" ? U.add(c.anchor, 7 * n) : U.addM(c.anchor, SCHRITT[c.mode] * n); ctrl.render(); };
X.calPerson = (id) => { const c = X.cal; c.person = c.person === id ? 0 : id || 0; ctrl.render(); };
X.calSel = (id) => { const c = X.cal; c.sel = c.sel === id ? null : id; c.zeig = !!c.sel; ctrl.render(); };
// Ein Tag: rechts erscheint die Liste seiner Einsätze
X.calDay = (d) => { const c = X.cal; c.tag = c.tag === d && !c.sel ? null : d; c.sel = null; c.zeig = !!c.tag; ctrl.render(); };
X.calWoche = (d) => { const c = X.cal; c.mode = "woche"; c.anchor = d; c.tag = null; ctrl.render(); };
X.calMonat = (d) => { const c = X.cal; c.mode = "monat"; c.anchor = d; c.tag = null; ctrl.render(); };
// Von anderen Seiten her: den Einsatz im Kalender zeigen, mit seinen Einzelheiten
X.calProj = (id) => { const c = X.cal; c.proj = id || 0; c.tag = null; if (c.proj && c.sel) { const s = U.einsaetze().find((x) => x.id === c.sel); if (!s || !s.p || s.p.id !== c.proj) c.sel = null; } ctrl.render(); };
// Kalender über die Navigation: ohne Einschränkung auf ein Projekt
// Wird der Kalender anders geöffnet als aus einem Einsatz heraus (Navigation, Verweis), zeigt er wieder alle Einsätze ohne Projekt-Reiter
let sprung = false; const nav0 = ctrl.navigate.bind(ctrl);
ctrl.navigate = function (r) { if (r === "planen" && !sprung) X.cal.proj = X.cal.projTab = 0; return nav0.apply(null, arguments); };
X.calAlle = () => X.go("planen");
X.calJump = (id, d) => { const c = X.cal; if (c.mode !== "woche") c.mode = "monat"; c.anchor = d; c.sel = id; c.tag = null; c.person = 0; c.zeig = true;
  const e = U.einsaetze().find((x) => x.id === Number(id)); c.proj = c.projTab = e && e.p ? e.p.id : 0; if (state.filters.route !== "planen") { sprung = true; try { X.go("planen"); } finally { sprung = false; } } else ctrl.render(); };

// ── Schnelländerungen am Einsatz ───────────────────────────────────────
X.zusage = (id, feld) => { const k = feld === "lead" ? "ZusageLeadTM" : "ZusageCoLeadTM", war = U.ja(roh(id)[k]);
  return X.run(() => X.api.patchGeprueft(E, id, { [k]: war }, { [k]: !war }), war ? "Zusage steht wieder auf «geplant»." : "Zusage bestätigt."); };
// Gespeichert wird beim Verlassen des Feldes, nicht bei jeder Ziffer: Sonst ginge eine halb getippte Uhrzeit an SharePoint.
// Beginn und Ende gehören zusammen: Gespeichert wird erst, wenn die Eingabe beide Felder verlassen hat, und dann in einem Schritt.
// Sonst baute das Speichern des Beginns die Seite neu auf, während schon das Ende getippt wird, und diese Eingabe ginge verloren.
const zOffen = {};
X.zeit = (id, feld, v) => { (zOffen[id] = zOffen[id] || {})[feld] = v || "";
  setTimeout(() => { const a = document.activeElement; if (a && a.closest && a.closest(".tmx-time")) return; zSichern(id); }, 0); };
const zSichern = (id) => { if (!zOffen[id]) return; if (X.laeuft) return void setTimeout(() => zSichern(id), 250); // läuft noch ein Speichern, wartet die Eingabe
  const o = zOffen[id], r = roh(id), alt = {}, neu = {}; delete zOffen[id]; if (!r) return;
  Object.keys(o).forEach((k) => { if ((r[k] || "") !== o[k]) { alt[k] = r[k]; neu[k] = o[k] || null; } }); if (!Object.keys(neu).length) return;
  const b = "BeginnTM" in neu ? neu.BeginnTM || "" : r.BeginnTM || "", e = "EndeTM" in neu ? neu.EndeTM || "" : r.EndeTM || "";
  if ([b, e].some((v) => v && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v))) { X.msg("Bitte die Uhrzeit als Stunden und Minuten eingeben, zum Beispiel 08:30.", "error"); return void ctrl.render(); }
  if (b && e && e <= b) { X.msg("Das Ende liegt nicht nach dem Beginn. Die Uhrzeit wurde nicht gespeichert.", "error"); return void ctrl.render(); }
  return X.run(() => X.api.patchGeprueft(E, id, alt, neu), Object.values(neu).some(Boolean) ? "Uhrzeit gespeichert." : "Uhrzeit entfernt."); };
X.assign = (id, pid) => X.run(async () => { await X.api.pruefe(E, id, { [FN.person_r]: "" });
  await X.api.lookup(E, id, { [FN.person_w]: pid }); if (X.feat.zusagen) await X.api.patch(E, id, { ZusageLeadTM: false }); },
  U.name(pid) + " ist zugeteilt." + (X.feat.zusagen ? " Die Zusage steht noch auf «geplant»." : ""));
X.unassign = (id) => X.run(async () => { await X.api.pruefe(E, id, { [FN.person_r]: roh(id)[FN.person_r] });
  await X.api.lookup(E, id, { [FN.person_w]: 0 }); if (X.feat.zusagen) await X.api.patch(E, id, { ZusageLeadTM: false }); }, "Der Einsatz ist wieder als «Referent offen» markiert.");
X.taskToggle = (id) => { const a = X.d.aufgaben.find((y) => y.id === id); if (!a) return; const offen = a.Status === "offen";
  return X.run(() => X.api.patchGeprueft(X.L.aufgaben, id, { Status: a.Status }, { Status: offen ? "erledigt" : "offen", ErledigtAm: offen ? U.sp(U.today()) : null, ErledigtVon: offen ? U.meName() : null }), offen ? "Aufgabe erledigt." : "Aufgabe ist wieder offen."); };
})();
