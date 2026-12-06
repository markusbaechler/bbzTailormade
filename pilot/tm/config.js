// Einstellungen der Pilot-App. Diese Datei ist der einzige Unterschied zwischen Pilot und späterem Betrieb.
window.TM_CONFIG = {
  modus: "pilot",        // "pilot" | "demo" | "produktiv"
  nurLesen: false,       // Speichern ist möglich: Freigabe des Auftraggebers vom 6. Dezember 2026 für Stufe 2 (Speicherprobe). Mit «true» ist der Pilot wieder schreibgeschützt.
  redirectUri: "https://markusbaechler.github.io/bbzTailormade/pilot/"
};
