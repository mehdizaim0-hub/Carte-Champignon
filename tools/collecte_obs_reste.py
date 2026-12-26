#!/usr/bin/env python3
"""Observations GBIF brutes (date et position) des espèces du catalogue encore sans observations enregistrées, pour tester
habitat et saison. Mêmes filtres que le témoin actuel : ce script réutilise fetch_species() de tools/gbif_meteo.py
(France, observations humaines, 2018-2025, date au jour près, précision de 1 km ou non renseignée).
Sortie : research/obs-reste.json.gz, réécrite après chaque espèce ; une relance ne refait pas les espèces déjà écrites.
Réseau : api.gbif.org (workflow collecte-obs-reste.yml). Mode --selftest : sans réseau. À lancer depuis la racine."""
import os, sys, tempfile
sys.path.insert(0, os.path.join(os.getcwd(), "tools")); sys.path.insert(0, os.getcwd())
import gbif_meteo as GM
import build_gbif as BG

OUT = os.path.join(GM.ROOT, "research", "obs-reste.json.gz")
DEJA = {n for n, _, _ in GM.SPECIES + GM.NOUVELLES}      # espèces qui ont déjà leurs observations
RESTE = [(n, s) for n, s in BG.SPECIES if n not in DEJA]

def collecte(liste, chemin, fetch):
    d = GM.load_gz(chemin, {"especes": {}, "echecs": {}})
    d["echecs"] = {}
    for nom, sci in liste:
        if nom in d["especes"]:
            continue
        try:
            d["especes"][nom] = fetch(sci)
        except Exception as e:                           # une espèce en échec ne fait pas perdre les autres
            d["echecs"][nom] = repr(e)[:200]
        GM.save_gz(chemin, d)
        print(nom, ":", len(d["especes"].get(nom, [])), "observations", d["echecs"].get(nom, ""), flush=True)
    return d

def selftest():
    assert len(RESTE) == 16, (len(RESTE), RESTE)
    assert "Girolle" not in dict(RESTE) and "Bolet bai" in dict(RESTE) and "Vesse de loup géante" in dict(RESTE)
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "o.json.gz")
        def faux(s):
            if s == "b": raise RuntimeError("panne")
            return [[2024, 10, 1, 48.4, 2.7]]
        d = collecte([("A", "a"), ("B", "b"), ("C", "c")], p, faux)
        assert set(d["especes"]) == {"A", "C"} and "B" in d["echecs"], d
        d = collecte([("A", "a"), ("B", "c2")], p, faux)
        assert set(d["especes"]) == {"A", "B", "C"} and d["echecs"] == {}, d
    print("auto-test : ok")

if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest(); sys.exit(0)
    d = collecte(RESTE, OUT, GM.fetch_species)
    sys.exit(1 if d["echecs"] else 0)
