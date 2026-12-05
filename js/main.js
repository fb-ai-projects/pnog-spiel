import * as THREE from 'three';
import { EINSTELLUNGEN as E, EILMELDUNGEN, HINDERNISSE, SPRUECHE, BOSS, TYPEN } from './daten.js';

const $ = (id) => document.getElementById(id);
const mitglied = new URLSearchParams(location.search).has(E.mitgliedParameter);
// ?ad: Version für Anzeigen, nur ein Handlungsaufruf (kein Weiterschicken)
const werbung = new URLSearchParams(location.search).has('ad');
const wenigBewegung = matchMedia('(prefers-reduced-motion: reduce)').matches;
const zufall = (a, b) => a + Math.random() * (b - a);
const eins = (liste) => liste[Math.floor(Math.random() * liste.length)];
const SPUREN = [-2.2, 0, 2.2];
const SPAWN_Z = -115;
try { await document.fonts.load('700 40px Fredoka'); } catch (e) { /* Systemschrift reicht */ }

// ---------- Grundgerüst ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('welt'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const szene = new THREE.Scene();
const HIMMEL = new THREE.Color('#9fd3f0');
szene.background = HIMMEL.clone();
szene.fog = new THREE.Fog(HIMMEL.clone(), 45, 125);
const kamera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
const kameraBasis = new THREE.Vector3();

szene.add(new THREE.HemisphereLight('#ffffff', '#6b8f45', 1.7));
const sonne = new THREE.DirectionalLight('#fff4dd', 1.5);
sonne.position.set(6, 12, 5);
szene.add(sonne);

function groesse() {
  const w = innerWidth, h = innerHeight, verh = w / h;
  renderer.setSize(w, h, false);
  kamera.aspect = verh;
  kamera.fov = verh < 0.8 ? 74 : 58;
  kameraBasis.set(0, verh < 0.8 ? 7.2 : 6, verh < 0.8 ? 11.5 : 9);
  kamera.position.copy(kameraBasis);
  kamera.lookAt(0, 1, -14);
  kamera.updateProjectionMatrix();
}
addEventListener('resize', groesse);
groesse();

// ---------- Material, Formen, Schilder ----------
const matCache = new Map();
const mat = (farbe, extra = {}) => {
  const k = farbe + JSON.stringify(extra);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color: farbe, flatShading: true, ...extra }));
  return matCache.get(k);
};
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  dach: new THREE.ConeGeometry(0.75, 1, 4, 1).rotateY(Math.PI / 4),
  rad: new THREE.CylinderGeometry(0.38, 0.38, 0.3, 12).rotateZ(Math.PI / 2),
  krone: new THREE.IcosahedronGeometry(1, 0),
  stamm: new THREE.CylinderGeometry(0.15, 0.2, 1, 6),
  kopf: new THREE.SphereGeometry(0.28, 12, 10),
  koerper: new THREE.CapsuleGeometry(0.28, 0.6, 4, 8),
  ring: new THREE.TorusGeometry(0.95, 0.12, 6, 24).rotateX(Math.PI / 2),
  kegel: new THREE.ConeGeometry(0.28, 0.8, 8),
  tasse: new THREE.CylinderGeometry(0.32, 0.26, 0.5, 12),
  kuchen: new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16),
  muenze: new THREE.CylinderGeometry(0.6, 0.6, 0.16, 20).rotateX(Math.PI / 2),
  ebene: new THREE.PlaneGeometry(1, 1),
};

const schildCache = new Map();
function schild(text, { bg = '#fffaf0', fg = '#14213d', w = 256, h = 128, schrift = 44, rand = '#14213d' } = {}) {
  const k = [text, bg, fg, w, h, schrift].join('|');
  if (schildCache.has(k)) return schildCache.get(k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (rand) { x.strokeStyle = rand; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const zeilen = text.split('\n');
  // Schrift verkleinern, bis die längste Zeile und alle Zeilen hineinpassen
  do {
    x.font = `700 ${schrift}px Fredoka, system-ui, sans-serif`;
    const breit = Math.max(...zeilen.map((z) => x.measureText(z).width));
    if (breit <= w - 34 && zeilen.length * schrift * 1.1 <= h - 24) break;
    schrift -= 2;
  } while (schrift > 12);
  zeilen.forEach((z, i) => x.fillText(z, w / 2, h / 2 + (i - (zeilen.length - 1) / 2) * schrift * 1.1));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
  schildCache.set(k, m);
  return m;
}
function tafel(text, b, h, opt) {
  const m = new THREE.Mesh(G.ebene, schild(text, opt));
  m.scale.set(b, h, 1);
  return m;
}
function teil(geo, farbe, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(farbe));
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  return m;
}

// ---------- Straße und Boden ----------
const boden = teil(G.box, '#8cc66a', 300, 0.1, 500, 0, -0.06, -150);
szene.add(boden);
const strassenBild = (() => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#5b6170'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#ffffff';
  x.fillRect(6, 0, 8, 256); x.fillRect(242, 0, 8, 256);
  [256 * (2.9 / 8), 256 * (5.1 / 8)].forEach((px) => x.fillRect(px - 3, 20, 6, 110));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 50);
  return t;
})();
const strasse = new THREE.Mesh(new THREE.PlaneGeometry(8, 400), new THREE.MeshLambertMaterial({ map: strassenBild }));
strasse.rotation.x = -Math.PI / 2;
strasse.position.set(0, 0.01, -150);
szene.add(strasse);
for (const s of [-1, 1]) szene.add(teil(G.box, '#d9d2c3', 2.2, 0.2, 500, s * 5.1, 0.05, -150));

