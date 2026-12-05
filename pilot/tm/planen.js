// TM-Erweiterung, Teil 2: Bereich «Kalender» (Einsätze nach Datum, Referent offen, Zusagen und Uhrzeiten).
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, FN = window.tmF, E = X.L.einsaetze;
const av = (id, cls) => '<span class="tmx-av ' + (cls || "") + '" title="' + esc(U.name(id)) + '">' + esc(U.ini(id)) + "</span>";
const vor = (id) => U.name(id).split(" ")[0];
const visible = (x) => !X.cal.person || x.lead === X.cal.person || x.co === X.cal.person;
const roh = (id) => state.data.einsaetze.find((r) => Number(r.id) === id) || {};

// Karte: nur das Nötigste. Ein Hinweis erscheint nur, wenn etwas fehlt.
const card = (x, me) => {
  const own = x.lead === me || x.co === me;
  const wer = x.lead ? '<span class="tmx-card-p">' + av(x.lead) + (x.co ? av(x.co, "co") : "") + "<span>" + esc([x.lead, x.co].filter(Boolean).map(vor).join(", ")) + "</span></span>" : "";
  const flag = !x.lead ? '<span class="tmx-z red">Referent offen</span>' : U.zOffen(x) ? '<span class="tmx-z plan">Zusage offen</span>' : "";
  return '<button class="tmx-card' + (own ? " own" : "") + (x.lead ? "" : " open") + (X.cal.sel === x.id ? " sel" : "") + '" onclick="TMX.calSel(' + x.id + ')" aria-pressed="' + (X.cal.sel === x.id) + '">' +
    '<span class="tmx-card-m">' + esc(x.beginn ? U.zeit(x) : U.umfang(x.e)) + "</span>" +
    '<span class="tmx-card-t">' + esc(x.p ? x.p.title : "") + '</span><span class="tmx-card-s">' + esc(x.p ? x.p.firmaName : "") + "</span>" + wer + (flag ? '<span class="tmx-card-f">' + flag + "</span>" : "") + "</button>";
};

