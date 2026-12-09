#!/usr/bin/env python3
"""Comptage des observations GBIF (France) pour des espèces candidates, comparées à quelques espèces déjà au catalogue.
Ne calibre rien : il dit seulement si une espèce a assez de données localisées pour être calibrée (gbif_calib.py).
Filtres : observation humaine, coordonnées sans problème géospatial, 2010-2026, pays FR. Le comptage « précis » ajoute une incertitude
de position <= 1 km (les observations sans incertitude renseignée en sont exclues : c'est volontairement prudent).
Sorties : research/gbif-comptage-candidats.json et .txt. Modes : --selftest (sans réseau) ; sans option = comptage (réseau)."""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
API = "https://api.gbif.org/v1"
CANDIDATES = [("Polypore soufré", "Laetiporus sulphureus"), ("Oreille de Judas", "Auricularia auricula-judae"),
              ("Cèpe bronzé", "Boletus aereus"), ("Cèpe des pins", "Boletus pinophilus"), ("Bolet rude", "Leccinum scabrum"),
              ("Sparassis crépu", "Sparassis crispa"), ("Hygrophore des prés", "Cuphophyllus pratensis"), ("Coprin chevelu", "Coprinus comatus")]
REFERENCES = [("Cèpe de Bordeaux", "Boletus edulis"), ("Bolet jaune", "Suillus luteus"), ("Pleurote en huître", "Pleurotus ostreatus"), ("Langue de bœuf", "Fistulina hepatica")]
BASE = dict(country="FR", hasCoordinate="true", hasGeospatialIssue="false", basisOfRecord="HUMAN_OBSERVATION", year="2010,2026")


def months_vector(resp):
    """Réponse d'une recherche avec facette MONTH -> 12 entiers (janvier..décembre)."""
    v = [0] * 12
    for f in resp.get("facets", []):
        if f.get("field") == "MONTH":
            for c in f.get("counts", []):
                m = int(c["name"])
                if 1 <= m <= 12:
                    v[m - 1] = int(c["count"])
    return v


def key_of(match):
    """Réponse de species/match -> (clé acceptée, nom, statut) ou None si rien de fiable."""
    if not match or match.get("matchType") in (None, "NONE"):
        return None
    return (match.get("acceptedUsageKey") or match.get("usageKey"), match.get("scientificName"), match.get("status"))


def summary(name, sci, match, total, precise, months, recent):
    k = key_of(match)
    return {"nom": name, "scientifique": sci, "cle": k[0] if k else None, "nom_gbif": k[1] if k else None, "statut": k[2] if k else None,
            "total": total, "precis_1km": precise, "mois": months, "depuis_2021": recent,
            "part_precise": round(precise / total, 3) if total else None}


PERIODES = {"apprentissage": "2005,2023", "test": "2024,2025"}
FUNGI = 5   # clé GBIF du règne des champignons


def periode_params(annees, precise=True):
    """Filtres du calibrage (observation humaine, pays FR, coordonnées sans problème) pour une période, position <= 1 km par défaut."""
    q = dict(BASE, year=annees)
    if precise:
        q["coordinateUncertaintyInMeters"] = "0,1000"
    return q


def especes_catalogue(texte):
    """Couples (nom, nom scientifique) de la liste SPECIES de build_gbif.py."""
    i = texte.index("SPECIES = [")
    return [(a, b) for a, b in re.findall(r'\("([^"]+)", "([^"]+)"\)', texte[i:texte.index("\n]", i)])]


def mois(cle, annees):
    q = dict(periode_params(annees), taxonKey=cle, limit=0, facet="MONTH", facetLimit=12)
    return months_vector(get(API + "/occurrence/search?" + urllib.parse.urlencode(q)))


