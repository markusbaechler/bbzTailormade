// TM-Erweiterung, Teil 1: Grundlagen, Datenzugriff, Erkennung der neuen Felder, Navigation.
// Die Erweiterung hängt sich an die bestehende App an (window.ctrl, state, h, ui, tmApi) und ersetzt nichts.
(() => {
"use strict";
const A = window.tmApi, CFG = window.tmConfig, FN = window.tmF, C = window.TM_CONFIG || {};
const X = window.TMX = { cfg: C, cal: { mode: "monat", anchor: null, person: 0, sel: null, tag: null }, pdTab: "ueberblick", aw: { periode: "auto", scope: "aktiv" },
  feat: {}, stand: [], choices: {}, d: { aufgaben: [], schritte: [] }, views: {}, after: [], form: null, step: null, bereit: false };
const L = X.L = Object.assign({ aufgaben: "ProjektaufgabenTM", plan: "PlanElementeTM" }, CFG.lists);
const esc = (s) => h.esc(s == null ? "" : String(s));

// Das Protokoll der bestehenden App schreibt bei jeder Änderung den ganzen Inhalt in die Konsole des Browsers, auch Notizen und Adressen.
// Hier stehen nur noch der Vorgang und die Namen der Felder: Ein weitergegebenes Protokoll enthält so keine Kundendaten.
if (window.debug) window.debug.log = function (label, data) { let kurz = data;
  if (data && typeof data === "object") { const inhalt = data.body && typeof data.body === "object" ? data.body.fields || data.body : data; kurz = {};
    ["method", "url"].forEach((k) => { if (k in data) kurz[k] = data[k]; }); kurz.felder = Object.keys(inhalt).filter((k) => !["method", "url", "body"].includes(k)).join(", "); }
  else if (typeof data === "string" && data.length > 40) kurz = data.slice(0, 20) + "…";
  console.log("[TM] " + label, kurz); this.lastApiCall = { label, data: kurz, ts: new Date().toISOString() }; };

// ── Datenzugriff ───────────────────────────────────────────────────────
// Lesen und Schreiben laufen über die Anmeldung der bestehenden App (tmApi.req).
class Konflikt extends Error {}
// Antwort der REST-Schnittstelle: das erste Feld, das SharePoint abgelehnt hat
const abgelehnt = (r) => { const v = r && ((r.d && r.d.ValidateUpdateListItem) || r.value), zs = (v && v.results) || (Array.isArray(v) ? v : []); return zs.find((z) => z && z.HasException) || null; };
const base = async (list) => "https://graph.microsoft.com/v1.0/sites/" + (await A.siteId()) + "/lists/" + encodeURIComponent(list);
const sperre = () => { if (C.nurLesen) throw new Error(window.TM_SCHUTZ.MSG); };
const gleich = (v) => (v == null || v === false || v === "" ? "" : String(v).toLowerCase());
const api = X.api = {
  // Lange Spaltenlisten kommen von Microsoft in mehreren Seiten. Neue Spalten stehen am Schluss.
  cols: async (list) => { const alle = []; let u = (await base(list)) + "/columns"; while (u) { const d = (await A.req(u)) || {}; alle.push(...(d.value || [])); u = d["@odata.nextLink"] || null; } return alle; },
  items: (list) => A.getItems(list),
  item: async (list, id) => ((await A.req((await base(list)) + "/items/" + id + "?$expand=fields")) || {}).fields || {},
  // Ändern. Anders als das «patch» der App wird null mitgeschickt, damit sich ein Feld leeren lässt.
  async patch(list, id, f) { sperre(); return A.req((await base(list)) + "/items/" + id + "/fields", { method: "PATCH", body: JSON.stringify(f) }); },
  // Anlegen wie in beiden Apps bewährt: zuerst nur Titel und Lookups, danach die übrigen Felder.
  // «merk» behält die Nummer des angelegten Eintrags, damit ein zweiter Versuch kein Doppel erzeugt.
  async create(list, title, lookups, f, merk) {
    sperre();
    let id = merk && merk.id; const neu = !id;
    if (neu) {
      const c = await A.req((await base(list)) + "/items", { method: "POST", body: JSON.stringify({ fields: Object.assign({ Title: title }, lookups || {}) }) });
      id = Number(c && (c.id || (c.fields && c.fields.id)));
      if (!id) throw new Error("SharePoint hat keine Nummer für den neuen Eintrag geliefert.");
      if (merk) { merk.id = id; merk.list = list; merk.halb = true; }
    }
    // Zweiter Versuch: Titel und Bezug mitschicken, falls sie im Formular inzwischen korrigiert wurden
    const rest = neu ? (f || {}) : Object.assign({ Title: title }, lookups || {}, f || {});
    try { if (Object.keys(rest).length) await api.patch(list, id, rest); }
    // Ohne Formular, das den zweiten Versuch übernimmt, bleibt kein halber Eintrag zurück
    catch (e) { if (neu && !merk) await A.deleteItem(list, id).catch(() => {}); throw e; }
    if (merk) merk.halb = false;
    return id;
  },
  async del(list, id) { sperre(); return A.deleteItem(list, id); },
  // Lookup der TM-Listen über SharePoint-REST (wie die App). Ein leerer Wert leert das Feld.
  // Diese Schnittstelle antwortet auch dann mit «in Ordnung», wenn sie ein Feld abgelehnt hat. Die Ablehnung steht in der Antwort.
  async lookup(list, id, vals) { sperre(); const r = await A.patchLookups(list, id, vals), f = abgelehnt(r); if (f) throw new Error("SharePoint hat die Änderung nicht gespeichert (" + (f.FieldName || "Feld") + (f.ErrorMessage ? ": " + f.ErrorMessage : "") + ").");
    return r; },
  // Schnelländerung: vorher prüfen, ob der Eintrag noch so aussieht wie auf dem Bildschirm
  async pruefe(list, id, erwartet) {
    sperre();
    const jetzt = await api.item(list, id);
    for (const k of Object.keys(erwartet)) if (gleich(jetzt[k]) !== gleich(erwartet[k])) throw new Konflikt("Dieser Eintrag wurde inzwischen von jemand anderem geändert. Die Ansicht ist jetzt aktuell, bitte nochmals prüfen.");
  },
  async patchGeprueft(list, id, erwartet, f) { await api.pruefe(list, id, erwartet); return api.patch(list, id, f); }
};
// Wechselt die Person eines Einsatzes, gilt ihre Zusage nicht für die neue Person. Das Formular der bestehenden App kennt die Zusage nicht.
const lookups0 = A.patchLookups.bind(A);
// Dieselbe Stelle erkennt eine Ablehnung durch SharePoint: Die Schnittstelle antwortet dann trotzdem mit «in Ordnung».
// Ohne diese Prüfung meldeten die bestehenden Formulare «gespeichert», obwohl Firma, Projekt oder Referent fehlen.
A.patchLookups = async (list, id, vals) => { const r0 = list === L.einsaetze && X.feat.zusagen ? (state.data.einsaetze || []).find((x) => Number(x.id) === Number(id)) : null, res = await lookups0(list, id, vals);
  const nein = abgelehnt(res); if (nein) throw new Error("SharePoint hat die Änderung nicht gespeichert (" + (nein.FieldName || "Feld") + (nein.ErrorMessage ? ": " + nein.ErrorMessage : "") + ").");
  if (r0) { const z = {}, neuP = (w, r) => w in vals && vals[w] != null && String(Number(vals[w]) || "") !== String(Number(r0[r]) || "");
    if (neuP(FN.person_w, FN.person_r) && U.ja(r0.ZusageLeadTM)) z.ZusageLeadTM = false; if (neuP(FN.coPerson_w, FN.coPerson_r) && U.ja(r0.ZusageCoLeadTM)) z.ZusageCoLeadTM = false;
    if (Object.keys(z).length) await api.patch(list, id, z); }
  return res; };
// Wird ein Projekt gelöscht, gehen seine Pendenzen und Planschritte mit. Die bestehende App kennt diese zwei Listen nicht.
const projWeg0 = ctrl._deleteProjektConfirmed.bind(ctrl);
ctrl._deleteProjektConfirmed = async function (id) { const a = X.d.aufgaben.filter((x) => x.ProjektId === Number(id)), s = X.d.schritte.filter((x) => x.ProjektId === Number(id));
  await projWeg0(id);
  if ((a.length || s.length) && !state.data.projekte.some((p) => Number(p.id) === Number(id))) {
    const res = await Promise.allSettled(a.map((x) => A.deleteItem(L.aufgaben, x.id)).concat(s.map((x) => A.deleteItem(L.plan, x.id)))), rest = res.filter((r) => r.status === "rejected").length;
    try { await X.load(); ctrl.render(); } catch (e) { console.error("[TMX] Laden", e); }
    if (rest) X.msg("Das Projekt ist gelöscht. " + rest + " Pendenzen oder Planschritte liessen sich nicht löschen und stehen noch in SharePoint.", "error"); }
  // Notizen aus dem CRM bleiben erhalten, verlieren aber die Marke des gelöschten Projekts
  if (X.feat.notizProjekte && !state.data.projekte.some((p) => Number(p.id) === Number(id))) {
    const ns = ((state.raw && state.raw.history) || []).filter((r) => U.ids(r.TMProjektIds).includes(Number(id)));
    if (ns.length) { await Promise.allSettled(ns.map((r) => api.patch(L.history, r.id, { TMProjektIds: U.idText(U.ids(r.TMProjektIds).filter((i) => i !== Number(id))) || null })));
      try { await ctrl.refresh(); } catch (e) { console.error("[TMX] Laden", e); } } } };
// Im Pilot speichert auch die bestehende App nichts. Die zweite Sperre sitzt in schutz.js (fetch).
if (C.nurLesen) ["post", "patch", "patchLookups", "deleteItem"].forEach((k) => { A[k] = async () => sperre(); });

// ── Datum ──────────────────────────────────────────────────────────────
const pd = (s) => { const a = String(s).slice(0, 10).split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); };
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const U = X.u = {
  esc, pd, iso, today: () => iso(new Date()),
  add: (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); },
  addM: (s, n) => { const d = pd(s); return iso(new Date(d.getFullYear(), d.getMonth() + n, 1)); },
  montag: (s) => U.add(s, -((pd(s).getDay() + 6) % 7)),
  kw: (s) => { const t = pd(s); t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 3); const f = new Date(t.getFullYear(), 0, 4); f.setDate(f.getDate() - ((f.getDay() + 6) % 7) + 3); return 1 + Math.round((t - f) / 604800000); },
  dm: (s) => s ? pd(s).getDate() + "." + (pd(s).getMonth() + 1) + "." : "",
  dmy: (s) => s ? String(pd(s).getDate()).padStart(2, "0") + "." + String(pd(s).getMonth() + 1).padStart(2, "0") + "." + pd(s).getFullYear() : "",
  wt: (s) => ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][pd(s).getDay()],
  monat: (i) => ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"][i],
  chf: (n) => "CHF " + h.chf(n || 0),
  tage: (n) => n == null ? "offen" : String(Math.round(n * 10) / 10).replace(".", ",") + (n === 1 ? " Tag" : " Tage"),
  // Schreibweise von SharePoint: Datum mittags in UTC, damit der Tag in jeder Zeitzone derselbe bleibt
  sp: (s) => s ? s + "T12:00:00Z" : null,
  num: (v) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? n : null; },
  dat: (v) => v ? h.toDateInput(v) : "",
  ja: (v) => v === true || v === 1 || /^(true|ja|1|best)/i.test(String(v == null ? "" : v)),
  ids: (v) => String(v || "").split(";").map(Number).filter(Boolean),
  idText: (list) => list && list.length ? ";" + list.join(";") + ";" : null
};