const detail = (x) => {
  const F = X.feat, team = U.team();
  const person = (id, rolle, z, feld) => { const c = U.contact(id) || {};
    return '<div class="tmx-person"><div class="tmx-person-h">' + av(id, rolle === "Co-Lead" ? "co" : "") + "<div><b>" + esc(U.name(id)) + "</b><small>" + esc([rolle, c.funktion].filter(Boolean).join(" · ")) + "</small></div>" + (F.zusagen ? U.zBadge(z) : "") + "</div>" +
      '<div class="tmx-btns">' + (F.zusagen ? '<button class="tmx-btn blue" onclick="TMX.zusage(' + x.id + ",'" + feld + "')\">" + (z === "bestätigt" ? "Auf «geplant» zurücksetzen" : "Zusage bestätigen") + "</button>" : "") +
      (feld === "lead" && F.leadOffen ? '<button class="tmx-btn link" onclick="TMX.unassign(' + x.id + ')">entfernen</button>' : "") + "</div></div>"; };
  return '<div class="tmx-dp-sec"><div class="tmx-dp-title">' + esc(x.p ? x.p.title : "") + '</div><div class="tmx-dp-sub">' + esc(x.p ? x.p.firmaName + " · #" + (x.p.projektNr || x.p.id) : "") + "</div>" +
    '<div class="tmx-row"><span>Datum</span><span>' + U.wt(x.d) + ", " + U.dmy(x.d) + '</span></div><div class="tmx-row"><span>Beschreibung</span><span>' + esc(x.e.title || "—") + "</span></div>" +
    '<div class="tmx-row"><span>Umfang</span><span>' + esc(U.umfang(x.e)) + '</span></div><div class="tmx-row"><span>Ort</span><span>' + esc(x.e.ort || "—") + "</span></div></div>" +
    (F.zeiten ? '<div class="tmx-dp-sec"><div class="tmx-h">Uhrzeit (optional)</div><div class="tmx-time"><label>Beginn<input class="tmx-in" type="time" value="' + esc(x.beginn) + '" onchange="TMX.zeit(' + x.id + ",'BeginnTM',this.value)\"></label>" +
      '<label>Ende<input class="tmx-in" type="time" value="' + esc(x.ende) + '" onchange="TMX.zeit(' + x.id + ",'EndeTM',this.value)\"></label></div>" +
      '<div class="tmx-hint" style="padding:6px 0 0">' + (x.beginn ? "Im Kalender: " + esc(U.zeit(x)) : "Noch keine Uhrzeit. Im Kalender steht der Umfang.") + "</div></div>" : "") +
    '<div class="tmx-dp-sec"><div class="tmx-h">' + (F.zusagen ? "Besetzung und Zusagen" : "Besetzung") + "</div>" +
    (x.lead ? person(x.lead, "Lead", x.zL, "lead") : '<div class="tmx-openbox"><b>Referent noch offen</b><p>Der Einsatz ist geplant, aber noch niemand ist zugeteilt. Sobald jemand gefunden ist, hier zuteilen:</p><div class="tmx-btns">' +
      team.filter((id) => id !== x.co).map((id) => '<button class="tmx-btn" onclick="TMX.assign(' + x.id + "," + id + ')">' + esc(U.name(id)) + "</button>").join("") + '</div><p style="margin-top:8px">Eine andere Person lässt sich über «Bearbeiten» wählen.</p></div>') +
    (x.co ? person(x.co, "Co-Lead", x.zC, "co") : "") +
    (F.zusagen ? '<div class="tmx-hint" style="padding:0">Die Zusage darf auch für eine Netzwerkpartnerin oder einen Netzwerkpartner erfasst werden, zum Beispiel nach einem Telefonat.</div>' : "") + "</div>" +
    '<div class="tmx-dp-sec"><div class="tmx-btns"><button class="tmx-btn" onclick="ctrl.openEinsatzForm(' + x.id + ')">Bearbeiten</button><button class="tmx-btn" onclick="ctrl.openProjekt(' + (x.p ? x.p.id : 0) + ')">Zum Projekt</button></div></div>';
};

X.pendenzen = (bis) => {
  const me = U.me(), t = U.today();
  const list = X.d.aufgaben.filter((a) => a.ZustaendigId === me && a.Status === "offen" && a.FaelligAm && a.FaelligAm <= bis).sort((a, b) => a.FaelligAm < b.FaelligAm ? -1 : 1);
  return list.length ? list.map((a) => { const p = U.proj(a.ProjektId), late = a.FaelligAm < t;
    return '<label class="tmx-task"><input type="checkbox" onchange="TMX.taskToggle(' + a.id + ')"><span><b>' + esc(a.Title) + "</b><small>" + esc(p ? p.title + " · " + p.firmaName : "") + '</small><small class="' + (late ? "late" : "") + '">' + (late ? "überfällig seit " : "fällig am ") + U.dm(a.FaelligAm) + "</small></span></label>"; }).join("")
    : '<div class="tmx-hint" style="padding:0">Keine offenen Pendenzen in diesem Zeitraum.</div>';
};

