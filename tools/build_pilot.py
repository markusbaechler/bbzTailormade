#!/usr/bin/env python3
"""Baut die Pilot-App aus der bestehenden App und den Erweiterungen in pilot/tm/.

Die bestehende App (index.html, app.js, app.css) wird nur gelesen. Sie liegt im Hauptordner,
nach dem Go-Live im Ordner basis/. Jeder Eingriff in die Kopie ist unten einzeln aufgeführt
und muss genau einmal passen, sonst bricht der Bau ab.

  python3 tools/build_pilot.py                 schreibt pilot/index.html, pilot/app.js, pilot/app.css
  python3 tools/build_pilot.py --demo ORDNER   schreibt dieselbe App mit Ersatz-SharePoint (erfundene Daten) nach ORDNER
  python3 tools/build_pilot.py --live ORDNER   schreibt die produktive Fassung nach ORDNER (zum Ansehen, ändert sonst nichts)
  python3 tools/build_pilot.py --golive        Go-Live: sichert die bestehende App nach basis/ und schreibt die produktive
                                               Fassung in den Hauptordner. Der Pilot wird neu gebaut.
  python3 tools/build_pilot.py --zurueck       nimmt den Go-Live zurück: Die bestehende App steht wieder im Hauptordner.
"""
import hashlib
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASIS = ROOT / "basis"   # hier liegt die bestehende App nach dem Go-Live
KERN = ["index.html", "app.js", "app.css"]
PILOT = ROOT / "pilot"
TM = PILOT / "tm"
ERSATZ = ROOT / "tests" / "ersatz"

# Reihenfolge der Erweiterungen. core.js zuerst, modern.js zuletzt.
TEILE = ["core.js", "planen.js", "projekt.js", "crm.js", "auswerten.js", "uebersicht.js", "listen.js", "projekte.js", "abrechnen.js", "ausgabe.js", "sicher.js", "ordnung.js", "probe.js", "modern.js"]
STILE = ["tm-ext.css", "tm-mod.css"]

# Einstellung der produktiven Fassung: Speichern ist möglich, die Adresse ist die bisherige.
LIVE_CONFIG = """// Einstellungen der produktiven TM-App. Erzeugt von tools/build_pilot.py, nicht von Hand ändern.
window.TM_CONFIG = {
  modus: "produktiv",
  nurLesen: false,
  redirectUri: "https://markusbaechler.github.io/bbzTailormade/"
};
"""


def quelle():
    """Ordner mit der bestehenden App: basis/ nach dem Go-Live, sonst der Hauptordner."""
    return BASIS if all((BASIS / k).exists() for k in KERN) else ROOT


def einmal(text, alt, neu, was):
    n = text.count(alt)
    if n != 1:
        sys.exit(f"Bau abgebrochen: Eingriff «{was}» passt {n}-mal statt genau einmal.")
    return text.replace(alt, neu)


def einmal_re(text, muster, neu, was):
    n = len(re.findall(muster, text, flags=re.S))
    if n != 1:
        sys.exit(f"Bau abgebrochen: Eingriff «{was}» passt {n}-mal statt genau einmal.")
    return re.sub(muster, lambda m: neu, text, flags=re.S)


