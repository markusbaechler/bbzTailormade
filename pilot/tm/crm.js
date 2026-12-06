// TM-Erweiterung, Teil 4: CRM-Funktionen in der Projekt-App.
// Firma und Kontakt erfassen und ändern; Aktivitäten und Aufgaben je Firma sehen, erfassen, ändern.
// Speicherregeln wie in der CRM-App: Anlegen mit Titel und Lookup, die übrigen Felder danach; Löschen nur im Bearbeiten.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, L = X.L;
const raw = (k, id) => ((state.raw && state.raw[k]) || []).find((r) => Number(r.id) === Number(id)) || null;
// Beim Bearbeiten nur schicken, was im Formular geändert wurde. So bleibt stehen, was jemand anders inzwischen in einem anderen Feld
// gespeichert hat, und ein Datum wird nicht neu geschrieben, nur weil das Formular geöffnet war.
const DATUM = /^\d{4}-\d{2}-\d{2}T/, leerW = (v) => v == null || v === "";
const gleichW = (a, b) => typeof a === "boolean" ? a === U.ja(b) : leerW(a) || leerW(b) ? leerW(a) && leerW(b) : DATUM.test(a) && DATUM.test(b) ? String(a).slice(0, 10) === String(b).slice(0, 10) : String(a) === String(b);
const geaendert = (k, id, f) => { const r = raw(k, id); if (!r) return f; const o = {};
  Object.keys(f).forEach((n) => { if (n.endsWith("@odata.type") || (n + "@odata.type") in f || !gleichW(f[n], r[n])) o[n] = f[n]; }); return o; };
const aendern = async (k, liste, id, f) => { const g = geaendert(k, id, f); if (Object.keys(g).length) await X.api.patch(liste, id, g); return id; };
const firma = (id) => state.data.firms.find((f) => f.id === Number(id)) || null;
const firmen = () => state.data.firms.slice().sort((a, b) => a.title.localeCompare(b.title, "de"));
const kName = (c) => c ? [c.vorname, c.nachname].filter(Boolean).join(" ") : "";
const kSort = (a, b) => (a.nachname + " " + a.vorname).localeCompare(b.nachname + " " + b.vorname, "de");
const istOffen = X.aufgOffen = (s) => !["erledigt", "geschlossen", "completed", "done", "closed"].includes(String(s || "").trim().toLowerCase());
const arr = (v) => Array.isArray(v) ? v.slice() : v ? [v] : [];
const icon = (k) => (X.icon && X.icon[k]) || "";

// ── Bausteine für Formulare ────────────────────────────────────────────
const lab = (t, html) => '<label class="tmx-f"><span>' + t + "</span>" + html + "</label>";
const inp = (id, v, type, extra) => '<input class="tmx-in" id="' + id + '" type="' + (type || "text") + '" value="' + esc(v == null ? "" : v) + '"' + (extra || "") + ">";
// Auswahl mit den Werten aus SharePoint. Ein gespeicherter Wert, der dort nicht mehr vorkommt, bleibt wählbar.
const wahl = (id, liste, feld, wert, leer) => { const cs = ((X.choices[liste] || {})[feld] || []).slice(); if (wert && !cs.includes(wert)) cs.unshift(wert);
  return '<select class="tmx-in" id="' + id + '"><option value="">' + (leer || "— keine Angabe —") + "</option>" + cs.map((c) => "<option" + (c === wert ? " selected" : "") + ">" + esc(c) + "</option>").join("") + "</select>"; };
const val = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
const chk = (id) => { const el = document.getElementById(id); return !!(el && el.checked); };
// Sofort beim Öffnen, nicht verzögert: ein späterer Fokuswechsel würde eine bereits begonnene Eingabe ins falsche Feld lenken
const fokus = (id) => { const el = document.getElementById(id); if (el) el.focus(); };
const fehler = (t) => { const el = document.getElementById("tmx-form-err"); if (!el) return; el.innerHTML = t ? '<div class="tmx-err">' + esc(t) + "</div>" : ""; if (t) el.scrollIntoView({ block: "nearest" }); };
const rahmen = (titel, sub, body, fuss) => '<div class="tmx-modal" role="dialog" aria-modal="true" aria-label="' + esc(titel) + '"><div class="tmx-modal-h"><div><b>' + esc(titel) + "</b><small>" + esc(sub || "") + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
  '<div class="tmx-modal-b"><div id="tmx-form-err"></div>' + body + '</div><div class="tmx-modal-f">' + fuss + "</div></div>";
const knoepfe = (js, loeschen) => (loeschen ? '<button class="tmx-btn red" style="margin-right:auto" onclick="' + loeschen + '">Löschen</button>' : "") + '<button class="tmx-btn" onclick="TMX.close()">Abbrechen</button><button class="tmx-btn pri" id="tmx-form-ok" onclick="' + js + '">✓ Speichern</button>';
const haken = (id, an, text) => '<label class="tmx-check"><input type="checkbox" id="' + id + '"' + (an ? " checked" : "") + "><span>" + text + "</span></label>";
// Speichern aus einem Formular: Bei einem Fehler bleibt das Formular mit allen Eingaben offen.
const sichern = async (fn, text, danach) => {
  if (X.laeuft) return; X.laeuft = true;
  const b = document.getElementById("tmx-form-ok"), alt = b ? b.textContent : ""; if (b) { b.disabled = true; b.textContent = "Wird gespeichert…"; }
  let res;
  try { res = await fn(); } catch (e) { X.laeuft = false; if (b) { b.disabled = false; b.textContent = alt; } return fehler(e.message || "Fehler beim Speichern."); }
  X.laeuft = false;
  const nach = (X.form && X.form.danach) || danach; X.close();
  await X.reload(text);
  if (nach) nach(res);
};
const loeschen = async (liste, id, frage, text) => { if (!confirm(frage)) return;
  try { await X.api.del(liste, id); } catch (e) { return fehler(e.message || "Fehler beim Löschen."); }
  X.close(); X.reload(text); };
// Kürzel der angemeldeten Person für «Leadbbz»: zuletzt gewählter Wert, sonst der Wert, der zu den Initialen passt
const meinLead = (liste, feld) => { const cs = (X.choices[liste] || {})[feld] || []; let v = ""; try { v = localStorage.getItem("tmx-leadbbz") || ""; } catch (e) {}
  if (cs.includes(v)) return v; const n = U.meName(), ini = n.split(/[\s,]+/).filter(Boolean).map((w) => w[0]).join("").toUpperCase();
  return cs.find((c) => c.toUpperCase() === ini || c.toUpperCase() === ini.split("").reverse().join("")) || ""; };
const merkeLead = (v) => { if (v) try { localStorage.setItem("tmx-leadbbz", v); } catch (e) {} };
X.meinLead = meinLead;