// ── Personen, Projekte, Einsätze ───────────────────────────────────────
const contact = (id) => state.data.contacts.find((c) => c.id === Number(id)) || null;
U.contact = contact;
U.name = (id) => { const c = contact(id); return c ? [c.vorname, c.nachname].filter(Boolean).join(" ") : ""; };
U.ini = (id) => { const c = contact(id); return c ? ((c.vorname || "").charAt(0) + (c.nachname || "").charAt(0)).toUpperCase() : "?"; };
U.me = () => { const c = h.defaultPerson(); return c ? c.id : null; };
U.meName = () => (state.auth.account && (state.auth.account.name || state.auth.account.username)) || "";
U.proj = (id) => state.enriched.projekte.find((p) => p.id === Number(id)) || null;
U.projRaw = (id) => state.data.projekte.find((p) => Number(p.id) === Number(id)) || {};
U.pLabel = (p) => p ? p.title + " · #" + (p.projektNr || p.id) : "";
// Personen, die für Einsätze in Frage kommen: alle, die schon einmal eingesetzt waren, plus die angemeldete Person
U.team = () => { const set = new Set(); const me = U.me(); if (me) set.add(me);
  state.enriched.einsaetze.forEach((e) => { if (e.personLookupId) set.add(e.personLookupId); if (e.coPersonLookupId) set.add(e.coPersonLookupId); });
  return [...set].filter((id) => contact(id)).sort((a, b) => U.name(a).localeCompare(U.name(b), "de")); };