def app_js():
    js = (quelle() / "app.js").read_text(encoding="utf-8")
    js = einmal(js, 'redirectUri: "https://markusbaechler.github.io/bbzTailormade/",',
                'redirectUri: (window.TM_CONFIG && window.TM_CONFIG.redirectUri) || "https://markusbaechler.github.io/bbzTailormade/",',
                "Anmeldeadresse aus der Konfiguration")
    js = einmal(js, "await api.loadChoices();\n",
                "await api.loadChoices();\n        state.raw = { firms, contacts, history, tasks }; // TM-Erweiterung: Rohdaten für die CRM-Formulare\n",
                "Rohdaten der CRM-Listen behalten")
    js = einmal(js, 'if (!personIdCheck) { showModalErr("Bitte Lead-Person wählen."); return; }',
                'if (!personIdCheck && !(window.TMX && TMX.leadOffenOk())) { showModalErr("Bitte Lead-Person wählen."); return; }',
                "Einsatz ohne Lead erlauben")
    js = einmal(js, '.filter(e => e.projektLookupId === projektId && e.einsatzStatus !== "abgesagt")\n        .filter(e => ["offen","zur Abrechnung"].includes(e.abrechnung))',
                '.filter(e => e.projektLookupId === projektId && e.einsatzStatus !== "abgesagt")\n        .filter(e => e.personLookupId) // TM-Erweiterung: ohne Referent nicht abrechenbar\n        .filter(e => ["offen","zur Abrechnung"].includes(e.abrechnung))',
                "Einsatz ohne Referent nicht abrechnen")
    js = einmal(js, """onclick="window.open('https://markusbaechler.github.io/crm-spa','_blank')">→ alle Aktivitäten in CRM</div>""",
                """onclick="ctrl.openFirma(${fi.id})">→ alle Aktivitäten</div>""",
                "Absprung in die CRM-App entfernen")
    js = einmal(js, "  window.ui    = ui;\n",
                "  window.ui    = ui;\n  window.tmApi = api; window.tmConfig = CONFIG; window.tmF = F; window.tmIcs = ics; // TM-Erweiterung\n",
                "Datenzugriff für die Erweiterung bereitstellen")
    return js


def stempel(dateien):
    h = hashlib.sha256()
    for f in dateien:
        h.update(f.read_bytes())
    return h.hexdigest()[:10]


def index_html(v, demo, live=False):
    html = (quelle() / "index.html").read_text(encoding="utf-8")
    q = "" if demo else f"?v={v}"  # der Stempel sorgt dafür, dass der Browser nach einer Änderung neu lädt
    stile = "\n".join(f'  <link rel="stylesheet" href="tm/{s}{q}" />' for s in STILE)
    html = einmal(html, '<link rel="stylesheet" href="app.css" />', f'<link rel="stylesheet" href="app.css{q}" />\n{stile}', "Stile der Erweiterung")
    vor = [f'<script src="tm/config.js{q}"></script>']
    if demo:
        vor += ['<script src="ersatz/daten.js"></script>', '<script src="ersatz/sharepoint.js"></script>']
    vor += [f'<script src="tm/schutz.js{q}"></script>', f'<script src="app.js{q}"></script>']
    vor += [f'<script src="tm/{t}{q}"></script>' for t in TEILE]
    html = einmal(html, '<script src="app.js?v=2.4.8"></script>', "\n  ".join(vor), "Skripte der Erweiterung")
    if demo:
        html = einmal_re(html, r'\s*<script src="https://unpkg\.com/@azure/msal-browser[^"]*"></script>', "", "Anmeldung durch Ersatz")
        html = einmal_re(html, r'\s*<script src="https://cdn\.sheetjs\.com/[^"]*"></script>', "", "Excel-Bibliothek weglassen")
        html = einmal_re(html, r"\s*<script>\s*if \('serviceWorker' in navigator\).*?</script>", "", "kein Service Worker")
        html = einmal(html, '<link rel="manifest" href="manifest.json">', "", "kein Manifest")
        html = einmal(html, '<link rel="apple-touch-icon" href="icons/android-chrome-192x192.png">', "", "kein Symbol")
        html = einmal(html, '<link rel="icon" type="image/png" href="icons/android-chrome-192x192.png">', "", "kein Symbol")
        html = einmal(html, "<title>TM-App · bbz st.gallen</title>", "<title>bbz TM-App · Entwurf mit Beispieldaten</title>", "Titel")
    elif not live:  # die produktive Fassung behält Service Worker, Symbole und Titel der bestehenden App
        html = einmal(html, "navigator.serviceWorker.register('/bbzTailormade/service-worker.js')", "navigator.serviceWorker.register('/bbzTailormade/pilot/service-worker.js')", "eigener Service Worker")
        html = einmal(html, '<link rel="apple-touch-icon" href="icons/android-chrome-192x192.png">', '<link rel="apple-touch-icon" href="../icons/android-chrome-192x192.png">', "Symbol")
        html = einmal(html, '<link rel="icon" type="image/png" href="icons/android-chrome-192x192.png">', '<link rel="icon" type="image/png" href="../icons/android-chrome-192x192.png">', "Symbol")
        html = einmal(html, "<title>TM-App · bbz st.gallen</title>", "<title>TM-App Pilot · bbz st.gallen</title>", "Titel")
    return html