// Auswahl «Kunde» und «Kontakt». Ist ein Kunde gewählt, zeigt die Kontaktliste nur dessen Personen.
const firmaOpt = (sel) => '<option value="">Alle Kunden</option>' + firmen().map((f) => '<option value="' + f.id + '"' + (f.id === Number(sel) ? " selected" : "") + ">" + esc(f.title) + (f.ort ? " · " + esc(f.ort) : "") + "</option>").join("");
const kontaktOpt = (fid, sel) => { const alle = state.data.contacts.filter((c) => !c.archiviert || c.id === Number(sel)), o = (c) => '<option value="' + c.id + '"' + (c.id === Number(sel) ? " selected" : "") + ">" + esc(kName(c)) + (c.funktion ? ", " + esc(c.funktion) : "") + "</option>";
  if (fid) return '<option value="">Bitte wählen</option>' + alle.filter((c) => c.firmaLookupId === Number(fid)).sort(kSort).map(o).join("");
  const g = new Map(); alle.forEach((c) => { const k = c.firmaLookupId || 0; if (!g.has(k)) g.set(k, []); g.get(k).push(c); });
  const namen = (k) => k ? ((firma(k) || {}).title || "") : "￿";
  return '<option value="">Bitte wählen</option>' + [...g.keys()].sort((a, b) => namen(a).localeCompare(namen(b), "de")).map((k) => '<optgroup label="' + esc(k ? namen(k) || "Firma " + k : "Ohne Firma") + '">' + g.get(k).sort(kSort).map(o).join("") + "</optgroup>").join(""); };
const kundeUndKontakt = (st, fest) => '<div class="tmx-f2">' + lab("Kunde", '<select class="tmx-in" id="tmx-x-firma" onchange="TMX.formFirma(this.value)"' + (fest ? " disabled" : "") + ">" + firmaOpt(st.firmaId) + "</select>") +
  lab("Kontakt *", '<select class="tmx-in" id="tmx-x-kontakt"' + (fest ? " disabled" : "") + ">" + kontaktOpt(st.firmaId, st.kontaktId) + "</select>") + '</div><div id="tmx-x-leer">' + ohneKontakt(st, fest) + "</div>";
const ohneKontakt = (st, fest) => !fest && st.firmaId && !state.data.contacts.some((c) => c.firmaLookupId === st.firmaId && !c.archiviert)
  ? '<div class="tmx-hint" style="padding:0">Bei diesem Kunden ist noch kein Kontakt erfasst. <button class="tmx-btn link" onclick="TMX.formNeuerKontakt()">Kontakt jetzt erfassen</button></div>' : "";
// Wechsel des Kunden im Formular: nur die abhängigen Teile neu aufbauen, damit getippter Text erhalten bleibt
X.formFirma = (v) => { const st = X.form; if (!st) return; st.firmaId = Number(v) || null; st.kontaktId = null;
  const k = document.getElementById("tmx-x-kontakt"); if (k) k.innerHTML = kontaktOpt(st.firmaId, null);
  const l = document.getElementById("tmx-x-leer"); if (l) l.innerHTML = ohneKontakt(st, false);
  if (st.typ === "akt") { st.tags = st.tags.filter((id) => { const p = U.proj(id); return p && p.firmaLookupId === st.firmaId; }); tagsZeichnen(); } };

// ── Firma ──────────────────────────────────────────────────────────────
X.firmaOpen = (id) => {
  const r = id ? raw("firms", id) : null; if (id && !r) return X.msg("Firma nicht gefunden.", "error");
  X.form = { typ: "firma", id: id || null, merk: {} };
  const v = (k, d) => r ? (r[k] == null ? "" : r[k]) : (d || ""), hat = (n) => X.hat("firms", n);
  const kats = (X.choices.firms || {}).Kategorie || [], kat = v("Kategorie", "Kunde");
  X.modal(rahmen(id ? "Firma bearbeiten" : "Firma erfassen", id ? v("Title") : "Neue Firma im CRM",
    lab("Firmenname *", inp("tmx-fi-name", v("Title"), "text", ' placeholder="z. B. Beispielbank AG"')) +
    lab("Adresse", inp("tmx-fi-adr", v("Adresse"))) +
    '<div class="tmx-f2">' + lab("PLZ", inp("tmx-fi-plz", v("PLZ"))) + lab("Ort", inp("tmx-fi-ort", v("Ort"))) + "</div>" +
    '<div class="tmx-f2">' + lab("Land", inp("tmx-fi-land", v("Land", "Schweiz"))) + lab("Hauptnummer", inp("tmx-fi-tel", v("Hauptnummer"), "tel")) + "</div>" +
    '<div class="tmx-f2">' + (hat("Kategorie") ? lab("Kategorie *", kats.length ? wahl("tmx-fi-kat", "firms", "Kategorie", kat, "— bitte wählen —") : X.sel("tmx-fi-kat", kat, [["", "— bitte wählen —"], ["Kunde", "Kunde"], ["Lieferant", "Lieferant"], ["Übrige", "Übrige"]])) : "") +
      (hat("Klassifizierung") ? lab("Klassifizierung", wahl("tmx-fi-kl", "firms", "Klassifizierung", v("Klassifizierung"))) : "") + "</div>" +
    (hat("VIP") ? haken("tmx-fi-vip", U.ja(v("VIP")), "VIP") : ""),
    knoepfe("TMX.firmaSave()")));
  if (!id) fokus("tmx-fi-name");
};
X.firmaSave = () => { const st = X.form, titel = val("tmx-fi-name"), hat = (n) => X.hat("firms", n);
  if (!titel) return fehler("Bitte den Firmennamen eingeben.");
  if (hat("Kategorie") && !val("tmx-fi-kat")) return fehler("Bitte eine Kategorie wählen (Kunde, Lieferant oder Übrige).");
  if (!st.id && !st.merk.id && state.data.firms.some((f) => f.title.trim().toLowerCase() === titel.toLowerCase())) return fehler("Eine Firma mit diesem Namen gibt es schon. Bitte dort weiterarbeiten oder den Namen ergänzen, zum Beispiel mit dem Ort.");
  const f = { Adresse: val("tmx-fi-adr") || null, PLZ: val("tmx-fi-plz") || null, Ort: val("tmx-fi-ort") || null, Land: val("tmx-fi-land") || null, Hauptnummer: val("tmx-fi-tel") || null };
  if (hat("Kategorie")) f.Kategorie = val("tmx-fi-kat"); if (hat("Klassifizierung")) f.Klassifizierung = val("tmx-fi-kl") || ""; if (hat("VIP")) f.VIP = chk("tmx-fi-vip");
  sichern(async () => { if (st.id) return aendern("firms", L.firms, st.id, Object.assign({ Title: titel }, f)); return X.api.create(L.firms, titel, null, f, st.merk); },
    st.id ? "Firma gespeichert." : "Firma erfasst.", (fid) => ctrl.openFirma(fid));
};