// ---------- Bausteine der Welt ----------
const HAUSFARBEN = ['#f4a261', '#e9c46a', '#a8dadc', '#f6bd60', '#cdb4db', '#ffcad4', '#b5e48c', '#ffd6a5'];
const DACHFARBEN = ['#9d0208', '#6a4c93', '#3d405b', '#bc4749'];
function haus(seite) {
  const g = new THREE.Group();
  const b = zufall(4, 5.5), h = zufall(2.6, 4.2);
  g.add(teil(G.box, eins(HAUSFARBEN), b, h, 5, 0, h / 2, 0));
  g.add(teil(G.dach, eins(DACHFARBEN), b * 1.45, 1.8, 7, 0, h + 0.9, 0));
  const tuerX = -seite * (b / 2 + 0.01);
  const tuer = teil(G.box, '#6d4c41', 0.05, 1.6, 1, tuerX, 0.8, 0);
  g.add(tuer);
  for (const dz of [-1.5, 1.5]) g.add(teil(G.box, '#e0fbfc', 0.05, 0.8, 0.9, tuerX, h * 0.6, dz));
  g.position.x = seite * zufall(8.6, 9.6);
  return g;
}
function baum(seite) {
  const g = new THREE.Group();
  const h = zufall(1.2, 2);
  g.add(teil(G.stamm, '#7f5539', 1, h, 1, 0, h / 2, 0));
  g.add(teil(G.krone, eins(['#52b788', '#40916c', '#74c69d']), 1.3, 1.5, 1.3, 0, h + 0.9, 0));
  g.position.x = seite * zufall(6.6, 7.2);
  return g;
}
function klientFigur() {
  const g = new THREE.Group();
  const farbe = eins(['#e76f51', '#2a9d8f', '#8e7dbe', '#f28482', '#457b9d']);
  g.add(teil(G.koerper, farbe, 1, 1, 1, 0, 0.6, 0));
  g.add(teil(G.kopf, '#f1c27d', 1, 1, 1, 0, 1.45, 0));
  g.add(teil(G.box, '#dddddd', 0.62, 0.18, 0.62, 0, 1.72, 0)); // graue Haare
  const arm = new THREE.Group();
  arm.add(teil(G.box, farbe, 0.16, 0.7, 0.16, 0, 0.35, 0));
  arm.position.set(0.32, 1.05, 0);
  g.add(arm);
  g.userData.arm = arm;
  return g;
}
function pflegeauto(farbe = '#ffffff', streifen = '#0f7a3d', aufschrift = 'PFLEGEDIENST') {
  const g = new THREE.Group();
  g.add(teil(G.box, farbe, 1.7, 0.9, 3.4, 0, 0.75, 0));
  g.add(teil(G.box, farbe, 1.5, 0.75, 1.9, 0, 1.55, 0.25));
  g.add(teil(G.box, '#8ecae6', 1.52, 0.5, 0.05, 0, 1.6, -0.72));
  g.add(teil(G.box, streifen, 1.72, 0.22, 3.42, 0, 0.85, 0));
  for (const [x, z] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1], [0.85, -1.1]]) g.add(teil(G.rad, '#222222', 1, 1, 1, x, 0.38, z));
  const heck = tafel(aufschrift, 1.4, 0.42, { bg: farbe, fg: streifen, w: 512, h: 150, schrift: 74, rand: null });
  heck.position.set(0, 1.25, 1.71);
  g.add(heck);
  for (const x of [-0.6, 0.6]) g.add(teil(G.box, '#d62828', 0.3, 0.16, 0.05, x, 0.9, 1.71));
  return g;
}

// Schwebendes Plus über Klienten
const plusMat = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2ecc71'; x.strokeStyle = '#14213d'; x.lineWidth = 9;
  x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#ffffff'; x.fillRect(54, 30, 20, 68); x.fillRect(30, 54, 68, 20);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: tx, depthTest: false });
})();

// Hindernisse
function mdBus(text) {
  const g = new THREE.Group();
  g.add(teil(G.box, '#f1f1f1', 1.9, 2.0, 3.8, 0, 1.25, 0));
  g.add(teil(G.box, '#1d3557', 1.92, 0.3, 3.82, 0, 1.0, 0));
  for (const [x, z] of [[-0.9, 1.2], [0.9, 1.2], [-0.9, -1.2], [0.9, -1.2]]) g.add(teil(G.rad, '#222222', 1, 1, 1, x, 0.38, z));
  const t = tafel(text, 1.8, 1.4, { bg: '#ffffff', fg: '#1d3557', w: 320, h: 250, schrift: 64 });
  t.position.set(0, 1.55, 1.91);
  g.add(t);
  return g;
}
function schranke(text) {
  const g = new THREE.Group();
  for (const x of [-0.95, 0.95]) g.add(teil(G.box, '#444444', 0.15, 1.3, 0.15, x, 0.65, 0));
  const balken = tafel('', 2.1, 0.28, { bg: '#d62828', rand: '#ffffff' });
  balken.position.set(0, 1.05, 0);
  g.add(balken);
  const t = tafel(text, 2.1, 1.25, { bg: '#ffd60a', fg: '#14213d', w: 360, h: 215, schrift: 58 });
  t.position.set(0, 1.95, 0.02);
  g.add(t);
  return g;
}
function baustelle(text = 'NEUES\nFORMULAR') {
  const g = new THREE.Group();
  for (const x of [-0.75, 0, 0.75]) g.add(teil(G.kegel, '#f77f00', 1, 1, 1, x, 0.4, 0.3));
  const t = tafel(text, 2.1, 1.2, { bg: '#ffffff', fg: '#c1121f', w: 360, h: 205, schrift: 56, rand: '#c1121f' });
  t.position.set(0, 1.55, 0);
  g.add(t);
  g.add(teil(G.box, '#555555', 0.1, 1.0, 0.1, 0, 0.5, -0.05));
  return g;
}
function blitzer(text) {
  const g = new THREE.Group();
  g.add(teil(G.box, '#c9c9c9', 1.4, 1.1, 1.8, 0, 0.75, 0));
  g.add(teil(G.box, '#222222', 0.6, 0.4, 0.2, 0, 1.1, 0.95));
  const t = tafel(text, 1.9, 1.1, { bg: '#ffffff', fg: '#14213d', w: 340, h: 200, schrift: 60 });
  t.position.set(0, 2.0, 0.6);
  g.add(t);
  return g;
}
function sperre() { return baustelle('GESPERRT\nwird nachgebessert'); }

