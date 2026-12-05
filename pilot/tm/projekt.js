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
const plan = (p) => {
  const t = U.today(), ss = steps(p.id), es = U.einsaetze().filter((x) => x.p && x.p.id === p.id).sort((a, b) => a.d < b.d ? -1 : 1);
  let ds = [t].concat(es.map((x) => x.d)); ss.forEach((s) => { [s.Beginn, s.Ende, s.AntwortZugesagtAm].forEach((d) => { if (d) ds.push(d); }); }); ds.sort();
  const a = U.pd(ds[0]), z = U.pd(ds[ds.length - 1]), start = new Date(a.getFullYear(), a.getMonth(), 1), end = new Date(z.getFullYear(), z.getMonth() + 1, 0), total = Math.round((end - start) / 86400000) + 1;
  const pos = (d) => Math.round((U.pd(d) - start) / 86400000), pct = (n) => (Math.round(n / total * 1000) / 10) + "%";
  let axis = ""; for (let m = new Date(start); m <= end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) axis += '<span style="flex:' + new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate() + ' 1 0px">' + U.monat(m.getMonth()) + " " + m.getFullYear() + "</span>";
  const now = '<i style="left:' + pct(pos(t) + 0.5) + '"></i>';
  const row = (left, mark) => '<div class="tmx-plan-row"><div class="tmx-plan-l">' + left + '</div><div class="tmx-plan-t">' + now + mark + "</div></div>";
  const groups = SPUREN.map((spur) => {
    let rows = ss.filter((s) => s.Spur === spur).sort((x, y) => (x.Beginn || "9") < (y.Beginn || "9") ? -1 : 1).map((s) => {
      const gate = s.Art === "Gate", done = !!s.AbgeschlossenAm, ts = tasks(p.id).filter((k) => k.PlanElementId === s.id && k.Status === "offen");
      const zeit = gate ? (s.Beginn ? "Ziel " + U.dm(s.Beginn) : "ohne Datum") : (s.Beginn ? U.dm(s.Beginn) + (s.Ende ? " bis " + U.dm(s.Ende) : "") : "ohne Datum");
      const w = [s.WartetAufText ? "Wartet auf: " + s.WartetAufText : "", s.AntwortZugesagtAm ? "Antwort zugesagt bis " + U.dm(s.AntwortZugesagtAm) : ""].filter(Boolean).join(" · ");
      const left = '<button onclick="TMX.stepOpen(' + s.id + ')">' + esc(s.Title) + "</button><small>" + esc([s.Art, s.VerantwortlichId ? U.name(s.VerantwortlichId) : "", zeit].filter(Boolean).join(" · ")) + " " + (done ? '<span class="tmx-z ok">erledigt</span>' : '<span class="tmx-z blue">offen</span>') + "</small>" +
        (w ? '<small class="wait">' + esc(w) + "</small>" : "") + ts.map((k) => '<small class="task">Aufgabe: ' + esc(k.Title) + " (" + esc(U.name(k.ZustaendigId) || "niemand zugeteilt") + (k.FaelligAm ? ", fällig " + U.dm(k.FaelligAm) : "") + ")</small>").join("");
      const mark = !s.Beginn ? "<em>ohne Datum</em>" : gate ? '<span class="gate' + (done ? " done" : "") + '" style="left:' + pct(pos(s.Beginn) + 0.5) + '"></span>'
        : '<span class="bar' + (done ? " done" : "") + '" style="left:' + pct(pos(s.Beginn)) + ";width:" + pct((s.Ende ? pos(s.Ende) - pos(s.Beginn) : 0) + 1) + '"></span>';
      return row(left, mark);
    });
    if (spur === "Präsenz") rows = rows.concat(es.map((x) => { const past = x.d < t;
      return row('<button onclick="TMX.calJump(' + x.id + ",'" + x.d + '\')">Durchführung am ' + U.dm(x.d) + (x.e.title ? " · " + esc(x.e.title) : "") + "</button><small>" + esc([U.umfang(x.e), [x.lead, x.co].filter(Boolean).map(U.name).join(" und "), x.e.ort].filter(Boolean).join(" · ")) + " " +
        (!x.lead ? '<span class="tmx-z red">Referent offen</span>' : past ? '<span class="tmx-z gray">durchgeführt</span>' : U.eStatus(x)) + "</small>", '<span class="dot' + (!x.lead ? " open" : past ? " done" : "") + '" style="left:' + pct(pos(x.d) + 0.5) + '"></span>'); }));
    return rows.length ? '<div class="tmx-plan-g">' + spur + "</div>" + rows.join("") : "";
  }).join("");
  const mit = X.feat.plan;
  return '<div class="tmx-tab"><div class="tmx-box" id="tmx-pp"><div class="tmx-box-h"><b>Projektplan</b>' + (mit ? '<div class="tmx-btns"><button class="tmx-btn blue" onclick="TMX.muster(' + p.id + ')">Muster übernehmen</button><button class="tmx-btn blue" onclick="TMX.stepOpen(null,' + p.id + ')">+ Schritt</button></div>' : "") + "</div>" +
    (!mit ? fehlt("Der Plan zeigt zurzeit die Einsätze dieses Projekts. Eigene Schritte wie Auftragsklärung, Konzeption oder Transfer lassen sich erfassen, sobald die Liste «" + L.plan + "» in SharePoint angelegt ist.")
      : ss.length ? "" : '<div class="tmx-hint" style="padding:0 0 10px">Dieses Projekt hat noch keinen Plan und ist trotzdem voll nutzbar. «Muster übernehmen» legt die üblichen Schritte an. Einsätze erscheinen von selbst unter «Präsenz».</div>') +
    (!mit && !es.length ? '<div class="tmx-hint" style="padding:0">Noch kein Einsatz geplant.</div></div></div>' : "") +
    (!mit && !es.length ? "" : '<div style="overflow-x:auto"><div class="tmx-plan"><div class="tmx-plan-row" style="border:none"><div class="tmx-plan-l"><small>Schritt</small></div><div class="tmx-plan-axis">' + axis + "</div></div>" + groups + "</div></div>" +
    '<div class="tmx-legend">' + (mit ? '<span><span style="width:24px;height:10px;border-radius:3px;background:#185FA5"></span>Arbeitspaket</span><span><span style="width:10px;height:10px;transform:rotate(45deg);background:#185FA5"></span>Gate</span>' : "") +
    '<span><span style="width:10px;height:10px;border-radius:50%;background:#185FA5"></span>Durchführung, kommt aus den Einsätzen</span><span><span style="width:2px;height:12px;background:#A32D2D"></span>heute</span></div></div></div>');
};
X.muster = (pid) => { const neu = MUSTER.filter((m) => !steps(pid).some((s) => s.VorlageSchluessel === pid + ":" + m[2]));
  if (!neu.length) return X.msg("Alle Musterschritte sind schon vorhanden. Nichts wurde verdoppelt.", "info");
  X.run(async () => { for (const m of neu) await X.api.create(L.plan, m[3], null, { ProjektId: pid, VorlageSchluessel: pid + ":" + m[2], Spur: m[0], Art: m[1] }, {}); },
    neu.length + " Musterschritte übernommen. Sie haben noch kein Datum."); };