U.umfang = (e) => { const k = e.kategorie || ""; if (k === "Einsatz (Tag)") return (e.dauerTage || 1) > 1 ? e.dauerTage + " Tage" : "Tag"; if (k === "Einsatz (Halbtag)") return "Halbtag"; if (k === "Stunde") return (e.dauerStunden || 0) + " Std."; if (k === "Stück") return (e.anzahlStueck || 0) + " Stück"; return k || "Einsatz"; };
// Einsätze mit den neuen Angaben (Zusage, Uhrzeit), soweit die Felder vorhanden sind. Abgesagte erscheinen nicht.
U.einsaetze = () => { const F = X.feat, roh = new Map(state.data.einsaetze.map((x) => [Number(x.id), x])); return state.enriched.einsaetze.filter((e) => !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)).map((e) => {
  const r = roh.get(e.id) || {};
  return { id: e.id, d: h.toDateInput(e.datum), e, p: U.proj(e.projektLookupId), lead: e.personLookupId || null, co: e.coPersonLookupId || null,
    zL: F.zusagen ? (U.ja(r.ZusageLeadTM) ? "bestätigt" : "geplant") : null, zC: F.zusagen ? (U.ja(r.ZusageCoLeadTM) ? "bestätigt" : "geplant") : null,
    beginn: F.zeiten ? (r.BeginnTM || "") : "", ende: F.zeiten ? (r.EndeTM || "") : "" };
}); };
U.zeit = (x) => x.beginn && x.ende ? x.beginn + "–" + x.ende : x.beginn ? "ab " + x.beginn : "Zeit offen";
U.zOffen = (x) => !!(X.feat.zusagen && x.lead && (x.zL !== "bestätigt" || (x.co && x.zC !== "bestätigt")));
U.zBadge = (z) => z === "bestätigt" ? '<span class="tmx-z ok">bestätigt</span>' : '<span class="tmx-z plan">geplant</span>';
U.eStatus = (x) => !x.lead ? '<span class="tmx-z red">Referent offen</span>' : !X.feat.zusagen ? "" : U.zOffen(x) ? '<span class="tmx-z plan">Zusage offen</span>' : '<span class="tmx-z ok">bestätigt</span>';