// Einsammeln
function kaffee() {
  const g = new THREE.Group();
  g.add(teil(G.tasse, '#ffffff', 1, 1, 1));
  g.add(teil(G.box, '#6f4518', 0.5, 0.05, 0.5, 0, 0.24, 0));
  return g;
}
function kuchen() {
  const g = new THREE.Group();
  g.add(teil(G.kuchen, '#f4d58d', 1, 1, 1));
  g.add(teil(G.kuchen, '#ff8fab', 1.02, 0.25, 1.02, 0, 0.2, 0));
  return g;
}
function jokerMuenze() {
  const g = new THREE.Group();
  g.add(teil(G.muenze, '#0f7a3d', 1, 1, 1));
  for (const s of [1, -1]) {
    const t = tafel('KREIS', 0.95, 0.42, { bg: '#0f7a3d', fg: '#ffffff', w: 256, h: 110, schrift: 70, rand: null });
    t.position.z = s * 0.09;
    g.add(t);
  }
  return g;
}

// ---------- Endgegner ----------
function malMinister() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const x = c.getContext('2d');
  x.lineWidth = 6; x.strokeStyle = '#14213d';
  // Anzug
  x.fillStyle = '#1d3557';
  x.beginPath(); x.moveTo(40, 320); x.quadraticCurveTo(50, 180, 128, 175); x.quadraticCurveTo(206, 180, 216, 320); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(108, 180); x.lineTo(128, 250); x.lineTo(148, 180); x.closePath(); x.fill();
  x.fillStyle = '#c1121f'; x.beginPath(); x.moveTo(122, 188); x.lineTo(134, 188); x.lineTo(138, 245); x.lineTo(128, 258); x.lineTo(118, 245); x.closePath(); x.fill();
  // Kopf
  x.fillStyle = '#f5c99b'; x.beginPath(); x.ellipse(128, 105, 62, 72, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#8d99ae'; x.beginPath(); x.ellipse(70, 85, 14, 30, -0.2, 0, Math.PI * 2); x.ellipse(186, 85, 14, 30, 0.2, 0, Math.PI * 2); x.fill();
  // Brille
  x.fillStyle = '#ffffff';
  for (const bx of [102, 154]) { x.beginPath(); x.arc(bx, 95, 20, 0, Math.PI * 2); x.fill(); x.stroke(); }
  x.beginPath(); x.moveTo(122, 95); x.lineTo(134, 95); x.stroke();
  x.fillStyle = '#14213d';
  for (const bx of [106, 150]) { x.beginPath(); x.arc(bx, 98, 7, 0, Math.PI * 2); x.fill(); }
  // Brauen und Mund
  x.beginPath(); x.moveTo(82, 64); x.lineTo(120, 74); x.moveTo(174, 64); x.lineTo(136, 74); x.stroke();
  x.fillStyle = '#7b2c2c'; x.beginPath(); x.ellipse(128, 145, 26, 18, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  // Megafon
  x.fillStyle = '#adb5bd'; x.beginPath(); x.moveTo(170, 150); x.lineTo(245, 115); x.lineTo(245, 190); x.closePath(); x.fill(); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide });
}
function malGesicht() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#fbfbf5'; x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#c9ccd4';
  for (let y = 30; y < 512; y += 22) x.fillRect(30, y, 300 + Math.random() * 150, 7);
  x.fillStyle = '#c9ccd4'; x.font = '700 60px Fredoka, sans-serif';
  x.fillText('§', 30, 470); x.fillText('§', 440, 120);
  x.lineWidth = 12; x.strokeStyle = '#14213d'; x.fillStyle = '#ffffff';
  for (const ax of [170, 342]) { x.beginPath(); x.arc(ax, 230, 58, 0, Math.PI * 2); x.fill(); x.stroke(); }
  x.fillStyle = '#14213d';
  for (const ax of [185, 327]) { x.beginPath(); x.arc(ax, 245, 24, 0, Math.PI * 2); x.fill(); }
  x.beginPath(); x.moveTo(100, 140); x.lineTo(230, 185); x.moveTo(412, 140); x.lineTo(282, 185); x.stroke();
  x.fillStyle = '#7b2c2c'; x.beginPath(); x.moveTo(150, 360); x.quadraticCurveTo(256, 300, 362, 360); x.quadraticCurveTo(256, 450, 150, 360); x.fill(); x.stroke();
  x.save(); x.translate(256, 80); x.rotate(-0.08);
  x.strokeStyle = '#c1121f'; x.lineWidth = 10; x.strokeRect(-150, -48, 300, 96);
  x.fillStyle = '#c1121f'; x.font = '700 78px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('PNOG', 0, 4); x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t });
}
const boss = new THREE.Group();
const bossKoerper = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const blatt = teil(G.box, i % 2 ? '#ffffff' : '#f1f0e8', 9 - i * 0.3, 1.25, 3.2, zufall(-0.3, 0.3), 0.62 + i * 1.25, 0);
  blatt.rotation.y = zufall(-0.03, 0.03);
  bossKoerper.add(blatt);
}
const gesicht = new THREE.Mesh(G.ebene, malGesicht());
gesicht.scale.set(7, 7, 1);
gesicht.position.set(0, 4.4, 2.0);
bossKoerper.add(gesicht);
const pult = teil(G.box, '#6d4c41', 2.2, 1.4, 1.2, 0, 9.4, 0.5);
bossKoerper.add(pult);
const minister = new THREE.Mesh(G.ebene, malMinister());
minister.scale.set(3.2, 4, 1);
minister.position.set(0, 11.0, 0.2);
bossKoerper.add(minister);
const zettel = tafel(BOSS.besiegt.replace(' zum ', '\nzum '), 5, 2.6, { bg: '#ffffff', fg: '#14213d', w: 512, h: 260, schrift: 46 });
zettel.position.set(0, 2.2, 0);
zettel.visible = false;
boss.add(bossKoerper, zettel);
boss.visible = false;
szene.add(boss);

// ---------- Spielzustand ----------
const auto = pflegeauto();
szene.add(auto);
let modus = 'leerlauf';           // leerlauf | fahrt | pause | boss | sieg | ende
let dinge = [];                   // alles, was auf der Straße rollt
let konvoi = [];
let s = {};                       // Werte der aktuellen Fahrt
let rest = {};                    // Zeitgeber

