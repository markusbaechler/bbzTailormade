# bbz Tailormade · Bauplan 0.4

> **Ersetzt durch Bauplan 0.5** (`docs/Bauplan_v0_5.md`). Diese Fassung bleibt zum Nachlesen erhalten.

**Stand 5. Dezember 2026 | Reduzierter Umfang | ersetzt Bauplan 0.3**
**Gilt zusammen mit der Datenarchitektur 0.3 und den Änderungen in Abschnitt 7.**
**Fassung 0.4.7:** Alles Neue entsteht als Erweiterung innerhalb der bestehenden App, nicht als neue Oberfläche (siehe «Laufend · Navigation»). Einsätze dürfen ohne Lead geplant werden («Referent offen», siehe Schritt 2). Präzisierungen aus der Abstimmung mit ChatGPT eingearbeitet (Abschnitte 4, 5, 7 und 8). Begriffe gemäss Auftraggeber festgelegt (siehe «Begriffe»).

## Begriffe

Diese Begriffe gelten in allen Dokumenten, in der Oberfläche und in der Abstimmung zwischen den Beteiligten.

| Begriff | Bedeutung |
|---|---|
| **Erfassung** | Jeder Eintrag zu einem Projekt: ein Einsatz oder ein Aufwand |
| **Einsatz** | Verrechenbare, direkt zuteilbare Leistung mit festem Termin. Ein Eintrag im Bereich «Einsätze» (Liste EinsaetzeTM), unabhängig von der Kategorie: «Einsatz (Tag)», «Einsatz (Halbtag)», «Stunde», «Stück» oder «Pauschale» |
| **Aufwand** | Ad-hoc-Absprachen und frei wählbare Termine, zum Beispiel Vorbereitung, Vorbesprechung oder Call mit dem Kunden. Ein Eintrag im Bereich «Konzeption» (Liste KonzeptionTM). Wird gesondert erfasst und separat behandelt |
| **Erste Erfassung** | Die früheste Erfassung eines Projekts, oft ein Aufwand wie die Vorbesprechung |
| **Erste Durchführung** | Der früheste Einsatz eines Projekts |

**Kalenderregel des Auftraggebers:** Verrechenbares und direkt Zuteilbares gehört in den Planungskalender. Ad-hoc-Absprachen und frei wählbare Termine werden gesondert als Aufwand erfasst und separat behandelt.

**Umsetzung in den Daten:** Der Kalender zeigt alle Einträge der Liste EinsaetzeTM und keine Einträge der Liste KonzeptionTM. Massgebend ist der Bereich, in dem ein Eintrag erfasst wurde, nicht sein Verrechnungsstatus. Ein Einsatz mit dem Status «keine Verrechnung» erscheint deshalb im Kalender, ein verrechenbarer Aufwand nicht. Der Ausdruck «frühester Einsatz» wird nicht verwendet, wenn die erste Erfassung gemeint ist.

## 1. Was sich gegenüber 0.3 ändert

| Thema | Bauplan 0.3 | Bauplan 0.4 |
|---|---|---|
| Aufteilung | Backend (ChatGPT) und Frontend (Claude Code) | Microsoft-Umgebung (ChatGPT mit dem Auftraggeber) und gesamter Code (Claude Code) |
| Projektplan | Zeitbalken, Gates, Pfeile, Verschieben mit der Maus | Schrittliste mit Zeitbalken und Gates, Pflege über Formulare |
| Outlook | Abgleich in beide Richtungen als Pilot | entfällt vorerst, der bestehende Kalender-Export bleibt |
| Navigation | Umbau als erstes Paket | wächst mit jeder neuen Ansicht mit |
| Reihenfolge | Pakete A bis F | Stufe 0, danach sechs Schritte nach Nutzen und Risiko |
| Tests | «vorhandene Tests» (es gibt keine) | werden in Stufe 0 aufgebaut |
| Server | «das Backend prüft» | kein Server, Zusagen gemäss Abschnitt 6 |

## 2. Aufteilung und Regeln

| Wer | Verantwortet |
|---|---|
| **ChatGPT mit dem Auftraggeber** | Listen, Spalten, Rechte, Indizes, Anmelde-Einstellungen (App-Registrierung), Test-Site |
| **Claude Code** | Gesamter Code im Repository, einschliesslich Datenzugriff auf SharePoint, Beispieldaten und automatische Prüfungen |
| **Auftraggeber** | Fachliche Entscheide, Klicktest in der Pilotumgebung, Freigabe für den produktiven Einsatz |

