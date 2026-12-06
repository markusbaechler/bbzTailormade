// Erfundene Beispieldaten im Rohformat von SharePoint, dazu der Spaltenkatalog jeder Liste.
// Alle Daten sind relativ zum heutigen Tag, damit der Kalender immer gefüllt ist. Tag 0 ist der Montag der laufenden Woche.
(() => {
  const mo = new Date(); mo.setHours(0, 0, 0, 0); mo.setDate(mo.getDate() - ((mo.getDay() + 6) % 7));
  const D = (n) => { const d = new Date(mo); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const T = (n) => D(n) + "T12:00:00Z";
  const P = (id, o) => ({ id: String(id), fields: Object.assign({ id: String(id) }, o) });

  const firms = [
    P(7, { Title: "Beispielbank AG", Adresse: "Musterstrasse 1", PLZ: "9000", Ort: "St. Gallen", Land: "Schweiz", Hauptnummer: "071 000 00 00", Kategorie: "Kunde", Klassifizierung: "A-Kunde", VIP: true }),
    P(8, { Title: "Muster Versicherung AG", Adresse: "Beispielweg 12", PLZ: "8400", Ort: "Winterthur", Land: "Schweiz", Hauptnummer: "052 000 00 00", Kategorie: "Kunde", Klassifizierung: "B-Kunde", VIP: false }),
    P(9, { Title: "Alpen Logistik AG", Adresse: "Talstrasse 5", PLZ: "7000", Ort: "Chur", Land: "Schweiz", Hauptnummer: "081 000 00 00", Kategorie: "Kunde", Klassifizierung: "B-Kunde", VIP: false }),
    P(10, { Title: "Seeblick Hotels AG", Adresse: "Uferweg 3", PLZ: "9400", Ort: "Rorschach", Land: "Schweiz", Kategorie: "Kunde", Klassifizierung: "Akquisition", VIP: false }),
    P(1, { Title: "bbz st.gallen", Ort: "St. Gallen", Land: "Schweiz", Kategorie: "Übrige", VIP: false }),
    P(11, { Title: "Druckwerk Ost GmbH", Adresse: "Industriestrasse 8", PLZ: "9200", Ort: "Gossau", Land: "Schweiz", Kategorie: "Lieferant", VIP: false }),
    P(12, { Title: "Regionalbank Musterthal", Ort: "Herisau", Land: "Schweiz", VIP: false })
  ];
  const K = (id, nn, vn, fkt, firma, o) => P(id, Object.assign({ Title: nn, Vorname: vn, Funktion: fkt, FirmaLookupId: String(firma), Archiviert: false }, o || {}));
  const contacts = [
    K(101, "Brunner", "Lea", "Projektleiterin", 1, { Leadbbz0: "LB" }), K(102, "Keller", "Tom", "Projektleiter", 1, { Leadbbz0: "TK" }),
    K(103, "Vogt", "Sara", "Netzwerkpartnerin", 1), K(104, "Ammann", "Reto", "Netzwerkpartner", 1),
    K(201, "Graf", "Nina", "Leiterin HR-Entwicklung", 7, { Anrede: "Frau", Rolle: "Entscheider", Email1: "nina.graf@example.com", Direktwahl: "071 000 00 11", Leadbbz0: "LB", SGF: ["Führung"], Event: ["Sommeranlass"], Geburtstag: "1984-05-17T12:00:00Z" }),
    K(202, "Frei", "Marco", "Leiter Privatkunden", 7, { Anrede: "Herr", Rolle: "Fachkontakt", Email1: "marco.frei@example.com", Mobile: "079 000 00 22", Leadbbz0: "TK" }),
    K(205, "Huber", "Ruth", "Assistentin HR", 7, { Anrede: "Frau", Archiviert: true }),
    K(203, "Steiner", "Paul", "Bereichsleiter Vertrieb", 8, { Anrede: "Herr", Rolle: "Entscheider", Email1: "paul.steiner@example.com", Leadbbz0: "TK", SGF: ["Verkauf"] }),
    K(204, "Marti", "Eva", "HR-Verantwortliche", 9, { Anrede: "Frau", Rolle: "Entscheider", Email1: "eva.marti@example.com", Leadbbz0: "LB" })
  ];
  const ans = { AnsatzEinsatz: 2400, AnsatzHalbtag: 1400, AnsatzCoEinsatz: 1200, AnsatzCoHalbtag: 700, AnsatzStunde: 220, AnsatzStueck: 90, AnsatzPauschale: 3000, AnsatzKonzeption: 225, AnsatzAdmin: 150, AnsatzKmSpesen: 0.7 };
  const projekte = [
    P(41, Object.assign({ Title: "Führung im Wandel", ProjektNr: "2027-014", KontoNr: "4410", FirmaLookupIdLookupId: "7", AnsprechpartnerLookupIdLookupId: "201", Status: "aktiv", KmZumKunden: 4, KonzeptionsrahmenTage: 4, KurstageNeuTM: 1, KurstageUpdateTM: 1 }, ans)),
    P(42, Object.assign({ Title: "Beratungsgespräche 2027", ProjektNr: "2027-021", KontoNr: "4410", FirmaLookupIdLookupId: "7", AnsprechpartnerLookupIdLookupId: "202", Status: "aktiv", KmZumKunden: 6, KurstageNeuTM: 2, KurstageUpdateTM: 0 }, ans)),
    P(43, Object.assign({ Title: "Verkaufstraining Aussendienst", ProjektNr: "2027-009", KontoNr: "4420", FirmaLookupIdLookupId: "8", AnsprechpartnerLookupIdLookupId: "203", Status: "aktiv", KmZumKunden: 62, KonzeptionsrahmenTage: 3, KurstageNeuTM: 1 }, ans)),
    P(44, Object.assign({ Title: "Führung im Wandel", ProjektNr: "2026-031", KontoNr: "4430", FirmaLookupIdLookupId: "9", AnsprechpartnerLookupIdLookupId: "204", Status: "aktiv", KmZumKunden: 95, KonzeptionsrahmenTage: 5, KurstageNeuTM: 1, KurstageUpdateTM: 2 }, ans)),
    P(45, Object.assign({ Title: "Kundendialog 2025", ProjektNr: "2025-017", KontoNr: "4420", FirmaLookupIdLookupId: "8", AnsprechpartnerLookupIdLookupId: "203", Status: "abgeschlossen", Archiviert: true, KonzeptionsrahmenTage: 2, KurstageNeuTM: 0, KurstageUpdateTM: 2 }, ans))
  ];
  const pers = { LB: "101", TK: "102", SV: "103", RA: "104" };
  const kat = { Tag: "Einsatz (Tag)", Halbtag: "Einsatz (Halbtag)", Stunde: "Stunde", "Stück": "Stück" };
  // o: co, coB, abr, abrId, beginn, ende, zL, zC (true = bestätigt), titel
  const E = (id, tag, proj, k, menge, lead, ort, betrag, o = {}) => P(id, Object.assign(
    { Title: o.titel || "Kurstag", Datum: T(tag), ProjektLookupIdLookupId: String(proj), Kategorie: kat[k], Ort: ort, BetragBerechnet: betrag, Abrechnung: o.abr || "offen", Status: "", ZusageLeadTM: !!o.zL, ZusageCoLeadTM: !!o.zC },
    lead ? { PersonLookupId0LookupId: pers[lead] } : {},
    o.co ? { CoPersonLookupIdLookupId: pers[o.co], CoBetragBerechnet: o.coB } : {},
    k === "Tag" ? { DauerTage: menge } : k === "Stunde" ? { DauerStunden: menge } : k === "Stück" ? { AnzahlStueck: menge } : {},
    o.abrId ? { AbrechnungLookupID0LookupId: String(o.abrId) } : {}, o.beginn ? { BeginnTM: o.beginn, EndeTM: o.ende } : {}));
  const HS = "St. Gallen, Hauptsitz", NE = "St. Gallen, Filiale Neudorf";
  const einsaetze = [
    E(1, 0, 41, "Tag", 1, "LB", HS, 2400, { co: "TK", coB: 1200, zL: 1, zC: 1, beginn: "08:30", ende: "17:00", titel: "Modul 1" }),
    E(2, 1, 43, "Halbtag", 1, "SV", "Winterthur", 1400, { titel: "Auftakt" }),
    E(3, 2, 42, "Tag", 1, "TK", NE, 2400, { zL: 1, titel: "Gruppe A" }),
    E(4, 2, 44, "Tag", 1, "SV", "Chur", 2400, { titel: "Modul 2" }),
    E(5, 3, 43, "Stunde", 2, "LB", "Online", 440, { zL: 1, beginn: "16:00", ende: "18:00", titel: "Coaching" }),
    E(6, 4, 41, "Tag", 1, "LB", HS, 2400, { co: "RA", coB: 1200, zL: 1, titel: "Modul 2" }),
    E(7, 8, 42, "Tag", 1, "TK", NE, 2400, { zL: 1, titel: "Gruppe B" }),
    E(8, 10, 44, "Halbtag", 1, "LB", "Chur", 1400, { zL: 1, beginn: "13:30", ende: "17:00", titel: "Vertiefung" }),
    E(9, 11, 43, "Stück", 12, "SV", "Winterthur", 1080, { titel: "Auswertungen" }),
    E(10, 16, 41, "Tag", 1, "LB", HS, 2400, { co: "TK", coB: 1200, zL: 1, titel: "Modul 3" }),
    E(11, 17, 42, "Tag", 1, "TK", NE, 2400, { titel: "Gruppe C" }),
    E(12, 23, 41, "Tag", 1, "", HS, 2400, { titel: "Modul 4" }),
    E(13, 24, 44, "Tag", 1, "SV", "Chur", 2400, { titel: "Modul 3" }),
    E(19, 30, 41, "Tag", 1, "LB", HS, 2400, { titel: "Abschluss" }),
    E(14, -21, 43, "Tag", 1, "LB", "Winterthur", 2400, { zL: 1, abr: "abgerechnet", abrId: 1, titel: "Kick-off" }),
    E(15, -14, 41, "Tag", 1, "LB", HS, 2400, { co: "TK", coB: 1200, zL: 1, zC: 1, abr: "zur Abrechnung", titel: "Kick-off" }),
    E(16, -7, 42, "Halbtag", 1, "TK", NE, 1400, { zL: 1, titel: "Pilot" }),
    E(17, -110, 44, "Tag", 1, "LB", "Chur", 2400, { zL: 1, abr: "abgerechnet", abrId: 3, titel: "Modul 1" }),
    E(18, -260, 45, "Tag", 1, "TK", "Winterthur", 2400, { zL: 1, abr: "abgerechnet", titel: "Abschluss" })
  ];
  const KZ = (id, tag, proj, k, std, titel, verr, betrag, abr, abrId) => P(id, Object.assign({ Title: titel, Datum: T(tag), ProjektLookupIdLookupId: String(proj), Kategorie: k, PersonLookupIdLookupId: "101", AufwandStunden: std, BetragBerechnet: betrag, Verrechenbar: verr, Abrechnung: abr || "offen" }, abrId ? { AbrechnungLookupIdLookupId: String(abrId) } : {}));
  const konzeption = [
    KZ(1, -9, 41, "Konzeption", 2, "Vorbesprechung mit HR", "Inklusive", 0), KZ(2, -6, 41, "Konzeption", 8, "Vorbereitung Modul 1", "verrechenbar", 1800, "zur Abrechnung"),
    KZ(3, -5, 42, "Konzeption", 16, "Schulungsdesign", "verrechenbar", 3600, "zur Abrechnung"), KZ(4, -2, 43, "Admin", 1, "Call mit Kunde", "Klärung nötig", 150),
    KZ(5, -47, 44, "Konzeption", 8, "Update Unterlagen", "verrechenbar", 1800, "abgerechnet", 2), KZ(6, -130, 44, "Konzeption", 16, "Konzept Führungsmodule", "verrechenbar", 3600, "abgerechnet", 3)
  ];
  const abrechnungen = [
    P(1, { Title: "Abrechnung Verkaufstraining", ProjektLookupIdLookupId: "43", Datum: T(-3), Status: "versendet" }),
    P(2, { Title: "Abrechnung Unterlagen", ProjektLookupIdLookupId: "44", Datum: T(-33), Status: "bezahlt" }),
    P(3, { Title: "Abrechnung Modul 1", ProjektLookupIdLookupId: "44", Datum: T(-95), Status: "bezahlt" })
  ];
  const H = (id, tag, kontakt, art, lead, text, o) => P(id, Object.assign({ Title: "Aktivitaet-" + D(tag), Datum: T(tag), NachnameLookupId: String(kontakt), Kontaktart: art, Leadbbz: lead, Notizen: text, Projektbezug: false }, o || {}));
  const history = [
    H(85, 1, 201, "Telefon", "LB", "Freigabe der Lernziele kommt am Freitag. Der zweite Kurs im Herbst ist bestätigt.", { Projektbezug: true, TMProjektIds: ";41;42;" }),
    H(84, -7, 201, "Besuch", "LB", "Kick-off besprochen. HR liefert die Lernziele bis Ende Woche.\nRaum und Verpflegung stellt der Kunde.", { Projektbezug: true, TMProjektIds: ";41;" }),
    H(86, -12, 202, "E-Mail", "TK", "Fallbeispiele aus dem Privatkundengeschäft zugesagt.", { Projektbezug: true, TMProjektIds: ";42;" }),
    H(83, -19, 203, "Telefon", "TK", "Interesse an einem Folgeauftrag für 2028. Offerte bis April gewünscht."),
    H(82, -42, 204, "E-Mail", "LB", "Termine fixiert. Raum wird vom Kunden gestellt.", { Projektbezug: true, TMProjektIds: ";44;" }),
    H(81, -75, 205, "Telefon", "LB", "Erstkontakt über die Assistenz. Rückruf durch Frau Graf vereinbart.")
  ];
  const TK = (id, titel, kontakt, tag, status, lead) => P(id, Object.assign({ Title: titel, NameLookupId: String(kontakt), Status: status, Leadbbz: lead }, tag === null ? {} : { Deadline: T(tag) }));
  const tasks = [
    TK(1, "Offerte Folgeauftrag senden", 203, 40, "offen", "TK"), TK(2, "Lernziele bei HR nachfassen", 201, -2, "offen", "LB"),
    TK(3, "Teilnehmerliste Gruppe B einholen", 202, 6, "offen", "TK"), TK(4, "Referenzschreiben anfragen", 204, null, "offen", "LB"),
    TK(5, "Rahmenvertrag 2027 zustellen", 201, -30, "erledigt", "LB")
  ];
  const A = (id, proj, titel, wer, tag, status, schritt) => P(id, Object.assign({ Title: titel, ProjektId: proj, Status: status || "offen" }, wer ? { ZustaendigId: Number(pers[wer]) } : {}, tag === null ? {} : { FaelligAm: T(tag) }, schritt ? { PlanElementId: schritt } : {}));
  const aufgaben = [
    A(400, 41, "Bei HR nachfragen: Freigabe der Lernziele", "LB", 4, "offen", 301), A(401, 42, "Raumreservation bestätigen", "TK", 1), A(402, 43, "Teilnehmerliste einholen", "LB", 1),
    A(403, 41, "Handout an die Druckerei senden", "RA", null), A(404, 44, "Offerte für Folgeauftrag senden", "LB", -12, "erledigt"), A(405, 42, "Fallbeispiele beim Kunden abholen", "TK", 11)
  ];
  const S = (id, key, spur, art, titel, von, bis, wer, fertig, warten, zugesagt) => P(id, Object.assign({ Title: titel, ProjektId: 41, VorlageSchluessel: "41:" + key, Spur: spur, Art: art },
    von === null ? {} : { Beginn: T(von) }, bis === null ? {} : { Ende: T(bis) }, wer ? { VerantwortlichId: Number(pers[wer]) } : {}, fertig ? { AbgeschlossenAm: T(-3) } : {}, warten ? { WartetAufText: warten } : {}, zugesagt == null ? {} : { AntwortZugesagtAm: T(zugesagt) }));
  const schritte = [
    S(300, "auftrag", "Auftragsklärung", "Arbeitspaket", "Auftrag, Umfang und Budget klären", -22, -11, "LB", true),
    S(301, "lernziele", "Auftragsklärung", "Gate", "Lernziele definiert (inkl. Eingangs- und Transferkompetenzen)", -4, null, "LB", false, "Freigabe durch HR (Nina Graf)", 4),
    S(302, "termine", "Datenplanung", "Arbeitspaket", "Termine und Besetzung fixieren", -15, -4, "TK", true),
    S(303, "design", "Konzeption", "Arbeitspaket", "Schulungsdesign", -8, 4, "LB", false), S(304, "unterlagen", "Konzeption", "Arbeitspaket", "Unterlagen erstellen", 0, 11, "TK", false),
    S(305, "vorbereitung", "Lernstart", "Arbeitspaket", "Vorbereitungsauftrag versenden", null, null, "LB", false), S(306, "selbstlernen", "Lernstart", "Arbeitspaket", "Selbstlernphase", 7, 15, "", false),
    S(307, "transfer", "Transfer", "Arbeitspaket", "Anwendung im Alltag", 24, 53, "", false), S(308, "transfergespraech", "Transfer", "Gate", "Transfergespräch geführt", null, null, "LB", false)
  ];

  // Spaltenkatalog. Art: text, zahl, datum, janein, wahl, mehrfach, lookup. «neu» = gehört zu den neuen Feldern für die Erweiterung.
  const c = (name, art, o) => Object.assign({ name, art: art || "text" }, o || {});
  const neu = (name, art, o) => c(name, art, Object.assign({ neu: true }, o || {}));
  const SPUREN = ["Auftragsklärung", "Datenplanung", "Konzeption", "Lernstart", "Präsenz", "Transfer", "Individuell"], LEAD = ["LB", "TK", "MB"];
  const spalten = {
    ProjekteTM: [c("ProjektNr"), c("KontoNr"), c("FirmaLookupId", "lookup"), c("AnsprechpartnerLookupId", "lookup"), c("Status", "wahl", { choices: ["geplant", "aktiv", "abgeschlossen"], offen: true }), c("KmZumKunden", "zahl"), c("KonzeptionsrahmenTage", "zahl"), c("Archiviert", "janein"),
      neu("KurstageNeuTM", "zahl"), neu("KurstageUpdateTM", "zahl")],
    EinsaetzeTM: [c("Datum", "datum"), c("ProjektLookupId", "lookup"), c("PersonLookupId0", "lookup"), c("CoPersonLookupId", "lookup"), c("AbrechnungLookupID0", "lookup"), c("Kategorie"), c("Ort"),
      c("Abrechnung", "wahl", { choices: ["offen", "zur Abrechnung", "abgerechnet", "keine Verrechnung"], offen: true }), c("Status", "wahl", { choices: ["abgesagt", "abgesagt mit Kostenfolge"], offen: true }),
      neu("BeginnTM"), neu("EndeTM"), neu("ZusageLeadTM", "janein"), neu("ZusageCoLeadTM", "janein")],
    KonzeptionTM: [c("Datum", "datum"), c("ProjektLookupId", "lookup"), c("PersonLookupId", "lookup"), c("AbrechnungLookupId", "lookup"), c("Kategorie"),
      c("Verrechenbar", "wahl", { choices: ["verrechenbar", "Inklusive", "Klärung nötig"], offen: true }), c("Abrechnung", "wahl", { choices: ["offen", "zur Abrechnung", "abgerechnet"], offen: true })],
    AbrechnungenTM: [c("Datum", "datum"), c("ProjektLookupId", "lookup"), c("Status", "wahl", { choices: ["erstellt", "versendet", "bezahlt"], offen: true })],
    CRMFirms: [c("Adresse"), c("PLZ"), c("Ort"), c("Land"), c("Hauptnummer"), c("Kategorie", "wahl", { choices: ["Kunde", "Lieferant", "Übrige"] }), c("Klassifizierung", "wahl", { choices: ["A-Kunde", "B-Kunde", "C-Kunde", "Akquisition"] }), c("VIP", "janein")],
    CRMContacts: [c("Firma", "lookup"), c("Vorname"), c("Anrede", "wahl", { choices: ["Frau", "Herr"] }), c("Funktion"), c("Rolle", "wahl", { choices: ["Entscheider", "Fachkontakt", "Assistenz"] }), c("Email1"), c("Email2"), c("Direktwahl"), c("Mobile"),
      c("Geburtstag", "datum"), c("Leadbbz0", "wahl", { choices: LEAD }), c("SGF", "mehrfach", { choices: ["Führung", "Verkauf", "Service", "Projektmanagement"] }), c("Event", "mehrfach", { choices: ["Sommeranlass", "Neujahrskarte"] }), c("Eventhistory", "mehrfach", { choices: ["Sommeranlass 2026"] }),
      c("Kommentar"), c("Archiviert", "janein")],
    CRMHistory: [c("Nachname", "lookup"), c("Datum", "datum"), c("Projektbezug", "janein"), c("Kontaktart", "wahl", { choices: ["Telefon", "E-Mail", "Besuch", "Videocall", "Notiz"] }), c("Leadbbz", "wahl", { choices: LEAD }), c("Notizen"), neu("TMProjektIds")],
    CRMTasks: [c("Name", "lookup"), c("Deadline", "datum"), c("Status", "wahl", { choices: ["offen", "in Arbeit", "erledigt"] }), c("Leadbbz", "wahl", { choices: LEAD })],
    ProjektaufgabenTM: [c("ProjektId", "zahl"), c("ZustaendigId", "zahl"), c("PlanElementId", "zahl"), c("Status", "wahl", { choices: ["offen", "erledigt", "verworfen"] }), c("FaelligAm", "datum"), c("ErledigtAm", "datum"), c("ErledigtVon")],
    PlanElementeTM: [c("ProjektId", "zahl"), c("VerantwortlichId", "zahl"), c("Art", "wahl", { choices: ["Arbeitspaket", "Gate"] }), c("Spur", "wahl", { choices: SPUREN }), c("Beginn", "datum"), c("Ende", "datum"), c("AbgeschlossenAm", "datum"), c("AntwortZugesagtAm", "datum"), c("WartetAufText"), c("VorlageSchluessel")]
  };
  window.TM_DEMO_DATA = {
    lists: { ProjekteTM: projekte, EinsaetzeTM: einsaetze, KonzeptionTM: konzeption, AbrechnungenTM: abrechnungen, CRMFirms: firms, CRMContacts: contacts, CRMHistory: history, CRMTasks: tasks, ProjektaufgabenTM: aufgaben, PlanElementeTM: schritte },
    spalten, neueListen: ["ProjektaufgabenTM", "PlanElementeTM"],
    // Graph schreibt Lookups nur in den CRM-Listen. In den TM-Listen geht es nur über die REST-Schnittstelle von SharePoint.
    graphLookup: ["CRMFirms", "CRMContacts", "CRMHistory", "CRMTasks"]
  };
})();
