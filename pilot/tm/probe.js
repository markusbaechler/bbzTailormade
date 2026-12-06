// TM-Erweiterung, Teil 12: Speicherprobe.
// Prüft gegen den echten SharePoint, ob jede Art von Speichern so ankommt, wie die App es annimmt:
// anlegen in zwei Schritten, Bezüge, Datum, Ja/Nein, Zahl, Auswahl, Felder leeren, Referent zuteilen und entfernen.
// Die Probe legt eigene Einträge mit dem Titel «ZZ-TM-Probe …» an, liest sie zurück und löscht sie am Schluss wieder.
// Bestehende Einträge werden weder gelesen noch geändert.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, L = X.L, FN = window.tmF, C = X.cfg;
const tag = (v) => (v ? h.toDateInput(v) : "");

X.probeLauf = async () => {
  const marke = "ZZ-TM-Probe " + new Date().toISOString().slice(0, 16).replace("T", " "), res = [], angelegt = [], E = L.einsaetze;
  const hat = (k, n) => X.hat(k, n), wahl = (k, n) => ((X.choices[k] || {})[n] || [])[0] || "";
  const schritt = async (name, fn) => { try { res.push({ name, ok: true, detail: (await fn()) || "" }); return true; } catch (e) { res.push({ name, ok: false, detail: (e && e.message) || String(e) }); return false; } };
  const aus = (name, grund) => { res.push({ name, ok: null, detail: grund }); };
  const soll = (was, ist, erw) => { const a = ist == null ? "" : String(ist), b = erw == null ? "" : String(erw); if (a !== b) throw new Error(was + ": gelesen «" + a + "», erwartet «" + b + "»"); };
  const nr = (v) => Number(v) || 0;
  // Auch ein Eintrag, dessen zweiter Schritt scheitert, wird vermerkt und am Schluss gelöscht
  const neu = async (list, lookups, f) => { const m = {}; try { return await X.api.create(list, marke, lookups, f, m); } finally { if (m.id) angelegt.push([list, m.id]); } };
  const lies = (list, id) => X.api.item(list, id);
  let fid, kid, pid, eid;

  await schritt("Firma anlegen und zurücklesen", async () => { const f = { Ort: "Probe" }; if (hat("firms", "Kategorie") && wahl("firms", "Kategorie")) f.Kategorie = wahl("firms", "Kategorie"); if (hat("firms", "VIP")) f.VIP = false;
    fid = await neu(L.firms, null, f); const r = await lies(L.firms, fid); soll("Titel", r.Title, marke); soll("Ort", r.Ort, "Probe"); if (f.Kategorie) soll("Kategorie", r.Kategorie, f.Kategorie); });
  if (fid) await schritt("Firma: Textfeld und Auswahl leeren", async () => { const f = { Ort: null }; if (hat("firms", "Klassifizierung")) f.Klassifizierung = "";
    await X.api.patch(L.firms, fid, f); const r = await lies(L.firms, fid); soll("Ort", r.Ort, ""); if ("Klassifizierung" in f) soll("Klassifizierung", r.Klassifizierung, ""); });

  if (fid) await schritt("Kontakt anlegen, der Firma zugeordnet", async () => { const f = { Vorname: "Probe" }; if (hat("contacts", "Geburtstag")) f.Geburtstag = U.sp("2000-01-15"); if (hat("contacts", "Archiviert")) f.Archiviert = false; if (hat("contacts", "Anrede")) f.Anrede = "";
    kid = await neu(L.contacts, { FirmaLookupId: fid }, f); const r = await lies(L.contacts, kid); soll("Bezug zur Firma", nr(r.FirmaLookupId), fid); soll("Vorname", r.Vorname, "Probe"); if (f.Geburtstag) soll("Geburtstag", tag(r.Geburtstag), "2000-01-15"); });
  if (kid && hat("contacts", "SGF") && wahl("contacts", "SGF")) await schritt("Kontakt: Mehrfachauswahl setzen und leeren", async () => { const w = wahl("contacts", "SGF");
    await X.api.patch(L.contacts, kid, { "SGF@odata.type": "Collection(Edm.String)", SGF: [w] }); soll("SGF", ((await lies(L.contacts, kid)).SGF || []).join(","), w);
    await X.api.patch(L.contacts, kid, { "SGF@odata.type": "Collection(Edm.String)", SGF: [] }); soll("SGF geleert", ((await lies(L.contacts, kid)).SGF || []).join(","), ""); });
  else if (kid) aus("Kontakt: Mehrfachauswahl setzen und leeren", "Feld SGF nicht vorhanden");

  if (kid) await schritt("Aktivität anlegen, dem Kontakt zugeordnet", async () => { const f = { Datum: U.sp("2000-01-15"), Notizen: "Probe" }; if (hat("history", "Projektbezug")) f.Projektbezug = true; if (hat("history", "Kontaktart") && wahl("history", "Kontaktart")) f.Kontaktart = wahl("history", "Kontaktart");
    if (X.feat.notizProjekte) f.TMProjektIds = ";999999;";
    const id = await neu(L.history, { NachnameLookupId: kid }, f), r = await lies(L.history, id); soll("Bezug zum Kontakt", nr(r.NachnameLookupId), kid); soll("Datum", tag(r.Datum), "2000-01-15"); soll("Notiz", r.Notizen, "Probe");
    if (f.Projektbezug) soll("Projektbezug", U.ja(r.Projektbezug), true);
    if (X.feat.notizProjekte) { soll("Projekte", r.TMProjektIds, ";999999;"); await X.api.patch(L.history, id, { TMProjektIds: null }); soll("Projekte geleert", (await lies(L.history, id)).TMProjektIds, ""); } });

  if (kid) await schritt("Aufgabe beim Kunden anlegen, ändern, Termin leeren", async () => { const f = {}; if (hat("tasks", "Deadline")) f.Deadline = U.sp("2000-01-15"); if (hat("tasks", "Status") && wahl("tasks", "Status")) f.Status = wahl("tasks", "Status");
    const id = await neu(L.tasks, { NameLookupId: kid }, f), r = await lies(L.tasks, id); soll("Bezug zum Kontakt", nr(r.NameLookupId), kid); if (f.Deadline) soll("Termin", tag(r.Deadline), "2000-01-15"); if (f.Status) soll("Status", r.Status, f.Status);
    if (f.Deadline) { await X.api.patch(L.tasks, id, { Deadline: null }); soll("Termin geleert", tag((await lies(L.tasks, id)).Deadline), ""); }
    if (f.Status) await X.api.patchGeprueft(L.tasks, id, { Status: f.Status }, { Status: f.Status }); });

  if (X.feat.aufgaben) await schritt("Pendenz anlegen, erledigen, wieder öffnen", async () => {
    const id = await neu(L.aufgaben, null, { ProjektId: 999999, ZustaendigId: kid || null, Status: "offen", FaelligAm: U.sp("2000-01-15") }); let r = await lies(L.aufgaben, id);
    soll("Projekt", nr(r.ProjektId), 999999); soll("Status", String(r.Status || "").toLowerCase(), "offen"); soll("Fällig am", tag(r.FaelligAm), "2000-01-15");
    await X.api.patchGeprueft(L.aufgaben, id, { Status: r.Status }, { Status: "erledigt", ErledigtAm: U.sp("2000-01-16"), ErledigtVon: "Probe" }); r = await lies(L.aufgaben, id);
    soll("Status", String(r.Status || "").toLowerCase(), "erledigt"); soll("Erledigt am", tag(r.ErledigtAm), "2000-01-16"); soll("Erledigt von", r.ErledigtVon, "Probe");
    await X.api.patch(L.aufgaben, id, { Status: "offen", ErledigtAm: null, ErledigtVon: null, ZustaendigId: null }); r = await lies(L.aufgaben, id); soll("Erledigt am geleert", tag(r.ErledigtAm), ""); soll("Zuständig geleert", nr(r.ZustaendigId), 0); });
  else aus("Pendenz anlegen, erledigen, wieder öffnen", "Teil «Pendenzen je Projekt» ist nicht eingeschaltet");

  if (X.feat.plan) await schritt("Planschritt anlegen, ändern, Ende leeren", async () => {
    const id = await neu(L.plan, null, { ProjektId: 999999, Art: "Arbeitspaket", Spur: "Auftragsklärung", Beginn: U.sp("2000-01-15"), Ende: U.sp("2000-01-20"), VerantwortlichId: kid || null, WartetAufText: "Probe", VorlageSchluessel: "probe" }); let r = await lies(L.plan, id);
    soll("Art", r.Art, "Arbeitspaket"); soll("Spur", r.Spur, "Auftragsklärung"); soll("Beginn", tag(r.Beginn), "2000-01-15"); soll("Ende", tag(r.Ende), "2000-01-20"); soll("Warten auf", r.WartetAufText, "Probe");
    await X.api.patch(L.plan, id, { Art: "Gate", Spur: "Präsenz", Ende: null, AbgeschlossenAm: U.sp("2000-01-16") }); r = await lies(L.plan, id); soll("Art", r.Art, "Gate"); soll("Spur", r.Spur, "Präsenz"); soll("Ende geleert", tag(r.Ende), ""); soll("Abgeschlossen am", tag(r.AbgeschlossenAm), "2000-01-16"); });
  else aus("Planschritt anlegen, ändern, Ende leeren", "Teil «Projektplan» ist nicht eingeschaltet");

  await schritt("Projekt anlegen" + (fid ? ", der Firma zugeordnet" : ""), async () => { pid = await neu(L.projekte, null, {});
    if (fid) { await X.api.lookup(L.projekte, pid, { [FN.firma_w]: fid }); soll("Bezug zur Firma", nr((await lies(L.projekte, pid))[FN.firma_r]), fid); } });
  if (pid && X.feat.richtwert) await schritt("Projekt: Kurstage speichern, null und leer unterscheiden", async () => {
    await X.api.patch(L.projekte, pid, { KurstageNeuTM: 2.5, KurstageUpdateTM: 0 }); let r = await lies(L.projekte, pid); soll("Kurstage neu", Number(r.KurstageNeuTM), 2.5); soll("Kurstage aktualisiert", r.KurstageUpdateTM == null ? "leer" : Number(r.KurstageUpdateTM), 0);
    await X.api.patch(L.projekte, pid, { KurstageNeuTM: null }); r = await lies(L.projekte, pid); soll("Kurstage neu geleert", r.KurstageNeuTM == null ? "" : r.KurstageNeuTM, ""); });
  else if (pid) aus("Projekt: Kurstage speichern, null und leer unterscheiden", "Teil «Richtwert Konzeption» ist nicht eingeschaltet");

  if (pid) await schritt("Einsatz anlegen, dem Projekt zugeordnet", async () => { eid = await neu(E, null, { Datum: U.sp("2000-01-15") });
    await X.api.lookup(E, eid, { [FN.projekt_w]: pid }); const r = await lies(E, eid); soll("Bezug zum Projekt", nr(r[FN.projekt_r]), pid); soll("Datum", tag(r.Datum), "2000-01-15"); soll("Referent", nr(r[FN.person_r]), 0); });
  if (eid && X.feat.zeiten) await schritt("Einsatz: Uhrzeit speichern und entfernen", async () => {
    await X.api.patchGeprueft(E, eid, { BeginnTM: "" }, { BeginnTM: "08:30", EndeTM: "12:00" }); let r = await lies(E, eid); soll("Beginn", r.BeginnTM, "08:30"); soll("Ende", r.EndeTM, "12:00");
    await X.api.patch(E, eid, { BeginnTM: null, EndeTM: null }); r = await lies(E, eid); soll("Beginn entfernt", r.BeginnTM, ""); });
  else if (eid) aus("Einsatz: Uhrzeit speichern und entfernen", "Teil «Uhrzeiten im Kalender» ist nicht eingeschaltet");
  if (eid && X.feat.zusagen) await schritt("Einsatz: Zusage bestätigen und zurücknehmen", async () => {
    await X.api.patchGeprueft(E, eid, { ZusageLeadTM: false }, { ZusageLeadTM: true }); soll("Zusage", U.ja((await lies(E, eid)).ZusageLeadTM), true);
    await X.api.patchGeprueft(E, eid, { ZusageLeadTM: true }, { ZusageLeadTM: false }); soll("Zusage zurück", U.ja((await lies(E, eid)).ZusageLeadTM), false); });
  else if (eid) aus("Einsatz: Zusage bestätigen und zurücknehmen", "Teil «Zusagen der Referenten» ist nicht eingeschaltet");
  if (eid && kid) { const zu = await schritt("Einsatz: Referent zuteilen", async () => { await X.api.pruefe(E, eid, { [FN.person_r]: "" }); await X.api.lookup(E, eid, { [FN.person_w]: kid }); soll("Referent", nr((await lies(E, eid))[FN.person_r]), kid); });
    if (zu && X.feat.leadOffen) await schritt("Einsatz: Referent wieder entfernen", async () => { await X.api.lookup(E, eid, { [FN.person_w]: 0 }); soll("Referent", nr((await lies(E, eid))[FN.person_r]), 0); });
    else if (zu) aus("Einsatz: Referent wieder entfernen", "Der Lead ist in SharePoint ein Pflichtfeld"); }
  if (eid) await schritt("Gleichzeitiges Bearbeiten wird erkannt", async () => { let erkannt = false;
    try { await X.api.pruefe(E, eid, { Datum: "1999-01-01T12:00:00Z" }); } catch (e) { erkannt = true; } if (!erkannt) throw new Error("Eine fremde Änderung wurde nicht bemerkt"); });

  // Aufräumen: in umgekehrter Reihenfolge löschen und nachprüfen, dass nichts zurückbleibt
  const reste = [];
  for (const [list, id] of angelegt.slice().reverse()) { try { await X.api.del(list, id); } catch (e) { reste.push(list + " Nr. " + id + " (" + (e.message || e) + ")"); continue; }
    let da = true; try { await lies(list, id); } catch (e) { da = false; } if (da) reste.push(list + " Nr. " + id + " (noch vorhanden)"); }
  res.push(reste.length ? { name: "Testeinträge wieder löschen", ok: false, detail: "Bitte von Hand löschen, Titel «" + marke + "»: " + reste.join(", ") } : { name: "Testeinträge wieder löschen", ok: true, detail: angelegt.length + " Einträge angelegt und gelöscht" });
  return { marke, res, gut: res.filter((r) => r.ok === true).length, schlecht: res.filter((r) => r.ok === false).length, aus: res.filter((r) => r.ok === null).length };
};

