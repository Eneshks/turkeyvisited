'use strict';
/* =========================================================
   DEMİR CEPHE — yandan görünümlü savaş stratejisi
   Saf HTML/CSS/JS, derleme yok.
   ========================================================= */

// ---------- Sabitler ----------
const WORLD_W = 1900;
const VIEW_TOP = 35;   // bunun üstü sadece gökyüzü
const WORLD_H = 340;
const GROUND = 300;
const BASE_X = [70, WORLD_W - 70];      // üs merkezleri
const BASE_HALF = 42;                   // üs yarı genişliği
const MAX_UNITS = 36;
const AIR_Y = GROUND - 150;

const SIDE_COL = [
  { main: '#3f7fd9', dark: '#234a85', light: '#8fc0ff', skin: '#e8c4a0' },
  { main: '#d9483f', dark: '#842620', light: '#ff9c8f', skin: '#d8b08c' },
];

// Birlik tanımları. vs = sınıflara karşı hasar çarpanı
const UNITS = {
  inf:    { name: 'Piyade',     cost: 50,  hp: 70,  dmg: 9,  rate: 0.85, range: 115, speed: 40, cls: 'inf', cd: 1.0, w: 10,
            vs: { inf: 1, veh: 0.35, air: 0.45, base: 0.9 }, shot: 'bullet' },
  rocket: { name: 'Roketçi',    cost: 95,  hp: 60,  dmg: 42, rate: 2.2,  range: 150, speed: 34, cls: 'inf', cd: 2.0, w: 10,
            vs: { inf: 0.5, veh: 2.2, air: 1.3, base: 1.6 }, shot: 'rocket' },
  tank:   { name: 'Tank',       cost: 230, hp: 460, dmg: 46, rate: 1.7,  range: 165, speed: 26, cls: 'veh', cd: 4.0, w: 26, splash: 28,
            vs: { inf: 1.5, veh: 1, air: 0, base: 1 }, shot: 'shell' },
  art:    { name: 'Obüs',       cost: 280, hp: 170, dmg: 75, rate: 3.6,  range: 430, speed: 22, cls: 'veh', cd: 5.0, w: 26, splash: 46,
            vs: { inf: 1.25, veh: 0.9, air: 0, base: 1.5 }, shot: 'arc' },
  aa:     { name: 'Uçaksavar',  cost: 165, hp: 230, dmg: 13, rate: 0.22, range: 230, speed: 30, cls: 'veh', cd: 3.0, w: 24,
            vs: { inf: 0.6, veh: 0.25, air: 3.2, base: 0.3 }, shot: 'flak' },
  heli:   { name: 'Helikopter', cost: 330, hp: 280, dmg: 17, rate: 0.32, range: 175, speed: 55, cls: 'air', cd: 6.0, w: 30,
            vs: { inf: 1.3, veh: 1.1, air: 0, base: 0.8 }, shot: 'bullet' },
};
const UNIT_ORDER = ['inf', 'rocket', 'tank', 'art', 'aa', 'heli'];
const MAX_LVL = 3;
const lvlMul = (l) => 1 + 0.28 * (l - 1);
const upCost = (k, l) => Math.round(UNITS[k].cost * 2.2 * l / 10) * 10;
const incomeCost = (l) => 150 + 130 * l;
const turretCost = (l) => 200 + 160 * l;
const STRIKE_CD = 40;

const THEMES = [
  { sky: ['#6fb3ea', '#cfe8f7'], hills: ['#7fa36a', '#5f8550'], ground: '#6b5a3c', top: '#7e9a4e', name: 'yeşil' },
  { sky: ['#e58a5a', '#f7d39a'], hills: ['#a0634a', '#7d4836'], ground: '#6a3f2c', top: '#8a5236' },
  { sky: ['#e2b872', '#f6e6be'], hills: ['#c9a466', '#ad8a51'], ground: '#a7834d', top: '#c4a062' },
  { sky: ['#7a93b5', '#c7d3e3'], hills: ['#6c7686', '#535c6b'], ground: '#5a5249', top: '#6d7a58' },
  { sky: ['#9fb8d3', '#eef4fa'], hills: ['#d5e1ec', '#b4c4d4'], ground: '#8d97a3', top: '#eef3f8', snow: true },
  { sky: ['#2c2240', '#7a4a5a'], hills: ['#3d3248', '#2b2335'], ground: '#3a2e2a', top: '#4b3d33', night: true },
];

const LEVELS = [
  { name: 'Sınır Karakolu', units: ['inf', 'rocket'], ai: 0.55, aiStart: 0, upg: 0, strike: false, aiStrike: false, theme: 0, hp: 0.75,
    tip: 'Alttan Piyade gönder! Düşman tank yok, rahat ol.' },
  { name: 'Kızıl Vadi', units: ['inf', 'rocket', 'tank'], ai: 0.78, aiStart: 50, upg: 0.05, strike: false, aiStrike: false, theme: 1, hp: 0.9,
    tip: 'Tank geldi! Düşman tanklarına Roketçi gönder.' },
  { name: 'Kum Fırtınası', units: ['inf', 'rocket', 'tank', 'art'], ai: 0.9, aiStart: 100, upg: 0.12, strike: true, aiStrike: false, theme: 2, hp: 1.1,
    tip: 'Obüs uzaktan vurur. Hava saldırısı da açıldı!' },
  { name: 'Dağ Geçidi', units: UNIT_ORDER, ai: 1.0, aiStart: 150, upg: 0.2, strike: true, aiStrike: false, theme: 3, hp: 1.2,
    tip: 'Düşman helikopter kullanacak. Uçaksavar hazırla!' },
  { name: 'Donmuş Cephe', units: UNIT_ORDER, ai: 1.12, aiStart: 200, upg: 0.3, strike: true, aiStrike: true, theme: 4, hp: 1.35,
    tip: 'Düşman da hava saldırısı yapabilir. Dağınık saldır.' },
  { name: 'Son Kale', units: UNIT_ORDER, ai: 1.28, aiStart: 300, upg: 0.42, strike: true, aiStrike: true, theme: 5, hp: 1.6,
    tip: 'Son savaş. Gelirini erken geliştir!' },
];

// ---------- Yardımcılar ----------
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Kayıt ----------
const SAVE_KEY = 'demircephe_v1';
let save = { unlocked: 1, stars: [], sound: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

// ---------- Ses (WebAudio, çok basit) ----------
let actx = null;
const sndT = {};
function sfx(type) {
  if (!save.sound) return;
  const now = performance.now();
  const gap = { shot: 60, boom: 90, rocket: 120, big: 150, flak: 80, click: 0 }[type] || 60;
  if (sndT[type] && now - sndT[type] < gap) return;
  sndT[type] = now;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const g = actx.createGain();
    g.connect(actx.destination);
    if (type === 'click') {
      const o = actx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(660, t);
      o.frequency.exponentialRampToValueAtTime(990, t + 0.06);
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(g); o.start(t); o.stop(t + 0.09); return;
    }
    const dur = { shot: 0.06, flak: 0.07, rocket: 0.25, boom: 0.35, big: 0.6 }[type];
    const vol = { shot: 0.04, flak: 0.035, rocket: 0.06, boom: 0.12, big: 0.2 }[type];
    const len = Math.floor(actx.sampleRate * dur);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, type === 'big' || type === 'boom' ? 2 : 4);
    const src = actx.createBufferSource(); src.buffer = buf;
    const f = actx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.value = { shot: 3000, flak: 2200, rocket: 1400, boom: 700, big: 400 }[type];
    g.gain.value = vol;
    src.connect(f); f.connect(g); src.start(t);
  } catch (e) {}
}