X.views.planen = () => {
  const c = X.cal, t = U.today(), me = U.me(); if (!c.anchor) c.anchor = t;
  const all = U.einsaetze(), week = c.mode === "woche", mo = U.montag(c.anchor), so = U.add(mo, 6);
  const a = U.pd(c.anchor), mFirst = U.iso(new Date(a.getFullYear(), a.getMonth(), 1)), mLast = U.iso(new Date(a.getFullYear(), a.getMonth() + 1, 0));
  const von = week ? mo : mFirst, bis = week ? so : mLast, inRange = all.filter((x) => x.d >= von && x.d <= bis && visible(x));
  let body;
  if (week) {
    body = '<div class="tmx-week">' + [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = U.add(mo, i), es = all.filter((x) => x.d === d && visible(x));
      return '<section class="tmx-day' + (d === t ? " today" : "") + '" aria-label="' + U.wt(d) + ", " + U.dmy(d) + '"><div class="tmx-day-h"><span class="wd">' + U.wt(d) + '</span><b class="dn">' + U.pd(d).getDate() + '</b><span class="mo">' + (d === t ? "heute" : U.monat(U.pd(d).getMonth()).slice(0, 3)) + "</span></div>" + es.map((x) => card(x, me)).join("") + "</section>"; }).join("") + "</div>" +
      (inRange.length ? "" : '<div class="tmx-empty">Keine Einsätze in dieser Woche.</div>');
  } else {
    const start = U.montag(mFirst), cells = [];
    for (let i = 0; i < 42; i++) { const d = U.add(start, i); if (i >= 35 && d > mLast) break; const out = d < mFirst || d > mLast, es = all.filter((x) => x.d === d && visible(x));
      cells.push('<button class="tmx-cell' + (out ? " out" : "") + (d === t ? " today" : "") + '" onclick="TMX.calDay(\'' + d + '\')" aria-label="' + U.wt(d) + ", " + U.dmy(d) + ', Woche öffnen"><span>' + U.pd(d).getDate() + "</span>" +
        es.map((x) => { if (!x.lead) return '<span class="tmx-chip open">Ref. offen</span>'; const q = U.zOffen(x), own = x.lead === me || x.co === me;
          return '<span class="tmx-chip' + (own ? " own" : "") + (q ? " q" : "") + '">' + esc([x.lead, x.co].filter(Boolean).map(U.ini).join("+")) + (q ? " ?" : "") + "</span>"; }).join("") + "</button>"); }
    body = '<div class="tmx-month-h"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div><div class="tmx-month">' + cells.join("") + "</div>" +
      '<div class="tmx-hint" style="padding:10px 2px 0">Kürzel = Lead und Co-Lead' + (X.feat.zusagen ? " · «?» = Zusage offen" : "") + " · Klick auf einen Tag öffnet die Woche.</div>";
  }
  const sel = all.find((x) => x.id === c.sel) || null;
  const label = week ? "KW " + U.kw(mo) + " · " + U.dm(mo) + " bis " + U.dmy(so) : U.monat(a.getMonth()) + " " + a.getFullYear();
  // Einzelheiten erscheinen erst, wenn ein Einsatz angeklickt ist
  ui.render('<div class="tmx-wrap"><div class="tmx-shell">' +
    '<div class="tmx-main"><div class="tmx-toolbar"><div><div class="tmx-title">Kalender</div><div class="tmx-meta">' + label + " · " + inRange.length + (inRange.length === 1 ? " Einsatz" : " Einsätze") + "</div></div>" +
      '<div class="tmx-tools"><div class="tmx-toggle"><button class="' + (week ? "active" : "") + '" onclick="TMX.calMode(\'woche\')">Woche</button><button class="' + (week ? "" : "active") + '" onclick="TMX.calMode(\'monat\')">Monat</button></div>' +
      '<button class="tm-btn tm-btn-sm" onclick="TMX.calNav(-1)" aria-label="Zurück">‹</button><button class="tm-btn tm-btn-sm" onclick="TMX.calNav(0)">Heute</button><button class="tm-btn tm-btn-sm" onclick="TMX.calNav(1)" aria-label="Weiter">›</button>' +
      '<button class="tm-btn tm-btn-sm tm-btn-primary" data-action="new-einsatz" data-projekt-id="">+ Einsatz</button></div></div>' +
      '<div class="tmx-filter" role="group" aria-label="Personen anzeigen"><button class="tmx-fchip all' + (c.person ? "" : " active") + '" aria-pressed="' + !c.person + '" onclick="TMX.calPerson(0)">Alle</button>' +
      U.team().map((id) => '<button class="tmx-fchip' + (c.person === id ? " active" : "") + '" aria-pressed="' + (c.person === id) + '" onclick="TMX.calPerson(' + id + ')">' + av(id) + esc(vor(id)) + (id === me ? " (ich)" : "") + "</button>").join("") + '</div><div class="tmx-body">' + body + "</div></div>" +
    (sel ? '<div class="tmx-detail"><div class="tmx-dp-head"><span>Einsatz</span><button class="tmx-x" onclick="TMX.calSel(' + sel.id + ')" aria-label="Einzelheiten schliessen">✕</button></div><div class="tmx-dp-scroll">' + detail(sel) + "</div></div>" : "") +
    "</div></div>");
};

