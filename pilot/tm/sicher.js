// TM-Erweiterung: Absicherung der bestehenden Formulare und der Abrechnung.
// Die bestehende App meldet an einigen Stellen Erfolg, obwohl ein Teil des Speicherns gescheitert ist, und kann Felder nicht leeren.
// Dieses Modul hängt sich vor und hinter ihre Funktionen. Die bestehende App selbst bleibt unverändert.
(() => {
"use strict";
const X = window.TMX, A = window.tmApi, L = X.L, FN = window.tmF;
const roh = (k, id) => (state.data[k] || []).find((r) => Number(r.id) === Number(id)) || null;
const voll = (v) => v !== undefined && v !== null && v !== "";
const text = (e) => (e && e.message) || "unbekannter Fehler";

// Fehler im offenen Formular zeigen, sonst oben auf der Seite
const imFormular = (msg) => { const f = document.querySelector("#tm-modal-bd form"); if (!f) return X.msg(msg, "error");
  let el = document.getElementById("tmx-sicher-err"); if (!el) { el = document.createElement("div"); el.id = "tmx-sicher-err"; el.className = "tmx-err"; el.setAttribute("role", "alert"); (f.querySelector(".ef-bd") || f).prepend(el); }
  el.textContent = msg; el.scrollIntoView({ block: "nearest" }); };

// ── Klammer um ein Speichern der bestehenden Formulare ─────────────────
// Sie merkt sich, was angelegt wurde und ob ein Schritt gescheitert ist. Scheitert ein Schritt nach dem Anlegen,
// wird der halbe Eintrag entfernt: Ein zweiter Versuch legt sonst ein Doppel an.
let tx = null;
const trifft = (list, id) => tx && tx.id && tx.list === list && tx.id === Number(id);
const post0 = A.post.bind(A), patch0 = A.patch.bind(A), look0 = A.patchLookups.bind(A);
A.post = async (list, title) => { try { const r = await post0(list, title), id = Number(r && (r.id || (r.fields && r.fields.id))); if (tx && id) tx.neu.push([list, id]); return r; } catch (e) { if (tx) tx.fehler = e; throw e; } };
A.patch = async (list, id, f) => { try { if (trifft(list, id) && tx.weg.length) { f = Object.assign({}, f); tx.weg.forEach((k) => delete f[k]); }
    const r = await patch0(list, id, f);
    // Die bestehende App schickt ein geleertes Feld nicht mit. Was vorher gefüllt war und jetzt fehlt, wird hier geleert.
    if (trifft(list, id) && !tx.geleert) { tx.geleert = true; const leer = Object.assign({}, tx.plus); tx.leerbar.forEach((k) => { if (!voll(f[k]) && voll(tx.alt[k])) leer[k] = null; });
      if (Object.keys(leer).length) await X.api.patch(list, id, leer); }
    return r; } catch (e) { if (tx) tx.fehler = e; throw e; } };
A.patchLookups = async (list, id, vals) => { try { const mit = trifft(list, id) && tx.lookPlus; if (mit) { vals = Object.assign({}, vals, tx.lookPlus); tx.lookPlus = null; }
    const r = await look0(list, id, vals);
    // Was am entfernten Bezug hängt (Co-Betrag, Co-Zusage), geht erst weg, wenn SharePoint den Bezug wirklich entfernt hat
    if (mit && Object.keys(tx.nach).length) await X.api.patch(list, id, tx.nach);
    return r; } catch (e) { if (tx) tx.fehler = e; throw e; } };

const klammer = (name, form, vor) => { const f0 = ctrl[name].bind(ctrl);
  ctrl[name] = async function (fd) {
    if (tx) return; // ein zweiter Klick, während noch gespeichert wird
    const t = { neu: [], fehler: null, geleert: false, weg: [], leerbar: [], plus: {}, nach: {}, lookPlus: null, alt: {}, list: null, id: null };
    // Ein Tippfehler in einem Zahlenfeld («2100e») liefert dem Programm ein leeres Feld. Das darf nicht als «geleert» gelten.
    const fo = document.getElementById(form), krumm = fo && [...fo.querySelectorAll('input[type="number"]')].find((i) => i.validity && i.validity.badInput);
    if (krumm) { try { krumm.focus(); } catch (e) { /* nicht sichtbar */ } return imFormular("Bitte eine gültige Zahl eingeben. Im markierten Feld steht etwas anderes als eine Zahl."); }
    const halt = vor(fd, t, fo); if (halt) return imFormular(halt);
    const alt = document.getElementById("tmx-sicher-err"); if (alt) alt.remove();
    tx = t;
    try { return await f0(fd); }
    finally { tx = null;
      if (t.fehler && t.neu.length) { const r = await Promise.allSettled(t.neu.map(([l, i]) => A.deleteItem(l, i))), weg = r.every((x) => x.status === "fulfilled");
        try { await A.loadAll(); } catch (e) { /* die Meldung unten zählt */ }
        imFormular(weg ? "Nicht gespeichert: " + text(t.fehler) + " Es wurde nichts angelegt. Bitte nochmals speichern."
          : "Nicht gespeichert: " + text(t.fehler) + " Ein unvollständiger Eintrag ist zurückgeblieben. Bitte die Liste neu laden und ihn löschen."); } } }; };

// Eine Position, die auf einer Abrechnung steht, bestimmt deren Betrag. Sie bleibt, wie sie ist, bis die Abrechnung gelöscht wird.
const aufAbrechnung = (x) => !!x && x.abrechnung === "abgerechnet" && !!x.abrechnungLookupId && state.enriched.abrechnungen.some((a) => a.id === x.abrechnungLookupId);
const GESPERRT = (was) => was + " steht auf einer Abrechnung. Ändern und Löschen sind erst möglich, wenn die Abrechnung gelöscht ist (Abrechnung › Erstellt).";
// Die Projektauswahl der Formulare kennt keine archivierten Projekte und stellt dann still das erste aktive ein.
// Ein Einsatz oder Aufwand in einem archivierten Projekt bleibt beim Bearbeiten in seinem Projekt.
const bleibImProjekt = (fd, fo, pid) => { const pr = pid && state.enriched.projekte.find((x) => x.id === pid);
  if (pr && pr.archiviert && fo && !fo.querySelector('select[name="projektLookupId"] option[value="' + pid + '"]')) fd.set("projektLookupId", String(pid)); };
const bearbeitet = (fd) => fd.get("mode") === "edit" && Number(fd.get("itemId")) || 0;

klammer("saveEinsatz", "einsatz-form", (fd, t, fo) => { const id = bearbeitet(fd), kat = fd.get("kategorie");
  const mFeld = { "Einsatz (Tag)": ["dauerTage", "Tage"], "Stunde": ["dauerStunden", "Stunden"], "Stück": ["anzahlStueck", "Stück"] }[kat];
  if (mFeld) { const v = h.num(fd.get(mFeld[0])); if (v !== null && v <= 0 && voll(fd.get(mFeld[0]))) return "Die Menge (" + mFeld[1] + ") muss grösser als 0 sein."; }
  if (!id) return;
  if (aufAbrechnung(state.enriched.einsaetze.find((e) => e.id === id))) return GESPERRT("Dieser Einsatz");
  const alt = roh("einsaetze", id); if (!alt) return;
  bleibImProjekt(fd, fo, Number(alt[FN.projekt_r]));
  t.list = L.einsaetze; t.id = id; t.alt = alt; t.leerbar = ["Ort", "Bemerkungen", "BetragFinal"];
  // Das Formular führt die Dauer in Tagen als festen Wert 1. Ein mehrtägiger Einsatz behält seine Dauer.
  if (kat === "Einsatz (Tag)" && alt.Kategorie === kat && Number(alt.DauerTage) > 1) fd.set("dauerTage", String(alt.DauerTage));
  // Co-Referent im Formular entfernt: Person, Betrag und Zusage gehen mit
  if (Number(alt[FN.coPerson_r]) && !h.num(fd.get("coPersonLookupId"))) { t.lookPlus = { [FN.coPerson_w]: 0 }; t.nach = { CoBetragBerechnet: null, CoBetragFinal: null }; if (X.feat.zusagen) t.nach.ZusageCoLeadTM = false; }
  else t.leerbar.push("CoBetragFinal");
  // Ein geänderter Ansatz im Projekt gilt für neue Einsätze. Ein bestehender behält seinen Betrag, solange Kategorie, Menge und Projekt gleich bleiben.
  const menge = { "Einsatz (Tag)": ["DauerTage", "dauerTage"], "Stunde": ["DauerStunden", "dauerStunden"], "Stück": ["AnzahlStueck", "anzahlStueck"] }[kat];
  const gleich = alt.Kategorie === kat && Number(alt[FN.projekt_r]) === Number(fd.get("projektLookupId")) && (!menge || Number(alt[menge[0]] || 0) === Number(h.num(fd.get(menge[1])) || 0));
  if (gleich && Number(alt.BetragBerechnet) > 0) t.weg.push("BetragBerechnet");
  if (gleich && Number(alt.CoBetragBerechnet) > 0 && Number(alt[FN.coPerson_r]) === Number(h.num(fd.get("coPersonLookupId")))) t.weg.push("CoBetragBerechnet"); });

klammer("saveKonzeption", "konzeption-form", (fd, t, fo) => { const id = bearbeitet(fd), std = h.num(fd.get("aufwandStunden"));
  if (std !== null && std < 0) return "Der Aufwand in Stunden muss grösser als 0 sein.";
  if (!id) return;
  if (aufAbrechnung(state.enriched.konzeption.find((k) => k.id === id))) return GESPERRT("Dieser Aufwand");
  const alt = roh("konzeption", id); if (!alt) return;
  bleibImProjekt(fd, fo, Number(alt[FN.konz_projekt_r]));
  t.list = L.konzeption; t.id = id; t.alt = alt; t.leerbar = ["Bemerkungen", "BetragFinal"];
  if (alt.Kategorie === fd.get("kategorie") && Number(alt[FN.konz_projekt_r]) === Number(fd.get("projektLookupId")) && Number(alt.AufwandStunden || 0) === Number(std || 0) && Number(alt.BetragBerechnet) > 0) t.weg.push("BetragBerechnet"); });

const P_ZAHL = ["kmZumKunden", "ansatzEinsatz", "ansatzHalbtag", "ansatzCoEinsatz", "ansatzCoHalbtag", "ansatzStunde", "ansatzStueck", "ansatzPauschale", "ansatzKonzeption", "ansatzAdmin", "ansatzKmSpesen", "konzeptionsrahmenTage"];
klammer("saveProjekt", "projekt-form", (fd, t) => { const id = bearbeitet(fd);
  if (P_ZAHL.some((k) => { const v = h.num(fd.get(k)); return v !== null && v < 0; })) return "Ansätze, Kilometer und Rahmen dürfen nicht negativ sein.";
  if (!id) return; const alt = roh("projekte", id); if (!alt) return;
  // Nur Felder, die das Formular wirklich zeigt, gelten als geleert
  const f = document.getElementById("projekt-form"), da = (k) => !!f && !!f.querySelector('[name="' + k + '"]');
  t.list = L.projekte; t.id = id; t.alt = alt;
  t.leerbar = ["projektNr", "kontoNr", "spesenKontoNr", "bemerkungen"].concat(P_ZAHL).filter(da).map((k) => k.charAt(0).toUpperCase() + k.slice(1)); });

["deleteEinsatz", "deleteKonzeption"].forEach((name, i) => { const f0 = ctrl[name].bind(ctrl);
  ctrl[name] = async function (id) { const x = state.enriched[i ? "konzeption" : "einsaetze"].find((y) => y.id === id);
    if (aufAbrechnung(x)) { const m = GESPERRT(i ? "Dieser Aufwand" : "Dieser Einsatz"); return document.querySelector("#tm-modal-bd form") ? imFormular(m) : X.msg(m, "error"); }
    return f0(id); }; });

// Eine von Hand gesetzte 0 zeigt das Formular als leeres Feld. Damit «leer» wieder «aus dem Projekt» heissen kann, steht die 0 sichtbar im Feld.
const null0 = (name, form, k, feld) => { const f0 = ctrl[name].bind(ctrl);
  ctrl[name] = function (...a) { const r = f0(...a); try { const fo = document.getElementById(form), id = fo && Number((fo.querySelector('[name="itemId"]') || {}).value), alt = id && fo.querySelector('[name="mode"]').value === "edit" ? roh(k, id) : null;
      if (alt) feld.forEach(([n, sp]) => { const inp = fo.querySelector('[name="' + n + '"]'); if (inp && inp.value === "" && alt[sp] === 0) inp.value = "0"; }); } catch (e) { console.error("[TMX]", e); }
    return r; }; };
null0("openEinsatzForm", "einsatz-form", "einsaetze", [["betragFinal", "BetragFinal"], ["coBetragFinal", "CoBetragFinal"]]);
if (ctrl.openKonzeptionForm) null0("openKonzeptionForm", "konzeption-form", "konzeption", [["betragFinal", "BetragFinal"]]);

// ── Einsatzformular ────────────────────────────────────────────────────
const huelle = (obj, name, fn) => { const f0 = obj[name].bind(obj); obj[name] = function (...a) { return fn(f0, ...a); }; };
// Absage: Die Wegspesen fallen weg (Entscheid des Auftraggebers). Wer trotzdem eine Fahrt verrechnen will, schaltet sie danach wieder ein.
let wegMerk = null;
huelle(ctrl, "efToggleStatus", (f0, btn, wert) => { const hid = document.getElementById("status-hid"), ab = () => !!hid && /abgesagt/i.test(hid.value), vorher = ab(), r = f0(btn, wert), weg = document.getElementById("ef-weg-btn"), an = () => !!weg && weg.classList.contains("on");
  // nur beim Schritt von «findet statt» zu «abgesagt». Wird die Absage wieder abgewählt, kommen die Wegspesen zurück.
  if (!vorher && ab() && an()) { wegMerk = (document.getElementById("ef-km-inp") || {}).value || ""; ctrl.efToggleWeg(); }
  else if (vorher && !ab() && wegMerk !== null && !an()) { ctrl.efToggleWeg(); const km = document.getElementById("ef-km-inp"); if (km && wegMerk) { km.value = wegMerk; ctrl.efCalcKm(wegMerk); } wegMerk = null; }
  return r; });
// Projekt erst im Formular gewählt: Die Kilometer des Projekts stehen im Feld, der Betrag dazu wird jetzt auch gerechnet
huelle(ctrl, "onProjChange", (f0, sel) => { const r = f0(sel), km = document.getElementById("ef-km-inp"); if (km && km.value) ctrl.efCalcKm(km.value); return r; });
// Kategorien: «Halbtag» nur mit eigenem Ansatz, und auch dann, wenn es keinen Tagesansatz gibt. Eine schon gespeicherte Kategorie bleibt wählbar.
let katBleibt = null;
huelle(h, "kategorien", (f0, p) => { if (!p) return f0(p); const k = f0(p).filter((x) => x !== "Einsatz (Halbtag)");
  if (p.ansatzHalbtag) k.splice(k[0] === "Einsatz (Tag)" ? 1 : 0, 0, "Einsatz (Halbtag)"); if (katBleibt && !k.includes(katBleibt)) k.push(katBleibt); return k; });
huelle(ctrl, "openEinsatzForm", (f0, ...a) => { const alt = a[0] ? state.enriched.einsaetze.find((e) => e.id === Number(a[0])) : null; katBleibt = alt ? alt.kategorie : null; wegMerk = null;
  try { const r = f0(...a); gespeichertZeigen("einsaetze", a[0], "ef-bval-lead"); return r; } finally { katBleibt = null; } });
// Ein bestehender Eintrag behält seinen Betrag, auch wenn der Ansatz im Projekt seither geändert wurde. Das Formular zeigt darum den gespeicherten Betrag.
const gespeichertZeigen = (k, id, elId) => { try { const alt = id ? roh(k, id) : null, el = document.getElementById(elId), b = alt && Number(alt.BetragBerechnet);
    if (el && b > 0 && !el.textContent.includes(h.chf(b))) { el.textContent = "CHF " + h.chf(b) + " (bei der Erfassung berechnet)"; el.classList.remove("warn"); } } catch (e) { console.error("[TMX]", e); } };
if (ctrl.openKonzeptionForm) huelle(ctrl, "openKonzeptionForm", (f0, ...a) => { const r = f0(...a); gespeichertZeigen("konzeption", a[0], "kf-bval"); return r; });
// Personensuche: Wird das Feld mit einem halben Namen verlassen, steht wieder die gewählte Person darin. Sichtbarer Name und gespeicherte Person gehören zusammen.
huelle(h, "taClose", (f0, inp) => { const r = f0(inp); try { const w = inp.closest(".tm-typeahead"), id = w.querySelector(".tm-ta-val").value, it = id && [...w.querySelectorAll(".tm-typeahead-item")].find((x) => x.dataset.id === String(id));
    const name = it && (it.dataset.name || it.dataset.label || it.textContent.trim()); if (name && inp.value !== name) inp.value = name; } catch (e) { console.error("[TMX]", e); }
  return r; });
// Duplizieren eines Einsatzes ohne Lead: Die Kopie bleibt ohne Lead, statt die angemeldete Person zu übernehmen
huelle(ctrl, "copyEinsatz", (f0, id) => { const e = state.enriched.einsaetze.find((x) => x.id === id), r = f0(id); if (e && !e.personLookupId && X.feat.leadOffen && document.getElementById("einsatz-form")) X.leadOpen(); return r; });

// ── Kennzahlen des Projekts ────────────────────────────────────────────
// «Total Umsatz» zählte kostenlos abgesagte Einsätze mit. «Offen / abzurechnen» liess Absagen mit Kostenfolge weg, obwohl die Abrechnung sie verrechnet.
const summen = () => (state.enriched.projekte || []).forEach((p) => { if (!p.einsaetze) return; p.totalEinsaetze = p.einsaetze.filter((e) => e.einsatzStatus !== "abgesagt").reduce((s, e) => s + (e.totalBetrag || 0), 0); p.totalBetrag = p.totalEinsaetze + (p.totalKonzeption || 0); });
const laden1 = A.loadAll.bind(A); A.loadAll = async function () { const r = await laden1(); try { summen(); } catch (e) { console.error("[TMX]", e); } return r; };
summen();
X.after.push(() => { const p = state.selection.projektId && state.enriched.projekte.find((x) => x.id === state.selection.projektId); if (!p || !p.einsaetze) return;
  document.querySelectorAll(".pd-kpi").forEach((k) => { const l = k.querySelector(".pd-kpi-label"); if (!l || l.textContent.trim() !== "Offen / abzurechnen") return;
    const es = p.einsaetze.filter((e) => e.abrechnung === "offen" && e.einsatzStatus !== "abgesagt"), v = k.querySelector(".pd-kpi-val"), s = k.querySelector(".pd-kpi-sub");
    if (v) v.textContent = "CHF " + h.chf(es.reduce((t, e) => t + (e.anzeigeBetrag || 0), 0)); if (s) s.textContent = es.length + " Einsätze offen"; }); });

// ── Outlook-Export mit Uhrzeit ─────────────────────────────────────────
// Hat ein eintägiger Einsatz Beginn und Ende, steht er mit diesen Zeiten im Kalender (Ortszeit) statt als ganzer Tag.
if (window.tmIcs) huelle(window.tmIcs, "buildEvent", (f0, e) => { let t = f0(e); try { const r = roh("einsaetze", e.id) || {}, zeit = (v) => /^\d\d:\d\d$/.test(v || "") ? v.replace(":", "") + "00" : "", b = zeit(r.BeginnTM), en = zeit(r.EndeTM), tag = h.toDateInput(e.datum).replace(/-/g, "");
    if (X.feat.zeiten && b && en && en > b && !(Number(r.DauerTage) > 1) && typeof t === "string") t = t.replace(/DTSTART;VALUE=DATE:\d{8}/, "DTSTART:" + tag + "T" + b).replace(/DTEND;VALUE=DATE:\d{8}/, "DTEND:" + tag + "T" + en); } catch (x) { console.error("[TMX]", x); }
  return t; });

// ── Abrechnung als PDF ─────────────────────────────────────────────────
// Die bestehende App schreibt Projekt- und Firmennamen mit HTML-Zeichen ins PDF («&amp;» statt «&»). Hier werden sie zurückgewandelt.
const klar = (v) => typeof v === "string" ? v.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&") : Array.isArray(v) ? v.map(klar) : v;
// Die Bibliothek wird erst beim ersten PDF geladen. Darum wird sie in dem Moment angepasst, in dem die App sie zum ersten Mal anspricht.
const pdfKlar = (J) => { const K = J && J.jsPDF; if (!K || K.tmxKlar) return;
  const Neu = function (...b) { const doc = new K(...b), text0 = doc.text.bind(doc); doc.text = (t, ...c) => text0(klar(t), ...c); return doc; };
  Object.keys(K).forEach((k) => { try { Neu[k] = K[k]; } catch (e) { /* nur lesbar */ } }); Neu.API = K.API; Neu.prototype = K.prototype; Neu.tmxKlar = true;
  try { Object.defineProperty(J, "jsPDF", { value: Neu, configurable: true, writable: true }); } catch (e) { try { J.jsPDF = Neu; } catch (e2) { /* dann bleibt das PDF wie bisher */ } } };
if (window.jspdf) pdfKlar(window.jspdf);
else { let lib; try { Object.defineProperty(window, "jspdf", { configurable: true, get() { try { pdfKlar(lib); } catch (e) { /* PDF wie bisher */ } return lib; }, set(v) { lib = v; } }); } catch (e) { /* PDF wie bisher */ } }

// ── Abrechnung erstellen ───────────────────────────────────────────────
// Erfolg und PDF gibt es erst, wenn jede Position auf die Abrechnung zeigt. Scheitert etwas, wird alles zurückgenommen.
let abrLaeuft = false;
// Was nicht mehr abrechenbar oder nicht mehr vorhanden ist, fällt aus der Auswahl: Sonst bliebe eine unsichtbare Position gewählt und jeder Versuch scheiterte wieder.
const kuerzen = () => { const sel = state.ui.aeSelected; if (!sel) return;
  [["einsaetze", state.enriched.einsaetze], ["konzeption", state.enriched.konzeption]].forEach(([k, liste]) => { [...sel[k]].forEach((id) => { const x = liste.find((y) => y.id === id); if (!x || x.abrechnung === "abgerechnet" || x.abrechnungLookupId) sel[k].delete(id); }); }); };
const posVon = (eIds, kIds) => state.enriched.einsaetze.filter((e) => eIds.includes(e.id)).map((e) => ({ list: L.einsaetze, id: e.id, w: FN.abrechnung_w, r: FN.abrechnung_r, alt: e.abrechnung || "offen" }))
  .concat(state.enriched.konzeption.filter((k) => kIds.includes(k.id)).map((k) => ({ list: L.konzeption, id: k.id, w: FN.konz_abrechnung_w, r: FN.konz_abrechnung_r, alt: k.abrechnung || "offen" })));
ctrl.aeAbrechnen = async function (projektId) {
  if (abrLaeuft) return; abrLaeuft = true;
  try {
    const p = state.enriched.projekte.find((x) => x.id === projektId); if (!p) return;
    ctrl.aeSaveSelection();
    const sel = state.ui.aeSelected || h.newAeSelected(), eIds = [...sel.einsaetze], kIds = [...sel.konzeption], zusatz = h.num(sel.zusatzBetrag), zusatzBem = (sel.zusatzBem || "").trim();
    const datum = (document.getElementById("ae-datum") || {}).value || X.u.today();
    if (!eIds.length && !kIds.length) return ui.setMsg("Bitte mindestens einen Einsatz oder Konzeptionsaufwand wählen.", "error");
    const es = state.enriched.einsaetze.filter((e) => eIds.includes(e.id)), ks = state.enriched.konzeption.filter((k) => kIds.includes(k.id));
    const tE = es.reduce((s, e) => s + (e.totalBetrag || 0), 0), tS = es.reduce((s, e) => s + (e.spesenBerechnet || 0), 0) + (zusatz || 0), tK = ks.reduce((s, k) => s + (k.anzeigeBetrag || 0), 0);
    const fmt = (v) => v.toLocaleString("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (!confirm("Abrechnung erstellen für " + p.title + "?\n\nEinsätze: CHF " + fmt(tE) + " (" + eIds.length + " Stk.)\nKonzeption: CHF " + fmt(tK) + " (" + kIds.length + " Stk.)\nSpesen: CHF " + fmt(tS) + "\n\nTotal: CHF " + fmt(tE + tS + tK))) return;
    document.body.classList.add("tmx-busy"); ui.setMsg("Abrechnung wird erstellt…", "info");
    const pos = posVon(eIds, kIds); let abrId = 0;
    try {
      // Hat inzwischen jemand anderes eine dieser Positionen abgerechnet?
      const frisch = await Promise.all(pos.map((q) => X.api.item(q.list, q.id)));
      if (frisch.some((f, i) => f.Abrechnung === "abgerechnet" || Number(f[pos[i].r]))) { await A.loadAll(); kuerzen(); ctrl.render();
        return ui.setMsg("Mindestens eine gewählte Position wurde inzwischen abgerechnet. Die Ansicht ist jetzt aktuell, bitte die Auswahl prüfen.", "error"); }
      const cr = await A.post(L.abrechnungen, p.title + " · " + new Date(datum).toLocaleDateString("de-CH", { month: "long", year: "numeric" }));
      abrId = Number(cr && (cr.id || (cr.fields && cr.fields.id))); if (!abrId) throw new Error("Abrechnung konnte nicht angelegt werden.");
      const kopf = { Datum: datum + "T12:00:00Z", Status: "erstellt" }; if (zusatz !== null) kopf.SpesenZusatzBetrag = zusatz; if (zusatzBem) kopf.SpesenZusatzBemerkung = zusatzBem;
      await A.patch(L.abrechnungen, abrId, kopf); await A.patchLookups(L.abrechnungen, abrId, { [FN.abr_projekt_w]: projektId });
      const res = await Promise.allSettled(pos.map(async (q) => { await A.patchLookups(q.list, q.id, { [q.w]: abrId }); q.stufe = 1; await A.patch(q.list, q.id, { Abrechnung: "abgerechnet" }); q.stufe = 2; }));
      const aus = res.find((r) => r.status === "rejected"); if (aus) throw aus.reason;
    } catch (e) {
      // Noch nichts angelegt (zum Beispiel gesperrt oder keine Verbindung): Es gibt nichts zurückzunehmen
      if (!abrId) { try { await A.loadAll(); kuerzen(); ctrl.render(); } catch (e2) { /* die Meldung unten zählt */ }
        return ui.setMsg("Die Abrechnung wurde nicht erstellt: " + text(e) + " Es wurde nichts verändert. Die Ansicht ist jetzt aktuell, bitte die Auswahl prüfen.", "error"); }
      // Zurücknehmen: Positionen wie vorher, der angelegte Kopf weg
      // nur, was wirklich schon geschrieben wurde
      const rb = await Promise.allSettled(pos.filter((q) => q.stufe).map(async (q) => { if (q.stufe === 2) await X.api.patch(q.list, q.id, { Abrechnung: q.alt }); await look0(q.list, q.id, { [q.w]: 0 }); }));
      let sauber = rb.every((r) => r.status === "fulfilled"); if (sauber && abrId) sauber = await A.deleteItem(L.abrechnungen, abrId).then(() => true, () => false);
      try { await A.loadAll(); kuerzen(); ctrl.render(); } catch (e2) { /* die Meldung unten zählt */ }
      return ui.setMsg(sauber ? "Die Abrechnung wurde nicht erstellt: " + text(e) + " Es wurde nichts verändert. Bitte nochmals versuchen."
        : "Die Abrechnung ist unvollständig: " + text(e) + " Bitte unter «Abrechnung › Erstellt» löschen und neu erstellen.", "error"); }
    ui.setMsg("Abrechnung erstellt — " + eIds.length + " Einsätze, " + kIds.length + " Konzeptionsaufwände.", "success");
    await A.loadAll();
    // Die Abrechnung ist gespeichert. Das PDF darf die Seite nicht sperren, wenn seine Bibliothek nicht lädt.
    abrLaeuft = false; document.body.classList.remove("tmx-busy");
    try { await Promise.race([ctrl.generateAbrechnungPDF(projektId, eIds, kIds, zusatz, zusatzBem, datum), new Promise((_, nein) => setTimeout(() => nein(new Error("Die PDF-Bibliothek hat nicht geantwortet. Das PDF lässt sich unter «Abrechnung › Erstellt» nochmals laden.")), 20000))]); }
    catch (e) { window.debug.err("generateAbrechnungPDF", e); ui.setMsg("Abrechnung gespeichert — PDF fehlgeschlagen: " + text(e), "warning"); }
    ctrl.navigate("projekt-detail"); ctrl.openProjekt(projektId);
  } catch (e) { console.error("[TMX] Abrechnen", e); ui.setMsg("Fehler: " + text(e), "error"); }
  finally { abrLaeuft = false; document.body.classList.remove("tmx-busy"); } };

// Das gewählte Datum der Abrechnung übersteht den Wechsel des Reiters
const tab0 = ctrl.aeSetTab.bind(ctrl);
ctrl.aeSetTab = function (...a) { const d = (document.getElementById("ae-datum") || {}).value, r = tab0(...a), el = document.getElementById("ae-datum"); if (el && d) el.value = d; return r; };

// ── Abrechnung löschen ─────────────────────────────────────────────────
// Der Kopf wird erst gelöscht, wenn keine Position mehr auf ihn zeigt. Sonst bliebe eine Position «abgerechnet» ohne Abrechnung.
ctrl.deleteAbrechnung = async function (id) {
  const a = state.enriched.abrechnungen.find((x) => x.id === id); if (!a || abrLaeuft) return;
  if (!confirm('Abrechnung "' + a.title + '" löschen?\n\nVerknüpfte Einsätze und Konzeptionsaufwände werden auf «offen» zurückgesetzt.')) return;
  abrLaeuft = true; document.body.classList.add("tmx-busy");
  try { ui.setMsg("Wird bereinigt…", "info");
    await A.loadAll(); // auch Positionen, die jemand anderes inzwischen zugeordnet hat
    const es = state.enriched.einsaetze.filter((e) => e.abrechnungLookupId === id), ks = state.enriched.konzeption.filter((k) => k.abrechnungLookupId === id), pos = posVon(es.map((e) => e.id), ks.map((k) => k.id));
    const res = await Promise.allSettled(pos.map(async (q) => { await A.patch(q.list, q.id, { Abrechnung: "offen" }); await A.patchLookups(q.list, q.id, { [q.w]: 0 }); }));
    const aus = res.filter((r) => r.status === "rejected");
    if (aus.length) { try { await A.loadAll(); ctrl.render(); } catch (e) { /* die Meldung unten zählt */ }
      return ui.setMsg("Die Abrechnung wurde nicht gelöscht: " + aus.length + " von " + pos.length + " Positionen liessen sich nicht zurücksetzen (" + text(aus[0].reason) + "). Bitte nochmals löschen.", "error"); }
    await A.deleteItem(L.abrechnungen, id);
    ui.setMsg("Abrechnung gelöscht — " + es.length + " Einsätze, " + ks.length + " Konzeptionsaufwände zurückgesetzt.", "success");
    await A.loadAll(); ctrl.render();
  } catch (e) { console.error("[TMX] Abrechnung löschen", e); ui.setMsg("Fehler beim Löschen: " + text(e), "error"); }
  finally { abrLaeuft = false; document.body.classList.remove("tmx-busy"); } };
})();