// ---------- Çizim: birlikler ----------
// Yerel koordinat: orijin ayak/merkez, sağa bakıyor.
function drawInf(c, col, t, kind, firing) {
  const ph = Math.sin(t * 10);
  c.lineCap = 'round';
  // bacaklar
  c.strokeStyle = col.dark; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -10); c.lineTo(-3 + ph * 3, 0); c.moveTo(0, -10); c.lineTo(3 - ph * 3, 0); c.stroke();
  // gövde
  c.fillStyle = col.main; c.fillRect(-3.5, -20, 7, 11);
  // kafa + kask
  c.fillStyle = col.skin; c.beginPath(); c.arc(0.5, -23.5, 3.4, 0, 7); c.fill();
  c.fillStyle = col.dark; c.beginPath(); c.arc(0.5, -24.5, 4, Math.PI, 0); c.fill(); c.fillRect(-4, -25, 9, 1.5);
  if (kind === 'rocket') {
    c.fillStyle = '#4a5a3a'; c.fillRect(-9, -22, 18, 4);
    c.fillStyle = '#2b3423'; c.fillRect(8, -22.5, 3, 5);
    c.fillStyle = col.main; c.fillRect(-1, -17, 6, 3);
  } else {
    c.strokeStyle = '#222'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-2, -15); c.lineTo(11, -16); c.stroke();
    c.strokeStyle = col.main; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, -18); c.lineTo(6, -15.5); c.stroke();
  }
  if (firing) { c.fillStyle = '#ffe680'; c.beginPath(); c.arc(kind === 'rocket' ? -11 : 13, kind === 'rocket' ? -20 : -16, 3, 0, 7); c.fill(); }
}
function treads(c, x0, x1, y, t) {
  c.fillStyle = '#2a2a2a';
  c.beginPath(); c.roundRect(x0, y - 8, x1 - x0, 9, 4.5); c.fill();
  c.fillStyle = '#555';
  const n = Math.round((x1 - x0) / 7);
  for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x0 + 4.5 + i * ((x1 - x0 - 9) / (n - 1)), y - 3.5, 2.6, 0, 7); c.fill(); }
  c.fillStyle = '#777';
  const off = (t * 30) % 5;
  for (let x = x0 + 2 + off; x < x1 - 2; x += 5) c.fillRect(x, y - 8, 1.5, 1.2);
}
function drawTank(c, col, t, firing, recoil) {
  treads(c, -22, 22, 0, t);
  c.fillStyle = col.main;
  c.beginPath(); c.moveTo(-24, -8); c.lineTo(24, -8); c.lineTo(19, -16); c.lineTo(-20, -16); c.closePath(); c.fill();
  c.fillStyle = col.dark; c.fillRect(-24, -9, 48, 2);
  // kule
  c.fillStyle = col.main;
  c.beginPath(); c.moveTo(-10, -16); c.lineTo(10, -16); c.lineTo(7, -24); c.lineTo(-8, -24); c.closePath(); c.fill();
  c.fillStyle = col.dark; c.fillRect(-5, -26, 6, 2);
  // namlu
  const r = recoil || 0;
  c.fillStyle = '#3a3a3a'; c.fillRect(8 - r, -21.5, 24, 3.2); c.fillRect(30 - r, -22.5, 4, 5);
  if (firing) { c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(38, -20, 5, 0, 7); c.fill(); }
}
function drawAA(c, col, t, firing, aim) {
  // tekerlekler
  c.fillStyle = '#222';
  for (const x of [-15, -4, 15]) { c.beginPath(); c.arc(x, -4.5, 4.5, 0, 7); c.fill(); }
  c.fillStyle = '#777';
  for (const x of [-15, -4, 15]) { c.beginPath(); c.arc(x, -4.5, 1.6, 0, 7); c.fill(); }
  c.fillStyle = col.main; c.fillRect(-22, -14, 36, 7);
  c.fillStyle = col.main; c.fillRect(10, -20, 12, 13);
  c.fillStyle = col.light; c.fillRect(15, -18, 6, 5);
  // ikiz namlu
  c.save(); c.translate(-6, -15); c.rotate(-(aim == null ? 0.8 : aim));
  c.fillStyle = col.dark; c.fillRect(-5, -4, 10, 7);
  c.fillStyle = '#333'; c.fillRect(4, -3.5, 18, 1.8); c.fillRect(4, 0.5, 18, 1.8);
  if (firing && Math.random() < 0.7) { c.fillStyle = '#ffe680'; c.beginPath(); c.arc(24, -0.5, 3.5, 0, 7); c.fill(); }
  c.restore();
}
function drawArt(c, col, t, firing, recoil) {
  c.fillStyle = '#222'; c.beginPath(); c.arc(-6, -6, 6, 0, 7); c.fill(); c.beginPath(); c.arc(8, -6, 6, 0, 7); c.fill();
  c.fillStyle = '#888'; c.beginPath(); c.arc(-6, -6, 2, 0, 7); c.fill(); c.beginPath(); c.arc(8, -6, 2, 0, 7); c.fill();
  c.fillStyle = col.dark; c.fillRect(-26, -9, 24, 3);   // kuyruk
  c.fillStyle = col.main;
  c.beginPath(); c.moveTo(-10, -10); c.lineTo(14, -10); c.lineTo(10, -20); c.lineTo(-6, -20); c.closePath(); c.fill();
  c.save(); c.translate(2, -17); c.rotate(-0.55);
  const r = recoil || 0;
  c.fillStyle = '#3d3d3d'; c.fillRect(-2 - r, -2.2, 36, 4.4); c.fillRect(32 - r, -3.2, 5, 6.4);
  if (firing) { c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(41, 0, 6, 0, 7); c.fill(); }
  c.restore();
  c.fillStyle = col.light; c.fillRect(-4, -18, 8, 4);
}
function drawHeli(c, col, t, firing) {
  c.rotate(0.12);
  c.fillStyle = col.dark; c.fillRect(-36, -4, 26, 4);
  c.fillStyle = col.main; c.beginPath(); c.moveTo(-36, -2); c.lineTo(-40, -11); c.lineTo(-34, -11); c.lineTo(-31, -2); c.fill();
  // kuyruk rotoru
  c.strokeStyle = 'rgba(40,40,40,.6)'; c.lineWidth = 1.5;
  const a = t * 40;
  c.beginPath(); c.moveTo(-37 + Math.cos(a) * 6, -9 + Math.sin(a) * 6); c.lineTo(-37 - Math.cos(a) * 6, -9 - Math.sin(a) * 6); c.stroke();
  // gövde
  c.fillStyle = col.main; c.beginPath(); c.ellipse(0, 0, 15, 8, 0, 0, 7); c.fill();
  c.fillStyle = col.light; c.beginPath(); c.ellipse(7, -2, 7, 4.5, -0.2, 0, 7); c.fill();
  c.fillStyle = col.dark; c.fillRect(-6, 7, 3, 4); c.fillRect(5, 7, 3, 4); c.fillRect(-11, 10.5, 24, 2);
  // silah
  c.fillStyle = '#333'; c.fillRect(8, 5, 12, 2.5);
  c.fillStyle = col.dark; c.fillRect(-6, 3, 10, 4);
  // rotor
  c.fillStyle = '#333'; c.fillRect(-1.5, -12, 3, 4);
  const s = Math.abs(Math.sin(t * 25));
  c.fillStyle = 'rgba(30,30,30,.55)'; c.fillRect(-28 * s, -13, 56 * s, 2);
  c.fillStyle = 'rgba(30,30,30,.15)'; c.fillRect(-28, -13.5, 56, 3);
  if (firing) { c.fillStyle = '#ffe680'; c.beginPath(); c.arc(22, 6, 3.5, 0, 7); c.fill(); }
}
function drawUnitShape(c, key, col, t, u) {
  const firing = u ? u.flash > 0 : false;
  const recoil = u ? Math.max(0, u.flash) * 30 : 0;
  switch (key) {
    case 'inf': case 'rocket': drawInf(c, col, u && u.moving ? t : 0, key, firing); break;
    case 'tank': drawTank(c, col, u && u.moving ? t : 0, firing, recoil); break;
    case 'aa': drawAA(c, col, t, firing, u ? u.aim : null); break;
    case 'art': drawArt(c, col, t, firing, recoil); break;
    case 'heli': drawHeli(c, col, t, firing); break;
  }
}

// ---------- Oyun durumu ----------
let G = null;          // aktif savaş
let paused = true;
let speed = 1;
let upgradeMode = false;
let strikeArmed = false;