// ── Kontakt ────────────────────────────────────────────────────────────
X.kontaktOpen = (o) => { o = o || {};
  const r = o.id ? raw("contacts", o.id) : null, c = o.id ? U.contact(o.id) : null; if (o.id && (!r || !c)) return X.msg("Kontakt nicht gefunden.", "error");
  const fid = c ? c.firmaLookupId : (o.firmaId || null), hat = (n) => X.hat("contacts", n), v = (k) => r ? (r[k] == null ? "" : r[k]) : "";
  X.form = { typ: "kontakt", id: o.id || null, merk: {}, danach: o.danach || null, sgfAlt: arr(r && r.SGF), sgf: arr(r && r.SGF) };
  const sgf = ((X.choices.contacts || {}).SGF || []).slice(); X.form.sgf.forEach((s) => { if (!sgf.includes(s)) sgf.push(s); });
  X.modal(rahmen(o.id ? "Kontakt bearbeiten" : "Kontakt erfassen", o.id ? kName(c) : (fid && firma(fid) ? firma(fid).title : "Neuer Kontakt im CRM"),
    '<div class="tmx-f2">' + lab("Nachname *", inp("tmx-ko-nn", v("Title"))) + lab("Vorname", inp("tmx-ko-vn", v("Vorname"))) + "</div>" +
    '<div class="tmx-f2">' + (hat("Anrede") ? lab("Anrede", wahl("tmx-ko-anr", "contacts", "Anrede", v("Anrede"))) : "") +
      lab("Firma *", '<select class="tmx-in" id="tmx-ko-firma"><option value="">Bitte wählen</option>' + firmen().map((f) => '<option value="' + f.id + '"' + (f.id === fid ? " selected" : "") + ">" + esc(f.title) + "</option>").join("") + "</select>") + "</div>" +
    '<div class="tmx-f2">' + lab("Funktion", inp("tmx-ko-fkt", v("Funktion"))) + (hat("Rolle") ? lab("Rolle", wahl("tmx-ko-rolle", "contacts", "Rolle", v("Rolle"))) : "") + "</div>" +
    '<div class="tmx-f2">' + lab("E-Mail 1", inp("tmx-ko-m1", v("Email1"), "email")) + (hat("Email2") ? lab("E-Mail 2", inp("tmx-ko-m2", v("Email2"), "email")) : "") + "</div>" +
    '<div class="tmx-f2">' + lab("Direktwahl", inp("tmx-ko-dw", v("Direktwahl"), "tel")) + lab("Mobile", inp("tmx-ko-mob", v("Mobile"), "tel")) + "</div>" +
    '<div class="tmx-f2">' + (hat("Geburtstag") ? lab("Geburtstag", inp("tmx-ko-geb", U.dat(v("Geburtstag")), "date")) : "") + (hat("Leadbbz0") ? lab("Lead bbz", wahl("tmx-ko-lead", "contacts", "Leadbbz0", v("Leadbbz0"))) : "") + "</div>" +
    (hat("SGF") && sgf.length ? '<div class="tmx-f"><span>SGF (auch mehrere)</span><div class="tmx-chips">' + sgf.map((s, i) => '<button type="button" class="' + (X.form.sgf.includes(s) ? "on" : "") + '" aria-pressed="' + X.form.sgf.includes(s) + '" data-sgf="' + esc(s) + '" onclick="TMX.sgfToggle(this)">' + esc(s) + "</button>").join("") + "</div></div>" : "") +
    (hat("Kommentar") ? lab("Kommentar", '<textarea class="tmx-in" id="tmx-ko-kom" rows="3" style="resize:vertical">' + esc(v("Kommentar")) + "</textarea>") : "") +
    (hat("Archiviert") ? haken("tmx-ko-arch", U.ja(v("Archiviert")), "Archiviert (erscheint nicht mehr in den Listen)") : "") +
    '<div class="tmx-hint" style="padding:0">Events und Neujahrskarten dieses Kontakts werden weiterhin in der CRM-App gepflegt. Sie bleiben beim Speichern unverändert.</div>',
    knoepfe("TMX.kontaktSave()")));
  if (!o.id) fokus("tmx-ko-nn");
};
X.sgfToggle = (b) => { const st = X.form, s = b.dataset.sgf, an = !st.sgf.includes(s); st.sgf = an ? st.sgf.concat([s]) : st.sgf.filter((x) => x !== s); b.classList.toggle("on", an); b.setAttribute("aria-pressed", an); };
X.kontaktSave = () => { const st = X.form, nn = val("tmx-ko-nn"), fid = Number(val("tmx-ko-firma")) || null, hat = (n) => X.hat("contacts", n);
  if (!nn) return fehler("Bitte den Nachnamen eingeben.");
  if (!fid) return fehler("Bitte eine Firma zuweisen.");
  // Eine bestehende Adresse in alter Schreibweise darf das Speichern anderer Angaben nicht verhindern
  const alt = (st.id && raw("contacts", st.id)) || {};
  if ([[val("tmx-ko-m1"), alt.Email1], [val("tmx-ko-m2"), alt.Email2]].some(([m, a]) => m && m !== String(a || "").trim() && !/^\S+@\S+\.\S+$/.test(m))) return fehler("Bitte die E-Mail-Adresse prüfen.");
  const f = { Vorname: val("tmx-ko-vn") || null, Funktion: val("tmx-ko-fkt") || null, Email1: val("tmx-ko-m1") || null, Direktwahl: val("tmx-ko-dw") || null, Mobile: val("tmx-ko-mob") || null };
  if (hat("Anrede")) f.Anrede = val("tmx-ko-anr") || ""; if (hat("Rolle")) f.Rolle = val("tmx-ko-rolle") || ""; if (hat("Leadbbz0")) f.Leadbbz0 = val("tmx-ko-lead") || "";
  if (hat("Email2")) f.Email2 = val("tmx-ko-m2") || null; if (hat("Kommentar")) f.Kommentar = val("tmx-ko-kom") || null;
  if (hat("Geburtstag")) f.Geburtstag = U.sp(val("tmx-ko-geb")); if (hat("Archiviert")) f.Archiviert = chk("tmx-ko-arch");
  // SGF nur mitschicken, wenn die Auswahl geändert wurde
  if (hat("SGF") && (st.sgf.length !== st.sgfAlt.length || st.sgf.some((s) => !st.sgfAlt.includes(s)))) { f["SGF@odata.type"] = "Collection(Edm.String)"; f.SGF = st.sgf.slice(); }
  sichern(async () => { if (st.id) return aendern("contacts", L.contacts, st.id, Object.assign({ Title: nn, FirmaLookupId: fid }, f)); return X.api.create(L.contacts, nn, { FirmaLookupId: fid }, f, st.merk); },
    st.id ? "Kontakt gespeichert." : "Kontakt erfasst.");
};
// Aus einem Aktivitäts- oder Aufgabenformular heraus einen Kontakt erfassen und danach mit dem Entwurf weiterfahren
X.formNeuerKontakt = () => { const st = X.form; if (!st) return;
  const entwurf = st.typ === "akt" ? { firmaId: st.firmaId, tags: st.tags, text: val("tmx-ak-text"), datum: val("tmx-ak-datum"), art: val("tmx-ak-art"), lead: val("tmx-ak-lead"), pb: chk("tmx-ak-pb") }
    : { firmaId: st.firmaId, titel: val("tmx-au-titel"), deadline: val("tmx-au-due"), status: val("tmx-au-status"), lead: val("tmx-au-lead") };
  const weiter = st.typ === "akt" ? X.aktOpen : X.aufgOpen;
  X.kontaktOpen({ firmaId: st.firmaId, danach: (kid) => weiter({ firmaId: entwurf.firmaId, kontaktId: kid, entwurf }) });
};

