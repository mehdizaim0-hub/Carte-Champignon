#!/usr/bin/env python3
"""Mesure du chargement de la vraie page (navigateur Chromium, GitHub Actions).

Pour deux profils réseau (connexion rapide ; « 4G lente » : 1,6 Mbit/s, 150 ms) et en mobile :
  - premier chargement, sans cache : octets réellement transférés (compression comprise) par fichier du site, et par tiers (fonds de carte, polices...) ;
    temps jusqu'au DOMContentLoaded, jusqu'au premier affichage utile (la ligne de statut annonce « Météo réelle »), puis jusqu'aux données fines complètes
    (sol, relief, forêts, masques) ;
  - visite suivante, cache actif : octets transférés (revalidations) et temps jusqu'au premier affichage utile.
Usage : python3 tests/perf.py [url]. Sortie texte lisible, plus une ligne JSON par mesure.
"""
import sys, time, json
from urllib.parse import urlparse

URL = sys.argv[1] if len(sys.argv) > 1 else "https://mehdizaim0-hub.github.io/Carte-Champignon/"
HOST = urlparse(URL).netloc
PROFILS = [("connexion rapide", None), ("4G lente (1,6 Mbit/s, 150 ms)", {"latency": 150, "down": 1.6e6 / 8, "up": 0.75e6 / 8})]
READY = "document.getElementById('status') && /Météo réelle/.test(document.getElementById('status').textContent)"
FINES = ["sol.json", "relief.json", "forets.json", "urbain.json", "routes.json"]


def summarize(events):
    """events : {requestId: {url, status, enc (en-tête content-encoding), bytes (octets transférés), cache (servi par le cache)}} -> (site, tiers, total_site, total_tiers)."""
    site, tiers = {}, {}
    for e in events.values():
        if e.get("bytes") is None:
            continue
        host = urlparse(e["url"]).netloc
        path = urlparse(e["url"]).path
        name = "(page)" if host == HOST and path.rstrip("/") in (urlparse(URL).path.rstrip("/"), urlparse(URL).path.rstrip("/") + "/index.html") else (path.rstrip("/").split("/")[-1] or "(racine)")
        row = {"bytes": e["bytes"], "enc": e.get("enc") or "-", "status": e.get("status"), "cache": bool(e.get("cache"))}
        target = site if host == HOST else tiers
        key = name if host == HOST else host
        if key in target:                       # plusieurs requêtes vers le même hôte (tuiles) ou le même fichier : on additionne
            target[key]["bytes"] += row["bytes"]; target[key]["n"] = target[key].get("n", 1) + 1
        else:
            row["n"] = 1; target[key] = row
    return site, tiers, sum(r["bytes"] for r in site.values()), sum(r["bytes"] for r in tiers.values())


def fmt_table(rows, title):
    out = ["  " + title]
    for k, r in sorted(rows.items(), key=lambda kv: -kv[1]["bytes"]):
        out.append("    %-28s %8.1f Ko  %-5s statut %-4s%s" % (k[:28], r["bytes"] / 1024, r["enc"], r["status"], "  (cache)" if r["cache"] else ("  x%d" % r["n"] if r["n"] > 1 else "")))
    return out


def visit(page, cdp, events, cold):
    events.clear()
    t0 = time.time()
    page.goto(URL, wait_until="commit", timeout=60000)
    page.wait_for_function(READY, timeout=180000)
    t_live = (time.time() - t0) * 1000
    # DOMContentLoaded et fin des données fines : horloge du navigateur (millisecondes depuis le début de la navigation)
    page.wait_for_function("(() => { const n = %s, r = performance.getEntriesByType('resource').map(e => e.name); return n.every(f => r.some(u => u.includes(f))); })()" % json.dumps(FINES), timeout=180000)
    page.wait_for_timeout(2500)
    nav = page.evaluate("(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; })()")
    fine = page.evaluate("(() => { const f = %s; let m = 0; for (const e of performance.getEntriesByType('resource')) if (f.some(x => e.name.includes(x))) m = Math.max(m, e.responseEnd); return Math.round(m); })()" % json.dumps(FINES))
    return {"dcl_ms": nav["dcl"], "live_ms": round(t_live), "fine_ms": fine}


def main():
    from playwright.sync_api import sync_playwright
    lines = ["Mesure du chargement : %s" % URL, "Date : %s UTC" % time.strftime("%Y-%m-%d %H:%M", time.gmtime())]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for nom, net in PROFILS:
            lines.append("\n=== %s ===" % nom)
            try:
                ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", is_mobile=True, has_touch=True, service_workers="block")
                page = ctx.new_page(); cdp = ctx.new_cdp_session(page)
                events = {}
                cdp.send("Network.enable")
                if net:
                    cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": net["latency"], "downloadThroughput": net["down"], "uploadThroughput": net["up"]})
                def on_resp(ev):
                    r = ev["response"]; h = {k.lower(): v for k, v in (r.get("headers") or {}).items()}
                    events.setdefault(ev["requestId"], {}).update({"url": r["url"], "status": r["status"], "enc": h.get("content-encoding")})
                def on_fin(ev):
                    events.setdefault(ev["requestId"], {})["bytes"] = ev.get("encodedDataLength", 0)
                def on_cache(ev):
                    events.setdefault(ev["requestId"], {})["cache"] = True
                cdp.on("Network.responseReceived", on_resp); cdp.on("Network.loadingFinished", on_fin); cdp.on("Network.requestServedFromCache", on_cache)
                for label, cold in (("premier chargement (sans cache)", True), ("visite suivante (cache actif)", False)):
                    cdp.send("Network.setCacheDisabled", {"cacheDisabled": cold})
                    m = visit(page, cdp, events, cold)
                    site, tiers, ts, tt = summarize(events)
                    lines.append("\n-- %s --" % label)
                    lines.append("  DOMContentLoaded %d ms | premier affichage utile (météo réelle) %d ms | données fines complètes %d ms" % (m["dcl_ms"], m["live_ms"], m["fine_ms"]))
                    lines.append("  transféré : site %.0f Ko | tiers (tuiles, polices, bibliothèques) %.0f Ko | total %.0f Ko" % (ts / 1024, tt / 1024, (ts + tt) / 1024))
                    lines += fmt_table(site, "fichiers du site :")
                    lines += fmt_table(tiers, "tiers :")
                    lines.append("  JSON " + json.dumps({"profil": nom, "etape": label, **m, "site_ko": round(ts / 1024), "tiers_ko": round(tt / 1024)}, ensure_ascii=False))
                    if cold:
                        page.wait_for_timeout(1500)
                ctx.close()
            except Exception as ex:
                lines.append("  ÉCHEC de la mesure : %s %s" % (type(ex).__name__, str(ex)[:200]))
        b.close()
    print("\n".join(lines))


if __name__ == "__main__":
    main()
# mesure après photo-apres-meteo (commit main 131ec4f)
