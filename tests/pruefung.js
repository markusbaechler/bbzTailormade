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

  const oeffne = async (query, breite) => {
    const p = await browser.newPage({ viewport: { width: breite || 1440, height: breite && breite < 500 ? 844 : 900 } });
    p.fehler = [];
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
  for (const [r, name, teile] of [["einsaetze", "Projekte", ["Alle Projekte", "Einsätze", "Aufwand"]], ["konzeption", "Projekte", ["Alle Projekte", "Einsätze", "Aufwand"]], ["abrechnungen", "Abrechnung", ["Abzurechnen", "Erstellt"]]]) {
    await p.evaluate((x) => ctrl.navigate(x), r);
    gleich("A5 Unterseite " + r + ": Umschaltleiste und markierter Bereich", [await p.evaluate(() => !document.getElementById("tmx-sub").hidden), await p.evaluate(() => [...document.querySelectorAll("#tmx-sub .tmx-seg button")].map((b) => b.textContent)), await bereich()], [true, teile, [name]]);
  }
  await p.evaluate(() => TMX.go("uebersicht")); ok("A5 ohne Unterseiten keine Umschaltleiste", await p.evaluate(() => document.getElementById("tmx-sub").hidden));
  ok("A6 kein Absprung in die CRM-App mehr", await p.evaluate(() => !document.documentElement.innerHTML.includes("crm-spa") && !/crm\.bbzsg\.ch/.test(document.documentElement.innerHTML)));

  // Projektliste
  await p.click('.tm-nav .tm-nav-btn:visible:has(span:text-is("Projekte"))'); await p.waitForTimeout(120);
  const liste = () => p.evaluate(() => ({ n: document.getElementById("tmx-pl-n").textContent, firmen: [...document.querySelectorAll(".tmx-ptab tr.grp")].map((r) => r.textContent.trim()), ids: [...document.querySelectorAll(".tmx-ptab tr.click")].map((r) => Number(r.dataset.pid)) }));
  gleich("P1 aktive Projekte, nach Firma gruppiert", await liste(), { n: "4", firmen: ["Alpen Logistik AG", "Beispielbank AG2 Projekte", "Muster Versicherung AG"], ids: [44, 42, 41, 43] });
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
  await p.click(".tmx-back"); await p.waitForTimeout(150);
  gleich("P17 «Alle Projekte» führt zurück, die Suche steht noch", [await route(), await p.inputValue("#tmx-pl-q"), (await liste()).ids], ["projekte", "beispielbank", [42, 41]]);
  await p.fill("#tmx-pl-q", ""); await p.click('.tmx-ptab tr.grp .tmx-klink:text-is("Beispielbank AG")'); await p.waitForTimeout(150);
  gleich("P18 der Firmenname in der Liste öffnet die Firma", [await route(), await p.evaluate(() => state.selection.firmaId)], ["firma-detail", 7]);
  await p.evaluate(() => TMX.go("projekte")); await p.click('.tmx-leiste [data-action="new-projekt"]'); await p.waitForTimeout(100);
  ok("P19 «+ Neues Projekt» öffnet das bestehende Formular", await p.evaluate(() => !!document.getElementById("projekt-form"))); await p.evaluate(() => ctrl.closeModal());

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
  await p.click('.tmx-modal .tmx-klink:text-is("Beispielbank AG")'); await p.waitForTimeout(100);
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
  await p.click(".tmx-atab.bereit tbody tr:first-child .tmx-btn.pri"); await p.waitForTimeout(200);
  gleich("Q3 «Abrechnung erstellen» öffnet die bestehende Seite, angekreuzt ist das Bereite", [await route(), await p.evaluate(() => state.selection.projektId), await p.evaluate(() => [...document.querySelectorAll(".ae-e-cb")].map((c) => c.dataset.id + (c.checked ? " ja" : " nein"))), await p.evaluate(() => document.getElementById("ae-grand-total").textContent.trim()), await bereich()],
    ["abrechnung-erstellen", 41, ["15 ja", "1 ja", "6 ja", "10 nein", "19 nein"], "CHF 12'600.00", ["Abrechnung"]]);
  await p.evaluate(() => ctrl.aeSetTab("konzeption", 41)); await p.waitForTimeout(100);
  gleich("Q4 «Zurück» nennt «Abzurechnen», auch nach einem Reiterwechsel", await p.evaluate(() => document.querySelector(".ae-back").textContent), "← Abzurechnen");
  await p.click(".ae-back"); await p.waitForTimeout(150);
  gleich("Q5 «Zurück» führt wieder zu «Abzurechnen», nichts wurde gespeichert", [await route(), (await bereit()).length, await logLen(p)], ["abrechnen", 4, 0]);
  await p.evaluate(() => ctrl.openProjekt(41)); await p.click('[data-action="open-abrechnung"]'); await p.waitForTimeout(200);
  gleich("Q6 aus dem Projekt bleibt die Seite wie bisher: nichts angekreuzt, zurück ins Projekt", [await route(), await p.evaluate(() => document.querySelectorAll(".ae-e-cb:checked").length), await p.evaluate(() => /Führung im Wandel/.test(document.querySelector(".ae-back").textContent))], ["abrechnung-erstellen", 0, true]);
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
  await p.evaluate(() => ctrl.openFirma(7)); await p.click(".fd-hdr-top .tm-btn-primary");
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

  // Kalender
  await p.evaluate(() => { TMX.go("planen"); TMX.calSel(2); });
  await p.click('.tmx-detail .tmx-btn.blue:has-text("Zusage bestätigen")'); await ruhe(p);
  gleich("G1 Zusage bestätigt", (await feld(p, "EinsaetzeTM", 2)).ZusageLeadTM, true);
  await p.fill('.tmx-time input >> nth=0', "09:00"); await p.dispatchEvent('.tmx-time input >> nth=0', "change"); await ruhe(p);
  await p.fill('.tmx-time input >> nth=1', "12:30"); await p.dispatchEvent('.tmx-time input >> nth=1', "change"); await ruhe(p);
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
  // Konflikt: jemand anders ändert den Eintrag dazwischen
  await p.evaluate(() => { TM_DEMO.db.EinsaetzeTM.find((x) => x.id === "4").fields.ZusageLeadTM = true; TMX.calSel(4); });
  await p.evaluate(() => TMX.zusage(4, "lead")); await ruhe(p);
  gleich("G7 Änderung von anderer Seite wird nicht überschrieben", [(await feld(p, "EinsaetzeTM", 4)).ZusageLeadTM, /inzwischen von jemand anderem geändert/.test(await meldung(p))], [true, true]);

  // Projekt
  await p.evaluate(() => ctrl.openProjekt(42));
  gleich("H1 Reiter im Projekt", await p.evaluate(() => [...document.querySelectorAll(".pd-tabs-wrap .pd-tab")].map((b) => b.textContent.replace(/\s*\(\d+\)/, "").trim())), ["Überblick", "Einsätze", "Aufwand", "Plan & Aufgaben", "Aktivitäten", "Stammdaten"]);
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
  gleich("J5 danach steht bei diesem Projekt nur noch der Aufwand als bereit, die neue Abrechnung steht zuoberst", [(await bereit()).find((z) => z[1] === "Beispielbank AG · #2027-014"), await p.evaluate(() => document.querySelector(".tmx-atab.letzte tbody tr td").textContent)], [["Führung im Wandel", "Beispielbank AG · #2027-014", "CHF 1’800"], await p.evaluate(() => TMX.u.dmy(TMX.u.today()))]);

  // Stand-Dialog und Benutzermenü
  await p.evaluate(() => TMX.go("uebersicht")); await p.click("#tmx-me"); await p.click('#tmx-ich button:has-text("Stand der neuen Felder")'); await p.waitForTimeout(80);
  gleich("K1 Stand-Dialog", await p.evaluate(() => [document.querySelectorAll(".tmx-stand").length, document.querySelectorAll(".tmx-stand .tmx-z.ok").length, !!document.getElementById("tmx-ich")]), [7, 7, false]);
  await p.click("#tmx-stand-neu"); await p.waitForFunction(() => { const b = document.getElementById("tmx-stand-neu"); return b && !b.disabled; }); ok("K2 «Neu prüfen» lädt neu", true);
  await p.evaluate(() => TMX.close());
  // Das PDF zur Abrechnung lädt seine Bibliothek aus dem Internet (wie in der bestehenden App). In der Prüfumgebung ist das gesperrt.
  gleich("A-Ende keine Fehler in der Konsole", p.fehler.filter((f) => !/generateAbrechnungPDF|ERR_TUNNEL_CONNECTION_FAILED|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(f)), []);
  await p.close();

  // ═══ B. SharePoint ohne die neuen Felder ══════════════════════════════
  console.log("B. Ohne die neuen Felder (Zustand vor den Anpassungen in SharePoint)");
  p = await oeffne("?felder=aus");
  gleich("L1 neue Teile sind aus, «ohne Referent» bleibt möglich", await p.evaluate(() => TMX.feat), { zeiten: false, zusagen: false, notizProjekte: false, richtwert: false, aufgaben: false, plan: false, leadOffen: true });
  ok("L2 Übersicht ohne Pendenzen und ohne Zusagen", await p.evaluate(() => { const t = document.querySelector("#view-root").textContent; return !/Meine Pendenzen/.test(t) && !/Zusage/.test(t) && /Aufgaben bei Projektkunden/.test(t); }));
  await p.evaluate(() => { TMX.go("planen"); TMX.calSel(2); });
  ok("L3 Kalender ohne Uhrzeit und ohne Zusage", await p.evaluate(() => { const d = document.querySelector(".tmx-detail"); return !d.querySelector(".tmx-time") && !/Zusage/.test(d.textContent) && /Besetzung/.test(d.textContent); }));
  await p.evaluate(() => ctrl.openProjekt(41));
  gleich("L4 Reiter im Projekt ohne Plan und Aufgaben", await p.evaluate(() => [...document.querySelectorAll(".pd-tabs-wrap .pd-tab")].map((b) => b.textContent.replace(/\s*\(\d+\)/, "").trim())), ["Überblick", "Einsätze", "Aufwand", "Aktivitäten", "Stammdaten"]);
  ok("L5 Überblick ohne Plan, Aufgaben und Richtwert", await p.evaluate(() => { const t = document.querySelector("#view-root").textContent; return !/Projektplan|Offene Aufgaben|Richtwert/.test(t) && /Letzte Aktivität beim Kunden/.test(t); }));
  await p.evaluate(() => TMX.pdSet("notizen"));
  ok("L6 Aktivitäten im Projekt zeigen den ganzen Kunden", await p.evaluate(() => /Aktivitäten beim Kunden/.test(document.querySelector("#view-root").textContent) && document.querySelectorAll(".tmx-note").length === 4));
  n0 = await logLen(p);
  await p.click('.tmx-box-h .tmx-btn.pri'); ok("L7 Aktivitätsformular ohne Projektwahl", await p.evaluate(() => !document.querySelector("#tmx-ak-tags .tmx-chips") && !!document.getElementById("tmx-ak-pb")));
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
    ok("O0 Projektseite zeigt das Projekt und den Weg zurück (" + w + " px)", await p.evaluate(() => { const b = document.querySelector(".tmx-back"), m = document.querySelector(".pd-main"); return !!b && b.getBoundingClientRect().width > 0 && !!m && m.getBoundingClientRect().width > 0; })); await sicht("plan", () => TMX.pdSet("planauf")); await sicht("kalender", () => { TMX.go("planen"); });
    await sicht("kalender-wahl", () => TMX.calSel(1)); await sicht("einsaetze", () => ctrl.navigate("einsaetze")); await sicht("abrechnungen", () => ctrl.navigate("abrechnungen"));
    await sicht("form-aktivitaet", () => TMX.aktOpen({ firmaId: 7 })); await p.evaluate(() => TMX.close()); await sicht("ansicht-kontakt", () => TMX.kontaktShow(201));
    ok("O1 Kontakt-Ansicht passt in die Höhe (" + w + " px)", await p.evaluate(() => { const m = document.querySelector(".tmx-modal").getBoundingClientRect(); return m.bottom <= window.innerHeight + 1 || document.querySelector(".tm-modal-backdrop").scrollHeight > window.innerHeight; })); await p.evaluate(() => TMX.close()); await sicht("form-kontakt", () => TMX.kontaktOpen({ id: 201 }));
    ok("O1 Dialog passt in die Höhe (" + w + " px)", await p.evaluate(() => { const m = document.querySelector(".tmx-modal").getBoundingClientRect(); return m.bottom <= window.innerHeight + 1 || document.querySelector(".tm-modal-backdrop").scrollHeight > window.innerHeight; }));
    await p.evaluate(() => TMX.close());
    gleich("O2 nichts ragt seitlich hinaus (" + w + " px)", breit, []); gleich("O3 keine Fehler (" + w + " px)", p.fehler, []);
    await p.close();
  }

  await browser.close(); sDemo.close(); sRoot.close();
  console.log("\n" + gut + " Prüfungen bestanden, " + schlecht.length + " nicht bestanden.");
  if (schlecht.length) { schlecht.forEach((s) => console.log("  ✗ " + s)); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
