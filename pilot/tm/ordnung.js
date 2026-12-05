// TM-Erweiterung, Teil 8: Aufbau. Fünf Bereiche in der Reihenfolge eines Auftrags: Übersicht · Firmen · Projekte · Kalender · Abrechnung.
(() => {
"use strict";
const X = window.TMX;
const ABR = [["einsaetze", "Einsätze"], ["konzeption", "Aufwand"], ["abrechnungen", "Abrechnungen"]];
const isAbr = (r) => ABR.some((a) => a[0] === r);
const FOLGE = ['[data-xroute="uebersicht"]', '[data-route="firmen"]', '[data-route="projekte"]', '[data-xroute="planen"]', '[data-xgroup="abr"]'];
X.adminLast = "einsaetze";
X.admin = () => ctrl.navigate(X.adminLast);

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

const chrome = () => {
  const r = state.filters.route, abr = isAbr(r);
  document.body.classList.toggle("tmx-abr", abr);
  if (abr) X.adminLast = r;
  document.querySelectorAll("[data-xgroup]").forEach((b) => b.classList.toggle("active", abr));
  // Die Firmenseite gehört zum Bereich «Firmen», das Erstellen einer Abrechnung zum Bereich «Projekte»
  const heim = r === "firma-detail" ? "firmen" : r === "abrechnung-erstellen" || r === "projekt-detail" ? "projekte" : null;
  if (heim) document.querySelectorAll(".tm-nav-btn[data-route], .tm-bn-item[data-route]").forEach((b) => b.classList.toggle("active", b.dataset.route === heim));
  const sub = document.getElementById("tmx-sub");
  if (sub) { sub.hidden = !abr;
    sub.innerHTML = abr ? '<span class="tmx-sub-l">Abrechnung</span><span class="tmx-sub-n">über alle Projekte</span><div class="tmx-seg" role="tablist">' + ABR.map((a) => '<button class="' + (a[0] === r ? "active" : "") + '"' + (a[0] === r ? ' aria-current="page"' : "") + ' onclick="ctrl.navigate(\'' + a[0] + "')\">" + a[1] + "</button>").join("") + "</div>" : ""; }
  document.querySelectorAll(".kz-title").forEach((t) => { t.textContent = t.textContent.replace("Konzeption & Admin", "Aufwand"); });
};
document.body.classList.add("tmx-neu");
const render1 = ctrl.render;
ctrl.render = function () { render1.call(ctrl); if (X.bereit) chrome(); };
})();