// ── Aktivität (Gespräch, Telefonat, Besuch, Notiz) ─────────────────────
const tagsHtml = (st) => { if (!X.feat.notizProjekte) return ""; const f = st.firmaId;
  const ps = f ? state.enriched.projekte.filter((p) => p.firmaLookupId === f && (!p.archiviert || st.tags.includes(p.id))) : [];
  return '<div class="tmx-f"><span>Projekte dieses Kunden (optional, auch mehrere)</span>' + (!f ? '<div class="tmx-hint" style="padding:0">Zuerst einen Kunden wählen.</div>' : ps.length ? '<div class="tmx-chips">' + ps.map((p) => '<button type="button" class="' + (st.tags.includes(p.id) ? "on" : "") + '" aria-pressed="' + st.tags.includes(p.id) + '" onclick="TMX.aktTag(' + p.id + ')">' + esc(U.pLabel(p)) + "</button>").join("") + "</div>"
    : '<div class="tmx-hint" style="padding:0">Dieser Kunde hat kein laufendes Projekt. Die Aktivität wird nur beim Kunden gespeichert.</div>') + "</div>"; };
const tagsZeichnen = () => { const el = document.getElementById("tmx-ak-tags"); if (el) el.innerHTML = tagsHtml(X.form); };
X.aktTag = (id) => { const st = X.form; st.tags = st.tags.includes(id) ? st.tags.filter((x) => x !== id) : st.tags.concat([id]); tagsZeichnen();
  const pb = document.getElementById("tmx-ak-pb"); if (pb && st.tags.length) pb.checked = true; };
X.aktOpen = (o) => { o = o || {};
  const n = o.id ? X.d.notizen.find((y) => y.id === o.id) : null; if (o.id && !n) return X.msg("Aktivität nicht gefunden.", "error");
  const e = o.entwurf || {}, kid = n ? n.kontaktId : (o.kontaktId || null), kc = kid ? U.contact(kid) : null, fid = n ? n.firmaId : (o.firmaId || (kc ? kc.firmaLookupId : null));
  const st = X.form = { typ: "akt", id: o.id || null, merk: {}, firmaId: fid || null, kontaktId: kid, tags: n ? n.projekte.slice() : (e.tags || (o.projektId ? [o.projektId] : [])) };
  const hat = (k) => X.hat("history", k), f = fid ? firma(fid) : null;
  // Aus einem Projekt heraus heisst die Aktivität «Notiz zum Projekt». Gespeichert wird sie gleich.
  const zp = !n && o.projektId ? U.proj(o.projektId) : null;
  X.modal(rahmen(n ? "Aktivität bearbeiten" : zp ? "Notiz im CRM erfassen" : "Aktivität erfassen", zp ? zp.title + (f ? " · " + f.title : "") : f ? f.title : "Gespräch, Telefonat, Besuch oder Notiz",
    lab("Notiz", '<textarea class="tmx-in" id="tmx-ak-text" rows="6" placeholder="Was wurde besprochen?" style="font-size:14px;line-height:1.5;resize:vertical">' + esc(n ? n.text : (e.text || "")) + "</textarea>") +
    kundeUndKontakt(st, !!n) +
    '<div class="tmx-f2">' + lab("Datum *", inp("tmx-ak-datum", n ? n.datum : (e.datum || U.today()), "date")) + (hat("Kontaktart") ? lab("Kontaktart", wahl("tmx-ak-art", "history", "Kontaktart", n ? n.typ : (e.art || ""))) : "") +
      (hat("Leadbbz") ? lab("Lead bbz", wahl("tmx-ak-lead", "history", "Leadbbz", n ? n.lead : (e.lead || meinLead("history", "Leadbbz")))) : "") + "</div>" +
    (hat("Projektbezug") ? haken("tmx-ak-pb", n ? n.projektbezug : (e.pb != null ? e.pb : st.tags.length > 0), "Mit Projektbezug") : "") +
    '<div id="tmx-ak-tags">' + tagsHtml(st) + "</div>",
    knoepfe("TMX.aktSave()", n ? "TMX.aktDel()" : "")));
  if (!n) fokus("tmx-ak-text");
};
X.aktSave = () => { const st = X.form, text = val("tmx-ak-text"), datum = val("tmx-ak-datum"), kid = st.id ? st.kontaktId : Number(val("tmx-x-kontakt")) || null, hat = (k) => X.hat("history", k);
  const art = val("tmx-ak-art"), lead = val("tmx-ak-lead");
  if (!text && !art) return fehler("Bitte eine Notiz schreiben oder eine Kontaktart wählen.");
  if (!kid && !st.id) return fehler("Bitte einen Kontakt wählen. Über den Kontakt wird die Aktivität dem Kunden zugeordnet.");
  if (!datum) return fehler("Bitte ein Datum wählen.");
  merkeLead(lead);
  const f = { Datum: U.sp(datum) };
  // Ist ein Projekt gewählt, hat die Notiz Projektbezug: Beide Angaben sagen dasselbe
  if (hat("Projektbezug")) f.Projektbezug = chk("tmx-ak-pb") || (X.feat.notizProjekte && st.tags.length > 0);
  if (hat("Kontaktart") && (st.id || art)) f.Kontaktart = art || "";
  if (hat("Leadbbz") && (st.id || lead)) f.Leadbbz = lead || "";
  if (st.id || text) f.Notizen = text || null;
  if (X.feat.notizProjekte && (st.id || st.tags.length)) f.TMProjektIds = U.idText(st.tags);
  const k = st.tags.length;
  sichern(async () => { if (st.id) return aendern("history", L.history, st.id, f); return X.api.create(L.history, "Aktivitaet-" + datum, { NachnameLookupId: kid }, f, st.merk); },
    st.id ? "Aktivität gespeichert." : "Aktivität erfasst. Sie steht beim Kunden" + (X.feat.notizProjekte && k ? " und in " + k + (k === 1 ? " Projekt." : " Projekten.") : "."));
};
X.aktDel = () => loeschen(L.history, X.form.id, "Diese Aktivität wirklich löschen? Das lässt sich nicht rückgängig machen.", "Aktivität gelöscht.");
// Ansehen: ungekürzter Text, Löschen gibt es nur im Bearbeiten
X.aktShow = (id) => { const n = X.d.notizen.find((y) => y.id === id); if (!n) return; const f = n.firmaId ? firma(n.firmaId) : null, ps = n.projekte.map(U.proj).filter(Boolean);
  const zeile = (k, v) => v ? '<div class="tmx-row"><span>' + k + "</span><span>" + v + "</span></div>" : "";
  X.form = null;
  X.modal('<div class="tmx-modal" role="dialog" aria-modal="true" aria-label="Aktivität"><div class="tmx-modal-h"><div><b>Aktivität vom ' + U.dmy(n.datum) + "</b><small>" + esc(f ? f.title : "") + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b"><div>' + zeile("Kontakt", esc(n.kontaktId ? U.name(n.kontaktId) : "ohne Kontakt")) + zeile("Kontaktart", esc(n.typ)) + zeile("Lead bbz", esc(n.lead)) + zeile("Projektbezug", n.projektbezug ? "ja" : "") +
    (ps.length ? zeile("Projekte", ps.map((p) => '<button class="tmx-z blue tmx-ptag" onclick="TMX.close();ctrl.openProjekt(' + p.id + ')">' + esc(U.pLabel(p)) + "</button>").join(" ")) : "") + "</div>" +
    '<div class="tmx-volltext">' + (n.text ? esc(n.text) : '<span class="tmx-mute">Keine Notiz erfasst.</span>') + "</div></div>" +
    '<div class="tmx-modal-f"><button class="tmx-btn" onclick="TMX.close()">Schliessen</button><button class="tmx-btn pri" onclick="TMX.aktOpen({id:' + n.id + '})">Bearbeiten</button></div></div>');
};
// Eine Aktivität in einer Liste. «ohne» blendet das Projekt aus, in dem die Liste steht.
X.aktHtml = (n, ohne) => { const ps = n.projekte.filter((x) => x !== ohne).map(U.proj).filter(Boolean);
  return '<div class="tmx-note klick" role="button" tabindex="0" onclick="TMX.aktShow(' + n.id + ')" onkeydown="if(event.key===\'Enter\')TMX.aktShow(' + n.id + ')"><small>' + U.dmy(n.datum) + " · " + esc(n.kontaktId ? U.name(n.kontaktId) : "ohne Kontakt") +
    (n.typ ? ' <span class="tmx-typ">' + esc(n.typ) + "</span>" : "") + (n.lead ? " · " + esc(n.lead) : "") + "</small><p>" + (n.text ? esc(n.text) : '<span class="tmx-mute">ohne Notiz</span>') + "</p>" +
    (ps.length ? '<div class="tmx-tags">' + (ohne ? '<span class="tmx-hint" style="padding:0">Steht auch bei:</span>' : "") + ps.map((p) => '<button class="tmx-z blue tmx-ptag" onclick="event.stopPropagation();TMX.close();ctrl.openProjekt(' + p.id + ')">' + esc(U.pLabel(p)) + "</button>").join("") + "</div>" : "") + "</div>"; };

