// TM-Erweiterung, Teil 8: Aufbau. Fünf Bereiche in der Reihenfolge eines Auftrags: Übersicht · Firmen · Projekte · Kalender · Abrechnung.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc;
// Zwei Bereiche haben Unterseiten. Die Leiste über der Seite wechselt zwischen ihnen.
// Einsätze und Aufwand über alle Projekte gehören zu «Projekte», «Abrechnung» zeigt nur, was mit Abrechnen zu tun hat.
const GRUPPEN = [
  { key: "projekte", titel: "Projekte", teile: [["projekte", "Alle Projekte"], ["einsaetze", "Einsätze"], ["konzeption", "Aufwand"], ["auswertung", "Auswertung"]] },
  { key: "abr", titel: "Abrechnung", teile: [["abrechnen", "Abzurechnen"], ["abrechnungen", "Erstellt"]] }
];
const gruppe = (r) => GRUPPEN.find((g) => g.teile.some((t) => t[0] === r)) || null;
const FOLGE = ['[data-xroute="uebersicht"]', '[data-route="firmen"]', '[data-route="projekte"]', '[data-xroute="planen"]', '[data-xgroup="abr"]'];
X.admin = () => ctrl.navigate("abrechnen");

const init0 = X.init;
X.init = async () => {
  await init0();
  const nav = document.querySelector(".tm-nav"), q = (root, sel) => root && root.querySelector(sel);
  if (nav && !nav.querySelector("[data-xgroup]")) {
    nav.insertAdjacentHTML("beforeend", '<button class="tm-nav-btn" data-xroute="uebersicht" onclick="TMX.go(\'uebersicht\')">Übersicht</button><button class="tm-nav-btn" data-xgroup="abr" onclick="TMX.admin()">Abrechnung</button>');
    // Reihenfolge wie der Weg eines Auftrags: Kunde → Projekt → Termine → Abrechnung
    FOLGE.forEach((sel) => { const b = q(nav, sel); if (b) nav.appendChild(b); });
  }
  const bn = document.getElementById("tm-bottom-nav");
  if (bn && !bn.querySelector("[data-xgroup]")) {
    bn.insertAdjacentHTML("beforeend", '<button class="tm-bn-item" data-xroute="uebersicht" onclick="TMX.go(\'uebersicht\')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="3" y="17" width="8" height="4" rx="1.5"/></svg><span>Übersicht</span></button>');
    const abr = q(bn, '[data-route="abrechnungen"]');
    if (abr) { const g = abr.cloneNode(true); g.removeAttribute("data-route"); g.dataset.xgroup = "abr"; g.classList.remove("active"); g.setAttribute("onclick", "TMX.admin()"); g.innerHTML = g.innerHTML.replace("Abrechnungen", "Abrechnung"); bn.appendChild(g); }
    FOLGE.forEach((sel) => { const b = q(bn, sel); if (b) bn.appendChild(b); });
  }
  const root = document.getElementById("view-root");
  if (root && !document.getElementById("tmx-sub")) root.insertAdjacentHTML("beforebegin", '<div id="tmx-sub" class="tmx-sub" hidden></div>');
};

// ── Weg durch die App ──────────────────────────────────────────────────
// Jede geöffnete Seite kommt auf einen Stapel. «Zurück» führt zur Seite davor, in der App und über den Zurück-Knopf des Browsers.
// Reiter, Filter und offene Fenster sind keine eigenen Seiten.
const NAMEN = { uebersicht: "Übersicht", firmen: "Firmen", projekte: "Projekte", einsaetze: "Einsätze", konzeption: "Aufwand", auswertung: "Auswertung", planen: "Kalender", abrechnen: "Abrechnung", abrechnungen: "Abrechnungen" };
const EINZEL = ["projekt-detail", "firma-detail", "abrechnung-erstellen"];
const SITZ = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); // unterscheidet Einträge dieses Besuchs von älteren im Verlauf des Browsers
const firmaVon = (id) => state.data.firms.find((f) => f.id === Number(id)) || null;
const ortJetzt = () => { const r = state.filters.route, s = state.selection;
  return { r, id: r === "firma-detail" ? s.firmaId : EINZEL.includes(r) ? s.projektId : null, tab: X.pdTab || null, real: (state.filters.activeTab || {})["projekt-detail"] || null }; };
