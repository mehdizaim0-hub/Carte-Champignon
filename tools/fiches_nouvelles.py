#!/usr/bin/env python3
"""Génère les fiches des 7 nouvelles espèces du catalogue (coprin chevelu, polypore soufré, oreille de Judas, sparassis crépu, cèpe bronzé,
bolet rude, hygrophore des prés) à partir de calibrages GBIF déjà effectués et des fiches des espèces voisines.
Aucun appel réseau. Règles R1 à R10 : voir research/sources-nouvelles-especes-dec2026.md. TOUS les niveaux de preuve sont à 0 (estimé) :
aucune étude directe n'a été trouvée ; les paramètres issus de GBIF sont des plages observées, pas des seuils physiologiques.
Usage : python3 tools/fiches_nouvelles.py   -> écrit research/fiches-nouvelles-parametres.json et affiche les fiches (JS)."""
import json, math, re, sys

def load(p): return json.load(open(p, encoding="utf-8"))

CAL = {**load("research/gbif-calibration.json")["especes"], **load("research/gbif-calibration-nouvelles.json")["especes"]}
BASE = load("research/gbif-calibration-nouvelles.json")["baseline_tous_blocs"]["forest_share"]
MET = load("research/calibration-meteo-nouvelles.json")["especes"]
SPJS = open("species.js", encoding="utf-8").read().split("\n")

# Espèce voisine du catalogue dont on copie les poids sans signification propre (pf, wc, ws, soc, evo, open, sparse, hu, ro, frost) : estimation.
VOISIN = {"Polypore soufré": "Pleurote en huître", "Oreille de Judas": "Pleurote en huître", "Sparassis crépu": "Bolet jaune",
          "Cèpe bronzé": "Cèpe de Bordeaux", "Bolet rude": "Bolet bai", "Hygrophore des prés": "Rosé des prés", "Coprin chevelu": "Rosé des prés"}
GRP = {"Polypore soufré": "bois", "Oreille de Judas": "bois", "Sparassis crépu": "foret", "Cèpe bronzé": "foret", "Bolet rude": "foret",
       "Hygrophore des prés": "prairie", "Coprin chevelu": "prairie"}

def fiche_voisin(nom):
    for l in SPJS:
        if l.startswith('{n:"%s"' % nom): return l
    raise KeyError(nom)

def champ(l, k):
    m = re.search(r'[,{]%s:(\[[^\]]*\]|\{[^}]*\}|"[^"]*"|[-0-9.]+|true|false)' % k, l)
    return m.group(1) if m else None

def num(s): return float(s) if s is not None else None
def fmt(x): return ("%g" % round(x, 2)).replace("-0", "-0") if isinstance(x, float) else str(x)
def arr(v): return "[" + ", ".join(fmt(x) for x in v) + "]"
def r1(x): return round(x * 10) / 10
def up(x, p): return int(math.ceil(x / p) * p)