def schreibe(ziel, js, v, demo=False, live=False):
    ziel.mkdir(parents=True, exist_ok=True)
    html = index_html(v, demo, live)  # zuerst rechnen: Im Go-Live ist das Ziel zugleich der alte Ort der Quelle
    css = (quelle() / "app.css").read_bytes()
    (ziel / "index.html").write_text(html, encoding="utf-8")
    (ziel / "app.js").write_text(js, encoding="utf-8")
    (ziel / "app.css").write_bytes(css)
    if demo or live:
        if (ziel / "tm").exists():
            shutil.rmtree(ziel / "tm")
        shutil.copytree(TM, ziel / "tm")
    if live:
        (ziel / "tm" / "config.js").write_text(LIVE_CONFIG, encoding="utf-8")
    if demo:
        (ziel / "tm" / "config.js").write_text((ERSATZ / "config.js").read_text(encoding="utf-8"), encoding="utf-8")
        (ziel / "ersatz").mkdir(exist_ok=True)
        for f in ["daten.js", "sharepoint.js"]:
            shutil.copy(ERSATZ / f, ziel / "ersatz" / f)


def stand():
    js = app_js()
    quellen = [quelle() / "index.html", quelle() / "app.css"] + [TM / t for t in TEILE + STILE + ["config.js", "schutz.js"]]
    quellen += sorted((TM / "fonts").glob("*"))
    return js, hashlib.sha256((js + stempel(quellen) + LIVE_CONFIG).encode("utf-8")).hexdigest()[:10]


def golive():
    if quelle() == BASIS:
        sys.exit("Go-Live abgebrochen: Der Ordner basis/ besteht schon. Die produktive Fassung ist bereits eingespielt (neu bauen: ohne Schalter).")
    js, v = stand()  # bricht ab, bevor etwas verschoben ist, falls ein Eingriff nicht passt
    BASIS.mkdir(exist_ok=True)
    for k in KERN:
        shutil.copy2(ROOT / k, BASIS / k)
    schreibe(ROOT, js, v, live=True)
    schreibe(PILOT, js, v)
    print(f"Go-Live vorbereitet, Stand {v}. Die bestehende App liegt in basis/. Zurück: python3 tools/build_pilot.py --zurueck")


def zurueck():
    if quelle() != BASIS:
        sys.exit("Nichts zurückzunehmen: Die bestehende App steht im Hauptordner.")
    for k in KERN:
        shutil.copy2(BASIS / k, ROOT / k)
    shutil.rmtree(BASIS)
    if (ROOT / "tm").exists():
        shutil.rmtree(ROOT / "tm")
    js, v = stand()
    schreibe(PILOT, js, v)
    print("Go-Live zurückgenommen. Die bestehende App steht wieder im Hauptordner.")


def main():
    fehlend = [t for t in TEILE + STILE + ["config.js", "schutz.js"] if not (TM / t).exists()]
    if fehlend:
        sys.exit("Bau abgebrochen: es fehlen " + ", ".join(fehlend))
    if "--golive" in sys.argv:
        return golive()
    if "--zurueck" in sys.argv:
        return zurueck()
    js, v = stand()
    for schalter, demo, live in (("--demo", True, False), ("--live", False, True)):
        if schalter in sys.argv:
            ziel = pathlib.Path(sys.argv[sys.argv.index(schalter) + 1]).resolve()
            if ziel in (ROOT, BASIS) or PILOT in [ziel, *ziel.parents] or (ROOT / "tm") in [ziel, *ziel.parents]:
                sys.exit("Bau abgebrochen: Dieser Ordner gehört zur App. Bitte einen eigenen Ordner angeben.")
            schreibe(ziel, js, v, demo=demo, live=live)
            print(("Demo" if demo else "Produktive Fassung") + f" gebaut, Stand {v}: {ziel}")
            return
    if quelle() == BASIS:
        schreibe(ROOT, js, v, live=True)
    schreibe(PILOT, js, v)
    print(f"Pilot gebaut, Stand {v}: {PILOT}" + (" (und die produktive Fassung im Hauptordner)" if quelle() == BASIS else ""))


if __name__ == "__main__":
    main()
