// TM-Erweiterung, Teil 9: Erscheinungsbild und Menüs. Navigationsleiste links mit Symbolen, «Erfassen» als eigener Knopf, Benutzermenü.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, C = X.cfg;
document.body.classList.add("tmx-mod");
const ic = (d, w) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
X.icon = {
  uebersicht: ic('<rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="3" y="17" width="8" height="4" rx="1.5"/>'),
  firmen: ic('<path d="M4 21V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15"/><path d="M15 10h3a2 2 0 0 1 2 2v9"/><path d="M2 21h20"/><path d="M8 8h3M8 12h3M8 16h3"/>'),
  projekte: ic('<path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  planen: ic('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  abr: ic('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>', 2.2),
  einsatz: ic('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>'),
  aufwand: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  notiz: ic('<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-4 4v-4H6a2 2 0 0 1-2-2z"/>'),
  aufgabe: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>'),
  kontakt: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  stand: ic('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  laden: ic('<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 5v6h-6"/>'),
  abmelden: ic('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h10"/>'),
  pfeil: ic('<path d="M9 6l6 6-6 6"/>', 2),
  mail: ic('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 8l8 5 8-5"/>'),
  telefon: ic('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  handy: ic('<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'),
  drucken: ic('<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>'),
  tabelle: ic('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 10h18M3 15h18M9 4v16"/>'),
  kopieren: ic('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  haken: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.2)
};
const key = (b) => b.dataset.xroute || b.dataset.xgroup || b.dataset.route;
const kuerzel = () => { const me = U.me(); if (me) return U.ini(me); return U.meName().split(/[\s,]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?"; };

const init1 = X.init;
X.init = async () => {
  await init1();
  const head = document.querySelector(".tm-header"), nav = document.querySelector(".tm-nav");
  if (!head || !nav || head.dataset.mod) return; head.dataset.mod = "1";
  nav.querySelectorAll(".tm-nav-btn").forEach((b) => { const k = key(b); if (X.icon[k]) b.innerHTML = X.icon[k] + "<span>" + b.textContent.trim() + "</span>"; });
  nav.setAttribute("aria-label", "Bereiche");
  const cap = document.getElementById("tmx-capture");
  if (cap) { cap.innerHTML = "<i>" + X.icon.plus + "</i><span>Erfassen</span>"; cap.setAttribute("aria-label", "Neu erfassen"); head.insertBefore(cap, nav); }
  const right = document.querySelector(".tm-header-right");
  if (right && !document.getElementById("tmx-me")) right.insertAdjacentHTML("beforeend", '<button id="tmx-me" class="tmx-me" onclick="TMX.ich()" aria-haspopup="true" aria-label="Konto und Einstellungen" title="' + esc(U.meName()) + '">' + esc(kuerzel()) + "</button>");
  const ref = document.getElementById("btn-refresh"); if (ref) { ref.title = "Daten neu laden"; ref.setAttribute("aria-label", "Daten neu laden"); }
};

// Ein Menü neben seinem Knopf: in der Leiste links daneben, auf dem Handy darunter
const menue = (id, knopf, html, unten) => {
  const alt = document.getElementById(id); if (alt) { alt.remove(); return; }
  const b = document.getElementById(knopf).getBoundingClientRect(), desk = window.innerWidth >= 900;
  const pos = desk ? "left:" + Math.round(b.right + 12) + "px;" + (unten ? "bottom:" + Math.max(12, Math.round(window.innerHeight - b.bottom)) + "px" : "top:" + Math.round(b.top) + "px;max-height:calc(100vh - " + Math.round(b.top + 12) + "px)")
    : "right:10px;top:" + Math.round(b.bottom + 8) + "px;max-height:calc(100vh - " + Math.round(b.bottom + 20) + "px)";
  document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '" class="tmx-menu" role="menu" style="' + pos + '">' + html + "</div>");
};
const item = (js, icon, titel, text) => '<button role="menuitem" onclick="' + js + '"><i>' + X.icon[icon] + "</i><span><b>" + titel + "</b>" + (text ? "<small>" + text + "</small>" : "") + "</span></button>";

// Menü «Erfassen»: oben, was zu einem Projekt gehört; unten, was zum Kunden gehört
X.menu = () => menue("tmx-menu", "tmx-capture",
  '<div class="tmx-menu-h">Im Projekt</div>' +
  item("ctrl.openEinsatzForm(null, null)", "einsatz", "Einsatz", "Verrechenbar, mit festem Termin. Erscheint im Kalender.") +
  item("ctrl.openKonzeptionForm(null, null)", "aufwand", "Aufwand", "Vorbereitung, Vorbesprechung, Call. Nicht im Kalender.") +
  '<div class="tmx-menu-h">Beim Kunden</div>' +
  item("TMX.aktOpen()", "notiz", "Aktivität", "Gespräch, Telefonat oder Notiz zu einem Kunden.") +
  item("TMX.aufgOpen()", "aufgabe", "Aufgabe", "Etwas, das bei einem Kunden zu erledigen ist.") +
  item("TMX.kontaktOpen()", "kontakt", "Kontakt", "Neue Ansprechperson bei einer Firma.") +
  item("TMX.firmaOpen()", "firmen", "Firma", "Neuer Kunde oder Lieferant."));

// Benutzermenü
X.ich = () => menue("tmx-ich", "tmx-me",
  '<div class="tmx-menu-h">' + esc(U.meName() || "Angemeldet") + (C.modus === "pilot" ? "<small>Pilot: echte Daten, " + (C.nurLesen ? "Speichern gesperrt" : "Speichern möglich") + "</small>" : C.modus === "demo" ? "<small>Entwurf mit Beispieldaten</small>" : "") + "</div>" +
  item("TMX.standOpen()", "stand", "Stand der neuen Felder", "Was in SharePoint schon vorhanden ist.") +
  item("TMX.probeOpen()", "stand", "Speicherprobe", "Prüft das Speichern mit Testeinträgen.") +
  item("ctrl.refresh()", "laden", "Daten neu laden", "") +
  (C.modus === "demo" ? "" : item("ctrl.logout()", "abmelden", "Abmelden", "")), true);

// Welche neuen Teile sind eingeschaltet, und welches Feld fehlt den übrigen noch?
X.standOpen = () => {
  const an = X.stand.filter((s) => s.an).length;
  X.modal('<div class="tmx-modal" role="dialog" aria-modal="true" aria-label="Stand der neuen Felder"><div class="tmx-modal-h"><div><b>Stand der neuen Felder</b><small>' + an + " von " + X.stand.length + ' Teilen sind eingeschaltet</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b"><div class="tmx-hint" style="padding:0">Jeder neue Teil schaltet sich von selbst ein, sobald seine Felder in SharePoint vorhanden sind. Solange etwas fehlt, bleibt der Teil unsichtbar und die App arbeitet wie bisher.</div><div>' +
    X.stand.map((s) => '<div class="tmx-stand"><div><b>' + esc(s.titel) + "</b>" + (s.an ? "" : "<small>Es fehlt: " + s.fehlt.map((f) => "<code>" + esc(f) + "</code>").join(", ") + "</small>") + "</div>" +
      (s.an ? '<span class="tmx-z ok">eingeschaltet</span>' : '<span class="tmx-z plan">wartet auf SharePoint</span>') + "</div>").join("") + "</div>" +
    (C.nurLesen ? '<div class="tmx-hint" style="padding:0">Pilot: Diese Fassung zeigt die echten Daten und speichert nichts. Jeder Versuch zu speichern wird abgewiesen, bevor er Microsoft erreicht.</div>' : "") + "</div>" +
    '<div class="tmx-modal-f"><button class="tmx-btn" id="tmx-stand-neu" onclick="TMX.standNeu()">Neu prüfen</button><button class="tmx-btn pri" onclick="TMX.close()">Schliessen</button></div></div>');
};
X.standNeu = async () => { const b = document.getElementById("tmx-stand-neu"); if (b) { b.disabled = true; b.textContent = "Wird geprüft…"; }
  X.erkannt = false; await ctrl.refresh(); X.standOpen(); };
})();