// ── Erkennung der neuen Felder ─────────────────────────────────────────
// Jeder neue Teil schaltet sich ein, sobald seine Felder in SharePoint vorhanden sind. Fehlt etwas, bleibt er unsichtbar.
const TEILE = [
  ["zeiten", "Uhrzeiten im Kalender", "einsaetze", ["BeginnTM", "EndeTM"]],
  ["zusagen", "Zusagen der Referenten", "einsaetze", ["ZusageLeadTM", "ZusageCoLeadTM"]],
  ["notizProjekte", "Aktivität mit Projektbezug", "history", ["TMProjektIds"]],
  ["richtwert", "Richtwert Konzeption", "projekte", ["KurstageNeuTM", "KurstageUpdateTM"]],
  ["aufgaben", "Pendenzen je Projekt", "aufgaben", ["ProjektId", "ZustaendigId", "Status", "FaelligAm", "ErledigtAm", "ErledigtVon", "PlanElementId"]],
  ["plan", "Projektplan", "plan", ["ProjektId", "Art", "Spur", "Beginn", "Ende", "VerantwortlichId", "AbgeschlossenAm", "WartetAufText", "AntwortZugesagtAm", "VorlageSchluessel"]]
];
X.detect = async () => {
  const cols = {}, grund = {};
  await Promise.all(["einsaetze", "history", "projekte", "firms", "contacts", "tasks", "aufgaben", "plan"].map(async (k) => { try { cols[k] = await api.cols(L[k]); } catch (e) { cols[k] = null; grund[k] = e.message || String(e); } }));
  X.stand = TEILE.map(([key, titel, k, felder]) => {
    const c = cols[k], fehlt = !c ? ["Liste " + L[k] + (grund[k] ? " (nicht lesbar: " + String(grund[k]).slice(0, 120) + ")" : "")] : felder.filter((f) => !c.some((x) => x.name === f)).map((f) => L[k] + "." + f);
    X.feat[key] = !fehlt.length; return { key, titel, an: !fehlt.length, fehlt };
  });
  const lead = (cols.einsaetze || []).find((c) => c.name === FN.person_w);
  X.feat.leadOffen = !!lead && !lead.required;
  X.stand.push({ key: "leadOffen", titel: "Einsatz ohne Referent planen", an: X.feat.leadOffen, fehlt: X.feat.leadOffen ? [] : [lead ? L.einsaetze + "." + lead.name + " ist ein Pflichtfeld" : "Spalte " + L.einsaetze + "." + FN.person_w + " nicht gefunden"] });
  const ch = (k) => { const o = {}; (cols[k] || []).forEach((c) => { if (c.choice && Array.isArray(c.choice.choices)) o[c.name] = c.choice.choices.slice(); }); return o; };
  X.choices = { firms: ch("firms"), contacts: ch("contacts"), history: ch("history"), tasks: ch("tasks") };
  X.spalten = {}; Object.keys(cols).forEach((k) => { if (cols[k]) X.spalten[k] = new Set(cols[k].map((c) => c.name)); });
};
// Gibt es die Spalte? Ist die Spaltenliste unbekannt, gilt wie bisher: ja.
X.hat = (k, name) => !X.spalten || !X.spalten[k] || X.spalten[k].has(name);