function neueWerte() {
  s = { tagZeit: 0, nerven: 100, klienten: 0, euro: 0, treffer: 0, joker: 0, jokerBenutzt: 0, verspaetung: 0,
    spur: 1, strecke: 0, naechsteReihe: 25, naechsteDeko: 0, naechsterJoker: 18, gestrichen: 0,
    meldungen: new Set(), baustellenExtra: 0, sperrSpur: -1, gewonnen: false };
  rest = { brems: 0, unverwundbar: 0, tempo: 0, nebel: 0, sperre: 0, ticker: 0, wackeln: 0, bossZeit: 0, hinweis: 4, zeitlupe: 0, sieg: 0, phase: -1, wurf: 0, ohneJoker: 0 };
}
neueWerte();

function entferne(d) { szene.remove(d.mesh); }
function leeren() {
  dinge.forEach(entferne); dinge = [];
  konvoi.forEach((k) => szene.remove(k)); konvoi = [];
}
function setze(art, mesh, x, z, extra = {}) {
  mesh.position.set(x, mesh.position.y, z);
  szene.add(mesh);
  const d = { art, mesh, x, z, erledigt: false, ...extra };
  dinge.push(d);
  return d;
}
function dekoBei(z) {
  for (const seite of [-1, 1]) {
    const m = Math.random() < 0.72 ? haus(seite) : baum(seite);
    m.position.z = z;
    szene.add(m);
    dinge.push({ art: 'deko', mesh: m, z, erledigt: true });
  }
}
for (let z = 12; z > SPAWN_Z; z -= 10) dekoBei(z);

// ---------- Ton (standardmäßig aus) ----------
let ton = false, audio = null;
function piep(freq, dauer = 0.12, typ = 'sine', lautst = 0.08) {
  if (!ton) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = typ; o.frequency.value = freq;
  g.gain.setValueAtTime(lautst, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dauer);
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + dauer);
}
const klang = {
  gut: () => { piep(660); setTimeout(() => piep(990), 80); },
  schlecht: () => piep(140, 0.25, 'square', 0.06),
  eil: () => { piep(880, 0.1, 'triangle'); setTimeout(() => piep(880, 0.1, 'triangle'), 160); setTimeout(() => piep(660, 0.2, 'triangle'), 320); },
  joker: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => piep(f, 0.12, 'triangle'), i * 90)),
};
$('ton').addEventListener('click', () => {
  ton = !ton;
  $('ton').textContent = ton ? 'Ton an' : 'Ton aus';
  $('ton').setAttribute('aria-pressed', String(ton));
  $('ton').setAttribute('aria-label', ton ? 'Ton ausschalten' : 'Ton einschalten');
  if (ton) klang.gut();
});

// ---------- Anzeige ----------
let toastZeit = 0;
function toast(text, art = '') {
  const t = $('toast');
  t.textContent = text;
  t.className = 'da ' + art;
  toastZeit = 1.6;
}
function pop(text) {
  const p = $('pop');
  p.textContent = text;
  p.className = text.startsWith('+') ? 'gut' : '';
  void p.offsetWidth;
  p.classList.add('da');
  popZeit = 0.7;
}
let popZeit = 0;
function uhrText(min) {
  const m = Math.round(min);
  return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
function uhrMinuten() {
  const tag = Math.min(s.tagZeit / E.tagDauerSek, 1) * (E.tagEnde - E.tagStart);
  return E.tagStart + tag + s.verspaetung + rest.bossZeit * 4;
}
function anzeigen() {
  $('uhr').textContent = uhrText(uhrMinuten());
  $('klienten').textContent = s.klienten;
  const anteil = modus === 'fahrt' ? Math.min(1, s.tagZeit / E.tagDauerSek) * 90 : 90 + Math.min(10, rest.bossZeit / 2);
  $('weg').style.width = anteil + '%';
  $('wegAuto').style.left = anteil + '%';
  $('wegMeter').setAttribute('aria-valuenow', String(Math.round(anteil)));
  const n = Math.max(0, s.nerven);
  $('nerven').style.width = n + '%';
  $('nerven').style.background = n > 50 ? '#2ecc71' : n > 25 ? '#ffb703' : '#e63946';
  $('nervenMeter').setAttribute('aria-valuenow', String(Math.round(n)));
  $('jokerZahl').textContent = s.joker;
  $('joker').disabled = s.joker < 1;
}
function nerven(d) { s.nerven = Math.min(100, s.nerven + d); }
function eilmeldung(text) {
  $('tickerText').textContent = text;
  if (modus === 'fahrt') rest.zeitlupe = 2.6;
  $('ticker').hidden = false;
  $('ticker').classList.toggle('unten', modus === 'boss' || modus === 'sieg');
  rest.ticker = 4.5;
  klang.eil();
}
function wackeln(st = 0.35) { if (!wenigBewegung) rest.wackeln = st; }

// ---------- Steuerung ----------
function spurWechsel(r) {
  if (modus !== 'fahrt' && modus !== 'boss') return;
  s.spur = Math.max(0, Math.min(2, s.spur + r));
  rest.hinweis = 0;
}
let druck = null;
const canvas = $('welt');
canvas.addEventListener('pointerdown', (e) => { druck = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!druck) return;
  const dx = e.clientX - druck.x, dy = e.clientY - druck.y;
  druck = null;
  if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) spurWechsel(Math.sign(dx));
  else if (Math.abs(dx) < 15 && Math.abs(dy) < 15) spurWechsel(e.clientX < innerWidth / 2 ? -1 : 1);
});
addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'a', 'A'].includes(e.key)) spurWechsel(-1);
  if (['ArrowRight', 'd', 'D'].includes(e.key)) spurWechsel(1);
  if ([' ', 'j', 'J'].includes(e.key) && (modus === 'fahrt' || modus === 'boss')) { e.preventDefault(); jokerEinsetzen(); }
});
$('joker').addEventListener('click', jokerEinsetzen);
document.addEventListener('visibilitychange', () => { if (document.hidden) letzteZeit = null; });

// ---------- Kreis-Joker ----------
function jokerEinsetzen() {
  if (s.joker < 1 || (modus !== 'fahrt' && modus !== 'boss')) return;
  s.joker--; s.jokerBenutzt++;
  rest.unverwundbar = 5;
  klang.joker();
  toast('Der Kreis kommt! Konvoi!', 'gut');
  [0, 1, 2, 1].forEach((sp, i) => {
    const k = pflegeauto('#0f7a3d', '#ffffff', 'KREIS');
    k.position.set(SPUREN[sp], 0, 7 + i * 4);
    k.userData.spur = sp;
    szene.add(k);
    konvoi.push(k);
  });
  $('joker').classList.remove('ruft');
  if (modus === 'boss' && rest.phase >= 3) rest.konvoiZumBoss = true;
}
function wegschleudern(d) {
  d.erledigt = true;
  d.flug = { vx: zufall(-8, 8), vy: zufall(7, 11), vz: -6, dreh: zufall(-6, 6), t: 0 };
}

