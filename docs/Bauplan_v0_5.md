# bbz Tailormade · Bauplan 0.5

**Stand 6. Dezember 2026, ergänzt nach dem fünften Klicktest und der Durchsicht vor dem Go-Live | ersetzt Bauplan 0.4**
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

### Anpassungen nach dem vierten Klicktest

| Rückmeldung des Auftraggebers | Umsetzung |
|---|---|
| «Zurück» wird übersehen, Navigation intuitiver | Jede Einzelseite (Firma, Projekt, Abrechnung erstellen) hat oben links den Knopf «Zurück» und daneben den Pfad, zum Beispiel Projekte › Beispielbank AG › Führung im Wandel. Jeder Teil des Pfads ist anklickbar. Die alten «Zurück»-Links sind entfernt |
| Firmenliste: nur Kunden zeigen, Filter A/B/C, Akquisition und VIP weg | Die Liste öffnet mit «Kunden». Ein Umschalter bietet Kunden, Lieferanten, Übrige, Alle. Über der Liste steht, wie viele Firmen ausgeblendet sind, mit «Alle zeigen». Die Filter nach Segment und VIP sind entfernt, sortiert wird über die Spaltenköpfe. Segment und VIP bleiben als Angabe in der Zeile sichtbar |
| Notizen im Projekt umbenennen | «Notizen zum Projekt» (Feld Bemerkungen des Projekts) und «Notizen aus CRM» (Aktivitäten aus dem CRM). Im Überblick heisst die Karte «Letzte Notiz aus CRM» |
| Plan: Klick auf einen Einsatz soll nicht in den Kalender führen | Der Klick öffnet die Einzelheiten als Fenster über dem Plan: Uhrzeit, Zusage, Zuteilen, «Bearbeiten». Der Plan bleibt stehen und zeigt die Änderung sofort. «+ Einsatz» steht im Kopf des Plans. «Im Kalender zeigen» ist ein Knopf im Fenster |
| Kontakt-Ansicht schlecht gestaltet, Adresse fehlt | Neuer Aufbau: Kopf mit Name, Funktion und Firma; Knöpfe für E-Mail und Anruf; die Blöcke «Erreichbar», «Zur Person» und «Adresse». Bezeichnung und Wert stehen nebeneinander |
| «+ Aktivität» oben rechts auf der Firmenseite ist irreführend | Entfernt. Der Knopf steht bei der Karte «Aktivitäten» |
| Drucken und Export, vor allem Kalender und Projektplan | «Drucken / Export» im Kalender (Drucken, Excel-Liste, Outlook-Termine) und im Projektplan (Drucken, Excel-Liste). «Drucken» auf den Listen Projekte, Einsätze, Aufwand und erstellte Abrechnungen. Firmenliste mit Drucken und Excel-Liste |

| Begriff | Regel |
|---|---|
| **Zurück** | Führt einen Schritt zurück auf die vorher gezeigte Seite; der Knopf nennt sein Ziel. Ein Projekt öffnet im Reiter, in dem es verlassen wurde. Die Zurück-Taste des Browsers geht denselben Weg. Ist ein Formular offen, schliesst sie zuerst das Formular. Ohne Vorgeschichte führt «Zurück» zur übergeordneten Liste |
| **Kategorie der Firma** | Massgebend ist das Feld `Kategorie` der CRM-Liste. Firmen ohne Kategorie zählen als Kunden, damit keine Firma verschwindet. Fehlt das Feld, entfällt der Umschalter |
| **Adresse beim Kontakt** | Das CRM führt keine Adresse je Person. Gezeigt wird die Adresse der Firma. Bei der Firma «Privatpersonen» steht der Kommentar des Kontakts als «Adresse und Notizen». Fehlt die Adresse, führt ein Knopf zum Formular der Firma |
| **Druckansicht** | Gedruckt wird ein eigenes Blatt in A4 quer mit Titel und Datum. Der Kalender druckt den gezeigten Zeitraum mit der gewählten Person, darunter die Liste der Einsätze. Der Projektplan druckt die ganze Zeitachse, darunter Einsätze und Planschritte. Das Blatt zeigt immer die breite Fassung, unabhängig von der Fensterbreite. Ein PDF entsteht über «Als PDF speichern» im Druckdialog |
| **Excel-Liste** | Eine Zeile je Einsatz, Planschritt oder Firma, das Datum in sortierbarer Form. Mit der Excel-Bibliothek der bestehenden App entsteht eine .xlsx-Datei, ohne sie eine .csv-Datei, die Excel öffnet |
| **Outlook-Termine** | Derselbe Aufbau und dieselbe Kennung je Einsatz wie im bestehenden Kalender-Export. Abgesagte Einsätze fehlen |
| **Entwurf** | Die eingebettete Vorschau sperrt Drucken und Herunterladen. Dort bleibt die Druckansicht als Vorschau stehen, und der Export zeigt die Tabelle mit «Tabelle kopieren». Im Pilot entstehen Ausdruck und Datei |
| **Esc** | Schliesst Ansichten (Kontakt, Einsatz, Export-Vorschau, Druckansicht). Formulare bleiben offen, damit keine Eingabe verloren geht |

