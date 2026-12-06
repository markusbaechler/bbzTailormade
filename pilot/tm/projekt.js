// TM-Erweiterung, Teil 3: neue Reiter im bestehenden Projekt (Überblick, Plan & Aufgaben, Notizen) und Kennzahl «Richtwert».
// Die Reiter sind immer da. Fehlt in SharePoint eine Liste oder ein Feld (TMX.feat), zeigt der Reiter, was heute schon geht, und sagt, was fehlt.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, L = X.L;
const SPUREN = ["Auftragsklärung", "Datenplanung", "Konzeption", "Lernstart", "Präsenz", "Transfer", "Individuell"];
const MUSTER = [["Auftragsklärung", "Arbeitspaket", "auftrag", "Auftrag, Umfang und Budget klären"], ["Auftragsklärung", "Gate", "lernziele", "Lernziele definiert (inkl. Eingangs- und Transferkompetenzen)"],
  ["Datenplanung", "Arbeitspaket", "termine", "Termine und Besetzung fixieren"], ["Konzeption", "Arbeitspaket", "design", "Schulungsdesign"], ["Konzeption", "Arbeitspaket", "unterlagen", "Unterlagen erstellen"],
  ["Lernstart", "Arbeitspaket", "vorbereitung", "Vorbereitungsauftrag versenden"], ["Lernstart", "Arbeitspaket", "selbstlernen", "Selbstlernphase"], ["Transfer", "Arbeitspaket", "transfer", "Anwendung im Alltag"], ["Transfer", "Gate", "transfergespraech", "Transfergespräch geführt"]];
const steps = (pid) => X.d.schritte.filter((s) => s.ProjektId === pid);
const tasks = (pid) => X.d.aufgaben.filter((a) => a.ProjektId === pid && a.Status !== "verworfen");
// Mit Projektbezug: die dem Projekt zugeordneten Aktivitäten. Ohne das Feld: alle Aktivitäten des Kunden.
// Aufgaben beim Kunden (CRM): alle Aufgaben zu Kontakten der Firma dieses Projekts
const kundenAufg = (p) => !p.firmaLookupId ? [] : state.data.tasks.filter((a) => { const c = U.contact(a.kontaktId); return !!c && c.firmaLookupId === p.firmaLookupId; });
const kundenOffen = (p) => kundenAufg(p).filter((a) => X.aufgOffen(a.status)).sort((x, y) => (U.dat(x.deadline) || "9") < (U.dat(y.deadline) || "9") ? -1 : 1);
// Hinweis, wenn ein Teil in SharePoint noch fehlt: was heute geht und wo der Stand steht
const fehlt = (text) => '<div class="tmx-fehlt"><span>' + text + '</span><button class="tmx-btn link" onclick="TMX.standOpen()">Was fehlt genau?</button></div>';
const notes = (p) => X.d.notizen.filter((n) => X.feat.notizProjekte ? n.projekte.includes(p.id) : (p.firmaLookupId && n.firmaId === p.firmaLookupId)).sort((a, b) => a.datum < b.datum ? 1 : -1);
X.richtwert = (pid) => { if (!X.feat.richtwert) return null; const r = U.projRaw(pid), n = r.KurstageNeuTM, u = r.KurstageUpdateTM;
  return (n == null || u == null) ? { v: null, text: "Angabe zu den Kurstagen fehlt" } : { v: 3 * Number(n) + Number(u), text: "3 × " + n + " neu + 1 × " + u + " aktualisiert" }; };