// ── Laden und Neuzeichnen ──────────────────────────────────────────────
X.load = async () => {
  if (!X.erkannt) { await X.detect(); X.erkannt = true; }
  const [a, s] = await Promise.all([X.feat.aufgaben ? api.items(L.aufgaben) : [], X.feat.plan ? api.items(L.plan) : []]);
  X.d.aufgaben = a.map((r) => ({ id: Number(r.id), Title: r.Title || "", ProjektId: U.num(r.ProjektId), ZustaendigId: U.num(r.ZustaendigId), Status: String(r.Status || "offen").toLowerCase(),
    FaelligAm: U.dat(r.FaelligAm), ErledigtAm: U.dat(r.ErledigtAm), ErledigtVon: r.ErledigtVon || "", PlanElementId: U.num(r.PlanElementId) }));
  X.d.schritte = s.map((r) => ({ id: Number(r.id), Title: r.Title || "", ProjektId: U.num(r.ProjektId), Art: r.Art || "Arbeitspaket", Spur: r.Spur || "Individuell", Beginn: U.dat(r.Beginn), Ende: U.dat(r.Ende),
    VerantwortlichId: U.num(r.VerantwortlichId), AbgeschlossenAm: U.dat(r.AbgeschlossenAm), WartetAufText: r.WartetAufText || "", AntwortZugesagtAm: U.dat(r.AntwortZugesagtAm), VorlageSchluessel: r.VorlageSchluessel || "" }));
};
// Aktivitäten aus den CRM-Daten der App, ergänzt um Firma und Projektbezug. Wird nur neu berechnet, wenn die App neu geladen hat.
let nQuelle = null, nListe = [];
Object.defineProperty(X.d, "notizen", { get() {
  if (nQuelle === state.data.history) return nListe;
  const raw = new Map(((state.raw && state.raw.history) || []).map((r) => [Number(r.id), r]));
  nQuelle = state.data.history;
  nListe = (state.data.history || []).map((n) => { const r = raw.get(n.id) || {}, k = n.kontaktId ? contact(n.kontaktId) : null;
    return { id: n.id, datum: U.dat(n.datum), titel: n.title || "", text: n.notizen || "", typ: n.typ || "", lead: n.leadbbz || "", kontaktId: n.kontaktId, firmaId: k ? k.firmaLookupId : null,
      projekte: X.feat.notizProjekte ? U.ids(r.TMProjektIds) : [], projektbezug: U.ja(r.Projektbezug) }; });
  return nListe;
} });