**Annahme zur Firmenliste.** «Akquisition» ist in den Daten ein Segment, keine Kategorie. Firmen in Akquisition bleiben deshalb unter «Kunden» sichtbar. Sollen sie ausgeblendet sein, braucht es dafür eine eigene Regel.

### Anpassungen nach dem fünften Klicktest

Rückmeldung des Auftraggebers: Das Design bricht. Die Übersicht ist zugänglich, die anderen Darstellungen fallen deutlich ab. Leitsatz der Umsetzung: **ein Seitenkopf, eine Zeilensprache**, beide von der Übersicht übernommen.

| Was abfiel | Umsetzung |
|---|---|
| Jede Seite hatte einen anderen Kopf: kleiner Titel, Reiter, Filter und Knöpfe an wechselnden Stellen | Alle Hauptseiten haben denselben Kopf wie die Übersicht: oben eine graue Zeile, die sagt, was die Seite zeigt (zum Beispiel «132 Kunden · 68 weitere Firmen sind ausgeblendet»), darunter der grosse Titel, daneben die Reiter der Unterseiten, rechts die Knöpfe. Titel und erste Karte stehen auf allen Hauptseiten an derselben Stelle |
| Suche und Filter lagen lose auf dem Hintergrund | Sie stehen im Kopf der Karte, deren Liste sie filtern |
| Listen waren enge Tabellen mit Strichen, Farbmarken und Sortierpfeilen in jeder Spalte | Zeilen wie auf der Übersicht: vorn eine Kachel (Kürzel der Firma oder Datum), dann der Haupttext kräftig und der Nebentext grau darunter. Leere Felder bleiben leer. Der Stand ist Punkt und Wort. Der Sortierpfeil steht nur an der sortierten Spalte, an den übrigen erscheint er beim Überfahren |
| Zwei Knöpfe für die Ausgabe («Drucken» und «Export») | Ein Knopf «Drucken / Export» auf jeder Liste. Auf Auswertung und «Abzurechnen» heisst er «Export» |
| Karten füllten immer die ganze Fensterhöhe | Eine Karte ist so hoch wie ihr Inhalt, höchstens so hoch wie das Fenster. Lange Listen scrollen in der Karte, Filter und Spaltenköpfe bleiben stehen |
| Telefon: Listen ohne Rand, Projektliste als Karte | Alle Listen sind Karten mit Rand wie auf der Übersicht. Die ganze Seite scrollt, Suche und Filter wandern mit nach oben weg |

