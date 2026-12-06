# bbz Tailormade · Bauplan 0.5

**Stand 6. Dezember 2026, ergänzt nach der Durchsicht vor dem Go-Live | ersetzt Bauplan 0.4**
**Gilt zusammen mit `docs/Auftrag_ChatGPT_SharePoint_Felder.md` (Auftrag an ChatGPT) und `docs/Go-Live.md` (Ablauf des Go-Live).**

## Begriffe

| Begriff | Bedeutung |
|---|---|
| **Erfassung** | Jeder Eintrag zu einem Projekt: ein Einsatz oder ein Aufwand |
| **Einsatz** | Verrechenbare, direkt zuteilbare Leistung mit festem Termin (Liste EinsaetzeTM) |
| **Aufwand** | Ad-hoc-Absprachen und frei wählbare Termine, zum Beispiel Vorbereitung oder Vorbesprechung (Liste KonzeptionTM) |
| **Aktivität** | Eintrag in der Kundenhistorie: Gespräch, Mail, Besuch (Liste CRMHistory). Hiess in Bauplan 0.4 «Gesprächsnotiz» |
| **Aufgabe beim Kunden** | Aufgabe zu einer Firma oder einem Kontakt (Liste CRMTasks), wie in der CRM-App |
| **Pendenz** | Aufgabe zu einem Projekt (Liste ProjektaufgabenTM) |
| **Referent offen** | Einsatz ohne Lead-Person |
| **Pilot** | Fassung der App unter `/pilot/` mit dem neuen Aussehen und allen neuen Teilen |
| **Entwurf** | Dieselbe Fassung mit erfundenen Beispieldaten, ohne Verbindung zu Microsoft |

Die Kalenderregel aus Bauplan 0.4 gilt weiter: Der Kalender zeigt alle Einsätze und keine Aufwände.

## 1. Was sich gegenüber 0.4 ändert

| Thema | Bauplan 0.4 | Bauplan 0.5 |
|---|---|---|
| Aussehen | Bestehende App bleibt, Reiter kommen dazu | Neues Aussehen, fünf Bereiche, Übersicht als Startseite |
| CRM | Absprung in die CRM-App | Firmen, Kontakte, Aktivitäten und Aufgaben werden in der TM-App gepflegt |
| Pilot | Liest und schreibt auf einer Test-Site | Zeigt die echten Daten und speichert nichts. Speichern wird im Entwurf mit Beispieldaten geprüft |
| Neue Felder | Nachschlagespalten, zuerst auf der Test-Site | Einfache Typen (Text, Zahl, Ja/Nein, Datum, Auswahl), direkt auf der echten Site |
| Einschalten neuer Teile | Je Schritt nach Freigabe | Jeder Teil schaltet sich selbst ein, sobald seine Felder vorhanden sind |
| Aktivität ohne Kontakt | Erlauben, CRM-App anpassen | Zurückgestellt. Der Kontakt bleibt Pflicht wie in der CRM-App |
| CRM-Feld «Projektbezug» | Weder lesen noch schreiben | Das Formular «Aktivität» schreibt es wie die CRM-App |
| Auswertung | Eigener Reiter «Auswerten» | Unterseite «Auswertung» im Bereich «Projekte», mit wählbarem Zeitraum |
| Stufe 0 (Test-Site, Schreibversuche) | Voraussetzung | Entfällt. Ersatz: Schreibsperre im Pilot und Prüfungen gegen einen nachgebauten SharePoint |
| Übernahme auf `main` | Offen | Claude Code erstellt den Pull Request und führt ihn zusammen. Er enthält nur Neues |

**Entscheide des Auftraggebers vom 5. Dezember 2026**

1. Der Pilot zeigt echte Daten und ist schreibgeschützt.
2. Teile, die neue Felder brauchen, sind eingebaut und bleiben aus, bis die Felder vorhanden sind.
3. Vom CRM werden zwei Blöcke übernommen: «Firmen und Kontakte pflegen» sowie «Aktivitäten und Aufgaben je Firma».
4. ChatGPT legt die neuen Felder direkt auf der echten Site an, nur hinzufügend und mit Protokoll.

