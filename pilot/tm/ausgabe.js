// TM-Erweiterung, Teil 10: Drucken und Export. Eine Druckansicht für Kalender, Projektplan und Listen; Tabellen als Excel-Datei.
// In einer eingebetteten Vorschau (Entwurf) lässt der Rahmen weder Drucken noch Herunterladen zu. Dort bleibt die Druckansicht
// stehen, und statt der Datei erscheint die Tabelle zum Ansehen und Kopieren. Nichts wird als erledigt gemeldet, was nicht geschehen ist.
(() => {
"use strict";
const X = window.TMX, U = X.u, esc = U.esc, C = X.cfg;
const icon = (k) => (X.icon && X.icon[k]) || "";
const gesperrt = () => !!C.ohneAusgabe;
const SPERRTEXT = "In diesem Entwurf ist Drucken und Herunterladen gesperrt (eingebettete Vorschau). Im Pilot und in der echten App geht beides.";
const UML = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss" };
const dateiName = (s) => String(s).replace(/[äöüÄÖÜß]/g, (c) => UML[c]).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "export";

// ── Kleines Menü an einem Knopf (Drucken, Excel, Outlook) ──────────────
X.ausMenu = (knopf, eintraege) => { const alt = document.getElementById("tmx-aus"); if (alt) { alt.remove(); if (alt.dataset.von === knopf.id) return; }
  const b = knopf.getBoundingClientRect();
  document.body.insertAdjacentHTML("beforeend", '<div id="tmx-aus" class="tmx-menu tmx-aus" role="menu" data-von="' + esc(knopf.id) + '" style="top:' + Math.round(b.bottom + 6) + "px;right:" + Math.max(10, Math.round(window.innerWidth - b.right)) + 'px">' +
    eintraege.map((e) => '<button role="menuitem" onclick="' + e[0] + '"><i>' + icon(e[1]) + "</i><span><b>" + e[2] + "</b>" + (e[3] ? "<small>" + e[3] + "</small>" : "") + "</span></button>").join("") + "</div>");
};
document.addEventListener("click", (ev) => { if (!ev.target.closest(".tmx-ausk")) { const m = document.getElementById("tmx-aus"); if (m) m.remove(); } }, true);
// Knopf für Seiten: «Drucken / Export» mit Menü oder «Drucken» allein
X.ausKnopf = (id, js, text) => '<button class="tmx-btn tmx-ausk" id="' + id + '" onclick="' + js + '" aria-haspopup="' + (text ? "false" : "true") + '">' + icon(text === "Export" ? "tabelle" : "drucken") + "<span>" + (text || "Drucken / Export") + "</span></button>";

// ── Druckansicht ───────────────────────────────────────────────────────
// Das Blatt steht als eigene Fläche über der App. Gedruckt wird nur das Blatt, im Format A4 (quer oder hoch).
X.druck = (o) => {
  X.druckZu();
  const stil = document.createElement("style"); stil.id = "tmx-druck-seite"; stil.textContent = "@page { size: A4 " + (o.quer ? "landscape" : "portrait") + "; margin: 11mm; }"; document.head.appendChild(stil);
  const el = document.createElement("div"); el.id = "tmx-druck"; el.className = "tmx-druck" + (o.quer ? " quer" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Druckansicht");
  el.innerHTML = '<div class="tmx-druck-bar"><b>Druckansicht</b><span id="tmx-druck-hinweis">' + (gesperrt() ? SPERRTEXT : "A4 " + (o.quer ? "quer" : "hoch") + ". Im Druckdialog lässt sich auch «Als PDF speichern» wählen.") + "</span>" +
    '<button class="tmx-btn" onclick="TMX.druckZu()">Schliessen</button>' + (gesperrt() ? "" : '<button class="tmx-btn pri" id="tmx-druck-los" onclick="TMX.druckLos()">' + icon("drucken") + "<span>Drucken</span></button>") + "</div>" +
    '<div class="tmx-druck-blatt"><header class="tmx-druck-kopf"><div><h1>' + esc(o.titel) + "</h1>" + (o.unter ? "<p>" + esc(o.unter) + "</p>" : "") + '</div><div class="r"><b>bbz st.gallen · Tailormade</b><span>Stand ' + U.dmy(U.today()) + "</span></div></header>" + o.html + "</div>";
  document.body.appendChild(el); document.body.classList.add("tmx-druckt");
  // Knöpfe und Eingaben im Blatt sind nur Darstellung
  el.querySelectorAll(".tmx-druck-blatt button, .tmx-druck-blatt input, .tmx-druck-blatt select, .tmx-druck-blatt a").forEach((b) => { b.removeAttribute("onclick"); b.removeAttribute("href"); b.tabIndex = -1; });
  if (o.danach) o.danach(el);
  const zu = el.querySelector(".tmx-druck-bar .tmx-btn"); if (zu) zu.focus();
  // Wo Drucken möglich ist, öffnet der Druckdialog gleich; danach schliesst die Druckansicht von selbst
  if (!gesperrt() && !o.ohneDialog) { X.druckAuto = true; setTimeout(X.druckLos, 120); }
};
X.druckLos = () => { if (!document.getElementById("tmx-druck")) return; try { window.print(); } catch (e) { X.druckAuto = false; X.msg("Der Druckdialog liess sich nicht öffnen.", "error"); } };
X.druckZu = () => { X.druckAuto = false; ["tmx-druck", "tmx-druck-seite"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); }); document.body.classList.remove("tmx-druckt"); };
window.addEventListener("afterprint", () => { if (X.druckAuto) X.druckZu(); });
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && document.getElementById("tmx-druck")) X.druckZu(); });
// Tabelle für das Blatt. «zahl» nennt die Spalten, die rechtsbündig stehen.
X.druckTab = (kopf, zeilen, zahl) => { const z = zahl || [];
  return '<table class="tmx-dtab"><thead><tr>' + kopf.map((k, i) => "<th" + (z.includes(i) ? ' class="num"' : "") + ">" + esc(k) + "</th>").join("") + "</tr></thead><tbody>" +
    zeilen.map((r) => "<tr>" + r.map((v, i) => "<td" + (z.includes(i) ? ' class="num"' : "") + ">" + esc(v == null ? "" : v) + "</td>").join("") + "</tr>").join("") + "</tbody></table>"; };