| Begriff | Regel |
|---|---|
| **Hauptseite** | Übersicht, Firmen, Projekte (Alle Projekte, Einsätze, Aufwand, Auswertung), Kalender, Abrechnung (Abzurechnen, Erstellt). Einzelseiten (Firma, Projekt, Abrechnung erstellen) behalten «Zurück» und Pfad |
| **Kalender** | Der gezeigte Zeitraum ist der Titel der Seite, zum Beispiel «Dezember 2026» |
| **Kachel der Firma** | Zwei Buchstaben aus den ersten zwei Wörtern des Namens. Rechtsformen wie AG oder GmbH zählen nicht. Die Farbmarken je Firma in Einsätze und Aufwand entfallen |
| **Datumskachel** | Wochentag, Tag, Monat. Das Jahr steht nur dabei, wenn es nicht das laufende ist. Im Ausdruck steht das volle Datum |
| **Farbige Marke** | Steht in den Listen Einsätze und Aufwand nur noch, wo etwas zu tun ist («Referent offen», «Klärung nötig»). Segment und VIP der Firma bleiben Marken |
| **Punkt bei der Firma** | Steht in der Spalte «Letzte CRM-Aktivität» und nennt beim Überfahren seine Bedeutung |
| **Export** | «Excel oder Outlook» im Menü und der Knopf «Export» öffnen den bestehenden Export-Dialog unverändert. Die alte Schaltfläche «Export» oben rechts ist ausgeblendet. Diese Regel ersetzt die Aufteilung der Knöpfe aus dem vierten Klicktest |
| **Stelle beim Neuzeichnen** | Wird dieselbe Seite neu gezeichnet, bleibt die Liste an der Stelle stehen, an der man war. Das gilt neu auch für die Projektliste und für die Listen auf dem Telefon |

**Entscheide ohne Vorgabe des Auftraggebers.** Die Rückmeldung nannte kein Zielbild. Folgende Punkte hat Claude Code entschieden; jeder lässt sich einzeln zurücknehmen.

| Entscheid | Folge |
|---|---|
| Zwei Zeilen Text je Eintrag in allen Listen | Zeilenhöhe bei 1440 × 900: Projekte 63 statt 39 px, Firmen 63 statt 58 px, Einsätze und Aufwand 69 statt 61 px. Die Projektliste zeigt dadurch rund 11 statt 17 Projekte ohne Scrollen |
| Farbmarken je Firma entfernt, Stand als Punkt und Wort | Ruhigeres Bild; die Firma ist nur noch am Namen erkennbar |
| Ein Knopf «Drucken / Export» | Der bestehende Export liegt einen Klick tiefer |
| Zeitraum als Titel des Kalenders | Das Wort «Kalender» steht nur noch in der Navigation |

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

### Externe Prüfung vom 6. Dezember 2026

Eine externe Prüfung (ChatGPT, Stand `fd951ac`) nannte 38 Befunde. Alle wurden am aktuellen Stand nachgestellt. Die meisten stammen aus der bestehenden App und gelten dort heute schon. Behoben sind sie im Pilot im Modul `pilot/tm/sicher.js`, das sich vor und hinter die Funktionen der bestehenden App hängt. Die bestehende App bleibt unverändert.