// Die App blendet eine Erfolgsmeldung nach drei Sekunden aus und würde dabei auch eine spätere Fehlermeldung löschen.
// Hier wird nur noch ausgeblendet, wenn inzwischen keine neuere Meldung gekommen ist.
const setMsg0 = ui.setMsg.bind(ui); let msgNr = 0;
ui.setMsg = function (msg, type) {
  const nr = ++msgNr;
  if (type !== "success") return setMsg0(msg, type);
  setMsg0(msg, "success "); // mit Leerzeichen: gleiche Darstellung, aber ohne die Ausblend-Automatik der App
  setTimeout(() => { if (nr === msgNr) setMsg0("", ""); }, 3500);
};
X.msg = (t, typ) => ui.setMsg(t, typ || "success");
// «Aktualisieren» lädt zuerst die Daten der App, dann die eigenen Listen, und zeichnet einmal.
const refresh0 = ctrl.refresh.bind(ctrl);
ctrl.refresh = async function () {
  const r = ctrl.render; ctrl.render = () => {};
  try { await refresh0(); } finally { ctrl.render = r; }
  if (X.bereit) { try { await X.load(); } catch (e) { console.error("[TMX] Laden", e); X.zusatzAus = e.message || "Zusatzdaten"; X.msg("Die Zusatzdaten konnten nicht geladen werden: " + e.message, "error"); } }
  ctrl.render();
};
// Scheitert das Neuladen nach dem Speichern, zeigt die Seite den alten Stand. Dann steht das da, und keine Erfolgsmeldung.
const laden0 = A.loadAll.bind(A);
A.loadAll = async function () { const vor = window.debug && window.debug.lastError; await laden0(); const le = window.debug && window.debug.lastError; X.ladeAus = le && le !== vor && le.label === "loadAll" ? (le.message || (le.error && le.error.message) || "Fehler beim Laden") : null; };
X.reload = async (text) => { X.zusatzAus = null; await ctrl.refresh(); const aus = X.ladeAus || X.zusatzAus;
  if (aus) X.msg("Die Ansicht konnte nicht neu geladen werden (" + aus + "). Sie zeigt den alten Stand. Bitte die Seite neu laden.", "error"); else if (text) X.msg(text); };
// Speichern mit ehrlicher Rückmeldung: Erfolg erst, wenn SharePoint bestätigt hat
X.run = async (fn, text) => {
  if (X.laeuft) return false; X.laeuft = true;
  document.body.classList.add("tmx-busy"); // solange gespeichert wird, nimmt die Seite keinen Klick an: Sonst ginge er unbemerkt verloren
  try { await fn(); await X.reload(text); return true; }
  catch (e) { if (e instanceof Konflikt) await X.reload().catch(() => {}); else ctrl.render(); // ein angeklicktes Häkchen darf nicht stehen bleiben, wenn nichts gespeichert ist
    X.msg(e.message || "Fehler beim Speichern.", "error"); return false; }
  finally { X.laeuft = false; document.body.classList.remove("tmx-busy"); }
};

// ── Navigation: eigene Bereiche neben den bestehenden ──────────────────
const setNav = (r) => { document.querySelectorAll("[data-xroute]").forEach((b) => b.classList.toggle("active", b.dataset.xroute === r));
  if (r) document.querySelectorAll(".tm-nav-btn[data-route], .tm-bn-item[data-route]").forEach((b) => b.classList.remove("active")); };