function newSide(i, lvl) {
  const L = LEVELS[lvl];
  const hpMul = i === 1 ? L.hp : 1;
  const lv = {}; const cd = {};
  UNIT_ORDER.forEach((k) => { lv[k] = 1; cd[k] = 0; });
  return {
    i, dir: i === 0 ? 1 : -1,
    money: i === 0 ? 150 : 150 + L.aiStart,
    incomeLvl: 1, lv, cd,
    base: { hp: 1700 * hpMul, max: 1700 * hpMul, turret: 1, fireT: 0, aim: 0, flash: 0 },
    strikeT: i === 0 ? 8 : 25,
    kills: 0,
  };
}
const income = (s) => (s.i === 0 ? 1 : LEVELS[G.lvl].ai) * (11 + 5 * (s.incomeLvl - 1));

function startLevel(lvl) {
  G = {
    lvl, theme: THEMES[LEVELS[lvl].theme], t: 0,
    sides: [newSide(0, lvl), newSide(1, lvl)],
    units: [], proj: [], parts: [], decals: [], planes: [],
    cam: 0, shake: 0, over: false, aiT: 0, aiNext: null, aiIncT: 0,
    clouds: Array.from({ length: 7 }, () => ({ x: rnd(0, WORLD_W), y: rnd(20, 120), s: rnd(0.6, 1.4), v: rnd(4, 10) })),
    hillSeed: Array.from({ length: 2 }, () => Array.from({ length: 30 }, () => rnd(0, 1))),
  };
  upgradeMode = false; strikeArmed = false; speed = 1;
  $('btnSpeed').textContent = 'x1';
  $('btnMode').classList.remove('on');
  buildCards();
  showScreen(null);
  paused = false;
  toast(LEVELS[lvl].tip, 4000);
}

// ---------- Birlik oluşturma ----------
function spawn(sideI, key) {
  const s = G.sides[sideI]; const d = UNITS[key];
  const mine = G.units.filter((u) => u.side === sideI).length;
  if (mine >= MAX_UNITS) { if (sideI === 0) toast('Birlik sınırı dolu!'); return false; }
  if (s.money < d.cost || s.cd[key] > 0) return false;
  s.money -= d.cost; s.cd[key] = d.cd;
  const m = lvlMul(s.lv[key]);
  const air = d.cls === 'air';
  G.units.push({
    side: sideI, key, d, lvl: s.lv[key],
    x: BASE_X[sideI] + s.dir * (BASE_HALF + 6),
    y: air ? AIR_Y + rnd(-18, 18) : GROUND + rnd(-2, 12),
    hp: d.hp * m, max: d.hp * m, dmg: d.dmg * m,
    fireT: rnd(0.2, 0.6), flash: 0, moving: true, aim: 0.8, bob: rnd(0, 6), dead: false, hitT: 0,
  });
  G.units.sort((a, b) => a.y - b.y);
  return true;
}

// ---------- Hedefleme ----------
function canHit(u, t) { return u.d.vs[t.d ? t.d.cls : 'base'] > 0; }
function baseFront(sideI) { return BASE_X[sideI] - G.sides[sideI].dir * BASE_HALF; }
function findTarget(u) {
  const dir = G.sides[u.side].dir;
  let best = null, bd = Infinity;
  for (const t of G.units) {
    if (t.side === u.side || t.dead) continue;
    if (!u.d.vs[t.d.cls]) continue;
    const dx = (t.x - u.x) * dir;
    if (dx < -15) continue;
    const dist = Math.abs(dx);
    if (dist < bd) { bd = dist; best = t; }
  }
  const eb = 1 - u.side;
  const bdx = (baseFront(eb) - u.x) * dir;
  if (bdx < bd && u.d.vs.base > 0) { bd = Math.max(0, bdx); best = { base: eb, x: baseFront(eb), y: GROUND - 30 }; }
  return best ? { t: best, dist: bd } : null;
}

// ---------- Hasar ----------
function damage(target, amount, attackerSide, cls) {
  if (target.base != null) {
    const b = G.sides[target.base].base;
    b.hp = Math.max(0, b.hp - amount);
    return;
  }
  if (target.dead) return;
  target.hp -= amount;
  target.hitT = 0.12;
  if (target.hp <= 0) kill(target, attackerSide);
}
function kill(u, bySide) {
  u.dead = true;
  const big = u.d.cls !== 'inf';
  explode(u.x, u.d.cls === 'air' ? u.y : GROUND - 6, big ? 1.4 : 0.6, u.d.cls === 'inf');
  if (u.d.cls === 'air') {
    // düşen helikopter
    G.parts.push({ type: 'wreck', x: u.x, y: u.y, vx: G.sides[u.side].dir * 30, vy: 0, life: 3, side: u.side, key: u.key, rot: 0 });
  } else if (big) {
    G.decals.push({ x: u.x, w: rnd(18, 28), a: 1 });
  }
  if (bySide != null) {
    G.sides[bySide].money += Math.round(u.d.cost * 0.3);
    G.sides[bySide].kills++;
  }
}
function splash(x, y, r, dmg, vs, side, hitAir) {
  for (const t of G.units) {
    if (t.side === side || t.dead) continue;
    if (t.d.cls === 'air' && !hitAir) continue;
    const dd = Math.abs(t.x - x) + (t.d.cls === 'air' ? Math.abs(t.y - y) * 0.5 : 0);
    if (dd > r) continue;
    const m = vs[t.d.cls] || 0;
    if (m > 0) damage(t, dmg * m * (1 - 0.5 * dd / r), side);
  }
  const eb = 1 - side;
  if (Math.abs(BASE_X[eb] - x) < BASE_HALF + r && vs.base > 0 && y > GROUND - 90) damage({ base: eb }, dmg * vs.base, side);
}

// ---------- Efektler ----------
function explode(x, y, size, small) {
  const n = Math.round(10 * size);
  for (let i = 0; i < n; i++) {
    G.parts.push({ type: 'fire', x, y: y - rnd(0, 8), vx: rnd(-60, 60) * size, vy: rnd(-110, -20) * size, life: rnd(0.3, 0.7), max: 0.7, r: rnd(3, 7) * size });
  }
  for (let i = 0; i < n * 0.7; i++) {
    G.parts.push({ type: 'smoke', x: x + rnd(-8, 8), y: y - rnd(0, 10), vx: rnd(-15, 15), vy: rnd(-40, -15), life: rnd(0.8, 1.6), max: 1.6, r: rnd(5, 10) * size });
  }
  if (!small) {
    for (let i = 0; i < 5 * size; i++) G.parts.push({ type: 'debris', x, y, vx: rnd(-120, 120), vy: rnd(-220, -80), life: 1.2, max: 1.2 });
    G.shake = Math.max(G.shake, 4 * size);
    sfx(size > 1.2 ? 'big' : 'boom');
  }
}

function fire(u, tgt) {
  const dir = G.sides[u.side].dir;
  const air = u.d.cls === 'air';
  let sx = u.x + dir * (u.key === 'tank' ? 36 : u.key === 'art' ? 32 : u.key === 'heli' ? 20 : 12);
  let sy = air ? u.y + 6 : u.key === 'tank' ? u.y - 20 : u.key === 'art' ? u.y - 34 : u.key === 'aa' ? u.y - 28 : u.y - 17;
  const tx = tgt.x + (tgt.base != null ? rnd(-20, 20) : 0);
  const ty = tgt.base != null ? GROUND - rnd(15, 55) : tgt.d.cls === 'air' ? tgt.y : tgt.y - (tgt.d.cls === 'inf' ? 14 : 10);
  const cls = tgt.d ? tgt.d.cls : 'base';
  const dmg = u.dmg * u.d.vs[cls];
  const shot = u.d.shot;
  u.flash = 0.12;
  if (u.key === 'aa' && tgt.d) u.aim = Math.atan2(Math.max(5, (u.y - 15) - ty), Math.abs(tx - u.x));
  const dist = Math.hypot(tx - sx, ty - sy);
  if (shot === 'arc') {
    G.proj.push({ type: 'arc', sx, sy, tx: tgt.x, ty: GROUND - 2, t: 0, dur: 0.9 + dist / 500, h: 80 + dist * 0.35, side: u.side, dmg: u.dmg, vs: u.d.vs, r: u.d.splash });
    sfx('boom');
  } else if (shot === 'rocket') {
    G.proj.push({ type: 'rocket', sx, sy, tx, ty, t: 0, dur: dist / 340, side: u.side, target: tgt, dmg });
    sfx('rocket');
  } else if (shot === 'shell') {
    G.proj.push({ type: 'shell', sx, sy, tx, ty, t: 0, dur: dist / 900, side: u.side, target: tgt, dmg, splashR: u.d.splash, u });
    sfx('boom');
  } else {
    // mermi / flak: neredeyse anında
    const spread = shot === 'flak' ? 8 : 4;
    G.proj.push({ type: shot, sx, sy, tx: tx + rnd(-spread, spread), ty: ty + rnd(-spread, spread), t: 0, dur: Math.max(0.05, dist / 1500), side: u.side, target: tgt, dmg });
    sfx(shot === 'flak' ? 'flak' : 'shot');
  }
}