const text = (e) => ["Speicherprobe TM-App, " + e.marke, e.gut + " bestanden, " + e.schlecht + " nicht bestanden, " + e.aus + " ausgelassen"].concat(e.res.map((r) => (r.ok === true ? "OK    " : r.ok === false ? "FEHLER" : "AUS   ") + " " + r.name + (r.detail ? " · " + r.detail : ""))).join("\n");
const kopf = (sub) => '<div class="tmx-modal" role="dialog" aria-modal="true" aria-label="Speicherprobe"><div class="tmx-modal-h"><div><b>Speicherprobe</b><small>' + sub + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>';
const zeigen = (e) => { X.probeErgebnis = e;
  X.modal(kopf(e.schlecht ? e.schlecht + " von " + (e.gut + e.schlecht) + " Schritten nicht bestanden" : "Alle " + e.gut + " Schritte bestanden") + '<div class="tmx-modal-b"><div class="tmx-standlist">' +
    e.res.map((r) => '<div class="tmx-stand"><div><b>' + esc(r.name) + "</b>" + (r.detail ? "<small>" + esc(r.detail) + "</small>" : "") + "</div>" +
      (r.ok === true ? '<span class="tmx-z ok">bestanden</span>' : r.ok === false ? '<span class="tmx-z red">Fehler</span>' : '<span class="tmx-z gray">ausgelassen</span>') + "</div>").join("") + "</div>" +
    (e.schlecht ? '<div class="tmx-hint" style="padding:12px 0 0">Bitte das Ergebnis kopieren und an Claude Code weitergeben. Vor dem Go-Live muss jeder Schritt bestehen.</div>' : "") + "</div>" +
    '<div class="tmx-modal-f"><button class="tmx-btn" style="margin-right:auto" onclick="TMX.probeKopie()">Ergebnis kopieren</button><button class="tmx-btn pri" onclick="TMX.close()">Schliessen</button></div></div>'); };