**Regeln für die Microsoft-Umgebung**

1. Zuerst auf der Test-Site, erst nach Freigabe auf der produktiven CRM-Site.
2. Nur hinzufügen. Bestehende Listen und Spalten weder umbenennen noch löschen.
3. Jede Änderung protokollieren: Liste, Spalte, interner Name, Typ, Datum.

**Regeln für den Code**

1. Abrechnung, PDF, Excel-Export und Kalender-Export bleiben unverändert nutzbar.
2. Neue Ansichten entstehen in eigenen Dateien. Die bestehende `app.js` wird nur dort angefasst, wo es nötig ist.
3. Die App meldet nie einen Erfolg, der nicht von SharePoint bestätigt wurde. Es gibt keinen Ersatz mit Beispieldaten im produktiven Betrieb.
4. Eine neue Funktion wird erst produktiv, wenn sie in der Pilotumgebung per Klick freigegeben wurde.

**Übergabe von der Microsoft-Umgebung an den Code**

Der Vertrag zwischen beiden Seiten ist ein geprüfter Feldkatalog: interner Name, Typ, Lese- und Schreibname sowie eine echte Beispielantwort je Liste. Funktionsnamen aus Bauplan 0.3 sind nicht mehr Teil der Übergabe.

## 3. Umfang

**Wird gebaut**

- Kalender mit Wochen- und Monatsansicht aller Einsätze
- Zusagen je Person und optionale Uhrzeiten
- Schnellerfassung für Einsatz, Aufwand und Gesprächsnotiz
- Gesprächsnotiz mit mehreren Projekt-Tags
- Auswertung mit Budget, Richtwert und Zeitraumlogik
- Projektaufgaben und «Meine Pendenzen»
- Projektplan als Schrittliste mit Zeitbalken, Gates und Mustervorlage

**Wird nicht gebaut (zurückgestellt, später nachrüstbar)**

- Pfeile und Abhängigkeiten zwischen Planschritten
- Verschieben und Verbinden mit der Maus
- Outlook-Abgleich. Regel im Betrieb: Termine werden nur in der App geändert.
- Automatische Ampeln, Zeiterfassung, Timer, Phasenbuchungen
- Die Blöcke «Auftragsdetails» und «Einsatzcheck»

## 4. Stufe 0: Fundament

Stufe 0 kommt vor jeder neuen Funktion. Punkt 0.5 hat keine Abhängigkeit und kann sofort beginnen.

| Nr. | Aufgabe | Wer | Ergebnis |
|---|---|---|---|
| 0.1 | Spaltenexport aller acht bestehenden Listen über Graph (`/sites/{id}/lists/{liste}/columns`) | ChatGPT | JSON je Liste: interner Name, Anzeigename, Typ, Pflicht, Lookup-Ziel, Mehrfachwerte, Index |
| 0.2 | Je Liste ein echtes Beispiel-Item (`/items?$expand=fields&$top=1`), Personendaten anonymisiert | ChatGPT | JSON je Liste |
| 0.3 | Test-Site mit denselben acht Listen, gleicher Struktur und wenigen Testdaten | ChatGPT | Adresse der Test-Site |
| 0.4 | Schreibversuche auf der Test-Site gemäss Liste unter dieser Tabelle. Die drei neuen Spalten von CRMHistory werden dafür auf der Test-Site vorgezogen | ChatGPT | Je Versuch Anfrage, Antwort und zurückgelesene Werte, auch bei Misserfolg |
| 0.5 | Automatische Prüfungen für den Bestand: Beträge der Abrechnung, PDF, Excel-Export, Kalender-Export. Sie laufen mit Beispieldaten im Browser und ohne Zugriff auf Microsoft | Claude Code | Prüfungen laufen bei jeder Änderung |
| 0.6 | Pilotumgebung unter `https://markusbaechler.github.io/bbzTailormade/pilot/`. Sie liest und schreibt ausschliesslich auf der Test-Site, über beide Schnittstellen (Graph und SharePoint-REST), ist deutlich als Test markiert und verweigert den Start, wenn sie auf die produktive Site zeigt | Claude Code. ChatGPT registriert die Adresse als zusätzliche Redirect-URI | Pilot-Adresse |
| 0.7 | Schreibweg vereinheitlichen: ein Speichern ist eine Anfrage, mit Versionsprüfung. Heute sind es bis zu drei Anfragen über zwei Schnittstellen | Claude Code, nach 0.4 | Einsatz, Konzeption und Projekt speichern über den neuen Weg |