## 2. Aufbau der App

Die Reihenfolge folgt dem Weg eines Auftrags.

| Bereich | Inhalt |
|---|---|
| **Übersicht** | Nächste Einsätze (diese und nächste Woche), fällige Aufgaben («Meine» oder «Alle»), eine Zeile «Bereit zur Abrechnung» |
| **Firmen** | Firmenliste mit Suche und Filtern in einer Leiste, Firmenseite mit Stammdaten, Kontakten, Aufgaben und Aktivitäten |
| **Projekte** | Projektliste, Projektseite mit den Reitern «Überblick», «Einsätze», «Aufwand», «Plan & Aufgaben», «Notizen», «Stammdaten». Unterseiten «Einsätze», «Aufwand» und «Auswertung» über alle Projekte |
| **Kalender** | Monat (Anfang), Woche, Quartal und Jahr. Personen als Knöpfe (nur wer im gezeigten Zeitraum einen Einsatz hat), Zuteilen, Zusagen, Uhrzeiten, «Referent offen» |
| **Abrechnung** | «Abzurechnen»: was sich jetzt abrechnen lässt. «Erstellt»: alle Abrechnungen |

Dazu kommen der Knopf **«+ Erfassen»** (Einsatz, Aufwand, Aktivität, Aufgabe, Kontakt, Firma) und das **Benutzermenü** hinter dem Kürzel oben rechts (Stand der neuen Felder, Daten neu laden, Abmelden).

### Anpassungen nach dem ersten Klicktest

| Rückmeldung des Auftraggebers | Umsetzung |
|---|---|
| Kontakte lassen sich nicht öffnen | Ein Klick auf einen Kontakt zeigt alle Angaben, seine offenen Aufgaben und die letzten Aktivitäten. «Bearbeiten» führt ins Formular |
| Firmenliste braucht zwei Klicks | Ein Klick auf eine Firma öffnet ihre Seite. Die Zwischenspalte entfällt |
| Projekte: Jahr fehlt, bei 50 Projekten unübersichtlich, mehrere Projekte je Firma | Projektliste mit Suche, Jahr und Status, nach Firma gruppiert. Im Projekt führt «Alle Projekte» zurück, weitere Projekte derselben Firma stehen im Projektkopf. Die Seitenspalte mit allen Projekten entfällt |
| «Abrechnung» war eine Tabellenübersicht | Die Tabellen «Einsätze» und «Aufwand» stehen neu unter «Projekte». «Abrechnung» zeigt je Projekt den Betrag, der bereit ist, mit dem Knopf «Abrechnung erstellen» |

| Begriff | Regel |
|---|---|
| **Jahr eines Projekts** | Jedes Jahr mit einem Einsatz oder Aufwand, dazu das Jahr aus der Projektnummer. Ein Projekt über den Jahreswechsel erscheint in beiden Jahren |
| **Bereit zur Abrechnung** | Einsätze mit Referent, die vorbei oder als «zur Abrechnung» markiert sind, und verrechenbarer Aufwand, beides noch nicht abgerechnet. Aufwand mit «Klärung nötig» zählt nicht mit und wird als Hinweis gezeigt |

«Abrechnung erstellen» öffnet die bestehende Seite. Angekreuzt ist, was als bereit gezählt wurde. Gespeichert wird erst mit «Abrechnen» auf dieser Seite. Der Weg aus dem Projekt bleibt wie bisher, ohne Vorauswahl.

Die Zahl «Noch nicht abgerechnet» in der Auswertung gilt für den gewählten Zeitraum. «Bereit zur Abrechnung» gilt ohne Zeitraum. Die beiden Zahlen können sich deshalb unterscheiden.

### Anpassungen nach dem zweiten Klicktest

