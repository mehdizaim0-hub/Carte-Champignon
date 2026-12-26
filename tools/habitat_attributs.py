#!/usr/bin/env python3
"""Attributs d'habitat de chaque observation GBIF déjà enregistrée (espèces et témoin) : pH, texture, carbone organique, altitude, pente,
classe de forêt fine (1,4 km) et agglomération/prairie, avec EXACTEMENT les couches et le découpage de tools/gbif_calib.py (copie de ses
fonctions block() et sample(), qui ne peuvent pas être importées : ce script-là s'exécute à l'import).
Entrées : research/meteo-obs.json.gz (cèpe, girolle, morille) et research/meteo-obs-nouvelles.json.gz (7 nouvelles espèces), avec leur témoin
(autres champignons). Sortie : research/habitat-obs.json.gz. Aucun réseau. Modes : --selftest, sinon calcul.
À lancer depuis la racine du dépôt."""
import base64, gzip, json, os, sys
ROOT = os.getcwd()
def J(p): return json.load(open(os.path.join(ROOT, p), encoding="utf-8"))
def key(v): return ("%.1f" % v) if float(v).is_integer() else repr(v)

cells = J("data.json")["cells"]
la = sorted({c[0] for c in cells}); lo = sorted({c[1] for c in cells})
dla = min(b - a for a, b in zip(la, la[1:])); dlo = min(b - a for a, b in zip(lo, lo[1:]))
la0, lo0 = la[0], lo[0]
cellkey = {(round((c[0] - la0) / dla), round((c[1] - lo0) / dlo)): key(c[0]) + "," + key(c[1]) for c in cells}
sol, rel = J("sol.json"), J("relief.json"); W, H = sol["w"], sol["h"]
L = {k: base64.b64decode(v) for k, v in sol["layers"].items()}; R = {k: base64.b64decode(v) for k, v in rel["layers"].items()}
fo, ur = J("forets.json")["cells"], J("urbain.json")["cells"]

def block(lat, lon, K):
    return int((lat - (la0 - dla / 2)) / (dla / K)), int((lon - (lo0 - dlo / 2)) / (dlo / K))

def sample(lat, lon):
    y, x = block(lat, lon, 6)
    if not (0 <= y < H and 0 <= x < W): return None
    i = y * W + x; o = {}
    g = lambda a, d=1: None if a[i] == 255 else a[i] / d
    o["ph"], o["sand"], o["clay"], o["soc"] = g(L["ph"], 10), g(L["sand"]), g(L["clay"]), g(L["soc"])
    o["alt"] = None if R["elev"][i] == 255 else R["elev"][i] * 20; o["slope"] = g(R["slope"])
    yy, xx = block(lat, lon, 12); ck = cellkey.get((yy // 12, xx // 12))
    f = fo.get(ck); u = ur.get(ck)
    a, b = yy % 12, xx % 12; idx = (11 - a) * 12 + b
    o["forest"] = f[idx] if f else None; o["urb"] = u[idx] if u else None
    return o

COLS = ["y", "m", "d", "lat", "lon", "ph", "sand", "clay", "soc", "alt", "slope", "forest", "urb"]

def ligne(o):
    y, m, d, la_, lo_ = o; s = sample(la_, lo_)
    return None if s is None else [y, m, d, la_, lo_, s["ph"], s["sand"], s["clay"], s["soc"], s["alt"], s["slope"], s["forest"], s["urb"]]

def selftest():
    s = sample(48.40, 2.70)                       # forêt de Fontainebleau
    assert s and s["forest"] not in (None, "."), s
    assert s["alt"] is not None and 20 <= s["alt"] <= 300, s
    assert s["ph"] is not None and 3.5 <= s["ph"] <= 9, s
    m = sample(46.6, 2.5)                          # hors du cœur forestier : le calcul doit répondre quelque chose de cohérent
    assert m is not None and "forest" in m
    assert sample(0.0, 0.0) is None, "point hors de France : aucune valeur"
    l = ligne([2024, 10, 12, 48.40, 2.70])
    assert l is not None and len(l) == len(COLS), l
    print("auto-test : ok")

if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest(); sys.exit(0)
    gz = lambda p: json.loads(gzip.decompress(open(os.path.join(ROOT, p), "rb").read()))
    if "--reste" in sys.argv:                  # les espèces de research/obs-reste.json.gz (le témoin reste celui de habitat-obs.json.gz)
        r = {"colonnes": COLS, "especes": {n: [l for l in (ligne(o) for o in v) if l] for n, v in gz("research/obs-reste.json.gz")["especes"].items()},
             "temoin": {"anciennes": [], "nouvelles": []}}
        with gzip.open(os.path.join(ROOT, "research/habitat-obs-reste.json.gz"), "wt", encoding="utf-8") as fh: json.dump(r, fh, ensure_ascii=False, separators=(",", ":"))
        print("écrit : research/habitat-obs-reste.json.gz"); sys.exit(0)
    out = {"colonnes": COLS, "especes": {}, "temoin": {}}
    for tag, f in (("anciennes", "research/meteo-obs.json.gz"), ("nouvelles", "research/meteo-obs-nouvelles.json.gz")):
        d = gz(f)
        for nom, v in d["especes"].items():
            out["especes"][nom] = [l for l in (ligne(o) for o in v) if l]
            print("%-22s %5d observations, %5d avec attributs" % (nom, len(v), len(out["especes"][nom])), flush=True)
        out["temoin"][tag] = [l for l in (ligne(o) for o in d["temoin"]) if l]
        print("témoin %-15s %5d observations, %5d avec attributs" % (tag, len(d["temoin"]), len(out["temoin"][tag])), flush=True)
    with gzip.open(os.path.join(ROOT, "research/habitat-obs.json.gz"), "wt", encoding="utf-8") as fh: json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print("écrit : research/habitat-obs.json.gz")