const render0 = ctrl.render.bind(ctrl);
// Wird dieselbe Seite neu gezeichnet (zum Beispiel nach dem Abhaken einer Aufgabe), bleibt die Stelle stehen, an der man war.
// Je Seite scrollt ein anderer Kasten: gemerkt wird der erste, der nicht am Anfang steht.
const ROLL = [".tmx-dash", ".pd-main.tmx-frei", ".tmx-body", "#tmx-pl-body", ".ei-shell", ".kz-shell", ".abr-shell", ".fi-shell"], ort = () => [state.filters.route, state.selection.projektId || "", X.pdTab || "", X.cal.mode].join("|");
const stelle = () => { for (const q of ROLL) { const e = document.querySelector(q); if (e && e.scrollTop) return [q, e.scrollTop]; } return null; };
let letzterOrt = "";
ctrl.render = function () {
  if (!X.bereit) return; // bis die Erweiterung geladen ist, bleibt die Ladeanzeige stehen
  const r = state.filters.route, alt = letzterOrt === ort() ? stelle() : null;
  if (X.views[r]) { setNav(r); X.views[r](); }
  else { setNav(null); render0(); X.after.forEach((fn) => { try { fn(r); } catch (e) { console.error("[TMX]", e); } }); }
  letzterOrt = ort();
  if (alt) { const neu = document.querySelector(alt[0]); if (neu) neu.scrollTop = alt[1]; }
};
X.go = (r) => ctrl.navigate(r);
X.modal = (html) => ui.renderModal(html);
// Wird ein Formular geschlossen, dessen Eintrag erst zur Hälfte angelegt ist (nur der Titel), wird dieser Rest wieder entfernt.
// Das gilt für jeden Weg, ein Formular zu schliessen, auch für den Klick neben das Formular: Darum hängt es am Schliessen selbst.
const raeume = () => { const ms = [X.form, X.step].map((st) => st && st.merk).filter((m) => m && m.id && m.halb); X.form = null; X.step = null; X.eSicht = null;
  ms.forEach((m) => { m.halb = false; api.del(m.list, m.id).then(() => X.reload("Der unvollständig gespeicherte Eintrag wurde verworfen."),
    () => X.reload().catch(() => {}).then(() => X.msg("Ein Eintrag wurde nur teilweise gespeichert. Bitte in der Liste öffnen und ergänzen oder löschen.", "error"))); }); };
const zu0 = ui.closeModal.bind(ui); ui.closeModal = function () { raeume(); return zu0(); };
const zuC0 = ctrl.closeModal.bind(ctrl); ctrl.closeModal = function () { raeume(); return zuC0(); };
X.close = () => ui.closeModal();
// «Esc» schliesst Ansichten (Kontakt, Einsatz, Export-Vorschau). Formulare bleiben offen, damit keine Eingabe verloren geht.
document.addEventListener("keydown", (ev) => { if (ev.key !== "Escape" || document.getElementById("tmx-druck")) return;
  const m = document.querySelector("#tm-modal-bd .tmx-modal"); if (m && !m.querySelector("#tmx-form-ok")) X.close(); });
X.sel = (name, id, opts) => '<select class="tmx-in" id="' + name + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(id == null ? "" : id) ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") + "</select>";

X.init = async () => {
  const nav = document.querySelector(".tm-nav");
  if (nav && !nav.querySelector("[data-xroute]")) nav.insertAdjacentHTML("afterbegin", '<button class="tm-nav-btn" data-xroute="planen" onclick="TMX.go(\'planen\')">Kalender</button>');
  const bn = document.getElementById("tm-bottom-nav");
  if (bn && !bn.querySelector("[data-xroute]")) bn.insertAdjacentHTML("afterbegin", '<button class="tm-bn-item" data-xroute="planen" onclick="TMX.go(\'planen\')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><span>Kalender</span></button>');
  const right = document.querySelector(".tm-header-right");
  const pille = C.modus === "pilot" ? '<span class="tmx-pill" title="' + (C.nurLesen ? "Der Pilot zeigt die echten Daten. Speichern ist gesperrt, es wird nichts geändert." : "Der Pilot arbeitet mit den echten Daten. Was hier gespeichert wird, steht in SharePoint.") + '"><b>Pilot</b><span> · echte Daten, ' + (C.nurLesen ? "nur lesen" : "Speichern möglich") + "</span></span>"
    : C.modus === "demo" ? '<span class="tmx-pill" title="Nichts wird gespeichert. Nach dem Neuladen ist alles wieder im Anfangszustand."><b>Entwurf</b><span> · Beispieldaten</span></span>' : "";
  if (right && !document.getElementById("tmx-capture")) right.insertAdjacentHTML("afterbegin", pille + '<button id="tmx-capture" class="tmx-capture" onclick="TMX.menu(event)" aria-haspopup="true">+ <span>Erfassen</span></button>');
  document.addEventListener("click", (ev) => { if (!ev.target.closest("#tmx-capture")) { const m = document.getElementById("tmx-menu"); if (m) m.remove(); }
    if (!ev.target.closest("#tmx-me")) { const m = document.getElementById("tmx-ich"); if (m) m.remove(); }
    if (ev.target.closest(".pd-tab[data-tab]")) X.pdTab = null; }, true);
  try { await X.load(); } catch (e) { console.error("[TMX] Laden", e); X.ladefehler = e.message || String(e); }
};