// ---------- Reihen erzeugen ----------
function neueReihe() {
  const belegt = [false, false, false];
  const schwer = Math.min(1, s.tagZeit / E.tagDauerSek);
  if (rest.sperre > 0 && s.sperrSpur >= 0) {
    setze('hindernis', sperre(), SPUREN[s.sperrSpur], SPAWN_Z, { typ: 'baustelle', spruch: 'Gesperrt. Wird nachgebessert.' });
    belegt[s.sperrSpur] = true;
  }
  let anzahl = Math.random() < 0.15 ? 0 : Math.random() < 0.25 + schwer * 0.3 ? 2 : 1;
  if (s.baustellenExtra > 0) { s.baustellenExtra--; anzahl = Math.max(anzahl, 1); }
  const freie = () => [0, 1, 2].filter((i) => !belegt[i]);
  for (let n = 0; n < anzahl && freie().length > 1; n++) {
    const sp = eins(freie());
    belegt[sp] = true;
    const r = Math.random();
    let typ = r < 0.3 ? 'md' : r < 0.6 ? 'schranke' : r < 0.85 ? 'baustelle' : 'blitzer';
    if (s.baustellenExtra > 0) typ = 'baustelle';
    const e = eins(HINDERNISSE[typ]);
    const m = { md: mdBus, schranke, baustelle, blitzer }[typ](e.schild);
    setze('hindernis', m, SPUREN[sp], SPAWN_Z, { typ, spruch: e.spruch });
  }
  // Klient an der Haustür (äußere Spuren)
  const aussen = [0, 2].filter((i) => !belegt[i]);
  if (aussen.length && Math.random() < 0.6) {
    const sp = eins(aussen);
    belegt[sp] = true;
    const ring = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color: '#2ecc71' }));
    ring.position.y = 0.08;
    const figur = klientFigur();
    figur.position.set(sp === 0 ? -4.9 : 4.9, 0, 0);
    figur.rotation.y = sp === 0 ? Math.PI / 2 : -Math.PI / 2;
    const g = new THREE.Group();
    const plus = new THREE.Sprite(plusMat);
    plus.scale.set(1.3, 1.3, 1);
    plus.position.y = 1.9;
    g.add(ring);
    g.add(figur);
    g.add(plus);
    figur.position.x -= SPUREN[sp];
    setze('klient', g, SPUREN[sp], SPAWN_Z, { arm: figur.userData.arm, plus, ring });
  }
  // Einsammeln
  const frei = freie();
  if (frei.length && Math.random() < 0.28) {
    const sp = eins(frei);
    let art = Math.random() < 0.6 ? 'kaffee' : 'kuchen';
    if (s.tagZeit >= s.naechsterJoker && s.joker < 3) { art = 'joker'; s.naechsterJoker = s.tagZeit + zufall(20, 28); }
    const m = { kaffee, kuchen, joker: jokerMuenze }[art]();
    m.position.y = 1.2;
    setze('pickup', m, SPUREN[sp], SPAWN_Z, { typ: art });
  }
}

// ---------- Treffer ----------
function treffen(d) {
  if (d.art === 'klient') {
    d.erledigt = true;
    s.klienten++; s.euro += 45;
    d.ring.visible = false; d.plus.visible = false;
    pop('+1 Klient'); klang.gut();
    return;
  }
  if (d.art === 'pickup') {
    d.erledigt = true; d.mesh.visible = false;
    if (d.typ === 'kaffee') { nerven(10); pop('+ Nerven'); }
    if (d.typ === 'kuchen') { nerven(15); pop('+ Nerven'); }
    if (d.typ === 'joker') { s.joker = Math.min(3, s.joker + 1); toast(SPRUECHE.joker, 'gut'); }
    klang.gut();
    return;
  }
  // Hindernis oder Wurfgeschoss
  if (rest.unverwundbar > 0) { wegschleudern(d); klang.gut(); return; }
  d.erledigt = true;
  s.treffer++;
  rest.brems = 0.8;
  wackeln();
  klang.schlecht();
  const wirkung = { md: [-15, 0, 20], schranke: [-10, -150, 12], baustelle: [-8, 0, 10], blitzer: [-5, -30, 3], wurf: [-10, -100, 10] }[d.typ];
  nerven(wirkung[0]); s.euro += wirkung[1]; s.verspaetung += wirkung[2];
  toast(d.typ === 'wurf' ? `Gestrichen: ${d.text}!` : d.spruch, 'schlecht');
  wegschleudern(d);
}