X.calMode = (m) => { X.cal.mode = m; ctrl.render(); };
X.calNav = (n) => { const c = X.cal; c.anchor = n === 0 ? U.today() : c.mode === "woche" ? U.add(c.anchor, 7 * n) : U.addM(c.anchor, n); ctrl.render(); };
X.calPerson = (id) => { X.cal.person = id; ctrl.render(); };
X.calSel = (id) => { X.cal.sel = X.cal.sel === id ? null : id; ctrl.render(); };
X.calDay = (d) => { X.cal.mode = "woche"; X.cal.anchor = d; ctrl.render(); };
X.calJump = (id, d) => { X.cal.mode = "woche"; X.cal.anchor = d; X.cal.sel = id; X.cal.person = 0; if (state.filters.route !== "planen") X.go("planen"); else ctrl.render(); };

// ── Schnelländerungen am Einsatz ───────────────────────────────────────
X.zusage = (id, feld) => { const k = feld === "lead" ? "ZusageLeadTM" : "ZusageCoLeadTM", war = U.ja(roh(id)[k]);
  return X.run(() => X.api.patchGeprueft(E, id, { [k]: war }, { [k]: !war }), war ? "Zusage steht wieder auf «geplant»." : "Zusage bestätigt."); };
X.zeit = (id, feld, v) => { const r = roh(id), b = feld === "BeginnTM" ? v : r.BeginnTM || "", e = feld === "EndeTM" ? v : r.EndeTM || "";
  if (v && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) { X.msg("Bitte die Uhrzeit als Stunden und Minuten eingeben, zum Beispiel 08:30.", "error"); return ctrl.render(); }
  if (b && e && e <= b) { X.msg("Das Ende liegt nicht nach dem Beginn. Die Uhrzeit wurde nicht gespeichert.", "error"); return ctrl.render(); }
  return X.run(() => X.api.patchGeprueft(E, id, { [feld]: r[feld] }, { [feld]: v || null }), v ? "Uhrzeit gespeichert." : "Uhrzeit entfernt."); };
X.assign = (id, pid) => X.run(async () => { await X.api.pruefe(E, id, { [FN.person_r]: "" });
  await X.api.lookup(E, id, { [FN.person_w]: pid }); if (X.feat.zusagen) await X.api.patch(E, id, { ZusageLeadTM: false }); },
  U.name(pid) + " ist zugeteilt." + (X.feat.zusagen ? " Die Zusage steht noch auf «geplant»." : ""));
X.unassign = (id) => X.run(async () => { await X.api.pruefe(E, id, { [FN.person_r]: roh(id)[FN.person_r] });
  await X.api.lookup(E, id, { [FN.person_w]: "" }); if (X.feat.zusagen) await X.api.patch(E, id, { ZusageLeadTM: false }); }, "Der Einsatz ist wieder als «Referent offen» markiert.");
X.taskToggle = (id) => { const a = X.d.aufgaben.find((y) => y.id === id); if (!a) return; const offen = a.Status === "offen";
  return X.run(() => X.api.patchGeprueft(X.L.aufgaben, id, { Status: a.Status }, { Status: offen ? "erledigt" : "offen", ErledigtAm: offen ? U.sp(U.today()) : null, ErledigtVon: offen ? U.meName() : null }), offen ? "Aufgabe erledigt." : "Aufgabe ist wieder offen."); };
})();