| Rückmeldung des Auftraggebers | Umsetzung |
|---|---|
| Kalender: Monat zu wenig prominent, Quartal und Jahr gewünscht, Personen-Knöpfe unübersichtlich | Der Kalender beginnt im Monat. Jeder Einsatz steht mit Kunde, Projekt und Namen am Tag. Neu gibt es «Quartal» und «Jahr»: Die Farbe eines Tages zeigt die Anzahl Einsätze, ein Rahmen einen Einsatz ohne Referent. Ein Klick auf einen Tag zeigt rechts seine Einsätze. Die Personen stehen in einer Auswahlliste |
| Übersicht: «Braucht Aufmerksamkeit» ist nur Rauschen | Die Liste, die Kacheln und die Tabelle je Projekt sind von der Startseite entfernt. Es bleiben «Nächste Einsätze», «Aufgaben» und eine Zeile zur Abrechnung. Umsatz und die Tabelle je Projekt stehen unter «Projekte → Auswertung» |
| Projektliste unübersichtlich, Scrollen geht nicht | Eine Zeile je Projekt, ohne Zwischenzeilen je Firma, sortierbar nach Firma, Projekt, nächstem Einsatz und Betrag. Die Ursache des Scroll-Fehlers ist behoben (siehe unten) |
| Projekt: Planung und Notizen fehlen | Die Reiter «Plan & Aufgaben» und «Notizen» sind immer da. Fehlt in SharePoint eine Liste, zeigt der Reiter, was heute schon geht, und nennt, was fehlt |

| Begriff | Regel |
|---|---|
| **Aufgaben in der Übersicht** | Überfällig oder fällig in den nächsten 14 Tagen. «Meine»: Pendenzen, für die ich zuständig bin, und Aufgaben beim Kunden mit meinem Kürzel. «Alle»: alle Pendenzen und die Aufgaben bei Firmen mit einem aktiven Projekt |
| **Plan ohne die Liste `PlanElementeTM`** | Der Plan zeigt die Einsätze des Projekts auf der Zeitachse, in einer Zeile. Eigene Schritte lassen sich nicht erfassen |
| **Aufgaben ohne die Liste `ProjektaufgabenTM`** | Der Reiter zeigt die offenen Aufgaben beim Kunden (bestehende CRM-Liste). Sie lassen sich dort erfassen und abhaken |
| **Notizen im Projekt** | Zwei Arten: die «Bemerkung zum Projekt» aus den Stammdaten und datierte Notizen. Eine Notiz wird als Aktivität beim Kunden gespeichert und steht auch auf der Firmenseite |

**Scroll-Fehler.** Die bestehende App sperrt das Scrollen für jeden Bereich direkt unter dem Seitenrahmen. Die neuen Seiten (Übersicht, Projektliste, «Abzurechnen», Auswertung) waren davon betroffen: Der untere Teil war nicht erreichbar. Das ist behoben. Im Projekt scrollt in den neuen Reitern neu die ganze Seite, die Reiter bleiben oben stehen. Wird eine Seite neu gezeichnet, zum Beispiel nach dem Abhaken einer Aufgabe, bleibt die Stelle stehen.

### Anpassungen nach dem dritten Klicktest

| Rückmeldung des Auftraggebers | Umsetzung |
|---|---|
| Alte Seiten mit Filterspalte links (Firmen, Einsätze, Aufwand) | Die Spalte links ist weg, auch bei den erstellten Abrechnungen. Suche und Filter stehen als Leiste über der Liste, die Liste nutzt die ganze Breite. Wenige feste Werte sind Knöpfe (Jahr, Kundenklasse, «Nur VIP»), lange Listen eine Auswahl (Firma, Person, Status). Eine gesetzte Auswahl ist farbig, «Filter löschen» setzt alles zurück |
| Auswertung bricht im Aufbau | Alle Seiten folgen demselben Raster: Der Inhalt beginnt bündig mit dem Seitentitel und reicht bis zum rechten Rand. Vorher war der Inhalt der neuen Seiten eingerückt. Der Umsatz in der Auswertung steht über die ganze Breite |
| Kalender: Auswahl der Personen unübersichtlich | Die Personen stehen wieder als Knöpfe, aber nur wer im gezeigten Zeitraum (Woche, Monat, Quartal, Jahr) einen Einsatz hat, mit der Anzahl. Vorn stehen «Alle» und «Meine». Ein zweiter Klick hebt die Auswahl auf |
| Projektplan bei grossen Projekten nicht praktikabel | Der Plan ist eine Zeitachse mit einer Zeile je Spur statt einer Zeile je Einsatz. Alle Einsätze stehen in der Zeile «Präsenz», als Feld mit dem Tag im Monat. Jeder Monat hat eine Mindestbreite; lange Projekte lassen sich seitlich schieben, beim Öffnen ist heute sichtbar |