// ── Aufgabe beim Kunden (CRM-Aufgabe) ──────────────────────────────────
X.aufgOpen = (o) => { o = o || {};
  const t = o.id ? state.data.tasks.find((y) => y.id === o.id) : null; if (o.id && !t) return X.msg("Aufgabe nicht gefunden.", "error");
  const e = o.entwurf || {}, kid = t ? t.kontaktId : (o.kontaktId || null), kc = kid ? U.contact(kid) : null, fid = o.firmaId || (kc ? kc.firmaLookupId : null);
  const st = X.form = { typ: "aufg", id: o.id || null, merk: {}, firmaId: fid || null, kontaktId: kid }, hat = (k) => X.hat("tasks", k), f = fid ? firma(fid) : null;
  const cs = (X.choices.tasks || {}).Status || [], start = cs.find(istOffen) || "";
  X.modal(rahmen(t ? "Aufgabe bearbeiten" : "Aufgabe erfassen", f ? f.title : "Aufgabe beim Kunden",
    lab("Was ist zu tun? *", inp("tmx-au-titel", t ? t.title : (e.titel || ""), "text", ' placeholder="z. B. Offerte nachfassen"')) +
    kundeUndKontakt(st, !!t) +
    '<div class="tmx-f2">' + (hat("Deadline") ? lab("Fällig am", inp("tmx-au-due", t ? U.dat(t.deadline) : (e.deadline || ""), "date")) : "") + (hat("Status") ? lab("Status", wahl("tmx-au-status", "tasks", "Status", t ? t.status : (e.status || start))) : "") +
      (hat("Leadbbz") ? lab("Lead bbz", wahl("tmx-au-lead", "tasks", "Leadbbz", t ? t.leadbbz : (e.lead || meinLead("tasks", "Leadbbz")))) : "") + "</div>",
    knoepfe("TMX.aufgSave()", t ? "TMX.aufgDel()" : "")));
  if (!t) fokus("tmx-au-titel");
};
X.aufgSave = () => { const st = X.form, titel = val("tmx-au-titel"), kid = st.id ? st.kontaktId : Number(val("tmx-x-kontakt")) || null, hat = (k) => X.hat("tasks", k);
  if (!titel) return fehler("Bitte beschreiben, was zu tun ist.");
  if (!kid && !st.id) return fehler("Bitte einen Kontakt wählen. Über den Kontakt wird die Aufgabe dem Kunden zugeordnet.");
  const due = val("tmx-au-due"), status = val("tmx-au-status"), lead = val("tmx-au-lead"), f = {}; merkeLead(lead);
  if (hat("Deadline") && (st.id || due)) f.Deadline = U.sp(due);
  if (hat("Status") && (st.id || status)) f.Status = status || "";
  if (hat("Leadbbz") && (st.id || lead)) f.Leadbbz = lead || "";
  sichern(async () => { if (st.id) return aendern("tasks", L.tasks, st.id, Object.assign({ Title: titel }, f)); return X.api.create(L.tasks, titel, { NameLookupId: kid }, f, st.merk); },
    st.id ? "Aufgabe gespeichert." : "Aufgabe erfasst.");
};
X.aufgDel = () => loeschen(L.tasks, X.form.id, "Diese Aufgabe wirklich löschen? Das lässt sich nicht rückgängig machen.", "Aufgabe gelöscht.");
// Abhaken: der erste «erledigt»-Wert aus SharePoint, beim Wiederöffnen der erste offene
X.aufgToggle = (id) => { const t = state.data.tasks.find((y) => y.id === id); if (!t) return; const cs = (X.choices.tasks || {}).Status || [], war = istOffen(t.status);
  const neu = war ? (cs.find((s) => !istOffen(s)) || "erledigt") : (cs.find(istOffen) || "offen");
  return X.run(() => X.api.patchGeprueft(L.tasks, id, { Status: (raw("tasks", id) || {}).Status }, { Status: neu }), war ? "Aufgabe erledigt." : "Aufgabe ist wieder offen."); };

