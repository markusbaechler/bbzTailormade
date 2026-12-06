# bbz Tailormade · Go-Live in vier Stufen

**Stand 6. Dezember 2026 | gehört zu Bauplan 0.5**

Der Go-Live ist vorbereitet und in einer Kopie geprobt. Jede Stufe hat ein Kriterium, bei dem abgebrochen wird. Bis und mit Stufe 3 bleibt die bestehende App unter ihrer Adresse unverändert.

| Adresse | Heute | Nach Stufe 4 |
|---|---|---|
| `https://markusbaechler.github.io/bbzTailormade/` | bestehende App | neue Fassung |
| `https://markusbaechler.github.io/bbzTailormade/pilot/` | Pilot, ab Stufe 2 mit Speichern | Pilot |

## Stufe 1 · Pilot auf den neuen Stand bringen

| Nr. | Schritt | Wer |
|---|---|---|
| 1.1 | Den Branch mit allen Korrekturen auf `main` übernehmen | Claude Code, nach Freigabe |
| 1.2 | Pilot öffnen und neu laden. Kürzel oben rechts → «Stand der neuen Felder» → «Neu prüfen» | Auftraggeber |
| 1.3 | Klicktest gemäss der Liste «Von Hand zu prüfen» (unten), soweit ohne Speichern möglich | Auftraggeber |

**Abbruch:** Weniger als «7 von 7 Teilen sind eingeschaltet». Den Wortlaut unter der betroffenen Zeile an Claude Code geben.

## Stufe 2 · Speichern gegen den echten SharePoint prüfen

Bis hier ist das Speichern nur gegen einen nachgebauten SharePoint geprüft. Diese Stufe schliesst die Lücke.

| Nr. | Schritt | Wer |
|---|---|---|
| 2.1 | Schreibsperre im Pilot aufheben (`pilot/tm/config.js`, Wert `nurLesen` auf `false`), neu bauen, einchecken. **Erledigt am 6. Dezember 2026 nach Freigabe**; wirksam, sobald der Stand auf `main` ist | Claude Code |
| 2.2 | Pilot neu laden. Oben steht «Pilot · echte Daten, Speichern möglich» | Auftraggeber |
| 2.3 | Kürzel oben rechts → **Speicherprobe** → «Probe starten». Dauer etwa eine Minute | Auftraggeber |
| 2.4 | «Ergebnis kopieren» und an Claude Code geben, auch wenn alles bestanden ist | Auftraggeber |

Die Speicherprobe legt in jeder Liste einen Testeintrag mit dem Titel «ZZ-TM-Probe …» an, liest ihn zurück, vergleicht jedes Feld und löscht ihn wieder. Bestehende Einträge fasst sie nicht an. Sie prüft:

| Schritt der Probe | Was damit belegt ist |
|---|---|
| Firma, Kontakt, Aktivität, Aufgabe anlegen | Anlegen in zwei Schritten und die Bezüge Firma → Kontakt → Aktivität und Aufgabe |
| Felder leeren | Text, Auswahl, Datum und Mehrfachauswahl lassen sich leeren |
| Pendenz und Planschritt | Die zwei neuen Listen nehmen jeden Feldtyp an |
| Projekt mit Kurstagen | Zahl mit Dezimalstelle, und «0» bleibt von «leer» unterscheidbar |
| Einsatz mit Uhrzeit und Zusage | Die vier neuen Spalten auf `EinsaetzeTM` |
| Referent zuteilen und entfernen | Das Leeren der Lead-Spalte, bisher unbestätigt |
| Gleichzeitiges Bearbeiten | Eine fremde Änderung wird bemerkt |
| Testeinträge löschen | Nichts bleibt zurück |

**Abbruch:** Ein Schritt mit «Fehler». Die Schreibsperre wird wieder gesetzt, bis der Fehler behoben ist. Bleibt ein Testeintrag zurück, nennt die Probe Liste und Nummer.

## Stufe 3 · Im Pilot arbeiten

| Nr. | Schritt | Wer |
|---|---|---|
| 3.1 | Die Liste «Von Hand zu prüfen» vollständig durchgehen | Auftraggeber |
| 3.2 | Zwei-Personen-Test: Beide öffnen denselben Einsatz. Eine Person bestätigt die Zusage, die andere ändert die Uhrzeit | beide internen Personen |
| 3.3 | Ein bis zwei Wochen im Pilot arbeiten. Die bestehende App bleibt als Rückfall und zeigt dieselben Daten | beide internen Personen |

**Abbruch:** ein falscher Betrag, eine verlorene Eingabe oder eine Erfolgsmeldung ohne gespeicherte Daten.

In dieser Zeit laufen drei Apps auf denselben Daten. Das ist unkritisch: Die bestehende TM-App und die CRM-App kennen die neuen Felder nicht und lassen sie beim Speichern unberührt. Eine Ausnahme: Die bestehende TM-App rechnet auch Einsätze ohne Referent ab. Abrechnungen in dieser Zeit im Pilot erstellen.

## Stufe 4 · Umstellen