**Schreibversuche zu 0.4**

1. Einzel- und Mehrfach-Lookup gemeinsam schreiben (`CRMHistory.FirmaTM` und `CRMHistory.TMProjekte`), auf beiden Pfaden `/items/{id}` und `/items/{id}/fields`, mit aktuellem ETag.
2. Gegenprobe mit veraltetem ETag. Erwartet wird 412 und unveränderte Werte.
3. Bestehenden Einzel-Lookup schreiben, dessen interner Name auf «LookupId» endet (`FirmaLookupId` auf ProjekteTM mit dem Schlüssel `FirmaLookupIdLookupId`). Massgebend ist der zurückgelesene Wert, nicht der Statuscode.
4. Mehrfach-Lookup auf eine leere Menge setzen.
5. Item per POST in einer einzigen Anfrage anlegen, mit Lookup und `TMRequestId`. Ein zweiter POST mit derselben ID muss abgewiesen werden.

**Vergleich Test-Site und Produktion:** Nach dem Nachbau wird der Spaltenexport auch auf der Test-Site gezogen. Jede Abweichung der internen Namen wird ausgewiesen, auch Gross- und Kleinschreibung und Endungen wie `LookupId0`.

## 5. Schritte

### Schritt 1 · Kalender, nur lesend

- Woche und Monat umschaltbar. Start in der laufenden Woche.
- Zeigt alle Einsätze, unabhängig von der Kategorie, mit Projekt, Kunde, Ort, Lead und Co-Lead. Aufwände wie Vorbesprechungen oder Vorbereitungen erscheinen nicht (siehe Kalenderregel unter «Begriffe»).
- Ein gemeinsamer Einsatz ist eine Karte mit beiden Personen. Parallele Einsätze sind getrennte Karten am selben Tag.
- In der Woche stehen die Namen ausgeschrieben, im Monat als Kürzel mit Detailansicht.
- Ein Klick öffnet den Einsatz mit Link zum Projekt.
- Eigene Einsätze sind hervorgehoben. Die Zuordnung von Anmeldung zu Kontakt läuft wie heute über den Namen.
- Einsätze ohne Uhrzeit erscheinen als Tageseinträge. Das ist bei der Planung der Normalfall. Die Wochenansicht ist deshalb nach Tagen gegliedert und nicht nach Stunden. Die Karte zeigt den Umfang: Tag, Halbtag, Stunden oder Stück.

**Braucht aus der Microsoft-Umgebung:** nichts.

**Abnahme per Klick**

| Prüffall | Sichtbares Ergebnis |
|---|---|
| Zwei Personen leiten am selben Tag je einen Kurs | Zwei Karten am richtigen Tag |
| Ein Kurs mit Lead und Co-Lead | Eine Karte mit beiden Personen |
| Woche ohne Einsätze | Klarer Leerzustand, keine Fehlermeldung |
| Schmale Ansicht auf dem Handy | Woche und Monat bedienbar |

### Schritt 2 · Zusagen, Uhrzeiten, Schnellerfassung

- Zusage je Person am Einsatz: geplant oder bestätigt.
- Beide internen Personen dürfen die telefonische Zusage eines Netzwerkpartners erfassen. Externe haben keinen Login.
- Wechselt die Person, wird die alte Zusage im selben Speichern zurückgesetzt.
- Optionale Uhrzeiten für Beginn und Ende. Der Kalender unterscheidet «mit Uhrzeit» und «Zeit offen».
- Ein Einsatz darf ohne Lead gespeichert werden, zum Beispiel wenn der Referent erst gesucht wird. Er heisst dann «Referent offen», ist im Kalender und im Projekt klar markiert und steht für alle sichtbar in der Liste «Referent gesucht». Die Person wird später im Einsatz zugeteilt. Heute verlangt die App zwingend einen Lead (`app.js`, Prüfung «Bitte Lead-Person wählen»).
- «Referent offen» ergibt sich aus dem leeren Lead. Dafür braucht es keine neue Spalte.
- Ein Einsatz ohne Lead lässt sich nicht in eine Abrechnung aufnehmen.
- Schnellerfassung «Einsatz» und «Aufwand» von überall. Einstieg erst Kunde, dann Projekt. Aus einem geöffneten Projekt sind beide vorausgewählt.