// ---------- Güncelleme ----------
function update(dt) {
  G.t += dt;
  for (const s of G.sides) {
    s.money += income(s) * dt;
    for (const k in s.cd) s.cd[k] = Math.max(0, s.cd[k] - dt);
    s.strikeT = Math.max(0, s.strikeT - dt);
    updateBase(s, dt);
  }
  // birlikler
  for (const u of G.units) {
    if (u.dead) continue;
    u.fireT -= dt; u.flash -= dt; u.hitT -= dt;
    const dir = G.sides[u.side].dir;
    const f = findTarget(u);
    if (f && f.dist <= u.d.range) {
      u.moving = false;
      if (u.fireT <= 0) { fire(u, f.t); u.fireT = u.d.rate * rnd(0.9, 1.1); }
    } else {
      // aynı taraftaki öndeki araçla çok sıkışmasın
      u.moving = true;
      u.x += dir * u.d.speed * dt;
    }
    if (u.key === 'aa' && u.moving) u.aim = lerp(u.aim, 0.8, dt * 2);
    u.x = clamp(u.x, BASE_X[0] - 20, BASE_X[1] + 20);
  }
  G.units = G.units.filter((u) => !u.dead);

  // mermiler
  for (const p of G.proj) {
    p.t += dt;
    if (p.type === 'rocket' && Math.random() < 0.6) {
      const k = Math.min(1, p.t / p.dur);
      G.parts.push({ type: 'smoke', x: lerp(p.sx, p.tx, k), y: lerp(p.sy, p.ty, k), vx: 0, vy: -8, life: 0.5, max: 0.5, r: 3 });
    }
    if (p.type === 'arc' && Math.random() < 0.5) {
      const k = Math.min(1, p.t / p.dur);
      G.parts.push({ type: 'smoke', x: lerp(p.sx, p.tx, k), y: lerp(p.sy, p.ty, k) - Math.sin(k * Math.PI) * p.h, vx: 0, vy: -5, life: 0.4, max: 0.4, r: 2.5 });
    }
    if (p.t >= p.dur) {
      p.done = true;
      if (p.type === 'arc') {
        explode(p.tx, GROUND - 4, 1.1);
        G.decals.push({ x: p.tx, w: rnd(14, 22), a: 1 });
        splash(p.tx, GROUND, p.r, p.dmg, p.vs, p.side, false);
      } else if (p.type === 'bomb') {
        explode(p.x, GROUND - 4, 1.3);
        G.decals.push({ x: p.x, w: rnd(16, 26), a: 1 });
        splash(p.x, GROUND, 50, 130, { inf: 1, veh: 1, air: 0, base: 0.8 }, p.side, false);
      } else {
        const tg = p.target;
        if (p.type === 'shell') {
          explode(p.tx, p.ty, 0.6, true); sfx('boom');
          splash(p.tx, p.ty, p.splashR, p.dmg * 0.35, { inf: 1, veh: 0.5, air: 0, base: 0 }, p.side, false);
        }
        if (p.type === 'rocket') explode(p.tx, p.ty, 0.7, true);
        if (tg && (tg.base != null || !tg.dead)) {
          // hedef kaçtıysa (uçuyorsa) yine de yakınsa vur
          if (tg.base != null || Math.abs(tg.x - p.tx) < 30) damage(tg, p.dmg, p.side);
        }
        if (p.type === 'bullet' || p.type === 'flak') {
          G.parts.push({ type: 'spark', x: p.tx, y: p.ty, vx: 0, vy: 0, life: 0.1, max: 0.1, r: p.type === 'flak' ? 4 : 2 });
        }
      }
    }
  }
  G.proj = G.proj.filter((p) => !p.done);

  // uçaklar (hava saldırısı)
  for (const pl of G.planes) {
    pl.x += pl.v * dt;
    if (!pl.dropping && (pl.x - (pl.tx - pl.v * 0.535)) * Math.sign(pl.v) >= 0) pl.dropping = true;
    if (pl.dropping && pl.bombs > 0) {
      pl.bt -= dt;
      if (pl.bt <= 0) {
        pl.bombs--; pl.bt = 0.07;
        G.proj.push({ type: 'bomb', x: pl.x, y: pl.y, vx: pl.v * 0.6, t: 0, dur: 0.6, side: pl.side, sx: pl.x, sy: pl.y });
      }
    }
    if (pl.x < -200 || pl.x > WORLD_W + 200) pl.done = true;
  }
  for (const p of G.proj) if (p.type === 'bomb') { p.x = p.sx + p.vx * p.t; }
  G.planes = G.planes.filter((p) => !p.done);

  // parçacıklar
  for (const p of G.parts) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.type === 'debris') { p.vy += 500 * dt; if (p.y > GROUND) { p.y = GROUND; p.vy *= -0.3; p.vx *= 0.6; } }
    if (p.type === 'fire') { p.vx *= 0.92; p.vy *= 0.92; }
    if (p.type === 'wreck') {
      p.vy += 200 * dt; p.rot += dt * 2 * Math.sign(p.vx || 1);
      if (Math.random() < 0.5) G.parts.push({ type: 'smoke', x: p.x, y: p.y, vx: 0, vy: -20, life: 0.8, max: 0.8, r: 5 });
      if (p.y >= GROUND - 6) { p.life = 0; explode(p.x, GROUND - 6, 1.2); G.decals.push({ x: p.x, w: 24, a: 1 }); }
    }
  }
  G.parts = G.parts.filter((p) => p.life > 0);
  if (G.parts.length > 600) G.parts.splice(0, G.parts.length - 600);
  for (const d of G.decals) d.a -= dt * 0.03;
  G.decals = G.decals.filter((d) => d.a > 0);
  if (G.decals.length > 60) G.decals.shift();

  for (const c of G.clouds) { c.x += c.v * dt; if (c.x > WORLD_W + 100) c.x = -100; }
  G.shake = Math.max(0, G.shake - dt * 20);

  ai(dt);
  checkEnd();
}

function updateBase(s, dt) {
  const b = s.base;
  b.fireT -= dt; b.flash -= dt;
  if (b.hp <= 0) return;
  const range = 230 + 25 * (b.turret - 1);
  const tx = BASE_X[s.i];
  let best = null, bd = Infinity;
  for (const u of G.units) {
    if (u.side === s.i || u.dead) continue;
    const d = Math.abs(u.x - tx);
    if (d < bd) { bd = d; best = u; }
  }
  if (best && bd <= range) {
    const ty = best.d.cls === 'air' ? best.y : best.y - 12;
    b.aim = Math.atan2((GROUND - 78) - ty, Math.abs(best.x - tx));
    if (b.fireT <= 0) {
      b.fireT = 1.25 - 0.15 * (b.turret - 1);
      b.flash = 0.1;
      const sx = tx + s.dir * 22, sy = GROUND - 80;
      const dmg = (11 + 7 * (b.turret - 1)) * (best.d.cls === 'veh' ? 1.3 : 1);
      G.proj.push({ type: 'bullet', sx, sy, tx: best.x, ty, t: 0, dur: 0.08, side: s.i, target: best, dmg });
      sfx('shot');
    }
  }
}

