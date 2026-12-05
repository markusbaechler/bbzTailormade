// Schreibsperre für den Pilot. Wird vor der App geladen.
// Solange TM_CONFIG.nurLesen gesetzt ist, verlässt keine ändernde Anfrage an Microsoft den Browser:
// weder über die bestehende App noch über die Erweiterung. Lesen (GET) und die Anmeldung bleiben möglich.
(() => {
  "use strict";
  const C = window.TM_CONFIG || {};
  const MSG = "Pilot: Speichern ist gesperrt. Es wurde nichts geändert.";
  window.TM_SCHUTZ = { aktiv: !!C.nurLesen, MSG, gesperrt: 0 };
  if (!C.nurLesen) return;

  const geschuetzt = (url) => { try { const host = new URL(url, location.href).hostname; return host === "graph.microsoft.com" || host === "sharepoint.com" || host.endsWith(".sharepoint.com"); } catch { return false; } };
  const aendert = (m) => { m = String(m || "GET").toUpperCase(); return m !== "GET" && m !== "HEAD"; };

  const fetch0 = window.fetch.bind(window);
  window.fetch = (input, opts) => {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const method = (opts && opts.method) || (input && typeof input === "object" && input.method) || "GET";
    if (geschuetzt(url) && aendert(method)) { window.TM_SCHUTZ.gesperrt++; return Promise.reject(new Error(MSG)); }
    return fetch0(input, opts);
  };

  const open0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (geschuetzt(url) && aendert(method)) { window.TM_SCHUTZ.gesperrt++; throw new Error(MSG); }
    return open0.call(this, method, url, ...rest);
  };
})();