X.probeKopie = async () => { try { await navigator.clipboard.writeText(text(X.probeErgebnis)); X.msg("Ergebnis in die Zwischenablage kopiert."); } catch (e) { window.prompt("Ergebnis kopieren:", text(X.probeErgebnis)); } };
X.probeText = () => (X.probeErgebnis ? text(X.probeErgebnis) : "");

X.probeOpen = () => {
  if (C.nurLesen) return X.modal(kopf("Zurzeit nicht möglich") + '<div class="tmx-modal-b"><p class="tmx-bem">Die Speicherprobe schreibt Testeinträge in SharePoint. In dieser Fassung ist das Speichern gesperrt.</p></div><div class="tmx-modal-f"><button class="tmx-btn pri" onclick="TMX.close()">Schliessen</button></div></div>');
  X.modal(kopf("Prüft das Speichern gegen SharePoint") + '<div class="tmx-modal-b"><p class="tmx-bem">Die Probe legt in jeder Liste einen Testeintrag mit dem Titel «ZZ-TM-Probe …» an, liest ihn zurück und löscht ihn wieder. Bestehende Einträge werden nicht verändert. Dauer: etwa eine Minute.</p>' +
    '<p class="tmx-bem">Während der Probe sind die Testeinträge auch in der CRM-App sichtbar. Gelöschte Einträge liegen danach im Papierkorb von SharePoint.</p><div id="tmx-probe-lauf"></div></div>' +
    '<div class="tmx-modal-f"><button class="tmx-btn" onclick="TMX.close()">Abbrechen</button><button class="tmx-btn pri" id="tmx-probe-ok" onclick="TMX.probeStart()">Probe starten</button></div></div>'); };
X.probeStart = async () => { if (X.laeuft) return; X.laeuft = true;
  const b = document.getElementById("tmx-probe-ok"), l = document.getElementById("tmx-probe-lauf"); if (b) { b.disabled = true; b.textContent = "Probe läuft…"; } if (l) l.innerHTML = '<div class="tmx-hint" style="padding:0">Bitte das Fenster offen lassen, bis das Ergebnis erscheint.</div>';
  let e; try { e = await X.probeLauf(); } catch (err) { e = { marke: "", res: [{ name: "Speicherprobe", ok: false, detail: err.message || String(err) }], gut: 0, schlecht: 1, aus: 0 }; } finally { X.laeuft = false; }
  try { await ctrl.refresh(); } catch (err) { console.error("[TMX]", err); }
  zeigen(e); };
})();
