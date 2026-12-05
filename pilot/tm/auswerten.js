// TM-Erweiterung, Teil 5: Zahlen je Projekt (Rahmen, Richtwert, abgerechnet, offen). Angezeigt werden sie in der «Übersicht».
(() => {
"use strict";
const X = window.TMX, U = X.u;
// Zeitraum-Regel: von Januar bis Juni die letzten sechs Monate, von Juli bis Dezember das laufende Kalenderjahr
X.zeitraum = (mode) => { const t = new Date(), y = t.getFullYear(); mode = mode || X.aw.periode;
  if (mode === "alles") return { von: "0000-00-00", bis: "9999-12-31", label: "Alle Einträge" };
  if (mode === "jahr" || (mode === "auto" && t.getMonth() >= 6)) return { von: y + "-01-01", bis: y + "-12-31", label: "Kalenderjahr " + y };
  const von = U.iso(new Date(y, t.getMonth() - 6, t.getDate())); return { von, bis: U.today(), label: "Letzte sechs Monate" };
};
X.awRows = (z) => { const inR = (d) => { const s = h.toDateInput(d); return s >= z.von && s <= z.bis; }, t = U.today();
  return state.enriched.projekte.filter((p) => !p.archiviert).sort((a, b) => (a.firmaName + a.title).localeCompare(b.firmaName + b.title)).map((p) => {
    const alle = (p.einsaetze || []).filter((e) => !["abgesagt", "abgesagt-chf"].includes(e.einsatzStatus)), es = alle.filter((e) => inR(e.datum)), ks = (p.konzeintraege || []).filter((k) => inR(k.datum));
    const std = ks.reduce((s, k) => s + (k.aufwandStunden || 0), 0), done = es.filter((e) => h.toDateInput(e.datum) < t).length;
    const posten = es.filter((e) => e.abrechnung !== "keine Verrechnung").map((e) => [e.totalBetrag || 0, e.abrechnung === "abgerechnet", h.toDateInput(e.datum) < t])
      .concat(ks.filter((k) => k.verrechenbar === "verrechenbar").map((k) => [k.anzeigeBetrag || 0, k.abrechnung === "abgerechnet", true]));
    const sum = (f) => posten.filter(f).reduce((s, x) => s + x[0], 0);
    const next = alle.map((e) => h.toDateInput(e.datum)).filter((d) => d >= t).sort()[0] || null;
    return { p, n: es.length, done, std, rw: X.richtwert(p.id), rahmen: p.konzeptionsrahmenTage, abg: sum((x) => x[1]), off: sum((x) => !x[1]), offDone: sum((x) => !x[1] && x[2]), next };
  }); };
X.awSet = (k, v) => { X.aw[k] = v; ctrl.render(); };
})();