| Nr. | Befund | Jetzt im Pilot |
|---|---|---|
| 02 | Abrechnung meldete Erfolg, obwohl eine Position nicht verknüpft war | Erfolg und PDF erst, wenn jede Position auf die Abrechnung zeigt. Sonst wird alles zurückgenommen |
| 03 | Doppelklick oder zwei Sitzungen erzeugten zwei Abrechnungen | Sperre gegen den zweiten Klick. Vor dem Anlegen wird frisch geprüft, ob eine Position inzwischen abgerechnet ist |
| 04 | Abgerechneter Einsatz liess sich ändern und löschen, die Abrechnung änderte sich rückwirkend | Ändern und Löschen sind gesperrt, bis die Abrechnung gelöscht ist |
| 05 | Beim Löschen einer Abrechnung konnte ein Einsatz «abgerechnet» hängen bleiben | Die Abrechnung wird erst gelöscht, wenn keine Position mehr auf sie zeigt |
| 06, 16 | Von SharePoint abgelehnte Firma, Projekt oder Person galten als gespeichert. Nach einem Fehler blieb ein halbes Projekt zurück | Die Ablehnung ist ein Fehler. Ein halb angelegter Eintrag wird entfernt, der zweite Versuch legt genau einen an |
| 08 | Negative Stunden oder Stück ergaben ein negatives Honorar | abgewiesen |
| 09 | Entfernter Co-Referent blieb eingeteilt und verrechnet | Person, Co-Betrag und Co-Zusage gehen mit |
| 10, 27 | Betrag von Hand, Ort, Bemerkungen und Ansätze liessen sich nicht leeren | Ein geleertes Feld wird geleert. Eine bewusst gesetzte 0 bleibt eine 0 |
| 11 | Projekt erst im Formular gewählt: Kilometer sichtbar, Betrag 0 | Der Betrag wird gerechnet |
| 14 | Projekt löschen liess die Marke in den CRM-Notizen stehen | Die Marke wird entfernt, die Notiz bleibt |
| 19 | Datum der Abrechnung ging beim Wechsel des Reiters verloren | bleibt |
| 20 | «Halbtag» fehlte ohne Tagesansatz und erschien ohne Halbtagesansatz | Jede Kategorie hängt an ihrem eigenen Ansatz |
| 21 | Personensuche: sichtbarer Name und gespeicherte Person konnten auseinanderfallen | Beim Verlassen steht wieder die gewählte Person im Feld |
| 23 | Einsatz ohne Lead liess sich nur nach erneutem «Lead noch offen» ändern | lässt sich direkt ändern |
| 24 | Gelöschter Planschritt blieb als Nummer in der Pendenz | Der Bezug wird geleert |
| 29 | Fehlender Zugriff sah aus wie fehlende Liste. Ein gescheitertes Neuladen wurde von der Erfolgsmeldung überdeckt | «Stand der neuen Felder» nennt den Grund. Scheitert das Neuladen, steht das da |
| 31 | PDF zeigte «&amp;amp;» statt «&» | Klartext |
| 33 | Archiviertes Projekt mit offenem Betrag verschwand aus «Abzurechnen» | bleibt sichtbar, mit dem Vermerk «archiviert» |
| 34 | Muster des Projektplans konnte bei zwei Personen doppelt entstehen | Vor dem Anlegen wird frisch nachgelesen |
| 35 | Die Konsole des Browsers enthielt Notizen und Adressen | Sie nennt nur noch Vorgang und Feldnamen |
| 36 | Kopie eines Einsatzes ohne Lead bekam die angemeldete Person | bleibt ohne Lead |
| 37 | Notiz mit Projekt, aber ohne Häkchen «Projektbezug» | Ist ein Projekt gewählt, ist das Häkchen gesetzt |
| – | Zusatzfund: Ein mehrtägiger Einsatz hatte nach dem Bearbeiten 1 Tag und den Betrag für 1 Tag | Dauer und Betrag bleiben |
| – | Zusatzfund: Ein Einsatz in einem archivierten Projekt wanderte beim Bearbeiten ins erste aktive Projekt | bleibt in seinem Projekt |
| – | Zusatzfund: Ein Tippfehler in einem Zahlenfeld («2100e») galt als leeres Feld | Hinweis, der bisherige Wert bleibt |
| 13, 17, 38 | Zusage bei Referentenwechsel, Betrag in «Abzurechnen», Pfade für die Hauptadresse | waren auf diesem Stand schon behoben |

**Entscheide des Auftraggebers vom 6. Dezember 2026**

| Nr. | Frage | Entscheid | Umsetzung |
|---|---|---|---|
| 01 | Co-Referent zusätzlich verrechnen? | Ja, wie gebaut: Zuschlag nur, wenn im Projekt ein Co-Ansatz steht | unverändert |
| 04 | Abgerechneten Einsatz ändern? | Nein, zuerst die Abrechnung zurücknehmen | gesperrt |
| 07 | Wegspesen bei Absage? | Fallen weg | Beim Wählen einer Absage schalten die Wegspesen aus. Wer eine Fahrt trotzdem verrechnen will, schaltet sie danach wieder ein |
| 12, 30 | Tarifwechsel im Projekt? | Gilt nur für neue Einträge | Ein bestehender Einsatz oder Aufwand behält seinen Betrag, solange Kategorie, Menge und Projekt gleich bleiben |
| 15 | Kontakt wechselt die Firma? | Der Nachfolger wird Ansprechperson, Ergänzungen über Notizen | keine Änderung |
| 18 | «Abgesagt mit Kostenfolge» in «Offen / abzurechnen»? | Ja | Die Kennzahl zählt sie mit. «Total Umsatz» zählt kostenlose Absagen nicht mehr |
| 22 | Uhrzeiten im Outlook-Export? | Ja | Ein eintägiger Einsatz mit Beginn und Ende steht als Termin mit Uhrzeit (Ortszeit), sonst ganztägig |
| 26 | Drei oder mehr Referenten? | Selten, mit zwei Erfassungen lösbar | keine Änderung |

