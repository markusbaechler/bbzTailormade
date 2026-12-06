# Pilot der TM-App

Dieser Ordner ist die Pilot-Fassung: die produktive App mit neuem Aussehen und den neuen Teilen. Grundlage ist `docs/Bauplan_v0_5.md`.

| Datei | Herkunft | Ändern |
|---|---|---|
| `index.html`, `app.js`, `app.css` | erzeugt aus den Dateien im Hauptordner | nein, immer neu erzeugen |
| `tm/*.js`, `tm/*.css` | die neuen Teile | ja, hier wird gearbeitet |
| `tm/config.js` | Einstellung des Pilots, unter anderem die Schreibsperre `nurLesen` | nur nach Freigabe des Auftraggebers |
| `tm/schutz.js` | Schreibsperre | nein |
| `manifest.json`, `service-worker.js` | eigene Fassung für den Pilot | selten |

## Erzeugen und prüfen

```bash
python3 tools/build_pilot.py
```

```bash
python3 tools/build_pilot.py --demo /tmp/tm-entwurf
```

```bash
node tests/pruefung.js /tmp/tm-entwurf
```

Der erste Befehl erzeugt den Pilot neu. Der zweite erzeugt den Entwurf mit Beispieldaten und nachgebautem SharePoint. Der dritte lässt alle Prüfungen laufen (braucht Node und Playwright).

Nach jeder Änderung an `tm/` oder an der produktiven App: neu erzeugen, prüfen, beides zusammen einchecken.

Der Ablauf des Go-Live mit den Befehlen `--golive` und `--zurueck` steht in `docs/Go-Live.md`.