**Braucht aus der Microsoft-Umgebung:** vier Spalten auf EinsaetzeTM (`BeginnTM`, `EndeTM`, `ZusageLeadTM`, `ZusageCoLeadTM`), `EntraObjektId` auf CRMContacts. Die Lead-Spalte auf EinsaetzeTM (`PersonLookupId0`) darf kein Pflichtfeld sein; ChatGPT prüft das im Spaltenexport und meldet das Ergebnis. Stufe 0.7 ist abgeschlossen.

**Abnahme per Klick**

| Prüffall | Sichtbares Ergebnis |
|---|---|
| Person A bestätigt die Zusage einer Netzwerkpartnerin, Person B aktualisiert | Bestätigter Status am selben Einsatz |
| Beide ändern gleichzeitig denselben Einsatz | Hinweis statt stiller Überschreibung, die Eingabe bleibt erhalten |
| Viele Firmen, mehrere gleichnamige Projekte | Schnellerfassung findet das richtige Projekt über Kunde und Projektnummer |
| Einsatz mit Lead und Co-Lead abrechnen | Beträge und PDF unverändert gegenüber heute |
| Einsatz ohne Lead erfassen, später eine Person zuteilen | Zuerst «Referent offen» im Kalender, im Projekt und unter «Referent gesucht». Nach der Zuteilung eine normale Karte mit «geplant» |
| Einsatz ohne Lead abrechnen wollen | Die App nimmt ihn nicht in die Abrechnung auf und sagt warum |

### Schritt 3 · Gesprächsnotiz mit Projekt-Tags

- Grosse, sofort beschreibbare Textfläche.
- Firma ist Pflicht, Datum ist vorbelegt, Kontakt ist optional (siehe Abschnitt 8).
- Projekte der Firma als Tags, auch mehrere. Aus einem Projekt heraus ist dessen Tag vorausgewählt.
- Beim Wechsel der Firma werden unpassende Tags und Kontakte vor dem Speichern entfernt.
- Die Kundenansicht ist chronologisch. Im Projekt erscheint dieselbe Notiz, nicht eine Kopie.
- Alte Notizen ohne Firmenbezug bleiben wie heute über den Kontakt sichtbar.
- Das CRM-Feld «Projektbezug» wird von dieser App weder gelesen noch geschrieben.
- Schnellerfassung «Gesprächsnotiz» von überall.

**Braucht aus der Microsoft-Umgebung:** drei Spalten auf CRMHistory (`FirmaTM`, `TMProjekte`, `TMRequestId` als eindeutige Spalte).

**Zusätzlich für Notizen ohne Kontakt:** SharePoint darf den Kontakt nicht als Pflichtfeld erzwingen, und die CRM-App muss angepasst werden. Ihre Firmenansicht findet Notizen heute nur über den Kontakt. Neu wertet sie zuerst `FirmaTM` aus und verwendet für Einträge ohne `FirmaTM` den bisherigen Kontaktpfad. Die CRM-App liegt in einem eigenen Repository, siehe Abschnitt 8.

**Abnahme per Klick**

| Prüffall | Sichtbares Ergebnis |
|---|---|
| Ein Anruf, zwei Projekt-Tags | Ein Eintrag beim Kunden, sichtbar in beiden Projekten |
| Akquisition nur mit Firma | Notiz in der Kundenhistorie, kein Projektzwang |
| Speichern bricht wegen Netzfehler ab, erneut speichern | Text bleibt erhalten, keine doppelte Notiz |
| Notiz in der CRM-App bearbeiten | Beide Tags bleiben erhalten, CRM-Feld «Projektbezug» unverändert |
| Sehr lange Notiz, archiviertes Projekt als Tag | Lesbar und auffindbar |

### Schritt 4 · Auswertung

- Je Projekt: vereinbarter Rahmen, Richtwert, bereits verrechnet, noch offen. Einheiten sind angeschrieben.
- Richtwert = 3 × neue Kurstage + 1 × aktualisierte Kurstage. Eine fehlende Angabe erscheint als «offen», eine bewusste Null als 0.
- Zeitraum-Regel: von Januar bis Juni die letzten sechs Monate, von Juli bis Dezember das laufende Kalenderjahr. Sie gilt als Voreinstellung in «Auswerten» und in den bestehenden Listen «Einsätze», «Konzeption» und «Abrechnungen». Der Zeitraum ist sichtbar und überschreibbar.
- Filter gelten einheitlich für Einsätze, Aufwände und Abrechnungen. Archivierte Projekte bleiben lesbar.