def effort():
    """Effort d'observation réel : nombre mensuel d'observations de TOUS les champignons, et saison mensuelle de chaque espèce du catalogue, sur deux périodes."""
    out = {"genere": time.strftime("%Y-%m-%d"), "periodes": PERIODES, "filtres": periode_params("AAAA,AAAA"), "fungi": {}, "especes": {}}
    for nom, annees in PERIODES.items():
        out["fungi"][nom] = mois(FUNGI, annees); time.sleep(0.5)
        print("tous champignons", nom, out["fungi"][nom], flush=True)
    for nom, sci in especes_catalogue(open("build_gbif.py", encoding="utf-8").read()):
        k = key_of(get(API + "/species/match?" + urllib.parse.urlencode(dict(name=sci, kingdom="Fungi"))))
        if not k:
            print("introuvable :", nom, sci, flush=True); continue
        e = {"scientifique": sci, "cle": k[0]}
        for per, annees in PERIODES.items():
            e[per] = mois(k[0], annees); time.sleep(0.5)
        out["especes"][nom] = e
        print("%-24s apprentissage %5d  test %4d" % (nom, sum(e["apprentissage"]), sum(e["test"])), flush=True)
    json.dump(out, open("research/gbif-effort-mensuel.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def selftest():
    resp = {"count": 10, "facets": [{"field": "MONTH", "counts": [{"name": "10", "count": 6}, {"name": "9", "count": 4}]}]}
    assert months_vector(resp) == [0, 0, 0, 0, 0, 0, 0, 0, 4, 6, 0, 0], months_vector(resp)
    assert months_vector({}) == [0] * 12
    assert key_of({"matchType": "NONE"}) is None and key_of(None) is None
    assert key_of({"matchType": "EXACT", "usageKey": 5, "scientificName": "X y", "status": "ACCEPTED"}) == (5, "X y", "ACCEPTED")
    assert key_of({"matchType": "EXACT", "usageKey": 5, "acceptedUsageKey": 9, "scientificName": "X y", "status": "SYNONYM"})[0] == 9, "synonyme -> clé acceptée"
    s = summary("A", "X y", {"matchType": "EXACT", "usageKey": 5, "scientificName": "X y", "status": "ACCEPTED"}, 200, 50, [1] * 12, 80)
    assert s["part_precise"] == 0.25 and s["cle"] == 5
    assert summary("B", "Z", None, 0, 0, [0] * 12, 0)["part_precise"] is None
    q = periode_params("2005,2023")
    assert q["year"] == "2005,2023" and q["coordinateUncertaintyInMeters"] == "0,1000" and q["country"] == "FR" and q["basisOfRecord"] == "HUMAN_OBSERVATION", q
    assert "coordinateUncertaintyInMeters" not in periode_params("2024,2025", precise=False)
    noms = especes_catalogue("""SPECIES = [\n    ("Cèpe de Bordeaux", "Boletus edulis"), ("Girolle", "Cantharellus cibarius"),\n    ("Coprin chevelu", "Coprinus comatus"),\n]\n""")
    assert noms == [("Cèpe de Bordeaux", "Boletus edulis"), ("Girolle", "Cantharellus cibarius"), ("Coprin chevelu", "Coprinus comatus")], noms
    print("auto-test : ok")


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "carte-champignons/1.0"}), timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 400:
                raise
            time.sleep(3 * (i + 1))
        except Exception:
            time.sleep(3 * (i + 1))
    raise RuntimeError("échec réseau : " + url)


def count(key, **extra):
    q = dict(BASE, taxonKey=key, limit=0, **extra)
    return get(API + "/occurrence/search?" + urllib.parse.urlencode(q))


def one(name, sci):
    match = get(API + "/species/match?" + urllib.parse.urlencode(dict(name=sci, kingdom="Fungi")))
    k = key_of(match)
    if not k:
        return summary(name, sci, match, 0, 0, [0] * 12, 0)
    key = k[0]
    total = count(key, facet="MONTH", facetLimit=12)
    time.sleep(0.5)
    try:
        precise = count(key, coordinateUncertaintyInMeters="0,1000")["count"]
    except urllib.error.HTTPError:
        precise = None
    time.sleep(0.5)
    recent = count(key, year="2021,2026")["count"]
    time.sleep(0.5)
    return summary(name, sci, match, total["count"], precise if precise is not None else 0, months_vector(total), recent)


def main():
    out = {"genere": time.strftime("%Y-%m-%d"), "filtres": BASE, "candidates": [], "references": []}
    lines = ["%-22s %-28s %8s %8s %8s  mois (janv..déc)" % ("espèce", "nom GBIF", "total", "≤ 1 km", "2021+")]
    for groupe, liste in (("candidates", CANDIDATES), ("references", REFERENCES)):
        for name, sci in liste:
            r = one(name, sci)
            out[groupe].append(r)
            lines.append("%-22s %-28s %8d %8d %8d  %s%s" % (name, (r["nom_gbif"] or "—")[:28], r["total"], r["precis_1km"], r["depuis_2021"], r["mois"], "" if r["statut"] in (None, "ACCEPTED") else "  [" + str(r["statut"]) + "]"))
            print(lines[-1], flush=True)
    json.dump(out, open("research/gbif-comptage-candidats.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open("research/gbif-comptage-candidats.txt", "w", encoding="utf-8").write("\n".join(lines) + "\n")


if __name__ == "__main__":
    selftest() if "--selftest" in sys.argv else (effort() if "--effort" in sys.argv else main())
