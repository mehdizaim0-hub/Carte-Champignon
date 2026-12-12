'use strict';
// Charge le VRAI score() d'app.js (navigateur simulé jsdom, comme tests/page.test.js) et l'appelle sur un terrain NEUTRE :
// sol, forêt, altitude et saison valent 1, il ne reste que la logique météo (pluie décalée, température, gel, amplitude).
// Variante « pluie » : pas d'humidité du sol (le cache historique n'en contient pas).
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// Zone d'habitat d'un point d'observation, reconstruite comme l'appli (app.js : décodage de forets.json et urbain.json, bloc de sol) à partir
// des attributs calculés par tools/habitat_attributs.py. f/F feuillus, r/R résineux, autre mixte ; minuscule = bois épars ; # agglomération ; p prairie.
function zoneDepuis(a) {
  const ch = a.forest;
  let c = (ch == null || ch === '.') ? 0 : (ch === 'f' || ch === 'F') ? 1 : (ch === 'r' || ch === 'R') ? 2 : 3;
  if (c && ch === ch.toLowerCase()) c += 3;
  const urb = a.urb === '#';
  if (urb) c = 0; else if (a.urb === 'p' && c === 0) c = 7;
  const t = c > 3 ? c - 3 : c;
  const z = { i: -1, lat: 46, lon: 2, alt: a.alt, mi: 0, urb: false, nf: (c === 0 || c === 7), sparse: c > 3 && c < 7, open: c === 7 ? 'prairie' : 'autre',
    sol: { ph: a.ph, sand: a.sand, clay: a.clay, soc: a.soc }, so: a.ph == null ? 'n' : (a.ph < 5.5 ? 'a' : a.ph > 6.8 ? 'c' : 'n'),
    L: { p: Array(46).fill(0), t: Array(46).fill(12), tn: Array(46).fill(6), off: 45 } };
  if (c && c < 7) z.fo = t === 1 ? 'f' : t === 2 ? 'r' : 'm';
  if (urb) z.anth = 'ville';
  return z;
}

async function loadModel() {
  const html = read('index.html')
    .replace(/<script src="https:\/\/unpkg.com\/leaflet[^>]*><\/script>/, '')
    .replace(/<link[^>]*(unpkg|fonts)[^>]*>/g, '');
  const vc = new VirtualConsole();                       // l'initialisation de la page (réseau absent) peut se plaindre : sans importance ici
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://mehdizaim0-hub.github.io/Carte-Champignon/', virtualConsole: vc });
  const w = dom.window;
  Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 1000 } });
  Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return 700 } });
  const ctx2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true } });
  w.HTMLCanvasElement.prototype.getContext = function () { return ctx2d() };
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,AAAA';
  w.matchMedia = q => ({ matches: false, media: q, addListener() {}, addEventListener() {} });
  w.requestAnimationFrame = cb => setTimeout(cb, 0);
  w.Element.prototype.scrollTo = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  w.fetch = () => new Promise(() => {});                 // jamais de réponse : l'initialisation asynchrone de la page reste inerte (rien ne s'exécute après close())
  w.eval(read('node_modules/leaflet/dist/leaflet.js'));
  try { w.eval(read('species.js') + '\n' + read('app.js') + '\n;window.__sp=SP;window.__score=score;') } catch (e) { /* l'initialisation peut échouer sans réseau ; seul compte l'accès à __score */ }
  if (typeof w.__score !== 'function' || !w.__sp) throw new Error('benchmark_model : score() introuvable après le chargement de la page (copier le serveur factice de tests/page.test.js)');

  const SP = w.__sp;
  return {
    names: SP.map(s => s.n),
    run(spName, { p, t, tn }) {
      const sp = SP.find(s => s.n === spName);
      if (!sp) throw new Error('espèce inconnue : ' + spName);
      const spN = Object.assign({}, sp, { so: { n: 1 }, fo: { n: 1 }, al: [0, 0, 9999, 9999], gb: Array(12).fill(1) });
      const z = { i: -1, lat: 46, lon: 2, alt: 0, so: 'n', fo: 'n', mi: 0, nf: false, L: { p, t, tn, off: p.length - 1 } };
      const r = w.__score(spN, z, 0);
      return { M: r.M, R: r.w.R, tf: r.tf, rf: r.rf, fr: r.fr, amp: r.amp, sc: r.sc, sf: r.sf, so: r.so, fo: r.fo, al: r.al };
    },
    // Saison telle que l'appli la calcule (poids mensuels réels, après son réglage de démarrage), pour la date du jour + d jours.
    sfApp(spName, d) {
      const sp = SP.find(s => s.n === spName), flat = { p: Array(46).fill(0), t: Array(46).fill(12), tn: Array(46).fill(6) };
      const spN = Object.assign({}, sp, { so: { n: 1 }, fo: { n: 1 }, al: [0, 0, 9999, 9999] });
      return w.__score(spN, { i: -1, lat: 46, lon: 2, alt: 0, so: 'n', fo: 'n', mi: 0, nf: false, L: Object.assign({ off: 45 }, flat) }, d).sf;
    },
    // Habitat d'un point avec le vrai score() : Ha (sol x altitude) x forêt^0,7, nul en agglomération. `over` remplace des paramètres de l'espèce (validation croisée).
    habitat(spName, attrs, over) {
      const sp0 = SP.find(s => s.n === spName), sp = over ? Object.assign({}, sp0, over) : sp0, z = zoneDepuis(attrs), r = w.__score(sp, z, 0);
      return { H: z.anth ? 0 : r.Ha * Math.pow(r.fo, 0.7), Ha: r.Ha, fo: r.fo, al: r.al, so: r.sfx ? r.sfx.f : r.so };
    },
    espece(spName) { const sp = SP.find(s => s.n === spName); return { gb: sp.gb.slice(), winter: !!sp.winter, fo: Object.assign({}, sp.fo) }; },
    close() { w.close() },
  };
}

module.exports = { loadModel, zoneDepuis };