**Braucht aus der Microsoft-Umgebung:** zwei Spalten auf ProjekteTM (`KurstageNeuTM`, `KurstageUpdateTM`).

**Abnahme per Klick**

| Prüffall | Sichtbares Ergebnis |
|---|---|
| Testdatum im Juni und im Januar | Sechs Monate rückwärts, auch über den Jahreswechsel |
| Testdatum im Juli | Laufendes Kalenderjahr |
| Ein neuer und ein aktualisierter Kurstag, je drei Durchführungen | Richtwert vier Konzeptionstage, sechs Einsätze |
| Projekt ohne Budgetangabe | Anzeige «offen» |

### Schritt 5 · Projektaufgaben

- Eine Aufgabe ist eine konkrete Handlung mit zuständiger Person, optionaler Fälligkeit und Status (offen, erledigt, verworfen).
- «Meine Pendenzen» zeigt die eigenen offenen Aufgaben bis zum Ende des Zeitraums, einschliesslich überfälliger. Aufgaben ohne Datum stehen beim Projekt.
- Erledigen schliesst nur die Aufgabe. Wiedereröffnen setzt das Erledigt-Datum zurück.
- «Zuständig» kann auch ein Netzwerkpartner ohne Login sein. «Erledigt von» ist immer die angemeldete interne Person. Lässt sich die Anmeldung keinem Kontakt zuordnen, speichert die App nicht und meldet das.
- Bestehende CRM-Aufgaben bleiben wie heute sichtbar und werden nicht vermischt.

**Braucht aus der Microsoft-Umgebung:** neue Liste ProjektaufgabenTM. `EntraObjektId` ist für beide internen Personen gefüllt.

**Abnahme per Klick**

| Prüffall | Sichtbares Ergebnis |
|---|---|
| Aufgabe «Freitag nachfragen» erledigen | Verschwindet aus den offenen Pendenzen |
| Aufgabe ohne Fälligkeit | Steht beim Projekt, nicht in der Wochenübersicht |
| Erledigte Aufgabe wieder öffnen | Erscheint wieder als offen |

### Schritt 6 · Projektplan als Schrittliste

- Sechs optionale Musterspuren: Auftragsklärung, Datenplanung, Konzeption, Lernstart, Präsenz, Transfer.
- «Muster übernehmen» legt die Schritte an. Wiederholtes Übernehmen verdoppelt nichts. Eigene Schritte sind möglich.
- Drei Arten von Schritten: Arbeitspaket (Zeitbalken), Gate (Zieldatum), Durchführung (zeigt den echten Einsatz mit dessen Termin, Personen und Ort).
- Darstellung: Spuren untereinander, Balken auf einer Zeitachse, Gates als Marke. Schritte ohne Datum haben einen sichtbaren Platz.
- Pflege über ein Formular: Datum, Abschluss, verantwortliche Person, «Warten auf», zugesagter Antworttermin.
- Das Lernziel-Gate nennt ausdrücklich Lernziele, Eingangskompetenzen und Transferkompetenzen.
- Aufgaben aus Schritt 5 lassen sich an einen Planschritt hängen. «Warten auf» und die zugehörige Aufgabe stehen nahe beieinander.
- Präsenztermine ohne gespeicherten Planschritt werden direkt aus den Einsätzen angezeigt.

**Braucht aus der Microsoft-Umgebung:** neue Liste PlanElementeTM in der vereinfachten Form gemäss Abschnitt 7.

**Abnahme per Klick**

| Prüffall | Sichtbares Ergebnis |
|---|---|
| Projekt ohne Plan | Projekt bleibt voll nutzbar |
| Muster zweimal übernehmen | Jeder Schritt ist genau einmal vorhanden |
| Datum eines Einsatzes ändern | Die Änderung erscheint einmal im Plan und einmal im Kalender |
| Nachfass-Aufgabe erledigen | Das zugehörige Gate bleibt offen |

### Laufend · Navigation