| Begriff | Regel |
|---|---|
| **Filterleiste** | Sie liest Auswahl und Stand aus den Filtern der bestehenden App und setzt denselben Zustand. Suche, Sortierung, Einzelheiten rechts und Export sind die der bestehenden App |
| **Personen im Kalender** | Gezählt wird, wer im gezeigten Zeitraum als Lead oder Co-Lead eingeteilt ist. Eine gewählte Person bleibt beim Blättern gewählt, auch wenn sie im neuen Zeitraum keinen Einsatz hat |
| **Zeile im Projektplan** | Einträge einer Spur stehen nebeneinander. Würden sich zwei überdecken, rückt der spätere eine Zeile tiefer. Zwei Einsätze an aufeinanderfolgenden Tagen stehen deshalb untereinander |
| **Farben der Einsätze im Plan** | Blau: geplant. Hellgrün: durchgeführt. Roter Rahmen: Referent offen |
| **Schritte ohne Datum** | Sie stehen unter der Zeitachse und lassen sich dort öffnen. Offene Rückmeldungen («wartet auf») stehen in einer eigenen Liste darunter |

**Annahme zum Projektplan.** Das genannte Projekt war in der Prüfumgebung nicht einsehbar. Nachgestellt wurde ein Projekt mit 44 Einsätzen über 15 Monate: Der alte Plan zeigte dafür 44 Zeilen und abgeschnittene Monatsnamen. Ob das der gemeinte Mangel ist, zeigt der nächste Klicktest.

### Durchsicht vor dem Go-Live (6. Dezember 2026)

Die neuen Felder und Listen sind seit dem 6. Dezember 2026 in SharePoint angelegt (Protokoll von ChatGPT, alle 24 Spalten mit Typ bestätigt).

| Rückmeldung des Auftraggebers | Umsetzung |
|---|---|
| Projektliste: Ein Klick auf die Firma soll das Projekt öffnen | Die ganze Zeile öffnet das Projekt, auch der Firmenname. Zur Firma führt der Firmenname im Projektkopf |

Zwei unabhängige Durchsichten des Programms und ein Abgleich mit der CRM-App haben Fehler gezeigt, die erst beim Speichern auf echten Daten aufgefallen wären. Behoben sind:

| Fehler | Jetzt |
|---|---|
| Zuteilen oder Entfernen eines Referenten meldete Erfolg, auch wenn SharePoint das Feld abgelehnt hatte | Die Ablehnung wird erkannt und als Fehler gezeigt |
| Formulare für Firma, Kontakt, Aktivität, Aufgabe und Planschritt schickten beim Bearbeiten alle Felder | Geschickt wird nur, was geändert wurde. Die Änderung einer Kollegin in einem anderen Feld bleibt stehen, ein Datum wird nicht neu geschrieben |
| Planschritt: «Verantwortlich» und «Spur» wurden beim Speichern überschrieben, wenn der Wert in der Auswahl fehlte | Der gespeicherte Wert bleibt wählbar |
| Scheiterte das Anlegen im zweiten Schritt, gingen ein korrigierter Titel oder Kontakt verloren. Nach «Abbrechen» blieb ein halber Eintrag zurück | Der zweite Versuch schickt Titel und Bezug mit. «Abbrechen» entfernt den halben Eintrag |
| «Bereit zur Abrechnung» zeigte den Betrag ohne Wegspesen | Der Betrag enthält die Wegspesen wie die Abrechnung selbst |
| Auswertung liess Einsätze «abgesagt mit Kostenfolge» weg, die Abrechnung verrechnet sie | Die Auswertung zählt den Betrag mit |
| Uhrzeit: Gespeichert wurde bei jeder getippten Ziffer | Gespeichert wird beim Verlassen des Feldes |
| Wechselte die Person im Formular «Einsatz», blieb die Zusage der alten Person stehen | Die Zusage fällt auf «geplant» zurück |
| Aktivität oder Aufgabe ohne Kontakt (Altbestand) liess sich nicht speichern. Eine E-Mail-Adresse in alter Schreibweise sperrte den ganzen Kontakt | Beides lässt sich speichern |
| Doppelklick auf «Speichern» legte einen Planschritt zweimal an | gesperrt |