function checkEnd() {
  if (G.over) return;
  const [p, e] = G.sides;
  if (e.base.hp <= 0 || p.base.hp <= 0) {
    G.over = true;
    const win = e.base.hp <= 0;
    const bx = BASE_X[win ? 1 : 0];
    for (let i = 0; i < 6; i++) setTimeout(() => G && explode(bx + rnd(-40, 40), GROUND - rnd(10, 70), 1.6), i * 180);
    setTimeout(() => endLevel(win), 2000);
  }
}

// ---------- Yapay zeka ----------
function aiPick(s) {
  const L = LEVELS[G.lvl];
  const avail = L.units;
  const cnt = { inf: 0, veh: 0, air: 0, art: 0 };
  for (const u of G.units) if (u.side === 0) { cnt[u.d.cls]++; if (u.key === 'art') cnt.art++; }
  const w = { inf: 3, rocket: 1.6, tank: 1.6, art: 0.8, aa: 0.15, heli: 1.1 };
  w.rocket += cnt.veh * 1.6;
  w.tank += cnt.inf * 0.35;
  w.art += cnt.inf * 0.2 + cnt.art * 0.8;
  w.aa += cnt.air * 3.5;
  w.rocket += cnt.air * 0.8;
  w.heli += cnt.veh * 0.3 - cnt.air * 0.2;
  // zaman ilerledikçe pahalı birlikler
  const late = Math.min(1, G.t / 180);
  w.tank *= 0.8 + late; w.heli *= 0.6 + late; w.art *= 0.7 + late; w.inf *= 1.2 - late * 0.5;
  let sum = 0;
  for (const k of avail) sum += Math.max(0.05, w[k]);
  let r = Math.random() * sum;
  for (const k of avail) { r -= Math.max(0.05, w[k]); if (r <= 0) return k; }
  return avail[0];
}
function ai(dt) {
  const s = G.sides[1];
  const L = LEVELS[G.lvl];
  G.aiT -= dt;
  if (G.aiT > 0) return;
  G.aiT = 0.5;
  // gelir geliştirme
  if (s.incomeLvl < 5 && s.money > incomeCost(s.incomeLvl) + 80 && Math.random() < 0.15 + L.upg * 0.5) {
    s.money -= incomeCost(s.incomeLvl); s.incomeLvl++;
  }
  // birlik geliştirme
  if (Math.random() < L.upg * 0.25) {
    const k = L.units[Math.floor(Math.random() * L.units.length)];
    if (s.lv[k] < MAX_LVL && s.money > upCost(k, s.lv[k]) + 60) { s.money -= upCost(k, s.lv[k]); s.lv[k]++; }
  }
  if (s.base.turret < 4 && s.base.hp < s.base.max * 0.6 && s.money > turretCost(s.base.turret) && Math.random() < L.upg) {
    s.money -= turretCost(s.base.turret); s.base.turret++;
  }
  // hava saldırısı
  if (L.aiStrike && s.strikeT <= 0) {
    const tgt = densest(0);
    if (tgt.n >= 4) { callStrike(1, tgt.x); }
  }
  if (!G.aiNext) G.aiNext = aiPick(s);
  // savunma: üssüne yakın düşman varsa ucuz birlik
  const threat = G.units.some((u) => u.side === 0 && u.x > BASE_X[1] - 450);
  if (threat && s.money >= UNITS.inf.cost && s.cd.inf <= 0 && G.aiNext !== 'inf' && s.money < UNITS[G.aiNext].cost) spawn(1, 'inf');
  if (s.money >= UNITS[G.aiNext].cost && s.cd[G.aiNext] <= 0) {
    if (spawn(1, G.aiNext)) G.aiNext = null;
  }
}
function densest(side) {
  let best = { x: 0, n: 0 };
  for (const u of G.units) {
    if (u.side !== side || u.d.cls === 'air') continue;
    let n = 0;
    for (const v of G.units) if (v.side === side && v.d.cls !== 'air' && Math.abs(v.x - u.x) < 70) n += v.d.cls === 'veh' ? 2 : 1;
    if (n > best.n) best = { x: u.x, n };
  }
  return best;
}

function callStrike(sideI, x) {
  const s = G.sides[sideI];
  s.strikeT = STRIKE_CD;
  const v = s.dir * 380;
  G.planes.push({ side: sideI, x: sideI === 0 ? -120 : WORLD_W + 120, y: 50, v, tx: x, bombs: 6, bt: 0, dropping: false });
  sfx('rocket');
  if (sideI === 1) toast('Düşman hava saldırısı!', 1800);
}

// ---------- Çizim ----------
const cv = $('cv'), ctx = cv.getContext('2d');
const mini = $('mini'), mctx = mini.getContext('2d');
let VW = 0, VH = 0, DPR = 1, SC = 1, OFFY = 0;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const r = cv.getBoundingClientRect();
  VW = r.width; VH = r.height;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  SC = Math.min(VH / (WORLD_H - VIEW_TOP), VW / 430);
  SC = Math.max(SC, 0.35);
  OFFY = VH - WORLD_H * SC;
  const mr = mini.getBoundingClientRect();
  mini.width = Math.round(mr.width * DPR); mini.height = Math.round(mr.height * DPR);
  if (G) G.cam = clamp(G.cam, 0, Math.max(0, WORLD_W - VW / SC));
}
window.addEventListener('resize', () => setTimeout(resize, 50));
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

function hillLayer(c, seed, base, amp, color, par, step) {
  c.fillStyle = color;
  c.beginPath();
  const camX = G.cam * par;
  const viewW = VW / SC;
  const x0 = Math.floor((camX) / step) - 1;
  const x1 = Math.ceil((camX + viewW) / step) + 1;
  c.moveTo(x0 * step - camX, WORLD_H);
  for (let i = x0; i <= x1; i++) {
    const h = seed[((i % seed.length) + seed.length) % seed.length];
    c.lineTo(i * step - camX, base - h * amp);
  }
  c.lineTo(x1 * step - camX, WORLD_H);
  c.fill();
}