Die Korrekturen selbst wurden unabhängig gegengeprüft. Die neun Funde daraus sind behoben, unter anderem: Nach «inzwischen abgerechnet» blieb die Auswahl blockiert; ein hängendes PDF sperrte die Seite; ein gespeicherter Betrag 0 wurde nie mehr neu gerechnet; eine an- und wieder abgewählte Absage liess die Wegspesen weg.

**Aus der externen Prüfung offen**

| Nr. | Punkt | Einordnung |
|---|---|---|
| 12 | Nach einem Tarifwechsel zeigt das Formular zurückgerechnete Kilometer. Der gespeicherte Betrag bleibt richtig | Braucht zwei neue Spalten (Kilometer, Ansatz je Einsatz) |
| 22 | Mehrtägiger Einsatz steht im Kalender und im Export am ersten Tag | wie die bestehende App |
| 24 | Eine Pendenz lässt sich abhaken und verwerfen, aber nicht umbenennen oder neu terminieren | Funktionslücke, kein Fehler |
| 25 | Wer als «Verantwortlich» wählbar ist; archivierte Kontakte in der Personensuche | Braucht ein Merkmal «internes Team» in den Daten |
| 28 | Zwischen Prüfen und Schreiben kann eine fremde Änderung im selben Feld überschrieben werden. Die bestehenden Formulare schreiben alle Felder | Zeitfenster von Bruchteilen einer Sekunde. Ein vollständiger Schutz braucht die Versionsprüfung von SharePoint und ist nur gegen den echten SharePoint prüfbar |
| 32 | Eine falsch zugeordnete Notiz lässt sich nur neu erfassen | bewusste Vereinfachung |
| 34 | Muster gleichzeitig von zwei Personen | Das Fenster ist klein, ganz sicher nur mit einer eindeutigen Spalte in SharePoint |

**Neu für den Go-Live**

| Teil | Zweck |
|---|---|
| **Speicherprobe** im Benutzermenü | Prüft gegen den echten SharePoint jede Art von Speichern mit eigenen Testeinträgen, liest zurück, vergleicht und löscht wieder. Nur möglich, wenn das Speichern nicht gesperrt ist |
| `tools/build_pilot.py --golive` und `--zurueck` | Spielt die neue Fassung in den Hauptordner ein und nimmt sie wieder zurück. Die bestehende App liegt dazwischen in `basis/` |
| Prüfblock S | Nachtests zur externen Prüfung: Abrechnung mit Teilfehlern, Schutz abgerechneter Positionen, bestehende Formulare, Entscheide des Auftraggebers |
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
| `pilot/tm/` | alle neuen Teile: vierzehn Programmdateien, zwei Stildateien, Schriften, Einstellung, Schreibsperre |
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
| 6 | Datenzugriff, Einstellungen, Feldnamen und der Baustein für Outlook-Termine für die neuen Teile erreichbar | neue Teile nutzen denselben Zugang und denselben Kalender-Export |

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
| Drucken und Export | Beide lesen nur. Sie ändern nichts in SharePoint und sind auch mit Schreibsperre nutzbar |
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
| H | Weg zurück: Knopf, Pfad, Zurück-Taste des Browsers, offenes Formular. Kontakt-Ansicht mit Adresse, auch ohne Adresse und bei «Privatpersonen». Einsatz im Plan: zuteilen, Zusage, Uhrzeit, Bearbeiten, Schreibsperre. Drucken: Kalender in vier Ansichten, Projektplan, Listen, auch im schmalen Fenster. Export: Dateien werden erzeugt und gelesen (CSV, .ics), Aufruf der Excel-Bibliothek, Verhalten im Entwurf mit «Tabelle kopieren» |
| I | Seitenkopf und Zeilen: Titel und erste Karte stehen auf jeder Hauptseite wie auf der Übersicht (drei Breiten). Zeile über dem Titel, Reiter an fester Stelle, Filter in der Karte, kein Strich als Platzhalter, Kacheln, Punkt und Wort, Sortierpfeil. Ein Knopf für Drucken und Export, der bestehende Export öffnet sich unverändert. Projektliste mit 49 Projekten scrollt in der Karte. Telefon: ganze Seite scrollt, Stelle bleibt beim Neuzeichnen |
| F | Scrollen mit dem echten Mausrad in einem niedrigen Fenster und in Telefonbreite: Das Ende jeder neuen Seite ist erreichbar, auch bei 49 Projekten |
| E | Darstellung in vier Breiten, keine Fehlermeldungen in der Konsole |