| Balken «Konzeption» verglich die Stunden des Zeitraums mit dem Rahmen des ganzen Projekts | Der Balken zählt den Aufwand über das ganze Projekt |
| Vergangene Einsätze ohne Referent fehlten in «Abzurechnen» ohne Hinweis | «Abzurechnen» nennt sie mit Betrag und führt zum Einsatz im Kalender |
| Wurde ein Projekt gelöscht, blieben seine Pendenzen und Planschritte in SharePoint | Sie werden mitgelöscht |
| Lange Spaltenlisten: Die App las nur die erste Seite der Antwort von Microsoft | Sie liest alle Seiten |
| Ein Klick neben ein Formular liess einen halb angelegten Eintrag stehen | Jeder Weg, ein Formular zu schliessen, räumt ihn weg |
| Beginn getippt, mit Tab weiter, Ende getippt: Das Speichern des Beginns baute die Seite neu auf, die Eingabe des Endes ging verloren | Beginn und Ende werden zusammen gespeichert, sobald die Eingabe beide Felder verlassen hat |
| Während des Speicherns ging ein Klick unbemerkt verloren | Die Seite nimmt in dieser Zeit sichtbar keinen Klick an |
| Planschritt: Eine Bezeichnung, die mit einem Datum beginnt, galt nach einer Änderung dahinter als unverändert | Nur Datumsfelder werden als Datum verglichen |
| Lehnte SharePoint eine neue Person ab, fiel die Zusage trotzdem auf «geplant» zurück | Die Zusage bleibt, die App meldet den Fehler |
| Auswertung rechnete ohne Wegspesen, die Abrechnung mit | Beide rechnen mit Wegspesen |
| Speicherprobe: Ein Testeintrag, dessen zweiter Schritt scheiterte, blieb unbemerkt zurück | Er wird vermerkt und am Schluss gelöscht |

**Neu für den Go-Live**

| Teil | Zweck |
|---|---|
| **Speicherprobe** im Benutzermenü | Prüft gegen den echten SharePoint jede Art von Speichern mit eigenen Testeinträgen, liest zurück, vergleicht und löscht wieder. Nur möglich, wenn das Speichern nicht gesperrt ist |
| `tools/build_pilot.py --golive` und `--zurueck` | Spielt die neue Fassung in den Hauptordner ein und nimmt sie wieder zurück. Die bestehende App liegt dazwischen in `basis/` |
| Prüfblock M | Die bestehenden Funktionen im Pilot: Projekt, Einsatz, Aufwand, Abrechnung mit PDF, Exporte, Löschen |
| Prüfblock H | Go-Live-Probe in einer Kopie: einspielen, im Browser prüfen, zurücknehmen |

**Bekannt und so belassen**

| Punkt | Einordnung |
|---|---|
| Mehrtägiger Einsatz steht im Kalender am ersten Tag, mit dem Umfang «n Tage» | Die bestehende App und ihr Kalender-Export halten es gleich |
| Ein Datum, das direkt in SharePoint eingetippt wurde, zeigt die App einen Tag früher | Gilt heute schon für die TM-App und die CRM-App. Die App überschreibt ein solches Datum nicht mehr, wenn es im Formular nicht geändert wird |
| Firmenliste und Einsatzliste brauchen bei sehr vielen Einträgen über eine Sekunde | Aufbau aus der bestehenden App, unverändert. Gemessen mit 400 Firmen und 3000 Einsätzen |

## 3. Umfang und Schalter