function render() {
  const T = G.theme;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // gökyüzü (ekran boyunca)
  const sg = ctx.createLinearGradient(0, 0, 0, VH);
  sg.addColorStop(0, T.sky[0]); sg.addColorStop(1, T.sky[1]);
  ctx.fillStyle = sg; ctx.fillRect(0, 0, VW, VH);

  const sx = G.shake ? rnd(-G.shake, G.shake) : 0, sy = G.shake ? rnd(-G.shake, G.shake) : 0;
  ctx.setTransform(DPR * SC, 0, 0, DPR * SC, sx * DPR, (OFFY + sy) * DPR);

  if (T.night) {
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) ctx.fillRect(((i * 137) % 997) / 997 * VW / SC, -OFFY / SC + ((i * 71) % 300) / 300 * 160, 1.2, 1.2);
    ctx.fillStyle = '#f3e7c4'; ctx.beginPath(); ctx.arc(VW / SC * 0.8, 40 - OFFY / SC * 0.5, 16, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,250,220,.9)'; ctx.beginPath(); ctx.arc(VW / SC * 0.8 - G.cam * 0.02, 50 - OFFY / SC * 0.5, 18, 0, 7); ctx.fill();
  }
  // bulutlar
  ctx.fillStyle = T.night ? 'rgba(200,180,220,.15)' : 'rgba(255,255,255,.75)';
  for (const c of G.clouds) {
    const x = c.x - G.cam * 0.3;
    const xx = ((x % (WORLD_W)) + WORLD_W) % WORLD_W - 100;
    ctx.beginPath();
    ctx.ellipse(xx, c.y, 30 * c.s, 9 * c.s, 0, 0, 7);
    ctx.ellipse(xx + 14 * c.s, c.y - 7 * c.s, 18 * c.s, 10 * c.s, 0, 0, 7);
    ctx.fill();
  }
  hillLayer(ctx, G.hillSeed[0], GROUND - 40, 90, T.hills[0], 0.25, 90);
  hillLayer(ctx, G.hillSeed[1], GROUND - 10, 50, T.hills[1], 0.5, 60);

  ctx.save();
  ctx.translate(-G.cam, 0);
  // zemin
  ctx.fillStyle = T.ground; ctx.fillRect(G.cam - 10, GROUND + 4, VW / SC + 20, WORLD_H - GROUND + 100);
  ctx.fillStyle = T.top; ctx.fillRect(G.cam - 10, GROUND - 2, VW / SC + 20, 8);
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  for (let x = Math.floor(G.cam / 40) * 40; x < G.cam + VW / SC + 40; x += 40) ctx.fillRect(x + ((x * 7) % 23), GROUND + 14 + ((x * 3) % 17), 10, 3);
  // kraterler
  for (const d of G.decals) {
    ctx.fillStyle = `rgba(30,22,15,${0.55 * d.a})`;
    ctx.beginPath(); ctx.ellipse(d.x, GROUND + 3, d.w, 4, 0, 0, 7); ctx.fill();
  }
  drawBase(0); drawBase(1);

  // birlikler
  for (const u of G.units) {
    const s = G.sides[u.side];
    const col = SIDE_COL[u.side];
    ctx.save();
    const bob = u.d.cls === 'air' ? Math.sin(G.t * 2 + u.bob) * 3 : 0;
    ctx.translate(u.x, u.y + bob);
    ctx.scale(s.dir, 1);
    if (u.hitT > 0) ctx.filter = 'brightness(1.8)';
    drawUnitShape(ctx, u.key, col, G.t + u.bob, u);
    ctx.restore();
    // can barı + seviye
    const top = u.y + bob - (u.d.cls === 'air' ? 22 : u.d.cls === 'inf' ? 34 : 36);
    if (u.hp < u.max) {
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(u.x - 11, top, 22, 3);
      ctx.fillStyle = u.side === 0 ? '#6cf' : '#f76'; ctx.fillRect(u.x - 11, top, 22 * Math.max(0, u.hp / u.max), 3);
    }
    if (u.lvl > 1) {
      ctx.fillStyle = '#ffd34d';
      for (let i = 0; i < u.lvl - 1; i++) { const yy = top - 4 - i * 3; ctx.beginPath(); ctx.moveTo(u.x - 3, yy); ctx.lineTo(u.x, yy - 2); ctx.lineTo(u.x + 3, yy); ctx.lineTo(u.x, yy - 1); ctx.fill(); }
    }
  }
  // uçaklar
  for (const pl of G.planes) drawPlane(pl);
  // mermiler
  for (const p of G.proj) {
    const k = Math.min(1, p.t / p.dur);
    if (p.type === 'arc') {
      const x = lerp(p.sx, p.tx, k), y = lerp(p.sy, p.ty, k) - Math.sin(k * Math.PI) * p.h;
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
    } else if (p.type === 'bomb') {
      const y = lerp(p.sy, GROUND, k * k);
      ctx.save(); ctx.translate(p.x, y); ctx.rotate(Math.PI / 2 * k * Math.sign(p.vx));
      ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.6, 0, 0, 7); ctx.fill(); ctx.restore();
    } else if (p.type === 'rocket') {
      const x = lerp(p.sx, p.tx, k), y = lerp(p.sy, p.ty, k);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(p.ty - p.sy, p.tx - p.sx));
      ctx.fillStyle = '#444'; ctx.fillRect(-5, -1.5, 10, 3);
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(-6, 0, 2.5, 0, 7); ctx.fill(); ctx.restore();
    } else if (p.type === 'shell') {
      const x = lerp(p.sx, p.tx, k), y = lerp(p.sy, p.ty, k);
      ctx.fillStyle = '#ffdd88'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
    } else {
      const x = lerp(p.sx, p.tx, k), y = lerp(p.sy, p.ty, k);
      const bx = lerp(p.sx, p.tx, Math.max(0, k - 0.35)), by = lerp(p.sy, p.ty, Math.max(0, k - 0.35));
      ctx.strokeStyle = p.type === 'flak' ? 'rgba(255,200,80,.9)' : 'rgba(255,240,170,.9)';
      ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  // parçacıklar
  for (const p of G.parts) {
    const a = Math.max(0, p.life / (p.max || 1));
    if (p.type === 'fire') {
      ctx.fillStyle = `rgba(255,${Math.round(120 + 120 * a)},40,${a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, 7); ctx.fill();
    } else if (p.type === 'smoke') {
      ctx.fillStyle = `rgba(70,70,70,${a * 0.45})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - a * 0.6), 0, 7); ctx.fill();
    } else if (p.type === 'debris') {
      ctx.fillStyle = '#333'; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    } else if (p.type === 'spark') {
      ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    } else if (p.type === 'wreck') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(G.sides[p.side].dir, 1); ctx.rotate(p.rot);
      ctx.filter = 'brightness(0.4)'; drawHeli(ctx, SIDE_COL[p.side], 0, false); ctx.restore();
    }
  }
  if (T.snow) {
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 60; i++) {
      const x = G.cam + ((i * 97 + G.t * 20 * (1 + (i % 3))) % (VW / SC + 40)) - 20;
      const y = -OFFY / SC + ((i * 53 + G.t * 40 * (1 + (i % 2))) % (WORLD_H + OFFY / SC));
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // hava saldırısı hedef rehberi
  if (strikeArmed) {
    ctx.fillStyle = 'rgba(255,211,77,.15)'; ctx.fillRect(G.cam, -OFFY / SC, VW / SC, WORLD_H + OFFY / SC);
  }
  ctx.restore();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (strikeArmed) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, VH / 2 - 18, VW, 36);
    ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Bombalanacak yere dokun', VW / 2, VH / 2);
  }
  renderMini();
}

function drawBase(i) {
  const s = G.sides[i]; const col = SIDE_COL[i]; const b = s.base;
  const x = BASE_X[i];
  ctx.save(); ctx.translate(x, GROUND); ctx.scale(s.dir, 1);
  const dmg = 1 - b.hp / b.max;
  // arka duvar
  ctx.fillStyle = '#5b5f66'; ctx.fillRect(-46, -58, 70, 58);
  ctx.fillStyle = '#4a4e55';
  for (let yy = -58; yy < 0; yy += 10) for (let xx = -46 + ((yy / 10) % 2 ? 0 : 7); xx < 24; xx += 14) ctx.fillRect(xx, yy, 13, 9);
  // ön bunker
  ctx.fillStyle = '#6b7079';
  ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-50, -38); ctx.lineTo(10, -38); ctx.lineTo(44, 0); ctx.fill();
  ctx.fillStyle = col.dark; ctx.fillRect(-50, -42, 62, 5);
  ctx.fillStyle = '#20242a'; ctx.fillRect(-10, -26, 20, 5);
  // kumbaralar
  ctx.fillStyle = '#b9a477';
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(28 + k * 6, -4 - (k % 2) * 6, 7, 4, 0, 0, 7); ctx.fill(); }
  // kule
  ctx.fillStyle = '#4c5058'; ctx.fillRect(-30, -78, 22, 36);
  ctx.fillStyle = col.main; ctx.fillRect(-34, -82, 30, 6);
  ctx.save(); ctx.translate(-18, -80); ctx.rotate(-(b.aim || 0));
  ctx.fillStyle = col.dark; ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#2f2f2f'; ctx.fillRect(2, -4, 20 + b.turret * 2, 3); if (b.turret >= 3) ctx.fillRect(2, -8, 18 + b.turret * 2, 2.5);
  if (b.flash > 0) { ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(26 + b.turret * 2, -3, 4, 0, 7); ctx.fill(); }
  ctx.restore();
  // bayrak
  ctx.fillStyle = '#ccc'; ctx.fillRect(-44, -118, 2, 60);
  const wv = Math.sin(G.t * 4) * 2;
  ctx.fillStyle = col.main;
  ctx.beginPath(); ctx.moveTo(-42, -118); ctx.quadraticCurveTo(-30, -118 + wv, -18, -114); ctx.lineTo(-18, -102); ctx.quadraticCurveTo(-30, -106 + wv, -42, -104); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-31, -110, 3, 0, 7); ctx.fill();
  // hasar
  if (dmg > 0.3) { ctx.fillStyle = 'rgba(20,20,20,.5)'; ctx.beginPath(); ctx.arc(-20, -30, 10 * dmg + 4, 0, 7); ctx.fill(); }
  if (dmg > 0.6) { ctx.fillStyle = 'rgba(20,20,20,.5)'; ctx.beginPath(); ctx.arc(0, -15, 12 * dmg, 0, 7); ctx.fill(); }
  ctx.restore();
  if (dmg > 0.4 && Math.random() < dmg * 0.3) G.parts.push({ type: 'smoke', x: x + rnd(-30, 20), y: GROUND - rnd(30, 60), vx: rnd(-5, 5), vy: -25, life: 1.2, max: 1.2, r: 6 });
  if (dmg > 0.7 && Math.random() < 0.2) G.parts.push({ type: 'fire', x: x + rnd(-30, 20), y: GROUND - rnd(20, 50), vx: 0, vy: -30, life: 0.4, max: 0.7, r: 4 });
}

