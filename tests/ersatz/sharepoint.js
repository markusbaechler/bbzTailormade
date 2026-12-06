// Ersatz für Microsoft im Entwurf und in den Prüfungen: Anmeldung und SharePoint-Listen laufen nur im Speicher dieses Browsers.
// Die App bleibt unverändert und spricht dieselben Adressen an wie im echten Betrieb. Der Ersatz hält sich an die Regeln,
// die im Betrieb beobachtet wurden: Anlegen behält nur Titel und Lookups, unbekannte Felder werden abgewiesen,
// Lookups der TM-Listen lassen sich nur über die REST-Schnittstelle schreiben.
(() => {
  const SW = window.TM_ERSATZ || {}, Q = window.TM_DEMO_DATA;
  const account = { name: "Lea Brunner", username: "lea.brunner@example.com" };
  window.msal = { PublicClientApplication: class {
    async initialize() {} async handleRedirectPromise() { return null; } getAllAccounts() { return [account]; }
    async acquireTokenSilent() { return { accessToken: "entwurf" }; } async acquireTokenRedirect() {} async loginRedirect() {} async logoutPopup() {}
  } };
  window.confirm = () => true;

  const db = JSON.parse(JSON.stringify(Q.lists)), spalten = JSON.parse(JSON.stringify(Q.spalten));
  const STRENG = Q.graphLookup.concat(Q.neueListen); // Listen mit vollständigem Spaltenkatalog
  if (SW.felderAus) {
    Q.neueListen.forEach((l) => { delete db[l]; delete spalten[l]; });
    Object.keys(spalten).forEach((l) => { const weg = spalten[l].filter((c) => c.neu).map((c) => c.name);
      spalten[l] = spalten[l].filter((c) => !c.neu); db[l].forEach((i) => weg.forEach((k) => delete i.fields[k])); });
  }
  if (SW.leadPflicht) spalten.EinsaetzeTM.find((c) => c.name === "PersonLookupId0").required = true;
  const NEU = {}; Object.keys(Q.spalten).forEach((l) => { NEU[l] = Q.spalten[l].filter((c) => c.neu).map((c) => c.name); });

  const log = [];
  const json = (obj, status = 200) => new Response(status === 204 ? null : JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
  const fehler = (status, text) => json({ error: { code: status === 404 ? "itemNotFound" : "invalidRequest", message: text } }, status);
  const next = (list) => String(db[list].reduce((m, i) => Math.max(m, Number(i.id)), 0) + 1);
  const find = (list, id) => db[list].find((i) => String(i.id) === String(id));
  const spalte = (list, name) => (spalten[list] || []).find((c) => c.name === name);
  const lookupVon = (list, key) => { const m = /^(.+)LookupId$/.exec(key), c = m && spalte(list, m[1]); return c && c.art === "lookup" ? c : null; };

  // Prüft ein Feld wie SharePoint und gibt eine Fehlermeldung zurück, falls es nicht passt
  const pruefe = (list, key, v, alle) => {
    if (key === "Title") return typeof v === "string" && v.trim() ? "" : "Title darf nicht leer sein";
    if (key.endsWith("@odata.type")) return "";
    if (lookupVon(list, key)) return v == null || Number.isFinite(Number(v)) ? "" : "Lookup " + key + " erwartet eine Zahl";
    const c = spalte(list, key);
    if (!c) return STRENG.includes(list) || (NEU[list] || []).includes(key) ? "Field '" + key + "' is not recognized" : "";
    if (v == null) return "";
    if (c.art === "lookup") return STRENG.includes(list) ? "Field '" + key + "' is read-only" : "";
    if (c.art === "zahl") return typeof v === "number" && Number.isFinite(v) ? "" : key + " erwartet eine Zahl";
    if (c.art === "janein") return typeof v === "boolean" ? "" : key + " erwartet Ja oder Nein";
    if (c.art === "datum") return typeof v === "string" && /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(v) ? "" : key + " erwartet ein Datum";
    if (c.art === "mehrfach") return Array.isArray(v) && alle[key + "@odata.type"] === "Collection(Edm.String)" && v.every((x) => c.choices.includes(x)) ? "" : key + " erwartet eine Liste gültiger Werte mit Typangabe";
    if (c.art === "wahl") return typeof v === "string" && (v === "" || c.offen || c.choices.includes(v)) ? "" : key + ": «" + v + "» ist kein gültiger Wert";
    return typeof v === "string" ? "" : key + " erwartet Text";
  };
  const schreibe = (list, it, felder) => {
    for (const k of Object.keys(felder)) { const f = pruefe(list, k, felder[k], felder); if (f) return f; }
    Object.keys(felder).forEach((k) => { if (k.endsWith("@odata.type")) return;
      const v = felder[k], lk = lookupVon(list, k);
      if (lk && !Q.graphLookup.includes(list)) return; // Graph ignoriert Lookups der TM-Listen
      if ((spalte(list, k) || {}).art === "lookup") return;
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) delete it.fields[k]; else it.fields[k] = lk ? String(v) : v; });
    return "";
  };

  const real = window.fetch.bind(window);
  window.fetch = async (input, opts = {}) => {
    const url = typeof input === "string" ? input : input.url, method = (opts.method || "GET").toUpperCase();
    let u; try { u = new URL(url, location.href); } catch { return real(input, opts); }
    const body = () => { try { return JSON.parse(opts.body || "{}"); } catch { return {}; } };
    const graph = u.hostname === "graph.microsoft.com", sp = u.hostname.endsWith("sharepoint.com");
    if (!graph && !sp) return real(input, opts);
    const p = decodeURIComponent(u.pathname); let m;
    if (method !== "GET") log.push({ method, pfad: p.replace(/^.*\/lists\//, "").replace(/^.*getbytitle/, "rest:"), body: body() });
    if (graph) {
      if (/\/sites\/[^/]+:\/sites\/CRM$/.test(p)) return json({ id: "site-demo" });
      if ((m = p.match(/\/lists\/([^/]+)(\/.*)?$/)) && !db[m[1]]) return fehler(404, "Die Liste «" + m[1] + "» wurde nicht gefunden.");
      if ((m = p.match(/\/lists\/([^/]+)\/columns$/))) return json({ value: [{ name: "Title", displayName: "Titel", required: true, text: {} }].concat(spalten[m[1]].map((c) => Object.assign({ name: c.name, displayName: c.name, required: !!c.required },
        c.art === "wahl" || c.art === "mehrfach" ? { choice: { choices: c.choices.slice(), allowTextEntry: false } } : c.art === "lookup" ? { lookup: {} } : c.art === "zahl" ? { number: {} } : c.art === "datum" ? { dateTime: {} } : c.art === "janein" ? { boolean: {} } : { text: {} }))) });
      if ((m = p.match(/\/lists\/([^/]+)\/items$/))) {
        if (method === "GET") return json({ value: JSON.parse(JSON.stringify(db[m[1]])) });
        if (method === "POST") { const f = body().fields || {}, id = next(m[1]), it = { id, fields: { id } };
          // Wie im Betrieb beobachtet: beim Anlegen bleiben nur Titel und Lookups erhalten
          const kern = {}; Object.keys(f).forEach((k) => { if (k === "Title" || lookupVon(m[1], k)) kern[k] = f[k]; });
          if (!("Title" in kern)) return fehler(400, "Title fehlt");
          const err = schreibe(m[1], it, kern); if (err) return fehler(400, err);
          db[m[1]].push(it); return json(JSON.parse(JSON.stringify(it)), 201); }
      }
      if ((m = p.match(/\/lists\/([^/]+)\/items\/(\d+)\/fields$/)) && method === "PATCH") { const it = find(m[1], m[2]); if (!it) return fehler(404, "Eintrag nicht gefunden");
        const err = schreibe(m[1], it, body()); return err ? fehler(400, err) : json(JSON.parse(JSON.stringify(it.fields))); }
      if ((m = p.match(/\/lists\/([^/]+)\/items\/(\d+)$/))) { const it = find(m[1], m[2]); if (!it) return fehler(404, "Eintrag nicht gefunden");
        if (method === "GET") return json(JSON.parse(JSON.stringify(it)));
        if (method === "DELETE") { db[m[1]] = db[m[1]].filter((i) => i !== it); return json(null, 204); } }
      return fehler(404, "Im Entwurf nicht vorhanden: " + method + " " + p);
    }
    m = p.match(/getbytitle\('([^']+)'\)\/items\((\d+)\)\/validateUpdateListItem$/);
    if (m && method === "POST") { const it = db[m[1]] && find(m[1], m[2]); if (!it) return fehler(404, "Eintrag nicht gefunden");
      // Diese Schnittstelle schreibt Lookups und Link-Felder (Form «Adresse, Beschreibung»). Andere Felder schreibt die App über Graph.
      const link = (n) => /^Link/.test(n), fv = body().formValues || [], fremd = fv.find((f) => { const c = spalte(m[1], f.FieldName); return !link(f.FieldName) && (!c || c.art !== "lookup"); });
      if (fremd) return fehler(400, "Feld «" + fremd.FieldName + "» ist kein Lookup dieser Liste");
      // Echtes Verhalten bei einem abgelehnten Wert: HTTP 200, der Fehler steht im Feld, gespeichert wird nichts
      if (window.TM_DEMO && window.TM_DEMO.lehneAb) return json({ d: { ValidateUpdateListItem: { results: fv.map((f) => ({ FieldName: f.FieldName, HasException: true, ErrorMessage: "Wert abgelehnt" })) } } });
      fv.forEach((f) => { if (link(f.FieldName)) { if (f.FieldValue) it.fields[f.FieldName] = { Url: String(f.FieldValue).split(", ")[0], Description: String(f.FieldValue).split(", ")[1] || "" }; else delete it.fields[f.FieldName]; return; }
        const k = f.FieldName + "LookupId"; if (f.FieldValue === "" || f.FieldValue === "0" || f.FieldValue == null) delete it.fields[k]; else it.fields[k] = String(f.FieldValue); });
      return json({ d: { ValidateUpdateListItem: { results: fv.map((f) => ({ FieldName: f.FieldName, HasException: false })) } } }); }
    return fehler(404, "Im Entwurf nicht vorhanden");
  };
  // Für die Prüfungen: Datenstand und Protokoll aller ändernden Anfragen
  window.TM_DEMO = { db, spalten, account, log };
})();