X.stepOpen = (id, pid) => {
  const s = id ? X.d.schritte.find((y) => y.id === id) : { ProjektId: pid, Title: "", Art: "Arbeitspaket", Spur: "Konzeption", Beginn: "", Ende: "", VerantwortlichId: "", AbgeschlossenAm: "", WartetAufText: "", AntwortZugesagtAm: "" };
  if (!s) return; X.step = { id: id || null, pid: Number(s.ProjektId), merk: {} }; const p = U.proj(X.step.pid);
  const f = (label, html) => '<label class="tmx-f"><span>' + label + "</span>" + html + "</label>", inp = (id2, type, v, ph) => '<input class="tmx-in" id="' + id2 + '" type="' + type + '" value="' + esc(v || "") + '"' + (ph ? ' placeholder="' + ph + '"' : "") + ">";
  X.modal('<div class="tmx-modal" role="dialog" aria-modal="true" aria-label="Planschritt"><div class="tmx-modal-h"><div><b>' + (id ? "Planschritt bearbeiten" : "Planschritt erfassen") + "</b><small>" + esc(p ? p.title + " · " + p.firmaName : "") + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b"><div id="tmx-s-err"></div>' + f("Bezeichnung", inp("tmx-s-titel", "text", s.Title, "z. B. Unterlagen erstellen")) +
    '<div class="tmx-f2">' + f("Art", X.sel("tmx-s-art", s.Art, [["Arbeitspaket", "Arbeitspaket (Zeitbalken)"], ["Gate", "Gate (Zieldatum)"]])) + f("Spur", X.sel("tmx-s-spur", s.Spur, SPUREN.filter((x) => x !== "Präsenz").map((x) => [x, x]))) + "</div>" +
    '<div class="tmx-f2">' + f("Beginn oder Zieldatum", inp("tmx-s-von", "date", s.Beginn)) + f("Ende (nur Arbeitspaket)", inp("tmx-s-bis", "date", s.Ende)) + "</div>" +
    '<div class="tmx-f2">' + f("Verantwortlich", X.sel("tmx-s-wer", s.VerantwortlichId || "", [["", "Niemand"]].concat(U.team().map((i) => [i, U.name(i)])))) +
    '<label class="tmx-f"><span>Stand</span><span style="display:flex;align-items:center;gap:8px;min-height:34px;font-size:13px;text-transform:none;letter-spacing:0;color:#1a2332;font-weight:600"><input type="checkbox" id="tmx-s-fertig"' + (s.AbgeschlossenAm ? " checked" : "") + ' style="width:18px;height:18px">Abgeschlossen</span></label></div>' +
    '<div class="tmx-f2">' + f("Warten auf (optional)", inp("tmx-s-warten", "text", s.WartetAufText, "z. B. Freigabe durch HR")) + f("Antwort zugesagt bis", inp("tmx-s-zugesagt", "date", s.AntwortZugesagtAm)) + "</div></div>" +
    '<div class="tmx-modal-f">' + (id ? '<button class="tmx-btn red" style="margin-right:auto" onclick="TMX.stepDel()">Löschen</button>' : "") + '<button class="tmx-btn" onclick="TMX.close()">Abbrechen</button><button class="tmx-btn pri" onclick="TMX.stepSave()">✓ Speichern</button></div></div>');
};
const stepErr = (t) => { document.getElementById("tmx-s-err").innerHTML = '<div class="tmx-err">' + esc(t) + "</div>"; };
X.stepSave = async () => { const v = (i) => document.getElementById(i).value, st = X.step, titel = v("tmx-s-titel").trim(), gate = v("tmx-s-art") === "Gate";
  if (!titel) return stepErr("Bitte eine Bezeichnung eingeben.");
  if (!gate && v("tmx-s-von") && v("tmx-s-bis") && v("tmx-s-bis") < v("tmx-s-von")) return stepErr("Das Ende liegt vor dem Beginn.");
  const alt = st.id ? X.d.schritte.find((y) => y.id === st.id) : null;
  const f = { ProjektId: st.pid, Art: v("tmx-s-art"), Spur: v("tmx-s-spur"), Beginn: U.sp(v("tmx-s-von")), Ende: gate ? null : U.sp(v("tmx-s-bis")), VerantwortlichId: Number(v("tmx-s-wer")) || null,
    AbgeschlossenAm: document.getElementById("tmx-s-fertig").checked ? U.sp((alt && alt.AbgeschlossenAm) || U.today()) : null, WartetAufText: v("tmx-s-warten").trim() || null, AntwortZugesagtAm: U.sp(v("tmx-s-zugesagt")) };
  if (!st.id) f.VorlageSchluessel = st.pid + ":eigen-" + Date.now();
  try { if (st.id) await X.api.patch(L.plan, st.id, Object.assign({ Title: titel }, f)); else await X.api.create(L.plan, titel, null, f, st.merk); }
  catch (e) { return stepErr(e.message || "Fehler beim Speichern."); }
  X.close(); X.reload("Planschritt gespeichert.");
};
X.stepDel = async () => { const id = X.step.id; if (!confirm("Diesen Planschritt wirklich löschen?")) return;
  try { await X.api.del(L.plan, id); } catch (e) { return stepErr(e.message || "Fehler beim Löschen."); }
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
  X.run(() => X.api.create(L.aufgaben, titel, null, f, {}), "Aufgabe gespeichert."); };