// ── Plan ──────────────────────────────────────────────────────────────
// Zeitachse mit fester Mindestbreite je Monat und einer Zeile je Spur (nicht je Eintrag). So bleibt der Plan auch bei
// vielen Einsätzen über mehr als ein Jahr lesbar; lange Projekte lassen sich seitlich schieben.
const MW = 110, MWMAX = 320, MMIN = 4, ZH = 28, RAND = 8; // Breite eines Monats (kleinste, grösste), kleinste Anzahl Monate, Höhe einer Zeile
const tagN = (a, b) => Math.round((b - a) / 86400000);
const PLATZ = 60; // Rand zwischen Projektseite und Zeitachse (Seitenrand und Rahmen der Karte)
const kurz = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
// Breite einer Beschriftung in Pixeln, gemessen in der Schrift der Zeitachse (mit etwas Reserve). Ohne Messung: grosszügig geschätzt.
let stift = null;
const textB = (text) => { try { if (!stift) { stift = document.createElement("canvas").getContext("2d"); } stift.font = '600 12.5px Figtree, "Segoe UI", system-ui, sans-serif'; return stift.measureText(text).width * 1.08 + 4; } catch (e) { return text.length * 8; } };
// Einträge einer Spur auf so wenige Zeilen verteilen, dass sich nichts überdeckt (von/bis in Tagen ab Beginn der Achse)
const packen = (its) => { const ende = []; its.sort((x, y) => x.von - y.von).forEach((it) => { let z = ende.findIndex((e) => e <= it.von); if (z < 0) z = ende.length; ende[z] = it.bis; it.z = z; }); return Math.max(1, ende.length); };
// opt.breite: feste Breite der Zeitachse (für das Druckblatt); opt.druck: nur die Zeitachse mit Legende, ohne Knöpfe und Hinweise
const plan = (p, opt) => { opt = opt || {};
  const t = U.today(), mit = X.feat.plan, ss = steps(p.id), es = U.einsaetze().filter((x) => x.d && x.p && x.p.id === p.id).sort((a, b) => a.d < b.d ? -1 : 1);
  const mitD = ss.filter((s) => s.Beginn), ohneD = ss.filter((s) => !s.Beginn), fertig = (s) => !!s.AbgeschlossenAm;
  const ds = es.map((x) => x.d); mitD.forEach((s) => { [s.Beginn, s.Ende, s.AntwortZugesagtAm].forEach((d) => { if (d) ds.push(d); }); }); ds.sort();
  // Heute gehört auf die Achse, solange das Projekt läuft oder nahe ist. Bei lange abgeschlossenen Projekten würde es die Achse nur strecken.
  const nah = !ds.length || (t >= U.add(ds[0], -100) && t <= U.add(ds[ds.length - 1], 100)), d0 = U.pd(nah && (!ds.length || t < ds[0]) ? t : ds[0]), d1 = U.pd(nah && (!ds.length || t > ds[ds.length - 1]) ? t : ds[ds.length - 1]);
  const start = new Date(d0.getFullYear(), d0.getMonth(), 1), pos = (d) => tagN(start, U.pd(d));
  const spuren = SPUREN.concat([...new Set(ss.map((s) => s.Spur))].filter((x) => x && !SPUREN.includes(x)));
  const zeitS = (s) => s.Art === "Gate" ? "Ziel " + U.dm(s.Beginn) : U.dm(s.Beginn) + (s.Ende ? " bis " + U.dm(s.Ende) : "");
  const wartet = (s) => !fertig(s) && (s.WartetAufText || s.AntwortZugesagtAm);
  const legen = (px) => spuren.map((spur) => {
    const its = mitD.filter((s) => (s.Spur || "Individuell") === spur).map((s) => { const g = s.Art === "Gate", v = pos(s.Beginn), n = g ? 0 : (s.Ende ? Math.max(0, pos(s.Ende) - v) : 0) + 1, text = (wartet(s) ? "⏳ " : "") + kurz(s.Title, 36);
      return { s, g, v, n, text, von: v - (g ? 9 / px : 0), bis: v + n + ((g ? 9 : 6) + 8 + textB(text)) / px }; });
    const pr = spur !== "Präsenz" ? [] : es.map((x) => ({ x, v: pos(x.d), von: pos(x.d) + 0.5 - 12.5 / px, bis: pos(x.d) + 0.5 + 12.5 / px }));
    return { spur, its, pr, n: its.length || pr.length ? packen(its.concat(pr)) : 0 }; }).filter((z) => z.n);
  // Die Achse endet am Monatsende, zeigt mindestens vier Monate und reicht so weit, dass auch die letzte Beschriftung Platz hat
  let ende = new Date(d1.getFullYear(), d1.getMonth() + 1, 0); const brauch = Math.max(0, ...legen(MW / 30.4).flatMap((z) => z.its.map((i) => i.bis))), monate = [];
  while (tagN(start, ende) + 1 < brauch || (ende.getFullYear() - start.getFullYear()) * 12 + ende.getMonth() - start.getMonth() + 1 < MMIN) ende = new Date(ende.getFullYear(), ende.getMonth() + 2, 0);
  for (let m = new Date(start); m <= ende; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) monate.push(m);
  // Breite je Monat: so, dass ein kurzes Projekt die Karte füllt. Die Breite ist fest, damit Verteilung und Darstellung übereinstimmen.
  // Auf dem Druckblatt muss die ganze Achse auf eine Seite: dort darf ein Monat schmaler sein als am Bildschirm.
  const seite = document.querySelector(".pd-main"), lw = opt.breite ? 132 : window.innerWidth < 900 ? 124 : 150, platz = opt.breite ? opt.breite - lw : (seite ? seite.clientWidth : 0) - PLATZ - lw;
  const mw = Math.max(opt.breite ? 26 : MW, Math.min(MWMAX, Math.floor(platz / monate.length))), eng = mw < 72;
  const total = tagN(start, ende) + 1, pct = (n) => (Math.round(n / total * 10000) / 100) + "%", zeilen = legen(mw * monate.length / total);
  const tm = t.slice(0, 7), achse = monate.map((m, i) => '<span class="' + (U.iso(m).slice(0, 7) === tm ? "jetzt" : "") + '" style="flex:' + new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate() + ' 1 0px">' + U.monat(m.getMonth()).slice(0, 3) + (i === 0 || m.getMonth() === 0 ? (eng ? " " + String(m.getFullYear()).slice(2) : " " + m.getFullYear()) : "") + "</span>").join("");
  const netz = monate.slice(1).map((m) => '<i style="left:' + pct(tagN(start, m)) + '"></i>').join("") + (nah ? '<i class="heute" style="left:' + pct(pos(t) + 0.5) + '"></i>' : "");
  const schritt = (it) => { const s = it.s, tip = [s.Title, s.Art, zeitS(s), s.VerantwortlichId ? U.name(s.VerantwortlichId) : "", fertig(s) ? "erledigt" : "offen", s.WartetAufText ? "Wartet auf: " + s.WartetAufText : "", s.AntwortZugesagtAm ? "Antwort zugesagt bis " + U.dm(s.AntwortZugesagtAm) : ""].filter(Boolean).join(" · ");
    return '<button class="tmx-g-s' + (it.g ? " gate" : "") + (fertig(s) ? " done" : "") + '" style="left:' + pct(it.v + (it.g ? 0.5 : 0)) + ";top:" + (RAND + it.z * ZH) + 'px" onclick="TMX.stepOpen(' + s.id + ')" title="' + esc(tip) + '">' +
      (it.g ? '<i class="raute"></i>' : '<i class="bar" style="width:' + (Math.round(it.n / total * 10000) / 100) + 'cqw"></i>') + "<span>" + esc(it.text) + "</span></button>"; };
  const einsatz = (it) => { const x = it.x, past = x.d < t, wer = [x.lead, x.co].filter(Boolean).map(U.name).join(" und "), tip = [U.wt(x.d) + ", " + U.dmy(x.d), x.e.title, U.umfang(x.e), wer || "Referent offen", x.e.ort, past ? "durchgeführt" : "geplant"].filter(Boolean).join(" · ");
    return '<button class="tmx-g-e' + (!x.lead ? " open" : past ? " done" : "") + '" style="left:' + pct(it.v + 0.5) + ";top:" + (RAND + it.z * ZH) + 'px" data-d="' + x.d + '" onclick="TMX.einsatzShow(' + x.id + ')" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + U.pd(x.d).getDate() + "</button>"; };
  const anz = (z) => z.spur === "Präsenz" ? z.pr.length + (z.pr.length === 1 ? " Einsatz" : " Einsätze") : z.its.length + (z.its.length === 1 ? " Schritt" : " Schritte");
  const bahn = zeilen.map((z) => '<div class="tmx-g-row" data-spur="' + esc(z.spur) + '"><div class="tmx-g-l"><b>' + esc(z.spur) + "</b><small>" + anz(z) + '</small></div><div class="tmx-g-t" style="height:' + (2 * RAND + z.n * ZH - 4) + 'px">' + z.its.map(schritt).join("") + z.pr.map(einsatz).join("") + "</div></div>").join("");
  // Kurzfassung in Worten: wie viele Einsätze, von wann bis wann, was noch fehlt
  const durch = es.filter((x) => x.d < t).length, offenE = es.filter((x) => !x.lead && x.d >= t).length;
  const kopf = es.length ? [es.length + (es.length === 1 ? " Einsatz" : " Einsätze") + (es.length > 1 ? " vom " + U.dmy(es[0].d) + " bis " + U.dmy(es[es.length - 1].d) : " am " + U.dmy(es[0].d)), durch + " durchgeführt", offenE ? offenE + " noch ohne Referent" : ""].filter(Boolean).join(" · ") : "";
  const warten = ss.filter(wartet).map((s) => { const spaet = s.AntwortZugesagtAm && s.AntwortZugesagtAm < t;
    return '<button class="tmx-g-w' + (spaet ? " spaet" : "") + '" onclick="TMX.stepOpen(' + s.id + ')"><b>' + esc(s.Title) + "</b><span>" + esc([s.WartetAufText ? "wartet auf: " + s.WartetAufText : "", s.AntwortZugesagtAm ? "Antwort zugesagt bis " + U.dm(s.AntwortZugesagtAm) + (spaet ? " (überfällig)" : "") : ""].filter(Boolean).join(" · ")) + "</span></button>"; }).join("");
  const sym = (cls, text) => "<span>" + cls + text + "</span>";
  const achseHtml = !zeilen.length ? "" : '<div class="tmx-gantt" tabindex="0" role="group" aria-label="Zeitachse des Projekts, seitlich verschiebbar" style="--lw:' + lw + 'px"><div class="tmx-g-in" style="width:' + (lw + mw * monate.length) + 'px"><div class="tmx-g-row kopf"><div class="tmx-g-l"><small>' + monate.length + ' Monate</small></div><div class="tmx-g-ax">' + achse + "</div></div>" +
        '<div class="tmx-g-bahnen"><div class="tmx-g-netz">' + netz + "</div>" + bahn + "</div></div></div>" +
        '<div class="tmx-legend">' + (mit ? sym('<i class="l-bar"></i>', "Arbeitspaket") + sym('<i class="l-raute"></i>', "Gate") : "") + sym('<i class="l-e">8</i>', "Einsatz geplant (Zahl = Tag im Monat)") + sym('<i class="l-e done">8</i>', "durchgeführt") + sym('<i class="l-e open">8</i>', "Referent offen") + (nah ? sym('<i class="l-heute"></i>', "heute") : "") + "</div>";
  if (opt.druck) return { kopf, achse: achseHtml, es, ss, mitD, ohneD, fertig, zeitS, wartet };
  return '<div class="tmx-tab"><div class="tmx-box" id="tmx-pp"><div class="tmx-box-h"><b>Projektplan</b><div class="tmx-btns">' + (es.length || ss.length ? X.ausKnopf("tmx-plan-aus", "TMX.planAus(this," + p.id + ")") : "") +
    (mit ? '<button class="tmx-btn blue" onclick="TMX.muster(' + p.id + ')">Muster übernehmen</button><button class="tmx-btn blue" onclick="TMX.stepOpen(null,' + p.id + ')">+ Schritt</button>' : "") +
    '<button class="tmx-btn blue" id="tmx-plan-neu" onclick="ctrl.openEinsatzForm(null,' + p.id + ')">+ Einsatz</button></div></div>' +
    (!mit ? fehlt("Der Plan zeigt zurzeit die Einsätze dieses Projekts. Eigene Schritte wie Auftragsklärung, Konzeption oder Transfer lassen sich erfassen, sobald die Liste «" + L.plan + "» in SharePoint angelegt ist.")
      : ss.length ? "" : '<div class="tmx-hint" style="padding:0 0 10px">Dieses Projekt hat noch keinen Plan und ist trotzdem voll nutzbar. «Muster übernehmen» legt die üblichen Schritte an. Einsätze erscheinen von selbst unter «Präsenz».</div>') +
    (kopf ? '<div class="tmx-g-kurz">' + kopf + "</div>" : "") +
    (!zeilen.length ? (es.length || ss.length ? "" : '<div class="tmx-hint" style="padding:0">Noch kein Einsatz geplant.</div>') : achseHtml + '<div class="tmx-hint tmx-g-tipp" style="padding:8px 0 0">Ein Klick auf einen Einsatz oder Schritt öffnet seine Einzelheiten. Dort lässt er sich ändern.</div>') +
    (ohneD.length ? '<div class="tmx-g-ohne"><span>Noch ohne Datum:</span>' + ohneD.map((s) => '<button class="tmx-z ' + (fertig(s) ? "ok" : "blue") + ' tmx-ptag" onclick="TMX.stepOpen(' + s.id + ')" title="' + esc([s.Spur, s.Art, fertig(s) ? "erledigt" : "offen"].filter(Boolean).join(" · ")) + '">' + esc(s.Title) + "</button>").join("") + "</div>" : "") +
    (warten ? '<div class="tmx-g-warten"><small>Wartet auf Antwort</small>' + warten + "</div>" : "") + "</div></div>";
};
// ── Drucken und Export des Plans ──────────────────────────────────────
const BLATT = 1040; // nutzbare Breite eines A4-Blatts quer, in Bildschirmpunkten
const schrittZeile = (d) => (s) => [s.Spur || "Individuell", s.Title, s.Art, s.Beginn ? d.zeitS(s) : "ohne Datum", s.VerantwortlichId ? U.name(s.VerantwortlichId) : "", d.fertig(s) ? "erledigt" + (s.AbgeschlossenAm ? " am " + U.dm(s.AbgeschlossenAm) : "") : "offen",
  [s.WartetAufText, s.AntwortZugesagtAm ? "Antwort bis " + U.dm(s.AntwortZugesagtAm) : ""].filter(Boolean).join(" · ")];
const rang = (s) => { const i = SPUREN.indexOf(s.Spur); return i < 0 ? 99 : i; }, wann = (s) => s.Beginn || "9";
const nachPlan = (ss) => ss.slice().sort((a, b) => rang(a) - rang(b) || (wann(a) < wann(b) ? -1 : wann(a) > wann(b) ? 1 : 0));
X.planAus = (b, pid) => X.ausMenu(b, [["TMX.planDruck(" + pid + ")", "drucken", "Drucken", "Zeitachse, Einsätze und Schritte auf A4 quer."], ["TMX.planExport(" + pid + ")", "tabelle", "Excel-Liste", "Einsätze und Planschritte dieses Projekts."]]);
X.planDruck = (pid) => { const p = U.proj(pid); if (!p) return; const d = plan(p, { druck: true, breite: BLATT }), A = X.aus, ss = nachPlan(d.ss);
  X.druck({ titel: "Projektplan " + p.title, unter: [p.firmaName, "#" + (p.projektNr || p.id), d.kopf].filter(Boolean).join(" · "), quer: true,
    html: '<div class="tmx-druck-plan">' + (d.achse || '<p class="tmx-druck-leer">Noch kein Einsatz und kein Schritt mit Datum.</p>') + "</div>" +
      (d.es.length ? '<h2 class="tmx-druck-h">Einsätze</h2>' + X.druckTab(A.eKopfDruck(false), d.es.map((x) => A.eZeileDruck(x, false))) : "") +
      (ss.length ? '<h2 class="tmx-druck-h">Planschritte</h2>' + X.druckTab(["Spur", "Schritt", "Art", "Zeit", "Verantwortlich", "Stand", "Wartet auf"], ss.map(schrittZeile(d))) : "") });
};
X.planExport = (pid) => { const p = U.proj(pid); if (!p) return; const d = plan(p, { druck: true, breite: BLATT }), A = X.aus;
  X.tabelle("Projektplan " + p.title, [{ name: "Einsätze", kopf: A.eKopf(false), zeilen: d.es.map((x) => A.eZeile(x, false)) },
    { name: "Planschritte", kopf: ["Spur", "Schritt", "Art", "Beginn", "Ende", "Verantwortlich", "Abgeschlossen am", "Wartet auf", "Antwort zugesagt bis"],
      zeilen: nachPlan(d.ss).map((s) => [s.Spur || "Individuell", s.Title, s.Art, s.Beginn || "", s.Ende || "", s.VerantwortlichId ? U.name(s.VerantwortlichId) : "", s.AbgeschlossenAm || "", s.WartetAufText || "", s.AntwortZugesagtAm || ""]) }]);
};

// Nach dem Zeichnen: die Achse so schieben, dass heute sichtbar ist. Wer selbst geschoben hat, bleibt dort.
X.planZeig = () => { const g = document.querySelector(".tmx-gantt"); if (!g) return; const pid = state.selection.projektId, heute = g.querySelector(".tmx-g-netz .heute"), lw = g.querySelector(".tmx-g-l").offsetWidth;
  if (X.planOrt && X.planOrt.pid === pid) g.scrollLeft = X.planOrt.x;
  else if (heute) g.scrollLeft = Math.max(0, heute.getBoundingClientRect().left - g.getBoundingClientRect().left + g.scrollLeft - lw - (g.clientWidth - lw) * 0.3);
  else if (g.querySelector(".tmx-g-e.done")) g.scrollLeft = g.scrollWidth;
  g.onscroll = () => { X.planOrt = { pid, x: g.scrollLeft }; }; };
X.muster = (pid) => { const neu = MUSTER.filter((m) => !steps(pid).some((s) => s.VorlageSchluessel === pid + ":" + m[2]));
  if (!neu.length) return X.msg("Alle Musterschritte sind schon vorhanden. Nichts wurde verdoppelt.", "info");
  // Vor dem Anlegen frisch nachlesen: Hat eine Kollegin das Muster inzwischen übernommen, entsteht kein Doppel
  X.run(async () => { const da = (await X.api.items(L.plan)).map((r) => r.VorlageSchluessel);
    for (const m of neu) if (!da.includes(pid + ":" + m[2])) await X.api.create(L.plan, m[3], null, { ProjektId: pid, VorlageSchluessel: pid + ":" + m[2], Spur: m[0], Art: m[1] }, null); },
    neu.length + " Musterschritte übernommen. Sie haben noch kein Datum."); };
X.stepOpen = (id, pid) => {
  const s = id ? X.d.schritte.find((y) => y.id === id) : { ProjektId: pid, Title: "", Art: "Arbeitspaket", Spur: "Konzeption", Beginn: "", Ende: "", VerantwortlichId: "", AbgeschlossenAm: "", WartetAufText: "", AntwortZugesagtAm: "" };
  if (!s) return; X.step = { id: id || null, pid: Number(s.ProjektId), merk: {} }; const p = U.proj(X.step.pid);
  const f = (label, html) => '<label class="tmx-f"><span>' + label + "</span>" + html + "</label>", inp = (id2, type, v, ph) => '<input class="tmx-in" id="' + id2 + '" type="' + type + '" value="' + esc(v || "") + '"' + (ph ? ' placeholder="' + ph + '"' : "") + ">";
  X.modal('<div class="tmx-modal" role="dialog" aria-modal="true" aria-label="Planschritt"><div class="tmx-modal-h"><div><b>' + (id ? "Planschritt bearbeiten" : "Planschritt erfassen") + "</b><small>" + esc(p ? p.title + " · " + p.firmaName : "") + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b"><div id="tmx-s-err"></div>' + f("Bezeichnung", inp("tmx-s-titel", "text", s.Title, "z. B. Unterlagen erstellen")) +
    '<div class="tmx-f2">' + f("Art", X.sel("tmx-s-art", s.Art, [["Arbeitspaket", "Arbeitspaket (Zeitbalken)"], ["Gate", "Gate (Zieldatum)"]].concat(s.Art && !["Arbeitspaket", "Gate"].includes(s.Art) ? [[s.Art, s.Art]] : [])).replace("<select ", '<select onchange="TMX.stepArt()" ')) + f("Spur", X.sel("tmx-s-spur", s.Spur, SPUREN.filter((x) => x !== "Präsenz").concat(s.Spur && (s.Spur === "Präsenz" || !SPUREN.includes(s.Spur)) ? [s.Spur] : []).map((x) => [x, x]))) + "</div>" +
    '<div class="tmx-f2">' + f("Beginn", inp("tmx-s-von", "date", s.Beginn)).replace("<span>", '<span id="tmx-s-von-l">') + f("Ende", inp("tmx-s-bis", "date", s.Ende)).replace('<label class="tmx-f"', '<label class="tmx-f" id="tmx-s-bis-f"') + "</div>" +
    '<div class="tmx-hint" style="padding:0 0 8px">Ohne Datum steht der Schritt nicht auf der Zeitachse, sondern darunter bei «Noch ohne Datum».</div>' +
    '<div class="tmx-f2">' + f("Verantwortlich", X.sel("tmx-s-wer", s.VerantwortlichId || "", [["", "Niemand"]].concat(wer(s.VerantwortlichId).map((i) => [i, U.name(i) || "Person Nr. " + i])))) +
    '<label class="tmx-f"><span>Stand</span><span style="display:flex;align-items:center;gap:8px;min-height:34px;font-size:13px;text-transform:none;letter-spacing:0;color:#1a2332;font-weight:600"><input type="checkbox" id="tmx-s-fertig"' + (s.AbgeschlossenAm ? " checked" : "") + ' style="width:18px;height:18px">Abgeschlossen</span></label></div>' +
    '<div class="tmx-f2">' + f("Warten auf (optional)", inp("tmx-s-warten", "text", s.WartetAufText, "z. B. Freigabe durch HR")) + f("Antwort zugesagt bis", inp("tmx-s-zugesagt", "date", s.AntwortZugesagtAm)) + "</div></div>" +
    '<div class="tmx-modal-f">' + (id ? '<button class="tmx-btn red" style="margin-right:auto" onclick="TMX.stepDel()">Löschen</button>' : "") + '<button class="tmx-btn" onclick="TMX.close()">Abbrechen</button><button class="tmx-btn pri" onclick="TMX.stepSave()">✓ Speichern</button></div></div>');
  X.stepArt(); };
// Ein Gate hat ein einziges Datum: Das Feld «Ende» verschwindet, ein dort schon eingetragenes Datum wird zum Zieldatum
X.stepArt = () => { const art = document.getElementById("tmx-s-art"), von = document.getElementById("tmx-s-von"), bis = document.getElementById("tmx-s-bis"), l = document.getElementById("tmx-s-von-l"), fb = document.getElementById("tmx-s-bis-f"); if (!art || !von || !bis) return;
  const gate = art.value === "Gate"; if (gate && !von.value && bis.value) von.value = bis.value; if (gate) bis.value = "";
  if (l) l.textContent = gate ? "Zieldatum" : "Beginn"; if (fb) fb.style.visibility = gate ? "hidden" : ""; };
// Auswahl «Verantwortlich»: Wer schon eingetragen ist, bleibt wählbar, auch wenn die Person nie einen Einsatz geleitet hat
const wer = (id) => { const t = U.team(); return id && !t.includes(Number(id)) ? t.concat([Number(id)]) : t; };
const stepErr = (t) => { document.getElementById("tmx-s-err").innerHTML = '<div class="tmx-err">' + esc(t) + "</div>"; };
X.stepSave = async () => { const v = (i) => document.getElementById(i).value, st = X.step, titel = v("tmx-s-titel").trim(), gate = v("tmx-s-art") === "Gate";
  if (!titel) return stepErr("Bitte eine Bezeichnung eingeben.");
  if (!gate && v("tmx-s-von") && v("tmx-s-bis") && v("tmx-s-bis") < v("tmx-s-von")) return stepErr("Das Ende liegt vor dem Beginn.");
  const alt = st.id ? X.d.schritte.find((y) => y.id === st.id) : null;
  // Nur ein Ende eingetragen: Der Schritt gehört trotzdem auf die Zeitachse, als eintägiges Arbeitspaket
  if (!v("tmx-s-von") && v("tmx-s-bis")) document.getElementById("tmx-s-von").value = v("tmx-s-bis");
  const ohneDatum = !v("tmx-s-von");
  const f = { ProjektId: st.pid, Art: v("tmx-s-art"), Spur: v("tmx-s-spur"), Beginn: U.sp(v("tmx-s-von")), Ende: gate ? null : U.sp(v("tmx-s-bis")), VerantwortlichId: Number(v("tmx-s-wer")) || null,
    AbgeschlossenAm: document.getElementById("tmx-s-fertig").checked ? U.sp((alt && alt.AbgeschlossenAm) || U.today()) : null, WartetAufText: v("tmx-s-warten").trim() || null, AntwortZugesagtAm: U.sp(v("tmx-s-zugesagt")) };
  if (!st.id) f.VorlageSchluessel = st.pid + ":eigen-" + Date.now();
  if (X.laeuft) return; X.laeuft = true; // ein Doppelklick darf den Schritt nicht zweimal anlegen
  try { if (!st.id) await X.api.create(L.plan, titel, null, f, st.merk);
    else { const g = {}, neu = Object.assign({ Title: titel }, f), DAT = ["Beginn", "Ende", "AbgeschlossenAm", "AntwortZugesagtAm"], dat = (x, k) => DAT.includes(k) && x ? String(x).slice(0, 10) : String(x == null ? "" : x);
      // nur schicken, was geändert wurde: Was jemand anders inzwischen in einem anderen Feld gespeichert hat, bleibt stehen
      Object.keys(neu).forEach((k) => { if (!alt || dat(neu[k], k) !== dat(alt[k], k)) g[k] = neu[k]; });
      if (Object.keys(g).length) await X.api.patch(L.plan, st.id, g); } }
  catch (e) { return stepErr(e.message || "Fehler beim Speichern."); }
  finally { X.laeuft = false; }
  X.close(); X.reload(ohneDatum ? "Planschritt gespeichert. Ohne Datum steht er unter der Zeitachse bei «Noch ohne Datum»." : "Planschritt gespeichert.");
};
X.stepDel = async () => { const id = X.step.id; if (!confirm("Diesen Planschritt wirklich löschen?")) return;
  // Pendenzen, die zu diesem Schritt gehören, verlieren den Bezug und bleiben bestehen
  try { for (const a of X.d.aufgaben.filter((x) => Number(x.PlanElementId) === Number(id))) await X.api.patch(L.aufgaben, a.id, { PlanElementId: null });
    await X.api.del(L.plan, id); } catch (e) { return stepErr(e.message || "Fehler beim Löschen."); }
  X.close(); X.reload("Planschritt gelöscht."); };

// ── Aufgaben ──────────────────────────────────────────────────────────
const aufgabenKunde = (p) => { const t = U.today(), list = kundenOffen(p);
  return '<div class="tmx-tab"><div class="tmx-box" id="tmx-pa"><div class="tmx-box-h"><b>Aufgaben beim Kunden</b>' + (p.firmaLookupId ? '<button class="tmx-btn pri" onclick="TMX.aufgOpen({firmaId:' + p.firmaLookupId + '})">+ Aufgabe</button>' : "") + "</div>" +
    fehlt("Hier stehen die offenen Aufgaben beim Kunden. Aufgaben, die nur zu diesem Projekt gehören, lassen sich erfassen, sobald die Liste «" + L.aufgaben + "» in SharePoint angelegt ist.") +
    (list.length ? list.map((a) => X.aufgZeile(a, t)).join("") : '<div class="tmx-hint" style="padding:0">Keine offene Aufgabe bei diesem Kunden.</div>') + "</div></div>"; };
const aufgaben = (p) => { if (!X.feat.aufgaben) return aufgabenKunde(p); const t = U.today(), list = tasks(p.id).sort((x, y) => x.Status === y.Status ? ((x.FaelligAm || "9") < (y.FaelligAm || "9") ? -1 : 1) : x.Status === "offen" ? -1 : 1);
  return '<div class="tmx-tab"><div class="tmx-box" id="tmx-pa"><div class="tmx-box-h"><b>Aufgaben</b></div>' +
    (list.length ? list.map((a) => { const done = a.Status !== "offen", s = X.d.schritte.find((y) => y.id === a.PlanElementId), late = !done && a.FaelligAm && a.FaelligAm < t;
      return '<div class="tmx-taskrow"><label class="tmx-task' + (done ? " done" : "") + '"><input type="checkbox"' + (done ? " checked" : "") + ' onchange="TMX.taskToggle(' + a.id + ')"><span><b>' + esc(a.Title) + '</b><small class="' + (late ? "late" : "") + '">' +
        esc([a.ZustaendigId ? U.name(a.ZustaendigId) : "niemand zugeteilt", done ? "erledigt" + (a.ErledigtAm ? " am " + U.dm(a.ErledigtAm) : "") : a.FaelligAm ? (late ? "überfällig seit " : "fällig am ") + U.dm(a.FaelligAm) : "ohne Datum", s ? "gehört zu: " + s.Title : ""].filter(Boolean).join(" · ")) + "</small></span></label>" +
        (done ? "" : '<button class="tmx-btn link" onclick="TMX.taskDrop(' + a.id + ')" title="Aufgabe ist hinfällig">verwerfen</button>') + "</div>"; }).join("") : '<div class="tmx-hint" style="padding:0">Noch keine Aufgabe in diesem Projekt.</div>') +
    '<div class="tmx-addrow"><label style="flex:3 1 240px">Neue Aufgabe<input class="tmx-in" id="tmx-a-titel" type="text" placeholder="z. B. Freitag beim Kunden nachfragen"></label><label>Zuständig' + X.sel("tmx-a-wer", U.me() || "", [["", "Niemand"]].concat(U.team().map((i) => [i, U.name(i)]))) + '</label><label>Fällig am<input class="tmx-in" id="tmx-a-due" type="date"></label>' +
    '<button class="tmx-btn pri" style="min-height:34px" onclick="TMX.taskAdd(' + p.id + ')">Hinzufügen</button></div>' +
    '<div class="tmx-hint" style="padding:10px 0 0">Aufgaben mit Fälligkeit erscheinen in der «Übersicht» unter «Meine Aufgaben» der zuständigen Person.' + (X.feat.plan ? " Erledigen schliesst nur die Aufgabe; ein Gate im Plan bleibt offen, bis es dort abgeschlossen wird." : "") + "</div></div></div>";
};
X.taskAdd = (pid) => { const titel = document.getElementById("tmx-a-titel").value.trim(); if (!titel) return X.msg("Bitte zuerst die Aufgabe beschreiben.", "error");
  const f = { ProjektId: pid, ZustaendigId: Number(document.getElementById("tmx-a-wer").value) || null, Status: "offen", FaelligAm: U.sp(document.getElementById("tmx-a-due").value) };
  X.run(() => X.api.create(L.aufgaben, titel, null, f, null), "Aufgabe gespeichert."); };
X.taskDrop = (id) => { const a = X.d.aufgaben.find((y) => y.id === id); if (!a || !confirm("Aufgabe «" + a.Title + "» als hinfällig verwerfen?")) return;
  X.run(() => X.api.patchGeprueft(L.aufgaben, id, { Status: a.Status }, { Status: "verworfen" }), "Aufgabe verworfen."); };

// ── Notizen im Projekt ────────────────────────────────────────────────
// Zwei Arten: «Notizen zum Projekt» stehen in den Stammdaten des Projekts (Feld Bemerkungen). «Notizen aus CRM» sind die datierten Aktivitäten beim Kunden.
const notizen = (p) => { const list = notes(p), mit = X.feat.notizProjekte, bem = String(p.bemerkungen || "").trim();
  return '<div class="tmx-tab"><div class="tmx-box" id="tmx-pb"><div class="tmx-box-h"><b>Notizen zum Projekt</b><button class="tmx-btn" onclick="ctrl.openProjektForm(' + p.id + ')">Bearbeiten</button></div>' +
    (bem ? '<p class="tmx-bem">' + esc(bem) + "</p>" : '<div class="tmx-hint" style="padding:0">Noch keine Notiz. Sie steht in den Stammdaten des Projekts (Feld «Bemerkungen») und eignet sich für Dauerhaftes, zum Beispiel Abmachungen mit dem Kunden.</div>') + "</div>" +
    '<div class="tmx-box" id="tmx-pn"><div class="tmx-box-h"><b>Notizen aus CRM</b><button class="tmx-btn pri" onclick="TMX.aktOpen({firmaId:' + (p.firmaLookupId || "null") + ",projektId:" + p.id + '})">+ Notiz</button></div>' +
    (mit ? "" : fehlt("Hier stehen alle Notizen aus dem CRM zu diesem Kunden. Einem einzelnen Projekt lassen sie sich zuordnen, sobald das Feld «TMProjektIds» in SharePoint angelegt ist.")) +
    (list.length ? list.slice(0, 30).map((n) => X.aktHtml(n, mit ? p.id : null)).join("") : '<div class="tmx-hint" style="padding:0">' + (mit ? "Im CRM ist noch keine Notiz diesem Projekt zugeordnet." : "Im CRM ist noch keine Notiz zu diesem Kunden erfasst.") + "</div>") +
    '<div class="tmx-hint" style="padding:10px 0 0">«+ Notiz» speichert eine Aktivität im CRM. Sie steht auch auf der Firmenseite.' + (mit ? " Sie kann mehreren Projekten zugeordnet sein. " : " ") +
    (p.firmaLookupId ? '<button class="tmx-btn link" onclick="ctrl.openFirma(' + p.firmaLookupId + ')">Zur Firmenseite</button>' : "") + "</div></div></div>"; };

// ── Richtwert: Kurstage pflegen ───────────────────────────────────────
const kurstage = (p) => { const r = U.projRaw(p.id), rw = X.richtwert(p.id), z = (v) => v == null ? "" : String(v);
  return '<section class="tmx-dcard"><div class="tmx-dcard-h"><b>Richtwert Konzeption</b><span class="tmx-dnote">' + U.tage(rw.v) + '</span></div><div class="tmx-dcard-b"><div class="tmx-addrow" style="border:none;margin:0;padding:8px 0 0">' +
    '<label>Kurstage neu entwickelt<input class="tmx-in" id="tmx-k-neu" type="number" min="0" step="0.5" value="' + esc(z(r.KurstageNeuTM)) + '"></label><label>Kurstage aktualisiert<input class="tmx-in" id="tmx-k-upd" type="number" min="0" step="0.5" value="' + esc(z(r.KurstageUpdateTM)) + '"></label>' +
    '<button class="tmx-btn" style="min-height:34px" onclick="TMX.kurstageSave(' + p.id + ')">Speichern</button></div><div class="tmx-hint" style="padding:8px 0 0">Richtwert = 3 × neue Kurstage + 1 × aktualisierte Kurstage. Leer heisst «noch offen», 0 heisst «keine».</div></div></section>'; };
X.kurstageSave = (pid) => { const z = (id) => { const v = document.getElementById(id).value.trim(); return v === "" ? null : Number(v); }, n = z("tmx-k-neu"), u = z("tmx-k-upd");
  if ([n, u].some((v) => v != null && (!Number.isFinite(v) || v < 0))) return X.msg("Bitte Kurstage als Zahl ab 0 eingeben.", "error");
  X.run(() => X.api.patch(L.projekte, pid, { KurstageNeuTM: n, KurstageUpdateTM: u }), "Kurstage gespeichert."); };

// ── Einhängen in die bestehende Projektansicht ────────────────────────
const innen = (html) => html.slice('<div class="tmx-tab">'.length, -"</div>".length);
// Überblick: je Thema das Nächste, der Rest liegt einen Klick dahinter
const ueberblick = (p) => {
  const F = X.feat, t = U.today(), ko = kundenOffen(p), es = U.einsaetze().filter((x) => x.d && x.p && x.p.id === p.id).sort((a, b) => a.d < b.d ? -1 : 1), kommend = es.filter((x) => x.d >= t);
  const offen = tasks(p.id).filter((a) => a.Status === "offen").sort((x, y) => (x.FaelligAm || "9") < (y.FaelligAm || "9") ? -1 : 1);
  const ss = steps(p.id), fertig = ss.filter((s) => s.AbgeschlossenAm).length, next = ss.filter((s) => !s.AbgeschlossenAm).sort((x, y) => (x.Beginn || "9") < (y.Beginn || "9") ? -1 : 1)[0], ns = notes(p);
  const box = (titel, cnt, body, text, js) => '<section class="tmx-dcard"><div class="tmx-dcard-h"><b>' + titel + (cnt == null ? "" : ' <span class="cnt">' + cnt + "</span>") + '</b><button class="tmx-dlink" onclick="' + js + '">' + text + ' →</button></div><div class="tmx-dcard-b">' + body + "</div></section>";
  const leer = (text) => '<div class="tmx-hint" style="padding:10px 0 4px">' + text + "</div>";
  const eHtml = kommend.slice(0, 3).map((x) => '<button class="tmx-drow" onclick="TMX.einsatzShow(' + x.id + ')"><span class="date">' + U.wt(x.d) + ", " + U.dm(x.d) + '</span><span class="main"><b>' + esc(x.e.title || U.umfang(x.e)) + "</b><small>" + esc([U.umfang(x.e), x.e.ort].filter(Boolean).join(" · ")) + '</small></span><span class="who">' +
    (x.lead ? esc([x.lead, x.co].filter(Boolean).map((id) => U.name(id).split(" ")[0]).join(", ")) : '<span class="tmx-z red">Referent offen</span>') + "</span></button>").join("") || leer("Kein kommender Einsatz geplant.");
  const aHtml = offen.slice(0, 3).map((a) => { const late = a.FaelligAm && a.FaelligAm < t;
    return '<label class="tmx-task"><input type="checkbox" onchange="TMX.taskToggle(' + a.id + ')"><span><b>' + esc(a.Title) + '</b><small class="' + (late ? "late" : "") + '">' + esc([a.ZustaendigId ? U.name(a.ZustaendigId) : "niemand zugeteilt", a.FaelligAm ? (late ? "überfällig seit " : "fällig am ") + U.dm(a.FaelligAm) : "ohne Datum"].join(" · ")) + "</small></span></label>"; }).join("") || leer("Keine offene Aufgabe.");
  const pHtml = !ss.length ? leer("Noch kein Plan. Das Projekt ist trotzdem voll nutzbar.") : '<div class="tmx-prog"><i style="width:' + Math.round(fertig / ss.length * 100) + '%"></i></div><div class="tmx-hint" style="padding:6px 0 8px">' + fertig + " von " + ss.length + " Schritten abgeschlossen</div>" +
    (next ? '<div class="tmx-nextstep"><small>Nächster Schritt</small><b>' + esc(next.Title) + "</b></div>" : "") +
    ss.filter((s) => !s.AbgeschlossenAm && s.WartetAufText).slice(0, 2).map((s) => '<div class="tmx-nextstep"><small>Wartet auf</small><b>' + esc(s.WartetAufText) + '</b><span class="wait">' + esc(s.Title) + (s.AntwortZugesagtAm ? " · Antwort zugesagt bis " + U.dm(s.AntwortZugesagtAm) : "") + "</span></div>").join("");
  const kHtml = ko.slice(0, 3).map((a) => { const d = U.dat(a.deadline), late = d && d < t;
    return '<label class="tmx-task"><input type="checkbox" onchange="TMX.aufgToggle(' + a.id + ')"><span><b>' + esc(a.title) + '</b><small class="' + (late ? "late" : "") + '">' + esc([U.name(a.kontaktId), d ? (late ? "überfällig seit " : "fällig am ") + U.dm(d) : "ohne Termin"].filter(Boolean).join(" · ")) + "</small></span></label>"; }).join("") || leer("Keine offene Aufgabe bei diesem Kunden.");
  const durch = es.length - kommend.length;
  const eStand = !es.length ? leer("Noch kein Einsatz geplant.") : '<div class="tmx-prog"><i style="width:' + Math.round(durch / es.length * 100) + '%"></i></div><div class="tmx-hint" style="padding:6px 0 8px">' + durch + " von " + es.length + (es.length === 1 ? " Einsatz" : " Einsätzen") + " durchgeführt</div>" +
    (kommend.length ? '<div class="tmx-nextstep"><small>Nächster Einsatz</small><b>' + U.wt(kommend[0].d) + ", " + U.dmy(kommend[0].d) + (kommend[0].e.title ? " · " + esc(kommend[0].e.title) : "") + "</b></div>" : "");
  const nHtml = ns.length ? '<div class="tmx-lastnote"><small>' + U.dmy(ns[0].datum) + " · " + esc(ns[0].kontaktId ? U.name(ns[0].kontaktId) : "ohne Kontakt") + (ns[0].typ ? " · " + esc(ns[0].typ) : "") + "</small><p>" + esc(ns[0].text || ns[0].titel) + "</p></div>" : leer(F.notizProjekte ? "Im CRM ist noch keine Notiz diesem Projekt zugeordnet." : "Im CRM ist noch keine Notiz zu diesem Kunden erfasst.");
  return '<div class="tmx-tab"><div class="tmx-ogrid">' + box("Nächste Einsätze", kommend.length, eHtml, "Alle Einsätze", "TMX.pdReal('einsaetze')") +
    (F.aufgaben ? box("Offene Aufgaben", offen.length, aHtml, "Alle Aufgaben", "TMX.pdSet('planauf')") : box("Offene Aufgaben beim Kunden", ko.length, kHtml, "Alle Aufgaben", "TMX.pdSet('planauf')")) +
    box("Projektplan", null, F.plan ? pHtml : eStand, "Zum Plan", "TMX.pdSet('planauf')") +
    box("Letzte Notiz aus CRM", ns.length, nHtml, "Alle Notizen", "TMX.pdSet('notizen')") +
    (F.richtwert ? kurstage(p) : "") + "</div></div>";
};
// Lässt sich ein Teil nicht zeichnen, steht der Grund an seiner Stelle. Der Rest der Seite bleibt benutzbar.
const sicher = (was, fn) => { try { return fn(); } catch (e) { console.error("[TMX] " + was, e); if (window.debug && window.debug.err) window.debug.err("TMX " + was, e);
  const ort = String((e && e.stack) || "").split("\n").slice(1, 3).map((z) => z.trim().replace(/https?:\/\/[^ )]*\//g, "")).join(" · ");
  return '<div class="tmx-tab"><div class="tmx-box tmx-zeichenfehler"><div class="tmx-box-h"><b>' + esc(was) + ' lässt sich gerade nicht anzeigen</b></div><div class="tmx-hint" style="padding:0">Die Daten sind gespeichert. Bitte diese Meldung weitergeben:<br><code>' + esc(String((e && e.message) || e)) + (ort ? " · " + esc(ort) : "") + "</code></div></div></div>"; } };
const TABS = { ueberblick: (p) => sicher("Der Überblick", () => ueberblick(p)), notizen: (p) => sicher("Die Notizen", () => notizen(p)),
  planauf: (p) => '<div class="tmx-tab">' + innen(sicher("Der Projektplan", () => plan(p))) + innen(sicher("Die Aufgabenliste", () => aufgaben(p))) + "</div>" };
X.pdSet = (tab) => { X.pdTab = tab; const u = state.ui; u.selectedProjektEinsatzId = u.selectedProjektKonzId = null; ctrl.render(); };
X.pdReal = (tab) => { X.pdTab = null; ctrl.setTab("projekt-detail", tab); };
// Ein Projekt öffnet immer im Überblick, ausser ein Ziel ist ausdrücklich genannt
const open0 = ctrl.openProjekt.bind(ctrl);
ctrl.openProjekt = function (id) { const n = X.pdNext; X.pdNext = null; X.pdTab = n === "real" ? null : (n || "ueberblick"); return open0(id); };
X.openProjektReal = (id, tab) => { state.filters.activeTab["projekt-detail"] = tab; X.pdNext = "real"; ctrl.openProjekt(id); };
X.after.push(() => {
  const wrap = document.querySelector(".pd-tabs-wrap"), p = U.proj(state.selection.projektId); if (!wrap || !p) return;
  // Die Zahlen in den Reitern dürfen die Reiter nicht verhindern: Scheitert eine, fehlt nur die Zahl
  const zahl = (fn) => { try { return fn(); } catch (e) { console.error("[TMX] Reiter", e); return 0; } };
  const F = X.feat, nA = zahl(() => F.aufgaben ? tasks(p.id).filter((a) => a.Status === "offen").length : kundenOffen(p).length), nN = zahl(() => notes(p).length), rw = zahl(() => X.richtwert(p.id)) || null;
  const btn = (t) => '<button class="pd-tab' + (X.pdTab === t[0] ? " active" : "") + '" onclick="TMX.pdSet(\'' + t[0] + "')\">" + t[1] + "</button>";
  const k = wrap.querySelector('[data-tab="konzeption"]'), s = wrap.querySelector('[data-tab="stammdaten"]');
  if (k) k.textContent = "Aufwand"; if (s) s.textContent = "Stammdaten";
  wrap.insertAdjacentHTML("afterbegin", btn(["ueberblick", "Überblick"]));
  // Die Reiter sind immer da, auch wenn in SharePoint noch Listen fehlen
  const html = btn(["planauf", "Plan & Aufgaben" + (nA ? " (" + nA + ")" : "")]) + btn(["notizen", "Notizen" + (nN ? " (" + nN + ")" : "")]);
  if (s) s.insertAdjacentHTML("beforebegin", html); else wrap.insertAdjacentHTML("beforeend", html);
  // Kennzahlen stehen nur im Überblick; der Richtwert ergänzt die bestehende Kachel
  const kpis = document.querySelector(".pd-kpis"), kz = document.querySelectorAll(".pd-kpis .pd-kpi")[1];
  if (kz && rw) kz.insertAdjacentHTML("beforeend", '<div class="pd-kpi-sub tmx-rw" title="' + esc(rw.text) + '">Richtwert: <b>' + U.tage(rw.v) + "</b></div>");
  if (kpis) kpis.classList.toggle("tmx-off", X.pdTab !== "ueberblick");
  if (X.pdTab && TABS[X.pdTab]) { wrap.querySelectorAll(".pd-tab[data-tab]").forEach((b) => b.classList.remove("active")); const box = wrap.nextElementSibling; if (box) box.innerHTML = TABS[X.pdTab](p); }
  // In den neuen Reitern scrollt die ganze Projektseite. So bleibt auch in niedrigen Fenstern und auf dem Telefon Platz für den Inhalt.
  const main = wrap.closest(".pd-main"); if (main) main.classList.toggle("tmx-frei", !!(X.pdTab && TABS[X.pdTab]));
  X.planZeig();
});
})();