Stand 6. Dezember 2026, nach dem fünften Klicktest und der Vorbereitung des Go-Live und den Korrekturen aus der externen Prüfung: 530 Prüfungen bestanden. Dazu gehören das Eintippen der Uhrzeit mit der Tastatur und die Bedienung mit dem Finger in der Grösse eines Handys.

Zusätzlich von Hand geprüft: die Druckausgabe als PDF (Querformat, Seitenumbrüche, Jahr auf einer Seite) und die Excel-Datei mit der echten Bibliothek in Fassung 0.18.5.

**Nicht geprüft**

| Punkt | Grund |
|---|---|
| Speichern gegen den echten SharePoint | Pilot ist schreibgeschützt. Geprüft ist gegen den nachgebauten SharePoint |
| Leeren einer Nachschlagespalte (Person von einem Einsatz entfernen) | Verhalten des echten SharePoint nicht bestätigt |
| Andere Browser als Chromium | nicht ausgeführt |
| Ausdruck auf Papier und Druckdialog eines echten Browsers | Geprüft ist das von Chromium erzeugte PDF |
| Excel-Datei mit der Bibliothek der App (Fassung 0.20.3) | Die Quelle war in der Prüfumgebung nicht erreichbar. Geprüft ist mit Fassung 0.18.5 derselben Bibliothek |
| Einlesen der .ics-Datei in Outlook | nicht ausgeführt. Geprüft ist der Inhalt der Datei |
| Zurück-Taste des Browsers im Entwurf (eingebettete Vorschau) | dort nicht prüfbar. Der Knopf «Zurück» der App arbeitet unabhängig davon |
| Listen mit den echten Daten (132 Firmen, lange Namen, fehlende Angaben) | Die echten Daten sind in der Prüfumgebung nicht einsehbar. Geprüft ist mit erfundenen Daten, die Firmenliste zusätzlich von Hand mit 132 nachgestellten Firmen |
| Projektplan mit den echten Daten eines grossen Projekts | Die echten Daten sind in der Prüfumgebung nicht einsehbar. Geprüft ist mit nachgestellten 44 Einsätzen |

## 9. Nächste Schritte

Der Ablauf steht in `docs/Go-Live.md`.

| Nr. | Schritt | Wer |
|---|---|---|
| 1 | Branch auf `main` übernehmen, Klicktest im Pilot, «Stand der neuen Felder» prüfen | Claude Code nach Freigabe, Auftraggeber |
| 2 | Schreibsperre im Pilot aufheben, Speicherprobe ausführen, Ergebnis an Claude Code | Claude Code nach Freigabe, Auftraggeber |
| 3 | Im Pilot arbeiten, Zwei-Personen-Test, Liste «Von Hand zu prüfen» | beide internen Personen |
| 4 | Umstellen mit `--golive` | Claude Code nach Freigabe |