// ---------- Eilmeldungen ----------
function meldungWirkung(m) {
  switch (m.wirkung) {
    case 'streichen': nerven(-6); s.gestrichen = 200; s.euro -= 200; break;
    case 'zurueck': nerven(-4); s.euro += s.gestrichen; s.gestrichen = 0; break;
    case 'baustelle': s.baustellenExtra = 4; break;
    case 'nebel': rest.nebel = 9; break;
    case 'spur': rest.sperre = 9; s.sperrSpur = eins([0, 2]); break;
    case 'tempo': rest.tempo = 7; break;
  }
}
// ---------- Endgegner-Ablauf ----------
function bossStart() {
  modus = 'boss';
  rest.bossZeit = 0; rest.phase = -1; rest.wurf = 0; rest.ohneJoker = 0; rest.konvoiZumBoss = false;
  boss.visible = true;
  boss.scale.set(1.5, 1.5, 1.5);
  bossKoerper.visible = true; zettel.visible = false;
  boss.position.set(0, 0, -160);
  dinge.filter((d) => d.art !== 'deko').forEach((d) => { if (d.z < -30) { d.erledigt = true; d.mesh.visible = false; } });
  bossRuf(BOSS.intro, 2);
  eilmeldung('18:00 Uhr. Feierabend in Sicht. Aber da steht noch was im Weg …');
}
let rufZeit = 0;
function bossRuf(text, dauer = 1.8) {
  const r = $('bossRuf');
  r.textContent = text;
  r.classList.remove('da'); void r.offsetWidth; r.classList.add('da');
  rufZeit = dauer;
}
function bossWurf() {
  const sp = Math.floor(Math.random() * 3);
  const text = eins(BOSS.wurf);
  const m = new THREE.Group();
  m.add(teil(G.box, '#ffffff', 1.5, 1.5, 1.5));
  const t = tafel(text, 1.4, 0.7, { bg: '#ffffff', fg: '#c1121f', w: 256, h: 128, schrift: 54, rand: '#c1121f' });
  t.position.z = 0.76;
  m.add(t);
  m.position.y = 9;
  setze('hindernis', m, SPUREN[sp], boss.position.z + 5, { typ: 'wurf', text, wurf: true, flugzeit: 0 });
}
function bossUpdate(dt) {
  rest.bossZeit += dt;
  if (boss.position.z < -44) boss.position.z = Math.min(-44, boss.position.z + 60 * dt);
  bossKoerper.rotation.z = Math.sin(rest.bossZeit * 2) * 0.03;
  minister.position.y = 11.0 + Math.abs(Math.sin(rest.bossZeit * 6)) * 0.3;
  minister.lookAt(kamera.position.x, minister.getWorldPosition(new THREE.Vector3()).y, kamera.position.z);

  const ph = BOSS.phasen.reduce((p, x, i) => (rest.bossZeit >= x.ab ? i : p), -1);
  if (ph !== rest.phase) {
    rest.phase = ph;
    const x = BOSS.phasen[ph];
    bossRuf(x.ruf);
    eilmeldung(x.ticker);
    wackeln(0.5);
    if (ph === 1) { // Kommando zurück: alle Würfe fliegen zurück
      dinge.filter((d) => d.typ === 'wurf' && !d.erledigt).forEach((d) => { d.erledigt = true; d.zurueck = true; });
      nerven(-8);
      pop('Nerven –8');
    }
    if (ph === 2) rest.nebel = 4.5; // kurz genug, dass der Konvoi in Phase 3 sichtbar ist
    if (ph === 3) {
      rest.phasenStart3 = rest.bossZeit;
      if (s.joker < 1) { s.joker = 1; toast('Nachricht aus dem Kreis: „Brauchst du Hilfe?“ Joker +1', 'gut'); }
      $('joker').classList.add('ruft');
    }
  }
  if (ph === 0 || ph === 2) {
    rest.wurf -= dt;
    if (rest.wurf <= 0) { bossWurf(); rest.wurf = ph === 0 ? 0.85 : 0.75; }
  }
  if (ph === 3 && !rest.konvoiZumBoss) {
    rest.ohneJoker += dt;
    if (rest.ohneJoker > 6) { nerven(-3 * dt); if (Math.random() < dt * 0.3) toast('Na los. Drück den Kreis-Joker!', ''); }
  }
  if (rest.konvoiZumBoss && konvoi.some((k) => k.position.z < boss.position.z + 4)) bossBesiegt();
}
function bossBesiegt() {
  rest.konvoiZumBoss = false;
  modus = 'sieg';
  rest.sieg = 0;
  s.gewonnen = true;
  bossRuf('Geschafft!', 2);
  wackeln(0.6);
  klang.joker();
  $('joker').classList.remove('ruft');
  dinge.filter((d) => d.typ === 'wurf').forEach((d) => { d.erledigt = true; d.mesh.visible = false; });
}

// ---------- Hauptschleife ----------
let letzteZeit = null;
function schleife(jetzt) {
  requestAnimationFrame(schleife);
  if (letzteZeit === null) letzteZeit = jetzt;
  const dt = Math.min(0.05, (jetzt - letzteZeit) / 1000);
  letzteZeit = jetzt;
  update(dt);
  renderer.render(szene, kamera);
}