| Teil | Braucht in SharePoint | Ohne diese Felder |
|---|---|---|
| Neues Aussehen, Übersicht, Kalender, Auswertung | nichts | immer vorhanden |
| Firmen, Kontakte, Aktivitäten, Aufgaben beim Kunden | nichts (bestehende CRM-Listen) | immer vorhanden |
| Einsatz ohne Referent planen | Lead-Spalte `PersonLookupId0` ist kein Pflichtfeld | App verlangt weiterhin einen Lead |
| Uhrzeiten im Kalender | `EinsaetzeTM.BeginnTM`, `EndeTM` | Einsätze erscheinen als Tageseinträge |
| Zusagen der Referenten | `EinsaetzeTM.ZusageLeadTM`, `ZusageCoLeadTM` | keine Zusage-Anzeige |
| Notiz mit Projektbezug | `CRMHistory.TMProjektIds` | Das Projekt zeigt alle Notizen des Kunden und sagt das. Das Formular hat keine Projektwahl |
| Richtwert Konzeption | `ProjekteTM.KurstageNeuTM`, `KurstageUpdateTM` | Auswertung ohne Richtwert |
| Pendenzen je Projekt | Liste `ProjektaufgabenTM` | Der Reiter zeigt die Aufgaben beim Kunden |
| Projektplan mit eigenen Schritten | Liste `PlanElementeTM` | Der Plan zeigt nur die Einsätze |

Der Stand ist in der App sichtbar: Benutzermenü → «Stand der neuen Felder».

**Nicht gebaut (zurückgestellt)**

| Thema | Grund |
|---|---|
| CRM: Listen über alle Firmen (alle Kontakte, Agenda, Pflege-Status, Auswertungen) | vom Auftraggeber nicht gewählt |
| CRM: Events, Geburtstage, Import, Administration | vom Auftraggeber nicht gewählt. Diese Angaben eines Kontakts bleiben beim Speichern unverändert |
| Spalten `FirmaTM`, `TMRequestId`, `EntraObjektId` | für den gewählten Umfang nicht nötig |
| Aktivität ohne Kontakt | bräuchte eine Anpassung der CRM-App |
| Pfeile im Plan, Verschieben mit der Maus, Outlook-Abgleich | wie in Bauplan 0.4 |

Die CRM-App unter crm.bbzsg.ch läuft unverändert weiter. Ihr Repository wird nicht verändert.

## 4. Pilot und Schreibsperre

| Punkt | Umsetzung |
|---|---|
| Adresse | `https://markusbaechler.github.io/bbzTailormade/pilot/` |
| Anmeldung | bestehende App-Registrierung, zusätzliche Adresse seit dem 5. Dezember 2026 eingetragen |
| Daten | die echten SharePoint-Listen |
| Schreibsperre | `pilot/tm/schutz.js` weist jede ändernde Anfrage an Microsoft ab, bevor sie den Browser verlässt. Die App meldet «Pilot: Speichern ist gesperrt. Es wurde nichts geändert.» |
| Einstellung | `pilot/tm/config.js`, Wert `nurLesen` |
| Produktive App | bleibt unter der bisherigen Adresse unverändert. Ihre Dateien im Hauptordner werden nicht angefasst |

Die Schreibsperre wird erst aufgehoben, wenn der Auftraggeber den Klicktest freigegeben hat.

## 5. Aufbau im Repository

| Ort | Inhalt |
|---|---|
| `app.js`, `index.html`, `app.css` (Hauptordner) | produktive App, unverändert |
| `pilot/tm/` | alle neuen Teile: zwölf Programmdateien, zwei Stildateien, Schriften, Einstellung, Schreibsperre |
| `pilot/index.html`, `pilot/app.js`, `pilot/app.css` | erzeugt aus der produktiven App. Nicht von Hand ändern |
| `tools/build_pilot.py` | erzeugt den Pilot, den Entwurf und die produktive Fassung. Spielt den Go-Live ein und nimmt ihn zurück |
| `basis/` (erst nach dem Go-Live) | die bestehende App, unverändert. Daraus werden Pilot und produktive Fassung erzeugt |
| `tests/pruefung.js` | automatische Prüfungen |
| `tests/package.json` | Bibliotheken für die Prüfung von PDF und Excel-Export. Die App selbst lädt sie aus dem Netz |
| `tests/ersatz/` | nachgebauter SharePoint und Beispieldaten für Entwurf und Prüfungen |

Der Pilot ist eine Kopie der produktiven App mit sechs einzeiligen Anpassungen. Das Werkzeug bricht ab, wenn eine davon nicht mehr passt.