const gleich = (a, b) => !!a && !!b && a.r === b.r && a.id === b.id;
const ortName = (o) => o.r === "projekt-detail" ? (U.proj(o.id) || {}).title || "Projekt" : o.r === "firma-detail" ? (firmaVon(o.id) || {}).title || "Firma" : o.r === "abrechnung-erstellen" ? "Abrechnung erstellen" : NAMEN[o.r] || "vorherige Seite";
// Eine Seite des Stapels wieder öffnen. Ein Projekt öffnet im Reiter, in dem man es verlassen hat.
const hin = (o) => {
  if (o.r === "projekt-detail") { if (o.tab) { X.pdNext = o.tab; ctrl.openProjekt(o.id); } else X.openProjektReal(o.id, o.real || "einsaetze"); }
  else if (o.r === "firma-detail") ctrl.openFirma(o.id);
  else { if (o.r === "abrechnung-erstellen") state.selection.projektId = o.id; ctrl.navigate(o.r); }
};
X.weg = []; X.wegI = -1; X.verlauf = true;
const eintrag = (i) => ({ tmx: i, s: SITZ, ort: X.weg[i] });
const merke = () => { const o = ortJetzt(), akt = X.weg[X.wegI];
  if (gleich(akt, o)) { akt.tab = o.tab; akt.real = o.real; return; }
  X.weg.length = X.wegI + 1; X.weg.push(o); X.wegI++;
  if (!X.verlauf) return;
  // Den Verlauf des Browsers mitführen. Geht das nicht (zum Beispiel in einer eingebetteten Vorschau), bleibt der eigene Stapel.
  try { if (X.wegI === 0) history.replaceState(eintrag(0), ""); else history.pushState(eintrag(X.wegI), "");
    if (!history.state || history.state.tmx !== X.wegI) X.verlauf = false; } catch (e) { X.verlauf = false; }
};
const offenesFenster = () => { const bd = document.getElementById("tm-modal-bd"); return !!bd && bd.style.display !== "none" && !!bd.firstElementChild; };
window.addEventListener("popstate", (ev) => { const st = ev.state; if (!X.bereit || !st || typeof st.tmx !== "number") return;
  if (X.bleib) { X.bleib = false; return; }
  // Ein offenes Formular schliesst zuerst; die Seite dahinter bleibt stehen
  if (offenesFenster()) { X.close(); if (st.s === SITZ && st.tmx !== X.wegI) { X.bleib = true; history.go(X.wegI - st.tmx); } return; }
  if (st.s === SITZ && X.weg[st.tmx]) { X.wegI = st.tmx; return hin(X.weg[st.tmx]); }
  // Eintrag aus einem früheren Besuch (nach dem Neuladen): dorthin gehen und von dort neu zählen
  if (st.ort && st.ort.r) { X.weg = [st.ort]; X.wegI = 0; try { history.replaceState(eintrag(0), ""); } catch (e) {} hin(st.ort); }
});
X.zurueck = () => { const v = X.weg[X.wegI - 1], r = state.filters.route;
  if (v && X.verlauf && history.state && history.state.s === SITZ && history.state.tmx === X.wegI) return history.back();
  if (v) { X.wegI--; return hin(v); }
  ctrl.navigate(r === "firma-detail" ? "firmen" : r === "abrechnung-erstellen" ? "abrechnen" : "projekte"); };
// Pfad einer Einzelseite: wo bin ich, und was liegt darüber
const pfad = (r) => { const s = state.selection, teil = (text, js) => js ? '<button onclick="' + js + '">' + esc(text) + "</button>" : '<b aria-current="page">' + esc(text) + "</b>"; let ts;
  if (r === "firma-detail") ts = [teil("Firmen", "ctrl.navigate('firmen')"), teil((firmaVon(s.firmaId) || {}).title || "Firma")];
  else { const p = U.proj(s.projektId) || { title: "Projekt" }; ts = [teil("Projekte", "ctrl.navigate('projekte')")];
    if (p.firmaLookupId && firmaVon(p.firmaLookupId)) ts.push(teil(p.firmaName, "ctrl.openFirma(" + p.firmaLookupId + ")"));
    if (r === "projekt-detail") ts.push(teil(p.title)); else ts.push(teil(p.title, "ctrl.openProjekt(" + p.id + ")"), teil("Abrechnung erstellen")); }
  const v = X.weg[X.wegI - 1], ziel = v ? ortName(v) : r === "firma-detail" ? "Firmen" : r === "abrechnung-erstellen" ? "Abrechnung" : "Projekte";
  return '<button class="tmx-zur" id="tmx-zur" onclick="TMX.zurueck()" title="Zurück zu: ' + esc(ziel) + '" aria-label="Zurück zu: ' + esc(ziel) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span>Zurück</span></button>' +
    '<nav class="tmx-pfad" aria-label="Sie sind hier">' + ts.join('<i aria-hidden="true">›</i>') + "</nav>"; };

const chrome = () => {
  const r = state.filters.route, g = gruppe(r), einzel = EINZEL.includes(r);
  merke();
  document.body.classList.toggle("tmx-abr", !!g); // Unterseiten eines Bereichs
  document.body.classList.toggle("tmx-leiste", !!g || einzel); // Leiste über der Seite sichtbar
  const abr = (g && g.key === "abr") || r === "abrechnung-erstellen";
  document.querySelectorAll("[data-xgroup]").forEach((b) => b.classList.toggle("active", abr));
  // Unterseiten und Einzelseiten zeigen ihren Bereich in der Navigation
  const heim = r === "firma-detail" ? "firmen" : (g && g.key === "projekte") || r === "projekt-detail" ? "projekte" : null;
  if (heim || abr) document.querySelectorAll(".tm-nav-btn[data-route], .tm-bn-item[data-route]").forEach((b) => b.classList.toggle("active", b.dataset.route === heim));
  const sub = document.getElementById("tmx-sub");
  if (sub) { sub.hidden = !g && !einzel; sub.classList.toggle("einzel", einzel);
    sub.innerHTML = einzel ? pfad(r) : g ? '<span class="tmx-sub-l">' + g.titel + '</span><div class="tmx-seg" role="tablist">' + g.teile.map((a) => '<button class="' + (a[0] === r ? "active" : "") + '"' + (a[0] === r ? ' aria-current="page"' : "") + ' onclick="ctrl.navigate(\'' + a[0] + "')\">" + a[1] + "</button>").join("") + "</div>" : ""; }
  document.querySelectorAll(".kz-title").forEach((t) => { t.textContent = t.textContent.replace("Konzeption & Admin", "Aufwand"); });
};
document.body.classList.add("tmx-neu");
const render1 = ctrl.render;
ctrl.render = function () { render1.call(ctrl); if (X.bereit) chrome(); };
})();