function drawPlane(pl) {
  const col = SIDE_COL[pl.side];
  ctx.save(); ctx.translate(pl.x, pl.y); ctx.scale(Math.sign(pl.v), 1);
  ctx.fillStyle = col.dark;
  ctx.beginPath(); ctx.moveTo(-30, -2); ctx.lineTo(-38, -14); ctx.lineTo(-30, -14); ctx.lineTo(-20, -3); ctx.fill();
  ctx.fillStyle = col.main;
  ctx.beginPath(); ctx.moveTo(-32, -4); ctx.lineTo(24, -5); ctx.quadraticCurveTo(34, -1, 24, 3); ctx.lineTo(-30, 2); ctx.fill();
  ctx.fillStyle = col.dark; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(8, 0); ctx.lineTo(-10, 12); ctx.lineTo(-18, 12); ctx.fill();
  ctx.fillStyle = col.light; ctx.beginPath(); ctx.ellipse(16, -4, 6, 2.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,60,.8)'; ctx.beginPath(); ctx.arc(-34, 0, 3 + Math.random() * 2, 0, 7); ctx.fill();
  ctx.restore();
}

function renderMini() {
  const w = mini.width, h = mini.height;
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  mctx.fillStyle = '#0f151d'; mctx.fillRect(0, 0, w, h);
  const k = w / WORLD_W;
  mctx.fillStyle = '#2d3a2a'; mctx.fillRect(0, h * 0.7, w, h * 0.3);
  mctx.fillStyle = SIDE_COL[0].main; mctx.fillRect(BASE_X[0] * k - 4 * DPR, 0, 8 * DPR, h);
  mctx.fillStyle = SIDE_COL[1].main; mctx.fillRect(BASE_X[1] * k - 4 * DPR, 0, 8 * DPR, h);
  for (const u of G.units) {
    mctx.fillStyle = u.side === 0 ? SIDE_COL[0].light : SIDE_COL[1].light;
    const sz = (u.d.cls === 'inf' ? 2 : 3) * DPR;
    mctx.fillRect(u.x * k - sz / 2, u.d.cls === 'air' ? h * 0.2 : h * 0.55, sz, sz);
  }
  mctx.strokeStyle = 'rgba(255,255,255,.7)'; mctx.lineWidth = DPR;
  mctx.strokeRect(G.cam * k + 0.5, 0.5, (VW / SC) * k, h - 1);
}

// ---------- Giriş (dokunma / fare) ----------
let drag = null;
cv.addEventListener('pointerdown', (e) => {
  if (!G) return;
  cv.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, cam: G.cam, moved: false, vx: 0, lx: e.clientX, lt: performance.now() };
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || !G) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 8) drag.moved = true;
  if (drag.moved) {
    G.cam = clamp(drag.cam - dx / SC, 0, Math.max(0, WORLD_W - VW / SC));
    const now = performance.now();
    drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
    drag.lx = e.clientX; drag.lt = now;
  }
});
cv.addEventListener('pointerup', (e) => {
  if (!drag || !G) return;
  if (!drag.moved) {
    const r = cv.getBoundingClientRect();
    const wx = G.cam + (e.clientX - r.left) / SC;
    if (strikeArmed && !paused && !G.over) {
      if (G.sides[0].strikeT <= 0) callStrike(0, clamp(wx, 150, WORLD_W - 60));
      strikeArmed = false; refreshCards(true);
    }
  } else {
    camVel = -drag.vx * 1000 / SC;
  }
  drag = null;
});
cv.addEventListener('pointercancel', () => { drag = null; });
let camVel = 0;
mini.addEventListener('pointerdown', (e) => {
  if (!G) return;
  const r = mini.getBoundingClientRect();
  const wx = (e.clientX - r.left) / r.width * WORLD_W;
  G.cam = clamp(wx - VW / SC / 2, 0, Math.max(0, WORLD_W - VW / SC));
  camVel = 0;
});
window.addEventListener('keydown', (e) => {
  if (!G) return;
  if (e.key === 'ArrowLeft') G.cam = clamp(G.cam - 80, 0, WORLD_W - VW / SC);
  if (e.key === 'ArrowRight') G.cam = clamp(G.cam + 80, 0, WORLD_W - VW / SC);
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 6) { const k = LEVELS[G.lvl].units[n - 1]; if (k) cardAction(k); }
});
cv.addEventListener('wheel', (e) => {
  if (!G) return;
  G.cam = clamp(G.cam + (e.deltaX || e.deltaY) / SC, 0, Math.max(0, WORLD_W - VW / SC));
  e.preventDefault();
}, { passive: false });