| Nr. | Schritt | Wer |
|---|---|---|
| 4.1 | `python3 tools/build_pilot.py --golive` | Claude Code, nach Freigabe |
| 4.2 | Alle Prüfungen laufen lassen, einchecken, auf `main` übernehmen | Claude Code |
| 4.3 | Die bisherige Adresse öffnen und neu laden. Es erscheint die neue Fassung ohne den Hinweis «Pilot» | Auftraggeber |
| 4.4 | Speicherprobe unter der bisherigen Adresse einmal wiederholen | Auftraggeber |

Der Befehl sichert die bestehende App nach `basis/` und schreibt die neue Fassung in den Hauptordner. Anmeldung, Symbole, Titel und Service Worker bleiben die der bestehenden App. Eine neue Adresse in der App-Registrierung braucht es nicht.

**Nach dem Umstellen:** Der Hauptordner ist ab dann ein Erzeugnis des Befehls. Änderungen an der bestehenden App gehören in `basis/`, Änderungen an den neuen Teilen in `pilot/tm/`. Wer direkt im Hauptordner ändert, verliert die Änderung beim nächsten Bau.

**Zurück:** `python3 tools/build_pilot.py --zurueck`, einchecken, auf `main` übernehmen. Danach steht die bestehende App Byte für Byte wieder im Hauptordner. Die Daten in SharePoint sind davon nicht betroffen: Die bestehende App ignoriert die neuen Felder und Listen.

## Von Hand zu prüfen

Diese Punkte lassen sich nicht automatisch prüfen.

| Nr. | Prüfung | Ab Stufe | Erwartung |
|---|---|---|---|
| H1 | Im Kalender Beginn und Ende von Hand eintippen, mit Tab von einem Feld zum anderen | 2 | Gespeichert wird einmal, sobald beide Felder verlassen sind. Im Chromium automatisch geprüft, von Hand nur noch in Edge und auf dem Handy |
| H2 | Eine Abrechnung erstellen und das PDF öffnen | 2 | Das PDF entspricht dem der bestehenden App |
| H3 | Excel-Export und Kalender-Export (.ics) öffnen | 1 | Dateien öffnen in Excel und Outlook |
| H4 | Die App in Edge und auf dem Handy öffnen | 1 | Alle fünf Bereiche bedienbar. In der Grösse eines Handys mit Fingerbedienung automatisch geprüft, aber nur im Chromium |
| H5 | Einen neuen Kontakt und eine Aktivität im Pilot erfassen, danach in der CRM-App ansehen | 2 | Beides erscheint dort richtig, mit Datum und Firma |
| H6 | Einen mehrtägigen Einsatz im Kalender ansehen | 1 | Er steht am ersten Tag mit dem Umfang «n Tage», wie in der bestehenden App |
| H7 | Projektplan eines grossen echten Projekts öffnen | 1 | Lesbar, seitlich verschiebbar |

## Was automatisch geprüft ist

Aufruf im Hauptordner des Repositorys:

```bash
python3 tools/build_pilot.py --demo /tmp/tm-entwurf
```

```bash
node tests/pruefung.js /tmp/tm-entwurf
```

Für die Prüfung von PDF und Excel-Export einmalig im Ordner `tests/`:

```bash
npm install
```

| Block | Inhalt |
|---|---|
| A | Alle neuen Teile: Erfassen, Ändern, Löschen, Speicherprobe |
| B | Dieselbe App ohne die neuen Felder |
| C | Schreibsperre des Pilots |
| D | Kennzahlen des Pilots und der bestehenden App sind gleich |
| G | Filterleiste, Raster, Projektplan |
| S | Absicherung: Abrechnung mit Teilfehlern und Doppelklick, Schutz abgerechneter Positionen, Leeren von Feldern, Entscheide des Auftraggebers |
| M | Bestehende Funktionen im Pilot: Projekt, Einsatz, Aufwand, Abrechnung mit PDF, Exporte, Löschen |
| F, E | Scrollen und Darstellung in vier Breiten |
| H | Go-Live-Probe in einer Kopie: einspielen, im Browser prüfen, zurücknehmen |

## Grenzen dieser Vorbereitung

Die Korrekturen aus der externen Prüfung vom 6. Dezember 2026 gelten im Pilot und in der neuen Fassung. Die bestehende App unter der bisherigen Adresse hat diese Fehler bis zur Stufe 4 weiterhin, vor allem bei der Abrechnung. Abrechnungen ab Stufe 2 im Pilot erstellen.

| Punkt | Einordnung |
|---|---|
| Speichern gegen den echten SharePoint | Erst nach Stufe 2 belegt. Bis dahin gilt: geprüft gegen den Nachbau, Feldnamen und Datumsform mit der CRM-App abgeglichen |
| Excel-Export | Geprüft mit der Bibliothek in Version 0.18.5. Die App lädt 0.20.3 |
| Andere Browser als Chromium | Nicht automatisch geprüft, siehe H4 |
| Firmenliste und Einsatzliste bei sehr vielen Einträgen | Der Aufbau dieser zwei Seiten stammt aus der bestehenden App. Bei 400 Firmen und 3000 Einsätzen braucht er über eine Sekunde. Die neuen Seiten brauchen unter 0,1 Sekunden |
| Mehrtägiger Einsatz | Steht im Kalender am ersten Tag. Die bestehende App und ihr Kalender-Export halten es gleich |