// ── Bestehendes Einsatz-Formular: Lead darf offen bleiben, wenn SharePoint es zulässt ──
const form0 = ctrl.openEinsatzForm.bind(ctrl);
ctrl.openEinsatzForm = function (...a) {
  X.leadOffenFlag = false;
  const r = form0(...a); const pr = document.getElementById("ef-pr");
  // Angeboten bei einem neuen Einsatz und bei einem, der noch keinen Lead hat. Ein bestehender Lead wird im Kalender entfernt.
  const alt = a[0] ? state.enriched.einsaetze.find((e) => e.id === Number(a[0])) : null, frei = !alt || !alt.personLookupId;
  if (X.feat.leadOffen && frei && pr && !document.getElementById("tmx-lead-open")) pr.insertAdjacentHTML("beforeend", '<button type="button" id="tmx-lead-open" class="tmx-btn red" style="align-self:center" onclick="TMX.leadOpen()">Lead noch offen</button>');
  // Ein Einsatz, der schon ohne Lead gespeichert ist, lässt sich ändern, ohne «Lead noch offen» nochmals zu wählen
  if (X.feat.leadOffen && alt && !alt.personLookupId) X.leadOffenFlag = true;
  return r;
};
X.leadOpen = () => {
  X.leadOffenFlag = true;
  document.querySelectorAll("#ef-lead-ta input, input[name='personLookupId']").forEach((i) => { i.value = ""; });
  const n = document.getElementById("ef-lead-name"), av = document.getElementById("ef-lead-av");
  if (n) n.textContent = "Referent offen"; if (av) av.textContent = "?";
};
// Wird von der bestehenden Prüfung «Bitte Lead-Person wählen» gefragt
X.leadOffenOk = () => !!(X.leadOffenFlag && X.feat.leadOffen);

// Start: warten, bis die bestehende App angemeldet ist und ihre Daten geladen hat
const wait = async () => {
  // Vor der Anmeldung: im Pilot sagen, was diese Fassung ist
  if (C.modus === "pilot" && window.state && !state.auth.isAuth && !document.getElementById("tmx-pilotnote")) { const k = document.querySelector(".tm-loading-screen button");
    if (k) k.insertAdjacentHTML("afterend", '<p id="tmx-pilotnote" class="tmx-pilotnote"><b>Pilot.</b> Diese Fassung ' + (C.nurLesen ? "zeigt die echten Daten und speichert nichts." : "arbeitet mit den echten Daten. Speichern ist möglich.") + "</p>"); }
  if (!(window.state && state.auth.isAuth && state.raw && document.querySelector(".tm-nav"))) return setTimeout(wait, 80);
  try { await X.init(); } catch (e) { console.error("[TMX] Start", e); X.ladefehler = e.message || String(e); }
  X.bereit = true; document.body.classList.add("tmx-auth");
  ctrl.navigate(X.views.uebersicht ? "uebersicht" : "projekte");
  if (X.ladefehler) X.msg("Die neuen Teile konnten nicht geladen werden (" + X.ladefehler + "). Die bestehenden Bereiche funktionieren.", "error");
};
document.addEventListener("DOMContentLoaded", wait);
})();