// ---------- Kartlar (alt panel) ----------
let cardEls = {};
function iconCanvas(key, side = 0) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 76;
  const x = c.getContext('2d');
  x.scale(2, 2);
  const big = UNITS[key].cls !== 'inf';
  x.translate(32, key === 'heli' ? 20 : 35);
  const s = key === 'heli' ? 0.8 : big ? 0.85 : 1.25;
  x.scale(s, s);
  if (key === 'art') { x.translate(-8, 3); x.scale(0.85, 0.85); }
  drawUnitShape(x, key, SIDE_COL[side], 0.3, null);
  return c;
}
function buildCards() {
  const box = $('cards');
  box.innerHTML = ''; cardEls = {};
  const L = LEVELS[G.lvl];
  for (const k of L.units) {
    const el = document.createElement('button');
    el.className = 'card';
    el.appendChild(iconCanvas(k));
    el.insertAdjacentHTML('beforeend', `<span class="lv"></span><span class="nm">${UNITS[k].name}</span><span class="pr"></span><i class="cd"></i>`);
    el.addEventListener('click', () => cardAction(k));
    box.appendChild(el); cardEls[k] = el;
  }
  const extra = [];
  if (L.strike) extra.push(['strike', '✈', 'Bombardıman']);
  extra.push(['income', '💰', 'Gelir'], ['turret', '🛡', 'Üs Kulesi']);
  for (const [k, ic, nm] of extra) {
    const el = document.createElement('button');
    el.className = 'card';
    el.innerHTML = `<span class="big-ic">${ic}</span><span class="lv"></span><span class="nm">${nm}</span><span class="pr"></span><i class="cd"></i>`;
    el.addEventListener('click', () => cardAction(k));
    box.appendChild(el); cardEls[k] = el;
  }
  refreshCards(true);
}
function cardAction(k) {
  if (!G || paused || G.over) return;
  const s = G.sides[0];
  if (k === 'strike') {
    if (s.strikeT > 0) { toast(`Hava saldırısı ${Math.ceil(s.strikeT)} sn sonra hazır`); return; }
    strikeArmed = !strikeArmed; sfx('click'); refreshCards(true); return;
  }
  if (k === 'income') {
    const c = incomeCost(s.incomeLvl);
    if (s.incomeLvl >= 6) return toast('Gelir en üst seviyede');
    if (s.money < c) return toast('Yeterli para yok');
    s.money -= c; s.incomeLvl++; sfx('click'); toast(`Gelir arttı: +${Math.round(income(s))}/sn`);
    return;
  }
  if (k === 'turret') {
    const c = turretCost(s.base.turret);
    if (s.base.turret >= 5) return toast('Kule en üst seviyede');
    if (s.money < c) return toast('Yeterli para yok');
    s.money -= c; s.base.turret++;
    s.base.hp = Math.min(s.base.max, s.base.hp + s.base.max * 0.15);
    sfx('click'); toast(`Kule seviye ${s.base.turret} (+%15 onarım)`);
    return;
  }
  if (upgradeMode) {
    if (s.lv[k] >= MAX_LVL) return toast(`${UNITS[k].name} en üst seviyede`);
    const c = upCost(k, s.lv[k]);
    if (s.money < c) return toast('Yeterli para yok');
    s.money -= c; s.lv[k]++; sfx('click');
    toast(`${UNITS[k].name} seviye ${s.lv[k]}!`);
    return;
  }
  if (s.cd[k] > 0) return;
  if (s.money < UNITS[k].cost) return;
  if (spawn(0, k)) sfx('click');
}
let lastCardSig = '';
function refreshCards(force) {
  if (!G) return;
  const s = G.sides[0];
  for (const k in cardEls) {
    const el = cardEls[k];
    let price = '', lv = '', cdFrac = 0, poor = false, max = false;
    if (k === 'strike') {
      price = s.strikeT > 0 ? `${Math.ceil(s.strikeT)} sn` : 'HAZIR';
      cdFrac = s.strikeT / STRIKE_CD;
      el.classList.toggle('armed', strikeArmed);
    } else if (k === 'income') {
      max = s.incomeLvl >= 6; const c = incomeCost(s.incomeLvl);
      price = max ? 'MAKS' : `$${c}`; poor = !max && s.money < c; lv = `Sv${s.incomeLvl}`;
    } else if (k === 'turret') {
      max = s.base.turret >= 5; const c = turretCost(s.base.turret);
      price = max ? 'MAKS' : `$${c}`; poor = !max && s.money < c; lv = `Sv${s.base.turret}`;
    } else if (upgradeMode) {
      max = s.lv[k] >= MAX_LVL; const c = upCost(k, s.lv[k]);
      price = max ? 'MAKS' : `↑ $${c}`; poor = !max && s.money < c; lv = `Sv${s.lv[k]}`;
    } else {
      price = `$${UNITS[k].cost}`; poor = s.money < UNITS[k].cost; lv = s.lv[k] > 1 ? `Sv${s.lv[k]}` : '';
      cdFrac = s.cd[k] / UNITS[k].cd;
    }
    const sig = price + lv + poor + max + upgradeMode + Math.round(cdFrac * 40);
    if (!force && el._sig === sig) continue;
    el._sig = sig;
    el.querySelector('.pr').textContent = price;
    el.querySelector('.lv').textContent = lv;
    el.querySelector('.cd').style.height = `${Math.round(cdFrac * 100)}%`;
    el.classList.toggle('poor', poor);
    el.classList.toggle('max', max);
    el.classList.toggle('up', upgradeMode && UNITS[k] != null);
  }
}

// ---------- HUD ----------
let lastHud = 0;
function hud() {
  const [p, e] = G.sides;
  $('moneyVal').textContent = Math.floor(p.money);
  $('incomeVal').textContent = `+${Math.round(income(p))}/sn`;
  $('hpMine').style.width = `${(p.base.hp / p.base.max) * 100}%`;
  $('hpFoe').style.width = `${(e.base.hp / e.base.max) * 100}%`;
  refreshCards(false);
}

let toastTimer = 0;
function toast(msg, ms = 1500) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- Ekranlar ----------
const SCREENS = { menu: 'scrMenu', levels: 'scrLevels', help: 'scrHelp', pause: 'scrPause', end: 'scrEnd' };
function showScreen(name) {
  for (const k in SCREENS) $(SCREENS[k]).classList.toggle('show', k === name);
  if (name === 'levels') buildLevels();
}
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { sfx('click'); showScreen(b.dataset.go); }));

function buildLevels() {
  const g = $('levelGrid'); g.innerHTML = '';
  LEVELS.forEach((L, i) => {
    const locked = i + 1 > save.unlocked;
    const st = save.stars[i] || 0;
    const b = document.createElement('button');
    b.className = 'lvl' + (locked ? ' locked' : '');
    b.innerHTML = `<b>${locked ? '🔒' : i + 1}</b><span>${L.name}</span><span class="st">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`;
    b.addEventListener('click', () => { if (!locked) { sfx('click'); startLevel(i); } });
    g.appendChild(b);
  });
}

function endLevel(win) {
  if (!G) return;
  paused = true;
  const p = G.sides[0];
  const frac = p.base.hp / p.base.max;
  const stars = win ? (frac > 0.66 ? 3 : frac > 0.33 ? 2 : 1) : 0;
  if (win) {
    save.stars[G.lvl] = Math.max(save.stars[G.lvl] || 0, stars);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, G.lvl + 2));
    persist();
  }
  $('endTitle').textContent = win ? 'ZAFER!' : 'YENİLGİ';
  $('endStars').innerHTML = win ? [0, 1, 2].map((i) => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('') : '';
  const mins = Math.floor(G.t / 60), secs = Math.floor(G.t % 60);
  $('endText').textContent = win
    ? (G.lvl === LEVELS.length - 1 ? 'Tüm cepheleri kazandın! Komutan sensin.' : `Düşman üssü yıkıldı. Süre ${mins}:${String(secs).padStart(2, '0')}, ${p.kills} düşman etkisiz.`)
    : 'Üssün düştü. Birlik karışımını değiştirip tekrar dene!';
  $('btnNext').style.display = win && G.lvl < LEVELS.length - 1 ? '' : 'none';
  showScreen('end');
}

$('btnPause').addEventListener('click', () => { if (!G || G.over) return; paused = true; showScreen('pause'); });
$('btnResume').addEventListener('click', () => { paused = false; showScreen(null); });
$('btnRestart').addEventListener('click', () => startLevel(G.lvl));
$('btnQuit').addEventListener('click', () => { paused = true; showScreen('levels'); });
$('btnRetry').addEventListener('click', () => startLevel(G.lvl));
$('btnNext').addEventListener('click', () => startLevel(G.lvl + 1));
$('btnEndMenu').addEventListener('click', () => showScreen('levels'));
$('btnSpeed').addEventListener('click', () => { speed = speed === 1 ? 2 : 1; $('btnSpeed').textContent = `x${speed}`; });
$('btnMode').addEventListener('click', () => {
  upgradeMode = !upgradeMode; strikeArmed = false;
  $('btnMode').classList.toggle('on', upgradeMode);
  sfx('click');
  if (upgradeMode) toast('Geliştirme modu: birlik kartına dokun');
  refreshCards(true);
});
const soundLabel = () => { $('btnSound').textContent = `Ses: ${save.sound ? 'Açık' : 'Kapalı'}`; };
$('btnSound').addEventListener('click', () => { save.sound = !save.sound; persist(); soundLabel(); });
soundLabel();

// ---------- Ana döngü ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (G) {
    if (!paused) {
      const steps = speed;
      for (let i = 0; i < steps; i++) update(dt);
    }
    if (!drag && Math.abs(camVel) > 5) {
      G.cam = clamp(G.cam + camVel * dt, 0, Math.max(0, WORLD_W - VW / SC));
      camVel *= Math.pow(0.04, dt);
    } else if (!drag) camVel = 0;
    render();
    if (now - lastHud > 100) { hud(); lastHud = now; }
  } else {
    drawMenuBg(now / 1000);
  }
  requestAnimationFrame(frame);
}

// Menü arka planı: küçük canlı sahne
function drawMenuBg(t) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#151c26'; ctx.fillRect(0, 0, VW, VH);
}

resize();
requestAnimationFrame(frame);
