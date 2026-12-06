// Einstellungen für den Entwurf und die automatischen Prüfungen (ersetzt pilot/tm/config.js).
// Schalter in der Adresse:  ?felder=aus   SharePoint ohne die neuen Felder und Listen
//                           ?nurlesen=1   Schreibsperre wie im Pilot
//                           ?leadpflicht=1  Lead ist in SharePoint ein Pflichtfeld
//                           ?ausgabe=an   Drucken und Herunterladen wie im Pilot (im Entwurf sonst gesperrt, weil die Vorschau beides nicht zulässt)
(() => {
  const q = new URLSearchParams(location.search);
  window.TM_ERSATZ = { felderAus: q.get("felder") === "aus", leadPflicht: q.get("leadpflicht") === "1" };
  window.TM_CONFIG = { modus: q.get("nurlesen") ? "pilot" : "demo", nurLesen: !!q.get("nurlesen"), ohneAusgabe: q.get("ausgabe") !== "an", redirectUri: location.href.split("?")[0] };
})();
