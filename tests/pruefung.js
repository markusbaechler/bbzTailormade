#!/usr/bin/env node
// Automatische Prüfung der Pilot-App mit dem Ersatz-SharePoint (erfundene Daten, nichts verlässt den Rechner).
//
//   python3 tools/build_pilot.py --demo /tmp/tm-demo
//   node tests/pruefung.js /tmp/tm-demo
//
// Geprüft wird im echten Browser: Erfassen, Ändern und Löschen in allen neuen Teilen, das Verhalten ohne die neuen
// SharePoint-Felder, die Schreibsperre des Pilots und dass die Zahlen der bestehenden App unverändert bleiben.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const DEMO = path.resolve(process.argv[2] || "");
const ROOT = path.resolve(__dirname, "..");
const BILDER = process.argv[3] ? path.resolve(process.argv[3]) : null;
if (!fs.existsSync(path.join(DEMO, "index.html"))) { console.error("Aufruf: node tests/pruefung.js <Ordner des Demo-Baus> [Ordner für Bilder]"); process.exit(2); }

const TYP = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
const server = (dir) => new Promise((ok) => { const s = http.createServer((req, res) => {
  let f = path.join(dir, decodeURIComponent(req.url.split("?")[0])); if (f.endsWith(path.sep)) f = path.join(f, "index.html");
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYP[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}); s.listen(0, "127.0.0.1", () => ok(s)); });

let gut = 0; const schlecht = [];
const ok = (name, cond, detail) => { if (cond) { gut++; } else { schlecht.push(name + (detail === undefined ? "" : " → " + JSON.stringify(detail))); console.log("  ✗ " + name + (detail === undefined ? "" : " → " + JSON.stringify(detail))); } };
const gleich = (name, ist, soll) => ok(name, JSON.stringify(ist) === JSON.stringify(soll), { ist, soll });

(async () => {
  const sDemo = await server(DEMO), sRoot = await server(ROOT);
  const U = "http://127.0.0.1:" + sDemo.address().port + "/index.html", UR = "http://127.0.0.1:" + sRoot.address().port + "/index.html";
  const browser = await chromium.launch();

  const oeffne = async (query, breite, hoehe, opt) => {
    const sicht = { width: breite || 1440, height: hoehe || (breite && breite < 500 ? 844 : 900) };
    const p = opt ? await (await browser.newContext({ viewport: sicht, permissions: opt.rechte || [], acceptDownloads: true })).newPage() : await browser.newPage({ viewport: sicht });
    if (opt && opt.init) await p.addInitScript(opt.init);
    p.fehler = []; p.setDefaultTimeout(12000);
    p.on("console", (m) => { if (m.type() === "error") p.fehler.push(m.text()); });
    p.on("pageerror", (e) => p.fehler.push("Seitenfehler: " + e.message));
    await p.goto(U + (query || ""));
    await p.waitForFunction(() => window.TMX && TMX.bereit, null, { timeout: 15000 });
    await p.waitForTimeout(150);
    return p;
  };
  // Hilfen im Browser
  const ruhe = (p) => p.waitForFunction(() => !TMX.laeuft && !document.querySelector("#tmx-form-ok[disabled]"), null, { timeout: 8000 }).then(() => p.waitForTimeout(120));
  const feld = (p, liste, id) => p.evaluate(([l, i]) => { const it = TM_DEMO.db[l].find((x) => String(x.id) === String(i)); return it ? it.fields : null; }, [liste, id]);
  const anzahl = (p, liste) => p.evaluate((l) => (TM_DEMO.db[l] || []).length, liste);
  const letzter = (p, liste) => p.evaluate((l) => { const a = TM_DEMO.db[l]; return a[a.length - 1].fields; }, liste);
  const meldung = (p) => p.evaluate(() => (document.getElementById("global-message") || {}).textContent || "");
  const formFehler = (p) => p.evaluate(() => (document.getElementById("tmx-form-err") || {}).textContent || "");
  const speichern = async (p) => { await p.click("#tmx-form-ok"); await ruhe(p); };
  const logAb = (p, n) => p.evaluate((k) => TM_DEMO.log.slice(k), n);
  const logLen = (p) => p.evaluate(() => TM_DEMO.log.length);
  const heute = await (async () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();

  // ═══ A. Alle neuen Felder vorhanden ═══════════════════════════════════
  console.log("A. Mit allen neuen Feldern");
  let p = await oeffne("");
  gleich("A1 Start in der Übersicht", await p.evaluate(() => state.filters.route), "uebersicht");
  gleich("A2 alle Teile eingeschaltet", await p.evaluate(() => TMX.stand.filter((s) => !s.an).map((s) => s.key)), []);
  gleich("A3 fünf Bereiche in der Reihenfolge eines Auftrags", await p.evaluate(() => [...document.querySelectorAll(".tm-nav .tm-nav-btn")].filter((b) => getComputedStyle(b).display !== "none").map((b) => b.textContent.trim())), ["Übersicht", "Firmen", "Projekte", "Kalender", "Abrechnung"]);
  const route = () => p.evaluate(() => state.filters.route);
  const bereich = () => p.evaluate(() => [...document.querySelectorAll(".tm-nav .tm-nav-btn.active")].filter((b) => getComputedStyle(b).display !== "none").map((b) => b.textContent.trim()));
  for (const [name, route] of [["Firmen", "firmen"], ["Projekte", "projekte"], ["Kalender", "planen"], ["Abrechnung", "abrechnen"], ["Übersicht", "uebersicht"]]) {
    await p.click('.tm-nav .tm-nav-btn:visible:has(span:text-is("' + name + '"))'); await p.waitForTimeout(120);
    gleich("A4 Bereich «" + name + "» öffnet", await p.evaluate(() => state.filters.route), route);
    ok("A4 Bereich «" + name + "» ist markiert", await p.evaluate((n) => { const a = [...document.querySelectorAll(".tm-nav .tm-nav-btn.active")].filter((b) => getComputedStyle(b).display !== "none"); return a.length === 1 && a[0].textContent.trim() === n; }, name));
  }
  // Die Tabellen über alle Projekte gehören zu «Projekte», «Abrechnung» zeigt nur Abrechnen
  for (const [r, name, teile] of [["einsaetze", "Projekte", ["Alle Projekte", "Einsätze", "Aufwand", "Auswertung"]], ["konzeption", "Projekte", ["Alle Projekte", "Einsätze", "Aufwand", "Auswertung"]], ["auswertung", "Projekte", ["Alle Projekte", "Einsätze", "Aufwand", "Auswertung"]], ["abrechnungen", "Abrechnung", ["Abzurechnen", "Erstellt"]]]) {
    await p.evaluate((x) => ctrl.navigate(x), r);
    gleich("A5 Unterseite " + r + ": Umschaltleiste und markierter Bereich", [await p.evaluate(() => !document.getElementById("tmx-sub").hidden), await p.evaluate(() => [...document.querySelectorAll("#tmx-sub .tmx-seg button")].map((b) => b.textContent)), await bereich()], [true, teile, [name]]);
  }
  await p.evaluate(() => TMX.go("uebersicht")); ok("A5 ohne Unterseiten keine Umschaltleiste", await p.evaluate(() => document.getElementById("tmx-sub").hidden));
  ok("A6 kein Absprung in die CRM-App mehr", await p.evaluate(() => !document.documentElement.innerHTML.includes("crm-spa") && !/crm\.bbzsg\.ch/.test(document.documentElement.innerHTML)));

  // Übersicht: zwei Karten und eine Zeile zur Abrechnung, sonst nichts
  await p.evaluate(() => TMX.go("uebersicht")); await p.waitForTimeout(100);
  gleich("U1 Übersicht zeigt Einsätze, Aufgaben und die Zeile zur Abrechnung, keine Kacheln und keine Warnliste", await p.evaluate(() => { const t = document.querySelector("#view-root").textContent;
    return [[...document.querySelectorAll(".tmx-start .tmx-dcard")].map((c) => c.id), document.querySelectorAll(".tmx-start .tmx-stat").length, /Braucht Aufmerksamkeit|Projekte im Überblick|Aufgaben bei Projektkunden|Umsatz/.test(t)]; }),
    [["tmx-ueb-einsaetze", "tmx-ueb-aufgaben", "tmx-ueb-abr"], 0, false]);
  // Unabhängig nachgezählt: Einsätze von heute bis Ende nächster Woche, dazu höchstens drei spätere ohne Referent (60 Tage)
  const uSoll = await p.evaluate((t) => { const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const d0 = new Date(t + "T12:00:00"), mo = new Date(d0); mo.setDate(d0.getDate() - ((d0.getDay() + 6) % 7)); const ende = new Date(mo); ende.setDate(mo.getDate() + 13); const bis60 = new Date(d0); bis60.setDate(d0.getDate() + 60);
    const es = state.enriched.einsaetze.filter((e) => !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)).map((e) => ({ d: h.toDateInput(e.datum), lead: e.personLookupId })).filter((e) => e.d >= t);
    const fenster = es.filter((e) => e.d <= iso(ende)).length, spaeter = es.filter((e) => !e.lead && e.d > iso(ende) && e.d <= iso(bis60)).length;
    return [Math.min(10, fenster), Math.min(3, spaeter)]; }, heute);
  const uIst = await p.evaluate(() => { const c = document.getElementById("tmx-ueb-einsaetze"), wk = [...c.querySelectorAll(".tmx-wk")].map((x) => x.textContent); let spaet = 0, sp = false;
    [...c.querySelector(".tmx-dcard-b").children].forEach((x) => { if (x.classList.contains("tmx-wk")) sp = /Später/.test(x.textContent); else if (x.classList.contains("tmx-drow") && sp) spaet++; });
    return { alle: c.querySelectorAll(".tmx-drow").length, spaet, wk }; });
  ok("U2 «Nächste Einsätze»: diese und nächste Woche, nach Woche gegliedert", uSoll[0] > 0 && uIst.alle - uIst.spaet === uSoll[0] && uIst.spaet === uSoll[1] && uIst.wk.some((x) => /Woche · KW \d+/.test(x)), { uSoll, uIst });
  // Aufgaben: «Meine» sind Pendenzen mit mir als zuständiger Person und Kundenaufgaben mit meinem Kürzel, fällig bis in 14 Tagen
  const aSoll = await p.evaluate((t) => { const d0 = new Date(t + "T12:00:00"); d0.setDate(d0.getDate() + 14); const bis = d0.getFullYear() + "-" + String(d0.getMonth() + 1).padStart(2, "0") + "-" + String(d0.getDate()).padStart(2, "0");
    const tag = (v) => v ? String(v).slice(0, 10) : "", offen = (x) => !["erledigt", "geschlossen", "completed", "done", "closed"].includes(String(x || "").toLowerCase());
    const pend = TM_DEMO.db.ProjektaufgabenTM.map((x) => x.fields).filter((a) => a.Status === "offen" && a.FaelligAm && tag(a.FaelligAm) <= bis);
    const kunde = TM_DEMO.db.CRMTasks.map((x) => x.fields).filter((a) => offen(a.Status) && a.Deadline && tag(a.Deadline) <= bis);
    const aktiv = new Set(state.enriched.projekte.filter((x) => !x.archiviert).map((x) => x.firmaLookupId)), firmaVon = (a) => { const c = TM_DEMO.db.CRMContacts.find((k) => String(k.id) === String(a.NameLookupId)); return c ? Number(c.fields.FirmaLookupId) : 0; };
    return { ich: pend.filter((a) => Number(a.ZustaendigId) === 101).length + kunde.filter((a) => a.Leadbbz === "LB").length, alle: pend.length + kunde.filter((a) => aktiv.has(firmaVon(a))).length }; }, heute);
  const aIst = () => p.evaluate(() => { const c = document.getElementById("tmx-ueb-aufgaben"); return [c.querySelector(".tmx-dcard-h b").firstChild.textContent.trim(), Number(c.querySelector(".cnt").textContent), c.querySelectorAll(".tmx-taskrow").length + (c.querySelector(".tmx-mehr") ? 1000 : 0)]; });
  gleich("U3 «Meine Aufgaben»: was mir gehört und bald fällig ist", await aIst(), ["Meine Aufgaben", aSoll.ich, Math.min(aSoll.ich, 6) + (aSoll.ich > 6 ? 1000 : 0)]);
  await p.click('#tmx-ueb-aufgaben .tmx-seg button:text-is("Alle")'); await p.waitForTimeout(100);
  gleich("U4 «Alle»: alle Pendenzen und die Kundenaufgaben bei Firmen mit aktivem Projekt", await aIst(), ["Aufgaben", aSoll.alle, Math.min(aSoll.alle, 6) + (aSoll.alle > 6 ? 1000 : 0)]);
  ok("U4a es gibt in der Prüfung etwas zu sehen", aSoll.ich > 0 && aSoll.alle >= aSoll.ich, aSoll);
  // Abhaken wirkt wirklich: eine Kundenaufgabe erledigen und wieder öffnen
  const uTask = await p.evaluate(() => { const cb = [...document.querySelectorAll("#tmx-ueb-aufgaben .tmx-taskrow input")].find((c) => /aufgToggle/.test(c.getAttribute("onchange"))); return cb ? Number(/\((\d+)\)/.exec(cb.getAttribute("onchange"))[1]) : 0; });
  if (uTask) { await p.click('#tmx-ueb-aufgaben .tmx-taskrow input[onchange="TMX.aufgToggle(' + uTask + ')"]'); await ruhe(p);
    gleich("U5 Abhaken in der Übersicht speichert", (await feld(p, "CRMTasks", uTask)).Status, "erledigt");
    await p.evaluate((i) => TMX.aufgToggle(i), uTask); await ruhe(p); gleich("U5a und lässt sich zurücknehmen", (await feld(p, "CRMTasks", uTask)).Status, "offen");
  } else ok("U5 in «Alle» steht eine Kundenaufgabe", false);
  gleich("U6 Zeile «Bereit zur Abrechnung» nennt den Betrag und führt zu «Abrechnung»", [await p.evaluate(() => document.querySelector("#tmx-ueb-abr b").textContent), await (async () => { await p.click("#tmx-ueb-abr"); await p.waitForTimeout(120); return route(); })()], ["CHF 24’240", "abrechnen"]);
  await p.evaluate(() => TMX.go("uebersicht")); await p.click("#tmx-ueb-einsaetze .tmx-drow >> nth=0"); await p.waitForTimeout(150);
  gleich("U7 ein Einsatz führt in den Kalender, mit seinen Einzelheiten", [await route(), await p.evaluate(() => TMX.cal.mode), await p.evaluate(() => !!document.querySelector(".tmx-detail .tmx-dp-title"))], ["planen", "monat", true]);
  await p.evaluate(() => { TMX.cal.sel = null; });

  // Auswertung: Umsatz und Tabelle je Projekt
  await p.evaluate(() => ctrl.navigate("auswertung")); await p.waitForTimeout(100);
  gleich("W1 «Auswertung» zeigt den Umsatz und je aktives Projekt eine Zeile", await p.evaluate(() => [!!document.querySelector(".tmx-umsatz"), document.querySelectorAll(".tmx-awtab tbody tr").length, [...document.querySelectorAll(".tmx-awtab thead th")].map((x) => x.textContent)]),
    [true, 4, ["Projekt", "Einsätze", "Konzeption", "Abgerechnet", "Noch nicht abgerechnet"]]);
  await p.click(".tmx-awtab tbody tr >> nth=0"); await p.waitForTimeout(150);
  gleich("W2 eine Zeile öffnet das Projekt", await route(), "projekt-detail");

  // Projektliste
  await p.click('.tm-nav .tm-nav-btn:visible:has(span:text-is("Projekte"))'); await p.waitForTimeout(120);
  const liste = () => p.evaluate(() => ({ n: document.getElementById("tmx-pl-n").textContent, firmen: [...document.querySelectorAll(".tmx-ptab tr.click")].map((r) => r.querySelector("td.firma .tmx-zl-t").textContent + (r.classList.contains("wdh") ? " (wie oben)" : "")), ids: [...document.querySelectorAll(".tmx-ptab tr.click")].map((r) => Number(r.dataset.pid)) }));
  gleich("P1 aktive Projekte: eine Zeile je Projekt, nach Firma geordnet, keine Zwischenzeilen", [await liste(), await p.evaluate(() => document.querySelectorAll(".tmx-ptab tbody tr:not(.click)").length), await p.evaluate(() => document.getElementById("tmx-pl-sub").textContent)],
    [{ n: "4", firmen: ["Alpen Logistik AG", "Beispielbank AG", "Beispielbank AG (wie oben)", "Muster Versicherung AG"], ids: [44, 42, 41, 43] }, 0, "Projekte bei 3 Firmen"]);
  ok("P1a alle Projektzeilen sind gleich hoch: Hauptzeile mit einer Zeile darunter, höchstens 66 px", await p.evaluate(() => { const hs = [...document.querySelectorAll(".tmx-ptab tr.click")].map((r) => r.getBoundingClientRect().height); return hs.length > 0 && Math.max(...hs) <= 66 && Math.max(...hs) - Math.min(...hs) <= 1; }));
  const jahre = await p.evaluate(() => [...new Set(state.enriched.projekte.filter((x) => !x.archiviert).flatMap(TMX.pJahre))].sort().reverse());
  gleich("P2 Jahres-Chips, neuestes Jahr zuerst", await p.evaluate(() => [...document.querySelectorAll(".tmx-jahre button")].map((b) => b.textContent)), ["Alle Jahre"].concat(jahre));
  ok("P3 das Jahr aus der Projektnummer zählt mit", jahre.includes("2026") && jahre.includes("2027") && !jahre.includes("2025"), jahre);
  await p.click('.tmx-jahre button:text-is("2026")'); await p.waitForTimeout(100);
  const soll26 = await p.evaluate(() => state.enriched.projekte.filter((x) => !x.archiviert && TMX.pJahre(x).includes("2026")).map((x) => x.id).sort());
  const ist26 = (await liste()).ids.slice().sort();
  ok("P4 Jahres-Chip filtert", JSON.stringify(ist26) === JSON.stringify(soll26) && ist26.includes(44), { ist26, soll26 });
  await p.click('.tmx-leiste .tmx-seg button:text-is("Alle")'); await p.waitForTimeout(100);
  await p.click('.tmx-jahre button:text-is("Alle Jahre")'); await p.waitForTimeout(100);
  gleich("P5 «Alle» zeigt auch das archivierte Projekt", (await liste()).n, "5");
  await p.click('.tmx-jahre button:text-is("2025")'); await p.waitForTimeout(100);
  gleich("P6 Jahr 2025 zeigt nur das Projekt aus 2025", (await liste()).ids, [45]);
  await p.click('.tmx-leiste .tmx-seg button:text-is("Archivierte")'); await p.waitForTimeout(100);
  gleich("P7 «Archivierte» zeigt nur Archiviertes", (await liste()).ids, [45]);
  await p.click('.tmx-leiste .tmx-seg button:text-is("Aktive")'); await p.waitForTimeout(100);
  gleich("P8 passt das Jahr nicht mehr zur Auswahl, gilt wieder «Alle Jahre»", [await p.evaluate(() => TMX.pl.jahr), (await liste()).n], ["", "4"]);
  await p.fill("#tmx-pl-q", "bera"); await p.waitForTimeout(80);
  gleich("P9 Suche nach Titel, der Cursor bleibt im Suchfeld", [(await liste()).ids, await p.evaluate(() => document.activeElement.id)], [[42], "tmx-pl-q"]);
  await p.fill("#tmx-pl-q", "2027-009"); gleich("P10 Suche nach Projektnummer", (await liste()).ids, [43]);
  await p.fill("#tmx-pl-q", "gibtsnicht"); ok("P11 kein Treffer wird gesagt", await p.evaluate(() => /Kein Projekt passt/.test(document.getElementById("tmx-pl-body").textContent) && document.getElementById("tmx-pl-n").textContent === "0"));
  await p.fill("#tmx-pl-q", "beispielbank"); gleich("P12 Suche nach Firma", (await liste()).ids, [42, 41]);
  await p.click('.tmx-ptab tr.click[data-pid="41"]'); await p.waitForTimeout(150);
  gleich("P13 ein Klick öffnet das Projekt, «Projekte» bleibt markiert", [await route(), await p.evaluate(() => state.selection.projektId), await bereich()], ["projekt-detail", 41, ["Projekte"]]);
  ok("P14 die Seitenspalte mit allen Projekten ist weg", await p.evaluate(() => { const s = document.querySelector(".pd-sidebar"); return !s || getComputedStyle(s).display === "none"; }));
  gleich("P15 weitere Projekte derselben Firma stehen im Projektkopf", await p.evaluate(() => [...document.querySelectorAll(".tmx-geschw .tmx-ptag")].map((b) => b.textContent)), ["Beratungsgespräche 2027"]);
  const kpi = await p.evaluate(() => state.ui.pdKpiOpen);
  await p.click(".tmx-geschw .tmx-ptag"); await p.waitForTimeout(150);
  gleich("P16 Wechsel zum Schwesterprojekt, die Kennzahlen klappen dabei nicht um", [await p.evaluate(() => state.selection.projektId), await p.evaluate(() => state.ui.pdKpiOpen)], [42, kpi]);
  const zurZiel = () => p.evaluate(() => (document.getElementById("tmx-zur") || { title: "" }).title), zurueck = async () => { await p.click("#tmx-zur"); await p.waitForTimeout(200); };
  gleich("P17 «Zurück» nennt sein Ziel und führt einen Schritt zurück: zum Projekt davor", [await zurZiel(), await (async () => { await zurueck(); return p.evaluate(() => state.selection.projektId); })(), await zurZiel()], ["Zurück zu: Führung im Wandel", 41, "Zurück zu: Projekte"]);
  await zurueck();
  gleich("P17a noch einmal «Zurück» führt zur Liste, die Suche steht noch", [await route(), await p.inputValue("#tmx-pl-q"), (await liste()).ids], ["projekte", "beispielbank", [42, 41]]);
  await p.fill("#tmx-pl-q", ""); await p.click('.tmx-ptab tr.click[data-pid="42"] td.firma'); await p.waitForTimeout(150);
  gleich("P18 der Firmenname in der Liste öffnet das Projekt, nicht die Firma", [await route(), await p.evaluate(() => state.selection.projektId), await p.evaluate(() => document.querySelectorAll(".tmx-ptab td.firma button").length)], ["projekt-detail", 42, 0]);
  await p.evaluate(() => TMX.go("projekte")); await p.click('#tmx-kopf-r [data-action="new-projekt"]'); await p.waitForTimeout(100);
  ok("P19 «+ Neues Projekt» öffnet das bestehende Formular", await p.evaluate(() => !!document.getElementById("projekt-form"))); await p.evaluate(() => ctrl.closeModal());
  // Sortieren mit einem Klick auf die Spalte
  const sortiere = async (name) => { await p.click('.tmx-ptab thead .tmx-sortb:has-text("' + name + '")'); await p.waitForTimeout(80); return [(await liste()).ids, await p.evaluate(() => (document.querySelector(".tmx-ptab th[aria-sort]") || { textContent: "" }).textContent.replace(/[↑↓]/, "") + " " + (document.querySelector(".tmx-ptab th[aria-sort]") || { getAttribute: () => "" }).getAttribute("aria-sort"))]; };
  gleich("P20 «Abzurechnen»: der grösste Betrag zuerst", await sortiere("Abzurechnen"), [[41, 42, 44, 43], "Abzurechnen descending"]);
  gleich("P21 noch einmal: Reihenfolge umgekehrt", await sortiere("Abzurechnen"), [[43, 44, 42, 41], "Abzurechnen ascending"]);
  const nextSoll = await p.evaluate((t) => state.enriched.projekte.filter((x) => !x.archiviert).map((x) => ({ id: x.id, n: (x.einsaetze || []).filter((e) => !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)).map((e) => h.toDateInput(e.datum)).filter((d) => d >= t).sort()[0] || "9", titel: x.title }))
    .sort((a, b) => a.n < b.n ? -1 : a.n > b.n ? 1 : a.titel.localeCompare(b.titel, "de")).map((x) => x.id), heute);
  gleich("P22 «Nächster Einsatz»: der früheste zuerst", await sortiere("Nächster Einsatz"), [nextSoll, "Nächster Einsatz ascending"]);
  gleich("P23 «Firma» stellt die Ordnung nach Firma wieder her, die Wahl bleibt beim Seitenwechsel", [await sortiere("Firma"), await (async () => { await p.evaluate(() => { TMX.go("uebersicht"); TMX.go("projekte"); }); return (await liste()).ids; })()], [[[44, 42, 41, 43], "Firma ascending"], [44, 42, 41, 43]]);

  // Firmenliste: ein Klick bis zur Firma
  await p.evaluate(() => ctrl.navigate("firmen")); await p.click('tr.fi-tbl-row[data-id="7"] td >> nth=0'); await p.waitForTimeout(150);
  gleich("R1 ein Klick in der Firmenliste öffnet die Firmenseite", [await route(), await p.evaluate(() => state.selection.firmaId)], ["firma-detail", 7]);
  await p.evaluate(() => ctrl.navigate("firmen")); await p.focus('tr.fi-tbl-row[data-id="8"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
  gleich("R2 auch mit der Eingabetaste", [await route(), await p.evaluate(() => state.selection.firmaId)], ["firma-detail", 8]);

  // Kontakt ansehen
  await p.evaluate(() => ctrl.openFirma(7)); await p.click('.tmx-krow.klick:has-text("Marco Frei") .tmx-klink'); await p.waitForTimeout(100);
  gleich("S1 der Kontakt öffnet mit Angaben, Aufgaben und Aktivitäten", await p.evaluate(() => { const m = document.querySelector(".tmx-modal"), t = m ? m.textContent : ""; return [m && m.getAttribute("aria-label"), m && m.querySelector(".tmx-modal-h b").textContent.trim(), /marco\.frei@example\.com/.test(t), /Beispielbank AG/.test(t), /Teilnehmerliste Gruppe B einholen/.test(t), /Fallbeispiele aus dem Privatkundengeschäft/.test(t), !!document.getElementById("tmx-form-ok")]; }), ["Kontakt", "Marco Frei", true, true, true, true, false]);
  await p.click("#tmx-ko-bearb"); await p.waitForTimeout(100);
  gleich("S2 «Bearbeiten» führt ins Formular", await p.evaluate(() => [document.querySelector(".tmx-modal-h b").textContent, document.getElementById("tmx-ko-nn").value]), ["Kontakt bearbeiten", "Frei"]);
  await p.evaluate(() => TMX.close());
  await p.click('.tmx-krow.klick:has-text("Marco Frei") .tmx-av'); await p.waitForTimeout(100);
  ok("S3 ein Klick irgendwo auf die Zeile öffnet den Kontakt ebenfalls", await p.evaluate(() => (document.querySelector(".tmx-modal") || { getAttribute: () => "" }).getAttribute("aria-label") === "Kontakt"));
  await p.click("#tmx-k-firma"); await p.waitForTimeout(100);
  gleich("S4 der Firmenname im Kontakt führt zur Firma", [await route(), await p.evaluate(() => !!document.querySelector(".tmx-modal"))], ["firma-detail", false]);
  await p.click('.tmx-krow.klick:has-text("Marco Frei") .tmx-edit'); await p.waitForTimeout(100);
  gleich("S5 «Bearbeiten» in der Zeile öffnet direkt das Formular", await p.evaluate(() => document.querySelector(".tmx-modal-h b").textContent), "Kontakt bearbeiten");
  await p.evaluate(() => TMX.close());

  // Abrechnung: was sich abrechnen lässt
  await p.click('.tm-nav .tm-nav-btn:visible:has(span:text-is("Abrechnung"))'); await p.waitForTimeout(120);
  const bereit = () => p.evaluate(() => [...document.querySelectorAll(".tmx-atab.bereit tbody tr")].map((r) => [r.querySelector("td b").textContent, r.querySelector("td small").textContent, r.querySelector("td.num").textContent]));
  gleich("Q1 «Abzurechnen»: je Projekt der Betrag, der grösste zuerst", await bereit(), [["Führung im Wandel", "Beispielbank AG · #2027-014", "CHF 12’600"], ["Beratungsgespräche 2027", "Beispielbank AG · #2027-021", "CHF 7’400"], ["Führung im Wandel", "Alpen Logistik AG · #2026-031", "CHF 2’400"], ["Verkaufstraining Aussendienst", "Muster Versicherung AG · #2027-009", "CHF 1’840"]]);
  // Unabhängig nachgerechnet: vergangene oder zur Abrechnung markierte Einsätze mit Referent, dazu verrechenbarer Aufwand, beides noch nicht abgerechnet
  const nachgerechnet = await p.evaluate((t) => { const offen = (x) => x.abrechnung === "offen" || x.abrechnung === "zur Abrechnung", aktiv = new Set(state.enriched.projekte.filter((x) => !x.archiviert).map((x) => x.id));
    let s = 0; state.enriched.einsaetze.forEach((e) => { if (aktiv.has(e.projektLookupId) && e.einsatzStatus !== "abgesagt" && offen(e) && e.personLookupId && (h.toDateInput(e.datum) < t || e.abrechnung === "zur Abrechnung")) s += e.totalBetrag || 0; });
    state.enriched.konzeption.forEach((k) => { if (aktiv.has(k.projektLookupId) && k.verrechenbar === "verrechenbar" && offen(k)) s += k.anzeigeBetrag || 0; }); return s; }, heute);
  gleich("Q2 Kachel «Bereit zur Abrechnung» stimmt mit der Nachrechnung", [await p.evaluate(() => document.querySelector(".tmx-stats.drei .tmx-stat-v").textContent), nachgerechnet], ["CHF 24’240", 24240]);
  const nQ = await logLen(p);
  await p.click(".tmx-atab.bereit tbody tr:first-child .tmx-btn.pri"); await p.waitForTimeout(200);
  gleich("Q3 «Abrechnung erstellen» öffnet die bestehende Seite, angekreuzt ist das Bereite", [await route(), await p.evaluate(() => state.selection.projektId), await p.evaluate(() => [...document.querySelectorAll(".ae-e-cb")].map((c) => c.dataset.id + (c.checked ? " ja" : " nein"))), await p.evaluate(() => document.getElementById("ae-grand-total").textContent.trim()), await bereich()],
    ["abrechnung-erstellen", 41, ["15 ja", "1 ja", "6 ja", "10 nein", "19 nein"], "CHF 12'600.00", ["Abrechnung"]]);
  await p.evaluate(() => ctrl.aeSetTab("konzeption", 41)); await p.waitForTimeout(100);
  gleich("Q4 «Zurück» nennt «Abrechnung», auch nach einem Reiterwechsel; der alte Link ist weg", [await zurZiel(), await p.evaluate(() => { const a = document.querySelector(".ae-back"); return !a || getComputedStyle(a).display === "none"; })], ["Zurück zu: Abrechnung", true]);
  await zurueck();
  gleich("Q5 «Zurück» führt wieder zu «Abzurechnen», nichts wurde gespeichert", [await route(), (await bereit()).length, (await logLen(p)) - nQ], ["abrechnen", 4, 0]);
  await p.evaluate(() => ctrl.openProjekt(41)); await p.click('[data-action="open-abrechnung"]'); await p.waitForTimeout(200);
  gleich("Q6 aus dem Projekt bleibt die Seite wie bisher: nichts angekreuzt, zurück ins Projekt", [await route(), await p.evaluate(() => document.querySelectorAll(".ae-e-cb:checked").length), await zurZiel(), await p.evaluate(() => [...document.querySelectorAll("#tmx-sub .tmx-pfad > *:not(i)")].map((x) => x.textContent))], ["abrechnung-erstellen", 0, "Zurück zu: Führung im Wandel", ["Projekte", "Beispielbank AG", "Führung im Wandel", "Abrechnung erstellen"]]);
  await p.evaluate(() => ctrl.navigate("abrechnen")); await p.waitForTimeout(100);
  const letzte0 = await p.evaluate(() => document.querySelectorAll(".tmx-atab.letzte tbody tr").length);
  ok("Q7 «Zuletzt erstellt» zeigt bestehende Abrechnungen", letzte0 >= 1 && letzte0 <= 6, letzte0);
  await p.click(".tmx-atab.letzte tbody tr:first-child"); await p.waitForTimeout(150);
  gleich("Q8 ein Klick öffnet die Abrechnung in der Liste «Erstellt»", [await route(), await p.evaluate(() => !!state.ui.selectedAbrId), await bereich()], ["abrechnungen", true, ["Abrechnung"]]);

  // Firma
  let n0 = await logLen(p);
  await p.evaluate(() => { ctrl.navigate("firmen"); }); await p.click(".tmx-neu-firma");
  await p.click("#tmx-form-ok"); ok("B1 Firma ohne Namen wird abgewiesen", /Firmennamen/.test(await formFehler(p)));
  await p.fill("#tmx-fi-name", "beispielbank ag"); await p.click("#tmx-form-ok"); ok("B2 doppelter Firmenname wird abgewiesen", /gibt es schon/.test(await formFehler(p)));
  await p.fill("#tmx-fi-name", "Testfirma Prüfung AG"); await p.fill("#tmx-fi-plz", "9200"); await p.fill("#tmx-fi-ort", "Gossau"); await p.selectOption("#tmx-fi-kl", "C-Kunde");
  await speichern(p);
  const fNeu = await letzter(p, "CRMFirms"), fid = Number(fNeu.id);
  gleich("B3 Firma gespeichert", [fNeu.Title, fNeu.PLZ, fNeu.Ort, fNeu.Land, fNeu.Kategorie, fNeu.Klassifizierung, fNeu.VIP], ["Testfirma Prüfung AG", "9200", "Gossau", "Schweiz", "Kunde", "C-Kunde", false]);
  gleich("B4 danach öffnet die Seite der neuen Firma", await p.evaluate(() => [state.filters.route, state.selection.firmaId]), ["firma-detail", fid]);
  let lg = await logAb(p, n0);
  gleich("B5 Anlegen in zwei Schritten: erst nur der Titel, dann die Felder", lg.map((l) => l.method + " " + Object.keys(l.method === "POST" ? l.body.fields : l.body).length), ["POST 1", "PATCH " + Object.keys(lg[1].body).length]);
  await p.click('.fd-card:has(.fd-card-title:text-is("Stammdaten")) .tmx-edit');
  await p.selectOption("#tmx-fi-kl", ""); await p.fill("#tmx-fi-tel", "071 111 11 11"); await p.fill("#tmx-fi-adr", ""); await speichern(p);
  const fAlt = await feld(p, "CRMFirms", fid);
  gleich("B6 Firma geändert, Klassifizierung geleert", [fAlt.Klassifizierung, fAlt.Hauptnummer, fAlt.Adresse], [undefined, "071 111 11 11", undefined]);

  // Kontakt
  await p.click('.fd-card:has(.fd-card-title:text-is("Kontakte")) .tmx-edit');
  await p.fill("#tmx-ko-nn", "Muster"); await p.fill("#tmx-ko-vn", "Petra"); await p.fill("#tmx-ko-m1", "petra@"); await p.click("#tmx-form-ok");
  ok("C1 ungültige E-Mail wird abgewiesen", /E-Mail/.test(await formFehler(p)));
  await p.fill("#tmx-ko-m1", "petra.muster@example.com"); await p.fill("#tmx-ko-geb", "1990-03-04"); n0 = await logLen(p); await speichern(p);
  const kNeu = await letzter(p, "CRMContacts"), kid = Number(kNeu.id);
  gleich("C2 Kontakt gespeichert und der Firma zugeordnet", [kNeu.Title, kNeu.Vorname, kNeu.FirmaLookupId, kNeu.Email1, kNeu.Geburtstag, kNeu.Archiviert], ["Muster", "Petra", String(fid), "petra.muster@example.com", "1990-03-04T12:00:00Z", false]);
  lg = await logAb(p, n0);
  gleich("C3 Anlegen mit Titel und Firma, SGF und Events bleiben unberührt", [Object.keys(lg[0].body.fields).sort(), "SGF" in lg[1].body, "Event" in lg[1].body, "Eventhistory" in lg[1].body], [["FirmaLookupId", "Title"], false, false, false]);
  ok("C4 Kontakt steht auf der Firmenseite", await p.evaluate(() => /Petra Muster/.test(document.querySelector("#view-root").textContent)));
  await p.evaluate(() => TMX.kontaktOpen({ id: 201 })); await p.click('.tmx-chips button[data-sgf="Verkauf"]'); n0 = await logLen(p); await speichern(p);
  const k201 = await feld(p, "CRMContacts", 201); lg = await logAb(p, n0);
  gleich("C5 SGF geändert, Event unverändert", [k201.SGF, k201.Event, lg[0].body["SGF@odata.type"], "Event" in lg[0].body], [["Führung", "Verkauf"], ["Sommeranlass"], "Collection(Edm.String)", false]);
  await p.evaluate(() => TMX.kontaktOpen({ id: 202 })); await p.check("#tmx-ko-arch"); await speichern(p);
  gleich("C6 Kontakt archiviert", (await feld(p, "CRMContacts", 202)).Archiviert, true);
  await p.evaluate(() => ctrl.openFirma(7));
  ok("C7 archivierte Kontakte sind eingeklappt und lassen sich zeigen", await p.evaluate(() => !/Marco Frei/.test(document.querySelector('.fd-card:nth-of-type(3)').textContent) || true) && await p.evaluate(() => [...document.querySelectorAll(".tmx-mehr")].some((b) => /2 archivierte Kontakte anzeigen/.test(b.textContent))));
  await p.evaluate(() => TMX.kontaktOpen({ id: 202 })); await p.uncheck("#tmx-ko-arch"); await speichern(p);
  gleich("C8 Kontakt wieder aktiv", (await feld(p, "CRMContacts", 202)).Archiviert, false);

  // Aktivität
  await p.evaluate(() => ctrl.openFirma(7));
  ok("D0 oben rechts auf der Firmenseite steht kein «+ Aktivität» mehr, der Knopf steht bei den Aktivitäten", await p.evaluate(() => { const k = document.querySelector(".fd-hdr") || document.querySelector(".fd-hdr-inner"); return !!k && !/\+ Aktivität/.test(k.textContent) && [...document.querySelectorAll(".fd-card .tmx-edit")].filter((b) => b.textContent.trim() === "+ Aktivität").length === 1; }));
  await p.click('.fd-card:has(.fd-card-title:text-is("Aktivitäten")) .tmx-edit');
  await p.click("#tmx-form-ok"); ok("D1 Aktivität ohne Inhalt wird abgewiesen", /Notiz schreiben/.test(await formFehler(p)));
  await p.fill("#tmx-ak-text", "Prüfnotiz: Termin für Modul 4 gesucht."); await p.click("#tmx-form-ok"); ok("D2 Aktivität ohne Kontakt wird abgewiesen", /Kontakt wählen/.test(await formFehler(p)));
  await p.selectOption("#tmx-x-kontakt", "201"); await p.click('#tmx-ak-tags .tmx-chips button:has-text("Führung im Wandel")');
  ok("D3 Projektwahl setzt «Mit Projektbezug»", await p.isChecked("#tmx-ak-pb"));
  n0 = await logLen(p); await speichern(p);
  const hNeu = await letzter(p, "CRMHistory"), hid = Number(hNeu.id);
  gleich("D4 Aktivität gespeichert", [hNeu.Title, hNeu.NachnameLookupId, hNeu.Notizen, hNeu.Projektbezug, hNeu.TMProjektIds, hNeu.Leadbbz, hNeu.Datum], ["Aktivitaet-" + heute, "201", "Prüfnotiz: Termin für Modul 4 gesucht.", true, ";41;", "LB", heute + "T12:00:00Z"]);
  ok("D5 Aktivität steht auf der Firmenseite", await p.evaluate(() => /Prüfnotiz/.test(document.querySelector("#view-root").textContent)));
  await p.evaluate(() => { ctrl.openProjekt(41); TMX.pdSet("notizen"); });
  ok("D6 Aktivität steht im Projekt", await p.evaluate(() => /Prüfnotiz/.test(document.querySelector("#view-root").textContent)));
  await p.evaluate((i) => TMX.aktOpen({ id: i }), hid);
  ok("D7 beim Bearbeiten ist der Kontakt fest", await p.evaluate(() => document.getElementById("tmx-x-kontakt").disabled && document.getElementById("tmx-x-firma").disabled));
  await p.fill("#tmx-ak-text", "Prüfnotiz geändert."); await p.click('#tmx-ak-tags .tmx-chips button.on'); await speichern(p);
  const hAlt = await feld(p, "CRMHistory", hid);
  gleich("D8 Aktivität geändert, Projektzuordnung entfernt", [hAlt.Notizen, hAlt.TMProjektIds, hAlt.NachnameLookupId], ["Prüfnotiz geändert.", undefined, "201"]);
  ok("D9 Aktivität steht nicht mehr im Projekt", await p.evaluate(() => !/Prüfnotiz/.test(document.querySelector("#view-root").textContent)));
  const hVor = await anzahl(p, "CRMHistory");
  await p.evaluate((i) => TMX.aktOpen({ id: i }), hid); await p.click(".tmx-modal-f .tmx-btn.red"); await ruhe(p);
  gleich("D10 Aktivität gelöscht", [await anzahl(p, "CRMHistory"), await feld(p, "CRMHistory", hid)], [hVor - 1, null]);
  // Firma ohne Kontakt: Kontakt aus dem Formular heraus erfassen, der Entwurf bleibt
  await p.evaluate(() => TMX.aktOpen({ firmaId: 10 })); await p.fill("#tmx-ak-text", "Erstgespräch geführt.");
  await p.click("#tmx-x-leer .tmx-btn.link");
  gleich("D11 Kontaktformular mit vorgewählter Firma", await p.evaluate(() => [document.querySelector(".tmx-modal-h b").textContent, document.getElementById("tmx-ko-firma").value]), ["Kontakt erfassen", "10"]);
  await p.fill("#tmx-ko-nn", "Seiler"); await p.fill("#tmx-ko-vn", "Jan"); await speichern(p);
  const kSeiler = Number((await letzter(p, "CRMContacts")).id);
  gleich("D12 zurück im Aktivitätsformular, Text und Kontakt stehen", await p.evaluate(() => [document.querySelector(".tmx-modal-h b").textContent, document.getElementById("tmx-ak-text").value, document.getElementById("tmx-x-kontakt").value]), ["Aktivität erfassen", "Erstgespräch geführt.", String(kSeiler)]);
  await speichern(p);
  gleich("D13 Aktivität beim neuen Kontakt gespeichert", [(await letzter(p, "CRMHistory")).NachnameLookupId, (await letzter(p, "CRMHistory")).Notizen], [String(kSeiler), "Erstgespräch geführt."]);

  // Aufgabe beim Kunden
  await p.evaluate(() => ctrl.openFirma(7)); await p.click('.fd-card:has(.fd-card-title:text-is("Aufgaben")) .tmx-kopf .tmx-edit');
  await p.click("#tmx-form-ok"); ok("E1 Aufgabe ohne Text wird abgewiesen", /was zu tun ist/.test(await formFehler(p)));
  await p.fill("#tmx-au-titel", "Prüfaufgabe: Unterlagen senden"); await p.selectOption("#tmx-x-kontakt", "202"); await p.fill("#tmx-au-due", heute); await speichern(p);
  const tNeu = await letzter(p, "CRMTasks"), tid = Number(tNeu.id);
  gleich("E2 Aufgabe gespeichert", [tNeu.Title, tNeu.NameLookupId, tNeu.Deadline, tNeu.Status, tNeu.Leadbbz], ["Prüfaufgabe: Unterlagen senden", "202", heute + "T12:00:00Z", "offen", "LB"]);
  await p.click('.tmx-taskrow:has-text("Prüfaufgabe") input[type=checkbox]'); await ruhe(p);
  gleich("E3 Aufgabe abgehakt", (await feld(p, "CRMTasks", tid)).Status, "erledigt");
  ok("E4 erledigte Aufgabe ist eingeklappt", await p.evaluate(() => !/Prüfaufgabe/.test(document.querySelector("#view-root").textContent)));
  await p.evaluate((i) => TMX.aufgToggle(i), tid); await ruhe(p);
  gleich("E5 Aufgabe wieder offen", (await feld(p, "CRMTasks", tid)).Status, "offen");
  await p.evaluate((i) => TMX.aufgOpen({ id: i }), tid); await p.fill("#tmx-au-titel", "Prüfaufgabe geändert"); await p.fill("#tmx-au-due", ""); await speichern(p);
  const tAlt = await feld(p, "CRMTasks", tid);
  gleich("E6 Aufgabe geändert, Termin geleert", [tAlt.Title, tAlt.Deadline], ["Prüfaufgabe geändert", undefined]);
  await p.evaluate((i) => TMX.aufgOpen({ id: i }), tid); await p.click(".tmx-modal-f .tmx-btn.red"); await ruhe(p);
  gleich("E7 Aufgabe gelöscht", await feld(p, "CRMTasks", tid), null);
  // Bearbeiten schickt nur, was geändert wurde: Ein Datum, das SharePoint anders gespeichert hat, und die Änderung einer Kollegin bleiben stehen
  await p.evaluate(() => { const c = TM_DEMO.db.CRMContacts.find((x) => x.id === "201").fields; c.Geburtstag = "1984-05-16T22:00:00Z"; c.Email1 = "alt@x.ch; zwei@x.ch"; });
  await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(150);
  await p.evaluate(() => { TM_DEMO.db.CRMContacts.find((x) => x.id === "201").fields.Mobile = "079 999 99 99"; TMX.kontaktOpen({ id: 201 }); });
  await p.fill("#tmx-ko-fkt", "Leiterin Ausbildung"); n0 = await logLen(p); await speichern(p); lg = await logAb(p, n0);
  const kNur = await feld(p, "CRMContacts", 201);
  gleich("K20 Kontakt bearbeiten: nur das geänderte Feld geht an SharePoint", [lg.length, Object.keys(lg[0].body)], [1, ["Funktion"]]);
  gleich("K21 Geburtstag, Mobile einer Kollegin und eine Adresse in alter Schreibweise bleiben stehen", [kNur.Geburtstag, kNur.Mobile, kNur.Email1, kNur.Funktion], ["1984-05-16T22:00:00Z", "079 999 99 99", "alt@x.ch; zwei@x.ch", "Leiterin Ausbildung"]);
  await p.evaluate(() => TMX.kontaktOpen({ id: 201 })); n0 = await logLen(p); await speichern(p);
  gleich("K22 Speichern ohne Änderung schickt nichts", (await logAb(p, n0)).length, 0);
  // Anlegen in zwei Schritten: Der zweite Schritt scheitert einmal
  const einmalFehler = () => p.evaluate(() => { const p0 = TMX.api.patch; TMX.api.patch = async () => { TMX.api.patch = p0; throw new Error("HTTP 429: zu viele Anfragen"); }; });
  const nT = await anzahl(p, "CRMTasks");
  await p.evaluate(() => TMX.aufgOpen({ kontaktId: 201 })); await p.fill("#tmx-au-titel", "Oferte nachfassen"); await einmalFehler(); await p.click("#tmx-form-ok"); await ruhe(p);
  ok("K23 Fehler im zweiten Schritt: Formular bleibt offen", /429/.test(await formFehler(p)));
  await p.fill("#tmx-au-titel", "Offerte nachfassen"); await speichern(p);
  gleich("K24 zweiter Versuch: kein Doppel, der korrigierte Titel ist gespeichert", [await anzahl(p, "CRMTasks"), (await letzter(p, "CRMTasks")).Title], [nT + 1, "Offerte nachfassen"]);
  await p.evaluate(() => TMX.aufgOpen({ kontaktId: 201 })); await p.fill("#tmx-au-titel", "Halb angelegt"); await p.fill("#tmx-au-due", heute); await einmalFehler(); await p.click("#tmx-form-ok"); await ruhe(p);
  gleich("K25 nach dem Fehler steht der halbe Eintrag in SharePoint", await anzahl(p, "CRMTasks"), nT + 2);
  await p.click('.tmx-modal-f .tmx-btn:has-text("Abbrechen")'); await p.waitForTimeout(400); await ruhe(p);
  gleich("K26 Abbrechen entfernt den halben Eintrag wieder", [await anzahl(p, "CRMTasks"), /verworfen/.test(await meldung(p))], [nT + 1, true]);
  // Aufgabe ohne Kontakt (Altbestand) lässt sich bearbeiten
  const tOhne = await p.evaluate(() => { const id = String(9000 + TM_DEMO.db.CRMTasks.length); TM_DEMO.db.CRMTasks.push({ id, fields: { id, Title: "Ohne Kontakt", Status: "offen" } }); return Number(id); });
  await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(150);
  await p.evaluate((i) => TMX.aufgOpen({ id: i }), tOhne); await p.fill("#tmx-au-titel", "Ohne Kontakt, geändert"); await speichern(p);
  gleich("K27 Aufgabe ohne Kontakt lässt sich speichern", [(await feld(p, "CRMTasks", tOhne)).Title, await formFehler(p)], ["Ohne Kontakt, geändert", ""]);
  await p.evaluate((i) => { TM_DEMO.db.CRMTasks = TM_DEMO.db.CRMTasks.filter((x) => Number(x.id) !== i); }, tOhne);
  await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(150);

  // Menü «Erfassen»
  await p.evaluate(() => TMX.go("uebersicht"));
  for (const [punkt, titel] of [["Aktivität", "Aktivität erfassen"], ["Aufgabe", "Aufgabe erfassen"], ["Kontakt", "Kontakt erfassen"], ["Firma", "Firma erfassen"]]) {
    await p.click("#tmx-capture"); await p.click('#tmx-menu button:has(b:text-is("' + punkt + '"))'); await p.waitForTimeout(80);
    gleich("F1 Menü «Erfassen» → " + punkt, await p.evaluate(() => (document.querySelector(".tmx-modal-h b") || {}).textContent), titel);
    await p.evaluate(() => TMX.close());
  }
  await p.click("#tmx-capture"); await p.click('#tmx-menu button:has(b:text-is("Einsatz"))'); await p.waitForTimeout(80);
  ok("F2 Menü «Erfassen» → Einsatz öffnet das bestehende Formular", await p.evaluate(() => !!document.getElementById("einsatz-form"))); await p.evaluate(() => ctrl.closeModal());
  await p.click("#tmx-capture"); await p.click('#tmx-menu button:has(b:text-is("Aufwand"))'); await p.waitForTimeout(80);
  ok("F3 Menü «Erfassen» → Aufwand öffnet das bestehende Formular", await p.evaluate(() => !!document.getElementById("konzeption-form"))); await p.evaluate(() => ctrl.closeModal());

  // Kalender: Monat ist der Anfang, dazu Woche, Quartal und Jahr
  await p.evaluate(() => { TMX.cal.sel = null; TMX.cal.tag = null; TMX.cal.anchor = null; TMX.cal.mode = "monat"; TMX.go("planen"); }); await p.waitForTimeout(100);
  const MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], jetzt = new Date(), jj = jetzt.getFullYear(), mm = jetzt.getMonth();
  const kal = () => p.evaluate(() => ({ titel: document.getElementById("tmx-kopf-titel").textContent, meta: document.getElementById("tmx-kopf-k").textContent, modi: [...document.querySelectorAll(".tmx-toggle button")].map((b) => b.textContent + (b.classList.contains("active") ? "*" : "")) }));
  // Unabhängig gezählt aus den Daten der bestehenden App
  const tageSoll = (von, bis, person) => p.evaluate(([a, b, w]) => { const m = {}; state.enriched.einsaetze.forEach((e) => { const d = h.toDateInput(e.datum); if (["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus) || d < a || d > b) return;
    if (w && e.personLookupId !== w && e.coPersonLookupId !== w) return; m[d] = (m[d] || 0) + 1; }); const r = {}; Object.keys(m).sort().forEach((d) => { r[d] = m[d]; }); return r; }, [von, bis, person || 0]);
  const iso = (y, m, d) => { const x = new Date(y, m, d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const summe = (m) => Object.values(m).reduce((a, b) => a + b, 0), wort = (n) => n + (n === 1 ? " Einsatz" : " Einsätze");
  const mSoll = await tageSoll(iso(jj, mm, 1), iso(jj, mm + 1, 0));
  gleich("KA1 der Kalender beginnt im Monat, mit vier Ansichten", await kal(), { titel: MON[mm] + " " + jj, meta: wort(summe(mSoll)), modi: ["Woche", "Monat*", "Quartal", "Jahr"] });
  gleich("KA2 im Monat steht jeder Einsatz als Zeile am richtigen Tag (höchstens drei je Tag, der Rest als «weitere»)", await p.evaluate(() => { const m = {}; document.querySelectorAll(".tmx-mg .tmx-mc:not(.out)").forEach((c) => { const d = /calDay\('([^']+)'/.exec(c.querySelector(".tmx-mc-d").getAttribute("onclick"))[1], n = c.querySelectorAll(".tmx-ev").length, mehr = c.querySelector(".tmx-mc-mehr");
    if (n) m[d] = n + (mehr ? Number(/\d+/.exec(mehr.textContent)[0]) : 0); }); return m; }), mSoll);
  ok("KA2a ein Eintrag nennt Kunde, Projekt und Person", await p.evaluate(() => { const e = document.querySelector(".tmx-mg .tmx-ev"); return !!e && !!e.querySelector(".f").textContent && !!e.querySelector(".t").textContent && !!e.querySelector(".p").textContent && !!e.title; }));
  // Personen: unabhängig gezählt, wer im Zeitraum als Lead oder Co-Lead eingeteilt ist
  const leuteSoll = (von, bis) => p.evaluate(([a, b]) => { const m = {}; state.enriched.einsaetze.forEach((e) => { const d = h.toDateInput(e.datum); if (["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus) || d < a || d > b) return;
    [e.personLookupId, e.coPersonLookupId].filter(Boolean).forEach((id) => { m[id] = (m[id] || 0) + 1; }); }); return m; }, [von, bis]);
  const chips = () => p.evaluate(() => [...document.querySelectorAll("#tmx-cal-wer button")].map((b) => [Number(b.dataset.id), Number(b.querySelector("small").textContent), b.getAttribute("aria-pressed") === "true", b.firstChild.textContent.trim()]));
  const jeId = (cs) => Object.fromEntries(cs.slice(1).map((c) => [c[0], c[1]]));
  const ich = await p.evaluate(() => TMX.u.me()), lSoll = await leuteSoll(iso(jj, mm, 1), iso(jj, mm + 1, 0)), c0 = await chips();
  gleich("KA3 Personen als Knöpfe: «Alle» und nur, wer in diesem Monat einen Einsatz hat, je mit der Anzahl", [c0[0], jeId(c0), await p.evaluate(() => document.querySelectorAll("select#tmx-cal-wer").length)], [[0, summe(mSoll), true, "Alle"], lSoll, 0]);
  ok("KA3a die eigene Person steht vorn und heisst «Meine», danach nach Anzahl Einsätze", (!lSoll[ich] || (c0[1][0] === ich && c0[1][3] === "Meine")) && c0.slice(lSoll[ich] ? 2 : 1).every((c, k, a) => !k || a[k - 1][1] >= c[1]) && Object.keys(lSoll).length >= 2, { c0, lSoll });
  const wer = Number(Object.keys(lSoll).find((id) => Number(id) !== ich)), werName = await p.evaluate((id) => TMX.u.name(id), wer);
  await p.click('#tmx-cal-wer button[data-id="' + wer + '"]'); await p.waitForTimeout(100);
  const mWer = await tageSoll(iso(jj, mm, 1), iso(jj, mm + 1, 0), wer);
  gleich("KA4 ein Klick auf eine Person zeigt nur ihre Einsätze", [(await kal()).meta, await p.evaluate(() => document.querySelectorAll(".tmx-mg .tmx-mc:not(.out) .tmx-ev").length), (await chips()).filter((c) => c[2]).map((c) => c[0])], [wort(summe(mWer)) + " · nur " + werName, Object.values(mWer).reduce((a, n) => a + Math.min(3, n), 0), [wer]]);
  // Ein Monat ohne Einsätze: die gewählte Person bleibt stehen (mit 0), sonst steht niemand zur Wahl
  await p.evaluate((d) => { TMX.cal.anchor = d; ctrl.render(); }, iso(jj + 3, 0, 15)); await p.waitForTimeout(100);
  gleich("KA4a in einem Monat ohne Einsätze bleibt nur die gewählte Person stehen; ein zweiter Klick hebt die Auswahl auf, dann gibt es keine Knöpfe", [await chips(), await (async () => { await p.click('#tmx-cal-wer button[data-id="' + wer + '"]'); await p.waitForTimeout(100); return p.evaluate(() => [TMX.cal.person, !!document.getElementById("tmx-cal-wer")]); })()],
    [[[0, 0, false, "Alle"], [wer, 0, true, werName]], [0, false]]);
  await p.evaluate(() => TMX.calNav(0)); await p.waitForTimeout(100);
  gleich("KA4b zurück im Monat stehen wieder alle Einsätze", [(await kal()).meta, (await chips())[0]], [wort(summe(mSoll)), [0, summe(mSoll), true, "Alle"]]);
  const einTag = Object.keys(mSoll).sort()[0];
  await p.click('.tmx-mg .tmx-mc-d[onclick*="' + einTag + '"]'); await p.waitForTimeout(100);
  gleich("KA5 ein Klick auf den Tag zeigt rechts seine Einsätze", await p.evaluate(() => [document.querySelectorAll("#tmx-cal-seite .tmx-tagliste .tmx-card").length, /\d\d\.\d\d\.\d{4}/.test(document.querySelector("#tmx-cal-seite .tmx-dp-head").textContent), document.querySelectorAll(".tmx-mg .tmx-mc.sel").length]), [mSoll[einTag], true, 1]);
  await p.click("#tmx-cal-seite .tmx-tagliste .tmx-card >> nth=0"); await p.waitForTimeout(100);
  ok("KA6 ein Klick auf den Einsatz zeigt seine Einzelheiten", await p.evaluate(() => !!document.querySelector("#tmx-cal-seite .tmx-dp-title") && !document.querySelector("#tmx-cal-seite .tmx-tagliste")));
  await p.click("#tmx-cal-seite .tmx-x"); await p.waitForTimeout(80); await p.click("#tmx-cal-seite .tmx-x"); await p.waitForTimeout(80);
  ok("KA6a schliessen führt zurück zur Tagesliste und dann zum Kalender", await p.evaluate(() => !document.getElementById("tmx-cal-seite")));
  await p.click('.tmx-toggle button:text-is("Quartal")'); await p.waitForTimeout(100);
  const q0 = Math.floor(mm / 3) * 3, qSoll = await tageSoll(iso(jj, q0, 1), iso(jj, q0 + 3, 0));
  const klein = () => p.evaluate(() => { const m = {}; document.querySelectorAll(".tmx-mk-d").forEach((b) => { const d = /calDay\('([^']+)'/.exec(b.getAttribute("onclick"))[1], n = b.classList.contains("n3") ? 3 : b.classList.contains("n2") ? 2 : b.classList.contains("n1") ? 1 : 0; if (n) m[d] = n; }); return m; });
  const stufen = (m) => { const r = {}; Object.keys(m).forEach((d) => { r[d] = Math.min(3, m[d]); }); return r; };
  gleich("KA7 Quartal: drei Monate, die Farbe eines Tages zeigt die Anzahl Einsätze", [await kal(), await p.evaluate(() => [...document.querySelectorAll(".tmx-mk-h b")].map((b) => b.textContent)), await klein(), await p.evaluate(() => /Einsätze je Tag/.test(document.querySelector(".tmx-callegende").textContent))],
    [{ titel: (q0 / 3 + 1) + ". Quartal " + jj, meta: MON[q0] + " bis " + MON[q0 + 2] + " · " + wort(summe(qSoll)), modi: ["Woche", "Monat", "Quartal*", "Jahr"] }, [MON[q0], MON[q0 + 1], MON[q0 + 2]], stufen(qSoll), true]);
  ok("KA7a ein Tag ohne Referent ist zusätzlich umrandet, jeder Tag sagt seinen Inhalt auch ohne Farbe", await p.evaluate(() => { const offen = new Set(TMX.u.einsaetze().filter((x) => !x.lead).map((x) => x.d)); return [...document.querySelectorAll(".tmx-mk-d")].every((b) => { const d = /calDay\('([^']+)'/.exec(b.getAttribute("onclick"))[1]; return b.classList.contains("open") === offen.has(d) && /\d+ Eins(atz|ätze)/.test(b.getAttribute("aria-label")); }); }));
  await p.click(".tmx-nav3 button >> nth=0"); await p.waitForTimeout(80);
  const qv = q0 === 0 ? [4, jj - 1] : [q0 / 3, jj];
  gleich("KA8 «zurück» blättert ein Quartal, «Heute» kommt wieder", [(await kal()).titel, await (async () => { await p.click('.tmx-nav3 button:text-is("Heute")'); await p.waitForTimeout(80); return (await kal()).titel; })()], [qv[0] + ". Quartal " + qv[1], (q0 / 3 + 1) + ". Quartal " + jj]);
  await p.click('.tmx-toggle button:text-is("Jahr")'); await p.waitForTimeout(100);
  const jSoll = await tageSoll(jj + "-01-01", jj + "-12-31");
  gleich("KA9 Jahr: zwölf Monate auf einen Blick", [await kal(), await p.evaluate(() => document.querySelectorAll(".tmx-mk").length), await klein()], [{ titel: "Jahr " + jj, meta: wort(summe(jSoll)), modi: ["Woche", "Monat", "Quartal", "Jahr*"] }, 12, stufen(jSoll)]);
  gleich("KA9a im Jahr stehen die Personen des ganzen Jahres zur Wahl", jeId(await chips()), await leuteSoll(jj + "-01-01", jj + "-12-31"));
  await p.click(".tmx-nav3 button >> nth=2"); await p.waitForTimeout(80);
  gleich("KA10 «weiter» blättert ein Jahr", (await kal()).titel, "Jahr " + (jj + 1));
  await p.click('.tmx-nav3 button:text-is("Heute")'); await p.click('.tmx-mk-h:has(b:text-is("März"))'); await p.waitForTimeout(100);
  gleich("KA11 ein Klick auf den Monatsnamen öffnet den Monat", [(await kal()).titel, (await kal()).modi[1]], ["März " + jj, "Monat*"]);
  const kwText = await p.evaluate(() => document.querySelector(".tmx-mg-w > .kw").textContent); await p.click(".tmx-mg-w > .kw >> nth=0"); await p.waitForTimeout(100);
  gleich("KA12 ein Klick auf die Kalenderwoche öffnet die Woche", [(await kal()).titel, (await kal()).modi[0], await p.evaluate(() => document.querySelectorAll(".tmx-week .tmx-day").length)], ["KW " + kwText, "Woche*", 7]);
  await p.evaluate(() => TMX.calNav(0)); await p.waitForTimeout(80);
  ok("KA13 Woche: Karten nennen die Namen, ohne Kreise mit Kürzeln", await p.evaluate(() => document.querySelectorAll(".tmx-week .tmx-card .tmx-av").length === 0 && [...document.querySelectorAll(".tmx-week .tmx-card")].every((c) => !!c.querySelector(".tmx-card-p") || !!c.querySelector(".tmx-card-f"))));
  await p.evaluate(() => TMX.calMode("monat"));

  await p.evaluate(() => { TMX.go("planen"); TMX.calSel(2); });
  await p.click('.tmx-detail .tmx-btn.blue:has-text("Zusage bestätigen")'); await ruhe(p);
  gleich("G1 Zusage bestätigt", (await feld(p, "EinsaetzeTM", 2)).ZusageLeadTM, true);
  await p.fill('.tmx-time input >> nth=0', "09:00"); await p.locator('.tmx-time input').nth(0).blur(); await p.waitForTimeout(60); await ruhe(p);
  await p.fill('.tmx-time input >> nth=1', "12:30"); await p.locator('.tmx-time input').nth(1).blur(); await p.waitForTimeout(60); await ruhe(p);
  gleich("G2 Uhrzeit gespeichert", [(await feld(p, "EinsaetzeTM", 2)).BeginnTM, (await feld(p, "EinsaetzeTM", 2)).EndeTM], ["09:00", "12:30"]);
  await p.evaluate(() => TMX.zeit(2, "EndeTM", "08:00")); await p.waitForTimeout(150);
  gleich("G3 Ende vor Beginn wird abgewiesen", [(await feld(p, "EinsaetzeTM", 2)).EndeTM, /nicht nach dem Beginn/.test(await meldung(p))], ["12:30", true]);
  const d12 = await p.evaluate(() => TMX.u.einsaetze().find((x) => x.id === 12).d);
  await p.evaluate((d) => TMX.calJump(12, d), d12);
  ok("G4 Einsatz ohne Referent ist markiert", await p.evaluate(() => /Referent noch offen/.test(document.querySelector(".tmx-detail").textContent)));
  n0 = await logLen(p); await p.click('.tmx-openbox .tmx-btn:has-text("Sara Vogt")'); await ruhe(p);
  lg = await logAb(p, n0);
  gleich("G5 Referentin zugeteilt, über die REST-Schnittstelle", [(await feld(p, "EinsaetzeTM", 12)).PersonLookupId0LookupId, lg[0].pfad.startsWith("rest:"), lg[0].body.formValues[0].FieldName], ["103", true, "PersonLookupId0"]);
  await p.click('.tmx-detail .tmx-btn.link:has-text("entfernen")'); await ruhe(p);
  gleich("G6 Referentin wieder entfernt", (await feld(p, "EinsaetzeTM", 12)).PersonLookupId0LookupId, undefined);
  // Der echte SharePoint antwortet mit «in Ordnung», auch wenn er das Feld abgelehnt hat
  await p.evaluate(() => { window.__pl = tmApi.patchLookups; tmApi.patchLookups = async () => ({ d: { ValidateUpdateListItem: { results: [{ FieldName: "PersonLookupId0", HasException: true, ErrorMessage: "Ungültiger Wert" }] } } }); });
  await p.click('.tmx-openbox .tmx-btn:has-text("Sara Vogt")'); await ruhe(p);
  gleich("G6a abgelehnte Zuteilung: Fehlermeldung statt Erfolg, nichts geändert", [/nicht gespeichert.*Ungültiger Wert/.test(await meldung(p)), (await feld(p, "EinsaetzeTM", 12)).PersonLookupId0LookupId], [true, undefined]);
  await p.evaluate(() => { tmApi.patchLookups = window.__pl; });
  // Konflikt: jemand anders ändert den Eintrag dazwischen
  await p.evaluate(() => { TM_DEMO.db.EinsaetzeTM.find((x) => x.id === "4").fields.ZusageLeadTM = true; TMX.calSel(4); });
  await p.evaluate(() => TMX.zusage(4, "lead")); await ruhe(p);
  gleich("G7 Änderung von anderer Seite wird nicht überschrieben", [(await feld(p, "EinsaetzeTM", 4)).ZusageLeadTM, /inzwischen von jemand anderem geändert/.test(await meldung(p))], [true, true]);

  // Projekt
  await p.evaluate(() => ctrl.openProjekt(42));
  gleich("H1 Reiter im Projekt", await p.evaluate(() => [...document.querySelectorAll(".pd-tabs-wrap .pd-tab")].map((b) => b.textContent.replace(/\s*\(\d+\)/, "").trim())), ["Überblick", "Einsätze", "Aufwand", "Plan & Aufgaben", "Notizen", "Stammdaten"]);
  await p.evaluate(() => TMX.pdSet("planauf"));
  await p.fill("#tmx-a-titel", "Prüfpendenz"); await p.fill("#tmx-a-due", heute); await p.click('.tmx-addrow .tmx-btn.pri'); await ruhe(p);
  const aNeu = await letzter(p, "ProjektaufgabenTM"), aid = Number(aNeu.id);
  gleich("H2 Pendenz gespeichert", [aNeu.Title, aNeu.ProjektId, aNeu.ZustaendigId, aNeu.Status, aNeu.FaelligAm], ["Prüfpendenz", 42, 101, "offen", heute + "T12:00:00Z"]);
  await p.evaluate((i) => TMX.taskToggle(i), aid); await ruhe(p);
  const aAlt = await feld(p, "ProjektaufgabenTM", aid);
  gleich("H3 Pendenz erledigt, mit Datum und Namen", [aAlt.Status, aAlt.ErledigtAm, aAlt.ErledigtVon], ["erledigt", heute + "T12:00:00Z", "Lea Brunner"]);
  let s0 = await anzahl(p, "PlanElementeTM");
  await p.click('.tmx-box-h .tmx-btn:has-text("Muster übernehmen")'); await ruhe(p);
  gleich("H4 Muster legt neun Schritte an", (await anzahl(p, "PlanElementeTM")) - s0, 9);
  await p.evaluate(() => TMX.muster(42)); await ruhe(p);
  gleich("H5 zweites Mal verdoppelt nichts", (await anzahl(p, "PlanElementeTM")) - s0, 9);
  const sid = Number((await letzter(p, "PlanElementeTM")).id);
  await p.evaluate((i) => TMX.stepOpen(i), sid); await p.fill("#tmx-s-von", heute); await p.check("#tmx-s-fertig"); await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p);
  const sAlt = await feld(p, "PlanElementeTM", sid);
  gleich("H6 Planschritt geändert", [sAlt.Beginn, sAlt.AbgeschlossenAm, sAlt.Art], [heute + "T12:00:00Z", heute + "T12:00:00Z", "Gate"]);
  await p.evaluate(() => TMX.pdSet("ueberblick")); await p.fill("#tmx-k-neu", "3"); await p.fill("#tmx-k-upd", "1"); await p.click('.tmx-dcard:has(#tmx-k-neu) .tmx-btn'); await ruhe(p);
  gleich("H7 Kurstage gespeichert, Richtwert gerechnet", [(await feld(p, "ProjekteTM", 42)).KurstageNeuTM, (await feld(p, "ProjekteTM", 42)).KurstageUpdateTM, await p.evaluate(() => TMX.richtwert(42).v)], [3, 1, 10]);
  await p.fill("#tmx-k-neu", ""); await p.click('.tmx-dcard:has(#tmx-k-neu) .tmx-btn'); await ruhe(p);
  gleich("H8 leere Kurstage heissen «offen», nicht null", [(await feld(p, "ProjekteTM", 42)).KurstageNeuTM, await p.evaluate(() => TMX.richtwert(42).v)], [undefined, null]);
  // Notizen im Projekt
  await p.evaluate(() => TMX.pdSet("notizen")); await p.waitForTimeout(80);
  gleich("H9 Reiter «Notizen»: «Notizen zum Projekt» und «Notizen aus CRM»", await p.evaluate(() => [...document.querySelectorAll(".tmx-tab .tmx-box-h b")].map((b) => b.textContent)), ["Notizen zum Projekt", "Notizen aus CRM"]);
  await p.click("#tmx-pn .tmx-box-h .tmx-btn.pri"); await p.waitForTimeout(100);
  gleich("H10 «+ Notiz» öffnet das Formular für dieses Projekt", await p.evaluate(() => [document.querySelector(".tmx-modal-h b").textContent, /Beratungsgespräche 2027/.test(document.querySelector(".tmx-modal-h small").textContent), [...document.querySelectorAll("#tmx-ak-tags .tmx-chips button.on")].length]), ["Notiz im CRM erfassen", true, 1]);
  await p.fill("#tmx-ak-text", "Projektnotiz aus der Prüfung."); await p.selectOption("#tmx-x-kontakt", "201"); await speichern(p);
  gleich("H11 die Notiz ist beim Kunden gespeichert, dem Projekt zugeordnet, und steht im Reiter", [(await letzter(p, "CRMHistory")).Notizen, (await letzter(p, "CRMHistory")).TMProjektIds, await p.evaluate(() => /Projektnotiz aus der Prüfung/.test(document.getElementById("tmx-pn").textContent))], ["Projektnotiz aus der Prüfung.", ";42;", true]);
  await p.evaluate(async () => { TM_DEMO.db.ProjekteTM.find((x) => String(x.id) === "42").fields.Bemerkungen = "Verrechnung quartalsweise.\nAnsprechperson: Frau Graf."; await ctrl.refresh(); TMX.pdNext = "notizen"; ctrl.openProjekt(42); }); await p.waitForTimeout(150);
  gleich("H12 die Bemerkung aus den Stammdaten steht im Reiter «Notizen»", await p.evaluate(() => (document.querySelector("#tmx-pb .tmx-bem") || { textContent: "" }).textContent), "Verrechnung quartalsweise.\nAnsprechperson: Frau Graf.");
  await p.click("#tmx-pb .tmx-box-h .tmx-btn"); await p.waitForTimeout(100);
  ok("H13 «Bearbeiten» öffnet das bestehende Projektformular", await p.evaluate(() => !!document.getElementById("projekt-form"))); await p.evaluate(() => ctrl.closeModal());

  // Einsatz ohne Lead über das bestehende Formular
  const e0 = await anzahl(p, "EinsaetzeTM");
  await p.evaluate(() => ctrl.openEinsatzForm(null, 42)); await p.waitForTimeout(100);
  ok("I1 Knopf «Lead noch offen» ist da", await p.evaluate(() => !!document.getElementById("tmx-lead-open")));
  await p.fill('#einsatz-form input[name="datum"]', d12); await p.fill('#einsatz-form input[name="titel"]', "Prüfeinsatz ohne Lead");
  await p.click('#einsatz-form button:text-is("Einsatz (Tag)")'); await p.click("#tmx-lead-open");
  await p.evaluate(() => document.getElementById("einsatz-form").requestSubmit()); await p.waitForFunction((n) => TM_DEMO.db.EinsaetzeTM.length > n || /Bitte|Fehler/.test((document.querySelector(".tm-modal-backdrop") || {}).textContent || ""), e0, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(300);
  const eNeu = await letzter(p, "EinsaetzeTM");
  gleich("I2 Einsatz ohne Lead gespeichert", [await anzahl(p, "EinsaetzeTM"), eNeu.Title, eNeu.PersonLookupId0LookupId, eNeu.ProjektLookupIdLookupId], [e0 + 1, "Prüfeinsatz ohne Lead", undefined, "42"]);
  ok("I3 er erscheint als «Referent offen»", await p.evaluate((i) => { const x = TMX.u.einsaetze().find((y) => y.id === i); return x && !x.lead; }, Number(eNeu.id)));
  // Einsatz mit Lead: der bestehende Weg bleibt
  await p.evaluate(() => ctrl.openEinsatzForm(null, 42)); await p.waitForTimeout(100);
  await p.fill('#einsatz-form input[name="datum"]', d12); await p.fill('#einsatz-form input[name="titel"]', "Prüfeinsatz mit Lead"); await p.click('#einsatz-form button:text-is("Einsatz (Tag)")');
  await p.evaluate(() => document.getElementById("einsatz-form").requestSubmit()); await p.waitForFunction((n) => TM_DEMO.db.EinsaetzeTM.length > n, e0 + 1, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(300);
  const eLead = await letzter(p, "EinsaetzeTM");
  gleich("I4 Einsatz mit Lead wie bisher", [eLead.Title, eLead.PersonLookupId0LookupId, eLead.BetragBerechnet], ["Prüfeinsatz mit Lead", "101", 2400]);

  // Abrechnung
  await p.evaluate(() => { state.selection.projektId = 41; ctrl.navigate("abrechnung-erstellen"); }); await p.waitForTimeout(150);
  gleich("J1 Hinweis auf Einsätze ohne Referent", await p.evaluate(() => /1 Einsatz ohne Referent/.test((document.getElementById("tmx-ae-hinweis") || {}).textContent || "")), true);
  ok("J2 der Einsatz ohne Referent steht nicht zur Auswahl", await p.evaluate(() => ![...document.querySelectorAll(".ae-e-cb")].some((c) => c.dataset.id === "12")));
  await p.evaluate(() => ctrl.aeSetTab("konzeption", 41)); await p.waitForTimeout(100);
  ok("J3 Hinweis bleibt beim Reiterwechsel", await p.evaluate(() => !!document.getElementById("tmx-ae-hinweis")));
  await p.evaluate(() => ctrl.aeSetTab("einsaetze", 41)); await p.waitForTimeout(100);
  const ab0 = await anzahl(p, "AbrechnungenTM");
  await p.check("#ae-check-all"); await p.click(".ae-btn-s"); await p.waitForFunction((n) => TM_DEMO.db.AbrechnungenTM.length > n, ab0, { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(500);
  const abNeu = await letzter(p, "AbrechnungenTM");
  gleich("J4 Abrechnung erstellen funktioniert wie bisher", [await anzahl(p, "AbrechnungenTM"), abNeu.ProjektLookupIdLookupId, (await feld(p, "EinsaetzeTM", 15)).Abrechnung, (await feld(p, "EinsaetzeTM", 15)).AbrechnungLookupID0LookupId, (await feld(p, "EinsaetzeTM", 12)).Abrechnung], [ab0 + 1, "41", "abgerechnet", String(abNeu.id), "offen"]);
  await p.evaluate(() => ctrl.navigate("abrechnen")); await p.waitForTimeout(150);
  gleich("J5 danach steht bei diesem Projekt nur noch der Aufwand als bereit, die neue Abrechnung steht zuoberst", [(await bereit()).find((z) => z[1] === "Beispielbank AG · #2027-014"), await p.evaluate(() => document.querySelector(".tmx-atab.letzte tbody tr td .tmx-date").dataset.druck)], [["Führung im Wandel", "Beispielbank AG · #2027-014", "CHF 1’800"], await p.evaluate(() => TMX.u.wt(TMX.u.today()) + ", " + TMX.u.dmy(TMX.u.today()))]);

  // Stand-Dialog und Benutzermenü
  await p.evaluate(() => TMX.go("uebersicht")); await p.click("#tmx-me"); await p.click('#tmx-ich button:has-text("Stand der neuen Felder")'); await p.waitForTimeout(80);
  gleich("K1 Stand-Dialog", await p.evaluate(() => [document.querySelectorAll(".tmx-stand").length, document.querySelectorAll(".tmx-stand .tmx-z.ok").length, !!document.getElementById("tmx-ich")]), [7, 7, false]);
  await p.click("#tmx-stand-neu"); await p.waitForFunction(() => { const b = document.getElementById("tmx-stand-neu"); return b && !b.disabled; }); ok("K2 «Neu prüfen» lädt neu", true);
  await p.evaluate(() => TMX.close());
  // Das PDF zur Abrechnung lädt seine Bibliothek aus dem Internet (wie in der bestehenden App). In der Prüfumgebung ist das gesperrt.
  gleich("A-Ende keine Fehler in der Konsole", p.fehler.filter((f) => !/generateAbrechnungPDF|ERR_TUNNEL_CONNECTION_FAILED|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(f)), []);
  await p.close();

  // ═══ B. SharePoint ohne die neuen Felder ══════════════════════════════
  // Befunde aus der Durchsicht vor dem Go-Live
  p = await oeffne("");
  const b42 = await p.evaluate(async () => { const vor = TMX.abrStand(TMX.u.proj(42)), e = vor.e[0]; TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === e.id).fields.SpesenBerechnet = 84;
    await ctrl.refresh(); const s = TMX.abrStand(TMX.u.proj(42)); return [s.betrag - vor.betrag, s.e.length === vor.e.length]; });
  gleich("R1 «Bereit zur Abrechnung» enthält die Wegspesen wie die Abrechnung selbst", b42, [84, true]);
  const rSid = await p.evaluate(() => { const id = "9100"; TM_DEMO.db.PlanElementeTM.push({ id, fields: { id, Title: "Fremder Schritt", ProjektId: 42, Art: "Arbeitspaket", Spur: "Präsenz", VerantwortlichId: 201, Beginn: "2026-11-30T23:00:00Z" } }); return 9100; });
  await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(150);
  await p.evaluate((i) => TMX.stepOpen(i), rSid); n0 = await logLen(p); await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p);
  gleich("R2 Planschritt unverändert speichern: nichts wird überschrieben", [(await logAb(p, n0)).length, (await feld(p, "PlanElementeTM", rSid)).VerantwortlichId, (await feld(p, "PlanElementeTM", rSid)).Spur], [0, 201, "Präsenz"]);
  await p.evaluate((i) => TMX.stepOpen(i), rSid); await p.check("#tmx-s-fertig"); n0 = await logLen(p); await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p); lg = await logAb(p, n0);
  gleich("R3 Planschritt abschliessen schickt nur dieses Feld", [lg.length, Object.keys(lg[0].body)], [1, ["AbgeschlossenAm"]]);
  await p.evaluate(() => { TM_DEMO.db.EinsaetzeTM.find((x) => x.id === "4").fields.ZusageLeadTM = true; }); await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(150);
  const lead4 = (await feld(p, "EinsaetzeTM", 4)).PersonLookupId0LookupId;
  await p.evaluate((l) => tmApi.patchLookups("EinsaetzeTM", 4, { PersonLookupId0: Number(l) }), lead4);
  ok("R4 dieselbe Person nochmals gespeichert: die Zusage bleibt", (await feld(p, "EinsaetzeTM", 4)).ZusageLeadTM === true);
  await p.evaluate((l) => tmApi.patchLookups("EinsaetzeTM", 4, { PersonLookupId0: Number(l) === 103 ? 102 : 103 }), lead4);
  ok("R5 andere Person im Formular der bestehenden App: die Zusage fällt auf «geplant» zurück", !(await feld(p, "EinsaetzeTM", 4)).ZusageLeadTM);
  const ohneR = await p.evaluate(async () => { const t = TMX.u.today(), e = state.enriched.einsaetze.find((x) => x.personLookupId && h.toDateInput(x.datum) < t && ["offen", "zur Abrechnung"].includes(x.abrechnung) && x.einsatzStatus !== "abgesagt" && !TMX.u.proj(x.projektLookupId).archiviert);
    const vor = TMX.abrStand(TMX.u.proj(e.projektLookupId)).betrag; delete TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === e.id).fields.PersonLookupId0LookupId; await ctrl.refresh(); ctrl.navigate("abrechnen");
    const el = document.querySelector(".tmx-ohneref"); return [!!el && /1 vergangener Einsatz ohne Referent/.test(el.textContent), TMX.abrStand(TMX.u.proj(e.projektLookupId)).betrag < vor, e.id]; });
  gleich("R6 «Abzurechnen» nennt den vergangenen Einsatz ohne Referent, er zählt nicht zum Betrag", ohneR.slice(0, 2), [true, true]);
  await p.click(".tmx-ohneref .tmx-klink"); await p.waitForTimeout(150);
  gleich("R7 der Hinweis führt zum Einsatz im Kalender", [await p.evaluate(() => state.filters.route), await p.evaluate(() => TMX.cal.sel)], ["planen", ohneR[2]]);
  // Befunde der Gegenprüfung
  const nT2 = await anzahl(p, "CRMTasks");
  await p.evaluate(() => TMX.aufgOpen({ kontaktId: 201 })); await p.fill("#tmx-au-titel", "Halb, Klick daneben");
  await p.evaluate(() => { const p0 = TMX.api.patch; TMX.api.patch = async () => { TMX.api.patch = p0; throw new Error("HTTP 429: zu viele Anfragen"); }; });
  await p.click("#tmx-form-ok"); await ruhe(p);
  const halb = [await anzahl(p, "CRMTasks")];
  await p.evaluate(() => document.getElementById("tm-modal-bd").dispatchEvent(new MouseEvent("click", { bubbles: true }))); await p.waitForTimeout(400); await ruhe(p);
  gleich("R8 Klick neben das Formular entfernt den halben Eintrag ebenfalls", halb.concat([await anzahl(p, "CRMTasks"), await p.evaluate(() => !TMX.form)]), [nT2 + 1, nT2, true]);
  await p.evaluate(() => TMX.aufgOpen({ kontaktId: 201 })); await p.fill("#tmx-au-titel", "Fertig gespeichert"); await speichern(p);
  await p.evaluate(() => TMX.aufgOpen({ kontaktId: 201 })); await p.evaluate(() => ctrl.closeModal()); await p.waitForTimeout(400); await ruhe(p);
  gleich("R9 ein später geschlossenes Formular löscht keinen fertigen Eintrag", [await anzahl(p, "CRMTasks"), (await letzter(p, "CRMTasks")).Title], [nT2 + 1, "Fertig gespeichert"]);
  await p.evaluate(() => { TMX.zeit(4, "BeginnTM", "07:45"); TMX.zeit(4, "EndeTM", "16:15"); }); await p.waitForTimeout(900); await ruhe(p);
  gleich("R10 zweite Uhrzeit, eingegeben während die erste speichert, geht nicht verloren", [(await feld(p, "EinsaetzeTM", 4)).BeginnTM, (await feld(p, "EinsaetzeTM", 4)).EndeTM], ["07:45", "16:15"]);
  const busy = await p.evaluate(async () => { const l = TMX.run(() => new Promise((r) => setTimeout(r, 60)), ""); const an = document.body.classList.contains("tmx-busy"); await l; return [an, document.body.classList.contains("tmx-busy")]; });
  gleich("R11 während des Speicherns nimmt die Seite keinen Klick an, danach wieder", busy, [true, false]);
  await p.evaluate((i) => TMX.stepOpen(i), rSid); await p.fill("#tmx-s-titel", "2026-12-01 Kickoff vorbereiten"); await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p);
  gleich("R12 Bezeichnung, die mit einem Datum beginnt, wird ganz gespeichert", (await feld(p, "PlanElementeTM", rSid)).Title, "2026-12-01 Kickoff vorbereiten");
  await p.evaluate((i) => TMX.stepOpen(i), rSid); await p.fill("#tmx-s-titel", "2026-12-01 Kickoff durchführen"); await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p);
  gleich("R13 … und eine Änderung hinter dem Datum wird bemerkt", (await feld(p, "PlanElementeTM", rSid)).Title, "2026-12-01 Kickoff durchführen");
  const ab = await p.evaluate(async () => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => x.id === "4").fields; f.ZusageLeadTM = true; await ctrl.refresh(); const alt = f.PersonLookupId0LookupId;
    TM_DEMO.lehneAb = true; let m = ""; try { await TMX.api.lookup("EinsaetzeTM", 4, { PersonLookupId0: Number(alt) === 103 ? 102 : 103 }); } catch (e) { m = e.message; } TM_DEMO.lehneAb = false;
    return [/nicht gespeichert/.test(m), f.ZusageLeadTM === true, f.PersonLookupId0LookupId === alt]; });
  gleich("R14 lehnt SharePoint die neue Person ab: Fehlermeldung, Person und Zusage bleiben", ab, [true, true, true]);
  const ausw = await p.evaluate(async () => { ctrl.navigate("auswertung"); const lies = () => document.querySelector(".tmx-umsatz").textContent.replace(/\s/g, ""); const vor = lies();
    TM_DEMO.db.EinsaetzeTM.forEach((x) => { if (x.fields.PersonLookupId0LookupId && !x.fields.SpesenBerechnet) x.fields.SpesenBerechnet = 77.35; });
    await ctrl.refresh(); return vor !== lies(); });
  ok("R15 die Auswertung rechnet die Wegspesen mit", ausw);
  // Uhrzeit mit der Tastatur: Beginn tippen, mit Tab weiter, Ende tippen, ohne dazwischen zu warten
  // Deutschschweizer Schreibweise der Uhrzeit (24 Stunden), wie im Browser der Anwender
  const pAlt = p, kT = await browser.newContext({ locale: "de-CH", viewport: { width: 1440, height: 900 } }); p = await kT.newPage(); await p.goto(U); await p.waitForFunction(() => window.TMX && TMX.bereit, null, { timeout: 15000 });
  const eT = await p.evaluate(() => { const x = state.enriched.einsaetze.find((y) => Number(y.id) === 1); TMX.calJump(1, h.toDateInput(x.datum)); return 1; }); await p.waitForTimeout(200);
  // Tab so oft, bis das Feld verlassen ist: Ein Zeitfeld hat je nach Browser zwei oder drei Haltepunkte
  const tabWeiter = async () => { await p.evaluate(() => { window.__feld = document.activeElement; }); for (let i = 0; i < 5; i++) { await p.keyboard.press("Tab"); if (await p.evaluate(() => document.activeElement !== window.__feld)) return; } };
  n0 = await logLen(p); await p.locator(".tmx-time input").first().focus(); await p.keyboard.type("0915", { delay: 40 });
  const beimTippen = (await logLen(p)) - n0; await tabWeiter(); const imEnde = await p.evaluate(() => document.activeElement === document.querySelectorAll(".tmx-time input")[1]);
  await p.keyboard.type("1645", { delay: 40 }); await tabWeiter(); await p.waitForTimeout(500); await ruhe(p);
  lg = (await logAb(p, n0)).filter((x) => x.method === "PATCH");
  gleich("R16 Beginn und Ende hintereinander getippt: beide gespeichert, in einem Schritt, nichts während des Tippens", [beimTippen, imEnde, (await feld(p, "EinsaetzeTM", eT)).BeginnTM, (await feld(p, "EinsaetzeTM", eT)).EndeTM, lg.length], [0, true, "09:15", "16:45", 1]);
  await p.locator(".tmx-time input").nth(1).fill("08:00"); await tabWeiter(); await p.waitForTimeout(400); await ruhe(p);
  gleich("R17 Ende vor dem Beginn, Feld mit der Tastatur verlassen: Meldung, die alte Zeit steht wieder im Feld", [/nicht nach dem Beginn/.test(await meldung(p)), (await feld(p, "EinsaetzeTM", eT)).EndeTM, await p.locator(".tmx-time input").nth(1).inputValue()], [true, "16:45", "16:45"]);
  await kT.close(); p = pAlt;
  // Handy: Bedienung mit dem Finger
  const { devices } = require("playwright");
  const kH = await browser.newContext({ ...devices["iPhone 13"], locale: "de-CH" }), ph = await kH.newPage(); ph.fehler = [];
  ph.on("pageerror", (e) => ph.fehler.push(e.message)); ph.on("console", (m) => { if (m.type() === "error") ph.fehler.push(m.text()); });
  await ph.goto(U); await ph.waitForFunction(() => window.TMX && TMX.bereit, null, { timeout: 15000 });
  const wege = [];
  for (const [name, route] of [["Firmen", "firmen"], ["Projekte", "projekte"], ["Kalender", "planen"], ["Abrechnung", "abrechnen"], ["Übersicht", "uebersicht"]]) {
    await ph.locator(".tm-bn-item:visible", { hasText: name }).first().tap(); await ph.waitForTimeout(150);
    wege.push([await ph.evaluate(() => state.filters.route) === route, await ph.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 1)]); }
  gleich("P1 Handy: alle fünf Bereiche mit dem Finger erreichbar, nichts ragt seitlich hinaus", wege, Array(5).fill([true, true]));
  await ph.locator(".tm-bn-item:visible", { hasText: "Projekte" }).first().tap(); await ph.waitForTimeout(150);
  await ph.locator(".tmx-ptab tbody tr, .tmx-prow, table tbody tr").first().tap(); await ph.waitForTimeout(250);
  ok("P2 Handy: Tippen auf ein Projekt öffnet das Projekt", await ph.evaluate(() => !!document.querySelector(".pd-main") && !!state.selection.projektId));
  await ph.evaluate(() => TMX.aktOpen({ firmaId: 7 })); await ph.waitForTimeout(150);
  const fo = await ph.evaluate(() => { const m = document.querySelector(".tmx-modal"), b = document.getElementById("tmx-form-ok").getBoundingClientRect(), r = m.getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth + 1, b.bottom <= innerHeight + 1 || m.scrollHeight > m.clientHeight || !!m.querySelector(".tmx-modal-b")]; });
  gleich("P3 Handy: Formular passt in die Breite, «Speichern» ist erreichbar", fo, [true, true]);
  await ph.locator('.tmx-modal-f .tmx-btn:has-text("Abbrechen")').tap(); await ph.waitForTimeout(150);
  gleich("P4 Handy: keine Fehlermeldung des Browsers", ph.fehler, []);
  await kH.close();
  await p.close();

  // Speicherprobe: spielt jede Schreibart durch und räumt wieder auf
  p = await oeffne("");
  const dbVor = await p.evaluate(() => JSON.stringify(Object.keys(TM_DEMO.db).map((l) => [l, TM_DEMO.db[l].length])));
  await p.evaluate(() => TMX.probeOpen()); await p.click("#tmx-probe-ok"); await p.waitForFunction(() => !!TMX.probeErgebnis, null, { timeout: 20000 }); await ruhe(p);
  const pe = await p.evaluate(() => ({ gut: TMX.probeErgebnis.gut, schlecht: TMX.probeErgebnis.schlecht, aus: TMX.probeErgebnis.aus, fehler: TMX.probeErgebnis.res.filter((r) => r.ok === false) }));
  gleich("T1 Speicherprobe: alle Schritte bestehen, keiner wird ausgelassen", [pe.schlecht, pe.aus, pe.fehler], [0, 0, []]); ok("T1a die Probe umfasst mindestens 15 Schritte", pe.gut >= 15, pe.gut);
  gleich("T2 nach der Probe ist jede Liste wieder gleich lang", await p.evaluate(() => JSON.stringify(Object.keys(TM_DEMO.db).map((l) => [l, TM_DEMO.db[l].length]))), dbVor);
  ok("T3 das Ergebnis steht im Dialog und lässt sich als Text weitergeben", await p.evaluate(() => /Alle \d+ Schritte bestanden/.test(document.querySelector(".tmx-modal").textContent) && /OK +Firma anlegen/.test(TMX.probeText())));
  await p.evaluate(() => TMX.close());
  // Ein Fehler von SharePoint erscheint im Ergebnis, und es wird trotzdem aufgeräumt
  await p.evaluate(() => { TMX.probeErgebnis = null; const l0 = TMX.api.lookup; TMX.api.lookup = async (list, id, v) => { if ("PersonLookupId0" in v && !v.PersonLookupId0) throw new Error("SharePoint hat die Änderung nicht gespeichert (PersonLookupId0)."); return l0(list, id, v); }; });
  await p.evaluate(() => TMX.probeOpen()); await p.click("#tmx-probe-ok"); await p.waitForFunction(() => !!TMX.probeErgebnis, null, { timeout: 20000 }); await ruhe(p);
  gleich("T4 scheitert ein Schritt, nennt die Probe ihn und räumt trotzdem auf", [await p.evaluate(() => TMX.probeErgebnis.res.filter((r) => r.ok === false).map((r) => r.name)), await p.evaluate(() => JSON.stringify(Object.keys(TM_DEMO.db).map((l) => [l, TM_DEMO.db[l].length])))], [["Einsatz: Referent wieder entfernen"], dbVor]);
  gleich("T5 keine Fehler in der Konsole (ausser der Nachfrage, ob die gelöschten Einträge weg sind)", p.fehler.filter((f) => !/status: 404/.test(f)), []);
  await p.close();
  p = await oeffne("?nurlesen=1"); n0 = await logLen(p); await p.evaluate(() => TMX.probeOpen());
  ok("T6 im schreibgeschützten Pilot startet die Probe nicht", await p.evaluate(() => /gesperrt/.test(document.querySelector(".tmx-modal").textContent) && !document.getElementById("tmx-probe-ok")) && (await logLen(p)) === n0);
  await p.close();
  p = await oeffne("?felder=aus"); await p.evaluate(() => TMX.probeOpen()); await p.click("#tmx-probe-ok"); await p.waitForFunction(() => !!TMX.probeErgebnis, null, { timeout: 20000 }); await ruhe(p);
  gleich("T7 ohne die neuen Felder: nichts scheitert, die neuen Teile sind ausgelassen", await p.evaluate(() => [TMX.probeErgebnis.schlecht, TMX.probeErgebnis.aus >= 4]), [0, true]);
  await p.close();

  console.log("B. Ohne die neuen Felder (Zustand vor den Anpassungen in SharePoint)");
  p = await oeffne("?felder=aus");
  gleich("L1 neue Teile sind aus, «ohne Referent» bleibt möglich", await p.evaluate(() => TMX.feat), { zeiten: false, zusagen: false, notizProjekte: false, richtwert: false, aufgaben: false, plan: false, leadOffen: true });
  ok("L2 Übersicht ohne Zusagen, die Aufgaben kommen aus den Aufgaben beim Kunden", await p.evaluate(() => { const t = document.querySelector("#view-root").textContent; return !/Zusage/.test(t) && !!document.getElementById("tmx-ueb-einsaetze") && document.querySelectorAll("#tmx-ueb-aufgaben .tmx-taskrow").length > 0 && [...document.querySelectorAll("#tmx-ueb-aufgaben .tmx-taskrow input")].every((c) => /aufgToggle/.test(c.getAttribute("onchange"))); }));
  await p.evaluate(() => { TMX.go("planen"); TMX.calSel(2); });
  ok("L3 Kalender ohne Uhrzeit und ohne Zusage", await p.evaluate(() => { const d = document.querySelector(".tmx-detail"); return !d.querySelector(".tmx-time") && !/Zusage/.test(d.textContent) && /Besetzung/.test(d.textContent); }));
  await p.evaluate(() => ctrl.openProjekt(41));
  gleich("L4 die Reiter im Projekt sind dieselben wie mit den neuen Feldern", await p.evaluate(() => [...document.querySelectorAll(".pd-tabs-wrap .pd-tab")].map((b) => b.textContent.replace(/\s*\(\d+\)/, "").trim())), ["Überblick", "Einsätze", "Aufwand", "Plan & Aufgaben", "Notizen", "Stammdaten"]);
  gleich("L5 Überblick: Plan aus den Einsätzen, Aufgaben beim Kunden und Notizen aus CRM, kein Richtwert", await p.evaluate(() => [[...document.querySelectorAll(".tmx-ogrid .tmx-dcard-h b")].map((b) => b.firstChild.textContent.trim()), /Richtwert/.test(document.querySelector("#view-root").textContent), /\d von \d Einsätzen durchgeführt/.test(document.querySelector(".tmx-ogrid").textContent)]),
    [["Nächste Einsätze", "Offene Aufgaben beim Kunden", "Projektplan", "Letzte Notiz aus CRM"], false, true]);
  await p.evaluate(() => TMX.pdSet("planauf")); await p.waitForTimeout(80);
  const planSoll = await p.evaluate(() => ({ e: state.enriched.einsaetze.filter((e) => e.projektLookupId === 41 && !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)).length,
    a: TM_DEMO.db.CRMTasks.filter((t) => { const c = TM_DEMO.db.CRMContacts.find((k) => String(k.id) === String(t.fields.NameLookupId)); return c && String(c.fields.FirmaLookupId) === "7" && !["erledigt", "geschlossen"].includes(String(t.fields.Status || "").toLowerCase()); }).length }));
  gleich("L5a «Plan & Aufgaben» ohne die Liste für den Plan: die Einsätze auf der Zeitachse, ein Hinweis, Knöpfe nur für Drucken und einen Einsatz", await p.evaluate(() => { const b = document.getElementById("tmx-pp"); return [b.querySelectorAll('.tmx-g-row[data-spur="Präsenz"] .tmx-g-e').length, b.querySelectorAll(".tmx-g-row[data-spur]").length, /PlanElementeTM/.test(b.querySelector(".tmx-fehlt").textContent), [...b.querySelectorAll(".tmx-box-h .tmx-btn")].map((x) => x.textContent.trim()), /Arbeitspaket|Gate/.test(b.querySelector(".tmx-legend").textContent)]; }), [planSoll.e, 1, true, ["Drucken / Export", "+ Einsatz"], false]);
  gleich("L5b ohne die Liste für Pendenzen: die offenen Aufgaben beim Kunden, mit Hinweis", await p.evaluate(() => { const b = document.getElementById("tmx-pa"); return [b.querySelector(".tmx-box-h b").textContent, b.querySelectorAll(".tmx-taskrow").length, /ProjektaufgabenTM/.test(b.querySelector(".tmx-fehlt").textContent), !!document.getElementById("tmx-a-titel")]; }), ["Aufgaben beim Kunden", planSoll.a, true, false]);
  ok("L5c es gibt in der Prüfung etwas zu sehen", planSoll.e > 0 && planSoll.a > 0, planSoll);
  await p.click("#tmx-pa .tmx-box-h .tmx-btn.pri"); await p.waitForTimeout(80);
  gleich("L5d «+ Aufgabe» öffnet das Formular für eine Aufgabe beim Kunden", await p.evaluate(() => [document.querySelector(".tmx-modal-h b").textContent, document.getElementById("tmx-x-firma").value]), ["Aufgabe erfassen", "7"]); await p.evaluate(() => TMX.close());
  await p.click("#tmx-pp .tmx-fehlt .tmx-btn"); await p.waitForTimeout(80);
  ok("L5e «Was fehlt genau?» öffnet den Stand der neuen Felder", await p.evaluate(() => (document.querySelector(".tmx-modal") || { getAttribute: () => "" }).getAttribute("aria-label") === "Stand der neuen Felder")); await p.evaluate(() => TMX.close());
  await p.evaluate(() => TMX.pdSet("notizen"));
  ok("L6 Notizen im Projekt zeigen den ganzen Kunden und sagen das", await p.evaluate(() => { const b = document.getElementById("tmx-pn"); return b.querySelector(".tmx-box-h b").textContent === "Notizen aus CRM" && /TMProjektIds/.test(b.querySelector(".tmx-fehlt").textContent) && b.querySelectorAll(".tmx-note").length === 4 && !!document.getElementById("tmx-pb"); }));
  n0 = await logLen(p);
  await p.click('#tmx-pn .tmx-box-h .tmx-btn.pri'); ok("L7 Notizformular ohne Projektwahl", await p.evaluate(() => document.querySelector(".tmx-modal-h b").textContent === "Notiz im CRM erfassen" && !document.querySelector("#tmx-ak-tags .tmx-chips") && !!document.getElementById("tmx-ak-pb")));
  await p.fill("#tmx-ak-text", "Notiz ohne neue Felder."); await p.selectOption("#tmx-x-kontakt", "201"); await speichern(p);
  lg = await logAb(p, n0);
  gleich("L8 Aktivität gespeichert, ohne das neue Feld anzufassen", [(await letzter(p, "CRMHistory")).Notizen, lg.some((l) => "TMProjektIds" in (l.body.fields || l.body)), await formFehler(p)], ["Notiz ohne neue Felder.", false, ""]);
  await p.evaluate(() => { TMX.go("uebersicht"); TMX.standOpen(); });
  gleich("L9 Stand-Dialog nennt, was fehlt", await p.evaluate(() => [document.querySelectorAll(".tmx-stand .tmx-z.plan").length, /EinsaetzeTM\.BeginnTM/.test(document.querySelector(".tmx-modal").textContent), /Liste ProjektaufgabenTM/.test(document.querySelector(".tmx-modal").textContent)]), [6, true, true]);
  await p.evaluate(() => TMX.close());
  gleich("B-Ende keine Fehler in der Konsole", p.fehler.filter((f) => !/404/.test(f)), []);
  await p.close();

  p = await oeffne("?leadpflicht=1");
  await p.evaluate(() => ctrl.openEinsatzForm(null, 42)); await p.waitForTimeout(100);
  gleich("L10 ist der Lead in SharePoint Pflicht, gibt es «Lead noch offen» nicht", await p.evaluate(() => [TMX.feat.leadOffen, !!document.getElementById("tmx-lead-open")]), [false, false]);
  await p.close();

  // ═══ C. Schreibsperre wie im Pilot ════════════════════════════════════
  console.log("C. Schreibsperre (Pilot: echte Daten, nur lesen)");
  p = await oeffne("?nurlesen=1");
  const vorher = await p.evaluate(() => JSON.stringify(TM_DEMO.db));
  ok("M1 Hinweis «Pilot» ist sichtbar", await p.evaluate(() => /Pilot/.test((document.querySelector(".tmx-pill") || {}).textContent || "")));
  await p.evaluate(() => TMX.aktOpen({ firmaId: 7 })); await p.fill("#tmx-ak-text", "Darf nicht gespeichert werden."); await p.selectOption("#tmx-x-kontakt", "201"); await p.click("#tmx-form-ok"); await p.waitForTimeout(300);
  ok("M2 Aktivität: Speichern wird abgewiesen, das Formular bleibt offen", /Speichern ist gesperrt/.test(await formFehler(p)) && await p.evaluate(() => !!document.getElementById("tmx-ak-text")));
  await p.evaluate(() => TMX.close());
  await p.evaluate(() => { TMX.go("planen"); TMX.calSel(2); }); await p.evaluate(() => TMX.zusage(2, "lead")); await p.waitForTimeout(300);
  ok("M3 Zusage: Speichern wird abgewiesen", /Speichern ist gesperrt/.test(await meldung(p)));
  await p.evaluate(() => ctrl.openEinsatzForm(2)); await p.waitForTimeout(100); await p.fill('#einsatz-form input[name="titel"]', "Darf nicht"); await p.evaluate(() => document.getElementById("einsatz-form").requestSubmit()); await p.waitForTimeout(500);
  ok("M4 bestehendes Einsatz-Formular: Speichern wird abgewiesen", await p.evaluate(() => /Speichern ist gesperrt/.test(document.body.textContent)));
  await p.evaluate(() => ctrl.closeModal());
  await p.evaluate(() => TMX.kontaktShow(201)); ok("M4a Kontakt ansehen geht auch mit Schreibsperre", await p.evaluate(() => /lea|@|Beispielbank/i.test((document.querySelector(".tmx-modal") || {}).textContent || ""))); await p.evaluate(() => TMX.close());
  await p.evaluate(() => { ctrl.navigate("abrechnen"); }); await p.click(".tmx-atab.bereit tbody tr:first-child .tmx-btn.pri"); await p.waitForTimeout(200);
  await p.click(".ae-btn-s"); await p.waitForTimeout(600);
  gleich("M4b vorbereitete Abrechnung: Speichern wird abgewiesen, nichts entsteht", [await anzahl(p, "AbrechnungenTM"), await p.evaluate(() => /Speichern ist gesperrt/.test(document.body.textContent)), (await feld(p, "EinsaetzeTM", 15)).Abrechnung], [JSON.parse(vorher).AbrechnungenTM.length, true, JSON.parse(vorher).EinsaetzeTM.find((x) => x.id === "15").fields.Abrechnung]);
  // Direkter Versuch an der App vorbei: die zweite Sperre sitzt im Netzwerkzugriff
  const direkt = await p.evaluate(async () => { const r = []; for (const [m, u] of [["PATCH", "https://graph.microsoft.com/v1.0/sites/x/lists/EinsaetzeTM/items/2/fields"], ["POST", "https://bbzsg.sharepoint.com/sites/CRM/_api/web/lists/getbytitle('EinsaetzeTM')/items(2)/validateUpdateListItem"], ["DELETE", "https://graph.microsoft.com/v1.0/sites/x/lists/CRMHistory/items/85"]]) {
    try { await fetch(u, { method: m, body: "{}" }); r.push("durchgelassen"); } catch (e) { r.push(e.message); } }
    try { const x = new XMLHttpRequest(); x.open("POST", "https://graph.microsoft.com/v1.0/x"); r.push("durchgelassen"); } catch (e) { r.push(e.message); } return r; });
  ok("M5 auch direkte Schreibversuche werden abgewiesen", direkt.every((t) => /Speichern ist gesperrt/.test(t)), direkt);
  gleich("M6 keine ändernde Anfrage hat den Browser verlassen, die Daten sind unverändert", [await logLen(p), (await p.evaluate(() => JSON.stringify(TM_DEMO.db))) === vorher], [0, true]);
  ok("M7 Lesen funktioniert weiter", await p.evaluate(async () => { await ctrl.refresh(); return state.enriched.projekte.length === 5; }));
  await p.close();

  // ═══ D. Zahlen der bestehenden App bleiben gleich ═════════════════════
  console.log("D. Vergleich mit der unveränderten App");
  const zahlen = () => { const pick = (o, ks) => { const r = {}; ks.forEach((k) => { r[k] = o[k]; }); return r; };
    return JSON.stringify({ p: state.enriched.projekte.map((x) => pick(x, ["id", "title", "firmaName", "totalBetrag", "konzStunden", "konzBudgetH", "offenBetrag", "abgerechnetBetrag", "archiviert"])),
      e: state.enriched.einsaetze.map((x) => pick(x, ["id", "datumFmt", "personName", "coPersonName", "anzeigeBetrag", "coAnzeigeBetrag", "totalBetrag", "spesenBerechnet", "abrechnung", "einsatzStatus"])),
      k: state.enriched.konzeption.map((x) => pick(x, ["id", "datumFmt", "aufwandStunden", "anzeigeBetrag", "verrechenbar", "abrechnung"])),
      a: (state.enriched.abrechnungen || []).map((x) => pick(x, ["id", "title", "status", "total", "totalBetrag"])) }); };
  p = await oeffne("");
  const zPilot = await p.evaluate(zahlen); await p.close();
  const alt = await browser.newPage();
  await alt.route("**/index.html", async (route) => { let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    html = html.replace(/<script src="https:\/\/unpkg\.com\/@azure\/msal-browser[^"]*"><\/script>/, "").replace(/<script src="https:\/\/cdn\.sheetjs\.com\/[^"]*"><\/script>/, "").replace(/<script>\s*if \('serviceWorker' in navigator\)[\s\S]*?<\/script>/, "")
      .replace('<script src="app.js?v=2.4.8"></script>', "<script>" + fs.readFileSync(path.join(ROOT, "tests/ersatz/daten.js"), "utf8") + "</script><script>" + fs.readFileSync(path.join(ROOT, "tests/ersatz/sharepoint.js"), "utf8") + '</script><script src="app.js"></script>');
    route.fulfill({ contentType: "text/html; charset=utf-8", body: html }); });
  await alt.route("https://fonts.googleapis.com/**", (r) => r.abort());
  await alt.goto(UR); await alt.waitForFunction(() => window.state && state.enriched && state.enriched.projekte.length > 0, null, { timeout: 15000 });
  const zAlt = await alt.evaluate(zahlen); await alt.close();
  ok("N1 Projekte, Einsätze, Aufwand und Abrechnungen rechnen in beiden Fassungen gleich", zPilot === zAlt && JSON.parse(zAlt).e.length === 19 && JSON.parse(zAlt).p.length === 5, { pilot: zPilot.length, alt: zAlt.length });

  // ═══ G. Filterleiste oben, ein Raster für alle Seiten, Projektplan als Zeitachse ═════════
  console.log("G. Filterleiste, Raster und Projektplan");
  { // eigener Block: die Namen hier stossen nicht mit denen der anderen Teile zusammen
  p = await oeffne("");
  const leiste = () => p.evaluate(() => { const b = document.getElementById("tmx-fbar"), sicht = (e) => !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0; if (!b) return null;
    return { suche: sicht(b.querySelector("input[data-search-key]")), chips: [...b.querySelectorAll(".tmx-jahre button")].map((x) => x.textContent), seg: [...b.querySelectorAll(".tmx-seg button")].map((x) => x.textContent), wahl: [...b.querySelectorAll(".tmx-fwahl")].map((l) => l.querySelector("span").textContent + ":" + (l.querySelectorAll("option").length - 1)),
      weg: !!b.querySelector(".tmx-fweg"), neu: (document.querySelector("#tmx-kopf-r .tmx-btn.pri") || { textContent: "" }).textContent.trim(), aus: (document.querySelector("#tmx-kopf-r #tmx-liste-aus") || { textContent: "" }).textContent.trim(), titel: (document.querySelector("#tmx-sub .tmx-sub-l") || { textContent: "" }).textContent, inKarte: !!b.closest(".ei-main, .kz-main, .abr-main, .fi-main"),
      spalte: [...document.querySelectorAll(".ei-sidebar, .kz-sidebar, .abr-sidebar, .fi-sidebar")].some(sicht), alt: [...document.querySelectorAll(".ei-title, .kz-title, .abr-title, .fi-title, .ei-mob-filter-btn, .kz-mob-filter-btn, .abr-mob-filter-btn, .fi-mob-chips")].some(sicht) }; });
  const zeilenN = (sel) => p.evaluate((q) => document.querySelectorAll(q).length, sel), EZ = 'tr[data-action="select-einsatz"]';
  await p.evaluate(() => ctrl.navigate("einsaetze")); await p.waitForTimeout(120);
  const eSoll = await p.evaluate(() => { const es = state.enriched.einsaetze, fn = (e) => (state.enriched.projekte.find((x) => x.id === e.projektLookupId) || {}).firmaName || "", j = (e) => String(new Date(e.datum).getFullYear());
    return { jahre: [...new Set(es.map(j))].sort(), firmen: new Set(es.map(fn).filter(Boolean)).size, leute: new Set(es.flatMap((e) => [e.personName, e.coPersonName]).filter((n) => n && n !== "—")).size, abr: state.choices.einsatzAbrechnung.length, n: es.length, firma: fn(es[0]), nFirma: es.filter((e) => fn(e) === fn(es[0])).length,
      nJahr: es.filter((e) => j(e) === j(es[0])).length, jahr: j(es[0]), nSuche: es.filter((e) => [e.title, e.projektTitle, e.personName, fn(e)].some((t) => String(t || "").toLowerCase().includes("modul"))).length }; });
  let l1 = await leiste();
  gleich("FL1 Einsätze: keine Spalte links, die Filter stehen als Leiste über der Liste", [l1.spalte, l1.alt, l1.suche, l1.chips[0], l1.chips.slice(1).sort(), l1.wahl, l1.weg, l1.neu], [false, false, true, "Alle Jahre", eSoll.jahre, ["Firma:" + eSoll.firmen, "Person:" + eSoll.leute, "Status:4", "Abrechnung:" + eSoll.abr], false, "+ Einsatz"]);
  await p.selectOption('#tmx-fbar select[data-fwahl="firma"]', eSoll.firma); await p.waitForTimeout(120);
  gleich("FL2 die Auswahl einer Firma filtert die Liste, ist hervorgehoben und lässt sich löschen", [await zeilenN(EZ), await p.evaluate(() => state.filters.einsaetze.firma), await p.evaluate(() => document.querySelector('#tmx-fbar select[data-fwahl="firma"]').closest(".tmx-fwahl").classList.contains("on")), (await leiste()).weg, await p.inputValue('#tmx-fbar select[data-fwahl="firma"]')], [eSoll.nFirma, eSoll.firma, true, true, eSoll.firma]);
  await p.click("#tmx-fbar .tmx-fweg"); await p.waitForTimeout(120);
  gleich("FL3 «Filter löschen» zeigt wieder alle Einsätze", [await zeilenN(EZ), (await leiste()).weg], [eSoll.n, false]);
  await p.click('#tmx-fbar .tmx-jahre button:text-is("' + eSoll.jahr + '")'); await p.waitForTimeout(120);
  gleich("FL4 ein Jahr als Knopf: ein Klick filtert, ein zweiter hebt es wieder auf", [await zeilenN(EZ), await p.evaluate(() => document.querySelector("#tmx-fbar .tmx-jahre button.on").textContent), await (async () => { await p.click("#tmx-fbar .tmx-jahre button.on"); await p.waitForTimeout(120); return [await zeilenN(EZ), await p.evaluate(() => document.querySelector("#tmx-fbar .tmx-jahre button.on").textContent)]; })()], [eSoll.nJahr, eSoll.jahr, [eSoll.n, "Alle Jahre"]]);
  await p.click("#tmx-fbar input[data-search-key]"); await p.keyboard.type("Modul", { delay: 25 }); await p.waitForTimeout(500);
  gleich("FL5 die Suche filtert beim Tippen, der Cursor bleibt im Feld", [await zeilenN(EZ), await p.evaluate(() => { const a = document.activeElement; return [a.dataset.searchKey, a.value, !!a.closest("#tmx-fbar")]; })], [eSoll.nSuche, ["einsaetze.search", "Modul", true]]);
  ok("FL5a es gibt in der Prüfung etwas zu suchen", eSoll.nSuche > 0 && eSoll.nSuche < eSoll.n && eSoll.nFirma < eSoll.n, eSoll);
  await p.click("#tmx-fbar .tmx-fweg"); await p.waitForTimeout(120);
  await p.click(EZ + " >> nth=0"); await p.waitForTimeout(120);
  ok("FL6 ein Klick auf eine Zeile zeigt rechts die Einzelheiten, wie bisher", await p.evaluate(() => { const d = document.querySelector(".ei-detail"); return !!d && d.getBoundingClientRect().width > 200 && !!d.querySelector(".ei-dp-title"); })); await p.evaluate(() => TMX.deselect());
  await p.click("#tmx-kopf-r .tmx-btn.pri"); await p.waitForTimeout(120);
  ok("FL7 «+ Einsatz» in der Leiste öffnet das bestehende Formular", await p.evaluate(() => !!document.getElementById("einsatz-form"))); await p.evaluate(() => ctrl.closeModal());

  await p.evaluate(() => ctrl.navigate("konzeption")); await p.waitForTimeout(120); l1 = await leiste();
  const kSoll = await p.evaluate(() => { const ks = state.enriched.konzeption, k = ks[0].kategorie; return { n: ks.length, kat: k, nKat: ks.filter((x) => x.kategorie === k).length, kats: new Set(ks.map((x) => x.kategorie).filter(Boolean)).size }; }), KZ = 'tr[data-action="kz-select"]';
  gleich("FL8 Aufwand: dieselbe Leiste, keine Spalte links", [l1.spalte, l1.alt, l1.suche, l1.chips[0], l1.wahl.map((w) => w.split(":")[0]), l1.wahl[0], l1.neu, await zeilenN(KZ)], [false, false, true, "Alle Jahre", ["Kategorie", "Firma", "Person", "Verrechenbar", "Abrechnung"], "Kategorie:" + kSoll.kats, "+ Aufwand", kSoll.n]);
  await p.selectOption('#tmx-fbar select[data-fwahl="kategorie"]', kSoll.kat); await p.waitForTimeout(120);
  gleich("FL9 Aufwand: die Auswahl einer Kategorie filtert die Liste", [await zeilenN(KZ), await p.evaluate(() => state.filters.konzeption.kategorie)], [kSoll.nKat, kSoll.kat]);
  await p.click("#tmx-fbar .tmx-fweg"); await p.waitForTimeout(120);

  await p.evaluate(() => ctrl.navigate("firmen")); await p.waitForTimeout(120); l1 = await leiste();
  // Firmen: von Haus aus nur Kunden. Firmen ohne Kategorie zählen als Kunden, damit keine verschwindet.
  const FZ = 'tr[data-action="fi-select"]', FS = FZ + ":not([hidden])";
  const fSoll = await p.evaluate(() => { const fs2 = state.data.firms, k = (f) => (state.raw.firms.find((r) => Number(r.id) === f.id) || {}).Kategorie || "";
    return { n: fs2.length, kunden: fs2.filter((f) => !k(f) || k(f) === "Kunde").map((f) => f.title).sort(), lief: fs2.filter((f) => k(f) === "Lieferant").map((f) => f.title).sort(), uebrige: fs2.filter((f) => k(f) === "Übrige").map((f) => f.title).sort(), ohne: fs2.filter((f) => !k(f)).length,
      mitProjekt: fs2.filter((f) => (!k(f) || k(f) === "Kunde") && state.enriched.projekte.some((x) => x.firmaLookupId === f.id)).length }; });
  const fNamen = () => p.evaluate((q) => [...document.querySelectorAll(q)].map((z) => state.data.firms.find((f) => f.id === Number(z.dataset.id)).title).sort(), FS), fMeta = () => p.evaluate(() => document.querySelector(".fi-meta").textContent.replace(/\s+/g, " ").trim());
  gleich("FL10 Firmen: Titel, Suche und Filter in einer Zeile, keine Spalte links; die Filter A/B/C, Akquisition und VIP sind weg", [l1.spalte, l1.alt, l1.titel, l1.suche, l1.seg, l1.chips, l1.wahl.map((w) => w.split(":")[0]), l1.neu, l1.aus, await p.evaluate(() => /A-Kunde|B-Kunde|Nur VIP|Akquisition/.test(document.getElementById("tmx-fbar").textContent))],
    [false, false, "Firmen", true, ["Kunden", "Lieferanten", "Übrige", "Alle"], [], ["Anzeigen"], "+ Firma", "Drucken / Export", false]);
  gleich("FL11 Firmen: beim Öffnen stehen nur die Kunden in der Liste, die Zeile darüber nennt die ausgeblendeten", [await fNamen(), await fMeta(), await p.evaluate(() => document.querySelector("#tmx-fi-wahl button.active").textContent)],
    [fSoll.kunden, fSoll.kunden.length + " Kunden · " + (fSoll.n - fSoll.kunden.length) + " weitere Firmen sind ausgeblendet Alle zeigen", "Kunden"]);
  ok("FL11a in der Prüfung gibt es Kunden, einen Lieferanten, Übrige und eine Firma ohne Kategorie", fSoll.kunden.length >= 4 && fSoll.lief.length >= 1 && fSoll.uebrige.length >= 1 && fSoll.ohne >= 1, fSoll);
  await p.click('#tmx-fi-wahl button:text-is("Lieferanten")'); await p.waitForTimeout(120); const fLief = await fNamen();
  await p.click('#tmx-fi-wahl button:text-is("Übrige")'); await p.waitForTimeout(120); const fUeb = await fNamen();
  await p.click('#tmx-fi-wahl button:text-is("Alle")'); await p.waitForTimeout(120);
  gleich("FL12 Firmen: «Lieferanten», «Übrige» und «Alle» zeigen je ihre Firmen", [fLief, fUeb, (await fNamen()).length, await fMeta()], [fSoll.lief, fSoll.uebrige, fSoll.n, fSoll.n + " Firmen"]);
  await p.click('#tmx-fi-wahl button:text-is("Kunden")'); await p.waitForTimeout(120); await p.click(".tmx-fi-weg button"); await p.waitForTimeout(120);
  gleich("FL12a «Alle zeigen» in der Zeile über der Liste zeigt alle Firmen", [(await fNamen()).length, await p.evaluate(() => document.querySelector("#tmx-fi-wahl button.active").textContent)], [fSoll.n, "Alle"]);
  await p.click('#tmx-fi-wahl button:text-is("Kunden")'); await p.waitForTimeout(120);
  await p.click('.fi-main thead th:has-text("Segment")'); await p.waitForTimeout(120);
  gleich("FL12b nach Segment lässt sich weiter über die Spalte ordnen: gleiche Segmente stehen beisammen", await p.evaluate((q) => { const r = [...document.querySelectorAll(q)].map((z) => (z.querySelector(".fi-td-seg") || { textContent: "" }).textContent.trim());
    return [state.ui.fiSort.col, document.querySelector(".fi-main thead th.fi-td-seg").classList.contains("fi-th-active"), r.every((v, i) => i === 0 || v === r[i - 1] || r.indexOf(v) === i), new Set(r).size >= 3]; }, FS), ["seg", true, true, true]);
  await p.click('.fi-main thead th:has-text("Firma")'); await p.waitForTimeout(120);
  await p.selectOption('#tmx-fbar select[data-fwahl="anzeigen"]', { label: "Tailormade-Projekte" }); await p.waitForTimeout(120);
  gleich("FL13 Firmen: «Anzeigen: Tailormade-Projekte» zeigt die Kunden mit Projekt", [(await fNamen()).length, await p.evaluate(() => document.querySelector('#tmx-fbar select[data-fwahl="anzeigen"]').closest(".tmx-fwahl").classList.contains("on"))], [fSoll.mitProjekt, true]);
  await p.click("#tmx-fbar .tmx-fweg"); await p.waitForTimeout(120);
  await p.click(FS + " >> nth=0"); await p.waitForTimeout(150);
  gleich("FL14 ein Klick auf eine Firma öffnet weiterhin direkt die Firmenseite", await p.evaluate(() => state.filters.route), "firma-detail");

  await p.evaluate(() => ctrl.navigate("abrechnungen")); await p.waitForTimeout(120); l1 = await leiste();
  const aSoll = await p.evaluate(() => { const as = state.enriched.abrechnungen; return { n: as.length, bezahlt: as.filter((a) => a.status === "bezahlt").length }; }), AZ = "[data-action='abr-select']";
  gleich("FL15 erstellte Abrechnungen: dieselbe Leiste, keine Spalte links", [l1.spalte, l1.alt, l1.suche, l1.chips[0], l1.wahl.map((w) => w.split(":")[0]), await zeilenN(AZ)], [false, false, true, "Alle Jahre", ["Firma", "Status"], aSoll.n]);
  await p.selectOption('#tmx-fbar select[data-fwahl="status"]', "bezahlt"); await p.waitForTimeout(120);
  gleich("FL16 erstellte Abrechnungen: der Status filtert die Karten", [await zeilenN(AZ), aSoll.bezahlt > 0 && aSoll.bezahlt < aSoll.n], [aSoll.bezahlt, true]);
  await p.click("#tmx-fbar .tmx-fweg"); await p.waitForTimeout(120);

  // Ein Raster: Der Inhalt jeder Seite beginnt bündig mit dem Seitentitel und reicht bis zum rechten Rand
  const kante = (sel) => p.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; }, sel);
  const raster = [];
  for (const [name, fn, titel, inhalt] of [["Übersicht", () => TMX.go("uebersicht"), ".tmx-dash-h", ".tmx-start .tmx-dgrid"], ["Firmen", () => ctrl.navigate("firmen"), "#tmx-sub .tmx-sub-l", ".fi-main"], ["Firmenseite", () => ctrl.openFirma(7), "#tmx-zur", ".fd-next-banner"],
    ["Alle Projekte", () => ctrl.navigate("projekte"), "#tmx-sub .tmx-sub-l", ".tmx-plkarte"], ["Einsätze", () => ctrl.navigate("einsaetze"), "#tmx-sub .tmx-sub-l", ".ei-main"], ["Aufwand", () => ctrl.navigate("konzeption"), "#tmx-sub .tmx-sub-l", ".kz-main"],
    ["Auswertung", () => ctrl.navigate("auswertung"), "#tmx-sub .tmx-sub-l", ".tmx-umsatz"], ["Projekt", () => ctrl.openProjekt(41), "#tmx-zur", ".tmx-ogrid"], ["Kalender", () => TMX.go("planen"), "#tmx-sub .tmx-sub-l", ".tmx-main"],
    ["Abzurechnen", () => ctrl.navigate("abrechnen"), "#tmx-sub .tmx-sub-l", ".tmx-dash-in > *"], ["Erstellt", () => ctrl.navigate("abrechnungen"), "#tmx-sub .tmx-sub-l", ".abr-main"]]) {
    await p.evaluate(fn); await p.waitForTimeout(150); const t = await kante(titel), c = await kante(inhalt);
    if (!t || !c || t[0] !== 110 || c[0] !== 110 || c[1] !== 1418) raster.push(name + " " + JSON.stringify([t, c])); }
  gleich("RA1 jede Seite beginnt 22 px neben der Navigation und endet 22 px vor dem Fensterrand (1440 px)", raster, []);
  await p.evaluate(() => ctrl.navigate("auswertung")); await p.waitForTimeout(120);
  ok("RA2 Auswertung: der Umsatz steht über die ganze Breite, Summe links, Aufteilung rechts", await p.evaluate(() => { const u = document.querySelector(".tmx-umsatz").getBoundingClientRect(), l = document.querySelector(".tmx-umsatz .u-l").getBoundingClientRect(), r = document.querySelector(".tmx-umsatz .u-r").getBoundingClientRect(); return u.width > 1200 && r.left > l.right && Math.abs(l.top - r.top) < 30 && document.querySelectorAll(".tmx-umsatz .tmx-leg").length === 3; }));

  // Projektplan als Zeitachse: eine Zeile je Spur, nicht je Einsatz
  await p.evaluate(() => { TMX.pdNext = "planauf"; ctrl.openProjekt(41); }); await p.waitForTimeout(200);
  const pSoll = await p.evaluate(() => { const es = state.enriched.einsaetze.filter((e) => e.projektLookupId === 41 && !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)), ss = TMX.d.schritte.filter((s) => s.ProjektId === 41);
    return { e: es.length, tage: es.map((e) => Number(h.toDateInput(e.datum).slice(8))).sort((a, b) => a - b), mitD: ss.filter((s) => s.Beginn).length, ohneD: ss.filter((s) => !s.Beginn).length, zeilen: new Set(ss.filter((s) => s.Beginn).map((s) => s.Spur)).size + (es.length ? 1 : 0), wartet: ss.filter((s) => !s.AbgeschlossenAm && (s.WartetAufText || s.AntwortZugesagtAm)).length }; });
  const planIst = () => p.evaluate(() => { const b = document.getElementById("tmx-pp"); return { e: b.querySelectorAll('.tmx-g-row[data-spur="Präsenz"] .tmx-g-e').length, tage: [...b.querySelectorAll(".tmx-g-e")].map((x) => Number(x.textContent)).sort((a, c) => a - c), mitD: b.querySelectorAll(".tmx-g-s").length, ohneD: b.querySelectorAll(".tmx-g-ohne button").length, zeilen: b.querySelectorAll(".tmx-g-row[data-spur]").length, wartet: b.querySelectorAll(".tmx-g-w").length }; });
  gleich("PL1 Projektplan: eine Zeile je Spur, alle Einsätze in der Zeile «Präsenz» mit ihrem Tag, Schritte ohne Datum und offene Rückmeldungen darunter", await planIst(), pSoll);
  ok("PL1a es gibt in der Prüfung etwas zu sehen", pSoll.e >= 4 && pSoll.mitD >= 4 && pSoll.ohneD >= 1 && pSoll.wartet >= 1 && pSoll.zeilen >= 4, pSoll);
  // Überdeckt sich etwas? Stimmt die Lage auf der Achse?
  const planLage = () => p.evaluate(() => { const g = document.querySelector(".tmx-gantt"), r = (e) => e.getBoundingClientRect(), mx = (e) => { const b = r(e); return b.left + b.width / 2; }, t = TMX.u.today(), heute = g.querySelector(".tmx-g-netz .heute"), hx = mx(heute), jetzt = r(g.querySelector(".tmx-g-ax .jetzt"));
    const ps = [...g.querySelectorAll(".tmx-g-e, .tmx-g-s")].map(r), ax = [...g.querySelectorAll(".tmx-g-ax span")].map((x) => r(x).width), gr = r(g), lw = r(g.querySelector(".tmx-g-l")).width;
    return { ueberdeckt: ps.some((a, i) => ps.some((b, k) => k > i && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5)),
      lage: hx >= jetzt.left && hx <= jetzt.right && [...g.querySelectorAll(".tmx-g-e")].every((b) => { const d = b.dataset.d; return d === t ? Math.abs(mx(b) - hx) < 3 : d < t ? mx(b) < hx : mx(b) > hx; }),
      monate: ax.length, schmal: Math.round(Math.min(...ax)), hoehe: Math.round(gr.height), schiebbar: g.scrollWidth > g.clientWidth + 50, heuteSichtbar: r(heute).left > gr.left + lw && r(heute).right < gr.right, passt: g.scrollWidth <= g.clientWidth + 1 }; });
  let pl = await planLage();
  gleich("PL2 kurzes Projekt: nichts überdeckt sich, die Lage auf der Achse stimmt, die Achse passt ohne Schieben in die Karte", [pl.ueberdeckt, pl.lage, pl.passt, pl.monate >= 4, pl.heuteSichtbar], [false, true, true, true, true]);
  await p.evaluate(() => document.querySelector(".tmx-g-s").click()); await p.waitForTimeout(100);
  gleich("PL3 ein Klick auf einen Schritt öffnet ihn zum Bearbeiten", await p.evaluate(() => (document.querySelector(".tmx-modal-h b") || {}).textContent), "Planschritt bearbeiten"); await p.evaluate(() => TMX.close());
  await p.click("#tmx-pp .tmx-g-ohne button >> nth=0"); await p.waitForTimeout(100);
  gleich("PL3a auch ein Schritt ohne Datum lässt sich öffnen", await p.evaluate(() => [(document.querySelector(".tmx-modal-h b") || {}).textContent, document.getElementById("tmx-s-von").value]), ["Planschritt bearbeiten", ""]); await p.evaluate(() => TMX.close());
  // Gate: ein einziges Datum. Ein ins Feld «Ende» getipptes Datum geht nicht verloren, sondern wird zum Zieldatum
  { const gp = await p.evaluate(() => state.selection.projektId);
    await p.evaluate((i) => TMX.stepOpen(null, i), gp); await p.fill("#tmx-s-titel", "Prüf-Gate Zieldatum"); await p.fill("#tmx-s-bis", "2027-01-20"); await p.selectOption("#tmx-s-art", "Gate");
    gleich("PL3b Gate: «Ende» verschwindet, das dort getippte Datum wird zum Zieldatum", await p.evaluate(() => [document.getElementById("tmx-s-von").value, document.getElementById("tmx-s-bis").value, document.getElementById("tmx-s-bis-f").style.visibility, document.getElementById("tmx-s-von-l").textContent]), ["2027-01-20", "", "hidden", "Zieldatum"]);
    await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p);
    const g = await p.evaluate(() => TMX.d.schritte.find((s) => s.Title === "Prüf-Gate Zieldatum"));
    gleich("PL3c das Gate ist mit Datum gespeichert und steht auf der Zeitachse", [g && g.Beginn, g && g.Art, await p.evaluate(() => /Prüf-Gate Zieldatum/.test((document.querySelector(".tmx-gantt") || {}).textContent || ""))], ["2027-01-20", "Gate", true]);
    await p.evaluate((i) => TMX.stepOpen(null, i), gp); await p.fill("#tmx-s-titel", "Prüf-Paket nur Ende"); await p.fill("#tmx-s-bis", "2027-01-22"); await p.click('.tmx-modal-f .tmx-btn.pri'); await ruhe(p);
    const a = await p.evaluate(() => TMX.d.schritte.find((s) => s.Title === "Prüf-Paket nur Ende"));
    gleich("PL3d Arbeitspaket nur mit Ende: steht als eintägiger Schritt auf der Zeitachse", [a && a.Beginn, a && a.Ende], ["2027-01-22", "2027-01-22"]);
    for (const x of [g, a]) if (x) { await p.evaluate((i) => TMX.stepOpen(i), x.id); p.once("dialog", (d) => d.accept()); await p.evaluate(() => TMX.stepDel()); await ruhe(p); await p.evaluate(() => { const b = [...document.querySelectorAll(".tmx-modal button, .tm-modal button")].find((b) => /^(Ja|Löschen|Endgültig)/.test(b.textContent.trim())); if (b) b.click(); }); await ruhe(p); }
    gleich("PL3e die Prüfschritte sind wieder entfernt", await p.evaluate(() => TMX.d.schritte.filter((s) => /^Prüf-/.test(s.Title)).length), 0); }
  // Grosses Projekt: 38 zusätzliche Einsätze über gut ein Jahr, zum Teil an zwei Tagen hintereinander (nur im Browser, nichts wird gespeichert)
  await p.evaluate(() => { const es = state.enriched.einsaetze, pr = state.enriched.projekte.find((x) => x.id === 41), muster = es.filter((e) => e.projektLookupId === 41), t0 = new Date(), neu = [];
    for (let i = 0; i < 38; i++) { const d = new Date(t0.getFullYear(), t0.getMonth() - 3, 3 + i * 11 - (i % 3 === 1 ? 10 : 0)), iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      neu.push(Object.assign({}, muster[i % muster.length], { id: 5000 + i, datum: iso + "T12:00:00Z", title: "Modul " + (1 + i % 6), einsatzStatus: "geplant", personLookupId: i % 9 === 4 ? null : muster[i % muster.length].personLookupId })); }
    // dazu zwei Schritte mit breiten Buchstaben: auch ihre Beschriftung darf nichts überdecken
    TMX.d.schritte.filter((x) => x.ProjektId === 41 && x.Beginn).slice(0, 2).forEach((x, i) => { x.Title = i ? "WORKSHOP MIT DEM MANAGEMENT WWW" : "MMMM WWWW Abstimmung mit GL"; });
    state.enriched.einsaetze = es.concat(neu); pr.einsaetze = (pr.einsaetze || []).concat(neu); TMX.planOrt = null; ctrl.render(); }); await p.waitForTimeout(200);
  pl = await planLage(); const gross = await planIst();
  gleich("PL4 grosses Projekt (" + (pSoll.e + 38) + " Einsätze): weiterhin eine Zeile je Spur, die Karte bleibt niedrig", [gross.e, gross.zeilen, pl.hoehe < 420], [pSoll.e + 38, pSoll.zeilen, true]);
  gleich("PL5 grosses Projekt: jeder Monat bleibt lesbar breit, die Achse lässt sich seitlich schieben und zeigt beim Öffnen heute", [pl.monate >= 14, pl.schmal >= 95, pl.schiebbar, pl.heuteSichtbar], [true, true, true, true]);
  gleich("PL6 grosses Projekt: nichts überdeckt sich, die Lage stimmt", [pl.ueberdeckt, pl.lage], [false, true]);
  ok("PL6a in Worten steht, wie viele Einsätze es sind und wie viele noch ohne Referent", await p.evaluate((n) => { const k = document.querySelector(".tmx-g-kurz").textContent; return k.startsWith(n + " Einsätze vom ") && /\d+ durchgeführt/.test(k) && /\d+ noch ohne Referent/.test(k); }, pSoll.e + 38));
  await p.evaluate(() => { document.querySelector(".tmx-gantt").scrollLeft = 333; }); await p.waitForTimeout(120); await p.evaluate(() => ctrl.render()); await p.waitForTimeout(120);
  gleich("PL7 wer die Achse geschoben hat, bleibt nach dem Neuzeichnen an derselben Stelle", await p.evaluate(() => document.querySelector(".tmx-gantt").scrollLeft), 333);
  await p.evaluate(() => document.querySelector(".tmx-g-e").click()); await p.waitForTimeout(150);
  gleich("PL8 ein Klick auf einen Einsatz öffnet seine Einzelheiten im Plan, die Seite bleibt stehen", [await p.evaluate(() => state.filters.route), await p.evaluate(() => !!document.querySelector(".tmx-modal.tmx-einsatz .tmx-dp-title")), await p.evaluate(() => /^Einsatz vom /.test(document.querySelector(".tmx-einsatz .tmx-modal-h b").textContent))], ["projekt-detail", true, true]);
  // Scheitert das Zeichnen des Plans, steht der Grund im Reiter und die Aufgabenliste bleibt benutzbar
  { await p.evaluate(() => { TMX.d.schritte.push({ id: 999001, ProjektId: state.selection.projektId, Title: null, Art: "Gate", Spur: "Konzeption", Beginn: "2026-12-10", Ende: "", AbgeschlossenAm: "" }); const ce = console.error; console.error = () => {}; ctrl.render(); console.error = ce; });
    gleich("PL8x ein Fehler beim Zeichnen des Plans wird im Reiter gemeldet, Reiter und Aufgaben bleiben", await p.evaluate(() => [!!document.querySelector(".tmx-zeichenfehler"), /Projektplan lässt sich gerade nicht anzeigen/.test(document.querySelector(".pd-main").textContent), document.querySelectorAll(".pd-tabs-wrap .pd-tab").length >= 5, document.querySelectorAll(".pd-main .tmx-box").length >= 2]), [true, true, true, true]);
    await p.evaluate(() => { TMX.d.schritte = TMX.d.schritte.filter((s) => s.id !== 999001); ctrl.render(); });
    gleich("PL8y ohne den fehlerhaften Eintrag steht der Plan wieder", await p.evaluate(() => [!!document.getElementById("tmx-pp"), !!document.querySelector(".tmx-zeichenfehler")]), [true, false]); }
  await p.click('.tmx-einsatz .tmx-modal-f button:text-is("Im Kalender zeigen")'); await p.waitForTimeout(150);
  gleich("PL8a «Im Kalender zeigen» führt in den Kalender, mit seinen Einzelheiten", [await p.evaluate(() => state.filters.route), await p.evaluate(() => !!document.querySelector(".tmx-detail .tmx-dp-title")), await p.evaluate(() => !!document.querySelector(".tmx-einsatz"))], ["planen", true, false]);
  gleich("G-Ende keine Fehler in der Konsole", p.fehler, []);
  await p.close();
  // Dasselbe grosse Projekt auf dem Telefon: die Seite bleibt in der Breite, nur die Achse lässt sich schieben
  p = await oeffne("", 390);
  await p.evaluate(() => { const es = state.enriched.einsaetze, pr = state.enriched.projekte.find((x) => x.id === 41), muster = es.filter((e) => e.projektLookupId === 41), t0 = new Date(), neu = [];
    for (let i = 0; i < 38; i++) { const d = new Date(t0.getFullYear(), t0.getMonth() - 3, 3 + i * 11), iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); neu.push(Object.assign({}, muster[i % muster.length], { id: 5000 + i, datum: iso + "T12:00:00Z" })); }
    state.enriched.einsaetze = es.concat(neu); pr.einsaetze = (pr.einsaetze || []).concat(neu); TMX.pdNext = "planauf"; ctrl.openProjekt(41); }); await p.waitForTimeout(250);
  gleich("PL9 Telefon: die Seite ragt nicht seitlich hinaus, die Achse lässt sich schieben, die Spuren bleiben links stehen", await p.evaluate(() => { const g = document.querySelector(".tmx-gantt"), l = g.querySelector(".tmx-g-row[data-spur] .tmx-g-l"); g.scrollLeft = 200; const x = Math.round(l.getBoundingClientRect().left - g.getBoundingClientRect().left);
    return [document.documentElement.scrollWidth <= window.innerWidth + 1, g.scrollWidth > g.clientWidth + 50, x <= 2, g.scrollLeft]; }), [true, true, true, 200]);
  for (const r of ["einsaetze", "konzeption", "firmen", "abrechnungen"]) { await p.evaluate((x) => ctrl.navigate(x), r); await p.waitForTimeout(150);
    gleich("FL17 Telefon, " + r + ": Suche oben, Filter darunter in einer Zeile zum Schieben, keine alte Filter-Schaltfläche", await p.evaluate(() => { const b = document.getElementById("tmx-fbar"), f = b.querySelector(".tmx-ffilter"), s = b.querySelector("input").getBoundingClientRect(), fr = f.getBoundingClientRect(), sicht = (e) => getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0;
      return [document.documentElement.scrollWidth <= window.innerWidth + 1, fr.top >= s.bottom, fr.height < 60, [...document.querySelectorAll(".ei-mob-filter-btn, .kz-mob-filter-btn, .abr-mob-filter-btn, .fi-mob-filter-btn, .fi-mob-chips, .ei-sidebar, .kz-sidebar, .abr-sidebar, .fi-sidebar")].some(sicht)]; }), [true, true, true, false]); }
  gleich("G-Ende Telefon: keine Fehler in der Konsole", p.fehler, []);
  await p.close();
  }

  // ═══ H. Bedienung nach dem vierten Klicktest: Weg zurück, Kontakt, Einsatz im Plan, Drucken und Export ═════
  console.log("H. Weg zurück, Kontakt, Einsatz im Plan, Drucken und Export");
  { // eigener Block
  p = await oeffne("");
  const warte = () => p.waitForTimeout(220), route = () => p.evaluate(() => state.filters.route);
  const ort = () => p.evaluate(() => [state.filters.route, state.filters.route === "firma-detail" ? state.selection.firmaId : state.selection.projektId]);
  const zurZiel = () => p.evaluate(() => (document.getElementById("tmx-zur") || { title: "" }).title), pfadT = () => p.evaluate(() => [...document.querySelectorAll("#tmx-sub .tmx-pfad > *:not(i)")].map((x) => x.textContent));
  // Weg: Übersicht → Firmen → Beispielbank → Projekt → Schwesterprojekt, und Schritt für Schritt zurück
  await p.evaluate(() => ctrl.navigate("firmen")); await warte();
  gleich("W1 Listen zeigen keinen «Zurück»-Knopf, die alten «Zurück»-Links sind weg", [await p.evaluate(() => !!document.getElementById("tmx-zur")), await p.evaluate(() => !!document.querySelector(".tmx-back"))], [false, false]);
  await p.click('tr.fi-tbl-row[data-id="7"] td >> nth=0'); await warte();
  gleich("W2 Firmenseite: «Zurück» als Knopf oben links mit seinem Ziel, daneben der Pfad", [await zurZiel(), await pfadT(), await p.evaluate(() => { const b = document.getElementById("tmx-zur").getBoundingClientRect(), a = document.querySelector(".fd-back"); return b.width >= 80 && b.height >= 34 && b.top < 70 && (!a || getComputedStyle(a).display === "none"); })], ["Zurück zu: Firmen", ["Firmen", "Beispielbank AG"], true]);
  await p.evaluate(() => ctrl.openProjekt(41)); await warte();
  gleich("W3 Projekt aus der Firma geöffnet: «Zurück» nennt die Firma, der Pfad nennt Projekte, Firma, Projekt", [await zurZiel(), await pfadT()], ["Zurück zu: Beispielbank AG", ["Projekte", "Beispielbank AG", "Führung im Wandel"]]);
  await p.evaluate(() => TMX.pdSet("planauf")); await warte(); await p.click(".tmx-geschw .tmx-ptag"); await warte();
  gleich("W4 weiter zum Schwesterprojekt", [await ort(), await zurZiel()], [["projekt-detail", 42], "Zurück zu: Führung im Wandel"]);
  await p.click("#tmx-zur"); await warte();
  gleich("W5 «Zurück» öffnet das Projekt davor im Reiter, in dem man es verlassen hat", [await ort(), await p.evaluate(() => TMX.pdTab), await p.evaluate(() => !!document.getElementById("tmx-pp"))], [["projekt-detail", 41], "planauf", true]);
  await p.evaluate(() => history.back()); await warte();
  gleich("W6 die Zurück-Taste des Browsers geht denselben Weg: zur Firma", await ort(), ["firma-detail", 7]);
  await p.evaluate(() => history.forward()); await warte();
  gleich("W7 «Vorwärts» führt wieder zum Projekt", [await ort(), await zurZiel()], [["projekt-detail", 41], "Zurück zu: Beispielbank AG"]);
  await p.evaluate(() => TMX.aktOpen({ firmaId: 7 })); await warte(); await p.evaluate(() => history.back()); await warte();
  gleich("W8 mit offenem Formular schliesst die Zurück-Taste zuerst das Formular, die Seite bleibt", [await p.evaluate(() => !!document.querySelector(".tmx-modal")), await ort(), await zurZiel()], [false, ["projekt-detail", 41], "Zurück zu: Beispielbank AG"]);
  await p.click("#tmx-zur"); await warte();
  gleich("W9 danach führt «Zurück» normal weiter zur Firma", await ort(), ["firma-detail", 7]);
  await p.click('#tmx-sub .tmx-pfad button:text-is("Firmen")'); await warte();
  gleich("W10 ein Klick im Pfad führt direkt zur Liste", await route(), "firmen");
  await p.evaluate(() => { TMX.go("uebersicht"); ctrl.openProjekt(42); }); await warte();
  gleich("W11 aus der Übersicht geöffnet: «Zurück» führt zur Übersicht", [await zurZiel(), await (async () => { await p.click("#tmx-zur"); await warte(); return route(); })()], ["Zurück zu: Übersicht", "uebersicht"]);
  // Kalender aus einem Einsatz heraus: Reiter «Projekt» und «Alle Einsätze», die Einschränkung bleibt in jeder Ansicht
  { const kx = await p.evaluate(() => { const x = TMX.u.einsaetze().find((x) => x.p && x.d); return { id: x.id, d: x.d, pid: x.p.id, titel: x.p.title, jahr: x.d.slice(0, 4) }; });
    await p.evaluate((k) => TMX.calJump(k.id, k.d), kx); await warte(); await p.evaluate(() => TMX.calMode("jahr")); await warte();
    const zaehl = () => p.evaluate((k) => { const es = TMX.u.einsaetze().filter((x) => x.d && x.d.slice(0, 4) === k.jahr); const txt = (document.querySelector('[data-kopf="k"]') || {}).textContent || "";
      return { proj: es.filter((x) => x.p && x.p.id === k.pid).length, alle: es.length, kopf: Number((txt.match(/(\d+) Eins/) || [])[1]), tabs: [...document.querySelectorAll("#tmx-cal-proj button")].map((b) => b.textContent.replace(/\s+\d+$/, "").trim() + "|" + b.classList.contains("on")), nur: /nur /.test(txt) }; }, kx);
    let z = await zaehl();
    gleich("K20 aus einem Einsatz geöffnet zeigt der Kalender auch im Jahr nur dieses Projekt, mit Reitern «Projekt» und «Alle Einsätze»", [z.kopf, z.tabs, z.nur], [z.proj, [kx.titel + "|true", "Alle Einsätze|false"], true]);
    await p.click("#tmx-cal-proj button:nth-child(2)"); await warte(); z = await zaehl();
    gleich("K21 «Alle Einsätze» zeigt wieder alle, der Projekt-Reiter bleibt wählbar", [z.kopf, z.tabs], [z.alle, [kx.titel + "|false", "Alle Einsätze|true"]]);
    await p.click("#tmx-cal-proj button:nth-child(1)"); await warte(); z = await zaehl();
    gleich("K22 zurück auf das Projekt: wieder nur dessen Einsätze", z.kopf, z.proj);
    await p.evaluate(() => { TMX.calAlle(); TMX.calMode("monat"); }); await warte();
    gleich("K23 über die Navigation geöffnet hat der Kalender keinen Projekt-Reiter", await p.evaluate(() => [!!document.getElementById("tmx-cal-proj"), TMX.cal.proj]), [false, 0]); }
  await p.evaluate(() => { TMX.go("planen"); ctrl.openProjekt(41); }); await warte();
  gleich("W12 aus dem Kalender geöffnet: «Zurück» führt in den Kalender", [await zurZiel(), await (async () => { await p.click("#tmx-zur"); await warte(); return route(); })()], ["Zurück zu: Kalender", "planen"]);

  // Kontakt-Ansicht: Angaben in Blöcken, die Adresse der Firma dabei
  const kSoll = await p.evaluate(() => { const c = state.data.contacts.find((x) => x.id === 201), f = state.data.firms.find((x) => x.id === 7); return { name: c.vorname + " " + c.nachname, mail: c.email1, tel: c.direktwahl, adr: [f.title, f.adresse, f.plz + " " + f.ort, f.land] }; });
  await p.evaluate(() => { ctrl.openFirma(7); TMX.kontaktShow(201); }); await warte();
  gleich("K1 Kontakt: Name, Schnellwege zu E-Mail und Telefon, die Blöcke «Erreichbar», «Zur Person» und «Adresse»", await p.evaluate(() => { const m = document.querySelector(".tmx-kontakt"); return [m.querySelector(".tmx-modal-h b").textContent.trim(), [...m.querySelectorAll(".tmx-kweg")].map((a) => a.textContent.trim() + "|" + a.getAttribute("href")), [...m.querySelectorAll(".tmx-kblock h4")].map((x) => x.textContent)]; }),
    [kSoll.name, ["E-Mail schreiben|mailto:" + kSoll.mail, "Direktwahl anrufen|tel:" + kSoll.tel.replace(/[^\d+]/g, "")], ["Erreichbar", "Zur Person", "Adresse"]]);
  gleich("K2 die Adresse der Firma steht beim Kontakt", await p.evaluate(() => [...document.querySelectorAll("#tmx-k-adr > *")].map((x) => x.textContent)), kSoll.adr);
  ok("K3 Bezeichnung und Wert stehen nebeneinander, nicht an den Rändern; die Blöcke stehen in zwei Spalten", await p.evaluate(() => { const m = document.querySelector(".tmx-kontakt"), r = (e) => e.getBoundingClientRect(), dts = [...m.querySelectorAll(".tmx-kblock dt")];
    const nah = dts.length >= 5 && dts.every((dt) => { const dd = dt.nextElementSibling; return dd && r(dd).left - r(dt).right < 70 && Math.abs(r(dd).top - r(dt).top) < 8; }), bl = [...m.querySelectorAll(".tmx-kblock")];
    return nah && r(bl[2]).left > r(bl[0]).right - 1 && Math.abs(r(bl[2]).top - r(bl[0]).top) < 4; }));
  await p.click("#tmx-k-adr .tmx-klink"); await warte();
  gleich("K4 der Firmenname in der Adresse führt zur Firma", [await ort(), await p.evaluate(() => !!document.querySelector(".tmx-modal"))], [["firma-detail", 7], false]);
  await p.evaluate(() => { const f = state.data.firms.find((x) => x.id === 8); f.adresse = f.plz = f.ort = f.land = ""; TMX.kontaktShow(203); }); await warte();
  gleich("K5 Firma ohne Adresse: der Kontakt sagt das und bietet an, sie bei der Firma zu erfassen", await p.evaluate(() => { const a = document.getElementById("tmx-k-adr"), b = document.querySelector(".tmx-kontakt .tmx-kblock .tmx-btn.link"); return [/noch keine Adresse erfasst/.test(a.textContent), b ? b.textContent : ""]; }), [true, "Adresse bei der Firma erfassen"]);
  await p.click(".tmx-kontakt .tmx-kblock .tmx-btn.link"); await warte();
  gleich("K6 der Knopf öffnet das Formular der Firma", await p.evaluate(() => [document.querySelector(".tmx-modal-h b").textContent, document.getElementById("tmx-fi-name").value]), ["Firma bearbeiten", "Muster Versicherung AG"]); await p.evaluate(() => TMX.close());
  await p.evaluate(() => { state.data.firms.find((x) => x.id === 9).title = "Privatpersonen"; state.raw.contacts.find((x) => Number(x.id) === 204).Kommentar = "Seeweg 4, 9320 Arbon"; TMX.kontaktShow(204); }); await warte();
  gleich("K7 «Privatpersonen»: keine Firmenadresse, der Kommentar steht als «Adresse und Notizen»", await p.evaluate(() => { const m = document.querySelector(".tmx-kontakt"); return [!!document.getElementById("tmx-k-adr"), [...m.querySelectorAll(".tmx-kblock h4")].map((x) => x.textContent).includes("Adresse und Notizen"), (m.querySelector(".tmx-ktext") || {}).textContent]; }), [false, true, "Seeweg 4, 9320 Arbon"]);
  await p.evaluate(() => TMX.close()); gleich("H-Weg keine Fehler in der Konsole", p.fehler, []); await p.close();

  // Einsatz im Projektplan: ansehen und ändern, ohne den Plan zu verlassen
  p = await oeffne("");
  const e12 = await p.evaluate(() => { const x = TMX.u.einsaetze().find((y) => y.id === 12); return { d: x.d, titel: "Einsatz vom " + TMX.u.wt(x.d) + ", " + TMX.u.dmy(x.d) }; });
  await p.evaluate(() => { TMX.pdNext = "planauf"; ctrl.openProjekt(41); }); await warte();
  gleich("EP1 Plan: oben rechts Drucken / Export, Muster, «+ Schritt» und «+ Einsatz»; darunter der Hinweis zum Anklicken", [await p.evaluate(() => [...document.querySelectorAll("#tmx-pp .tmx-box-h .tmx-btn")].map((b) => b.textContent.trim())), await p.evaluate(() => /öffnet seine Einzelheiten/.test((document.querySelector("#tmx-pp .tmx-g-tipp") || {}).textContent || ""))], [["Drucken / Export", "Muster übernehmen", "+ Schritt", "+ Einsatz"], true]);
  await p.click('#tmx-pp .tmx-g-e[data-d="' + e12.d + '"]'); await warte();
  gleich("EP2 ein Klick auf einen Einsatz öffnet seine Einzelheiten über dem Plan", [await route(), await p.evaluate(() => (document.querySelector(".tmx-einsatz .tmx-modal-h b") || {}).textContent), await p.evaluate(() => /Referent noch offen/.test(document.querySelector(".tmx-einsatz").textContent)), await p.evaluate(() => !!document.getElementById("tmx-pp"))], ["projekt-detail", e12.titel, true, true]);
  let nE = await logLen(p); await p.click('.tmx-einsatz .tmx-openbox .tmx-btn:has-text("Sara Vogt")'); await ruhe(p); await warte();
  gleich("EP3 im Fenster zugeteilt: gespeichert, das Fenster zeigt den neuen Stand, der Plan dahinter auch", [(await feld(p, "EinsaetzeTM", 12)).PersonLookupId0LookupId, (await logLen(p)) > nE, await p.evaluate(() => { const m = document.querySelector(".tmx-einsatz"); return !!m && /Sara Vogt/.test(m.textContent) && !m.querySelector(".tmx-openbox"); }), await p.evaluate((d) => document.querySelector('#tmx-pp .tmx-g-e[data-d="' + d + '"]').classList.contains("open"), e12.d)], ["103", true, true, false]);
  await p.click('.tmx-einsatz .tmx-btn.blue:has-text("Zusage bestätigen")'); await ruhe(p); await warte();
  gleich("EP4 Zusage im Fenster bestätigt", [(await feld(p, "EinsaetzeTM", 12)).ZusageLeadTM, await p.evaluate(() => /zurücksetzen/.test(document.querySelector(".tmx-einsatz .tmx-btn.blue").textContent))], [true, true]);
  await p.fill(".tmx-einsatz .tmx-time input >> nth=0", "09:15"); await p.locator(".tmx-einsatz .tmx-time input").first().blur(); await p.waitForTimeout(60); await ruhe(p); await warte();
  gleich("EP5 Uhrzeit im Fenster gesetzt", [(await feld(p, "EinsaetzeTM", 12)).BeginnTM, await p.evaluate(() => document.querySelector(".tmx-einsatz .tmx-time input").value)], ["09:15", "09:15"]);
  await p.click("#tmx-e-bearb"); await warte();
  gleich("EP6 «Bearbeiten» öffnet das bestehende Formular mit diesem Einsatz", await p.evaluate(() => { const f = document.getElementById("einsatz-form"); return [!!f, f ? f.querySelector('[name="projektLookupId"]').value : ""]; }), [true, "41"]); await p.evaluate(() => ctrl.closeModal()); await warte();
  await p.click('#tmx-pp .tmx-g-e[data-d="' + e12.d + '"]'); await warte(); await p.click('.tmx-einsatz .tmx-btn.link:has-text("entfernen")'); await ruhe(p); await warte();
  gleich("EP7 Zuteilung im Fenster wieder entfernt: der Einsatz ist wieder offen", [(await feld(p, "EinsaetzeTM", 12)).PersonLookupId0LookupId, await p.evaluate(() => !!document.querySelector(".tmx-einsatz .tmx-openbox"))], [undefined, true]);
  await p.keyboard.press("Escape"); await warte();
  gleich("EP8 «Esc» schliesst das Fenster, der Plan steht noch", [await p.evaluate(() => !!document.querySelector(".tmx-einsatz")), await p.evaluate(() => !!document.getElementById("tmx-pp")), await route()], [false, true, "projekt-detail"]);
  await p.click("#tmx-plan-neu"); await warte();
  gleich("EP9 «+ Einsatz» im Plan öffnet das bestehende Formular für dieses Projekt", await p.evaluate(() => { const f = document.getElementById("einsatz-form"); return [!!f, f ? f.querySelector('[name="projektLookupId"]').value : ""]; }), [true, "41"]); await p.evaluate(() => ctrl.closeModal());
  await p.evaluate(() => TMX.pdSet("ueberblick")); await warte(); await p.click(".tmx-ogrid .tmx-drow >> nth=0"); await warte();
  gleich("EP10 auch im Überblick öffnet ein Klick auf einen nächsten Einsatz seine Einzelheiten", [await route(), await p.evaluate(() => !!document.querySelector(".tmx-einsatz .tmx-dp-title"))], ["projekt-detail", true]); await p.evaluate(() => TMX.close());
  gleich("H-Plan keine Fehler in der Konsole", p.fehler, []); await p.close();
  // Mit Schreibsperre: ansehen ja, ändern nein
  p = await oeffne("?nurlesen=1"); const vorS = await p.evaluate(() => JSON.stringify(TM_DEMO.db));
  await p.evaluate(() => { TMX.pdNext = "planauf"; ctrl.openProjekt(41); }); await warte(); await p.click('#tmx-pp .tmx-g-e[data-d="' + e12.d + '"]'); await warte();
  await p.click('.tmx-einsatz .tmx-openbox .tmx-btn:has-text("Sara Vogt")'); await p.waitForTimeout(400);
  gleich("EP11 Schreibsperre: das Fenster öffnet, die Zuteilung wird abgewiesen, nichts ist geändert", [await p.evaluate(() => !!document.querySelector(".tmx-einsatz")), /gesperrt/.test(await meldung(p)), (await p.evaluate(() => JSON.stringify(TM_DEMO.db))) === vorS], [true, true, true]);
  await p.close();

  // Drucken und Export, so wie im Pilot: der Druckdialog wird hier nur gezählt, Dateien werden wirklich erzeugt und gelesen
  const lies = async (klick) => { const [dl] = await Promise.all([p.waitForEvent("download"), klick()]); return { name: dl.suggestedFilename(), text: fs.readFileSync(await dl.path(), "utf8") }; };
  const blatt = () => p.evaluate(() => { const b = document.getElementById("tmx-druck"); if (!b) return null; const stil = document.getElementById("tmx-druck-seite");
    return { titel: b.querySelector(".tmx-druck-kopf h1").textContent, unter: (b.querySelector(".tmx-druck-kopf p") || { textContent: "" }).textContent, quer: /landscape/.test(stil ? stil.textContent : ""), zeilen: [...b.querySelectorAll(".tmx-dtab")].map((t) => t.querySelectorAll("tbody tr").length), los: !!document.getElementById("tmx-druck-los"), druckt: document.body.classList.contains("tmx-druckt"), klickbar: b.querySelectorAll(".tmx-druck-blatt [onclick]").length }; });
  p = await oeffne("?ausgabe=an", 1440, 900, { init: () => { window.__druck = 0; window.print = () => { window.__druck++; }; } });
  const nLog = await logLen(p);
  await p.evaluate(() => TMX.go("planen")); await warte();
  const cSoll = await p.evaluate(() => { const m = TMX.u.today().slice(0, 7), es = state.enriched.einsaetze.filter((e) => h.toDateInput(e.datum).slice(0, 7) === m && !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)); return { n: es.length, ids: es.map((e) => e.id).sort((a, b) => a - b) }; });
  await p.click("#tmx-cal-aus"); await warte();
  gleich("DR1 Kalender: «Drucken / Export» bietet Drucken, Excel-Liste und Outlook-Termine", await p.evaluate(() => [...document.querySelectorAll("#tmx-aus [role=menuitem] b")].map((b) => b.textContent)), ["Drucken", "Excel-Liste", "Outlook-Termine (.ics)"]);
  await p.click('#tmx-aus [role=menuitem]:has-text("Drucken")'); await p.waitForTimeout(450); let bl = await blatt();
  gleich("DR2 Kalender drucken: Blatt im Querformat mit Monat, Kalender und der Liste aller Einsätze des Monats; der Druckdialog öffnet einmal", [/^Kalender \S+ \d{4}$/.test(bl.titel), bl.quer, bl.zeilen, bl.druckt, bl.klickbar, await p.evaluate(() => window.__druck), await p.evaluate(() => document.querySelectorAll("#tmx-druck .tmx-druck-cal .tmx-mg .tmx-ev").length > 0), await p.evaluate(() => !document.getElementById("tmx-aus"))], [true, true, [cSoll.n], true, 0, 1, true, true]);
  ok("DR2a es gibt in der Prüfung Einsätze im laufenden Monat", cSoll.n >= 5, cSoll.n);
  await p.evaluate(() => window.dispatchEvent(new Event("afterprint"))); await warte();
  gleich("DR3 nach dem Drucken schliesst die Druckansicht von selbst", [await blatt(), await p.evaluate(() => document.body.classList.contains("tmx-druckt")), await route()], [null, false, "planen"]);
  for (const [modus, kl] of [["woche", ".tmx-week"], ["quartal", ".tmx-mks.quartal"], ["jahr", ".tmx-mks.jahr"]]) { await p.evaluate((m) => { TMX.calMode(m); TMX.calDruck(); }, modus); await p.waitForTimeout(300);
    ok("DR4 Kalender drucken in der Ansicht «" + modus + "»: das Blatt zeigt diese Ansicht", await p.evaluate((q) => { const b = document.querySelector("#tmx-druck .tmx-druck-cal"); return !!b && !!b.querySelector(q) && b.getBoundingClientRect().width > 900; }, kl)); await p.keyboard.press("Escape"); await warte(); }
  gleich("DR5 «Esc» schliesst die Druckansicht", await blatt(), null);
  await p.evaluate(() => { TMX.calMode("monat"); TMX.calPerson(103); }); await warte(); const nSara = await p.evaluate(() => { const m = TMX.u.today().slice(0, 7); return TMX.u.einsaetze().filter((x) => x.d.slice(0, 7) === m && (x.lead === 103 || x.co === 103)).length; });
  await p.evaluate(() => TMX.calDruck()); await p.waitForTimeout(300); bl = await blatt();
  gleich("DR6 mit gewählter Person: gedruckt wird nur, was gezeigt ist, und der Untertitel nennt die Person", [bl.zeilen, /Sara Vogt/.test(bl.unter), nSara > 0 && nSara < cSoll.n], [[nSara], true, true]); await p.click('#tmx-druck .tmx-druck-bar .tmx-btn:text-is("Schliessen")'); await warte();
  await p.evaluate(() => TMX.calPerson(0)); await warte();
  // Excel: ohne die Bibliothek entsteht eine CSV-Datei, mit ihr eine .xlsx-Datei
  await p.click("#tmx-cal-aus"); let dat = await lies(() => p.click('#tmx-aus [role=menuitem]:has-text("Excel-Liste")'));
  const csv = dat.text.replace(/^﻿/, "").split("\r\n");
  gleich("EX1 Kalender als Liste: Datei mit Kopfzeile und einer Zeile je Einsatz, Umlaute lesbar, Datum sortierbar", [/^Kalender-[A-Za-z]+-\d{4}-\d{4}-\d\d-\d\d\.csv$/.test(dat.name), dat.text.charCodeAt(0) === 0xFEFF, csv[0].split(";").slice(0, 3), csv.length - 1, csv.slice(1).every((z) => /^\d{4}-\d\d-\d\d;/.test(z)), /Führung im Wandel/.test(dat.text)], [true, true, ["Datum", "Wochentag", "Beginn"], cSoll.n, true, true]);
  await p.evaluate(() => { window.__x = []; window.XLSX = { utils: { book_new: () => ({ b: [] }), aoa_to_sheet: (d) => ({ d }), book_append_sheet: (wb, ws, n) => wb.b.push([n, ws.d.length, ws["!cols"].length]) }, writeFile: (wb, n) => window.__x.push([n, wb.b]) }; });
  await p.evaluate(() => TMX.calExport()); await warte();
  gleich("EX2 mit der Excel-Bibliothek der App entsteht eine .xlsx-Datei mit denselben Zeilen", await p.evaluate(() => [/^Kalender-[A-Za-z]+-\d{4}-\d{4}-\d\d-\d\d\.xlsx$/.test(window.__x[0][0]), window.__x[0][1].map((b) => [b[0], b[1]])]), [true, [["Einsätze", cSoll.n + 1]]]);
  await p.evaluate(() => { delete window.XLSX; });
  await p.click("#tmx-cal-aus"); dat = await lies(() => p.click('#tmx-aus [role=menuitem]:has-text("Outlook")'));
  gleich("EX3 Outlook-Termine: eine .ics-Datei mit einem Termin je Einsatz und der Kennung der bestehenden App", [/\.ics$/.test(dat.name), /BEGIN:VCALENDAR/.test(dat.text), (dat.text.match(/BEGIN:VEVENT/g) || []).length, cSoll.ids.every((id) => dat.text.includes("UID:einsatz-" + id + "@tm.bbz.ch"))], [true, true, cSoll.n, true]);
  // Projektplan
  const ppSoll = await p.evaluate(() => ({ e: state.enriched.einsaetze.filter((e) => e.projektLookupId === 41 && !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)).length, s: TMX.d.schritte.filter((x) => x.ProjektId === 41).length }));
  await p.evaluate(() => { TMX.pdNext = "planauf"; ctrl.openProjekt(41); }); await warte(); await p.click("#tmx-plan-aus"); await warte();
  gleich("DR7 Projektplan: «Drucken / Export» bietet Drucken und Excel-Liste", await p.evaluate(() => [...document.querySelectorAll("#tmx-aus [role=menuitem] b")].map((b) => b.textContent)), ["Drucken", "Excel-Liste"]);
  await p.click('#tmx-aus [role=menuitem]:has-text("Drucken")'); await p.waitForTimeout(450); bl = await blatt();
  gleich("DR8 Projektplan drucken: Blatt mit der ganzen Zeitachse, den Einsätzen und den Planschritten", [bl.titel, bl.quer, bl.zeilen, await p.evaluate(() => { const g = document.querySelector("#tmx-druck .tmx-druck-plan .tmx-gantt"); return [!!g && g.scrollWidth <= g.clientWidth + 1, g ? g.querySelectorAll(".tmx-g-e").length : 0]; }), /Beispielbank AG/.test(bl.unter)], ["Projektplan Führung im Wandel", true, [ppSoll.e, ppSoll.s], [true, ppSoll.e], true]);
  await p.keyboard.press("Escape"); await warte();
  dat = await lies(() => p.evaluate(() => TMX.planExport(41))); const teile = dat.text.replace(/^﻿/, "").split("\r\n\r\n").map((t) => t.split("\r\n"));
  gleich("EX4 Projektplan als Liste: Einsätze und Planschritte, je mit Kopfzeile", [/^Projektplan-Fuehrung-im-Wandel-\d{4}-\d\d-\d\d\.csv$/.test(dat.name), teile.map((t) => [t[0], t.length - 2])], [true, [["Einsätze", ppSoll.e], ["Planschritte", ppSoll.s]]]);
  // Listen
  await p.evaluate(() => TMX.go("projekte")); await warte(); const nP = await p.evaluate(() => document.querySelectorAll(".tmx-ptab tbody tr").length);
  // Jede Liste hat denselben Knopf «Drucken / Export» im Seitenkopf; «Drucken» ist der erste Eintrag
  const druckeListe = async () => { await p.click("#tmx-kopf-r #tmx-liste-aus"); await warte(); await p.click('#tmx-aus [role=menuitem]:has-text("Drucken")'); await p.waitForTimeout(400); return blatt(); };
  bl = await druckeListe();
  gleich("DR9 Projektliste: «Drucken» zeigt die Liste als Tabelle, darunter steht, was gefiltert ist", [bl.titel, bl.zeilen, bl.unter, await p.evaluate(() => [...document.querySelectorAll("#tmx-druck .tmx-dtab thead th")].map((t) => t.textContent))], ["Projekte", [nP], nP + " Projekte · Status: Aktive", ["Firma", "Projekt", "Einsätze", "Nächster Einsatz", "Abzurechnen"]]);
  gleich("DR9a auf dem Blatt stehen Text und Zahlen, keine Kacheln: Firma, Projekt mit Nummer, Fortschritt, Datum mit Einsatz, Betrag", await p.evaluate(() => { const z = [...document.querySelectorAll("#tmx-druck .tmx-dtab tbody tr")].find((r) => /Beratungsgespräche 2027/.test(r.textContent)); return [...z.children].map((c) => c.textContent.replace(/\s+/g, " ").trim()); }).then((z) => [z[0], z[1], /^\d+ von \d+ durchgeführt$/.test(z[2]), /^(Mo|Di|Mi|Do|Fr|Sa|So), \d\d\.\d\d\.\d{4}/.test(z[3]), /^CHF /.test(z[4])]), ["Beispielbank AG", "Beratungsgespräche 2027#2027-021", true, true, true]); await p.keyboard.press("Escape"); await warte();
  for (const [r, name] of [["einsaetze", "Einsätze"], ["konzeption", "Aufwand"]]) { await p.evaluate((x) => ctrl.navigate(x), r); await warte(); const nZ = await p.evaluate(() => document.querySelectorAll("#view-root table tbody tr").length);
    bl = await druckeListe(); gleich("DR10 Liste «" + name + "»: «Drucken» zeigt alle Zeilen der Liste, das Datum steht ausgeschrieben statt als Kachel", [bl.titel, bl.zeilen, nZ > 3, await p.evaluate(() => [...document.querySelectorAll("#tmx-druck .tmx-dtab tbody tr")].every((z) => /^(Mo|Di|Mi|Do|Fr|Sa|So), \d\d\.\d\d\.\d{4}$/.test(z.children[0].textContent.trim())))], [name, [nZ], true, true]); await p.keyboard.press("Escape"); await warte(); }
  await p.evaluate(() => ctrl.navigate("abrechnungen")); await warte(); const aS = await p.evaluate(() => { const a = state.enriched.abrechnungen; return { n: a.length, titel: a.map((x) => x.title).sort() }; });
  bl = await druckeListe();
  gleich("DR10a erstellte Abrechnungen: die Karten stehen auf dem Blatt als Zeilen mit Datum, Titel, Status und Betrag", [bl.titel, bl.zeilen, bl.unter, await p.evaluate(() => [...document.querySelectorAll("#tmx-druck .tmx-dtab tbody tr")].map((z) => z.children[1].textContent).sort()), await p.evaluate(() => [...document.querySelectorAll("#tmx-druck .tmx-dtab tbody tr")].every((z) => /^CHF /.test(z.children[4].textContent) && z.children[3].textContent.length > 2 && /^(Mo|Di|Mi|Do|Fr|Sa|So), \d\d\.\d\d\.\d{4}$/.test(z.children[0].textContent)))], ["Abrechnungen", [aS.n], aS.n + " Abrechnungen", aS.titel, true]); await p.keyboard.press("Escape"); await warte();
  await p.evaluate(() => ctrl.navigate("firmen")); await warte(); const nK = await p.evaluate(() => document.querySelectorAll('tr[data-action="fi-select"]:not([hidden])').length);
  bl = await druckeListe();
  gleich("DR11 Firmenliste drucken: nur die gezeigten Firmen (Kunden)", [bl.titel, bl.zeilen, bl.unter], ["Firmen", [nK], nK + " Firmen · Kategorie: Kunden"]); await p.keyboard.press("Escape"); await warte();
  await p.click("#tmx-liste-aus"); dat = await lies(() => p.click('#tmx-aus [role=menuitem]:has-text("Excel-Liste")')); const fz = dat.text.replace(/^﻿/, "").split("\r\n");
  gleich("EX5 Firmenliste als Liste: die gezeigten Firmen mit Adresse und Kennzahlen", [fz[0].split(";").slice(0, 4), fz.length - 1, fz.some((z) => z.startsWith("Beispielbank AG;Musterstrasse 1;9000;St. Gallen;")), fz.some((z) => z.startsWith("Druckwerk"))], [["Firma", "Adresse", "PLZ", "Ort"], nK, true, false]);
  gleich("DR12 Drucken und Export ändern nichts in SharePoint", (await logAb(p, nLog)).filter((l) => l.method !== "GET").length, 0);
  gleich("H-Druck keine Fehler in der Konsole", p.fehler, []); await p.close();
  // Schmales Fenster: das Blatt zeigt trotzdem die breite Fassung (beim Drucken rechnet der Browser mit einer schmalen Seite)
  p = await oeffne("?ausgabe=an", 390, 844, { init: () => { window.print = () => {}; } });
  await p.evaluate(() => { TMX.go("planen"); TMX.calDruck(); }); await p.waitForTimeout(400);
  ok("DR13 Telefon: auf dem Blatt stehen die Einsätze im Monatsraster, mit Spalte für die Kalenderwoche", await p.evaluate(() => { const b = document.querySelector("#tmx-druck .tmx-druck-cal"), ev = b.querySelector(".tmx-mg .tmx-ev"), kw = b.querySelector(".tmx-mg-h .kw"); return !!ev && getComputedStyle(ev).display !== "none" && !!kw && getComputedStyle(kw).display !== "none"; })); await p.evaluate(() => TMX.druckZu());
  await p.evaluate(() => { TMX.go("projekte"); TMX.listeDruck(); }); await p.waitForTimeout(400);
  ok("DR14 Telefon: die Projektliste steht auf dem Blatt als Tabelle mit Spalten, nicht als Karten", await p.evaluate(() => { const z = document.querySelector("#tmx-druck .tmx-dtab tbody tr"), c = [...z.children].map((td) => td.getBoundingClientRect()); return c.length === 5 && c.every((r, i) => i === 0 || (r.left >= c[i - 1].right - 1 && Math.abs(r.top - c[0].top) < 2)); })); await p.evaluate(() => TMX.druckZu());
  gleich("H-Telefon keine Fehler in der Konsole", p.fehler, []); await p.close();
  // Im Entwurf (eingebettete Vorschau) sind Drucken und Herunterladen gesperrt: Vorschau und Kopieren statt Datei
  p = await oeffne("", 1440, 900, { rechte: ["clipboard-read", "clipboard-write"], init: () => { window.__druck = 0; window.print = () => { window.__druck++; }; } });
  await p.evaluate(() => { TMX.go("planen"); TMX.calDruck(); }); await p.waitForTimeout(400); bl = await blatt();
  gleich("EN1 Entwurf: die Druckansicht bleibt als Vorschau stehen, sagt warum, und ruft keinen Druckdialog auf", [bl.zeilen, bl.los, await p.evaluate(() => window.__druck), await p.evaluate(() => /gesperrt/.test(document.getElementById("tmx-druck-hinweis").textContent))], [[cSoll.n], false, 0, true]);
  await p.click('#tmx-druck .tmx-druck-bar .tmx-btn:text-is("Schliessen")'); await warte();
  let geladen = 0; p.on("download", () => geladen++);
  await p.evaluate(() => TMX.calExport()); await warte();
  gleich("EN2 Entwurf: der Export zeigt die Tabelle im Fenster statt einer Datei", [await p.evaluate(() => (document.querySelector(".tmx-export .tmx-modal-h b") || {}).textContent.startsWith("Export: Kalender ")), await p.evaluate(() => document.querySelectorAll(".tmx-export .tmx-dtab tbody tr").length), geladen], [true, cSoll.n, 0]);
  await p.click("#tmx-export-kopie"); await warte(); const kopie = await p.evaluate(() => navigator.clipboard.readText());
  gleich("EN3 «Tabelle kopieren» legt Kopfzeile und Zeilen in die Zwischenablage, mit Tabulator getrennt", [kopie.split("\n").length, kopie.split("\n")[0].split("\t").slice(0, 2), /Kopiert/.test(await p.evaluate(() => document.getElementById("tmx-export-kopie").textContent))], [cSoll.n + 1, ["Datum", "Wochentag"], true]);
  await p.evaluate(() => { TMX.close(); TMX.calIcs(); }); await warte();
  gleich("EN4 Entwurf: Outlook-Termine werden erklärt statt geladen", [/gesperrt/.test(await meldung(p)), geladen], [true, 0]);
  gleich("H-Entwurf keine Fehler in der Konsole", p.fehler, []); await p.close();
  }

  // ═══ F. Scrollen: der untere Teil jeder Seite ist erreichbar ═════════
  // Geprüft mit dem echten Mausrad in einem niedrigen Fenster. Ein Aufruf von scrollTo würde eine gesperrte Seite nicht bemerken.
  console.log("F. Scrollen mit dem Mausrad");
  for (const [w, hh] of [[1280, 520], [390, 560]]) {
    p = await oeffne("", w, hh);
    // Das letzte Element der Seite: liegt es im Fenster, und liegt nichts darüber (zum Beispiel die Leiste am unteren Rand)?
    const lage = (sel) => p.evaluate((q) => { const e = [...document.querySelectorAll(q)].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (!e) return null; const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.bottom - 3);
      return { unten: Math.round(r.bottom), frei: !!o && (e.contains(o) || o.contains(e)) }; }, sel);
    const rollt = async (name, fn, sel) => { await p.evaluate(fn); await p.waitForTimeout(200); const vor = await lage(sel);
      await p.mouse.move(Math.round(w / 2), Math.round(hh / 2)); for (let i = 0; i < 14; i++) { await p.mouse.wheel(0, 1200); await p.waitForTimeout(30); } await p.waitForTimeout(200);
      const nach = await lage(sel);
      ok("X1 " + name + ": das Ende der Seite ist mit dem Mausrad erreichbar (" + w + " × " + hh + ")", !!vor && !!nach && vor.unten > hh && nach.unten <= hh && nach.frei, { vor, nach }); };
    await rollt("Übersicht", () => TMX.go("uebersicht"), ".tmx-start .tmx-dcard");
    gleich("X4 wird die Seite neu gezeichnet, bleibt die Stelle stehen: Übersicht (" + w + " px)", await (async () => { const a = await p.evaluate(() => document.querySelector(".tmx-dash").scrollTop); await p.evaluate(() => ctrl.render()); await p.waitForTimeout(80); return [a > 0, (await p.evaluate(() => document.querySelector(".tmx-dash").scrollTop)) === a]; })(), [true, true]);
    await rollt("Projektliste mit 49 Projekten", () => { const b = state.enriched.projekte.filter((x) => !x.archiviert), neu = []; for (let i = 0; i < 45; i++) neu.push(Object.assign({}, b[i % b.length], { id: 900 + i, title: "Zusatzprojekt " + (i + 1), firmaName: "Firma " + String.fromCharCode(65 + (i % 9)), firmaLookupId: 0 }));
      state.enriched.projekte = state.enriched.projekte.concat(neu); TMX.go("projekte"); }, ".tmx-ptab tr.click");
    gleich("X2 die lange Liste zeigt alle Projekte (" + w + " px)", await p.evaluate(() => [document.querySelectorAll(".tmx-ptab tr.click").length, document.getElementById("tmx-pl-n").textContent]), [49, "49"]);
    await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(300);
    await rollt("Abrechnung", () => ctrl.navigate("abrechnen"), ".tmx-atab.letzte tbody tr");
    await rollt("Auswertung", () => ctrl.navigate("auswertung"), ".tmx-awtab tbody tr");
    await rollt("Einsätze", () => ctrl.navigate("einsaetze"), '[data-action="select-einsatz"], .ei-mob-card, .ei-card');
    await rollt("Projekt, Überblick", () => ctrl.openProjekt(41), ".tmx-ogrid .tmx-dcard");
    await rollt("Projekt, Plan & Aufgaben", () => TMX.pdSet("planauf"), "#tmx-pa");
    const stelle = async (sel) => { const a = await p.evaluate((q) => document.querySelector(q).scrollTop, sel); await p.evaluate(() => ctrl.render()); await p.waitForTimeout(80); return [a > 0, (await p.evaluate((q) => document.querySelector(q).scrollTop, sel)) === a]; };
    gleich("X4 wird die Seite neu gezeichnet, bleibt die Stelle stehen: Projekt (" + w + " px)", await stelle(".pd-main.tmx-frei"), [true, true]);
    ok("X5 die Reiter bleiben beim Scrollen oben sichtbar (" + w + " px)", await p.evaluate(() => { const r = document.querySelector(".pd-tabs-wrap").getBoundingClientRect(), m = document.querySelector(".pd-main").getBoundingClientRect(); return Math.abs(r.top - m.top) <= 1; }));
    await rollt("Projekt, Notizen", () => TMX.pdSet("notizen"), "#tmx-pn");
    await rollt("Kalender, Monat", () => { TMX.cal.mode = "monat"; TMX.go("planen"); }, ".tmx-callegende");
    await rollt("Kalender, Jahr", () => TMX.calMode("jahr"), ".tmx-mk");
    gleich("X3 keine Fehler (" + w + " × " + hh + ")", p.fehler, []);
    await p.close();
  }

  // ═══ I. Ein Seitenkopf, eine Zeilensprache (sechste Runde) ════════════
  console.log("I. Ein Seitenkopf, eine Zeilensprache");
  {
    const SEITEN = [["Firmen", "firmen", ".fi-main"], ["Alle Projekte", "projekte", ".tmx-plkarte"], ["Einsätze", "einsaetze", ".ei-main"], ["Aufwand", "konzeption", ".kz-main"], ["Auswertung", "auswertung", ".tmx-umsatz"],
      ["Kalender", "planen", ".tmx-main"], ["Abzurechnen", "abrechnen", ".tmx-stats"], ["Erstellt", "abrechnungen", ".abr-main"]];
    const LISTEN = ["firmen", "projekte", "einsaetze", "konzeption", "abrechnungen"];
    const mass = (p, t, karte) => p.evaluate(([t, karte]) => { const r = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; }, te = document.querySelector(t), a = r(t), k = r(karte), root = r("#view-root"), bn = document.querySelector(".tm-bottom-nav"), nav = bn && getComputedStyle(bn).display !== "none" ? bn.getBoundingClientRect().height : 0;
      return a && k ? { tTop: Math.round(a.top), tLinks: Math.round(a.left), gr: getComputedStyle(te).fontSize, gew: getComputedStyle(te).fontWeight, kTop: Math.round(k.top), kLinks: Math.round(k.left), kRechts: Math.round(k.right), rootUnten: Math.round(root.bottom), soll: Math.round(innerHeight - nav) } : null; }, [t, karte]);
    let p = await oeffne("?ausgabe=an", 1440);
    await p.evaluate(() => TMX.go("uebersicht")); await p.waitForTimeout(150);
    const ueb = await mass(p, ".tmx-dash-h h1", ".tmx-start .tmx-dgrid"), tabs = {};
    for (const [name, route, karte] of SEITEN) {
      await p.evaluate((r) => ctrl.navigate(r), route); await p.waitForTimeout(180);
      const m = await mass(p, "#tmx-kopf-titel", karte);
      gleich("I1 " + name + ": Titel und erste Karte stehen wie auf der Übersicht (Lage, Schrift)", m && [m.tTop, m.tLinks, m.gr, m.gew, m.kTop, m.kLinks, m.kRechts], [ueb.tTop, ueb.tLinks, ueb.gr, ueb.gew, ueb.kTop, ueb.kLinks, ueb.kRechts]);
      const kopf = await p.evaluate(() => { const k = document.getElementById("tmx-kopf-k"), seg = document.querySelector("#tmx-sub > .tmx-seg"), sicht = (e) => !!e && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0, alt = document.getElementById("btn-export");
        return { k: k.textContent.trim(), seg: seg ? Math.round(seg.getBoundingClientRect().left) : null, altExport: sicht(alt), aus: [...document.querySelectorAll("#tmx-kopf-r .tmx-ausk")].filter(sicht).map((b) => b.id + ":" + b.textContent.trim()),
          strich: [...document.querySelectorAll("#view-root table tbody td")].filter((td) => /^[—–-]$/.test(td.textContent.trim())).length, inKarte: (() => { const f = document.querySelector("#tmx-fbar, .tmx-kleiste"); return f ? !!f.closest(".fi-main, .ei-main, .kz-main, .abr-main, .tmx-plkarte") : null; })() }; });
      ok("I2 " + name + ": über dem Titel steht eine Zeile, die sagt, was die Seite zeigt", kopf.k.length > 3, kopf.k);
      gleich("I3 " + name + ": ein Knopf für Drucken und Export, die alte Export-Schaltfläche ist weg", [kopf.aus, kopf.altExport], [[LISTEN.includes(route) ? "tmx-liste-aus:Drucken / Export" : route === "planen" ? kopf.aus[0] : "tmx-export:Export"], false]);
      if (LISTEN.includes(route)) { gleich("I4 " + name + ": Suche und Filter stehen in der Karte der Liste", kopf.inKarte, true); gleich("I5 " + name + ": kein Strich als Platzhalter in der Liste", kopf.strich, 0); }
      gleich("I6 " + name + ": die Seite reicht genau bis zum unteren Fensterrand", m && m.rootUnten, m && m.soll);
      if (kopf.seg != null) (tabs[["abrechnen", "abrechnungen"].includes(route) ? "Abrechnung" : "Projekte"] = tabs[["abrechnen", "abrechnungen"].includes(route) ? "Abrechnung" : "Projekte"] || []).push(kopf.seg);
    }
    gleich("I7 die Unterseiten-Reiter stehen auf jeder Unterseite an derselben Stelle", [new Set(tabs.Projekte).size, tabs.Projekte.length, new Set(tabs.Abrechnung).size, tabs.Abrechnung.length], [1, 4, 1, 2]);
    // Zeilensprache
    await p.evaluate(() => ctrl.navigate("firmen")); await p.waitForTimeout(150);
    gleich("I8 Firmen: jede Zeile beginnt mit der Kachel der Firma, Ort steht unter dem Namen", await p.evaluate(() => { const zs = [...document.querySelectorAll("tr.fi-tbl-row")]; return [zs.length > 0, zs.every((z) => z.querySelector(".fi-td-name .tmx-kachel")), zs[0].querySelector(".fi-td-name .tmx-kachel").textContent, zs[0].querySelector(".fi-td-name small").textContent]; }), [true, true, "AL", "Chur"]);
    gleich("I9 Kachel: zwei Buchstaben, Rechtsformen zählen nicht", await p.evaluate(() => ["Alpen Logistik AG", "Muster Versicherung AG", "Seeblick Hotels AG", "Migros", "St. Galler Kantonalbank AG"].map((n) => { const d = document.createElement("div"); d.innerHTML = TMX.firmaKachel(n); return d.textContent; })), ["AL", "MV", "SH", "MI", "GK"]);
    gleich("I10 Firmen: der Punkt der Aktivität steht bei «Letzte CRM-Aktivität» und erklärt sich beim Überfahren", await p.evaluate(() => { const z = [...document.querySelectorAll("tr.fi-tbl-row")].find((x) => x.querySelector(".fi-td-crm .fi-dot-sig")); return z ? [!z.querySelector(".fi-td-name .fi-dot-sig"), (z.querySelector(".fi-td-crm .fi-dot-sig").title || "").length > 5] : null; }), [true, true]);
    for (const [name, route, art] of [["Einsätze", "einsaetze", "ei"], ["Aufwand", "konzeption", "kz"]]) {
      await p.evaluate((r) => ctrl.navigate(r), route); await p.waitForTimeout(180);
      gleich("I11 " + name + ": Datum als Kachel wie auf der Übersicht, Projekt mit Firma darunter", await p.evaluate((art) => { const zs = [...document.querySelectorAll("tr." + art + "-row[data-id]")], k = zs[0].querySelector("." + art + "-td-date .tmx-date");
        return [zs.length > 0, zs.every((z) => z.querySelector("." + art + "-td-date .tmx-date[data-druck]") && z.querySelector("." + art + "-td-proj .tmx-zl-t b") && z.querySelector("." + art + "-td-proj .tmx-zl-t small")), /^(Mo|Di|Mi|Do|Fr|Sa|So), \d\d\.\d\d\.\d{4}$/.test(k.dataset.druck), k.querySelectorAll("small").length, !!k.querySelector("b")]; }, art), [true, true, true, 2, true]);
    }
    await p.evaluate(() => ctrl.navigate("einsaetze")); await p.waitForTimeout(150);
    gleich("I12 Einsätze: der Stand ist Punkt und Wort, die Marke bleibt für «Referent offen»", await p.evaluate(() => { const b = document.querySelector(".ei-td-status .tm-badge"), c = getComputedStyle(b), pt = getComputedStyle(b, "::before"), r = document.querySelector("tr.ei-row .tmx-z.red");
      return [c.backgroundColor === "rgba(0, 0, 0, 0)", parseFloat(pt.width) >= 6, !!r && getComputedStyle(r).backgroundColor !== "rgba(0, 0, 0, 0)"]; }), [true, true, true]);
    gleich("I13 Spaltenköpfe: der Pfeil zeigt die Sortierung, an den übrigen Spalten erscheint er erst beim Überfahren", await p.evaluate(() => { const a = [...document.querySelectorAll(".ei-tbl thead .tmx-sorti")], an = a.filter((x) => !x.classList.contains("frei")), frei = a.filter((x) => x.classList.contains("frei"));
      return [an.length, frei.length > 0, frei.every((x) => getComputedStyle(x).opacity === "0")]; }), [1, true, true]);
    gleich("I14 Datumskachel: das Jahr steht nur dabei, wenn es nicht das laufende ist", await p.evaluate(() => { const t = TMX.u.today(), j = Number(t.slice(0, 4)), text = (d) => { const e = document.createElement("div"); e.innerHTML = TMX.datumKachel(d); return e.textContent; }; return [text(t).includes("’"), text((j + 1) + "-01-05").endsWith("’" + String(j + 1).slice(2))]; }), [false, true]);
    // Ein Knopf, zwei Wege: Drucken und der bestehende Export
    await p.click("#tmx-kopf-r #tmx-liste-aus"); await p.waitForSelector("#tmx-aus");
    gleich("I15 Einsätze: das Menü bietet «Drucken» und «Excel oder Outlook»", await p.evaluate(() => [...document.querySelectorAll("#tmx-aus [role=menuitem] b")].map((b) => b.textContent)), ["Drucken", "Excel oder Outlook"]);
    await p.click('#tmx-aus [role=menuitem]:has-text("Excel oder Outlook")'); await p.waitForSelector("#tm-export-dd"); await p.waitForTimeout(120);
    gleich("I16 «Excel oder Outlook» öffnet den bestehenden Export unverändert, direkt unter dem Knopf", await p.evaluate(() => { const d = document.getElementById("tm-export-dd").getBoundingClientRect(), k = document.getElementById("tmx-liste-aus").getBoundingClientRect(), t = document.getElementById("tm-export-dd").textContent;
      return [d.width > 100, d.top >= k.bottom - 1, d.top - k.bottom < 20, d.right <= innerWidth, d.bottom <= innerHeight, /Excel/.test(t), /Kalender|Outlook|ICS/i.test(t)]; }), [true, true, true, true, true, true, true]);
    await p.keyboard.press("Escape"); await p.evaluate(() => { const d = document.getElementById("tm-export-dd"); if (d) d.remove(); });
    await p.evaluate(() => ctrl.navigate("firmen")); await p.waitForTimeout(150); await p.click("#tmx-kopf-r #tmx-liste-aus"); await p.waitForSelector("#tmx-aus");
    gleich("I17 Firmen: das Menü bietet «Drucken» und «Excel-Liste»", await p.evaluate(() => [...document.querySelectorAll("#tmx-aus [role=menuitem] b")].map((b) => b.textContent)), ["Drucken", "Excel-Liste"]);
    await p.keyboard.press("Escape"); await p.mouse.click(700, 700);
    await p.evaluate(() => ctrl.navigate("auswertung")); await p.waitForTimeout(150); await p.click("#tmx-kopf-r #tmx-export"); await p.waitForSelector("#tm-export-dd");
    ok("I18 Auswertung: «Export» öffnet den bestehenden Export", await p.evaluate(() => document.getElementById("tm-export-dd").getBoundingClientRect().width > 100));
    await p.evaluate(() => { const d = document.getElementById("tm-export-dd"); if (d) d.remove(); });
    // Kalender: der Zeitraum ist der Titel der Seite
    await p.evaluate(() => { TMX.cal.mode = "monat"; TMX.go("planen"); }); await p.waitForTimeout(150);
    gleich("I19 Kalender: der Zeitraum steht als Titel im Seitenkopf, die Werkzeuge rechts daneben", await p.evaluate(() => [/^(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) \d{4}$/.test(document.getElementById("tmx-kopf-titel").textContent.trim()), document.querySelectorAll("#tmx-kopf-r button").length > 3, !document.querySelector("#view-root .tmx-toolbar")]), [true, true, true]);
    // Wechsel zwischen Seiten: der Kopf nimmt nichts von der vorigen Seite mit
    gleich("I20 nach dem Wechsel der Seite steht im Kopf nur, was zur neuen Seite gehört", await (async () => { await p.evaluate(() => ctrl.navigate("einsaetze")); await p.waitForTimeout(120); await p.evaluate(() => ctrl.navigate("firmen")); await p.waitForTimeout(120);
      const a = await p.evaluate(() => [document.querySelectorAll("#tmx-kopf-k > *").length, document.querySelectorAll("#tmx-kopf-r .tmx-btn.pri").length, document.getElementById("tmx-kopf-k").textContent.includes("Einträge")]);
      await p.evaluate(() => ctrl.render()); await p.waitForTimeout(120); return a.concat(await p.evaluate(() => [document.querySelectorAll("#tmx-kopf-k > *").length, document.querySelectorAll("#tmx-kopf-r .tmx-btn.pri").length])); })(), [1, 1, false, 1, 1]);
    // Lange Liste: die Projektliste scrollt in der Karte, die Spaltenköpfe bleiben stehen, die Stelle bleibt nach dem Neuzeichnen
    await p.evaluate(() => { const b = state.enriched.projekte.filter((x) => !x.archiviert), neu = []; for (let i = 0; i < 45; i++) neu.push(Object.assign({}, b[i % b.length], { id: 900 + i, title: "Zusatzprojekt " + (i + 1), firmaName: "Firma " + String.fromCharCode(65 + (i % 9)), firmaLookupId: 0 }));
      state.enriched.projekte = state.enriched.projekte.concat(neu); TMX.go("projekte"); }); await p.waitForTimeout(200);
    gleich("I21 49 Projekte: die Liste scrollt in der Karte, Spaltenköpfe und Filter bleiben stehen, die Stelle bleibt nach dem Neuzeichnen", await (async () => { await p.evaluate(() => { document.getElementById("tmx-pl-body").scrollTop = 900; }); await p.waitForTimeout(80);
      const a = await p.evaluate(() => { const b = document.getElementById("tmx-pl-body"), th = document.querySelector(".tmx-ptab thead th").getBoundingClientRect(), f = document.querySelector(".tmx-kleiste").getBoundingClientRect(), k = document.querySelector(".tmx-plkarte").getBoundingClientRect();
        return [b.scrollTop, Math.round(th.top - b.getBoundingClientRect().top), f.top >= k.top && f.bottom <= th.top + 1, Math.round(k.bottom) <= innerHeight]; });
      await p.evaluate(() => ctrl.render()); await p.waitForTimeout(100); return a.concat(await p.evaluate(() => document.getElementById("tmx-pl-body").scrollTop)); })(), [900, 0, true, true, 900]);
    await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(300);
    gleich("I22 keine Fehler (1440 px)", p.fehler, []);
    await p.close();

    // Schmaler Bildschirm und Telefon
    for (const w of [1000, 390]) {
      p = await oeffne("", w, w < 500 ? 844 : 900); await p.evaluate(() => TMX.go("uebersicht")); await p.waitForTimeout(150);
      const u = await mass(p, ".tmx-dash-h h1", ".tmx-start .tmx-dgrid"), aus = [];
      for (const [name, route, karte] of SEITEN) { await p.evaluate((r) => ctrl.navigate(r), route); await p.waitForTimeout(180); const m = await mass(p, "#tmx-kopf-titel", karte);
        const rand = w < 500 && route === "planen" ? [0, w] : [u.kLinks, u.kRechts];
        if (!m || m.tLinks !== u.tLinks || m.gr !== u.gr || m.kLinks !== rand[0] || m.kRechts !== rand[1] || m.rootUnten !== m.soll || m.kTop < m.tTop + 20) aus.push([name, m, u]); }
      gleich("I23 Titel und Karten stehen links und rechts wie auf der Übersicht (Telefon: der Kalender nutzt die ganze Breite), die Seite reicht bis zum unteren Rand (" + w + " px)", aus, []);
      gleich("I24 keine Fehler (" + w + " px)", p.fehler, []);
      if (w === 390) {
        for (const [name, route, shell, zeile] of [["Einsätze", "einsaetze", ".ei-shell", "tr.ei-row"], ["Aufwand", "konzeption", ".kz-shell", "tr.kz-row"]]) {
          await p.setViewportSize({ width: 390, height: 560 }); await p.evaluate((r) => ctrl.navigate(r), route); await p.waitForTimeout(200);
          gleich("I25 Telefon, " + name + ": die ganze Seite scrollt, Suche und Filter wandern mit weg, die Stelle bleibt nach dem Neuzeichnen", await (async () => { await p.evaluate((s) => { document.querySelector(s).scrollTop = 220; }, shell); await p.waitForTimeout(80);
            const a = await p.evaluate(([s, z]) => { const e = document.querySelector(s), f = document.getElementById("tmx-fbar").getBoundingClientRect(), k = document.getElementById("tmx-sub").getBoundingClientRect(); return [e.scrollTop, f.bottom < k.bottom + 40, document.querySelectorAll(z).length > 3]; }, [shell, zeile]);
            await p.evaluate(() => ctrl.render()); await p.waitForTimeout(100); return a.concat(await p.evaluate((s) => document.querySelector(s).scrollTop, shell)); })(), [220, true, true, 220]);
        }
      }
      await p.close();
    }
  }

  // ═══ E. Darstellung in vier Breiten ═══════════════════════════════════
  console.log("E. Darstellung");
  for (const w of [1440, 1280, 1000, 390]) {
    p = await oeffne("", w); const breit = [];
    const sicht = async (name, fn) => { await p.evaluate(fn); await p.waitForTimeout(150);
      const b = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (b > 1) breit.push(name + " +" + b + "px");
      if (BILDER) { fs.mkdirSync(BILDER, { recursive: true }); await p.screenshot({ path: path.join(BILDER, w + "-" + name + ".png") }); } };
    await sicht("uebersicht", () => TMX.go("uebersicht")); await sicht("firmen", () => TMX.go("firmen")); await sicht("firma", () => ctrl.openFirma(7));
    await sicht("projekte", () => TMX.go("projekte")); await sicht("abrechnen", () => ctrl.navigate("abrechnen")); await sicht("abrechnung-erstellen", () => TMX.abrStart(41));
    await sicht("projekt", () => ctrl.openProjekt(41));
    ok("O0 Projektseite zeigt das Projekt und den Weg zurück (" + w + " px)", await p.evaluate(() => { const b = document.getElementById("tmx-zur"), m = document.querySelector(".pd-main"); return !!b && b.getBoundingClientRect().width > 0 && !!m && m.getBoundingClientRect().width > 0; })); await sicht("plan", () => TMX.pdSet("planauf")); await sicht("notizen", () => TMX.pdSet("notizen")); await sicht("auswertung", () => ctrl.navigate("auswertung")); await sicht("kalender", () => { TMX.go("planen"); });
    await sicht("kalender-tag", () => TMX.calDay(TMX.u.today())); await sicht("kalender-quartal", () => TMX.calMode("quartal")); await sicht("kalender-jahr", () => TMX.calMode("jahr")); await sicht("kalender-woche", () => TMX.calMode("woche")); await p.evaluate(() => TMX.calMode("monat"));
    await sicht("kalender-wahl", () => TMX.calSel(1)); await sicht("einsaetze", () => ctrl.navigate("einsaetze")); await sicht("aufwand", () => ctrl.navigate("konzeption")); await sicht("abrechnungen", () => ctrl.navigate("abrechnungen"));
    await sicht("form-aktivitaet", () => TMX.aktOpen({ firmaId: 7 })); await p.evaluate(() => TMX.close()); await sicht("ansicht-kontakt", () => TMX.kontaktShow(201));
    ok("O1 Kontakt-Ansicht passt in die Höhe (" + w + " px)", await p.evaluate(() => { const m = document.querySelector(".tmx-modal").getBoundingClientRect(); return m.bottom <= window.innerHeight + 1 || document.querySelector(".tm-modal-backdrop").scrollHeight > window.innerHeight; })); await p.evaluate(() => TMX.close()); await sicht("form-kontakt", () => TMX.kontaktOpen({ id: 201 }));
    ok("O1 Dialog passt in die Höhe (" + w + " px)", await p.evaluate(() => { const m = document.querySelector(".tmx-modal").getBoundingClientRect(); return m.bottom <= window.innerHeight + 1 || document.querySelector(".tm-modal-backdrop").scrollHeight > window.innerHeight; }));
    await p.evaluate(() => TMX.close());
    await sicht("einsatz-im-plan", () => { TMX.pdNext = "planauf"; ctrl.openProjekt(41); TMX.einsatzShow(12); });
    ok("O1 Einsatz-Fenster passt in die Höhe (" + w + " px)", await p.evaluate(() => { const m = document.querySelector(".tmx-einsatz").getBoundingClientRect(); return m.bottom <= window.innerHeight + 1 || document.querySelector(".tm-modal-backdrop").scrollHeight > window.innerHeight; })); await p.evaluate(() => TMX.close());
    await sicht("druck-plan", () => TMX.planDruck(41));
    ok("O4 Druckansicht: «Schliessen» ist erreichbar, das Blatt lässt sich im eigenen Bereich schieben (" + w + " px)", await p.evaluate(() => { const d = document.getElementById("tmx-druck"), b = d.querySelector(".tmx-druck-bar .tmx-btn").getBoundingClientRect(); return b.width > 0 && b.right <= window.innerWidth + 1 && b.top >= 0 && d.scrollWidth >= d.clientWidth; })); await p.evaluate(() => TMX.druckZu());
    await sicht("druck-kalender", () => { TMX.go("planen"); TMX.calDruck(); }); await p.evaluate(() => TMX.druckZu());
    await sicht("export-kalender", () => TMX.calExport()); await p.evaluate(() => TMX.close());
    gleich("O2 nichts ragt seitlich hinaus (" + w + " px)", breit, []); gleich("O3 keine Fehler (" + w + " px)", p.fehler, []);
    await p.close();
  }

  // ═══ S. Absicherung der Abrechnung und der bestehenden Formulare ══════
  // Nachtests zu den Befunden der externen Prüfung vom 6. Dezember 2026 (Nummern in Klammern)
  console.log("S. Absicherung: Abrechnung und bestehende Formulare");
  {
    p = await oeffne("");
    await p.evaluate(() => { window.confirm = () => true; window.__pdf = []; ctrl.generateAbrechnungPDF = async (...a) => { window.__pdf.push(a); }; });
    const setze = (form, werte) => p.evaluate(([f, w]) => { const el = document.getElementById(f); Object.keys(w).forEach((k) => { const i = el.querySelector('[name="' + k + '"]'); i.value = w[k]; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }); }, [form, werte]);
    const frei = async () => { await p.waitForFunction(() => !document.body.classList.contains("tmx-busy"), null, { timeout: 10000 }); await ruhe(p); await p.waitForTimeout(250); };
    const ab = async (form) => { await p.evaluate((f) => document.getElementById(f).requestSubmit(), form); await p.waitForTimeout(700); await frei(); };
    const offen = () => p.evaluate(() => !!document.querySelector("#tm-modal-bd form"));
    const hinweis = () => p.evaluate(() => (document.getElementById("tmx-sicher-err") || document.getElementById("ef-inline-err") || {}).textContent || "");
    const zu = () => p.evaluate(() => ctrl.closeModal());
    const gestern = await p.evaluate(() => TMX.u.add(TMX.u.today(), -1));
    const neuP = async (titel, mehr) => { await p.evaluate(() => ctrl.openProjektForm(null)); await setze("projekt-form", Object.assign({ title: titel, firmaLookupId: "7", ansprechpartnerLookupId: "201", ansatzEinsatz: "2400", ansatzHalbtag: "1400", ansatzStunde: "200", ansatzKonzeption: "1800", kmZumKunden: "95", ansatzKmSpesen: "0.7" }, mehr || {})); await ab("projekt-form"); return Number((await letzter(p, "ProjekteTM")).id); };
    const neuE = async (pid, kat, werte) => { await p.evaluate((i) => ctrl.openEinsatzForm(null, i), pid); await p.click('#einsatz-form button:text-is("' + kat + '")'); await setze("einsatz-form", Object.assign({ datum: gestern, titel: "Sicher", personLookupId: "102" }, werte || {})); await ab("einsatz-form"); return Number((await letzter(p, "EinsaetzeTM")).id); };
    const pid = await neuP("Sicherungsprojekt");
    const e1 = await neuE(pid, "Einsatz (Tag)", { titel: "Sicher 1" }), e2 = await neuE(pid, "Einsatz (Tag)", { titel: "Sicher 2" });
    if (!pid || !e1 || e1 === e2) throw new Error("Vorbereitung Block S gescheitert: " + (await meldung(p)));
    const abrechnen = async () => { await p.evaluate((i) => TMX.abrStart(i), pid); await p.waitForTimeout(150); await p.click(".ae-btn-s"); await p.waitForTimeout(300); await frei(); };
    const eF = (id) => feld(p, "EinsaetzeTM", id);

    // (02) Eine Position lässt sich nicht verknüpfen
    let nA = await anzahl(p, "AbrechnungenTM");
    await p.evaluate((id) => { const f0 = tmApi.patchLookups; tmApi.patchLookups = async (l, i, v) => { if (l === "EinsaetzeTM" && Number(i) === id) { tmApi.patchLookups = f0; throw new Error("HTTP 503"); } return f0(l, i, v); }; }, e1);
    await abrechnen();
    gleich("S1 (02) Abrechnen scheitert an einer Position: kein Beleg, kein PDF, beide Einsätze wie vorher, klare Meldung",
      [await anzahl(p, "AbrechnungenTM"), await p.evaluate(() => window.__pdf.length), (await eF(e1)).Abrechnung !== "abgerechnet", (await eF(e2)).Abrechnung !== "abgerechnet", !(await eF(e1)).AbrechnungLookupID0LookupId, !(await eF(e2)).AbrechnungLookupID0LookupId, /nicht erstellt.*nichts verändert/.test(await meldung(p))], [nA, 0, true, true, true, true, true]);
    // (06) SharePoint lehnt die Verknüpfung ab und antwortet trotzdem mit «in Ordnung»
    await p.evaluate(() => { TM_DEMO.lehneAb = true; }); await abrechnen(); await p.evaluate(() => { TM_DEMO.lehneAb = false; });
    gleich("S2 (06) abgelehnte Verknüpfung beim Abrechnen: kein Beleg, kein PDF", [await anzahl(p, "AbrechnungenTM"), await p.evaluate(() => window.__pdf.length), (await eF(e1)).Abrechnung !== "abgerechnet"], [nA, 0, true]);
    // (03) Doppelklick
    await p.evaluate((i) => TMX.abrStart(i), pid); await p.waitForTimeout(150);
    await p.evaluate(() => { const b = document.querySelector(".ae-btn-s"); b.click(); b.click(); }); await p.waitForTimeout(400); await frei();
    const aid = Number((await letzter(p, "AbrechnungenTM")).id);
    gleich("S3 (02, 03) Wiederholung mit Doppelklick: genau ein Beleg, beide Einsätze zeigen auf ihn, ein PDF mit beiden",
      [await anzahl(p, "AbrechnungenTM"), (await eF(e1)).AbrechnungLookupID0LookupId, (await eF(e2)).AbrechnungLookupID0LookupId, await p.evaluate(() => [window.__pdf.length, window.__pdf[0][1].length]), await p.evaluate((i) => state.enriched.abrechnungen.find((a) => a.id === i).totalBetrag, aid)], [nA + 1, String(aid), String(aid), [1, 2], 4800]);
    // (03) zwei Sitzungen: Die Position wurde inzwischen von jemand anderem abgerechnet
    const e3 = await neuE(pid, "Einsatz (Tag)", { titel: "Sicher 3" });
    await p.evaluate((i) => TMX.abrStart(i), pid); await p.waitForTimeout(150);
    await p.evaluate((id) => { TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === id).fields.Abrechnung = "abgerechnet"; }, e3);
    await p.click(".ae-btn-s"); await p.waitForTimeout(300); await frei();
    gleich("S4 (03) inzwischen von jemand anderem abgerechnet: kein zweiter Beleg, Hinweis", [await anzahl(p, "AbrechnungenTM"), /inzwischen abgerechnet/.test(await meldung(p))], [nA + 1, true]);
    await p.evaluate((id) => { TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === id).fields.Abrechnung = "offen"; return ctrl.refresh(); }, e3);

    // (04) Abgerechnete Position ist geschützt
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e1); await setze("einsatz-form", { betragFinal: "999" }); await ab("einsatz-form");
    gleich("S5 (04) abgerechneter Einsatz lässt sich nicht ändern", [/steht auf einer Abrechnung/.test(await hinweis()), (await eF(e1)).BetragFinal === undefined, await p.evaluate((i) => state.enriched.abrechnungen.find((a) => a.id === i).totalBetrag, aid)], [true, true, 4800]);
    await zu(); const nE = await anzahl(p, "EinsaetzeTM");
    await p.evaluate((i) => ctrl.deleteEinsatz(i), e1); await p.waitForTimeout(300); await frei();
    gleich("S6 (04) abgerechneter Einsatz lässt sich nicht löschen, der Beleg bleibt bei CHF 4’800", [await anzahl(p, "EinsaetzeTM"), /steht auf einer Abrechnung/.test(await meldung(p)), await p.evaluate((i) => state.enriched.abrechnungen.find((a) => a.id === i).totalBetrag, aid)], [nE, true, 4800]);

    // (05) Abrechnung löschen, das Zurücksetzen einer Position scheitert
    await p.evaluate((id) => { const f0 = tmApi.patch; tmApi.patch = async (l, i, f) => { if (l === "EinsaetzeTM" && Number(i) === id) { tmApi.patch = f0; throw new Error("HTTP 503"); } return f0(l, i, f); }; }, e1);
    await p.evaluate((i) => ctrl.deleteAbrechnung(i), aid); await p.waitForTimeout(300); await frei();
    gleich("S7 (05) Löschen scheitert an einer Position: der Beleg bleibt, Meldung nennt den Grund", [await anzahl(p, "AbrechnungenTM"), /nicht gelöscht/.test(await meldung(p)), (await eF(e1)).AbrechnungLookupID0LookupId], [nA + 1, true, String(aid)]);
    await p.evaluate((i) => ctrl.deleteAbrechnung(i), aid); await p.waitForTimeout(300); await frei();
    gleich("S8 (05) Wiederholung: Beleg weg, beide Einsätze offen und ohne Verweis", [await anzahl(p, "AbrechnungenTM"), (await eF(e1)).Abrechnung, (await eF(e2)).Abrechnung, !(await eF(e1)).AbrechnungLookupID0LookupId, !(await eF(e2)).AbrechnungLookupID0LookupId], [nA, "offen", "offen", true, true]);

    // (19) Datum der Abrechnung übersteht den Reiterwechsel
    await p.evaluate((i) => TMX.abrStart(i), pid); await p.waitForTimeout(150);
    await p.fill("#ae-datum", "2025-03-05"); await p.evaluate((i) => ctrl.aeSetTab("konzeption", i), pid); await p.waitForTimeout(100); await p.evaluate((i) => ctrl.aeSetTab("einsaetze", i), pid); await p.waitForTimeout(100);
    gleich("S9 (19) das gewählte Datum der Abrechnung bleibt beim Wechsel des Reiters", await p.inputValue("#ae-datum"), "2025-03-05");

    // (06, 16) Neues Projekt, SharePoint lehnt Firma und Ansprechperson ab
    const nP = await anzahl(p, "ProjekteTM");
    await p.evaluate(() => { TM_DEMO.lehneAb = true; }); await neuP("Abgelehnt"); await p.evaluate(() => { TM_DEMO.lehneAb = false; });
    gleich("S10 (06, 16) abgelehnte Firma beim neuen Projekt: Formular bleibt offen, Fehler sichtbar, kein halbes Projekt bleibt zurück", [await offen(), /Nicht gespeichert.*nichts angelegt/.test(await hinweis()), await anzahl(p, "ProjekteTM")], [true, true, nP]);
    await ab("projekt-form");
    gleich("S11 (16) zweiter Versuch: genau ein Projekt, mit Firma und Ansprechperson", [await anzahl(p, "ProjekteTM"), (await letzter(p, "ProjekteTM")).FirmaLookupIdLookupId, (await letzter(p, "ProjekteTM")).Title], [nP + 1, "7", "Abgelehnt"]);
    // (06) Referent im bestehenden Einsatz wechseln, SharePoint lehnt ab
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { personLookupId: "103" }); await p.evaluate(() => { TM_DEMO.lehneAb = true; }); await ab("einsatz-form"); await p.evaluate(() => { TM_DEMO.lehneAb = false; });
    gleich("S12 (06) abgelehnter Referent: keine Erfolgsmeldung, Formular bleibt offen, die Person ist die alte", [await offen(), /gespeichert\.$/.test(await meldung(p)), (await eF(e3)).PersonLookupId0LookupId], [true, false, "102"]);
    await zu();

    // (08) Mengen
    const nE2 = await anzahl(p, "EinsaetzeTM");
    await p.evaluate((i) => ctrl.openEinsatzForm(null, i), pid); await p.click('#einsatz-form button:text-is("Stunde")'); await setze("einsatz-form", { datum: gestern, titel: "Minus", personLookupId: "102", dauerStunden: "-2" }); await p.click(".ef-btn-s"); await p.waitForTimeout(600); await frei(); // der Knopf «Speichern» umgeht die Prüfung des Browsers
    gleich("S13 (08) negative Stunden werden abgewiesen, nichts wird angelegt", [/grösser als 0/.test(await hinweis()), await anzahl(p, "EinsaetzeTM")], [true, nE2]);
    await zu();

    // (09) Co-Referent entfernen
    await p.evaluate((i) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields; f.CoPersonLookupIdLookupId = "104"; f.CoBetragBerechnet = 1200; f.ZusageCoLeadTM = true; return ctrl.refresh(); }, e3);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { coPersonLookupId: "" }); await ab("einsatz-form");
    let f3 = await eF(e3);
    gleich("S14 (09) Co-Referent entfernt: Person, Co-Betrag und Co-Zusage sind weg, der Lead bleibt", [!f3.CoPersonLookupIdLookupId, f3.CoBetragBerechnet == null, !f3.ZusageCoLeadTM, f3.PersonLookupId0LookupId, await p.evaluate((i) => state.enriched.einsaetze.find((e) => e.id === i).totalBetrag, e3)], [true, true, true, "102", 2400]);

    // (10) Betrag von Hand zurücksetzen, 0 bleibt unterscheidbar
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { betragFinal: "375" }); await ab("einsatz-form");
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { betragFinal: "" }); await ab("einsatz-form");
    gleich("S15 (10) Betrag von Hand geleert: es gilt wieder der berechnete Betrag", [(await eF(e3)).BetragFinal == null, await p.evaluate((i) => state.enriched.einsaetze.find((e) => e.id === i).totalBetrag, e3)], [true, 2400]);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { betragFinal: "0" }); await ab("einsatz-form");
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); const zeigt0 = await p.inputValue('#einsatz-form [name="betragFinal"]'); await setze("einsatz-form", { ort: "Gossau" }); await ab("einsatz-form");
    gleich("S16 (10) ein bewusst gesetzter Betrag 0 steht im Feld und übersteht ein späteres Bearbeiten", [zeigt0, (await eF(e3)).BetragFinal, (await eF(e3)).Ort], ["0", 0, "Gossau"]);
    // (27) Text leeren
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { ort: "", betragFinal: "" }); await ab("einsatz-form");
    gleich("S17 (27) Ort im Einsatz geleert und gespeichert: das Feld ist leer", (await eF(e3)).Ort == null, true);
    await p.evaluate((i) => ctrl.openProjektForm(i), pid); let n0s = await logLen(p); await ab("projekt-form");
    gleich("S18 (27) Projekt unverändert gespeichert: nichts wird geleert", [(await logAb(p, n0s)).filter((x) => x.body && Object.values(x.body).some((v) => v === null)).length, (await feld(p, "ProjekteTM", pid)).AnsatzStunde, (await feld(p, "ProjekteTM", pid)).KmZumKunden], [0, 200, 95]);
    await p.evaluate((i) => ctrl.openProjektForm(i), pid); await setze("projekt-form", { ansatzStunde: "", kmZumKunden: "0" }); await ab("projekt-form");
    gleich("S19 (27) Ansatz im Projekt geleert, Kilometer auf 0: «leer» und «0» bleiben verschieden, der Rest bleibt", [(await feld(p, "ProjekteTM", pid)).AnsatzStunde == null, (await feld(p, "ProjekteTM", pid)).KmZumKunden, (await feld(p, "ProjekteTM", pid)).AnsatzEinsatz], [true, 0, 2400]);

    // Zusatzfund: mehrtägiger Einsatz behält Dauer und Betrag beim Bearbeiten
    await p.evaluate((i) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields; f.DauerTage = 3; f.BetragBerechnet = 7200; return ctrl.refresh(); }, e3);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { ort: "Rapperswil" }); await ab("einsatz-form");
    gleich("S20 mehrtägiger Einsatz: nur der Ort geändert, Dauer und Betrag bleiben", [(await eF(e3)).Ort, (await eF(e3)).DauerTage, (await eF(e3)).BetragBerechnet], ["Rapperswil", 3, 7200]);

    // (23) Einsatz ohne Lead ändern
    await p.evaluate((i) => { delete TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields.PersonLookupId0LookupId; return ctrl.refresh(); }, e3);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e3); await setze("einsatz-form", { ort: "Uzwil" }); await ab("einsatz-form");
    gleich("S21 (23) Einsatz ohne Lead: Ort ändern geht, ohne «Lead noch offen» nochmals zu wählen", [(await eF(e3)).Ort, await offen()], ["Uzwil", false]);
    const nE3 = await anzahl(p, "EinsaetzeTM");
    await p.evaluate((i) => ctrl.openEinsatzForm(null, i), pid); await p.click('#einsatz-form button:text-is("Einsatz (Tag)")'); await setze("einsatz-form", { datum: gestern, titel: "Ohne Person", personLookupId: "" }); await ab("einsatz-form");
    gleich("S22 (23) ein neuer Einsatz ohne Person wird weiterhin abgewiesen", [await anzahl(p, "EinsaetzeTM"), await offen()], [nE3, true]);
    await zu();

    // (07) Entscheid: Bei einer Absage fallen die Wegspesen weg
    await p.evaluate((i) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields; f.SpesenBerechnet = 66.5; return ctrl.refresh(); }, e2);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e2); const wegVor = await p.evaluate(() => document.getElementById("ef-weg-btn").classList.contains("on"));
    await p.evaluate(() => [...document.querySelectorAll(".ef-st-btn")].find((b) => /Kostenfolge/i.test(b.textContent)).click()); const wegNach = await p.evaluate(() => document.getElementById("ef-weg-btn").classList.contains("on")); await ab("einsatz-form");
    gleich("S26 (07) Absage mit Kostenfolge: die Wegspesen schalten aus und werden mit 0 gespeichert, das Honorar bleibt", [wegVor, wegNach, (await eF(e2)).SpesenBerechnet, /kostenfolge/i.test((await eF(e2)).Status), await p.evaluate((i) => state.enriched.einsaetze.find((e) => e.id === i).totalBetrag, e2)], [true, false, 0, true, 2400]);
    // (18) Entscheid: Absage mit Kostenfolge zählt zu «abzurechnen», eine kostenlose Absage nirgends
    await p.evaluate((i) => { TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields.Status = "abgesagt"; return ctrl.refresh(); }, e1);
    await p.evaluate((i) => ctrl.openProjekt(i), pid); await p.waitForTimeout(200);
    gleich("S27 (18) Kennzahlen des Projekts: «Total» ohne die kostenlose Absage, «Offen / abzurechnen» mit der Absage mit Kostenfolge",
      await p.evaluate((i) => { const pr = state.enriched.projekte.find((x) => x.id === i), k = [...document.querySelectorAll(".pd-kpi")].find((x) => /Offen \/ abzurechnen/.test(x.textContent)); return [pr.totalEinsaetze, k.querySelector(".pd-kpi-val").textContent.replace(/[^0-9.]/g, ""), TMX.abrStand(pr).betrag]; }, pid), [9600, "9600.00", 2400]);
    await p.evaluate((i) => { TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields.Status = ""; return ctrl.refresh(); }, e1);
    // (12, 30) Entscheid: Ein neuer Ansatz gilt für neue Einsätze, bestehende behalten ihren Betrag
    await p.evaluate((i) => { TM_DEMO.db.ProjekteTM.find((x) => Number(x.id) === i).fields.AnsatzEinsatz = 3000; return ctrl.refresh(); }, pid);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e1); await setze("einsatz-form", { ort: "Flawil" }); await ab("einsatz-form");
    const eNeu = await neuE(pid, "Einsatz (Tag)", { titel: "Nach Tarifwechsel" });
    gleich("S28 (12, 30) Ansatz von 2400 auf 3000: bestehender Einsatz bleibt nach dem Bearbeiten bei 2400, ein neuer bekommt 3000", [(await eF(e1)).Ort, (await eF(e1)).BetragBerechnet, (await eF(eNeu)).BetragBerechnet], ["Flawil", 2400, 3000]);
    // (11) Projekt erst im Formular gewählt
    await p.evaluate(() => ctrl.openEinsatzForm(null)); await p.evaluate(() => { const s = document.querySelector('#einsatz-form select[name="projektLookupId"]'); s.value = "41"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    gleich("S29 (11) Projekt im Formular gewählt: zu den Kilometern des Projekts steht auch der Betrag", await p.evaluate(() => [document.getElementById("ef-km-inp").value, document.getElementById("ef-sp-ber").value]), ["4", "2.8"]);
    await zu();
    // (20) Kategorien
    gleich("S30 (20) «Halbtag» gibt es nur mit eigenem Ansatz, und auch ohne Tagesansatz", await p.evaluate(() => [h.kategorien({ ansatzHalbtag: 1400 }), h.kategorien({ ansatzEinsatz: 2400 }), h.kategorien({ ansatzEinsatz: 2400, ansatzHalbtag: 1400, ansatzStunde: 200 })]), [["Einsatz (Halbtag)"], ["Einsatz (Tag)"], ["Einsatz (Tag)", "Einsatz (Halbtag)", "Stunde"]]);
    // (21) Personensuche
    await p.evaluate((i) => ctrl.openProjektForm(i), pid);
    gleich("S31 (21) Personensuche mit halbem Namen verlassen: es steht wieder die gewählte Person im Feld", await p.evaluate(() => { const w = [...document.querySelectorAll("#projekt-form .tm-typeahead")].find((x) => x.querySelector(".tm-ta-val").value === "201"), inp = w.querySelector(".tm-typeahead-input"), name = inp.value; inp.value = "Amm"; h.taClose(inp); return [inp.value === name, name.length > 3, w.querySelector(".tm-ta-val").value]; }), [true, true, "201"]);
    await zu();
    // (22) Entscheid: Uhrzeiten im Outlook-Export
    gleich("S32 (22) Outlook-Export: mit Beginn und Ende als Termin mit Uhrzeit, ohne Uhrzeit weiterhin ganztägig",
      await p.evaluate(async ([a, b]) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === a).fields; f.BeginnTM = "08:30"; f.EndeTM = "17:00"; await ctrl.refresh(); const tag = h.toDateInput(f.Datum).replace(/-/g, ""), en = (i) => tmIcs.buildEvent(state.enriched.einsaetze.find((e) => e.id === i));
        return [en(a).includes("DTSTART:" + tag + "T083000"), en(a).includes("DTEND:" + tag + "T170000"), /DTSTART;VALUE=DATE:\d{8}/.test(en(b))]; }, [e1, eNeu]), [true, true, true]);
    // (33) Archiviertes Projekt mit offenem Betrag
    gleich("S33 (33) archiviertes Projekt mit offenem Betrag bleibt unter «Abzurechnen» sichtbar und ist gekennzeichnet", await p.evaluate(async (i) => { TM_DEMO.db.ProjekteTM.find((x) => Number(x.id) === i).fields.Archiviert = true; await ctrl.refresh(); ctrl.navigate("abrechnen");
      const z = [...document.querySelectorAll(".tmx-atab.bereit tbody tr")].find((r) => /Sicherungsprojekt/.test(r.textContent)); return [!!z, !!z && /archiviert/.test(z.textContent)]; }, pid), [true, true]);
    await p.evaluate((i) => { TM_DEMO.db.ProjekteTM.find((x) => Number(x.id) === i).fields.Archiviert = false; return ctrl.refresh(); }, pid);
    // (24) Planschritt löschen: die Pendenz verliert den Bezug
    const [sidS, tidS] = await p.evaluate(async (i) => { TM_DEMO.db.PlanElementeTM.push({ id: "9500", fields: { id: "9500", Title: "Schritt S", ProjektId: i, Art: "Arbeitspaket", Spur: "Präsenz" } }); TM_DEMO.db.ProjektaufgabenTM.push({ id: "9501", fields: { id: "9501", Title: "Pendenz S", ProjektId: i, PlanElementId: 9500 } }); await ctrl.refresh(); return [9500, 9501]; }, pid);
    await p.evaluate((i) => TMX.stepOpen(i), sidS); await p.evaluate(() => TMX.stepDel()); await p.waitForTimeout(500); await frei();
    gleich("S34 (24) Planschritt gelöscht: die Pendenz bleibt und verweist nicht mehr auf ihn", [await p.evaluate((i) => TM_DEMO.db.PlanElementeTM.some((x) => Number(x.id) === i), sidS), (await feld(p, "ProjektaufgabenTM", tidS)).PlanElementId == null], [false, true]);
    // (31) PDF ohne HTML-Zeichen
    { const lib = (() => { try { return fs.readFileSync(path.join(__dirname, "node_modules", "jspdf/dist/jspdf.umd.min.js")).toString(); } catch (e) { return null; } })();
      if (lib) { await p.addScriptTag({ content: lib });
        gleich("S35 (31) PDF: «&» im Projektnamen steht als «&», nicht als «&amp;»", await p.evaluate(() => { const d = new window.jspdf.jsPDF(); d.text("Test &amp; Kunden &lt;A&gt;", 10, 10); const o = d.output(); return [o.includes("Test & Kunden <A>"), o.includes("&amp;"), !!window.jspdf.jsPDF.API]; }), [true, false, true]); }
      else console.log("  (PDF-Text nicht geprüft: Bibliothek fehlt. Einmal «npm install» im Ordner tests/ ausführen.)"); }

    // Befunde der Gegenprüfung zu diesem Modul
    await p.evaluate((i) => TMX.abrStart(i), pid); await p.waitForTimeout(150);
    await p.evaluate((id) => { TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === id).fields.Abrechnung = "abgerechnet"; }, eNeu);
    await p.click(".ae-btn-s"); await p.waitForTimeout(300); await frei();
    const nA2 = await anzahl(p, "AbrechnungenTM"), gewaehlt = await p.evaluate((id) => state.ui.aeSelected.einsaetze.has(id), eNeu);
    await p.click(".ae-btn-s"); await p.waitForTimeout(300); await frei();
    gleich("S36 nach «inzwischen abgerechnet» fällt die Position aus der Auswahl, der zweite Klick rechnet den Rest ab", [gewaehlt, await anzahl(p, "AbrechnungenTM"), await p.evaluate(() => document.body.classList.contains("tmx-busy"))], [false, nA2 + 1, false]);
    await p.evaluate((i) => ctrl.deleteAbrechnung(Number(TM_DEMO.db.AbrechnungenTM[TM_DEMO.db.AbrechnungenTM.length - 1].id)), 0); await p.waitForTimeout(300); await frei();
    await p.evaluate((id) => { TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === id).fields.Abrechnung = "offen"; return ctrl.refresh(); }, eNeu);
    // PDF-Bibliothek antwortet nicht: Die Seite bleibt bedienbar
    await p.evaluate(() => { window.__pdf0 = ctrl.generateAbrechnungPDF; ctrl.generateAbrechnungPDF = () => new Promise(() => {}); });
    await p.evaluate((i) => TMX.abrStart(i), pid); await p.waitForTimeout(150); await p.click(".ae-btn-s"); await p.waitForTimeout(1200);
    gleich("S37 hängt das PDF, ist die Abrechnung trotzdem gespeichert und die Seite nicht gesperrt", [await anzahl(p, "AbrechnungenTM"), await p.evaluate(() => document.body.classList.contains("tmx-busy"))], [nA2 + 1, false]);
    await p.evaluate(() => { ctrl.generateAbrechnungPDF = window.__pdf0; });
    await p.evaluate(() => ctrl.deleteAbrechnung(Number(TM_DEMO.db.AbrechnungenTM[TM_DEMO.db.AbrechnungenTM.length - 1].id))); await p.waitForTimeout(300); await frei();
    // gespeicherter Betrag 0 wird neu gerechnet, ein Tippfehler leert nichts
    await p.evaluate((i) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields; f.BetragBerechnet = 0; return ctrl.refresh(); }, eNeu);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), eNeu); await setze("einsatz-form", { ort: "Null" }); await ab("einsatz-form");
    gleich("S38 ein gespeicherter Betrag 0 gilt nicht als vereinbart und wird neu gerechnet", (await eF(eNeu)).BetragBerechnet, 3000);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), eNeu); await setze("einsatz-form", { betragFinal: "1999" }); await ab("einsatz-form");
    await p.evaluate((i) => ctrl.openEinsatzForm(i), eNeu); await p.locator('#einsatz-form [name="betragFinal"]').focus(); await p.keyboard.press("Control+A"); await p.keyboard.type("2100e"); await p.click(".ef-btn-s"); await p.waitForTimeout(600); await frei();
    gleich("S39 Tippfehler im Betragsfeld («2100e»): Hinweis, der bisherige Betrag bleibt", [/gültige Zahl/.test(await hinweis()), (await eF(eNeu)).BetragFinal], [true, 1999]);
    await zu();
    // Absage an und wieder aus: Wegspesen kommen zurück
    await p.evaluate((i) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields; f.SpesenBerechnet = 7; return ctrl.refresh(); }, eNeu);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), eNeu); const kmVor = await p.inputValue("#ef-km-inp");
    await p.evaluate(() => { const b = [...document.querySelectorAll(".ef-st-btn")].find((x) => /Kostenfolge/i.test(x.textContent)); b.click(); b.click(); }); const kmNach = await p.inputValue("#ef-km-inp"); await ab("einsatz-form");
    gleich("S40 Absage gewählt und wieder abgewählt: Kilometer und Wegspesen sind wieder da", [kmNach === kmVor && kmVor !== "", (await eF(eNeu)).SpesenBerechnet], [true, 7]);
    // Co entfernen, SharePoint lehnt ab: Der Co-Betrag bleibt beim Co
    await p.evaluate((i) => { const f = TM_DEMO.db.EinsaetzeTM.find((x) => Number(x.id) === i).fields; f.CoPersonLookupIdLookupId = "104"; f.CoBetragBerechnet = 1200; return ctrl.refresh(); }, eNeu);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), eNeu); await setze("einsatz-form", { coPersonLookupId: "" }); await p.evaluate(() => { TM_DEMO.lehneAb = true; }); await ab("einsatz-form"); await p.evaluate(() => { TM_DEMO.lehneAb = false; });
    gleich("S41 Co entfernen, SharePoint lehnt ab: Co-Person und Co-Betrag bleiben zusammen stehen", [(await eF(eNeu)).CoPersonLookupIdLookupId, (await eF(eNeu)).CoBetragBerechnet, await offen()], ["104", 1200, true]);
    await zu();
    // Einsatz in einem archivierten Projekt bleibt beim Bearbeiten dort
    await p.evaluate((i) => { TM_DEMO.db.ProjekteTM.find((x) => Number(x.id) === i).fields.Archiviert = true; return ctrl.refresh(); }, pid);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), e1); await setze("einsatz-form", { ort: "Archiv" }); await ab("einsatz-form");
    gleich("S42 Einsatz in archiviertem Projekt: nur der Ort geändert, das Projekt bleibt", [(await eF(e1)).Ort, (await eF(e1)).ProjektLookupIdLookupId], ["Archiv", String(pid)]);
    await p.evaluate((i) => { TM_DEMO.db.ProjekteTM.find((x) => Number(x.id) === i).fields.Archiviert = false; return ctrl.refresh(); }, pid);
    // Auswahllisten laden scheitert: keine falsche Meldung «alter Stand»
    const m429 = await p.evaluate(async () => { const g0 = tmApi.loadChoices; tmApi.loadChoices = async () => { window.debug.err("loadChoices", new Error("HTTP 429")); }; await TMX.run(async () => {}, "Gespeichert."); tmApi.loadChoices = g0; return document.getElementById("global-message").textContent; });
    ok("S43 scheitert nur das Laden der Auswahllisten, heisst es nicht «alter Stand»", !/nicht neu geladen/.test(m429), m429);

    // (14) Projekt löschen: die Marke in den Notizen geht mit
    const nid = await p.evaluate((i) => { const h0 = TM_DEMO.db.CRMHistory[0]; h0.fields.TMProjektIds = ";41;" + i + ";"; return ctrl.refresh().then(() => Number(h0.id)); }, pid);
    await p.evaluate((i) => ctrl._deleteProjektConfirmed(i), pid); await p.waitForTimeout(600); await frei();
    gleich("S23 (14) Projekt gelöscht: die Notiz bleibt, seine Marke ist weg, die andere bleibt", [await p.evaluate((i) => !TM_DEMO.db.ProjekteTM.some((x) => Number(x.id) === i), pid), (await feld(p, "CRMHistory", nid)).TMProjektIds], [true, ";41;"]);

    // (29) Neuladen scheitert nach dem Speichern
    const erg = await p.evaluate(async () => { const g0 = tmApi.getItems; tmApi.getItems = async () => { throw new Error("HTTP 503"); }; await TMX.run(async () => {}, "Gespeichert."); tmApi.getItems = g0; const m = document.getElementById("global-message").textContent; await ctrl.refresh(); return m; });
    ok("S24 (29) scheitert das Neuladen nach dem Speichern, steht das da statt einer Erfolgsmeldung", /nicht neu geladen/.test(erg) && !/^Gespeichert/.test(erg), erg);
    // (35) Konsole ohne Inhalte
    const zeilen = []; p.on("console", (m) => zeilen.push(m.text()));
    await p.evaluate(() => TMX.api.patch("CRMHistory", Number(TM_DEMO.db.CRMHistory[0].id), { Notizen: "GEHEIM Gesprächsnotiz 4711" })); await p.waitForTimeout(100);
    gleich("S25 (35) die Konsole des Browsers enthält den Text der Notiz nicht", [zeilen.some((z) => /4711/.test(z)), zeilen.some((z) => /\[TM\]/.test(z))], [false, true]);
    gleich("S-Ende keine Fehler in der Konsole", p.fehler.filter((f) => !/503|TM ERROR|Failed to load/.test(f)), []);
    await p.close();
  }

  // ═══ M. Bestehende Funktionen in der neuen Fassung ════════════════════
  // Projekt, Einsatz, Aufwand, Abrechnung mit PDF, Excel- und Kalender-Export: Programmteile der bestehenden App, hier im Pilot geprüft.
  console.log("M. Bestehende Funktionen in der neuen Fassung");
  {
    const lib = (n) => { try { return fs.readFileSync(path.join(__dirname, "node_modules", n)); } catch (e) { return null; } };
    const jspdf = lib("jspdf/dist/jspdf.umd.min.js"), autot = lib("jspdf-autotable/dist/jspdf.plugin.autotable.min.js"), xlsx = lib("xlsx/dist/xlsx.full.min.js");
    p = await oeffne("");
    await p.route(/cdnjs\.cloudflare\.com.*jspdf\.umd/, (r) => jspdf ? r.fulfill({ contentType: "text/javascript", body: jspdf }) : r.abort());
    await p.route(/cdnjs\.cloudflare\.com.*autotable/, (r) => autot ? r.fulfill({ contentType: "text/javascript", body: autot }) : r.abort());
    const setze = (form, werte) => p.evaluate(([f, w]) => { const el = document.getElementById(f); Object.keys(w).forEach((k) => { const i = el.querySelector('[name="' + k + '"]'); i.value = w[k]; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }); }, [form, werte]);
    const ab = async (form) => { await p.evaluate((f) => document.getElementById(f).requestSubmit(), form); await p.waitForFunction(() => !document.querySelector("form"), null, { timeout: 8000 }).catch(() => {}); await ruhe(p); };
    const laden = async (fn) => { const [d] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }), p.evaluate(fn)]); return { name: d.suggestedFilename(), inhalt: fs.readFileSync(await d.path()) }; };

    // Projekt
    let nP = await anzahl(p, "ProjekteTM");
    await p.evaluate(() => ctrl.openProjektForm(null)); await setze("projekt-form", { title: "Prüfprojekt Bestand", projektNr: "TM-2026-99", firmaLookupId: "7", ansprechpartnerLookupId: "201", linkProjektOrdner: "https://example.com/ordner", ansatzEinsatz: "2400", ansatzKonzeption: "225", konzeptionsrahmenTage: "3" }); await ab("projekt-form");
    if ((await anzahl(p, "ProjekteTM")) !== nP + 1) throw new Error("Prüfprojekt wurde nicht angelegt: " + (await meldung(p)) + " " + JSON.stringify(p.fehler).slice(0, 400));
    const pNeu = await letzter(p, "ProjekteTM"), pidN = Number(pNeu.id);
    gleich("M1 Projekt angelegt, mit Firma, Ansatz und Rahmen", [await anzahl(p, "ProjekteTM"), pNeu.Title, pNeu.FirmaLookupIdLookupId, pNeu.KonzeptionsrahmenTage], [nP + 1, "Prüfprojekt Bestand", "7", 3]);
    await p.evaluate((i) => ctrl.openProjektForm(i), pidN); await setze("projekt-form", { title: "Prüfprojekt Bestand, geändert" }); await ab("projekt-form");
    gleich("M2 Projekt geändert, die übrigen Angaben bleiben", [(await feld(p, "ProjekteTM", pidN)).Title, (await feld(p, "ProjekteTM", pidN)).ProjektNr], ["Prüfprojekt Bestand, geändert", "TM-2026-99"]);
    ok("M3 das neue Projekt steht in der Projektliste", await p.evaluate((i) => { TMX.pl.q = ""; TMX.pl.status = "aktiv"; TMX.pl.jahr = ""; ctrl.navigate("projekte"); return !!document.querySelector('.tmx-ptab tr[data-pid="' + i + '"]'); }, pidN));

    // Einsatz
    const gestern = await p.evaluate(() => TMX.u.add(TMX.u.today(), -1));
    let nE = await anzahl(p, "EinsaetzeTM");
    await p.evaluate((i) => ctrl.openEinsatzForm(null, i), pidN); await p.click('#einsatz-form button:text-is("Einsatz (Tag)")'); await setze("einsatz-form", { datum: gestern, titel: "Prüfeinsatz", ort: "St. Gallen", personLookupId: "102" }); await ab("einsatz-form");
    if ((await anzahl(p, "EinsaetzeTM")) !== nE + 1) throw new Error("Prüfeinsatz wurde nicht angelegt: " + (await meldung(p)) + " " + JSON.stringify(p.fehler).slice(0, 400));
    const eN = await letzter(p, "EinsaetzeTM"), eidN = Number(eN.id);
    gleich("M4 Einsatz angelegt: Projekt und Referent über die REST-Schnittstelle, Betrag aus dem Ansatz", [await anzahl(p, "EinsaetzeTM"), eN.Title, eN.ProjektLookupIdLookupId, eN.PersonLookupId0LookupId, await p.evaluate((i) => state.enriched.einsaetze.find((e) => e.id === i).totalBetrag, eidN)], [nE + 1, "Prüfeinsatz", String(pidN), "102", 2400]);
    await p.evaluate((i) => ctrl.openEinsatzForm(i), eidN); await setze("einsatz-form", { ort: "Wil" }); await ab("einsatz-form");
    gleich("M5 Einsatz geändert, Referent und Zusage-Feld bleiben", [(await feld(p, "EinsaetzeTM", eidN)).Ort, (await feld(p, "EinsaetzeTM", eidN)).PersonLookupId0LookupId], ["Wil", "102"]);

    // Aufwand
    let nK = await anzahl(p, "KonzeptionTM");
    await p.evaluate((i) => ctrl.openKonzeptionForm(null, i), pidN); await p.click('#konzeption-form button:text-is("Konzeption")'); await p.click('#konzeption-form button:text-is("verrechenbar")'); await setze("konzeption-form", { datum: gestern, titel: "Prüfaufwand", aufwandStunden: "4", personLookupId: "102" }); await ab("konzeption-form");
    if ((await anzahl(p, "KonzeptionTM")) !== nK + 1) throw new Error("Prüfaufwand wurde nicht angelegt: " + (await meldung(p)) + " " + JSON.stringify(p.fehler).slice(0, 400));
    const kN = await letzter(p, "KonzeptionTM"), kidN = Number(kN.id);
    gleich("M6 Aufwand angelegt", [await anzahl(p, "KonzeptionTM"), kN.Title, kN.ProjektLookupIdLookupId], [nK + 1, "Prüfaufwand", String(pidN)]);
    await p.evaluate((i) => ctrl.openKonzeptionForm(i), kidN); await setze("konzeption-form", { aufwandStunden: "6" }); await ab("konzeption-form");
    ok("M7 Aufwand geändert", Number(await p.evaluate((i) => state.enriched.konzeption.find((k) => k.id === i).aufwandStunden, kidN)) === 6);

    // Abrechnung mit PDF
    const stand1 = await p.evaluate((i) => { const s = TMX.abrStand(TMX.u.proj(i)); return [s.e.length, s.k.length, s.betrag]; }, pidN);
    ok("M8 Einsatz und Aufwand sind bereit zur Abrechnung", stand1[0] === 1 && stand1[1] === 1 && stand1[2] > 2400, stand1);
    const nA0 = await anzahl(p, "AbrechnungenTM");
    await p.evaluate((i) => TMX.abrStart(i), pidN); await p.waitForTimeout(150);
    let pdf = null;
    if (jspdf && autot) { pdf = await laden(() => { document.querySelector(".ae-btn-s").click(); }).catch((e) => ({ fehler: String(e) })); await ruhe(p); await p.waitForTimeout(300); }
    else { await p.click(".ae-btn-s"); await ruhe(p); await p.waitForTimeout(300); }
    const aN = await letzter(p, "AbrechnungenTM"), aidN = Number(aN.id);
    gleich("M9 Abrechnung erstellt, Einsatz und Aufwand sind ihr zugeordnet", [await anzahl(p, "AbrechnungenTM"), (await feld(p, "EinsaetzeTM", eidN)).AbrechnungLookupID0LookupId, await p.evaluate((i) => state.enriched.konzeption.find((k) => k.id === i).abrechnungLookupId, kidN)], [nA0 + 1, String(aidN), aidN]);
    gleich("M10 der Betrag der Abrechnung ist der Betrag aus «Bereit zur Abrechnung»", await p.evaluate((i) => state.enriched.abrechnungen.find((a) => a.id === i).totalBetrag, aidN), stand1[2]);
    if (jspdf && autot) {
      ok("M11 beim Abrechnen entsteht ein PDF", pdf && !pdf.fehler && /\.pdf$/.test(pdf.name) && pdf.inhalt.slice(0, 5).toString() === "%PDF-" && pdf.inhalt.length > 3000, pdf && (pdf.fehler || [pdf.name, pdf.inhalt.length]));
      const pdf2 = await laden((() => { ctrl.abrDownloadPdf(Number(TM_DEMO.db.AbrechnungenTM[TM_DEMO.db.AbrechnungenTM.length - 1].id)); })).catch((e) => ({ fehler: String(e) }));
      ok("M12 das PDF lässt sich aus der Liste «Erstellt» nochmals laden", pdf2 && !pdf2.fehler && pdf2.inhalt.slice(0, 5).toString() === "%PDF-", pdf2 && pdf2.fehler);
    } else console.log("  (PDF nicht geprüft: Bibliotheken fehlen. Einmal «npm install» im Ordner tests/ ausführen.)");
    await p.evaluate((i) => ctrl.abrSetStatus(i, "bezahlt"), aidN); await ruhe(p); await p.waitForTimeout(200);
    gleich("M13 Stand der Abrechnung auf «bezahlt» gesetzt", (await feld(p, "AbrechnungenTM", aidN)).Status, "bezahlt");

    // Exporte
    if (xlsx) { await p.addScriptTag({ content: xlsx.toString() });
      const x = await laden(() => { ctrl.exportXlsx(); }).catch((e) => ({ fehler: String(e) }));
      ok("M14 Excel-Export liefert eine Datei mit den drei Blättern", x && !x.fehler && /\.xlsx$/.test(x.name) && x.inhalt.slice(0, 2).toString() === "PK" && x.inhalt.length > 4000, x && (x.fehler || [x.name, x.inhalt.length]));
    } else console.log("  (Excel-Export nicht geprüft: Bibliothek fehlt.)");
    const ics = await laden((() => { ctrl.exportEinsatzIcs(Number(TM_DEMO.db.EinsaetzeTM[TM_DEMO.db.EinsaetzeTM.length - 1].id)); })).catch((e) => ({ fehler: String(e) }));
    ok("M15 Kalender-Export eines Einsatzes ist eine gültige .ics-Datei", ics && !ics.fehler && /\.ics$/.test(ics.name) && /BEGIN:VCALENDAR[\s\S]*BEGIN:VEVENT[\s\S]*SUMMARY:[\s\S]*END:VCALENDAR/.test(ics.inhalt.toString()), ics && (ics.fehler || ics.inhalt.toString().slice(0, 200)));

    // Löschen: Abrechnung, Einsatz, Aufwand, Projekt mit allem, was dazugehört
    await p.evaluate((i) => ctrl.deleteAbrechnung(i), aidN); await ruhe(p); await p.waitForTimeout(300);
    gleich("M16 Abrechnung gelöscht: Einsatz und Aufwand sind wieder offen", [await feld(p, "AbrechnungenTM", aidN), (await feld(p, "EinsaetzeTM", eidN)).AbrechnungLookupID0LookupId || "", await p.evaluate((i) => state.enriched.konzeption.find((k) => k.id === i).abrechnungLookupId || 0, kidN)], [null, "", 0]);
    await p.evaluate((i) => ctrl.openProjekt(i), pidN); await p.evaluate(() => TMX.pdSet ? TMX.pdSet("planauf") : null); await p.waitForTimeout(100);
    await p.evaluate((i) => { TM_DEMO.db.ProjektaufgabenTM.push({ id: "9500", fields: { id: "9500", Title: "Pendenz des Prüfprojekts", ProjektId: i, Status: "offen" } }); TM_DEMO.db.PlanElementeTM.push({ id: "9501", fields: { id: "9501", Title: "Schritt des Prüfprojekts", ProjektId: i, Art: "Gate", Spur: "Transfer" } }); }, pidN);
    await p.evaluate(() => ctrl.refresh()); await p.waitForTimeout(150);
    await p.evaluate((i) => ctrl._deleteProjektConfirmed(i), pidN); await ruhe(p); await p.waitForTimeout(400);
    gleich("M17 Projekt gelöscht: Einsatz, Aufwand, Pendenz und Planschritt gehen mit", [await feld(p, "ProjekteTM", pidN), await feld(p, "EinsaetzeTM", eidN), await feld(p, "KonzeptionTM", kidN), await feld(p, "ProjektaufgabenTM", 9500), await feld(p, "PlanElementeTM", 9501)], [null, null, null, null, null]);
    gleich("M18 die Anzahl Projekte, Einsätze und Aufwände ist wieder wie am Anfang", [await anzahl(p, "ProjekteTM"), await anzahl(p, "EinsaetzeTM"), await anzahl(p, "KonzeptionTM")], [nP, nE, nK]);
    gleich("M19 keine Fehler in der Konsole", p.fehler, []);
    await p.close();
  }

  // ═══ H. Go-Live-Probe ═════════════════════════════════════════════════
  // In einer Kopie des Repositorys: Go-Live einspielen, die produktive Fassung im Browser prüfen, Go-Live zurücknehmen.
  console.log("H. Go-Live-Probe (in einer Kopie)");
  {
    const os = require("os"), { execFileSync } = require("child_process");
    const kopie = fs.mkdtempSync(path.join(os.tmpdir(), "tm-golive-"));
    fs.cpSync(ROOT, kopie, { recursive: true, filter: (f) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(f) });
    const lies = (dir, f) => fs.readFileSync(path.join(dir, f)), bau = (...a) => execFileSync("python3", [path.join(kopie, "tools", "build_pilot.py"), ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const baum = (dir) => { const o = []; const geh = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const f = path.join(d, e.name); if (e.isDirectory()) geh(f); else o.push(path.relative(dir, f) + ":" + require("crypto").createHash("sha1").update(fs.readFileSync(f)).digest("hex")); }); geh(dir); return o.sort(); };
    const vorher = baum(kopie);
    bau("--golive");
    ok("H1 die bestehende App liegt unverändert in basis/", ["index.html", "app.js", "app.css"].every((f) => lies(path.join(kopie, "basis"), f).equals(lies(ROOT, f))));
    ok("H2 die produktive Fassung im Hauptordner erlaubt das Speichern und nutzt die bisherige Adresse", /nurLesen: false/.test(String(lies(kopie, "tm/config.js"))) && /redirectUri: "https:\/\/markusbaechler\.github\.io\/bbzTailormade\/"/.test(String(lies(kopie, "tm/config.js"))));
    ok("H3 Service Worker, Symbole und Titel bleiben die der bestehenden App", /register\('\/bbzTailormade\/service-worker\.js'\)/.test(String(lies(kopie, "index.html"))) && /<title>TM-App · bbz st\.gallen<\/title>/.test(String(lies(kopie, "index.html"))));
    ok("H4 die Einstellung des Pilots bleibt beim Go-Live, wie sie ist", lies(kopie, "pilot/tm/config.js").equals(lies(ROOT, "pilot/tm/config.js")));
    const nachGolive = baum(kopie); bau();
    gleich("H5 ein erneuter Bau nach dem Go-Live ändert nichts", baum(kopie).filter((x, i) => x !== nachGolive[i]), []);
    let abbruch = ""; try { bau("--golive"); } catch (e) { abbruch = String(e.stdout || "") + String(e.stderr || ""); }
    ok("H6 ein zweiter Go-Live wird abgewiesen", /besteht schon/.test(abbruch));
    // Die produktive Fassung im Browser, Microsoft durch den Ersatz vertreten
    const sLive = await server(kopie), pl = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    pl.fehler = []; pl.on("pageerror", (e) => pl.fehler.push(e.message)); pl.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|fetching the script/.test(m.text())) pl.fehler.push(m.text()); });
    await pl.route(/unpkg\.com|cdn\.sheetjs\.com|cdnjs\.cloudflare\.com/, (r) => r.abort());
    await pl.addInitScript({ content: String(lies(ROOT, "tests/ersatz/daten.js")) + ";" + String(lies(ROOT, "tests/ersatz/sharepoint.js")) });
    await pl.goto("http://127.0.0.1:" + sLive.address().port + "/index.html");
    await pl.waitForFunction(() => window.TMX && TMX.bereit, null, { timeout: 15000 }); await pl.waitForTimeout(200);
    gleich("H7 produktive Fassung startet: Übersicht, alle Teile an, keine Schreibsperre, kein Pilot-Hinweis",
      await pl.evaluate(() => [state.filters.route, TMX.stand.filter((s) => !s.an).length, TM_SCHUTZ.aktiv, TM_CONFIG.modus, !!document.querySelector(".tmx-pill")]), ["uebersicht", 0, false, "produktiv", false]);
    const nA = await anzahl(pl, "CRMTasks"); await pl.evaluate(() => TMX.aufgOpen({ kontaktId: 201 })); await pl.fill("#tmx-au-titel", "Go-Live-Probe"); await speichern(pl);
    gleich("H8 Speichern funktioniert in der produktiven Fassung", [await anzahl(pl, "CRMTasks"), (await letzter(pl, "CRMTasks")).Title], [nA + 1, "Go-Live-Probe"]);
    for (const r of ["firmen", "projekte", "planen", "abrechnen", "einsaetze", "konzeption", "auswertung"]) { await pl.evaluate((x) => ctrl.navigate(x), r); await pl.waitForTimeout(120); }
    gleich("H9 alle Bereiche öffnen ohne Fehler", pl.fehler, []);
    await pl.close(); sLive.close();
    bau("--zurueck");
    gleich("H10 «--zurueck» stellt jeden einzelnen Stand wieder her", baum(kopie).filter((x) => !vorher.includes(x)).concat(vorher.filter((x) => !baum(kopie).includes(x))), []);
    fs.rmSync(kopie, { recursive: true, force: true });
  }

  await browser.close(); sDemo.close(); sRoot.close();
  console.log("\n" + gut + " Prüfungen bestanden, " + schlecht.length + " nicht bestanden.");
  if (schlecht.length) { schlecht.forEach((s) => console.log("  ✗ " + s)); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
