#!/usr/bin/env python3
"""Génère les icônes de feuille du SUREAU (feuille composée de 5 folioles dentées) et du BOULEAU (feuille deltoïde à double denture)
au format des icônes de TREE_ICONS (app.js) : un contour rempli dans une grille de 24 x 24 (pied de feuille en (12,22), sommet vers (12,2))
et un tracé de nervures (classe « tw »). Les silhouettes existantes avaient été « générées à partir de profils puis figées » : ce script
refait la même chose pour deux arbres qui n'avaient pas d'icône. Sans réseau.
Usage : python3 tools/icones_arbres.py          -> affiche les deux lignes JavaScript
        python3 tools/icones_arbres.py --selftest"""
import math, re, sys


def n(x):
    s = ("%.1f" % x).rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def chemin(pts):
    return "M" + " L".join("%s,%s" % (n(x), n(y)) for x, y in pts) + "Z"


def bouleau():
    """Feuille deltoïde : base large et arrondie, sommet pointu, bord à dents tournées vers le sommet."""
    wmax, t0, dent, nd = 7.6, 0.30, 0.9, 10

    def w(t):
        if t < t0:
            u = (t0 - t) / t0
            return 0.7 + (wmax - 0.7) * (1 - u ** 2.0)
        u = (t - t0) / (1 - t0)
        return max(0.0, wmax * (1 - u ** 1.25) ** 0.85)

    ts = [(t, 0) for t in (0, 0.05, 0.1, 0.15, 0.2, 0.25)]
    a, b = 0.25, 0.97
    dt = (b - a) / nd
    for k in range(nd):
        t1 = a + k * dt
        ts += [(t1, 0), (t1 + 0.88 * dt, 1)]
    ts += [(b, 0), (1.0, 0)]
    droite = [(12 + w(t) + f * dent * min(1, w(t) / 3), 22 - 20 * t) for t, f in ts]
    gauche = [(24 - x, y) for x, y in reversed(droite[1:])]
    contour = chemin([(12, 22)] + droite[1:] + gauche)
    nerv = "M12,22L12,2.6"
    for tj in (0.22, 0.38, 0.54, 0.70, 0.84):
        te = tj + 0.14
        xe, ye = 0.78 * w(min(te, 0.97)), 22 - 20 * te
        nerv += "M12,%sL%s,%sM12,%sL%s,%s" % (n(22 - 20 * tj), n(12 + xe), n(ye), n(22 - 20 * tj), n(12 - xe), n(ye))
    return contour, nerv


def foliole(bx, by, ang, L, W, nd=6, dent=0.42):
    """Foliole ovale-lancéolée dentée : base en (bx,by), orientée de `ang` degrés par rapport à la verticale (positif = vers la droite)."""
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)
    vx, vy = -uy, ux
    us = [(u, 0) for u in (0.0, 0.06, 0.12)]
    d0, d1 = 0.14, 0.94
    dd = (d1 - d0) / nd
    for k in range(nd):
        u1 = d0 + k * dd
        us += [(u1, 0), (u1 + 0.85 * dd, 1)]
    us += [(d1, 0), (1.0, 0)]

    def w(u):
        return W * math.sin(math.pi * u ** 0.78) ** 0.85 if 0 < u < 1 else 0.0

    cote = lambda s: [(bx + ux * L * u + s * vx * (w(u) + f * dent), by + uy * L * u + s * vy * (w(u) + f * dent)) for u, f in us]
    d, g = cote(1), cote(-1)
    pts = d + list(reversed(g[1:]))
    veine = "M%s,%sL%s,%s" % (n(bx), n(by), n(bx + ux * L * 0.9), n(by + uy * L * 0.9))
    return pts, veine


def sureau():
    """Feuille composée imparipennée : rachis, foliole terminale et deux paires de folioles latérales bien séparées."""
    contours = ["M11.5,22 L12.5,22 L12.3,9.5 L11.7,9.5Z"]
    veines = ["M12,22L12,9.8"]
    for bx, by, ang, L, W in [(12, 9.4, 0, 8.0, 2.4), (12, 13.6, 66, 6.8, 2.0), (12, 13.6, -66, 6.8, 2.0), (12, 18.2, 72, 6.2, 1.9), (12, 18.2, -72, 6.2, 1.9)]:
        pts, v = foliole(bx, by, ang, L, W)
        contours.append(chemin(pts)); veines.append(v)
    return "".join(contours), "".join(veines)


def js(cle, nom, contour, nerv):
    return '  %s:{t:"%s",c:"f",s:\'<path d="%s"/><path class="tw" d="%s"/>\'},' % (cle, nom, contour, nerv)


def coords(d):
    return [(float(a), float(b)) for a, b in re.findall(r"(-?[0-9.]+),(-?[0-9.]+)", d)]


def selftest():
    for nom, (c, v) in (("bouleau", bouleau()), ("sureau", sureau())):
        pts = coords(c) + coords(v)
        assert pts and all(0.2 <= x <= 23.8 and 0.2 <= y <= 23.8 for x, y in pts), (nom, [p for p in pts if not (0.2 <= p[0] <= 23.8 and 0.2 <= p[1] <= 23.8)][:3])
        assert c.endswith("Z") and v.startswith("M12,22")
    cb, _ = bouleau()
    xs = [x for x, _ in coords(cb)]; ys = [y for _, y in coords(cb)]
    assert cb.count("M") == 1 and max(xs) - min(xs) >= 12 and max(ys) - min(ys) >= 18, "bouleau : une seule feuille, large et haute"
    assert abs((max(xs) + min(xs)) / 2 - 12) < 0.3, "bouleau : symétrique par rapport à l'axe"
    cs, vs = sureau()
    xs = [x for x, _ in coords(cs)]; ys = [y for _, y in coords(cs)]
    assert cs.count("M") == 6, "sureau : rachis + 5 folioles"
    assert max(xs) - min(xs) >= 12 and max(ys) - min(ys) >= 18, "sureau : feuille composée large et haute"
    assert abs((max(xs) + min(xs)) / 2 - 12) < 0.3, "sureau : symétrique"
    assert cb != cs and js("x", "X", cb, "M")[:6] == "  x:{t"
    print("auto-test : ok")


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest(); sys.exit(0)
    print(js("sureau", "Sureau", *sureau()))
    print(js("bouleau", "Bouleau", *bouleau()))
