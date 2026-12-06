# bbz Tailormade · Auftrag an ChatGPT: neue Felder und Listen in SharePoint

**Stand 6. Dezember 2026, nach dem dritten Klicktest | gehört zu Bauplan 0.5**

Dieser Auftrag ist vollständig. Er braucht keine weiteren Unterlagen. Er wird zusammen mit dem Auftraggeber im Browser ausgeführt.

## 1. Worum es geht

Die TM-App hat neue Teile erhalten (Uhrzeiten, Zusagen, Projektbezug bei Aktivitäten, Richtwert, Pendenzen, Projektplan). Jeder Teil ist bereits eingebaut und bleibt ausgeschaltet, bis seine Felder in SharePoint vorhanden sind. Die App erkennt die Felder beim Start von selbst. Dieser Auftrag legt die Felder an.

**Die App erkennt ein Feld nur am internen Namen.** Den Typ prüft sie nicht. Eine Spalte mit richtigem Namen und falschem Typ schaltet den Teil ein, und das Speichern scheitert später. Darum ist die Typprüfung in Abschnitt 5 Pflicht.

| Angabe | Wert |
|---|---|
| Site | `https://bbzsg.sharepoint.com/sites/CRM` |
| Umgebung | produktive Site (Entscheid des Auftraggebers vom 5. Dezember 2026, keine Test-Site) |
| Umfang | 7 neue Spalten auf 3 bestehenden Listen, 2 neue Listen mit 7 und 10 Spalten, 1 Prüfung ohne Änderung |
| Wirkung, solange etwas fehlt | Der betreffende Teil bleibt ausgeschaltet. Nichts geht kaputt. Einzelheiten in der folgenden Tabelle |
| Stand der App | Pilot unter `https://markusbaechler.github.io/bbzTailormade/pilot/`, zeigt die echten Daten und speichert nichts. 274 automatische Prüfungen bestanden |

**Was die App heute ohne die neuen Felder zeigt**

| Teil | Ohne die Felder | Mit den Feldern |
|---|---|---|
| Uhrzeiten im Kalender | Einsätze erscheinen als Tageseinträge | Beginn und Ende je Einsatz |
| Zusagen der Referenten | keine Zusage-Anzeige | «geplant» oder «bestätigt» je Lead und Co-Lead |
| Einsatz ohne Referent planen | Die App verlangt einen Lead | Einsatz lässt sich als «Referent offen» planen |
| Aktivität mit Projektbezug | Der Reiter «Notizen» im Projekt zeigt alle Notizen des Kunden und sagt das | Notizen lassen sich einem Projekt zuordnen |
| Richtwert Konzeption | Auswertung ohne Richtwert | Kurstage je Projekt, Richtwert in der Auswertung |
| Pendenzen je Projekt | Der Reiter «Plan & Aufgaben» zeigt die Aufgaben beim Kunden | Eigene Aufgaben je Projekt |
| Projektplan | Der Plan zeigt nur die Einsätze auf der Zeitachse | Eigene Schritte in sieben Spuren |

Die Reiter «Plan & Aufgaben» und «Notizen» sind seit dem zweiten Klicktest immer sichtbar. Sie nennen im Wortlaut, welche Liste oder welches Feld fehlt.

## 2. Regeln

1. **Nur hinzufügen.** Keine bestehende Liste, Spalte, Ansicht, Berechtigung oder Formularanpassung umbenennen, ändern oder löschen.
2. **Vor jedem Speichern die Freigabe des Auftraggebers einholen.** Formulierung: «Ich lege jetzt in der Liste X die Spalte Y vom Typ Z an. Einverstanden?»
3. **Jede Änderung protokollieren** (Format in Abschnitt 7).
4. **Bei jeder Abweichung anhalten und melden.** Nichts selbst korrigieren, nichts löschen.
5. **Am Ende der Sitzung abmelden.**
6. **Nicht anfassen:** die App-Registrierung «CRM SPA», DNS-Einträge, alle hier nicht genannten Listen.

## 3. So wird eine Spalte angelegt

Die App spricht jede Spalte über ihren **internen Namen** an. SharePoint bildet den internen Namen einmalig aus dem Namen, der beim Anlegen eingetippt wird. Er lässt sich danach nicht mehr ändern.

**Vorgehen je Spalte**

1. Liste öffnen → Zahnrad oben rechts → **Listeneinstellungen** → **Spalte erstellen**.
2. Als Spaltennamen genau den Namen aus der Tabelle eintippen: gleiche Gross- und Kleinschreibung, keine Leerzeichen, keine Umlaute.
3. Typ und Einstellungen gemäss Tabelle wählen.
4. Für **jede** neue Spalte gilt zusätzlich:

| Einstellung | Wert |
|---|---|
| Diese Spalte muss Informationen enthalten | **Nein** |
| Eindeutige Werte erzwingen | **Nein** |
| Spaltenüberprüfung (Formel) | leer lassen |
| Zur Standardansicht hinzufügen | bei bestehenden Listen **Häkchen entfernen**, bei den zwei neuen Listen frei wählbar |

5. Speichern.
6. **Internen Namen prüfen:** In den Listeneinstellungen die neue Spalte anklicken. Die Adresse im Browser endet mit `Field=<interner Name>`. Dieser Wert muss genau dem Namen aus der Tabelle entsprechen.

**Wenn der interne Name abweicht** (zum Beispiel `BeginnTM0` oder `Status0`): anhalten und dem Auftraggeber melden. Die Spalte nicht löschen und nicht umbenennen. Die Abweichung ins Protokoll schreiben.

**Nicht verwenden:** «Aus vorhandenen Websitespalten hinzufügen». Jede Spalte wird in der Liste neu erstellt.

**Anzeigename:** bleibt, wie er angelegt wurde. Umbenennen ist nicht Teil dieses Auftrags.

## 4. Arbeitspakete

Die Pakete sind voneinander unabhängig. Jedes schaltet einen Teil der App ein. Die Reihenfolge ist eine Empfehlung.

### Paket 1 · Liste `EinsaetzeTM`: Uhrzeiten und Zusagen

| Nr. | Spaltenname (genau so eintippen) | Typ | Einstellungen |
|---|---|---|---|
| 1.1 | `BeginnTM` | Eine Textzeile | maximale Zeichenanzahl 255, kein Standardwert |
| 1.2 | `EndeTM` | Eine Textzeile | maximale Zeichenanzahl 255, kein Standardwert |
| 1.3 | `ZusageLeadTM` | Ja/Nein | Standardwert **Nein** |
| 1.4 | `ZusageCoLeadTM` | Ja/Nein | Standardwert **Nein** |

Inhalt: Die App schreibt Uhrzeiten als Text in der Form `08:30`. Der Typ «Eine Textzeile» ist Absicht, kein Datumstyp.

**1.5 Prüfung ohne Änderung:** In den Listeneinstellungen von `EinsaetzeTM` die Spalte mit dem internen Namen `PersonLookupId0` suchen (Nachschlagespalte auf `CRMContacts`, die Lead-Person). Zum Finden jede Nachschlagespalte anklicken und die Adresse auf `Field=PersonLookupId0` prüfen.

| Befund bei «Diese Spalte muss Informationen enthalten» | Vorgehen |
|---|---|
| **Nein** | Nichts tun. Im Protokoll als geprüft eintragen. |
| **Ja** | Nichts ändern. Dem Auftraggeber melden. Nur mit seiner ausdrücklichen Freigabe auf «Nein» stellen und im Protokoll als «Änderung an bestehender Spalte» eintragen. |

Solange die Spalte ein Pflichtfeld ist, verlangt die App bei jedem Einsatz weiterhin eine Lead-Person.

### Paket 2 · Liste `CRMHistory`: Projektbezug einer Aktivität

| Nr. | Spaltenname | Typ | Einstellungen |
|---|---|---|---|
| 2.1 | `TMProjektIds` | Eine Textzeile | maximale Zeichenanzahl 255, kein Standardwert |

Inhalt: Die App schreibt die Nummern der zugehörigen Projekte in der Form `;12;34;`. Die CRM-App unter crm.bbzsg.ch verwendet diese Spalte nicht.

### Paket 3 · Liste `ProjekteTM`: Kurstage für den Richtwert

| Nr. | Spaltenname | Typ | Einstellungen |
|---|---|---|---|
| 3.1 | `KurstageNeuTM` | Zahl | Dezimalstellen «Automatisch», kein Minimum, kein Maximum, **kein Standardwert** |
| 3.2 | `KurstageUpdateTM` | Zahl | Dezimalstellen «Automatisch», kein Minimum, kein Maximum, **kein Standardwert** |

Wichtig: Der Standardwert bleibt leer. Leer bedeutet in der App «offen», eine eingetragene 0 bedeutet «bewusst null».

### Paket 4 · neue Liste `ProjektaufgabenTM`

**Liste anlegen:** Websiteinhalte → Neu → Liste → Leere Liste.