// ── Tabellen-Export ────────────────────────────────────────────────────
// blaetter: [{ name, kopf: [..], zeilen: [[..]] }]. Mit der Excel-Bibliothek der App entsteht eine .xlsx-Datei, sonst eine .csv-Datei.
const laden = (inhalt, typ, datei) => { const url = URL.createObjectURL(new Blob(inhalt, { type: typ })), a = document.createElement("a");
  a.href = url; a.download = datei; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
const csvZelle = (v) => { const s = v == null ? "" : String(v); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
X.tabelle = (name, blaetter) => {
  const bl = blaetter.filter((b) => b.zeilen.length), n = bl.reduce((s, b) => s + b.zeilen.length, 0);
  if (!n) return X.msg("Für diesen Export gibt es keine Zeilen.", "error");
  if (gesperrt()) return vorschau(name, bl);
  const datei = dateiName(name) + "-" + U.today();
  if (window.XLSX && XLSX.utils && XLSX.writeFile) {
    const wb = XLSX.utils.book_new();
    bl.forEach((b) => { const ws = XLSX.utils.aoa_to_sheet([b.kopf].concat(b.zeilen));
      ws["!cols"] = b.kopf.map((k, i) => ({ wch: Math.min(48, Math.max(8, String(k).length + 2, ...b.zeilen.map((r) => String(r[i] == null ? "" : r[i]).length + 1))) }));
      XLSX.utils.book_append_sheet(wb, ws, b.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31)); });
    XLSX.writeFile(wb, datei + ".xlsx");
    return X.msg("Excel-Datei mit " + n + (n === 1 ? " Zeile" : " Zeilen") + " erstellt: " + datei + ".xlsx");
  }
  // Ohne die Bibliothek: eine CSV-Datei, die Excel direkt öffnet (Strichpunkt als Trennzeichen, mit Kennung für Umlaute)
  const text = bl.map((b) => (bl.length > 1 ? [csvZelle(b.name)] : []).concat([b.kopf.map(csvZelle).join(";")], b.zeilen.map((r) => r.map(csvZelle).join(";"))).join("\r\n")).join("\r\n\r\n");
  laden(["﻿" + text], "text/csv;charset=utf-8", datei + ".csv");
  X.msg("Datei mit " + n + (n === 1 ? " Zeile" : " Zeilen") + " erstellt: " + datei + ".csv");
};
// Entwurf: die Tabelle zum Ansehen, mit «Kopieren» für das Einfügen in Excel
const vorschau = (name, bl) => { X.form = null; X.exportText = bl.map((b) => [b.kopf].concat(b.zeilen).map((r) => r.map((v) => String(v == null ? "" : v).replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n")).join("\n\n");
  X.modal('<div class="tmx-modal tmx-export" role="dialog" aria-modal="true" aria-label="Export"><div class="tmx-modal-h"><div><b>Export: ' + esc(name) + "</b><small>" + bl.map((b) => b.name + " (" + b.zeilen.length + ")").join(" · ") + '</small></div><button onclick="TMX.close()" aria-label="Schliessen">✕</button></div>' +
    '<div class="tmx-modal-b"><div class="tmx-fehlt"><span>' + SPERRTEXT + " Dort entsteht hier eine Excel-Datei mit genau diesen Zeilen.</span></div>" +
    bl.map((b) => (bl.length > 1 ? "<h4>" + esc(b.name) + "</h4>" : "") + '<div class="tmx-export-t">' + X.druckTab(b.kopf, b.zeilen) + "</div>").join("") + "</div>" +
    '<div class="tmx-modal-f"><button class="tmx-btn" onclick="TMX.close()">Schliessen</button><button class="tmx-btn pri" id="tmx-export-kopie" onclick="TMX.exportKopie(this)">' + icon("kopieren") + "<span>Tabelle kopieren</span></button></div></div>");
};
X.exportKopie = async (b) => { try { await navigator.clipboard.writeText(X.exportText || ""); b.querySelector("span").textContent = "Kopiert. In Excel einfügen mit Ctrl+V"; }
  catch (e) { X.msg("Kopieren ist in diesem Fenster nicht erlaubt. Die Tabelle lässt sich mit der Maus markieren.", "error"); } };

// ── Outlook: Termine als .ics-Datei (derselbe Aufbau wie der bestehende Kalender-Export) ──
X.icsDatei = (name, einsaetze) => {
  if (!window.tmIcs) return X.msg("Der Kalender-Export steht in dieser Fassung nicht bereit.", "error");
  const text = tmIcs.build(einsaetze, { skipCancelled: true }), n = (text.match(/BEGIN:VEVENT/g) || []).length;
  if (!n) return X.msg("Im gewählten Zeitraum gibt es keinen Einsatz für den Kalender-Export.", "error");
  if (gesperrt()) return X.msg(SPERRTEXT + " Dort entsteht hier eine Outlook-Datei mit " + n + (n === 1 ? " Termin." : " Terminen."), "info");
  tmIcs.download(text, dateiName(name) + "-" + U.today() + ".ics");
  X.msg("Outlook-Datei mit " + n + (n === 1 ? " Termin" : " Terminen") + " erstellt.");
};

// ── Einsätze als Zeilen (Kalender, Projektplan) ────────────────────────
const stand = (x) => !x.lead ? "Referent offen" : x.d < U.today() ? "durchgeführt" : U.zOffen(x) ? "Zusage offen" : X.feat.zusagen ? "bestätigt" : "geplant";
X.aus = {
  stand,
  // Für das Blatt: wenige, gut lesbare Spalten
  eKopfDruck: (mitProjekt) => ["Datum", "Zeit / Umfang"].concat(mitProjekt ? ["Kunde", "Projekt"] : [], ["Beschreibung", "Ort", "Lead", "Co-Lead", "Stand"]),
  eZeileDruck: (x, mitProjekt) => [U.wt(x.d) + ", " + U.dmy(x.d), x.beginn ? U.zeit(x) : U.umfang(x.e)].concat(mitProjekt ? [x.p ? x.p.firmaName : "", x.p ? x.p.title : ""] : [], [x.e.title || "", x.e.ort || "", x.lead ? U.name(x.lead) : "offen", x.co ? U.name(x.co) : "", stand(x)]),
  // Für Excel: jede Angabe in einer eigenen Spalte, das Datum sortierbar
  eKopf: (mitProjekt) => ["Datum", "Wochentag"].concat(X.feat.zeiten ? ["Beginn", "Ende"] : [], ["Umfang"], mitProjekt ? ["Kunde", "Projekt", "Projekt-Nr."] : [], ["Beschreibung", "Ort", "Lead", "Co-Lead"], X.feat.zusagen ? ["Zusage Lead", "Zusage Co-Lead"] : [], ["Stand"]),
  eZeile: (x, mitProjekt) => [x.d, U.wt(x.d)].concat(X.feat.zeiten ? [x.beginn || "", x.ende || ""] : [], [U.umfang(x.e)], mitProjekt ? [x.p ? x.p.firmaName : "", x.p ? x.p.title : "", x.p ? x.p.projektNr || "" : ""] : [],
    [x.e.title || "", x.e.ort || "", x.lead ? U.name(x.lead) : "", x.co ? U.name(x.co) : ""], X.feat.zusagen ? [x.lead ? x.zL : "", x.co ? x.zC : ""] : [], [stand(x)])
};

// ── Listen: die gezeigte Tabelle drucken ───────────────────────────────
// Die Tabelle wird für das Blatt neu aufgebaut: Text in festen Spalten. So hängt der Druck nicht von der Fensterbreite ab
// (schmale Fenster zeigen dieselbe Tabelle als Karten).
const LISTEN = { projekte: ["Projekte", "Projekt", "Projekte"], einsaetze: ["Einsätze", "Einsatz", "Einsätze"], konzeption: ["Aufwand", "Eintrag", "Einträge"], abrechnungen: ["Abrechnungen", "Abrechnung", "Abrechnungen"], firmen: ["Firmen", "Firma", "Firmen"] };
// Text einer Zelle in Stücken: zuerst die Hauptzeile, dann die Unterzeilen. Kacheln und Balken sind Schmuck;
// wo eine Kachel den Text trägt (Datum), steht er für das Blatt in data-druck.
const stuecke = (el) => { const k = el.cloneNode(true);
  k.querySelectorAll("[data-druck]").forEach((x) => x.replaceWith(document.createTextNode(x.dataset.druck)));
  k.querySelectorAll("svg, [hidden], [aria-hidden='true'], .ei-av, .fi-dot-sig, .tmx-meter").forEach((x) => x.remove());
  const kern = k.querySelector(".tmx-zl-t") || k;
  return [...kern.childNodes].map((n) => (n.textContent || "").replace(/\s+/g, " ").trim()).filter((t) => t && t !== "—"); };
// Was eingeschränkt ist, steht unter dem Titel: gelesen aus der Leiste über der Liste
const filterText = () => { const bar = document.querySelector("#view-root .tmx-leiste"), t = []; if (!bar) return t;
  const su = bar.querySelector("input"); if (su && su.value.trim()) t.push("Suche: " + su.value.trim());
  bar.querySelectorAll("[role='group']").forEach((g) => { const b = g.querySelector("button[aria-pressed='true']"), txt = b ? b.textContent.trim() : "";
    if (txt && !/^alle/i.test(txt)) t.push((g.getAttribute("aria-label") ? g.getAttribute("aria-label") + ": " : "") + txt); });
  bar.querySelectorAll("select").forEach((el) => { if (el.value) t.push((el.getAttribute("aria-label") || "Auswahl") + ": " + el.options[el.selectedIndex].text.trim()); });
  return t; };
X.listeDruck = () => { const r = state.filters.route, tab = document.querySelector("#view-root table"), L = LISTEN[r] || ["Liste", "Zeile", "Zeilen"];
  const zeilen = tab ? [...tab.querySelectorAll("tbody tr")].filter((z) => !z.hidden && !z.classList.contains("tmx-fi-leer") && z.querySelector("td")) : [];
  const unter = (n) => [n + " " + L[n === 1 ? 1 : 2]].concat(filterText()).join(" · ");
  // Die erstellten Abrechnungen stehen als Karten in der Liste: für das Blatt werden sie zu Zeilen
  const karten = r === "abrechnungen" ? [...document.querySelectorAll("#view-root .abr-card[data-action='abr-select']")] : [], kt = (k, q) => { const el = k.querySelector(q), dd = el && el.querySelector("[data-druck]"); return (dd ? dd.dataset.druck : (el || {}).textContent || "").replace(/\s+/g, " ").trim(); };
  if (karten.length) return X.druck({ titel: L[0], unter: unter(karten.length), quer: true, html: '<div class="tmx-druck-liste">' +
    X.druckTab(["Datum", "Abrechnung", "Firma und Projekt", "Status", "Betrag"], karten.map((k) => [kt(k, ".abr-card-date"), kt(k, ".abr-card-title"), kt(k, ".abr-card-meta"), kt(k, ".abr-card-betrag + div"), kt(k, ".abr-card-betrag")]), [4]) + "</div>" });
  if (!zeilen.length) return X.msg("Die Liste ist leer. Es gibt nichts zu drucken.", "error");
  const kopf = [...tab.querySelectorAll("thead th")], zahl = kopf.map((th, i) => (th.classList.contains("num") ? i : -1)).filter((i) => i >= 0);
  const html = '<table class="tmx-dtab"><thead><tr>' + kopf.map((th, i) => "<th" + (zahl.includes(i) ? ' class="num"' : "") + ">" + esc(stuecke(th).join(" ").replace(/[↑↓↕⇅]/g, "").trim()) + "</th>").join("") + "</tr></thead><tbody>" +
    zeilen.map((z) => "<tr>" + [...z.children].map((td, i) => { const t = stuecke(td); return "<td" + (zahl.includes(i) ? ' class="num"' : "") + ">" + esc(t[0] || "") + (t.length > 1 ? "<small>" + esc(t.slice(1).join(" · ")) + "</small>" : "") + "</td>"; }).join("") + "</tr>").join("") + "</tbody></table>";
  X.druck({ titel: L[0], unter: unter(zeilen.length), quer: true, html: '<div class="tmx-druck-liste">' + html + "</div>" });
};
// Firmenliste als Tabelle: die gezeigten Firmen
X.firmenExport = () => { const ids = [...document.querySelectorAll("tr[data-action='fi-select']")].filter((z) => !z.hidden).map((z) => Number(z.dataset.id)), t = U.today();
  const zeilen = ids.map((id) => { const f = state.data.firms.find((y) => y.id === id) || {}, rf = ((state.raw && state.raw.firms) || []).find((y) => Number(y.id) === id) || {};
    const ks = state.data.contacts.filter((c) => c.firmaLookupId === id && !c.archiviert), kid = new Set(ks.map((c) => c.id));
    const letzte = X.d.notizen.filter((n) => n.firmaId === id).map((n) => n.datum).sort().pop() || "", naechst = U.einsaetze().filter((x) => x.p && x.p.firmaLookupId === id && x.d >= t).map((x) => x.d).sort()[0] || "";
    return [f.title || "", f.adresse || "", f.plz || "", f.ort || "", f.land || "", f.hauptnummer || "", rf.Kategorie || "", f.klassifizierung || "", f.vip ? "ja" : "", ks.length,
      state.enriched.projekte.filter((p) => p.firmaLookupId === id && !p.archiviert).length, state.data.tasks.filter((a) => kid.has(a.kontaktId) && X.aufgOffen(a.status)).length, letzte, naechst]; });
  X.tabelle("Firmen", [{ name: "Firmen", kopf: ["Firma", "Adresse", "PLZ", "Ort", "Land", "Hauptnummer", "Kategorie", "Segment", "VIP", "Kontakte", "Laufende Projekte", "Offene Aufgaben", "Letzte Aktivität", "Nächster Einsatz"], zeilen }]);
};
// Ein Knopf für jede Liste: Drucken und Export. Bei den Firmen ist der Export die Firmenliste, sonst der Export der bestehenden App.
X.listeAus = (b) => X.ausMenu(b, [["TMX.listeDruck()", "drucken", "Drucken", "Die Liste, wie sie jetzt gezeigt wird."],
  state.filters.route === "firmen" ? ["TMX.firmenExport()", "tabelle", "Excel-Liste", "Die gezeigten Firmen mit Adresse und Kennzahlen."]
    : ["TMX.exportBasis(document.getElementById('" + b.id + "'))", "tabelle", "Excel oder Outlook", "Projekte, Einsätze und Aufwand als Datei, mit Auswahl nach Jahr, Firma und Person."]]);
// Der Export der bestehenden App (Excel und Outlook) öffnet unverändert, nur am neuen Knopf statt am alten
X.exportBasis = (knopf) => { const m = document.getElementById("tmx-aus"); if (m) m.remove();
  ctrl.toggleExportDropdown(); const dd = document.getElementById("tm-export-dd"); if (!dd || !knopf) return;
  const b = knopf.getBoundingClientRect(); dd.style.top = Math.round(b.bottom + 6) + "px"; dd.style.right = Math.max(10, Math.round(window.innerWidth - b.right)) + "px"; };
})();