Grundsatz: Die bestehende App bleibt, wie sie ist. Aussehen, Kopfzeile, die fünf Reiter «Projekte», «Einsätze», «Konzeption», «Abrechnungen» und «Firmen», alle Formulare und der Excel-Export bleiben erhalten. Neues kommt an diesen Stellen dazu:

| Wo | Was kommt dazu | Mit Schritt |
|---|---|---|
| Kopfzeile | Reiter «Planen»: Kalender (Schritt 1), «Referent gesucht» (Schritt 2), «Meine Pendenzen» (Schritt 5) | 1, 2 und 5 |
| Kopfzeile | Knopf «+ Erfassen» (Einsatz, Aufwand, Gesprächsnotiz) | 2 und 3 |
| Bestehendes Einsatz-Formular | Wahl «Lead noch offen» | 2 |
| Bestehende Einsatz-Listen | Kennzeichnung «Referent offen» | 2 |
| Projektansicht | zusätzliche Reiter neben den bestehenden: «Notizen» (Schritt 3), «Aufgaben» (Schritt 5), «Plan» (Schritt 6) | 3, 5 und 6 |
| Firmenansicht | Gesprächsnotizen mit Projektbezug, auch ohne Kontakt | 3 |
| Projektansicht | Kennzahl «Richtwert Konzeption» neben den bestehenden Kennzahlen | 4 |
| Kopfzeile | Reiter «Auswerten» | 4 |

Ein eigener Bereich «Administrieren» entfällt. Seine Aufgabe übernehmen die bestehenden Reiter «Einsätze», «Konzeption» und «Abrechnungen» mit der Zeitraum-Regel aus Schritt 4 als Voreinstellung. Der Startbildschirm bleibt «Projekte».

## 6. Was die App zusichert

| Thema | Zusage |
|---|---|
| Gleichzeitiges Bearbeiten | Vor dem Speichern wird geprüft, ob der Eintrag seit dem Öffnen geändert wurde. Bei einer Abweichung erscheint ein Hinweis, die Eingabe bleibt erhalten und der aktuelle Stand wird angezeigt. |
| Doppelte Notiz | Jede neue Notiz trägt einen einmaligen Schlüssel. SharePoint weist ein Doppel ab, sofern die eindeutige Spalte im Tenant funktioniert. |
| Fehler | Kein Erfolg ohne Bestätigung von SharePoint. Bei Netzfehler oder abgelaufener Sitzung bleibt die Eingabe erhalten. Die Anmeldung läuft über den bestehenden Weg. |
| Rechte | Es gelten die Rechte von SharePoint. Die App kann sie nicht verschärfen. |
| Fachliche Regeln | Regeln wie «Tag gehört zur gleichen Firma» prüft die App beim Speichern im Browser. SharePoint selbst erzwingt sie nicht. |

## 7. Änderungen an der Datenarchitektur 0.3

Diese Tabelle ist der Auftrag an ChatGPT. «Folge» ergibt sich aus dem reduzierten Umfang. «Antrag» ist ein Vorschlag von Claude Code. ChatGPT hat allen sechs Anträgen zugestimmt, zwei davon mit Präzisierung.

| Element | Änderung | Art | Grund |
|---|---|---|---|
| PlanElementeTM.Vorgaenger | entfällt | Folge | keine Pfeile |
| KalenderZuordnungenTM | entfällt | Folge | Outlook zurückgestellt |
| EinsaetzeTM.OutlookUebernommenAmTM und OutlookUebernommenVonTM | entfallen | Folge | Outlook zurückgestellt |
| Prüfungen «Selbst-Lookups» und «Outlook separat» (Abschnitt 7 der Architektur) | entfallen | Folge | nicht mehr nötig |
| PlanElementeTM.Phase (Verweis auf sich selbst) | ersetzen durch Auswahlspalte `Spur` mit den sechs Musterspuren und «Individuell» | Antrag | kein Selbstverweis nötig |
| PlanElementeTM.Art | Werte: Arbeitspaket, Gate, Durchführung | Antrag | «Phase» ist jetzt die Spalte `Spur` |
| PlanElementeTM.VorlageSchluessel (neu, Text, eindeutig) | hinzufügen. Die App füllt den Schlüssel immer: bei Musterschritten aus Projekt und Musterschritt, bei eigenen Schritten mit einem Zufallswert | Antrag, präzisiert | verhindert Doppel beim wiederholten Übernehmen und blockiert dasselbe Muster in einem zweiten Projekt nicht |
| Personenspalten `Verantwortlich`, `Zustaendig`, `ErledigtVon` | als Lookup auf CRMContacts statt als Personenspalte. `ErledigtVon` wird über `EntraObjektId` aus der Anmeldung bestimmt, nie über den Namen | Antrag, präzisiert | Lead und Co-Lead sind heute schon Kontakt-Lookups. So gibt es nur ein Identitätssystem |
| ProjekteTM.ProjektleitungTM | zurückgestellt | Antrag | keine Ansicht im reduzierten Umfang braucht sie |
| ProjekteTM.ErsteDurchfuehrungTM | zurückgestellt | Antrag | Keine Ansicht im reduzierten Umfang braucht die Markierung. Bei Bedarf lässt sich die erste Durchführung ohne neues Feld als frühester Einsatz bestimmen. Siehe Abschnitt 8 |