| Nr. | Anpassung an der Kopie von `app.js` | Zweck |
|---|---|---|
| 1 | Adresse für die Anmeldung aus `tm/config.js` | Pilot hat eine eigene Adresse |
| 2 | Rohdaten der CRM-Listen bleiben nach dem Laden verfügbar | Formulare für Firma, Kontakt, Aktivität, Aufgabe |
| 3 | Pflichtprüfung «Lead» abschaltbar | Einsatz ohne Referent |
| 4 | Abrechnung nimmt nur Einsätze mit Lead auf | kein Betrag ohne Person |
| 5 | Link «alle Aktivitäten» öffnet die Firmenseite | kein Absprung in die CRM-App |
| 6 | Datenzugriff, Einstellungen und Feldnamen für die neuen Teile erreichbar | neue Teile nutzen denselben Zugang |

## 6. Neue Felder

Der genaue Auftrag steht in `docs/Auftrag_ChatGPT_SharePoint_Felder.md`.

| Liste | Spalten | Typ |
|---|---|---|
| EinsaetzeTM | `BeginnTM`, `EndeTM` | Text, Form `08:30` |
| EinsaetzeTM | `ZusageLeadTM`, `ZusageCoLeadTM` | Ja/Nein |
| CRMHistory | `TMProjektIds` | Text, Form `;12;34;` |
| ProjekteTM | `KurstageNeuTM`, `KurstageUpdateTM` | Zahl |
| ProjektaufgabenTM (neu) | `ProjektId`, `ZustaendigId`, `PlanElementId`, `Status`, `FaelligAm`, `ErledigtAm`, `ErledigtVon` | Zahl, Auswahl, Datum, Text |
| PlanElementeTM (neu) | `ProjektId`, `VerantwortlichId`, `Art`, `Spur`, `Beginn`, `Ende`, `AbgeschlossenAm`, `AntwortZugesagtAm`, `WartetAufText`, `VorlageSchluessel` | Zahl, Auswahl, Datum, Text |

**Abweichung von Bauplan 0.4, Abschnitt 7:** Bezüge auf Projekt, Person und Planschritt sind Zahlen statt Nachschlagespalten. Grund: Nachschlagespalten der TM-Listen lassen sich nur über einen zweiten Weg schreiben. Mit Zahlen ist ein Speichern eine Anfrage. Preis: SharePoint prüft nicht, ob die Nummer existiert.

Die Art «Durchführung» im Plan wird nicht gespeichert. Präsenztermine kommen direkt aus den Einsätzen.

## 7. Was die App zusichert

| Thema | Zusage |
|---|---|
| Kein falscher Erfolg | Eine Erfolgsmeldung erscheint erst nach der Bestätigung von SharePoint. Bei einem Fehler bleibt das Formular mit allen Eingaben offen |
| Anlegen in zwei Schritten | SharePoint behält beim Anlegen nur den Titel. Die App schreibt die übrigen Felder im zweiten Schritt. Scheitert dieser, ergänzt ein erneutes Speichern denselben Eintrag und legt keinen zweiten an |
| Gleichzeitiges Bearbeiten | Schnelländerungen (Zusage, Uhrzeit, Zuteilen, Aufgabe abhaken) prüfen vor dem Speichern, ob der Eintrag noch dem angezeigten Stand entspricht. Sonst erscheint ein Hinweis und die Ansicht wird aktualisiert |
| Formulare für Firma, Kontakt, Aktivität, Aufgabe | Wie in der CRM-App gilt: Wer zuletzt speichert, dessen Stand bleibt |
| Doppelte Einträge | Der Knopf «Speichern» ist während des Speicherns gesperrt. Eine Absicherung in SharePoint (`TMRequestId`) gibt es nicht |
| Rechte | Es gelten die Rechte von SharePoint |
| Abrechnung, PDF, Excel-Export, Kalender-Export | Programmteile unverändert. Zwei Änderungen: Einsätze ohne Lead werden nicht abgerechnet. Wer von «Abzurechnen» kommt, findet das Bereite angekreuzt und kehrt mit «Zurück» dorthin zurück |