// ── Firmenseite: Stammdaten, Kontakte, Aufgaben und Aktivitäten mit Erfassen und Ändern ──
X.fd = { id: null };
// Ansehen: alle Angaben eines Kontakts, seine offenen Aufgaben und die letzten Aktivitäten. Geändert wird im Formular.
X.kontaktShow = (id) => { const c = state.data.contacts.find((y) => y.id === Number(id)); if (!c) return;
  const rk = raw("contacts", c.id) || {}, f = firma(c.firmaLookupId), t0 = U.today(), privat = !!f && f.title.trim().toLowerCase() === "privatpersonen";
  const mail = (m) => m ? '<a href="mailto:' + esc(m) + '">' + esc(m) + "</a>" : "", nr = (n) => String(n).replace(/[^\d+]/g, ""), tel = (n) => n ? '<a href="tel:' + esc(nr(n)) + '">' + esc(n) + "</a>" : "";
  const zeile = (k, v) => v ? "<dt>" + k + "</dt><dd>" + v + "</dd>" : "";
  const block = (titel, html, leer) => '<section class="tmx-kblock"><h4>' + titel + "</h4>" + (html ? "<dl>" + html + "</dl>" : '<p class="tmx-hint" style="padding:0">' + leer + "</p>") + "</section>";
  const offene = state.data.tasks.filter((t) => t.kontaktId === c.id && istOffen(t.status)).sort((a, b) => (U.dat(a.deadline) || "9") < (U.dat(b.deadline) || "9") ? -1 : 1);
  const akt = X.d.notizen.filter((n) => n.kontaktId === c.id).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const teil = (titel, n, html) => '<div class="tmx-ksec"><h4>' + titel + ' <span class="cnt">' + n + "</span></h4>" + html + "</div>";
  const aHtml = offene.map((t) => { const d = U.dat(t.deadline), spaet = d && d < t0;
    return '<button class="tmx-kzeile" onclick="TMX.aufgOpen({id:' + t.id + '})"><b>' + esc(t.title) + '</b><small class="' + (spaet ? "late" : "") + '">' + (d ? (spaet ? "überfällig seit " : "fällig am ") + U.dm(d) : "ohne Termin") + "</small></button>"; }).join("");
  // Schnell erreichen: ein Knopf je Weg, der erfasst ist
  const weg = (href, symbol, text) => '<a class="tmx-btn tmx-kweg" href="' + esc(href) + '">' + icon(symbol) + "<span>" + text + "</span></a>";
  const wege = (c.email1 ? weg("mailto:" + c.email1, "mail", "E-Mail schreiben") : "") + (c.direktwahl ? weg("tel:" + nr(c.direktwahl), "telefon", "Direktwahl anrufen") : "") + (c.mobile ? weg("tel:" + nr(c.mobile), "handy", "Mobile anrufen") : "");
  // Die Adresse gehört im CRM zur Firma, nicht zur Person. Bei «Privatpersonen» steht sie im Kommentar.
  const adr = f && !privat ? [f.adresse, [f.plz, f.ort].filter(Boolean).join(" "), f.land].filter(Boolean) : [];
  const adresse = !f ? "" : privat ? "" : '<section class="tmx-kblock"><h4>Adresse</h4><address id="tmx-k-adr"><button class="tmx-klink" onclick="TMX.close();ctrl.openFirma(' + f.id + ')">' + esc(f.title) + "</button>" +
    (adr.length ? adr.map((z) => "<span>" + esc(z) + "</span>").join("") : '<span class="tmx-mute">Bei dieser Firma ist noch keine Adresse erfasst.</span>') + "</address>" +
    (adr.length ? "" : '<button class="tmx-btn link" onclick="TMX.firmaOpen(' + f.id + ')">Adresse bei der Firma erfassen</button>') + "</section>";
  X.form = null;
  X.modal('<div class="tmx-modal tmx-kontakt" role="dialog" aria-modal="true" aria-label="Kontakt"><div class="tmx-modal-h"><div class="tmx-kkopf"><span class="tmx-av gross">' + esc(((c.vorname || "").charAt(0) + (c.nachname || "").charAt(0)).toUpperCase() || "?") + "</span><div><b>" + esc(kName(c)) + (c.archiviert ? ' <span class="tmx-z gray">archiviert</span>' : "") + "</b><small>" +
      esc([c.funktion, c.rolle].filter(Boolean).join(" · ")) + "</small>" + (f ? '<small><a class="tmx-klink" id="tmx-k-firma" href="#" onclick="TMX.close();ctrl.openFirma(' + f.id + ');return false">' + esc(f.title) + "</a>" + (f.ort && !privat ? " · " + esc(f.ort) : "") + "</small>" : "") + '</div></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b">' + (wege ? '<div class="tmx-kwege">' + wege + "</div>" : "") +
    // Links: wie erreiche ich die Person und wer ist sie. Rechts: wo sitzt sie, und was ist als Kommentar erfasst.
    '<div class="tmx-kgrid"><div>' + block("Erreichbar", zeile("E-Mail", [mail(c.email1), mail(rk.Email2)].filter(Boolean).join("<br>")) + zeile("Direktwahl", tel(c.direktwahl)) + zeile("Mobile", tel(c.mobile)) + zeile("Zentrale", f && !privat ? tel(f.hauptnummer) : ""), "Weder E-Mail noch Telefon erfasst.") +
      block("Zur Person", zeile("Anrede", esc(rk.Anrede || "")) + zeile("Geburtstag", rk.Geburtstag ? U.dmy(U.dat(rk.Geburtstag)) : "") + zeile("Lead bbz", esc(rk.Leadbbz0 || "")) + zeile("SGF", arr(rk.SGF).map((x) => '<span class="tmx-z gray">' + esc(x) + "</span>").join(" ")), "Keine weiteren Angaben erfasst.") + "</div><div>" + adresse +
      (rk.Kommentar ? '<section class="tmx-kblock"><h4>' + (privat ? "Adresse und Notizen" : "Kommentar") + '</h4><p class="tmx-ktext">' + esc(rk.Kommentar) + "</p></section>" : "") + "</div></div>" +
    teil("Offene Aufgaben", offene.length, aHtml || '<div class="tmx-hint" style="padding:2px 0">Keine offene Aufgabe.</div>') +
    teil("Aktivitäten", akt.length, akt.length ? akt.slice(0, 5).map((n) => X.aktHtml(n, null)).join("") + (akt.length > 5 ? '<div class="tmx-hint" style="padding:6px 0 0">Die übrigen ' + (akt.length - 5) + " stehen auf der Firmenseite.</div>" : "") : '<div class="tmx-hint" style="padding:2px 0">Noch keine Aktivität erfasst.</div>') + "</div>" +
    '<div class="tmx-modal-f"><button class="tmx-btn" style="margin-right:auto" onclick="TMX.aktOpen({kontaktId:' + c.id + ",firmaId:" + (c.firmaLookupId || "null") + '})">+ Aktivität</button><button class="tmx-btn" onclick="TMX.aufgOpen({kontaktId:' + c.id + ",firmaId:" + (c.firmaLookupId || "null") + '})">+ Aufgabe</button>' +
    '<button class="tmx-btn pri" id="tmx-ko-bearb" onclick="TMX.kontaktOpen({id:' + c.id + '})">Bearbeiten</button></div></div>');
};
X.fdSet = (k, v) => { X.fd[k] = v; ctrl.render(); };
const mehr = (k, an, textAn, textAus) => '<button class="tmx-btn link tmx-mehr" onclick="TMX.fdSet(\'' + k + "'," + !an + ')">' + (an ? textAus : textAn) + "</button>";
const kontaktZeile = (c) => '<div class="tmx-krow klick' + (c.archiviert ? " arch" : "") + '" onclick="if(!event.target.closest(\'a,button\'))TMX.kontaktShow(' + c.id + ')"><span class="tmx-av">' + esc(((c.vorname || "").charAt(0) + (c.nachname || "").charAt(0)).toUpperCase() || "?") + '</span><div class="main"><b><button class="tmx-klink" onclick="TMX.kontaktShow(' + c.id + ')">' + esc(kName(c)) + "</button>" + (c.archiviert ? ' <span class="tmx-z gray">archiviert</span>' : "") + "</b><small>" + esc([c.funktion, c.rolle].filter(Boolean).join(" · ")) + "</small>" +
  ([c.email1, c.direktwahl, c.mobile].some(Boolean) ? "<small>" + [c.email1 ? '<a href="mailto:' + esc(c.email1) + '">' + esc(c.email1) + "</a>" : "", c.direktwahl ? '<a href="tel:' + esc(c.direktwahl.replace(/\s/g, "")) + '">' + esc(c.direktwahl) + "</a>" : "", c.mobile ? '<a href="tel:' + esc(c.mobile.replace(/\s/g, "")) + '">' + esc(c.mobile) + "</a>" : ""].filter(Boolean).join(" · ") + "</small>" : "") +
  '</div><button class="tmx-btn tmx-edit" onclick="TMX.kontaktOpen({id:' + c.id + '})" aria-label="' + esc(kName(c)) + ' bearbeiten">Bearbeiten</button></div>';