**Neues Mengengerüst:** zwei neue Listen (PlanElementeTM mit 13 Spalten, ProjektaufgabenTM mit 8 Spalten) und 10 zusätzliche Spalten auf bestehenden Listen.

| Liste | Neue Spalten | Für Schritt |
|---|---|---|
| CRMContacts | EntraObjektId | 2 |
| EinsaetzeTM | BeginnTM, EndeTM, ZusageLeadTM, ZusageCoLeadTM | 2 |
| CRMHistory | FirmaTM, TMProjekte, TMRequestId | 3 |
| ProjekteTM | KurstageNeuTM, KurstageUpdateTM | 4 |
| ProjektaufgabenTM (neu) | Projekt, Zustaendig, Status, FaelligAm, PlanElement, QuelleHistory, ErledigtAm, ErledigtVon | 5 |
| PlanElementeTM (neu) | Projekt, Art, Spur, Beginn, Ende, Verantwortlich, AbgeschlossenAm, Reihenfolge, WartetAufText, WartetAufKontakt, AntwortZugesagtAm, Einsatz, VorlageSchluessel | 6 |

## 8. Offene Entscheide

| Nr. | Frage | Vorschlag | Wer entscheidet |
|---|---|---|---|
| 1 | «Erste Durchführung» anzeigen oder zurückstellen? Sie lässt sich ohne neues Feld als frühester Einsatz bestimmen, weil Vorbesprechungen als Aufwand erfasst werden. | zurückstellen | Auftraggeber |
| 2 | Notiz ohne Kontakt erlauben? Geprüft: Die Firmenansicht der CRM-App zeigt solche Notizen heute nicht. Es braucht eine Anpassung der CRM-App in deren eigenem Repository. | erlauben und die CRM-App zusammen mit Schritt 3 anpassen. Claude Code braucht dafür Zugriff auf das Repository der CRM-App | Auftraggeber |
| 3 | Ganztägige Einsätze separat führen? | nein, nur «mit Uhrzeit» und «Zeit offen» | Auftraggeber |
| 4 | Der klickbare Entwurf liegt Claude Code nicht vor. | vor Schritt 1 übergeben | Auftraggeber |
| 5 | Was zeigt der Kalender? | **Entschieden:** alle Einsätze, unabhängig von der Kategorie. Aufwände erscheinen nicht | Auftraggeber, entschieden |
| 6 | Wo werden Vorbesprechungen und Vorbereitungen erfasst? | **Entschieden:** gesondert als Aufwand, nicht als Einsatz | Auftraggeber, entschieden |

## 9. Lieferung und Abnahme je Schritt

**Claude Code liefert je Schritt**

- die Änderung auf einem eigenen Entwicklungszweig,
- bestandene automatische Prüfungen,
- eine kurze Klick-Checkliste in Alltagssprache,
- eine Liste dessen, was nur mit Beispieldaten geprüft ist und was auf der Test-Site bestätigt wurde,
- offene Abhängigkeiten zur Microsoft-Umgebung.

**Der Auftraggeber prüft** in der Pilotumgebung per Klick. Nach der Freigabe wird der Schritt in die produktive App übernommen.

**Zwei-Personen-Test:** Bevor Schritt 2 produktiv wird, prüfen beide internen Personen mit zwei getrennten Anmeldungen das gleichzeitige Bearbeiten. Vor jeder Freigabe werden Abrechnung, PDF und Excel-Export mit bestehenden Daten gegengeprüft.