## 8. Prüfungen

Aufruf: `python3 tools/build_pilot.py --demo <Ordner>` und danach `node tests/pruefung.js <Ordner>`.

| Block | Inhalt |
|---|---|
| M | Bestehende Funktionen im Pilot: Projekt anlegen und ändern, Einsatz, Aufwand, Abrechnung erstellen mit PDF, Stand setzen, Excel- und Kalender-Export, Abrechnung und Projekt löschen |
| H | Go-Live-Probe in einer Kopie des Repositorys: einspielen, produktive Fassung im Browser, erneuter Bau, zurücknehmen |
| A | Speicherprobe und die Korrekturen aus der Durchsicht. Alle neuen Felder vorhanden: Navigation, Übersicht, Auswertung, Projektliste mit Sortierung, Firmenliste, Kontakt-Ansicht, «Abzurechnen», Firma, Kontakt, Aktivität, Aufgabe, Erfassen-Menü, Kalender in vier Ansichten mit Personen-Knöpfen und Konfliktfall, Projekt mit Notizen, Einsatz ohne Lead, Abrechnung, Stand-Anzeige |
| B | Ohne neue Felder: Die Reiter bleiben, der Plan zeigt die Einsätze, die Aufgaben kommen vom Kunden. Bestehendes arbeitet, das Speichern einer Notiz fasst das neue Feld nicht an |
| C | Schreibsperre: kein Speichern erreicht Microsoft, auch nicht eine vorbereitete Abrechnung. Daten unverändert |
| D | Kennzahlen der unveränderten App und des Pilots sind auf gleichen Daten gleich |
| G | Filterleiste auf Einsätze, Aufwand, Firmen und erstellten Abrechnungen (Auswahl, Jahr, Suche, Löschen, Einzelheiten, Telefon). Raster: linker und rechter Rand jeder Seite. Projektplan: eine Zeile je Spur, Lage auf der Achse, nichts überdeckt sich, auch bei 44 Einsätzen und breiten Beschriftungen |
| F | Scrollen mit dem echten Mausrad in einem niedrigen Fenster und in Telefonbreite: Das Ende jeder neuen Seite ist erreichbar, auch bei 49 Projekten |
| E | Darstellung in vier Breiten, keine Fehlermeldungen in der Konsole |

Stand 6. Dezember 2026, nach der Vorbereitung des Go-Live: 341 Prüfungen bestanden. Dazu gehören das Eintippen der Uhrzeit mit der Tastatur und die Bedienung mit dem Finger in der Grösse eines Handys.

**Nicht geprüft**

| Punkt | Grund |
|---|---|
| Speichern gegen den echten SharePoint | Pilot ist schreibgeschützt. Geprüft ist gegen den nachgebauten SharePoint |
| Leeren einer Nachschlagespalte (Person von einem Einsatz entfernen) | Verhalten des echten SharePoint nicht bestätigt |
| Andere Browser als Chromium | nicht ausgeführt |
| Uhrzeit von Hand eintippen | In der Prüfumgebung nur nachgestellt. Im Klicktest in Chrome oder Edge prüfen |
| Excel-Export | Geprüft mit der Bibliothek in Version 0.18.5. Die App lädt 0.20.3 |
| Projektplan mit den echten Daten eines grossen Projekts | Die echten Daten sind in der Prüfumgebung nicht einsehbar. Geprüft ist mit nachgestellten 44 Einsätzen |

## 9. Nächste Schritte

Der Ablauf steht in `docs/Go-Live.md`.

| Nr. | Schritt | Wer |
|---|---|---|
| 1 | Branch auf `main` übernehmen, Klicktest im Pilot, «Stand der neuen Felder» prüfen | Claude Code nach Freigabe, Auftraggeber |
| 2 | Schreibsperre im Pilot aufheben, Speicherprobe ausführen, Ergebnis an Claude Code | Claude Code nach Freigabe, Auftraggeber |
| 3 | Im Pilot arbeiten, Zwei-Personen-Test, Liste «Von Hand zu prüfen» | beide internen Personen |
| 4 | Umstellen mit `--golive` | Claude Code nach Freigabe |