| Einstellung | Wert |
|---|---|
| Name | `ProjektaufgabenTM` (genau so, ohne Leerzeichen) |
| Beschreibung | Aufgaben je Projekt der TM-App |
| In Websitenavigation anzeigen | Nein |
| Berechtigungen | unverändert von der Site geerbt |
| Spalte «Titel» | unverändert lassen |

Prüfen: Die Adresse der Liste lautet `https://bbzsg.sharepoint.com/sites/CRM/Lists/ProjektaufgabenTM`.

| Nr. | Spaltenname | Typ | Einstellungen |
|---|---|---|---|
| 4.1 | `ProjektId` | Zahl | Dezimalstellen 0, kein Standardwert |
| 4.2 | `ZustaendigId` | Zahl | Dezimalstellen 0, kein Standardwert |
| 4.3 | `PlanElementId` | Zahl | Dezimalstellen 0, kein Standardwert |
| 4.4 | `Status` | Auswahl | Werte genau so, je eine Zeile, klein geschrieben: `offen`, `erledigt`, `verworfen`. Anzeige als Dropdownmenü. Standardwert `offen`. Eigene Werte nicht zulassen |
| 4.5 | `FaelligAm` | Datum und Uhrzeit | Format «Nur Datum», kein Standardwert |
| 4.6 | `ErledigtAm` | Datum und Uhrzeit | Format «Nur Datum», kein Standardwert |
| 4.7 | `ErledigtVon` | Eine Textzeile | maximale Zeichenanzahl 255, kein Standardwert |

Inhalt: `ProjektId` ist die Nummer des Projekts in `ProjekteTM`, `ZustaendigId` die Nummer der Person in `CRMContacts`, `PlanElementId` die Nummer eines Schritts in `PlanElementeTM`. Die drei Spalten sind bewusst Zahlen und keine Nachschlagespalten.

### Paket 5 · neue Liste `PlanElementeTM`

**Liste anlegen:** wie in Paket 4, mit dem Namen `PlanElementeTM` und der Beschreibung «Schritte im Projektplan der TM-App».

Prüfen: Die Adresse der Liste lautet `https://bbzsg.sharepoint.com/sites/CRM/Lists/PlanElementeTM`.

| Nr. | Spaltenname | Typ | Einstellungen |
|---|---|---|---|
| 5.1 | `ProjektId` | Zahl | Dezimalstellen 0, kein Standardwert |
| 5.2 | `VerantwortlichId` | Zahl | Dezimalstellen 0, kein Standardwert |
| 5.3 | `Art` | Auswahl | Werte: `Arbeitspaket`, `Gate`. Dropdownmenü. Kein Standardwert. Eigene Werte nicht zulassen |
| 5.4 | `Spur` | Auswahl | Werte in dieser Reihenfolge: `Auftragsklärung`, `Datenplanung`, `Konzeption`, `Lernstart`, `Präsenz`, `Transfer`, `Individuell`. Dropdownmenü. Kein Standardwert. Eigene Werte nicht zulassen |
| 5.5 | `Beginn` | Datum und Uhrzeit | Format «Nur Datum», kein Standardwert |
| 5.6 | `Ende` | Datum und Uhrzeit | Format «Nur Datum», kein Standardwert |
| 5.7 | `AbgeschlossenAm` | Datum und Uhrzeit | Format «Nur Datum», kein Standardwert |
| 5.8 | `AntwortZugesagtAm` | Datum und Uhrzeit | Format «Nur Datum», kein Standardwert |
| 5.9 | `WartetAufText` | Eine Textzeile | maximale Zeichenanzahl 255, kein Standardwert |
| 5.10 | `VorlageSchluessel` | Eine Textzeile | maximale Zeichenanzahl 255, kein Standardwert, **nicht** eindeutig |

Hinweis zu den Auswahlwerten: Umlaute in den **Werten** (`Auftragsklärung`, `Präsenz`) sind richtig. Nur die Spalten**namen** sind ohne Umlaute.

## 5. Prüfung nach jedem Paket

Diese Adresse liest nur und ändert nichts. Im angemeldeten Browser öffnen und den Listennamen einsetzen:

```
https://bbzsg.sharepoint.com/sites/CRM/_api/web/lists/getbytitle('EinsaetzeTM')/fields?$select=Title,InternalName,TypeAsString,Required&$filter=Hidden eq false
```

Je neue Spalte müssen drei Werte stimmen:

| Typ gemäss Tabelle | Erwartet bei `TypeAsString` | Erwartet bei `Required` |
|---|---|---|
| Eine Textzeile | `Text` | `false` |
| Ja/Nein | `Boolean` | `false` |
| Zahl | `Number` | `false` |
| Auswahl | `Choice` | `false` |
| Datum und Uhrzeit | `DateTime` | `false` |

`InternalName` muss genau dem Spaltennamen aus der Tabelle entsprechen.

Stimmt der Typ nicht: anhalten und melden. Die Spalte nicht löschen und nicht ändern. Die App zeigt den Teil in diesem Fall als «eingeschaltet», obwohl er nicht speichern kann.

## 6. Schlussprüfung in der App (durch den Auftraggeber)

1. `https://markusbaechler.github.io/bbzTailormade/pilot/` öffnen und anmelden.
2. Oben rechts auf das eigene Kürzel (Initialen) klicken → **Stand der neuen Felder** → **Neu prüfen**.
3. Erwartetes Ergebnis nach allen fünf Paketen: «7 von 7 Teilen sind eingeschaltet».

| Zeile in der App | Wird eingeschaltet durch |
|---|---|
| Uhrzeiten im Kalender | 1.1 und 1.2 |
| Zusagen der Referenten | 1.3 und 1.4 |
| Einsatz ohne Referent planen | Prüfung 1.5 ergibt «Nein» |
| Aktivität mit Projektbezug | 2.1 |
| Richtwert Konzeption | 3.1 und 3.2 |
| Pendenzen je Projekt | Paket 4 |
| Projektplan | Paket 5 |

Steht bei einer Zeile «wartet auf SharePoint», nennt die App darunter das fehlende Feld im Wortlaut. Diesen Text an Claude Code weitergeben.

«Eingeschaltet» heisst: Die Felder sind unter dem richtigen Namen vorhanden. Das Speichern in die neuen Felder ist damit nicht geprüft. Der Pilot ist schreibgeschützt. Das Speichern wird nach der Freigabe des Auftraggebers mit Testeinträgen geprüft (Bauplan 0.5, Abschnitt 9, Schritt 4).

## 7. Protokoll

Jede Änderung wird als eigene Zeile an die Datei `bbz_Tailormade_M365_Aenderungsprotokoll.md` angehängt:

| Datum | Liste | Spaltenname beim Anlegen | Interner Name (geprüft) | Typ | Einstellungen | Freigabe durch | Ergebnis der Prüfung |
|---|---|---|---|---|---|---|---|
| 2026-12-.. | EinsaetzeTM | BeginnTM | BeginnTM | Eine Textzeile | kein Pflichtfeld, kein Standardwert | Auftraggeber | Text, Required false |

Neue Listen erhalten eine eigene Zeile mit dem Listennamen und der geprüften Adresse. Die Prüfung 1.5 erhält eine Zeile mit dem Befund.

## 8. Rückmeldung an Claude Code

Nach der Sitzung gehen diese drei Dinge an Claude Code:

1. das ergänzte Protokoll,
2. je Liste das Ergebnis der Prüfadresse aus Abschnitt 5 (Text oder Bildschirmfoto),
3. jede Abweichung, auch wenn sie klein wirkt.

## 9. Nicht Teil dieses Auftrags

| Thema | Stand |
|---|---|
| Spalten `FirmaTM`, `TMRequestId`, `EntraObjektId` | zurückgestellt, nicht anlegen |
| App-Registrierung «CRM SPA» | Die Adresse des Pilots ist seit dem 5. Dezember 2026 eingetragen. Keine weitere Änderung |
| Test-Site | entfällt |
| Indizes, Ansichten, Formulare | keine Änderung |

## 10. Bekannte Unsicherheiten

| Punkt | Einordnung |
|---|---|
| Bezeichnungen in der SharePoint-Oberfläche | Sie können je nach Version leicht anders lauten. Massgebend sind Typ und interner Name gemäss Abschnitt 5. |
| Speichern in die neuen Felder gegen den echten SharePoint | Nicht geprüft. Geprüft ist gegen einen nachgebauten SharePoint. |
| Lead-Person von einem Einsatz entfernen (Nachschlagespalte leeren) | Verhalten des echten SharePoint nicht bestätigt. Betrifft «Einsatz ohne Referent planen». |
| Spaltenname `Status` in der neuen Liste | Vermutung: SharePoint vergibt den internen Namen `Status`. Nicht geprüft. Die Prüfung in Abschnitt 3, Punkt 6, zeigt es. Bei `Status0` anhalten und melden. |