const aufgabeZeile = (t, t0) => { const off = istOffen(t.status), d = U.dat(t.deadline), spaet = off && d && d < t0;
  return '<div class="tmx-taskrow"><label class="tmx-task' + (off ? "" : " done") + '"><input type="checkbox"' + (off ? "" : " checked") + ' onchange="TMX.aufgToggle(' + t.id + ')" aria-label="' + (off ? "Als erledigt markieren" : "Wieder öffnen") + '"><span><b>' + esc(t.title) + '</b><small class="' + (spaet ? "late" : "") + '">' +
    esc([U.name(t.kontaktId), off ? (d ? (spaet ? "überfällig seit " : "fällig am ") + U.dm(d) : "ohne Termin") : (t.status || "erledigt"), t.leadbbz].filter(Boolean).join(" · ")) + "</small></span></label>" +
    '<button class="tmx-btn tmx-edit" onclick="TMX.aufgOpen({id:' + t.id + '})" aria-label="Aufgabe bearbeiten">Bearbeiten</button></div>'; };
X.aufgZeile = aufgabeZeile;
// Firmenliste: Ein Klick auf eine Firma öffnet direkt ihre Seite. Die bestehende App wählt die Zeile nur aus und zeigt eine Zwischenspalte.
const zurFirma = (e) => { const z = e.target.closest && e.target.closest("[data-action='fi-select']"); if (!z) return false;
  e.stopPropagation(); e.preventDefault(); ctrl.openFirma(Number(z.dataset.id)); return true; };
document.addEventListener("click", zurFirma, true);
document.addEventListener("keydown", (e) => { if (e.key === "Enter") zurFirma(e); }, true);

// Firmenliste nach Kategorie: Am Anfang stehen nur die Kunden. Lieferanten und Übrige liegen einen Klick daneben.
// Eine Firma ohne Kategorie zählt zu den Kunden, damit keine Firma aus der Liste fällt.
X.fiKat = "Kunde";
const MEHRZ = { Kunde: "Kunden", Lieferant: "Lieferanten" };
const katListe = () => { const cs = ((X.choices.firms || {}).Kategorie || []).slice(); return cs.length ? cs : ["Kunde", "Lieferant", "Übrige"]; };
const katVon = (id) => String((raw("firms", id) || {}).Kategorie || "").trim() || "Kunde";
const mitKat = () => X.hat("firms", "Kategorie") && (state.raw.firms || []).some((f) => f.Kategorie);
X.fiKatSet = (k) => { X.fiKat = k; state.ui.selectedFirmaId = null; ctrl.render(); };
// Umschalter für die Filterleiste (listen.js setzt ihn ein)
X.fiKatLeiste = () => !mitKat() ? "" : '<div class="tmx-seg" id="tmx-fi-wahl" role="group" aria-label="Kategorie">' + katListe().map((k) => [k, MEHRZ[k] || k]).concat([["", "Alle"]]).map((k) =>
  '<button class="' + (X.fiKat === k[0] ? "active" : "") + '" aria-pressed="' + (X.fiKat === k[0]) + '" data-kat="' + esc(k[0]) + '" onclick="TMX.fiKatSet(this.dataset.kat)">' + esc(k[1]) + "</button>").join("") + "</div>";

// Eine Zeile der Firmenliste in der Form der Übersicht: Kachel, Name mit Ort darunter, Werte ohne Striche.
// Der Punkt, der zeigt, wie lange die letzte Aktivität her ist, steht bei dieser Angabe statt vor dem Namen.
const PUNKT = [["#16a34a", "in den letzten 30 Tagen"], ["#d97706", "vor mehr als 30 Tagen"], ["#dc2626", "vor mehr als 90 Tagen"]];
const fiZeile = (z, t0, kommend) => { const f = state.data.firms.find((y) => y.id === Number(z.dataset.id)), nz = z.querySelector(".fi-td-name"); if (!f || !nz || nz.querySelector(".tmx-zl")) return;
  const punkt = nz.querySelector(".fi-dot-sig"), cz = z.querySelector(".fi-td-crm"), pz = z.querySelector(".fi-td-proj"), ez = z.querySelector(".fi-td-next"), kz = z.querySelector(".fi-td-kont");
  nz.innerHTML = '<span class="tmx-zl">' + X.firmaKachel(f.title) + '<span class="tmx-zl-t"><b>' + esc(f.title) + (f.vip ? '<span class="fi-vip">VIP</span>' : "") + "</b>" + (f.ort ? "<small>" + esc(f.ort) + "</small>" : "") + "</span></span>";
  if (cz) { const text = cz.textContent.trim(), farbe = punkt ? punkt.style.backgroundColor : "", stufe = PUNKT.find((p) => { const i = document.createElement("i"); i.style.color = p[0]; return i.style.color === farbe; });
    cz.innerHTML = text && text !== "—" ? (stufe ? '<span class="fi-dot-sig" style="background:' + stufe[0] + '" title="Letzte Aktivität ' + stufe[1] + '"></span>' : "") + esc(text) : ""; }
  if (kz && kz.textContent.trim() === "0") kz.classList.add("null");
  if (pz) pz.innerHTML = pz.textContent.trim() === "—" ? "" : esc(pz.textContent.trim());
  const x = kommend.get(f.id);
  if (ez) ez.innerHTML = x ? '<span class="tmx-zl-t"><b>' + U.wt(x.d) + ", " + U.dmy(x.d) + "</b><small>" + esc(x.e.title || x.e.kategorie || "") + "</small></span>" : "";
};