# Textes : écrits à partir des sources citées dans research/sources-nouvelles-especes-dec2026.md (reformulés, jamais recopiés).
T = {
 "Polypore soufré": dict(det="le polypore soufré", du="du polypore soufré", lat="Laetiporus sulphureus", wiki="Laetiporus_sulphureus",
   hote="Feuillus vivants ou morts (chêne, saule, aulne, merisier…), plus rarement conifères ; consoles superposées sur troncs et souches",
   saison="Mai à octobre, pic en août-septembre",
   id="Consoles imbriquées en éventail, orange vif à jaune, face inférieure jaune soufre à pores fins, sans pied, sur feuillus. À consommer jeune et bien cuit : cru ou mal cuit, il a provoqué des troubles digestifs, et certaines personnes y sont allergiques (commencer par une petite quantité). Le chapeau peut être pâle, voire blanchâtre ; en Amérique du Nord, une espèce voisine à pores blancs est décrite. Les sources consultées ne décrivent pas de sosie toxique précis, ce qui ne prouve pas qu'il n'en existe pas.",
   txt="Feuillus affaiblis ou morts. Sort de mai à octobre, sans lien net avec la pluie récente (aucun signal dans les observations GBIF)."),
 "Oreille de Judas": dict(det="l'oreille de Judas", du="de l'oreille de Judas", lat="Auricularia auricula-judae", wiki="Auricularia_auricula-judae",
   hote="Surtout le sureau, aussi d'autres feuillus, sur bois mort ou mourant",
   saison="Toute l'année par temps doux et humide, surtout de janvier à avril",
   id="Champignon gélatineux et souple en forme d'oreille, brun-rouge à ocre, face externe veloutée et face interne ridée et veinée, sans pied, sur bois mort de feuillus (surtout le sureau). Comestible cuit. Les sources consultées ne décrivent pas de sosie toxique précis, ce qui ne prouve pas qu'il n'en existe pas : en cas de doute, faire vérifier.",
   txt="Branches de sureau et autres feuillus. Sort par temps doux et humide, surtout de janvier à avril, peu après la pluie."),
 "Sparassis crépu": dict(det="le sparassis crépu", du="du sparassis crépu", lat="Sparassis crispa", wiki="Sparassis_crispa",
   hote="Conifères, surtout les pins (base des troncs et racines)",
   saison="Août à novembre, pic en octobre",
   id="Grosse masse crème à ocre en forme de chou-fleur ou d'éponge, faite de lanières courtes, serrées et crispées, au pied des conifères, surtout des pins. Bon comestible jeune et frais, à nettoyer soigneusement (aiguilles, larves) et à blanchir. Les sparassis voisins (S. laminosa sous feuillus, odeur chlorée ; S. brevipes) sont difficiles à distinguer entre eux. Les sources consultées ne décrivent pas de sosie toxique précis, ce qui ne prouve pas qu'il n'en existe pas.",
   txt="Base des pins et autres conifères. Sort d'août à novembre."),
 "Cèpe bronzé": dict(det="le cèpe bronzé", du="du cèpe bronzé", lat="Boletus aereus", wiki="Boletus_aereus",
   hote="Chênes et châtaigniers (feuillus), plutôt dans le Sud",
   saison="Juillet à novembre, pic en octobre",
   id="Chapeau sec, brun sombre à brun-noir, pores blancs puis jaune verdâtre, pied ventru à fin réseau blanc, sous feuillus (chênes, châtaigniers). Mêmes précautions que pour tous les bolets : écarter toute chair amère ou poivrée, tout bolet à pores ou à réseau rouges, et les amanites encore fermées (voir les sosies).",
   txt="Chênaies et châtaigneraies, plutôt dans le Sud. Sort environ 10 à 15 jours après une bonne pluie (délai estimé d'après GBIF)."),
 "Bolet rude": dict(det="le bolet rude", du="du bolet rude", lat="Leccinum scabrum", wiki="Leccinum_scabrum",
   hote="Bouleaux",
   saison="Juin à novembre, pic en octobre",
   id="Chapeau brun châtain à ocre, pores blanchâtres puis gris ocre, pied blanchâtre garni de petites mèches gris-brun, sous bouleaux. À consommer bien cuit. Écarter le bolet de fiel (pores rosés, chair très amère) et les autres sosies de la liste.",
   txt="Bouleaux, lisières et landes. Sort d'août à novembre, environ deux semaines après la pluie (délai estimé d'après GBIF)."),
 "Hygrophore des prés": dict(det="l'hygrophore des prés", du="de l'hygrophore des prés", lat="Cuphophyllus pratensis", wiki="Cuphophyllus_pratensis",
   hote="Aucun (saprophyte) : prairies et pelouses anciennes, non retournées ni traitées",
   saison="Octobre à décembre",
   id="Chapeau sec, bossu ou plat, orangé ; lames pâles à crème orangé qui descendent sur le pied ; pied blanchâtre à orangé pâle ; pas d'odeur particulière ; dans les prairies et pelouses. Attention : un document officiel espagnol le met en regard d'une lépiote mortelle (Lepiota brunneoincarnata), et des clitocybes blancs très toxiques poussent dans les mêmes prairies. Espèce en raréfaction : ses prairies d'origine ont fortement régressé.",
   txt="Prairies et pelouses anciennes. Sort à l'arrière-saison, avec l'humidité d'automne (observations GBIF peu nombreuses : saison peu fiable)."),
 "Coprin chevelu": dict(det="le coprin chevelu", du="du coprin chevelu", lat="Coprinus comatus", wiki="Coprinus_comatus",
   hote="Aucun (saprophyte) : prairies, pelouses, bords de chemins, jardins et friches riches",
   saison="Septembre à novembre, pic en octobre",
   id="Chapeau blanc couvert de mèches fibreuses, d'abord en œuf allongé ; lames blanches puis rosées puis noires, qui fondent en liquide noir en vieillissant. À ne consommer qu'entièrement blanc, très jeune et le jour même. Il accumule les métaux lourds (le mercure notamment) : éviter les bords de routes et les sols pollués. Ne pas le confondre avec le coprin noir d'encre (chapeau lisse, sans mèches), toxique avec l'alcool.",
   txt="Prairies, talus, jardins riches. Sort environ deux semaines après une bonne pluie (délai estimé d'après GBIF)."),
}