X.taskDrop = (id) => { const a = X.d.aufgaben.find((y) => y.id === id); if (!a || !confirm("Aufgabe «" + a.Title + "» als hinfällig verwerfen?")) return;
  X.run(() => X.api.patchGeprueft(L.aufgaben, id, { Status: a.Status }, { Status: "verworfen" }), "Aufgabe verworfen."); };

// ── Notizen im Projekt ────────────────────────────────────────────────
// Zwei Arten: die Bemerkung in den Stammdaten des Projekts und die datierten Notizen. Diese sind Aktivitäten beim Kunden.
const notizen = (p) => { const list = notes(p), mit = X.feat.notizProjekte, bem = String(p.bemerkungen || "").trim();
  return '<div class="tmx-tab"><div class="tmx-box" id="tmx-pb"><div class="tmx-box-h"><b>Bemerkung zum Projekt</b><button class="tmx-btn" onclick="ctrl.openProjektForm(' + p.id + ')">Bearbeiten</button></div>' +
    (bem ? '<p class="tmx-bem">' + esc(bem) + "</p>" : '<div class="tmx-hint" style="padding:0">Noch keine Bemerkung. Sie gehört zu den Stammdaten des Projekts und eignet sich für Dauerhaftes, zum Beispiel Abmachungen mit dem Kunden.</div>') + "</div>" +
    '<div class="tmx-box" id="tmx-pn"><div class="tmx-box-h"><b>' + (mit ? "Notizen zu diesem Projekt" : "Notizen beim Kunden") + '</b><button class="tmx-btn pri" onclick="TMX.aktOpen({firmaId:' + (p.firmaLookupId || "null") + ",projektId:" + p.id + '})">+ Notiz</button></div>' +
    (mit ? "" : fehlt("Hier stehen alle Notizen beim Kunden. Einem einzelnen Projekt lassen sie sich zuordnen, sobald das Feld «TMProjektIds» in SharePoint angelegt ist.")) +
    (list.length ? list.slice(0, 30).map((n) => X.aktHtml(n, mit ? p.id : null)).join("") : '<div class="tmx-hint" style="padding:0">' + (mit ? "Noch keine Notiz zu diesem Projekt." : "Noch keine Notiz bei diesem Kunden.") + "</div>") +
    '<div class="tmx-hint" style="padding:10px 0 0">Eine Notiz wird als Aktivität beim Kunden gespeichert und steht auch auf der Firmenseite.' + (mit ? " Sie kann mehreren Projekten zugeordnet sein. " : " ") +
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
  const F = X.feat, t = U.today(), ko = kundenOffen(p), es = U.einsaetze().filter((x) => x.p && x.p.id === p.id).sort((a, b) => a.d < b.d ? -1 : 1), kommend = es.filter((x) => x.d >= t);
  const offen = tasks(p.id).filter((a) => a.Status === "offen").sort((x, y) => (x.FaelligAm || "9") < (y.FaelligAm || "9") ? -1 : 1);
  const ss = steps(p.id), fertig = ss.filter((s) => s.AbgeschlossenAm).length, next = ss.filter((s) => !s.AbgeschlossenAm).sort((x, y) => (x.Beginn || "9") < (y.Beginn || "9") ? -1 : 1)[0], ns = notes(p);
  const box = (titel, cnt, body, text, js) => '<section class="tmx-dcard"><div class="tmx-dcard-h"><b>' + titel + (cnt == null ? "" : ' <span class="cnt">' + cnt + "</span>") + '</b><button class="tmx-dlink" onclick="' + js + '">' + text + ' →</button></div><div class="tmx-dcard-b">' + body + "</div></section>";
  const leer = (text) => '<div class="tmx-hint" style="padding:10px 0 4px">' + text + "</div>";
  const eHtml = kommend.slice(0, 3).map((x) => '<button class="tmx-drow" onclick="TMX.calJump(' + x.id + ",'" + x.d + '\')"><span class="date">' + U.wt(x.d) + ", " + U.dm(x.d) + '</span><span class="main"><b>' + esc(x.e.title || U.umfang(x.e)) + "</b><small>" + esc([U.umfang(x.e), x.e.ort].filter(Boolean).join(" · ")) + '</small></span><span class="who">' +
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
  const nHtml = ns.length ? '<div class="tmx-lastnote"><small>' + U.dmy(ns[0].datum) + " · " + esc(ns[0].kontaktId ? U.name(ns[0].kontaktId) : "ohne Kontakt") + (ns[0].typ ? " · " + esc(ns[0].typ) : "") + "</small><p>" + esc(ns[0].text || ns[0].titel) + "</p></div>" : leer(F.notizProjekte ? "Noch keine Notiz zu diesem Projekt." : "Noch keine Notiz bei diesem Kunden.");
  return '<div class="tmx-tab"><div class="tmx-ogrid">' + box("Nächste Einsätze", kommend.length, eHtml, "Alle Einsätze", "TMX.pdReal('einsaetze')") +
    (F.aufgaben ? box("Offene Aufgaben", offen.length, aHtml, "Alle Aufgaben", "TMX.pdSet('planauf')") : box("Offene Aufgaben beim Kunden", ko.length, kHtml, "Alle Aufgaben", "TMX.pdSet('planauf')")) +
    box("Projektplan", null, F.plan ? pHtml : eStand, "Zum Plan", "TMX.pdSet('planauf')") +
    box(F.notizProjekte ? "Letzte Notiz zum Projekt" : "Letzte Notiz beim Kunden", ns.length, nHtml, "Alle Notizen", "TMX.pdSet('notizen')") +
    (F.richtwert ? kurstage(p) : "") + "</div></div>";
};
const TABS = { ueberblick: ueberblick, notizen: notizen, planauf: (p) => '<div class="tmx-tab">' + innen(plan(p)) + innen(aufgaben(p)) + "</div>" };
X.pdSet = (tab) => { X.pdTab = tab; const u = state.ui; u.selectedProjektEinsatzId = u.selectedProjektKonzId = null; ctrl.render(); };
X.pdReal = (tab) => { X.pdTab = null; ctrl.setTab("projekt-detail", tab); };
// Ein Projekt öffnet immer im Überblick, ausser ein Ziel ist ausdrücklich genannt
const open0 = ctrl.openProjekt.bind(ctrl);
ctrl.openProjekt = function (id) { const n = X.pdNext; X.pdNext = null; X.pdTab = n === "real" ? null : (n || "ueberblick"); return open0(id); };
X.openProjektReal = (id, tab) => { state.filters.activeTab["projekt-detail"] = tab; X.pdNext = "real"; ctrl.openProjekt(id); };
X.after.push(() => {
  const wrap = document.querySelector(".pd-tabs-wrap"), p = U.proj(state.selection.projektId); if (!wrap || !p) return;
  const F = X.feat, nA = F.aufgaben ? tasks(p.id).filter((a) => a.Status === "offen").length : kundenOffen(p).length, nN = notes(p).length, rw = X.richtwert(p.id);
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
});
})();
