#!/usr/bin/env python3
"""Collecte des couches candidates du test GBIF : température du sol, humidité de l'air, déficit de pression de vapeur, neige.
Mêmes mailles et mêmes jours que le cache météo (research/meteo-cache.json.gz), via l'archive Open-Meteo (ERA5 / ERA5-Land).
Sortie : research/meteo-candidats.json.gz  {maille: [[début, sol[], hr[], vpd[], neige[], hauteur[]], ...]}, budget et reprise comme gbif_meteo.py.
Modes : --selftest (sans réseau), --sonde (une requête, affiche l'erreur si une variable est refusée, n'écrit rien), sans option = collecte.
À lancer depuis la racine du dépôt (gbif_meteo.py lit os.getcwd())."""
import os, sys, time, json, random, urllib.parse, urllib.error, urllib.request
from datetime import date, timedelta
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gbif_meteo as gm

HOURLY = ["soil_temperature_0_to_7cm", "relative_humidity_2m", "vapour_pressure_deficit", "snowfall", "snow_depth"]
AGG = ["mean", "mean", "mean", "sum", "max"]
OUTF = os.path.join(gm.ROOT, "research", "meteo-candidats.json.gz")


def daily(values, agg):
    """Horaire (24 valeurs par jour, UTC) -> journalier ; None si le jour n'a aucune valeur ; heures incomplètes en fin de série ignorées."""
    out = []
    for i in range(0, len(values) - len(values) % 24, 24):
        v = [x for x in values[i:i + 24] if x is not None]
        if not v:
            out.append(None)
        elif agg == "mean":
            out.append(round(sum(v) / len(v), 3))
        elif agg == "sum":
            out.append(round(sum(v), 3))
        else:
            out.append(max(v))
    return out


def columns(hh, n):
    """Réponse horaire d'Open-Meteo -> [début, sol, hr, vpd, neige, hauteur] sur n jours."""
    return [hh["time"][0][:10]] + [daily(hh[v], a)[:n] for v, a in zip(HOURLY, AGG)]


def needed_ranges(cache):
    """Plages (maille, début, fin) du cache météo : mêmes mailles et mêmes dates."""
    out = []
    for ck, rs in cache.items():
        for r in rs:
            s = date.fromisoformat(r[0])
            out.append((ck, s, s + timedelta(len(r[1]) - 1)))
    return out


def url_of(ck, s, e):
    la, lo = ck.split(",")
    return gm.OM + "?" + urllib.parse.urlencode(dict(latitude=la, longitude=lo, start_date=s.isoformat(), end_date=e.isoformat(),
                                                     hourly=",".join(HOURLY), timezone="UTC"))


def fetch(ck, s, e):
    hh = gm.http(url_of(ck, s, e))["hourly"]
    time.sleep(1.2)                                   # chaque fil reste sous ~1 requête/s (même règle que gbif_meteo.py)
    return columns(hh, (e - s).days + 1)


def sonde():
    """Une seule requête : vérifie que toutes les variables sont acceptées et renvoient des valeurs. N'écrit rien."""
    ck, s, e = needed_ranges(gm.load_gz(gm.CACHE, {}))[0]
    url = url_of(ck, s, e)
    print("sonde :", url, flush=True)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=gm.HDR), timeout=60) as r:
            hh = json.load(r)["hourly"]
    except urllib.error.HTTPError as ex:
        print("REFUSÉ (HTTP %d) : %s" % (ex.code, ex.read().decode("utf-8", "replace")[:400]))
        return 1
    c = columns(hh, (e - s).days + 1)
    ok = True
    for v, col in zip(HOURLY, c[1:]):
        n = sum(x is not None for x in col)
        print("  %-28s %d jours sur %d avec valeur ; exemple %s" % (v, n, len(col), col[:3]))
        ok = ok and n > 0
    print("sonde OK" if ok else "sonde : au moins une variable est vide")
    return 0 if ok else 1


def collect():
    ranges = needed_ranges(gm.load_gz(gm.CACHE, {}))
    out = gm.load_gz(OUTF, {})
    done = {(ck, r[0]) for ck, rs in out.items() for r in rs}
    todo = [r for r in ranges if (r[0], r[1].isoformat()) not in done]
    random.Random(42).shuffle(todo)
    batch, used = [], 0.0
    for r in todo:                                    # poids Open-Meteo : lieux x (jours/14) x (variables/10)
        w = ((r[2] - r[1]).days + 1) / 14 * len(HOURLY) / 10
        if used + w > gm.BUDGET:
            break
        batch.append(r); used += w
    gm.log("candidats : %d plages au total, %d manquantes, %d dans le budget (poids %.0f), %d requêtes en parallèle" % (len(ranges), len(todo), len(batch), used, gm.WORKERS))
    stop = {"v": False}

    def work(r):
        if stop["v"] or (time.time() - gm.T0) / 60 > gm.MAXMIN:
            return r, None
        try:
            return r, fetch(*r)
        except gm.Stop as ex:
            stop["v"] = True; print("ARRÊT :", ex, flush=True); return r, None
        except Exception as ex:
            print("plage ignorée", r[0], r[1], type(ex).__name__, flush=True); return r, None

    n = 0
    with ThreadPoolExecutor(max_workers=gm.WORKERS) as ex:
        for r, res in ex.map(work, batch):
            if res is None:
                continue
            out.setdefault(r[0], []).append(res); n += 1
            if n % 100 == 0:
                gm.save_gz(OUTF, out)
                gm.log("candidats : %d plages récupérées sur %d" % (n, len(batch)))
    if (time.time() - gm.T0) / 60 > gm.MAXMIN:
        print("ARRÊT : durée maximale du passage atteinte")
    gm.save_gz(OUTF, out)
    restant = len(todo) - n
    gm.log("terminé : %d plages récupérées, %d restantes sur %d (%s)" % (n, restant, len(ranges), "COUVERTURE COMPLÈTE" if restant == 0 else "relancer un passage"))
    return 0


def selftest():
    assert daily([1] * 24 + [3] * 24, "mean") == [1.0, 3.0]
    assert daily([1] * 24 + [3] * 24, "sum") == [24, 72]
    assert daily(list(range(24)) + [5] * 24, "max") == [23, 5]
    assert daily([None] * 24 + [2] * 22 + [None] * 2, "mean") == [None, 2.0], "jour sans valeur -> None ; valeurs manquantes ignorées"
    assert daily([1] * 30, "mean") == [1.0], "heures incomplètes en fin de série ignorées"
    hh = {"time": ["2025-06-01T%02d:00" % h for h in range(24)] + ["2025-06-02T%02d:00" % h for h in range(24)],
          **{v: [float(i)] * 48 for i, v in enumerate(HOURLY)}}
    c = columns(hh, 2)
    assert c[0] == "2025-06-01" and len(c) == 6 and all(len(x) == 2 for x in c[1:]), c
    assert c[1] == [0.0, 0.0] and c[5] == [4.0, 4.0], "ordre des variables : sol, hr, vpd, neige, hauteur"
    r = needed_ranges({"45.0000,2.0000": [["2025-06-01", [0] * 46, [0] * 46, [0] * 46]]})
    assert r == [("45.0000,2.0000", date(2025, 6, 1), date(2025, 7, 16))], r
    print("auto-test : ok")


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest()
    elif "--sonde" in sys.argv:
        sys.exit(sonde())
    else:
        sys.exit(collect())