def parametres(nom):
    c, mt, v = CAL[nom], MET[nom], fiche_voisin(VOISIN[nom])
    p = {}
    # R1 saison : mois GBIF (position <= 1 km) divisés par le maximum
    mx = max(c["mois_pct"]); p["gb"] = [round(x / mx, 2) for x in c["mois_pct"]]
    # R2 altitude : [0, p5 (0 si < 150 m), p95 arrondi à 100, +500]
    a1 = 0 if c["alt"]["p5"] < 150 else int(c["alt"]["p5"] // 50 * 50); a2 = up(c["alt"]["p95"], 100)
    p["al"] = [0, a1, a2, a2 + 500]; p["alt_txt"] = "0 à %s m" % format(a2, ",").replace(",", " ")
    # R3 pH : [p5-1,2 ; p5-0,4 ; p95+0,8 ; p95+1,8]
    p5, p50, p95 = c["ph"]["p5"], c["ph"]["p50"], c["ph"]["p95"]
    p["ph"] = [r1(p5 - 1.2), r1(p5 - 0.4), r1(p95 + 0.8), r1(p95 + 1.8)]; p["ph_obs"] = (p5, p95); p["ph_med"] = p50
    # R4 classes de sol d'après le pH médian
    p["so"] = {"a": 1, "c": 0.6, "n": 0.9} if p50 <= 5.9 else ({"a": 0.9, "c": 0.9, "n": 1} if p50 <= 6.4 else {"a": 0.8, "c": 1, "n": 1})
    # R5 forêt : part observée / part de base (lift), normalisé au maximum, plancher 0,15
    fs = c["forest_share"]; lift = {k: fs[k] / BASE[k] for k in ("broadleaf", "conifer", "mixed")}; lm = max(lift.values())
    p["fo"] = {"f": max(0.15, round(lift["broadleaf"] / lm, 2)), "r": max(0.15, round(lift["conifer"] / lm, 2)), "m": max(0.15, round(lift["mixed"] / lm, 2))}
    if GRP[nom] == "prairie":   # R5' : espèce de milieu ouvert, le facteur forêt n'a pas de sens propre -> copié du voisin (le milieu est géré par « open »)
        fv = champ(v, "fo"); p["fo"] = {k: float(re.search(r"%s:([0-9.]+)" % k, fv).group(1)) for k in "frm"}
    # R6 copie du voisin : poids sans signification propre
    for k in ("pf", "wc", "ws", "soc", "evo", "open", "sparse", "hu", "ro", "frost"):
        x = champ(v, k)
        if x is not None: p[k] = x if k == "open" else json.loads(re.sub(r"(?<![0-9.])\.([0-9])", r"0.\1", x))   # littéral JS (".12") -> JSON
    p["ro_voisin"] = num(champ(v, "ro")); p["lag_voisin"] = int(num(champ(v, "lag")))
    # R7 température : moyenne 7 j observée [p5, p25, p75, p95] -> [p5-2, p25-1, p75+1, p95+2]
    to = mt["temp_moy_7j"]["obs"]; g = 1 if mt["n_obs"] >= 120 else 2   # R7b : moins de 120 observations -> marges doublées
    p["t"] = [r1(to[0] - 2 * g), r1(to[1] - g), r1(to[3] + g), r1(to[4] + 2 * g)]; p["marge_t"] = g
    # R8 pluie : signal = AUC >= 0,55 et borne basse de l'IC > 0,5 ; délai mesuré retenu si l'IC du pic est étroit (<= 12 j) ; centre de fenêtre de l'appli = lag + 2,5
    b, d = mt["meilleur_global"], mt["delai_estime"]; lo, med, hi = d["pic_ic95_med"]
    signal = b["auc"] >= 0.55 and b["ic95"][0] > 0.5
    p["pluie"] = {"signal": signal, "auc": b["auc"], "ic95": b["ic95"], "largeur_ic_pic": hi - lo, "centre_mesure": d["centre_mesure"]}
    if signal and (hi - lo) <= 12: p["lag"] = max(2, int(round(d["centre_mesure"] - 2.5))); p["lag_source"] = "mesuré"
    else: p["lag"] = p["lag_voisin"]; p["lag_source"] = "hérité du voisin (estimé)"
    if not signal: p["ro"] = 1; p["ro_source"] = "neutre (aucun signal de pluie)"   # facteur pluie saturé dès 1 mm
    # R9 gel : si les observations suivent moins souvent un gel que le témoin (rapport < 0,75, témoin >= 5 %), frost >= 0,6
    g = mt["gel_3j"]["tmin_sous_0"]
    if g["temoin"] >= 0.05 and g["obs"] / g["temoin"] < 0.75: p["frost"] = max(p.get("frost", 1), 0.6)
    return p

def js(nom, p):
    t = T[nom]; g = GRP[nom]
    s = '{n:"%s",grp:"%s"' % (nom, g)
    if nom == "Oreille de Judas": s += ",winter:true"
    if "open" in p: s += ",open:%s" % p["open"]
    if "sparse" in p: s += ",sparse:%s" % fmt(p["sparse"])
    s += ",ph:%s,pf:%s,wc:%s,ws:%s" % (arr(p["ph"]), fmt(p["pf"]), fmt(p["wc"]), fmt(p["ws"]))
    if "soc" in p: s += ",soc:%s" % arr(p["soc"])
    s += ",evp:0,evt:0"
    if "evo" in p: s += ",evo:0"
    sol = "Indifférent : pousse sur le bois" if g == "bois" else ("Sols riches" if nom == "Coprin chevelu" else ("Acide" if p["ph_med"] <= 5.9 else ("Acide à neutre" if p["ph_med"] <= 6.4 else "Neutre à calcaire")))
    s += ',sol:"%s (observations en France : pH %s à %s)"' % (sol, ("%.1f" % p["ph_obs"][0]).replace(".", ","), ("%.1f" % p["ph_obs"][1]).replace(".", ","))
    s += ',det:"%s",du:"%s",lat:"%s",wiki:"%s",hote:"%s",saison:"%s",alt:"%s",id:"%s",ev:0' % (t["det"], t["du"], t["lat"], t["wiki"], t["hote"], t["saison"], p["alt_txt"], t["id"])
    so = p["so"]; fo = p["fo"]
    s += ",so:{a:%s,c:%s,n:%s},fo:{f:%s,r:%s,m:%s},al:%s,t:%s,ro:%s,lag:%s,frost:%s,hu:%s,gb:%s" % (fmt(so["a"]), fmt(so["c"]), fmt(so["n"]), fmt(fo["f"]), fmt(fo["r"]), fmt(fo["m"]),
        arr(p["al"]), arr(p["t"]), fmt(p["ro"]), p["lag"], fmt(p["frost"]), arr(p["hu"]), arr(p["gb"]))
    return s + ',txt:"%s"},' % t["txt"]

if __name__ == "__main__":
    out, lignes = {}, []
    for nom in T:
        p = parametres(nom); out[nom] = p; lignes.append(js(nom, p))
    json.dump(out, open("research/fiches-nouvelles-parametres.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open("research/fiches-nouvelles.js.txt", "w", encoding="utf-8").write("\n".join(lignes) + "\n")
    for nom, p in out.items():
        print("%-20s lag %-2s (%s) ro %-4s al %s t %s pH %s frost %s so %s fo %s" % (nom, p["lag"], p["lag_source"], fmt(p["ro"]), p["al"], p["t"], p["ph"], fmt(p["frost"]), p["so"], p["fo"]))