function update(dt) {
  if (modus === 'pause') return;
  const spielt = modus === 'fahrt' || modus === 'boss' || modus === 'sieg';

  // Zeitgeber
  for (const k of ['brems', 'unverwundbar', 'tempo', 'nebel', 'sperre', 'wackeln', 'hinweis', 'zeitlupe']) rest[k] = Math.max(0, rest[k] - dt);
  if (rest.ticker > 0) { rest.ticker -= dt; if (rest.ticker <= 0) $('ticker').hidden = true; }
  if (popZeit > 0) { popZeit -= dt; if (popZeit <= 0) $('pop').classList.remove('da'); }
  if (toastZeit > 0) { toastZeit -= dt; if (toastZeit <= 0) $('toast').classList.remove('da'); }
  if (rufZeit > 0) { rufZeit -= dt; if (rufZeit <= 0) $('bossRuf').classList.remove('da'); }
  $('hinweis').hidden = !(spielt && rest.hinweis > 0);

  // Tempo
  let v = 6;
  if (spielt) {
    v = 15 + Math.min(7, s.tagZeit * 0.12);
    if (rest.tempo > 0) v *= 1.5;
    if (rest.zeitlupe > 0) v *= 0.4;
    if (rest.brems > 0) v *= 0.45;
    if (modus === 'sieg') v *= Math.max(0, 1 - rest.sieg / 1.5);
  }
  s.strecke += v * dt;
  strassenBild.offset.y += (v * dt) / 8;

  // Nebel
  const nebelZiel = rest.nebel > 0 ? [4, 26] : [45, 125];
  szene.fog.near += (nebelZiel[0] - szene.fog.near) * Math.min(1, dt * 2);
  szene.fog.far += (nebelZiel[1] - szene.fog.far) * Math.min(1, dt * 2);

  // Deko nachschieben
  if (s.strecke >= s.naechsteDeko) { dekoBei(SPAWN_Z); s.naechsteDeko = s.strecke + 10; }

  if (modus === 'fahrt') {
    s.tagZeit += dt;
    if (s.strecke >= s.naechsteReihe) {
      neueReihe();
      const schwer = Math.min(1, s.tagZeit / E.tagDauerSek);
      s.naechsteReihe = s.strecke + zufall(15 - schwer * 4, 21 - schwer * 5);
    }
    EILMELDUNGEN.forEach((m, i) => {
      if (!s.meldungen.has(i) && s.tagZeit >= m.bei) { s.meldungen.add(i); eilmeldung(m.text); meldungWirkung(m); }
    });
    if (s.tagZeit > 1 && !s.meldungen.has('krank')) { s.meldungen.add('krank'); toast(SPRUECHE.krank, 'schlecht'); }
    if (s.tagZeit >= E.tagDauerSek) bossStart();
  } else if (modus === 'boss') {
    bossUpdate(dt);
  } else if (modus === 'sieg') {
    rest.sieg += dt;
    const k = Math.max(0.06, 1 - rest.sieg / 1.4);
    bossKoerper.scale.set(k, k, k);
    if (rest.sieg > 1.4 && !zettel.visible) { bossKoerper.visible = false; zettel.visible = true; bossRuf(BOSS.besiegt, 2.5); }
    if (zettel.visible) { zettel.position.x += dt * 2.5; zettel.rotation.y = Math.sin(rest.sieg * 8) * 0.3; }
    if (rest.sieg > 4.2) ende(true);
  }

  if (autopilotAn && (modus === 'fahrt' || modus === 'boss')) autopilot(dt);

  // Auto
  const zielX = SPUREN[s.spur];
  auto.position.x += (zielX - auto.position.x) * Math.min(1, dt * 12);
  auto.rotation.z = (auto.position.x - zielX) * 0.08;
  auto.position.y = spielt ? Math.abs(Math.sin(s.strecke * 0.9)) * 0.04 : 0;

  // Dinge bewegen
  for (const d of dinge) {
    if (d.wurf && !d.zurueck && !d.flug) {
      d.flugzeit += dt;
      d.z += (v + 10) * dt;
      d.mesh.position.y = Math.max(0.8, 9 - d.flugzeit * 9);
      d.mesh.rotation.x += dt * 3;
    } else if (d.zurueck) {
      d.z -= 45 * dt;
      d.mesh.position.y += dt * 4;
      if (d.z < boss.position.z) d.mesh.visible = false;
    } else {
      d.z += v * dt;
    }
    if (d.flug) {
      d.flug.t += dt;
      d.mesh.position.x += d.flug.vx * dt;
      d.mesh.position.y += d.flug.vy * dt;
      d.flug.vy -= 22 * dt;
      d.z += d.flug.vz * dt;
      d.mesh.rotation.x += d.flug.dreh * dt;
      d.mesh.rotation.z += d.flug.dreh * dt;
    }
    d.mesh.position.z = d.z;
    if (d.art === 'pickup' && !d.erledigt) { d.mesh.rotation.y += dt * 2.5; d.mesh.position.y = 1.2 + Math.sin(d.z * 0.5) * 0.15; }
    if (d.arm) d.arm.rotation.z = Math.sin(performance.now() / 150) * 0.6 + 0.6;
    if (d.plus && d.plus.visible) {
      const z = performance.now();
      d.plus.position.y = 1.9 + Math.sin(z / 200) * 0.15;
      d.ring.scale.setScalar(1 + Math.sin(z / 140) * 0.15);
    }

    if (spielt && modus !== 'sieg' && !d.erledigt && d.art !== 'deko') {
      const nah = d.z > -1.8 && d.z < 1.8 && Math.abs(d.x - auto.position.x) < 1.35;
      if (nah) treffen(d);
      else if (d.art === 'klient' && d.z > 2) {
        d.erledigt = true; nerven(-4); s.verspaetung += 5;
        d.plus.visible = false;
        pop('Klient verpasst');
      }
    }
  }
  // Konvoi
  for (const k of konvoi) {
    k.position.z -= (rest.konvoiZumBoss ? 40 : 26) * dt;
    for (const d of dinge) {
      if (d.art === 'hindernis' && !d.erledigt && Math.abs(d.z - k.position.z) < 2 && Math.abs(d.x - k.position.x) < 1.4) { wegschleudern(d); klang.gut(); }
    }
  }
  konvoi = konvoi.filter((k) => { if (k.position.z < -140) { szene.remove(k); return false; } return true; });
  dinge = dinge.filter((d) => {
    const weg = d.z > 16 || (d.flug && d.flug.t > 2.5) || (d.zurueck && d.z < boss.position.z - 5);
    if (weg) entferne(d);
    return !weg;
  });

  // Kamera
  kamera.position.copy(kameraBasis);
  kamera.position.x += auto.position.x * 0.35;
  if (rest.wackeln > 0) {
    kamera.position.x += zufall(-1, 1) * rest.wackeln * 0.6;
    kamera.position.y += zufall(-1, 1) * rest.wackeln * 0.6;
  }
  kamera.lookAt(auto.position.x * 0.35, 1, -14);

  if (spielt) {
    anzeigen();
    if (s.nerven <= 0 && modus !== 'sieg') ende(false);
  }
}

// ---------- Start und Ende ----------
function setzeLinks() {
  for (const n of ['1', '2']) {
    $('impressum' + n).href = E.impressumUrl;
    $('datenschutz' + n).href = E.datenschutzUrl;
  }
}
setzeLinks();

function spielStart() {
  leeren();
  neueWerte();
  for (let z = 12; z > SPAWN_Z; z -= 10) dekoBei(z);
  boss.visible = false;
  szene.fog.near = 45; szene.fog.far = 125;
  auto.position.set(0, 0, 0);
  $('start').hidden = true;
  $('ende').hidden = true;
  $('hud').hidden = false;
  $('joker').hidden = false;
  $('joker').classList.remove('ruft');
  $('ticker').hidden = true;
  modus = 'fahrt';
  letzteZeit = null;
  anzeigen();
}
$('los').addEventListener('click', spielStart);
$('nochmal').addEventListener('click', spielStart);