X.after.push((r) => {
  if (r === "firmen") {
    const bar = document.querySelector(".fi-toolbar");
    if (bar && !bar.querySelector(".tmx-neu-firma")) bar.insertAdjacentHTML("beforeend", '<button class="tm-btn tm-btn-sm tm-btn-primary tmx-neu-firma" onclick="TMX.firmaOpen()">+ Firma</button>');
    const zeilen = [...document.querySelectorAll("tr[data-action='fi-select']")], mit = mitKat(), t0 = U.today(), kommend = new Map(); let n = 0;
    // Nächster Einsatz je Firma: einmal für alle Zeilen bestimmt
    U.einsaetze().filter((x) => x.p && x.p.firmaLookupId && x.d >= t0).forEach((x) => { const v = kommend.get(x.p.firmaLookupId); if (!v || x.d < v.d) kommend.set(x.p.firmaLookupId, x); });
    zeilen.forEach((z) => { z.tabIndex = 0; z.setAttribute("role", "link"); const da = !mit || !X.fiKat || katVon(z.dataset.id) === X.fiKat; z.hidden = !da; if (da) n++; fiZeile(z, t0, kommend); });
    // Zeile über der Tabelle: was gezeigt wird und was ausgeblendet ist
    const meta = document.querySelector(".fi-meta"), weg = zeilen.length - n, was = !mit || !X.fiKat ? (n === 1 ? "Firma" : "Firmen") : n === 1 ? X.fiKat : MEHRZ[X.fiKat] || X.fiKat;
    if (meta) meta.innerHTML = '<b id="tmx-fi-n">' + n + "</b> " + esc(was) + (weg ? ' <span class="tmx-fi-weg">· ' + weg + (weg === 1 ? " weitere Firma ist" : " weitere Firmen sind") + ' ausgeblendet <button class="tmx-btn link" onclick="TMX.fiKatSet(\'\')">Alle zeigen</button></span>' : "");
    const tb = document.querySelector(".fi-tbl tbody");
    if (tb && zeilen.length && !n) tb.insertAdjacentHTML("beforeend", '<tr class="tmx-fi-leer"><td colspan="6">Keine Firma in dieser Auswahl.</td></tr>');
    return;
  }
  if (r !== "firma-detail") return;
  const fid = state.selection.firmaId, fi = firma(fid); if (!fi) return;
  if (X.fd.id !== fid) X.fd = { id: fid };
  const t0 = U.today(), karte = (titel) => [...document.querySelectorAll(".fd-card")].find((c) => ((c.querySelector(".fd-card-title") || {}).textContent || "").trim() === titel);
  const kopf = (c, html) => { const hd = c && c.querySelector(".fd-card-hd"); if (hd) hd.insertAdjacentHTML("beforeend", '<span class="tmx-kopf">' + html + "</span>"); };
  const zahl = (c, text) => { const el = c && c.querySelector(".fd-card-count"); if (el) el.textContent = text; };
  const leer = (text) => '<div class="tmx-hint" style="padding:6px 0">' + text + "</div>";

  // Stammdaten
  const cS = karte("Stammdaten"), rf = raw("firms", fid) || {};
  kopf(cS, '<button class="tmx-btn tmx-edit" onclick="TMX.firmaOpen(' + fid + ')">Bearbeiten</button>');
  if (cS && rf.Kategorie) { const b = cS.querySelector(".fd-card-body"); if (b) b.insertAdjacentHTML("beforeend", '<div class="fd-row"><span class="fd-key">Kategorie</span><span class="fd-val">' + esc(rf.Kategorie) + "</span></div>"); }

  // Kontakte
  const alleK = state.data.contacts.filter((c) => c.firmaLookupId === fid).sort(kSort), aktK = alleK.filter((c) => !c.archiviert), archK = alleK.filter((c) => c.archiviert);
  const cK = karte("Kontakte"), zeigK = X.fd.kont ? aktK : aktK.slice(0, 6);
  kopf(cK, '<button class="tmx-btn tmx-edit" onclick="TMX.kontaktOpen({firmaId:' + fid + '})">+ Kontakt</button>');
  if (cK) cK.querySelector(".fd-card-body").innerHTML = (aktK.length ? zeigK.map(kontaktZeile).join("") : leer("Noch kein Kontakt erfasst.")) +
    (aktK.length > 6 ? mehr("kont", X.fd.kont, "Alle " + aktK.length + " Kontakte anzeigen", "Weniger anzeigen") : "") +
    (archK.length ? (X.fd.arch ? archK.map(kontaktZeile).join("") : "") + mehr("arch", X.fd.arch, archK.length + (archK.length === 1 ? " archivierten Kontakt anzeigen" : " archivierte Kontakte anzeigen"), "Archivierte ausblenden") : "");

  // Aufgaben
  const kids = new Set(alleK.map((c) => c.id)), ts = state.data.tasks.filter((t) => kids.has(t.kontaktId));
  const offene = ts.filter((t) => istOffen(t.status)).sort((a, b) => (U.dat(a.deadline) || "9") < (U.dat(b.deadline) || "9") ? -1 : 1), fertig = ts.filter((t) => !istOffen(t.status)).sort((a, b) => (U.dat(a.deadline) || "") < (U.dat(b.deadline) || "") ? 1 : -1);
  const cA = karte("Aufgaben"); zahl(cA, offene.length + " offen");
  kopf(cA, '<button class="tmx-btn tmx-edit" onclick="TMX.aufgOpen({firmaId:' + fid + '})">+ Aufgabe</button>');
  if (cA) cA.querySelector(".fd-card-body").innerHTML = (offene.length ? offene.map((t) => aufgabeZeile(t, t0)).join("") : leer(ts.length ? "Keine offene Aufgabe." : "Noch keine Aufgabe erfasst.")) +
    (fertig.length ? (X.fd.fertig ? fertig.map((t) => aufgabeZeile(t, t0)).join("") : "") + mehr("fertig", X.fd.fertig, fertig.length + (fertig.length === 1 ? " erledigte Aufgabe anzeigen" : " erledigte Aufgaben anzeigen"), "Erledigte ausblenden") : "");

  // Aktivitäten: alle Kontakte der Firma, auch archivierte, damit nichts aus der Geschichte verschwindet
  const akt = X.d.notizen.filter((n) => n.firmaId === fid).sort((a, b) => (a.datum < b.datum ? 1 : -1)), cH = karte("Aktivitäten"), zeigA = X.fd.akt ? akt : akt.slice(0, 8);
  zahl(cH, akt.length + " total");
  kopf(cH, '<button class="tmx-btn tmx-edit" onclick="TMX.aktOpen({firmaId:' + fid + '})">+ Aktivität</button>');
  if (cH) { const b = cH.querySelector(".fd-card-body");
    b.innerHTML = (akt.length ? zeigA.map((n) => X.aktHtml(n, null)).join("") : leer("Noch keine Aktivität erfasst.")) + (akt.length > 8 ? mehr("akt", X.fd.akt, "Alle " + akt.length + " Aktivitäten anzeigen", "Weniger anzeigen") : ""); }
});
})();