function ende(gewonnen) {
  if (modus === 'ende') return;
  const wasBoss = modus === 'boss';
  modus = 'ende';
  $('hud').hidden = true;
  $('joker').hidden = true;
  $('hinweis').hidden = true;
  $('ticker').hidden = true;
  const uhr = uhrText(uhrMinuten());
  if (gewonnen) {
    $('endeKopf').textContent = `Feierabend um ${uhr}`;
    $('endeTitel').textContent = 'Du hast das PNOG überlebt.';
    $('endeUnter').textContent = 'Vorläufig. Details folgen.';
  } else {
    $('endeKopf').textContent = `${uhr} Uhr · Feierabend? Heute nicht.`;
    $('endeTitel').textContent = wasBoss ? 'Das PNOG hat gewonnen. Diesmal.' : 'Die Nerven sind alle.';
    $('endeUnter').textContent = wasBoss
      ? 'Allein war es nicht zu schaffen. Mit dem Kreis-Joker wäre der Konvoi gekommen.'
      : 'Du sitzt im Auto und starrst aufs Lenkrad. Wer kennt das nicht?';
  }
  $('eKlienten').textContent = s.klienten;
  $('eEuro').textContent = s.euro.toLocaleString('de-DE') + ' €';
  $('eNerven').textContent = Math.max(0, Math.round(s.nerven));
  const typ = TYPEN.find((t) => t.wenn(s));
  $('eTyp').textContent = typ.titel;
  $('eTypText').textContent = typ.text;

  const spielUrl = location.origin + location.pathname;
  const teilText = gewonnen
    ? `Feierabend um ${uhr}. Ich habe das PNOG überlebt (vorläufig). Mein Typ: ${typ.titel}. Schaffst du es früher? ${spielUrl}`
    : `Ich bin an der Tour gescheitert. Schaffst du das PNOG? ${spielUrl}`;
  const waLink = 'https://wa.me/?text=' + encodeURIComponent(teilText);
  if (mitglied) {
    $('kreisTitel').textContent = 'Du bist schon im Pflegeunternehmer-Kreis.';
    $('kreisText').textContent = 'Kennst du jemanden, der das PNOG noch allein fährt? Schick ihm das Spiel.';
    $('kreisKnopf').textContent = 'Spiel per WhatsApp weiterschicken';
    $('kreisKnopf').href = waLink;
    $('teilenBox').hidden = true;
  } else {
    $('kreisTitel').textContent = 'Kennst du solche Tage?';
    $('kreisText').textContent = 'Im Pflegeunternehmer-Kreis tauschen sich rund 200 Inhaber und Geschäftsführer aus der Pflege genau darüber aus: Kasse, MD, Personal, PNOG. Eine kostenlose WhatsApp-Gruppe. Du fragst, Kollegen antworten.';
    $('kreisKnopf').textContent = 'Kostenlos in den Pflegeunternehmer-Kreis';
    $('kreisKnopf').href = werbung ? E.kreisUrlWerbung : E.kreisUrl;
    $('teilenBox').hidden = werbung;
    $('teilen').href = waLink;
  }
  $('ende').hidden = false;
  $('kreisKnopf').focus();
  modusNachEnde();
}
function modusNachEnde() {
  // Im Hintergrund ruhig weiterrollen
  setTimeout(() => {
    if (modus !== 'ende') return;
    leeren();
    boss.visible = false;
    for (let z = 12; z > SPAWN_Z; z -= 10) dekoBei(z);
    modus = 'leerlauf';
  }, 300);
}

// ---------- Autopilot und Bild-für-Bild-Aufnahme (nur für Trailer, per URL) ----------
const such = new URLSearchParams(location.search);
const autopilotAn = such.has('autopilot');
const chaos = such.get('autopilot') === 'chaos';
const ap = { warte: 0, unaufmerksam: 0, naechsteUnachtsamkeit: 6, jokerMitte: false };
function autopilot(dt) {
  ap.warte -= dt;
  if (modus === 'boss' && rest.phase === 3 && s.joker > 0 && rest.bossZeit > rest.phasenStart3 + 1.2) jokerEinsetzen();
  if (chaos) {
    ap.naechsteUnachtsamkeit -= dt;
    if (ap.naechsteUnachtsamkeit <= 0) { ap.unaufmerksam = 1.4; ap.naechsteUnachtsamkeit = zufall(7, 10); }
    ap.unaufmerksam -= dt;
  }
  const wert = [0, 0, 0];
  for (const d of dinge) {
    if (d.erledigt || d.art === 'deko' || d.z < -32 || d.z > 1) continue;
    const sp = SPUREN.indexOf(d.x);
    if (sp < 0) continue;
    const nah = 1 + (32 + d.z) / 32;
    if (d.art === 'hindernis') {
      wert[sp] -= (ap.unaufmerksam > 0 ? 0 : 12) * nah;
      if (!ap.jokerMitte && modus === 'fahrt' && s.joker > 0 && s.tagZeit > 30 && d.z > -14 && sp === s.spur) { ap.jokerMitte = true; jokerEinsetzen(); }
    }
    if (d.art === 'klient') wert[sp] += 4 * nah;
    if (d.art === 'pickup') wert[sp] += 3 * nah;
  }
  wert[s.spur] += 0.8;
  const beste = wert.indexOf(Math.max(...wert));
  if (beste !== s.spur && ap.warte <= 0) { spurWechsel(Math.sign(beste - s.spur)); ap.warte = 0.22; }
}
const aufnahme = such.has('aufnahme');
if (aufnahme) {
  document.body.classList.add('aufnahme');
  window.__bild = (n = 1) => { for (let i = 0; i < n; i++) update(1 / 30); renderer.render(szene, kamera); return modus; };
} else {
  requestAnimationFrame(schleife);
}

// Für Tests: ?test springt direkt in eine Phase (z. B. ?test=boss)
if (such.has('aufnahme') && such.has('losfahren')) spielStart();
const test = new URLSearchParams(location.search).get('test');
if (test) {
  spielStart();
  if (test === 'boss') { s.tagZeit = E.tagDauerSek; EILMELDUNGEN.forEach((_, i) => s.meldungen.add(i)); }
  if (test === 'ende') ende(true);
  // Vorspulen in festen Schritten, damit Testbilder einen bestimmten Moment zeigen
  const sek = Number(new URLSearchParams(location.search).get('sek') || 0);
  for (let i = 0; i < sek * 60; i++) {
    if (new URLSearchParams(location.search).has('joker') && modus === 'boss' && rest.phase === 3 && s.joker > 0) jokerEinsetzen();
    update(1 / 60);
  }
  document.body.dataset.breite = innerWidth + 'x' + innerHeight + ' ' + modus;
  window.__spiel = { s, rest, get modus() { return modus; }, jokerEinsetzen, ende };
}
