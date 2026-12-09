(function () {
'use strict';
if (window.HotChocolateGame) return;
/* ---------------------------------------------------------------------------
   Core: constants, helpers, storage and the sound engine.
   All drawing happens in a fixed 800 x 1000 "world"; the canvas is scaled to fit.
--------------------------------------------------------------------------- */
const W = 800, H = 1000;
const CX = 400;
// Paper cup (perspective ellipses: RY = RX * K)
const RIM_Y = 470, RX = 150, RY = 45;
const BASE_Y = 835, BRX = 106, BRY = 32;
const CUP_H = BASE_Y - RIM_Y;
const K = RY / RX;
const TAU = Math.PI * 2;
// Marshmallow collar sits on the rim
const COLLAR_RX = RX + 7, COLLAR_RY = RY + 2.5, COLLAR_Y = RIM_Y - 9, TUBE_R = 31;
const NSEG = 72;
// Whipped cream swirl
const CREAM_BASE_Y = RIM_Y + 2, CREAM_RB = 106, CREAM_H = 172, CREAM_LOOPS = 3.4, CREAM_T = 54;
const ROPE_MAX = 420;
// Targets
const POUR_ZONE = [0.86, 0.95], FILL_LINE = 0.905;
const CREAM_ZONE = [0.88, 1.1], CREAM_MAX = 1.45;
const PIPE_W = TAU / 2.5; // ideal piping speed: one lap in 2.5 s
const RIM_LEN = (() => { let L = 0; for (let i = 0; i < 360; i++) { const a = (i + .5) / 360 * TAU; L += Math.hypot(Math.sin(a), K * Math.cos(a)) * COLLAR_RX * TAU / 360; } return L / TAU; })(); // rim length per radian, on average
const SAUCER = { x: 668, y: 884 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeOutBack = (t) => { t = clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
function wrapAng(a) { a %= TAU; return a < 0 ? a + TAU : a; }
function mix(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
function rgb(c, a) { return a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function ramp(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) { const a = stops[i - 1], b = stops[i]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }
  }
  return stops[stops.length - 1][1];
}
// Marshmallow colour by toast level: raw white -> golden -> brown -> burnt
const TOAST = [
  [0, [253, 250, 244]], [0.22, [250, 238, 215]], [0.42, [243, 211, 156]], [0.62, [226, 166, 92]],
  [0.82, [196, 122, 58]], [1.02, [146, 82, 36]], [1.18, [86, 48, 26]], [1.4, [38, 26, 20]],
];
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

const store = {
  get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
};
const mq = (q) => { try { return window.matchMedia(q).matches; } catch (e) { return false; } };
const REDUCED = mq('(prefers-reduced-motion: reduce)');
const COARSE = mq('(pointer: coarse)');
const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } };

/* ---------------------------------------------------------------------------
   Sound: everything is synthesised with Web Audio, so there are no files to host.
--------------------------------------------------------------------------- */
class Sfx {
  constructor() { this.ctx = null; this.loops = {}; this.muted = store.get('hcg-muted') === '1'; }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this._setup();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  _setup() {
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    this.master.connect(comp); comp.connect(c.destination);
    const len = c.sampleRate * 2;
    const white = c.createBuffer(1, len, c.sampleRate), wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    const brown = c.createBuffer(1, len, c.sampleRate), bd = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.white = white; this.brown = brown;
    this.loops.pour = this._loop(white, 'bandpass', 900, 1.4);
    this.loops.squeeze = this._loop(brown, 'lowpass', 380, 0.8);
    this.loops.roar = this._loop(brown, 'lowpass', 650, 0.9);
    this.loops.flame = this._loop(white, 'bandpass', 1800, 0.6);
    this.loops.sizzle = this._loop(white, 'highpass', 4200, 0.7);
    this.loops.hiss = this._loop(white, 'bandpass', 5200, 0.9);
  }
  _loop(buf, type, freq, q) {
    const c = this.ctx, s = c.createBufferSource();
    s.buffer = buf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(0, Math.random() * 1.5);
    return { s, f, g };
  }
  set(name, vol, freq) {
    const L = this.loops[name]; if (!L) return;
    const t = this.ctx.currentTime;
    L.g.gain.setTargetAtTime(vol, t, 0.04);
    if (freq) L.f.frequency.setTargetAtTime(freq, t, 0.06);
  }
  hush() { for (const k in this.loops) this.set(k, 0); }
  tone(freq, dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const v = o.vol == null ? 0.15 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  burst(dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const s = c.createBufferSource(); s.buffer = o.brown ? this.brown : this.white;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + dur);
    const g = c.createGain(), v = o.vol == null ? 0.2 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  // Named effects
  tick() { this.tone(1900, 0.035, { type: 'triangle', vol: 0.05 }); }
  glug(level) { const f = 170 + level * 330; this.tone(f, 0.11, { vol: 0.13, slide: f * 0.62 }); }
  splat() { this.burst(0.12, { type: 'lowpass', freq: 700, sweep: 200, vol: 0.14, brown: true }); }
  pop() { this.tone(520, 0.07, { slide: 980, vol: 0.07 }); }
  ignite() { this.burst(0.025, { type: 'highpass', freq: 3200, vol: 0.3 }); this.burst(0.4, { freq: 300, sweep: 1700, vol: 0.22, delay: 0.02 }); }
  crackle() { this.burst(0.018, { type: 'highpass', freq: 2600 + Math.random() * 2000, vol: 0.12 + Math.random() * 0.1 }); }
  shake() { this.burst(0.05, { type: 'highpass', freq: 4800, vol: 0.09 }); this.burst(0.03, { freq: 2200, vol: 0.05, delay: 0.02 }); }
  squish() { this.burst(0.18, { type: 'lowpass', freq: 1100, sweep: 260, vol: 0.28, brown: true }); }
  crunch() { for (let i = 0; i < 4; i++) this.burst(0.03, { freq: 1800 + i * 500, vol: 0.12, delay: i * 0.035 }); }
  whoosh() { this.burst(0.35, { freq: 260, sweep: 1900, vol: 0.12, q: 0.7 }); }
  warn() { this.tone(330, 0.12, { type: 'square', vol: 0.04 }); this.tone(262, 0.16, { type: 'square', vol: 0.04, delay: 0.1 }); }
  chime() {
    this.tone(1046.5, 0.55, { vol: 0.11 }); this.tone(2093, 0.3, { vol: 0.03 });
    this.tone(1568, 0.7, { vol: 0.1, delay: 0.09 }); this.tone(3136, 0.35, { vol: 0.025, delay: 0.09 });
  }
  star(i) { this.tone(1318.5 * Math.pow(1.122, i), 0.35, { vol: 0.08, type: 'triangle' }); }
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, 0.55, { vol: 0.09, type: 'triangle', delay: i * 0.1 });
      this.tone(f * 2, 0.4, { vol: 0.025, delay: i * 0.1 });
    });
    for (let i = 0; i < 10; i++) this.tone(2400 + Math.random() * 2400, 0.2, { vol: 0.02, delay: 0.5 + i * 0.05 });
  }
  setMuted(m) {
    this.muted = m; store.set('hcg-muted', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.03);
  }
  suspend() { if (this.ctx && this.ctx.state === 'running') { this.hush(); this.ctx.suspend().catch(() => {}); } }
}
const sfx = new Sfx();

/* ---------------------------------------------------------------------------
   Art: cached layers (backdrop, cup, vignette), the printed cup wrap,
   marshmallow sprites and the hand-held tools.
--------------------------------------------------------------------------- */

// ---- Printed paper-cup wrap (an original winter scene, wrapped round the cup) ----
function star4(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath();
  g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s);
  g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill();
}
function pine(g, x, base, h, r) {
  g.fillStyle = '#3d2a1c'; g.fillRect(x - 2, base - h * 0.12, 4, h * 0.14);
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const y0 = base - h * 0.1 - i * h * 0.27, w = h * (0.36 - i * 0.08), th = h * 0.42;
    g.fillStyle = i % 2 ? '#2f6045' : '#285338';
    g.beginPath(); g.moveTo(x - w, y0); g.lineTo(x, y0 - th); g.lineTo(x + w, y0); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(x - w * 0.42, y0 - th * 0.58); g.lineTo(x, y0 - th); g.lineTo(x + w * 0.42, y0 - th * 0.58);
    g.quadraticCurveTo(x + w * 0.2, y0 - th * 0.5, x, y0 - th * 0.6); g.quadraticCurveTo(x - w * 0.2, y0 - th * 0.5, x - w * 0.42, y0 - th * 0.58); g.fill();
  }
}
function makeCupTexture() {
  const S = 2, TW = 760, TH = CUP_H;
  const c = mkCanvas(TW * S, TH * S), g = c.getContext('2d');
  g.scale(S, S);
  const r = rng(11);
  g.fillStyle = '#f7f2e8'; g.fillRect(0, 0, TW, TH);
  const top = 20, hor = 176;
  let gr = g.createLinearGradient(0, top, 0, hor + 20);
  gr.addColorStop(0, '#506487'); gr.addColorStop(0.6, '#8395b2'); gr.addColorStop(1, '#b5c2d4');
  g.fillStyle = gr; g.fillRect(0, top, TW, hor - top + 40);
  for (let i = 0; i < 40; i++) star4(g, r() * TW, top + 8 + r() * (hor - top - 70), 1.6 + r() * 3.6, r() < 0.8 ? '#f7dc93' : '#ffffff');
  // crescent moon
  g.fillStyle = '#f8e3a6'; g.beginPath(); g.arc(560, 62, 15, 0, TAU); g.fill();
  g.fillStyle = '#5a6e90'; g.beginPath(); g.arc(567, 57, 13, 0, TAU); g.fill();
  // mountains, two layers
  const range = (yb, hMin, hMax, light, shade, seed) => {
    const q = rng(seed); let x = -40;
    while (x < TW + 40) {
      const w = 70 + q() * 90, h = hMin + q() * (hMax - hMin), px = x + w / 2;
      g.fillStyle = light; g.beginPath(); g.moveTo(x, yb); g.lineTo(px, yb - h); g.lineTo(x + w, yb); g.fill();
      g.fillStyle = shade; g.beginPath(); g.moveTo(px, yb - h); g.lineTo(x + w, yb);
      g.lineTo(px + w * 0.12, yb); g.lineTo(px + w * 0.05, yb - h * 0.55); g.lineTo(px + w * 0.14, yb - h * 0.3); g.closePath(); g.fill();
      x += w * 0.62;
    }
  };
  range(hor + 8, 50, 95, '#e2e9f1', '#b6c3d4', 4);
  range(hor + 18, 30, 62, '#f4f7fa', '#c9d3df', 9);
  // snowy hills
  g.fillStyle = '#fdfdfe'; g.beginPath(); g.moveTo(0, hor + 40);
  for (let x = 0; x <= TW; x += 10) g.lineTo(x, hor + 22 + Math.sin(x * 0.012) * 10 + Math.sin(x * 0.031 + 1) * 5);
  g.lineTo(TW, TH); g.lineTo(0, TH); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(110,130,165,.35)'; g.lineWidth = 1.5; g.beginPath();
  for (let x = 0; x <= TW; x += 10) { const y = hor + 22 + Math.sin(x * 0.012) * 10 + Math.sin(x * 0.031 + 1) * 5; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  // pines
  [[40, 62], [96, 44], [150, 70], [250, 52], [300, 80], [455, 58], [505, 74], [560, 46], [640, 66], [700, 52]].forEach(([x, h]) => {
    const base = hor + 30 + Math.sin(x * 0.012) * 10; pine(g, x, base, h, r);
  });
  // little red cottage with a lit window
  const hx = 372, hy = hor + 34;
  g.fillStyle = '#b3352c'; g.fillRect(hx - 24, hy - 30, 48, 30);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(hx - 32, hy - 28); g.lineTo(hx, hy - 54); g.lineTo(hx + 32, hy - 28); g.closePath(); g.fill();
  g.fillStyle = '#ffd56b'; g.fillRect(hx - 15, hy - 22, 10, 9); g.fillRect(hx + 6, hy - 22, 10, 9);
  g.fillStyle = '#6b2a20'; g.fillRect(hx - 4, hy - 14, 8, 14);
  // falling snow on the paper
  for (let i = 0; i < 70; i++) {
    const x = r() * TW, y = hor + 70 + r() * 100;
    g.fillStyle = r() < 0.5 ? 'rgba(150,172,204,.55)' : 'rgba(176,52,44,.25)';
    g.beginPath(); g.arc(x, y, 1.2 + r() * 2, 0, TAU); g.fill();
  }
  // greeting (wraps round the front of the cup)
  g.fillStyle = '#a8322d'; g.font = '600 21px Fraunces, Georgia, "Times New Roman", serif';
  g.textBaseline = 'middle';
  const msg = 'VESELÉ VÁNOCE', sp = 5;
  let tw = 0; for (const ch of msg) tw += g.measureText(ch).width + sp;
  let x = TW / 2 - tw / 2;
  for (const ch of msg) { g.fillText(ch, x, 292); x += g.measureText(ch).width + sp; }
  star4(g, TW / 2 - tw / 2 - 18, 292, 6, '#c9963d'); star4(g, TW / 2 + tw / 2 + 12, 292, 6, '#c9963d');
  g.fillStyle = '#a8322d'; g.fillRect(0, 322, TW, 6);
  g.fillStyle = '#c9963d'; g.fillRect(0, 332, TW, 2);
  return c;
}

// ---- Cup geometry helpers. th = 0 is the front-centre of the cup. ----
const cupR = (v) => RX + (BRX - RX) * (v / CUP_H);
const cupRY = (v) => RY + (BRY - RY) * (v / CUP_H);
function cupPt(v, th) { return [CX + cupR(v) * Math.sin(th), RIM_Y + v + cupRY(v) * Math.cos(th)]; }
function cupBodyPath(g) {
  g.beginPath();
  g.moveTo(CX - RX, RIM_Y);
  g.lineTo(CX - BRX, BASE_Y);
  g.ellipse(CX, BASE_Y, BRX, BRY, 0, Math.PI, 0, true);
  g.lineTo(CX + RX, RIM_Y);
  g.ellipse(CX, RIM_Y, RX, RY, 0, 0, Math.PI, false);
  g.closePath();
}
function drawCupBody(g, tex) {
  g.save(); cupBodyPath(g); g.clip();
  const NS = 150, TW = tex.width, TH = tex.height;
  for (let i = 0; i < NS; i++) {
    const t0 = -Math.PI / 2 + (Math.PI * i) / NS, t1 = -Math.PI / 2 + (Math.PI * (i + 1)) / NS;
    const u0 = (TW * i) / NS, du = TW / NS;
    const sw = Math.min(du + 2, TW - u0);
    const p00 = cupPt(0, t0), p10 = cupPt(0, t1), p01 = cupPt(CUP_H, t0);
    g.save();
    g.transform((p10[0] - p00[0]) / du, (p10[1] - p00[1]) / du, (p01[0] - p00[0]) / TH, (p01[1] - p00[1]) / TH, p00[0], p00[1]);
    g.drawImage(tex, u0, 0, sw, TH, 0, 0, sw, TH);
    g.restore();
  }
  // cylinder lighting, strip by strip
  for (let i = 0; i < NS; i++) {
    const t0 = -Math.PI / 2 + (Math.PI * i) / NS, t1 = -Math.PI / 2 + (Math.PI * (i + 1.2)) / NS, tm = (t0 + t1) / 2;
    const dif = Math.max(0, Math.cos(tm + 0.55));
    const shade = 0.5 * Math.pow(1 - dif, 1.4);
    const spec = Math.exp(-Math.pow((tm + 0.42) / 0.11, 2)) * 0.32;
    const rim = Math.exp(-Math.pow((tm - 1.36) / 0.13, 2)) * 0.28;
    const a = cupPt(-2, t0), b = cupPt(-2, t1), c = cupPt(CUP_H + 4, t1), d = cupPt(CUP_H + 4, t0);
    const quad = (col) => { g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.fill(); };
    if (shade > 0.005) quad(`rgba(38,22,12,${shade})`);
    if (spec > 0.005) quad(`rgba(255,252,245,${spec})`);
    if (rim > 0.005) quad(`rgba(255,170,90,${rim})`);
  }
  const gr = g.createLinearGradient(0, RIM_Y - 10, 0, BASE_Y + BRY);
  gr.addColorStop(0, 'rgba(40,20,10,.35)'); gr.addColorStop(0.1, 'rgba(40,20,10,0)');
  gr.addColorStop(0.86, 'rgba(40,20,10,0)'); gr.addColorStop(1, 'rgba(30,15,8,.4)');
  g.fillStyle = gr; g.fillRect(CX - RX - 5, RIM_Y - 10, RX * 2 + 10, CUP_H + 60);
  g.restore();
  g.save(); cupBodyPath(g); g.strokeStyle = 'rgba(70,45,28,.35)'; g.lineWidth = 1.5; g.stroke(); g.restore();
}

// ---- Backdrop: an evening Christmas market, painted small then scaled up so it reads as out of focus ----
function paintMarket(g) {
  const r = rng(3);
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#0b1613'); gr.addColorStop(0.42, '#152019'); gr.addColorStop(0.72, '#2b1f16'); gr.addColorStop(1, '#1a120c');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // twin gothic spires in the distance (a nod to Old Town Square)
  const spire = (x, w, top) => {
    g.fillStyle = '#0d1714';
    g.fillRect(x - w / 2, top + 120, w, 600);
    g.beginPath(); g.moveTo(x - w / 2 - 6, top + 124); g.lineTo(x, top); g.lineTo(x + w / 2 + 6, top + 124); g.fill();
    for (const dx of [-w / 2, w / 2]) { g.beginPath(); g.moveTo(x + dx - 7, top + 140); g.lineTo(x + dx, top + 85); g.lineTo(x + dx + 7, top + 140); g.fill(); }
    g.fillStyle = 'rgba(255,190,110,.35)'; g.fillRect(x - 5, top + 170, 10, 22);
  };
  spire(585, 44, 70); spire(680, 40, 92);
  g.fillStyle = '#0f1a16'; g.fillRect(540, 300, 190, 460);
  // warm glow of the market
  gr = g.createRadialGradient(420, 640, 30, 420, 640, 560);
  gr.addColorStop(0, 'rgba(255,170,80,.42)'); gr.addColorStop(0.5, 'rgba(255,140,60,.12)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // Christmas tree, left
  const tx = 120;
  for (let i = 0; i < 6; i++) {
    const y = 160 + i * 95, w = 50 + i * 38;
    g.fillStyle = i % 2 ? '#1d3b2b' : '#183223';
    g.beginPath(); g.moveTo(tx - w, y + 120); g.lineTo(tx, y - 20); g.lineTo(tx + w, y + 120); g.fill();
  }
  g.fillStyle = '#f5c76a'; star4(g, tx, 135, 22, '#f8d277');
  // wooden stalls
  const stall = (x, y, w, h, roof) => {
    g.fillStyle = '#3a2517'; g.fillRect(x, y, w, h);
    g.fillStyle = '#26170e'; g.beginPath(); g.moveTo(x - 18, y + 6); g.lineTo(x + w / 2, y - roof); g.lineTo(x + w + 18, y + 6); g.fill();
    g.strokeStyle = '#e8eef0'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 16, y + 2); g.lineTo(x + w / 2, y - roof + 4); g.lineTo(x + w + 16, y + 2); g.stroke();
    gr = g.createLinearGradient(0, y + 30, 0, y + h * 0.6);
    gr.addColorStop(0, '#ffcf7d'); gr.addColorStop(1, '#d9772c');
    g.fillStyle = gr; g.fillRect(x + 12, y + 30, w - 24, h * 0.42);
    g.fillStyle = '#5a1f17'; g.fillRect(x + 8, y + 26 + h * 0.42, w - 16, 10);
  };
  stall(230, 520, 190, 230, 70);
  stall(470, 560, 230, 200, 60);
  stall(-60, 600, 160, 180, 50);
  // people-ish silhouettes
  for (let i = 0; i < 9; i++) {
    const x = 160 + r() * 560, y = 700 + r() * 40, s = 0.8 + r() * 0.5;
    g.fillStyle = '#120c09';
    g.beginPath(); g.ellipse(x, y - 64 * s, 13 * s, 15 * s, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(x, y, 30 * s, 52 * s, 0, 0, TAU); g.fill();
  }
}
function makeLights() {
  const r = rng(21), out = [];
  const strand = (x0, y0, x1, y1, sag, n) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t) + sag * 4 * t * (1 - t);
      const pal = [[255, 206, 120], [255, 178, 92], [255, 222, 160], [255, 120, 90], [255, 206, 120]];
      out.push({ x, y, r: 9 + r() * 9, c: pal[(r() * pal.length) | 0], ph: r() * TAU, sp: 0.6 + r() * 1.4 });
    }
  };
  strand(-30, 40, 830, 110, 110, 17);
  strand(-30, 190, 830, 150, 70, 14);
  // a few big out-of-focus orbs
  for (let i = 0; i < 6; i++) out.push({ x: r() * W, y: 280 + r() * 380, r: 26 + r() * 30, c: [255, 190, 110], ph: r() * TAU, sp: 0.3, big: 1 });
  return out;
}
function drawLights(g, lights, t) {
  for (const L of lights) {
    const tw = 0.72 + 0.28 * Math.sin(t * L.sp + L.ph);
    const a = (L.big ? 0.1 : 0.55) * tw;
    const gr = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
    gr.addColorStop(0, rgb(L.c, a)); gr.addColorStop(0.55, rgb(L.c, a * 0.75)); gr.addColorStop(1, rgb(L.c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(L.x, L.y, L.r, 0, TAU); g.fill();
  }
}
function drawCounter(g) {
  // wooden counter top
  let gr = g.createLinearGradient(0, 768, 0, 952);
  gr.addColorStop(0, '#4a2e1a'); gr.addColorStop(0.35, '#6e4426'); gr.addColorStop(1, '#8b5a33');
  g.fillStyle = gr; g.fillRect(0, 768, W, 186);
  const r = rng(5);
  const seams = [786, 806, 832, 864, 902, 948];
  for (let i = 0; i < seams.length - 1; i++) {
    const y0 = seams[i], y1 = seams[i + 1];
    for (let k = 0; k < 7; k++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '40,22,10' : '255,214,160'},${0.04 + r() * 0.05})`;
      g.lineWidth = 0.8 + r() * 1.2;
      const y = lerp(y0, y1, r());
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x * 0.01 + k) * (y1 - y0) * 0.12);
      g.stroke();
    }
    g.fillStyle = 'rgba(30,16,8,.55)'; g.fillRect(0, y1 - 1, W, 1.6);
    g.fillStyle = 'rgba(255,214,160,.07)'; g.fillRect(0, y1 + 0.6, W, 1.2);
    const jx = r() * W; g.fillStyle = 'rgba(30,16,8,.5)'; g.fillRect(jx, y0, 1.5, y1 - y0);
  }
  // warm pool of light around the cup
  gr = g.createRadialGradient(CX, 850, 10, CX, 850, 380);
  gr.addColorStop(0, 'rgba(255,196,130,.22)'); gr.addColorStop(1, 'rgba(255,196,130,0)');
  g.fillStyle = gr; g.fillRect(0, 768, W, 186);
  // front edge + face
  g.fillStyle = '#b37a47'; g.fillRect(0, 950, W, 5);
  gr = g.createLinearGradient(0, 955, 0, H);
  gr.addColorStop(0, '#3f2716'); gr.addColorStop(1, '#22150c');
  g.fillStyle = gr; g.fillRect(0, 955, W, H - 955);
  // back edge soft shadow
  gr = g.createLinearGradient(0, 760, 0, 790);
  gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 766, W, 26);
  // saucer for the wafer
  g.save();
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(SAUCER.x + 8, SAUCER.y + 10, 82, 22, 0, 0, TAU); g.fill();
  gr = g.createLinearGradient(SAUCER.x - 80, 0, SAUCER.x + 80, 0);
  gr.addColorStop(0, '#d9d2c6'); gr.addColorStop(0.4, '#fbf8f2'); gr.addColorStop(1, '#bdb4a6');
  g.fillStyle = gr; g.beginPath(); g.ellipse(SAUCER.x, SAUCER.y, 78, 20, 0, 0, TAU); g.fill();
  g.strokeStyle = '#a8322d'; g.lineWidth = 2; g.beginPath(); g.ellipse(SAUCER.x, SAUCER.y, 66, 15, 0, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(120,100,80,.25)'; g.beginPath(); g.ellipse(SAUCER.x, SAUCER.y + 2, 44, 10, 0, 0, TAU); g.fill();
  g.restore();
}
function drawCupShadow(g) {
  g.save(); g.translate(CX + 22, BASE_Y + 6); g.scale(1, 0.24);
  const gr = g.createRadialGradient(0, 0, 20, 0, 0, 175);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 175, 0, TAU); g.fill();
  g.restore();
}

// Build the pixel-perfect cached layers for a given scale (device pixels per world unit).
let _cupTex = null, _market = null;
function buildLayers(scale) {
  const pw = Math.round(W * scale), ph = Math.round(H * scale);
  if (!_cupTex) _cupTex = makeCupTexture();
  if (!_market) {
    // paint small, upscale twice: a cheap, cross-browser blur
    const a = mkCanvas(W / 5, H / 5), ag = a.getContext('2d'); ag.scale(1 / 5, 1 / 5); paintMarket(ag);
    const b = mkCanvas(W / 2.5, H / 2.5), bg = b.getContext('2d'); bg.imageSmoothingQuality = 'high'; bg.drawImage(a, 0, 0, b.width, b.height);
    _market = b;
  }
  const bgL = mkCanvas(pw, ph), g = bgL.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(_market, 0, 0, pw, ph);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  drawCounter(g); drawCupShadow(g);
  const cupL = mkCanvas(pw, ph), cg = cupL.getContext('2d');
  cg.imageSmoothingQuality = 'high'; cg.setTransform(scale, 0, 0, scale, 0, 0);
  drawCupBody(cg, _cupTex);
  return { bg: bgL, cup: cupL, scale };
}
function resetArtCaches() { _cupTex = null; }

// ---- Marshmallow sprites, one per toast level ----
let _balls = null;
function balls() {
  if (_balls) return _balls;
  const N = 56, SZ = 120; _balls = [];
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * 1.45, base = ramp(TOAST, t);
    const c = mkCanvas(SZ, SZ), g = c.getContext('2d'), R = SZ / 2 - 1;
    const hi = mix(base, [255, 255, 255], 0.5 - Math.min(t, 1.2) * 0.25);
    const lo = mix(base, [48, 26, 14], 0.42);
    const gr = g.createRadialGradient(SZ / 2 - R * 0.3, SZ / 2 - R * 0.42, R * 0.04, SZ / 2, SZ / 2, R);
    gr.addColorStop(0, rgb(hi)); gr.addColorStop(0.5, rgb(base)); gr.addColorStop(0.88, rgb(mix(base, lo, 0.6))); gr.addColorStop(1, rgb(lo));
    g.fillStyle = gr; g.beginPath(); g.arc(SZ / 2, SZ / 2, R, 0, TAU); g.fill();
    _balls.push(c);
  }
  return _balls;
}

// ---- Tools ----
function metalGrad(g, x0, x1) {
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, '#565d64'); gr.addColorStop(0.12, '#b9c1c8'); gr.addColorStop(0.3, '#f6f9fb');
  gr.addColorStop(0.45, '#9aa3ab'); gr.addColorStop(0.72, '#4b5259'); gr.addColorStop(0.88, '#aeb6bd'); gr.addColorStop(1, '#5f666d');
  return gr;
}
// Milk jug: (x, y) is the spout tip; ang tips it towards the cup.
function drawJug(g, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(-ang * Math.PI / 180);
  // handle
  g.strokeStyle = '#6d757c'; g.lineWidth = 13; g.lineCap = 'round';
  g.beginPath(); g.moveTo(140, 40); g.bezierCurveTo(196, 44, 198, 118, 150, 126); g.stroke();
  g.strokeStyle = '#c6cdd3'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(143, 38); g.bezierCurveTo(192, 42, 192, 112, 152, 121); g.stroke();
  // body
  g.fillStyle = metalGrad(g, 10, 156);
  g.beginPath(); g.moveTo(16, 10); g.lineTo(140, 10); g.lineTo(156, 168); g.ellipse(84, 168, 72, 15, 0, 0, Math.PI, false); g.lineTo(16, 10); g.fill();
  // spout
  g.fillStyle = '#d8dee3';
  g.beginPath(); g.moveTo(24, 2); g.quadraticCurveTo(6, 2, -4, -5); g.lineTo(0, 0); g.quadraticCurveTo(10, 14, 28, 24); g.fill();
  // rim and chocolate inside
  g.fillStyle = '#2f170c'; g.beginPath(); g.ellipse(78, 10, 62, 12, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(120,70,40,.5)'; g.beginPath(); g.ellipse(70, 8, 40, 5, 0, 0, TAU); g.fill();
  g.strokeStyle = '#e9eef1'; g.lineWidth = 4; g.beginPath(); g.ellipse(78, 10, 62, 12, 0, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(40, 30, 6, 120);
  g.restore();
}
// Piping bag: nozzle tip at (x, y)
function drawBag(g, x, y, lean, squeeze) {
  g.save(); g.translate(x, y); g.rotate(lean);
  const s = 1 - squeeze * 0.06;
  // bag
  g.save(); g.scale(s, 1);
  const gr = g.createLinearGradient(-50, 0, 50, 0);
  gr.addColorStop(0, 'rgba(236,230,222,.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,.98)'); gr.addColorStop(1, 'rgba(206,198,188,.95)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(-12, -24); g.quadraticCurveTo(-52, -110, -42, -168); g.quadraticCurveTo(0, -186, 42, -168); g.quadraticCurveTo(52, -110, 12, -24); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(150,138,126,.7)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(-22, -60); g.quadraticCurveTo(-36, -110, -30, -150); g.lineTo(-24, -150); g.quadraticCurveTo(-28, -110, -16, -60); g.fill();
  // twist
  g.fillStyle = '#e8e1d6'; g.beginPath(); g.moveTo(-30, -172); g.lineTo(30, -172); g.lineTo(10, -196); g.lineTo(-10, -196); g.closePath(); g.fill();
  g.strokeStyle = '#a8322d'; g.lineWidth = 4; g.beginPath(); g.moveTo(-12, -184); g.lineTo(12, -184); g.stroke();
  g.restore();
  // star nozzle
  g.fillStyle = metalGrad(g, -12, 12);
  g.beginPath(); g.moveTo(-13, -26); g.lineTo(13, -26); g.lineTo(5, 0); g.lineTo(-5, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,66,72,.6)'; g.lineWidth = 1;
  for (const dx of [-6, 0, 6]) { g.beginPath(); g.moveTo(dx, -25); g.lineTo(dx * 0.4, -1); g.stroke(); }
  g.restore();
}
// Kitchen blowtorch. (hx, hy) is where the flame hits; the body sits up and to the right.
function drawTorch(g, hx, hy, lit, t, alpha) {
  const ang = -Math.PI / 3, ux = Math.cos(ang), uy = Math.sin(ang);
  const L = lit ? 82 * (1 + 0.05 * Math.sin(t * 43) + 0.03 * Math.sin(t * 71)) : 82;
  const nx = hx + ux * 82, ny = hy + uy * 82;
  g.save(); g.globalAlpha = alpha;
  if (lit) {
    g.save(); g.globalCompositeOperation = 'lighter';
    // heat glow where the flame lands
    let gr = g.createRadialGradient(hx, hy, 0, hx, hy, 70);
    gr.addColorStop(0, 'rgba(255,150,60,.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, 70, 0, TAU); g.fill();
    g.translate(nx, ny); g.rotate(ang + Math.PI);
    gr = g.createLinearGradient(0, 0, L, 0);
    gr.addColorStop(0, 'rgba(130,180,255,.95)'); gr.addColorStop(0.45, 'rgba(90,120,255,.55)'); gr.addColorStop(0.85, 'rgba(255,150,70,.35)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(L * 0.55, -17, L * 1.08, 0); g.quadraticCurveTo(L * 0.55, 17, 0, 9); g.fill();
    gr = g.createLinearGradient(0, 0, L * 0.5, 0);
    gr.addColorStop(0, 'rgba(235,248,255,1)'); gr.addColorStop(1, 'rgba(120,180,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(L * 0.3, -6, L * 0.5, 0); g.quadraticCurveTo(L * 0.3, 6, 0, 5); g.fill();
    g.restore();
  }
  g.translate(nx, ny); g.rotate(ang);
  // nozzle tube
  g.fillStyle = '#9aa2a9'; g.fillRect(-2, -6, 64, 12);
  g.fillStyle = '#d7dde2'; g.fillRect(-2, -6, 64, 3);
  g.fillStyle = '#3c4247'; g.fillRect(-4, -8, 8, 16);
  // head
  g.fillStyle = '#1f2326'; roundRect(g, 56, -24, 74, 48, 12); g.fill();
  g.fillStyle = '#3a4045'; roundRect(g, 60, -21, 66, 14, 7); g.fill();
  g.fillStyle = '#e0a23d'; g.beginPath(); g.arc(100, 22, 9, 0, TAU); g.fill();
  // canister
  const gr2 = g.createLinearGradient(0, -32, 0, 32);
  gr2.addColorStop(0, '#173a5c'); gr2.addColorStop(0.3, '#3f78a8'); gr2.addColorStop(0.55, '#24557f'); gr2.addColorStop(1, '#0f2740');
  g.fillStyle = gr2; roundRect(g, 128, -31, 200, 62, 14); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(190, -31, 34, 62);
  g.fillStyle = '#a8322d'; g.fillRect(198, -31, 6, 62);
  g.restore();
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// Cream siphon, nozzle tip at (x, y)
function drawSiphon(g, x, y, press) {
  g.save(); g.translate(x, y);
  g.fillStyle = metalGrad(g, -8, 8);
  g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.lineTo(9, -30); g.lineTo(-9, -30); g.closePath(); g.fill();
  for (let i = -6; i <= 6; i += 4) { g.strokeStyle = 'rgba(40,40,40,.35)'; g.beginPath(); g.moveTo(i * 0.7, -2); g.lineTo(i, -28); g.stroke(); }
  g.fillStyle = '#23272b'; roundRect(g, -30, -66, 60, 38, 10); g.fill();
  g.save(); g.translate(26, -60); g.rotate(-0.5 + press * 0.35);
  g.fillStyle = '#3b4146'; roundRect(g, 0, -6, 60, 12, 6); g.fill(); g.restore();
  g.fillStyle = metalGrad(g, -38, 38); roundRect(g, -38, -270, 76, 210, 18); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-20, -250, 6, 170);
  g.fillStyle = '#a8322d'; g.fillRect(-38, -170, 76, 10);
  g.restore();
}
// Cocoa sifter, centre of the mesh at (x, y)
function drawSifter(g, x, y, fill, tilt) {
  g.save(); g.translate(x, y); g.rotate(tilt || 0);
  g.strokeStyle = '#8e969d'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(44, -4); g.lineTo(156, -46); g.stroke();
  g.strokeStyle = '#d2d8dd'; g.lineWidth = 3; g.beginPath(); g.moveTo(46, -7); g.lineTo(154, -49); g.stroke();
  g.strokeStyle = '#8e969d'; g.lineWidth = 6; g.beginPath(); g.arc(166, -50, 9, 0, TAU); g.stroke();
  // bowl
  g.save(); g.beginPath(); g.ellipse(0, 0, 46, 14, 0, 0, Math.PI, false); g.ellipse(0, 6, 40, 30, 0, Math.PI, 0, true); g.closePath(); g.restore();
  g.fillStyle = 'rgba(70,45,28,.9)';
  g.beginPath(); g.ellipse(0, 0, 46, 14, 0, 0, Math.PI, false); g.quadraticCurveTo(0, 50, 46, 0); g.fill();
  g.strokeStyle = 'rgba(170,176,182,.55)'; g.lineWidth = 1;
  for (let i = -40; i <= 40; i += 7) { g.beginPath(); g.moveTo(i, 2); g.lineTo(i * 0.6, 30 - Math.abs(i) * 0.4); g.stroke(); }
  for (let j = 6; j < 34; j += 7) { g.beginPath(); g.ellipse(0, 0, 46 - j * 0.9, 14 + j * 0.7, 0, 0.15, Math.PI - 0.15); g.stroke(); }
  // cocoa heap
  g.fillStyle = '#6a3d22'; g.beginPath(); g.ellipse(0, 1, 40 * fill + 4, 10 * fill + 2, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(150,95,60,.6)'; g.beginPath(); g.ellipse(-6, -2, 20 * fill, 4 * fill, 0, 0, TAU); g.fill();
  g.strokeStyle = '#c3c9ce'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 46, 14, 0, 0, TAU); g.stroke();
  g.restore();
}
// Waffle wafer, bottom corner at (0, 0) in local space
function drawWafer(g, x, y, ang, s) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  const P = [[0, 0], [64, -64], [0, -128], [-64, -64]];
  g.fillStyle = '#8a5228';
  g.beginPath(); P.forEach(([px, py], i) => (i ? g.lineTo(px + 5, py + 4) : g.moveTo(px + 5, py + 4))); g.closePath(); g.fill();
  const gr = g.createLinearGradient(-60, -120, 60, 0);
  gr.addColorStop(0, '#e2ab68'); gr.addColorStop(0.5, '#c98b4a'); gr.addColorStop(1, '#a86a34');
  g.fillStyle = gr; g.beginPath(); P.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill();
  g.save(); g.clip();
  for (let k = -128; k <= 128; k += 13) {
    g.strokeStyle = 'rgba(110,62,26,.6)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-70, k - 70); g.lineTo(70, k + 70); g.stroke();
    g.beginPath(); g.moveTo(-70, k + 70 - 128); g.lineTo(70, k - 70 - 128); g.stroke();
    g.strokeStyle = 'rgba(255,224,170,.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-70, k - 68); g.lineTo(70, k + 72); g.stroke();
    g.beginPath(); g.moveTo(-70, k + 72 - 128); g.lineTo(70, k - 68 - 128); g.stroke();
  }
  g.restore();
  g.strokeStyle = '#94592a'; g.lineWidth = 3; g.beginPath(); P.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.stroke();
  g.restore();
}
// Orange tasting spoon, bowl at (0, 0) in local space
function drawSpoon(g, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(-9, 0, 9, 0);
  gr.addColorStop(0, '#f6a066'); gr.addColorStop(0.45, '#ec7d3e'); gr.addColorStop(1, '#c4561f');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(-6, -6); g.lineTo(-9, -190); g.quadraticCurveTo(-9, -206, 0, -206); g.quadraticCurveTo(9, -206, 9, -190); g.lineTo(6, -6); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(0, 10, 15, 24, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,232,205,.55)'; g.beginPath(); g.moveTo(-5, -20); g.lineTo(-6.5, -192); g.lineTo(-3.5, -192); g.lineTo(-2.5, -20); g.fill();
  g.restore();
}

/* ---------------------------------------------------------------------------
   Scene: the drink's state and how it is drawn.
--------------------------------------------------------------------------- */
const CR = { baseY: RIM_Y + 6, A: 114, H: 158, DU: 26, DV: 8 };
function freshState() {
  return {
    level: 0, spill: 0, drips: [], puddle: 0,
    amount: new Float32Array(NSEG), toast: new Float32Array(NSEG), cdust: new Float32Array(NSEG),
    creamP: 0, creamV: 0, rdust: new Float32Array(CR.DU * CR.DV), specks: [],
    wafer: null, spoon: 0, spoonAt: null, ripples: [],
  };
}
function cloneState(S) {
  return {
    level: S.level, spill: S.spill, drips: S.drips.map((d) => ({ ...d })), puddle: S.puddle,
    amount: S.amount.slice(), toast: S.toast.slice(), cdust: S.cdust.slice(),
    creamP: S.creamP, creamV: S.creamV + 1, rdust: S.rdust.slice(), specks: S.specks.slice(),
    wafer: S.wafer ? { ...S.wafer } : null, spoon: S.spoon, spoonAt: S.spoonAt, ripples: [],
  };
}

// ---- Marshmallow collar ----
const collarPos = (th) => [CX + COLLAR_RX * Math.cos(th), COLLAR_Y + COLLAR_RY * Math.sin(th)];
const tubeR = (a) => (a < 0.03 ? 0 : TUBE_R * Math.min(1.2, 0.42 + 0.58 * Math.sqrt(Math.min(a, 1.9))));
function segAt(arr, th) {
  const f = (wrapAng(th) / TAU) * NSEG, i0 = Math.floor(f) % NSEG, i1 = (i0 + 1) % NSEG, w = f - Math.floor(f);
  return arr[i0] * (1 - w) + arr[i1] * w;
}
const angleOnRim = (x, y) => Math.atan2((y - COLLAR_Y) / K, x - CX);
const HALF = 120;
const SPOTS = (() => {
  const r = rng(42), out = [];
  for (let i = 0; i < 300; i++) out.push({ th: r() * TAU, ox: (r() - 0.5) * 1.4, oy: -0.15 - r() * 0.75, s: 0.06 + r() * 0.16, thr: 0.15 + r() * 0.8, k: r() });
  return out;
})();
const DRIPS = [0.42, 0.95, 1.3, 1.62, 2.05, 2.55].map((th, i) => ({ th, thr: 1.25 + (i % 3) * 0.08, w: 9 + (i % 2) * 4 }));

// Vertical-gradient sprites (one per toast level): stacked along the ring they merge into a smooth tube
let _tube = null;
function tubeSprites() {
  if (_tube) return _tube;
  const N = 60, SW = 96, SH = 104; _tube = [];
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * 1.5, c = mkCanvas(SW, SH), g = c.getContext('2d');
    const top = ramp(TOAST, t), mid = ramp(TOAST, t * 0.78), low = ramp(TOAST, t * 0.5);
    const gr = g.createLinearGradient(0, 0, 0, SH);
    gr.addColorStop(0, rgb(mix(top, [255, 250, 240], 0.25 - Math.min(t, 1.2) * 0.15)));
    gr.addColorStop(0.22, rgb(top));
    gr.addColorStop(0.55, rgb(mid));
    gr.addColorStop(0.84, rgb(mix(low, [150, 112, 84], 0.22)));
    gr.addColorStop(1, rgb(mix(low, [86, 54, 32], 0.45)));
    g.fillStyle = gr; g.beginPath(); g.ellipse(SW / 2, SH / 2, SW / 2 - 1, SH / 2 - 1, 0, 0, TAU); g.fill();
    _tube.push(c);
  }
  return _tube;
}
let _blot = null;
function blotSprite() {
  if (_blot) return _blot;
  const c = mkCanvas(48, 48), g = c.getContext('2d');
  const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, 'rgba(92,46,18,1)'); gr.addColorStop(0.5, 'rgba(120,62,24,.6)'); gr.addColorStop(1, 'rgba(140,76,30,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
  return (_blot = c);
}
const lump = (th) => 1 + 0.07 * Math.sin(th * 9 + 0.7) + 0.045 * Math.sin(th * 23 + 2.1) + 0.03 * Math.sin(th * 41);
function drawCollar(g, S, front) {
  const T = tubeSprites(), pts = [];
  for (let i = 0; i <= HALF; i++) {
    const th = (front ? 0 : Math.PI) + (i / HALF) * Math.PI;
    const a = segAt(S.amount, th); if (a < 0.03) continue;
    const rr = tubeR(a) * lump(th), [x, y] = collarPos(th);
    pts.push({ th, sn: Math.sin(th), rr, t: segAt(S.toast, th), x, cy: y - rr * 0.2 });
  }
  if (!pts.length) return;
  if (front) drawMallowDrips(g, S);
  pts.sort((p, q) => p.sn - q.sn);
  for (const p of pts) {
    const idx = clamp(Math.round((Math.min(p.t, 1.5) / 1.5) * (T.length - 1)), 0, T.length - 1);
    g.drawImage(T[idx], p.x - p.rr, p.cy - p.rr * 1.1, p.rr * 2, p.rr * 2.2);
  }
  g.save();
  g.beginPath();
  for (const p of pts) { g.moveTo(p.x + p.rr, p.cy); g.ellipse(p.x, p.cy, p.rr, p.rr * 1.1, 0, 0, TAU); }
  g.clip();
  // glossy highlight running along the top of the tube
  g.lineCap = 'round';
  const byTh = pts.slice().sort((p, q) => p.th - q.th);
  for (let i = 0; i < byTh.length - 1; i++) {
    const p = byTh[i], q = byTh[i + 1]; if (q.th - p.th > 0.1) continue;
    g.strokeStyle = `rgba(255,252,244,${0.5 - Math.min(p.t, 1.2) * 0.3})`; g.lineWidth = p.rr * 0.28;
    g.beginPath(); g.moveTo(p.x - p.rr * 0.1, p.cy - p.rr * 0.6); g.lineTo(q.x - q.rr * 0.1, q.cy - q.rr * 0.6); g.stroke();
  }
  // caramelised blotches appear as it toasts
  const B = blotSprite();
  for (const s of SPOTS) {
    const sn = Math.sin(s.th);
    if (front ? sn < -0.05 : sn > 0.05) continue;
    const a = segAt(S.amount, s.th); if (a < 0.2) continue;
    const t = segAt(S.toast, s.th), rr = tubeR(a) * lump(s.th), [x, y0] = collarPos(s.th), y = y0 - rr * 0.2;
    const sx = x + s.ox * rr * 0.9, sy = y + s.oy * rr * 0.95;
    if (t < 0.1) {
      if (s.k < 0.5) continue;
      g.strokeStyle = 'rgba(200,190,178,.14)'; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(sx, sy, rr * s.s * 1.3, rr * s.s * 0.35, s.k, 0.2, 2.6); g.stroke();
      continue;
    }
    const d = clamp((t - s.thr * 0.55) / 0.4, 0, 1); if (d <= 0) continue;
    const size = rr * (0.35 + s.s * 2.2) * (0.6 + 0.4 * d);
    g.globalAlpha = (0.16 + 0.34 * d) * (t > 1.15 ? 1.4 : 1);
    g.drawImage(B, sx - size / 2, sy - size * 0.35, size, size * 0.7);
    g.globalAlpha = 1;
    if (t > 0.45 && t < 1.15 && s.k > 0.7) {
      g.fillStyle = `rgba(255,236,196,${0.28 * d})`;
      g.beginPath(); g.ellipse(sx, sy - 1, rr * s.s * 0.4, rr * s.s * 0.22, 0, 0, TAU); g.fill();
    }
  }
  // cocoa that landed on the collar
  for (let i = 0; i < SPOTS.length; i += 2) {
    const s = SPOTS[i], sn = Math.sin(s.th);
    if (front ? sn < -0.05 : sn > 0.05) continue;
    const dd = segAt(S.cdust, s.th); if (dd < 0.04) continue;
    const a = segAt(S.amount, s.th); if (a < 0.2) continue;
    const rr = tubeR(a), [x, y] = collarPos(s.th);
    g.fillStyle = `rgba(96,56,30,${Math.min(0.6, dd * 0.9)})`;
    g.beginPath(); g.arc(x + s.ox * rr * 0.8, y - rr * (0.45 + s.k * 0.5), 0.8 + s.k * 1.1, 0, TAU); g.fill();
  }
  g.restore();
}
function drawMallowDrips(g, S) {
  for (const d of DRIPS) {
    const a = segAt(S.amount, d.th); if (a < 0.3) continue;
    const t = segAt(S.toast, d.th);
    const len = clamp((a - d.thr) * 110 + (a > 1.1 ? t * 14 : 0), 0, 70);
    if (len < 3) continue;
    const [x, y0] = collarPos(d.th), rr = tubeR(a), y = y0 + rr * 0.55;
    g.fillStyle = rgb(ramp(TOAST, t * 0.7));
    g.beginPath(); g.moveTo(x - d.w, y);
    g.quadraticCurveTo(x - d.w * 0.6, y + len * 0.6, x - d.w * 0.45, y + len);
    g.arc(x, y + len, d.w * 0.45, Math.PI, 0, true);
    g.quadraticCurveTo(x + d.w * 0.6, y + len * 0.6, x + d.w, y); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - d.w * 0.15, y + len - 2, 2, 4, 0, 0, TAU); g.fill();
  }
}

// ---- Chocolate inside the cup ----
function drawInterior(g, S, o) {
  g.save();
  g.beginPath(); g.ellipse(CX, RIM_Y, RX - 3, RY - 1.5, 0, 0, TAU); g.clip();
  let gr = g.createLinearGradient(0, RIM_Y - RY, 0, RIM_Y + RY);
  gr.addColorStop(0, '#e8dfd1'); gr.addColorStop(0.45, '#a8987f'); gr.addColorStop(1, '#3f3127');
  g.fillStyle = gr; g.fillRect(CX - RX, RIM_Y - RY, RX * 2, RY * 2);
  gr = g.createRadialGradient(CX - 40, RIM_Y - 10, 20, CX, RIM_Y, RX);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,18,10,.55)');
  g.fillStyle = gr; g.fillRect(CX - RX, RIM_Y - RY, RX * 2, RY * 2);
  if (o.fillLine) {
    const dl = (1 - FILL_LINE) * CUP_H;
    g.setLineDash([9, 7]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,212,120,.95)';
    g.beginPath(); g.ellipse(CX, RIM_Y + dl, cupR(dl) - 2, cupRY(dl), 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
    g.setLineDash([]);
  }
  if (S.level > 0.02) {
    const d = Math.max(-1.5, (1 - S.level) * CUP_H), rx = cupR(Math.max(0, d)) - 2, ry = cupRY(Math.max(0, d)), cy = RIM_Y + d;
    gr = g.createRadialGradient(CX - rx * 0.3, cy - ry * 0.4, 4, CX, cy, rx);
    gr.addColorStop(0, '#6b3a1e'); gr.addColorStop(0.55, '#4a2513'); gr.addColorStop(1, '#2a130a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(CX, cy, rx, ry, 0, 0, TAU); g.fill();
    // glossy sheen
    g.fillStyle = 'rgba(255,220,190,.12)'; g.beginPath(); g.ellipse(CX - rx * 0.35, cy - ry * 0.25, rx * 0.32, ry * 0.22, -0.1, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(140,80,45,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(CX, cy, rx - 1, ry - 0.5, 0, Math.PI, TAU); g.stroke();
    for (const rp of S.ripples) {
      const k = rp.t / rp.life;
      g.strokeStyle = `rgba(160,100,60,${0.5 * (1 - k)})`; g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(rp.x, cy, 6 + k * 46, (6 + k * 46) * K, 0, 0, TAU); g.stroke();
    }
  }
  g.restore();
  // rolled paper lip
  g.strokeStyle = '#d9d0c2'; g.lineWidth = 8; g.beginPath(); g.ellipse(CX, RIM_Y, RX - 1, RY, 0, 0, TAU); g.stroke();
  g.strokeStyle = '#fbf8f2'; g.lineWidth = 4; g.beginPath(); g.ellipse(CX, RIM_Y - 1.5, RX - 1, RY, 0, 0, TAU); g.stroke();
}
// Hot chocolate that ran over the rim
function drawSpill(g, S) {
  if (S.puddle > 0.001) {
    const r = 40 + Math.sqrt(S.puddle) * 220;
    g.save(); g.translate(CX - 10, BASE_Y + 14); g.scale(1, 0.24);
    g.fillStyle = '#3a1c0e'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,210,170,.12)'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.3, r * 0.4, r * 0.18, 0, 0, TAU); g.fill();
    g.restore();
  }
}
function drawChocDrips(g, S) {
  for (const d of S.drips) {
    const L = Math.min(d.len, d.max); if (L < 2) continue;
    const n = 10, left = [], right = [];
    for (let k = 0; k <= n; k++) {
      const f = k / n, v = -6 + L * f, th = d.th + Math.sin(f * 5 + d.th * 7) * 0.012;
      const [x, y] = cupPt(v, th), w = d.w * (1 - 0.55 * f) * (0.5 + 0.5 * Math.cos(th));
      left.push([x - w / 2, y]); right.push([x + w / 2, y]);
    }
    const [ex, ey] = cupPt(L - 6, d.th), bw = d.w * 0.5 * (0.5 + 0.5 * Math.cos(d.th));
    g.fillStyle = '#43200f';
    g.beginPath(); g.moveTo(left[0][0], left[0][1]);
    for (const p of left) g.lineTo(p[0], p[1]);
    g.arc(ex, ey, bw, Math.PI, 0, true);
    for (let k = right.length - 1; k >= 0; k--) g.lineTo(right[k][0], right[k][1]);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(210,150,110,.35)';
    g.beginPath(); g.ellipse(ex - bw * 0.3, ey - bw * 0.2, bw * 0.3, bw * 0.45, 0, 0, TAU); g.fill();
  }
}
// ---- Whipped cream: a soft piped dome, like the real one ----
function dome(p) {
  if (p <= 0.002) return null;
  return { a: CR.A * (0.38 + 0.62 * Math.min(1, p / 0.8)), h: CR.H * Math.pow(p, 0.95), lean: Math.max(0, p - 1.18) * 1.7, p };
}
function domeZ(D, u) {
  const r = Math.abs(u); if (r >= 1) return 0;
  const q = 1 - r * r;
  let z = D.h * (0.6 * Math.sqrt(q) + 0.4 * Math.pow(q, 1.25));
  z += (Math.sin(u * 6.3 + 1.1) * 2.6 + Math.sin(u * 14.1 + 0.4) * 1.3) * Math.min(1, D.h / 60);
  z += D.h * 0.045 * Math.exp(-(u * u) / 0.01);
  return Math.max(z, D.a * K * Math.sqrt(1 - r * r) * 0.9);
}
// radius (as a fraction of a) where the dome profile reaches height fraction zf
function domeR(zf) { let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, q = 1 - m * m, f = 0.6 * Math.sqrt(q) + 0.4 * Math.pow(q, 1.25); if (f > zf) lo = m; else hi = m; } return lo; }
const domeX = (D, u, z) => CX + u * D.a + D.lean * Math.pow(z / Math.max(1, D.h), 2) * 80;
const domeBottom = (D, u) => CR.baseY + D.a * K * Math.sqrt(Math.max(0, 1 - u * u)) * 0.45;
function domePath(g, D) {
  const N = 64;
  g.beginPath();
  for (let i = 0; i <= N; i++) { const u = -1 + (2 * i) / N, z = domeZ(D, u); i ? g.lineTo(domeX(D, u, z), CR.baseY - z) : g.moveTo(domeX(D, u, z), CR.baseY - z); }
  for (let i = N; i >= 0; i--) { const u = -1 + (2 * i) / N; g.lineTo(CX + u * D.a, CR.baseY + D.a * K * Math.sqrt(1 - u * u)); }
  g.closePath();
}
const RND = (() => { const r = rng(31), a = new Float32Array(8192); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
let _cocoa = null;
function cocoaSprite() {
  if (_cocoa) return _cocoa;
  const c = mkCanvas(48, 48), g = c.getContext('2d');
  const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  gr.addColorStop(0, 'rgba(112,66,36,1)'); gr.addColorStop(0.55, 'rgba(120,72,40,.55)'); gr.addColorStop(1, 'rgba(130,80,46,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
  return (_cocoa = c);
}
function paintCream(g, S) {
  const D = dome(S.creamP); if (!D) return;
  const lx = D.lean * 80;
  domePath(g, D);
  let gr = g.createRadialGradient(CX - D.a * 0.32 + lx * 0.6, CR.baseY - D.h * 0.78, 4, CX + lx * 0.3, CR.baseY - D.h * 0.3, D.a * 1.45);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, '#f8f3ea'); gr.addColorStop(0.78, '#e6dac8'); gr.addColorStop(1, '#c4b199');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  gr = g.createLinearGradient(0, CR.baseY - 24, 0, CR.baseY + D.a * K);
  gr.addColorStop(0, 'rgba(130,100,70,0)'); gr.addColorStop(1, 'rgba(110,82,56,.4)');
  g.fillStyle = gr; g.fillRect(CX - 200, CR.baseY - 30, 400, 120);
  // cocoa dusting: soft powder blobs plus fine specks, scattered so no grid shows
  const cw = (D.a * 2) / CR.DU, CS = cocoaSprite();
  for (let ui = 0; ui < CR.DU; ui++) {
    const u0 = -1 + (ui / CR.DU) * 2;
    for (let vi = 0; vi < CR.DV; vi++) {
      const ci = ui * CR.DV + vi, d = S.rdust[ci]; if (d < 0.02) continue;
      const R = (k) => RND[(ci * 23 + k) % RND.length];
      for (let b = 0; b < 2; b++) {
        const u = u0 + (R(b) * 2 / CR.DU), zt = domeZ(D, u), top = CR.baseY - zt, bot = domeBottom(D, u);
        const v = (vi + R(b + 2)) / CR.DV, y = lerp(top, bot, v), x = domeX(D, u, zt * (1 - v)), sz = cw * (1.8 + R(b + 4) * 1.4);
        g.globalAlpha = Math.min(0.72, d * 0.55); g.drawImage(CS, x - sz / 2, y - sz * 0.4, sz, sz * 0.8);
      }
      g.globalAlpha = 1;
      const n = Math.min(5, Math.ceil(d * 3.5));
      g.fillStyle = `rgba(66,36,18,${Math.min(0.6, 0.2 + d * 0.35)})`;
      for (let k = 0; k < n; k++) {
        const u = u0 + R(10 + k) * 2 / CR.DU, zt = domeZ(D, u), top = CR.baseY - zt, bot = domeBottom(D, u);
        const v = (vi + R(30 + k)) / CR.DV;
        g.beginPath(); g.arc(domeX(D, u, zt * (1 - v)), lerp(top, bot, v), 0.6 + R(50 + k) * 1.3, 0, TAU); g.fill();
      }
    }
  }
  // piped ridges (horizontal contours of the dome, slightly tilted), visible through the cocoa
  for (let k = 1; k <= 6; k++) {
    const zf = k / 7, z = D.h * zf, r = D.a * domeR(zf);
    if (r < 10) continue;
    const cx = CX + D.lean * zf * zf * 80, cy = CR.baseY - z, rot = k % 2 ? 0.07 : -0.05;
    g.lineWidth = 6; g.strokeStyle = 'rgba(110,86,62,.22)';
    g.beginPath(); g.ellipse(cx, cy + 3, r, r * K, rot, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.45)';
    g.beginPath(); g.ellipse(cx, cy - 0.5, r * 0.98, r * K, rot, 0.14 * Math.PI, 0.86 * Math.PI); g.stroke();
  }
  g.restore();
  // soft top edge
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(150,128,100,.35)';
  g.beginPath();
  for (let i = 0; i <= 64; i++) { const u = -1 + i / 32, z = domeZ(D, u); i ? g.lineTo(domeX(D, u, z), CR.baseY - z) : g.moveTo(domeX(D, u, z), CR.baseY - z); }
  g.stroke();
}
// Cached per output size, since the dusting can be thousands of specks
function drawCream(g, S, L) {
  if (S.creamP <= 0.002) return;
  const bx = CX - 240, by = CR.baseY - 320, bw = 480, bh = 400, sc = L.scale;
  const key = S.creamV + '|' + S.creamP.toFixed(4);
  if (!L.creamC) L.creamC = mkCanvas(bw * sc, bh * sc);
  if (L.creamKey !== key) {
    const cg = L.creamC.getContext('2d');
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, L.creamC.width, L.creamC.height);
    cg.setTransform(sc, 0, 0, sc, -bx * sc, -by * sc);
    paintCream(cg, S); L.creamKey = key;
  }
  g.drawImage(L.creamC, bx, by, bw, bh);
}
function creamTopAt(S, x) {
  const D = dome(S.creamP); if (!D) return null;
  const u = (x - CX) / D.a; if (Math.abs(u) >= 0.94) return null;
  return CR.baseY - domeZ(D, u);
}
function creamLanding(S, x) {
  const D = dome(S.creamP); if (!D) return null;
  const u = (x - CX) / D.a; if (Math.abs(u) >= 1) return null;
  const ui = clamp(Math.floor(((u + 1) / 2) * CR.DU), 0, CR.DU - 1), vi = clamp(Math.floor(Math.pow(Math.random(), 1.25) * CR.DV), 0, CR.DV - 1);
  const top = CR.baseY - domeZ(D, u), bot = domeBottom(D, u);
  return [lerp(top, bot, (vi + 0.5) / CR.DV), ui * CR.DV + vi];
}
function dustAt(S, x) {
  const D = dome(S.creamP); if (!D) return 0;
  const ui = clamp(Math.floor((((x - CX) / D.a + 1) / 2) * CR.DU), 0, CR.DU - 1);
  return S.rdust[ui * CR.DV];
}
function dustCoverage(S) {
  let n = 0; for (let i = 0; i < CR.DU * CR.DV; i++) if (S.rdust[i] >= 0.3) n++;
  return n / (CR.DU * CR.DV);
}

// Something pushed into the cream: clip what is "inside", then add a little lip of cream
function drawStuckIn(g, item, draw) {
  g.save(); g.beginPath(); g.rect(-400, -600, W + 800, item.y + 4 + 600); g.clip(); draw(); g.restore();
  const t = 22, dusty = item.dust > 0.3;
  g.fillStyle = 'rgba(60,34,18,.28)'; g.beginPath(); g.ellipse(item.x + 3, item.y + 5, t, t * 0.3, 0, 0, TAU); g.fill();
  g.fillStyle = dusty ? '#8d5a37' : '#efe6d8'; g.beginPath(); g.ellipse(item.x, item.y + 3, t * 0.85, t * 0.3, 0, 0, TAU); g.fill();
  g.fillStyle = dusty ? 'rgba(170,120,84,.6)' : 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(item.x - 3, item.y + 1, t * 0.4, t * 0.1, 0, 0, TAU); g.fill();
  if (dusty) {
    const r = rng(item.x | 0); g.fillStyle = 'rgba(62,34,17,.8)';
    for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(item.x + (r() - 0.5) * t * 1.4, item.y + 3 + (r() - 0.5) * 6, 0.7 + r() * 1.1, 0, TAU); g.fill(); }
  }
}

// ---- Soft sprites for steam and smoke ----
let _puff = null;
function puff() {
  if (_puff) return _puff;
  const c = mkCanvas(64, 64), g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (_puff = c);
}
function drawSteam(g, S, t, strength) {
  if (strength <= 0) return;
  const P = puff(), D = dome(S.creamP);
  const y0 = D ? CR.baseY - D.h * 0.6 : S.amount[0] > 0.05 ? RIM_Y - 30 : RIM_Y + (1 - S.level) * CUP_H;
  g.save();
  for (let i = 0; i < 14; i++) {
    const ph = (t * 0.22 + i / 14) % 1, side = (i % 5) - 2;
    const x = CX + side * 34 + Math.sin(ph * 5 + i * 1.7) * 18 + ph * 20, y = y0 - ph * 230, s = 26 + ph * 70;
    g.globalAlpha = Math.sin(Math.PI * ph) * 0.2 * strength;
    g.drawImage(P, x - s / 2, y - s / 2, s, s);
  }
  g.restore();
}

/* Compose everything. L = cached layers. o: { t, tool, stream, fillLine, guide, particles, snow... } */
function drawScene(g, S, L, o) {
  // extended areas for tall screens (above the sky / below the counter)
  g.fillStyle = '#0b1613'; g.fillRect(-50, -700, W + 100, 702);
  g.fillStyle = '#22150c'; g.fillRect(-50, H - 2, W + 100, 900);
  g.drawImage(L.bg, 0, 0, W, H);
  let eg = g.createLinearGradient(0, 0, 0, 160);
  eg.addColorStop(0, 'rgba(11,22,19,1)'); eg.addColorStop(1, 'rgba(11,22,19,0)');
  g.fillStyle = eg; g.fillRect(0, -1, W, 161);
  eg = g.createLinearGradient(0, 962, 0, H);
  eg.addColorStop(0, 'rgba(34,21,12,0)'); eg.addColorStop(1, 'rgba(34,21,12,1)');
  g.fillStyle = eg; g.fillRect(0, 962, W, H - 961);
  drawLights(g, o.lights, o.t);
  if (o.snowBack) o.snowBack(g);
  drawSpill(g, S);
  if (S.specks.length) {
    g.fillStyle = 'rgba(80,46,26,.8)';
    for (const s of S.specks) { g.beginPath(); g.arc(s[0], s[1], s[2], 0, TAU); g.fill(); }
  }
  drawInterior(g, S, o);
  if (o.stream) o.stream(g);
  g.drawImage(L.cup, 0, 0, W, H);
  drawChocDrips(g, S);
  let ca = 0; for (let i = 0; i < NSEG; i++) ca += Math.min(1, S.amount[i]); ca /= NSEG;
  if (ca > 0.02) { // shadow the collar casts on the cup
    g.save(); cupBodyPath(g); g.clip();
    const gr = g.createLinearGradient(0, RIM_Y, 0, RIM_Y + 90);
    gr.addColorStop(0, `rgba(30,15,6,${0.5 * ca})`); gr.addColorStop(1, 'rgba(30,15,6,0)');
    g.fillStyle = gr; g.fillRect(CX - RX - 10, RIM_Y, RX * 2 + 20, 90);
    g.restore();
  }
  if (o.guide) o.guide(g);
  drawCollar(g, S, false);
  drawCream(g, S, L);
  if (S.wafer && S.wafer.placed) drawStuckIn(g, S.wafer, () => drawWafer(g, S.wafer.x, S.wafer.y + S.wafer.sink, S.wafer.ang, 1));
  if (S.spoon > 0 && S.spoonAt) {
    const sp = S.spoonAt, lift = (1 - easeOut(S.spoon)) * 160;
    drawStuckIn(g, sp, () => drawSpoon(g, sp.x - Math.sin(sp.ang) * 40 + Math.sin(sp.ang) * lift, sp.y + Math.cos(sp.ang) * 40 - Math.cos(sp.ang) * lift, sp.ang));
  }
  drawCollar(g, S, true);
  drawSteam(g, S, o.t, o.steam || 0);
  if (o.tool) o.tool(g);
  if (o.particles) o.particles(g);
  if (o.snowFront) o.snowFront(g);
  const top = o.viewTop || 0, bot = o.viewBottom || H;
  const vg = g.createRadialGradient(CX, 560, 250, CX, 560, 780);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = vg; g.fillRect(-20, top - 2, W + 40, bot - top + 4);
}

/* ---------------------------------------------------------------------------
   The six steps. Each one has a single verb, a live meter, a goal and a 1-3 star grade.
   G is the running Game (input, particles, sound helpers); G.S is the drink state.
--------------------------------------------------------------------------- */
const ICONS = {
  pour: '<path d="M5 8h10l-1 12H6z"/><path d="M15 10h2a2 2 0 0 1 0 4h-2"/><path d="M5 8l-2-3"/>',
  pipe: '<path d="M7 3h10l-4 13h-2z"/><path d="M11 16l1 5 1-5"/>',
  torch: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-11 3 2 7 5 7 10 0 4-2 7-5 7z"/><path d="M12 21c-1.5 0-2.5-1.2-2.5-2.6 0-1.8 2.5-3.4 2.5-3.4s2.5 1.6 2.5 3.4c0 1.4-1 2.6-2.5 2.6z"/>',
  cream: '<path d="M6 20h12"/><path d="M7 20c-2-3 1-5 5-5s7 2 5 5"/><path d="M8 15c-1-3 2-4 4-4s5 1 4 4"/><path d="M10 11c0-3 2-6 2-8 0 2 2 5 2 8"/>',
  cocoa: '<ellipse cx="10" cy="9" rx="6" ry="2.5"/><path d="M4 9c0 4 3 6 6 6s6-2 6-6"/><path d="M16 9l5-3"/><path d="M8 18v.01M11 20v.01M13 18v.01"/>',
  wafer: '<path d="M12 2l8 8-8 8-8-8z"/><path d="M8 6l8 8M16 6l-8 8M10 4l8 8M14 4l-8 8"/>',
};

const STEPS = [
  /* 1. POUR -------------------------------------------------------------- */
  {
    id: 'pour', name: 'Pour', title: 'Pour the hot chocolate', sub: 'Drag down to tip the jug. Stop at the gold line.',
    enter(G) { G.jug = { tilt: 0, target: 0, drag: null, flow: 0, glug: 0 }; },
    down(G, p) { G.jug.drag = { y0: p.y, t0: G.jug.tilt }; },
    move(G, p) { const j = G.jug; if (j.drag) j.target = clamp(j.drag.t0 + (p.y - j.drag.y0) * 0.36, 0, 68); },
    up(G) { G.jug.drag = null; G.jug.target = 0; },
    key(G, on) { const j = G.jug; j.drag = on ? { y0: 0, t0: 0 } : null; j.target = on ? 55 : 0; },
    update(G, dt) {
      const j = G.jug, S = G.S;
      j.tilt += (j.target - j.tilt) * Math.min(1, dt * (j.drag ? 12 : 18));
      j.flow = j.tilt > 15 ? Math.pow((j.tilt - 15) / 53, 1.2) : 0;
      S.level += 0.33 * j.flow * dt;
      if (S.level > 1) {
        const over = S.level - 1; S.level = 1; S.spill += over;
        if (Math.random() < over * 40 && S.drips.length < 5) {
          S.drips.push({ th: rand(-1.05, 1.05), len: 0, max: rand(60, 230), w: rand(12, 20), v: rand(70, 130) });
          if (!j.warned) { j.warned = true; G.say('Overflowing!', CX, RIM_Y - 120, '#ffb3a0'); sfx.warn(); buzz(40); }
        }
      }
      for (const d of S.drips) { if (d.len < d.max) d.len += d.v * dt * (1 - d.len / (d.max + 30)); }
      for (const r of S.ripples) r.t += dt;
      S.ripples = S.ripples.filter((r) => r.t < r.life);
      const tip = this.tip(G);
      if (j.flow > 0) {
        j.glug -= dt * (1.5 + j.flow * 7);
        if (j.glug <= 0) { j.glug = rand(0.6, 1.1); sfx.glug(S.level); }
        if (S.level > 0.74 && Math.random() < j.flow * 0.5) S.ripples.push({ x: tip[0] - 10, t: 0, life: 0.7 });
        if (S.level > 0.74 && Math.random() < j.flow * 0.8) {
          const y = RIM_Y + (1 - S.level) * CUP_H;
          G.spawn({ x: tip[0] - 10, y, vx: rand(-60, 60), vy: rand(-140, -60), g: 600, life: 0.35, size: rand(2, 4), col: '#4a2413' });
        }
      }
      if (G.audio) sfx.set('pour', j.flow * 0.32, 500 + S.level * 1100);
    },
    tip(G) { const a = G.jug.tilt; return [CX + 78 - a * 0.55, RIM_Y - 232 + a * 0.75]; },
    stream(G) {
      const j = G.jug, S = G.S; if (j.flow <= 0.01) return null;
      return (g) => {
        const [x, y] = this.tip(G), w = 6 + j.flow * 15;
        const d = (1 - S.level) * CUP_H, yEnd = d < RY * 2 ? RIM_Y + d : RIM_Y + RY + 10;
        g.save(); g.lineCap = 'round';
        g.strokeStyle = '#3f1e0e'; g.lineWidth = w;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 1; k <= 12; k++) { const f = k / 12, yy = lerp(y, yEnd, f); g.lineTo(x - 12 * f * f + Math.sin(G.t * 28 + yy * 0.08) * 1.1, yy); }
        g.stroke();
        g.strokeStyle = 'rgba(190,120,80,.55)'; g.lineWidth = w * 0.28;
        g.beginPath(); g.moveTo(x - w * 0.2, y + 6); for (let k = 1; k <= 12; k++) { const f = k / 12; g.lineTo(x - 12 * f * f - w * 0.2, lerp(y + 6, yEnd, f)); } g.stroke();
        g.restore();
      };
    },
    tool(G) { return (g) => { const [x, y] = this.tip(G); drawJug(g, x, y, G.jug.tilt); }; },
    meter(G) {
      const v = G.S.level, inZ = v >= POUR_ZONE[0] && v <= POUR_ZONE[1];
      return { v, zone: POUR_ZONE, label: G.S.spill > 0.004 ? 'Overflowed' : inZ ? 'Right on the line' : Math.round(v * 100) + '% full', good: inZ };
    },
    can(G) { return G.S.level >= 0.5; },
    goal(G) { const v = G.S.level; return v >= POUR_ZONE[0] && v <= POUR_ZONE[1] && G.S.spill < 0.004; },
    stars(G) {
      const v = G.S.level, s = G.S.spill;
      if (s > 0.05) return 1;
      if (s > 0.004) return 2;
      if (v >= POUR_ZONE[0] && v <= POUR_ZONE[1]) return 3;
      return v >= 0.76 ? 2 : 1;
    },
    note(G, n) {
      if (G.S.spill > 0.004) return 'Ease off near the line so it doesn’t overflow.';
      return n === 3 ? 'Poured right to the line.' : 'Fill right up to the gold line.';
    },
    hint(t) { const k = (t % 2.6) / 2.6; const y = k < 0.15 ? 330 : k < 0.6 ? lerp(330, 520, (k - 0.15) / 0.45) : 520; return { x: 600, y, down: k > 0.08 && k < 0.85 }; },
  },

  /* 2. PIPE -------------------------------------------------------------- */
  {
    id: 'pipe', name: 'Pipe', title: 'Pipe the marshmallow', sub: 'Go once round the rim. A steady speed gives the perfect thickness.',
    enter(G) { G.bag = { th: -0.35, down: false, prev: null, sq: 0, rate: 0, w: 0, seen: new Uint8Array(NSEG), done: false }; },
    down(G, p) { const b = G.bag; if (b.done) return; b.down = true; b.fresh = true; b.th = angleOnRim(p.x, p.y); b.prev = b.th; },
    move(G, p, isDown) {
      const b = G.bag, th = angleOnRim(p.x, p.y);
      if (isDown && b.down && !b.done && b.prev != null) {
        let d = angDiff(b.prev, th);
        if (Math.abs(d) > 1.3) d = Math.sign(d) * 1.3;
        // measure how fast the finger travels along the rim on screen, so a steady hand reads as steady all the way round
        const mid = b.prev + d / 2, arc = Math.abs(d) * Math.hypot(Math.sin(mid), K * Math.cos(mid)) * COLLAR_RX / RIM_LEN;
        const w = arc / Math.max(1e-3, G.dtMove);
        b.w = b.fresh ? w : b.w + (w - b.w) * 0.2; b.fresh = false; // smoothed speed (radians per second)
        // ideal: one lap in about 2.5 s. Slower = thicker, faster = thinner.
        const dep = clamp(Math.pow(PIPE_W / Math.max(b.w, 0.15), 0.75), 0.3, 1.9);
        const steps = Math.ceil(Math.abs(d) / (TAU / NSEG / 3)), A = G.S.amount;
        for (let k = 1; k <= steps; k++) {
          const a = b.prev + (d * k) / steps, i = Math.round((wrapAng(a) / TAU) * NSEG) % NSEG;
          if (!b.seen[i]) { b.seen[i] = 1; A[i] = dep; }   // each spot of rim gets piped once
        }
        b.rate = Math.min(1, b.rate + Math.abs(d) * 2);
        b.prev = th;
        let n = 0; for (let i = 0; i < NSEG; i++) n += b.seen[i];
        if (n >= NSEG) { b.done = true; b.down = false; sfx.pop(); }
      }
      b.th = th;
    },
    up(G) { G.bag.down = false; G.bag.prev = null; },
    update(G, dt) {
      const b = G.bag; b.sq += ((b.down ? 1 : 0) - b.sq) * Math.min(1, dt * 12); b.rate *= Math.pow(0.02, dt);
      if (!b.down) b.w *= Math.pow(0.05, dt);
      // fresh marshmallow slowly settles, evening out small lumps
      const A = G.S.amount, B = A.slice(), k = Math.min(0.5, dt * 1.2);
      for (let i = 0; i < NSEG; i++) { if (B[i] <= 0) continue; const l = B[(i + NSEG - 1) % NSEG], r = B[(i + 1) % NSEG]; if (l > 0 && r > 0) A[i] = B[i] + (l + r - 2 * B[i]) * k * 0.5; }
      if (G.audio) sfx.set('squeeze', b.done ? 0 : b.rate * 0.5, 260 + b.rate * 200);
    },
    nozzle(G) { const th = G.bag.th, [x, y] = collarPos(th), rr = tubeR(segAt(G.S.amount, th)); return [x, y - Math.max(rr, 12) * 0.9 - 4]; },
    guide(G) {
      return (g) => {
        const b = G.bag;
        g.save(); g.setLineDash([6, 9]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)';
        g.lineDashOffset = -G.t * 20;
        g.beginPath(); g.ellipse(CX, COLLAR_Y, COLLAR_RX, COLLAR_RY, 0, 0, TAU); g.stroke(); g.restore();
      };
    },
    tool(G) { return (g) => { if (G.bag.done) return; const [x, y] = this.nozzle(G); drawBag(g, x, y, Math.cos(G.bag.th) * 0.32, G.bag.sq); }; },
    cover(G) { let n = 0; for (let i = 0; i < NSEG; i++) n += G.bag.seen[i]; return n / NSEG; },
    meter(G) {
      const b = G.bag, v = this.cover(G);
      let label;
      if (b.done) label = 'Done! ' + ['', 'Uneven', 'Pretty even', 'Perfectly even'][this.stars(G)];
      else if (b.down && b.w > 0.3) { const r = b.w / PIPE_W; label = r > 1.35 ? 'Slow down: too thin' : r < 0.7 ? 'Speed up: too thick' : 'Perfect speed'; }
      else label = v > 0 ? 'Keep going ' + Math.round(v * 100) + '%' : 'One lap round';
      return { v, zone: [0.98, 1], label, good: b.done || (b.down && b.w / PIPE_W >= 0.7 && b.w / PIPE_W <= 1.35) };
    },
    can(G) { return this.cover(G) >= 0.85; },
    goal(G) { return G.bag.done; },
    even(G) { let c = 0, n = 0; for (let i = 0; i < NSEG; i++) { if (!G.bag.seen[i]) continue; n++; const a = G.S.amount[i]; if (a >= 0.72 && a <= 1.38) c++; } return n ? c / NSEG : 0; },
    stars(G) { const e = this.even(G); return e >= 0.72 ? 3 : e >= 0.5 ? 2 : 1; },
    note(G, n) {
      if (n === 3) return 'A lovely even ring.';
      let thin = 0, thick = 0; for (let i = 0; i < NSEG; i++) { const a = G.S.amount[i]; if (a < 0.78) thin++; else if (a > 1.3) thick++; }
      return thick > thin ? 'Pipe a little faster for a slimmer ring.' : 'Pipe a little slower for a fuller ring.';
    },
    hint(t) { const a = -0.6 + t * (TAU / 2.5); return { x: CX + Math.cos(a) * (COLLAR_RX + 70), y: COLLAR_Y + Math.sin(a) * (COLLAR_RX + 70) * 0.62, down: true }; },
  },

  /* 3. TORCH ------------------------------------------------------------- */
  {
    id: 'torch', name: 'Torch', title: 'Torch it golden', sub: 'Hold to fire and sweep round. Watch the ring turn green.',
    enter(G) { G.torch = { x: 620, y: 300, lit: false, warnT: 0, crack: 0 }; },
    aim(G, p) { const off = G.ptype === 'touch' ? 96 : 0; G.torch.x = clamp(p.x, 40, W - 40); G.torch.y = clamp(p.y - off, 60, H - 80); },
    down(G, p) { this.aim(G, p); G.torch.lit = true; sfx.ignite(); buzz(15); },
    move(G, p, isDown) { if (isDown || G.ptype === 'mouse') this.aim(G, p); },
    up(G) { G.torch.lit = false; },
    update(G, dt) {
      const T = G.torch, S = G.S;
      T.warnT -= dt;
      let sizzle = 0, burning = 0;
      if (T.lit) {
        const thH = angleOnRim(T.x, T.y + 14), rp = collarPos(thH);
        const off = Math.hypot(T.x - rp[0], T.y + 14 - rp[1]), offF = Math.exp(-(off * off) / (60 * 60));
        for (let i = 0; i < NSEG; i++) {
          if (S.amount[i] < 0.15) continue;
          const th = ((i + 0.5) / NSEG) * TAU, [x, y0] = collarPos(th), y = y0 - tubeR(S.amount[i]) * 0.45;
          const arc = angDiff(thH, th) * COLLAR_RX;
          let heat = 0.7 * offF * Math.exp(-(arc * arc) / (55 * 55));
          if (S.toast[i] > 0.95) heat *= 0.4; // golden marshmallow browns slowly, so there is time to move on
          if (heat < 0.02) continue;
          const before = S.toast[i];
          S.toast[i] = Math.min(1.5, before + heat * dt);
          if (S.toast[i] > 0.55) sizzle += heat;
          if (S.toast[i] > 1.12) {
            burning += heat;
            if (Math.random() < heat * dt * 6) G.spawn({ x: x + rand(-8, 8), y: y - 6, vx: rand(-10, 10), vy: rand(-60, -30), g: -20, life: rand(1, 1.8), size: rand(8, 14), grow: 22, col: S.toast[i] > 1.2 ? 'rgba(50,46,44,' : 'rgba(170,165,160,', smoke: 1 });
          }
          if (before <= 1.08 && S.toast[i] > 1.08 && T.warnT <= 0) { T.warnT = 2.5; G.say('Move on!', x, y - 50, '#ffe1a0'); sfx.tick(); buzz(20); }
          if (before <= 1.22 && S.toast[i] > 1.22) { G.say('Burnt!', x, y - 50, '#ffb3a0'); sfx.warn(); buzz([30, 40, 30]); }
        }
        if (Math.random() < dt * 14) G.spawn({ x: T.x, y: T.y, vx: rand(-90, 90), vy: rand(-140, -30), g: 200, life: rand(0.2, 0.45), size: rand(1.5, 3), col: '#ffc46b', add: 1 });
        T.crack -= dt * (sizzle * 4 + burning * 10);
        if (T.crack <= 0) { T.crack = rand(0.15, 0.6); if (sizzle > 0.1) sfx.crackle(); }
      }
      if (G.audio) {
        sfx.set('roar', T.lit ? 0.42 : 0, 600 + Math.random() * 80);
        sfx.set('flame', T.lit ? 0.07 : 0);
        sfx.set('sizzle', T.lit ? Math.min(0.3, sizzle * 0.18 + burning * 0.25) : 0);
      }
    },
    guide(G) {
      // a ring round the cup shows each part: white = still pale, green = golden, red = burnt
      return (g) => {
        const S = G.S, rx = COLLAR_RX + 48, ry = COLLAR_RY + 48 * K + 14, cy = COLLAR_Y + 6;
        g.save(); g.lineCap = 'butt'; g.lineWidth = 9;
        for (let i = 0; i < NSEG; i++) {
          if (S.amount[i] < 0.15) continue;
          const t = S.toast[i], a0 = (i / NSEG) * TAU, a1 = ((i + 1) / NSEG) * TAU + 0.01;
          g.strokeStyle = t > 1.22 ? 'rgba(230,80,60,.95)' : t >= 0.5 ? 'rgba(120,220,150,.95)' : `rgba(255,255,255,${0.25 + t * 0.6})`;
          g.beginPath(); g.ellipse(CX, cy, rx, ry, 0, a0, a1); g.stroke();
        }
        g.restore();
      };
    },
    tool(G) {
      return (g) => {
        const T = G.torch;
        if (!T.lit) { // show where the flame will land
          g.save(); g.strokeStyle = 'rgba(255,214,140,.9)'; g.lineWidth = 3; g.setLineDash([5, 6]); g.lineDashOffset = -G.t * 16;
          g.beginPath(); g.arc(T.x, T.y + 14, 26, 0, TAU); g.stroke(); g.restore();
        }
        drawTorch(g, T.x, T.y, T.lit, G.t, T.lit ? 0.8 : 1);
      };
    },
    tally(G) {
      let n = 0, gold = 0, burnt = 0, raw = 0;
      for (let i = 0; i < NSEG; i++) {
        if (G.S.amount[i] < 0.15) continue; n++;
        const t = G.S.toast[i];
        if (t > 1.22) burnt++; else if (t >= 0.5) gold++; else raw++;
      }
      n = Math.max(1, n); return { gold: gold / n, burnt: burnt / n, raw: raw / n };
    },
    meter(G) {
      const T = this.tally(G);
      return { v: T.gold, v2: T.burnt, zone: [0.85, 1], label: T.burnt > 0.01 ? `Golden ${Math.round(T.gold * 100)}% · Burnt ${Math.round(T.burnt * 100)}%` : `Golden ${Math.round(T.gold * 100)}%`, good: T.gold >= 0.85 };
    },
    can(G) { const T = this.tally(G); return T.gold + T.burnt >= 0.4; },
    goal(G) { const T = this.tally(G); return T.gold >= 0.85 && T.burnt <= 0.05; },
    stars(G) { const T = this.tally(G); return T.gold >= 0.8 && T.burnt <= 0.06 ? 3 : T.gold >= 0.55 && T.burnt <= 0.2 ? 2 : 1; },
    note(G, n) {
      const T = this.tally(G);
      if (n === 3) return 'Golden all the way round.';
      if (T.burnt > 0.12) return 'Keep the torch moving so it doesn’t burn.';
      return 'Toast the pale patches too.';
    },
    hint(t) {
      const a = 0.25 + ((t * 0.9) % 1) * 2.6, [x, y] = collarPos(a);
      return { x, y: y + (COARSE ? 96 : 0), down: true };
    },
  },

  /* 4. CREAM ------------------------------------------------------------- */
  {
    id: 'cream', name: 'Cream', title: 'Swirl on the cream', sub: 'Press and hold. Let go when it’s in the green.',
    enter(G) { G.siphon = { on: false, x: CX + 60, y: 200, held: 0, said: false, spin: 0 }; },
    down(G) { G.siphon.on = true; G.siphon.held = 0; },
    up(G) { G.siphon.on = false; },
    key(G, on) { G.siphon.on = on; if (on) G.siphon.held = 0; },
    update(G, dt) {
      const s = G.siphon, S = G.S;
      if (s.on && S.creamP < CREAM_MAX) {
        s.held += dt;
        S.creamP = Math.min(CREAM_MAX, S.creamP + 0.4 * dt * Math.min(1, 0.35 + s.held * 3));
        S.creamV++;
        s.spin += dt * 9;
        if (S.creamP > 1.24 && !s.said) { s.said = true; G.say('Wobbly!', CX + 90, 230, '#ffb3a0'); sfx.warn(); }
        if (Math.random() < dt * 30) G.spawn({ x: s.x, y: s.y + 4, vx: rand(-50, 50), vy: rand(-60, 10), g: 300, life: 0.3, size: rand(1.5, 3), col: '#ffffff' });
      }
      const D = dome(S.creamP), a = D ? D.a : 40, top = D ? CR.baseY - D.h : CR.baseY - 10;
      const r = s.on ? a * 0.45 * Math.max(0.15, 1 - (D ? D.p : 0)) : 0;
      const tx = CX + (D ? D.lean * 80 : 0) + Math.cos(s.spin) * r, ty = Math.min(top - 22 + Math.sin(s.spin) * r * K, 330);
      s.x += (tx - s.x) * Math.min(1, dt * 12); s.y += (ty - s.y) * Math.min(1, dt * 12);
      if (G.audio) sfx.set('hiss', s.on && S.creamP < CREAM_MAX ? 0.22 : 0);
    },
    tool(G) { return (g) => drawSiphon(g, G.siphon.x, G.siphon.y, G.siphon.on ? 1 : 0); },
    meter(G) {
      const p = G.S.creamP, v = p / CREAM_MAX, inZ = p >= CREAM_ZONE[0] && p <= CREAM_ZONE[1];
      return { v, zone: [CREAM_ZONE[0] / CREAM_MAX, CREAM_ZONE[1] / CREAM_MAX], label: inZ ? 'Just right' : p > CREAM_ZONE[1] ? (p > 1.24 ? 'Wobbly!' : 'A bit tall') : p > 0.02 ? 'Keep going' : 'Hold to swirl', good: inZ };
    },
    can(G) { return G.S.creamP >= 0.5; },
    goal(G) { const p = G.S.creamP; return p >= CREAM_ZONE[0] && p <= CREAM_ZONE[1] && !G.siphon.on; },
    stars(G) { const p = G.S.creamP; return p >= CREAM_ZONE[0] && p <= CREAM_ZONE[1] ? 3 : p >= 0.74 && p <= 1.26 ? 2 : 1; },
    note(G, n) { const p = G.S.creamP; return n === 3 ? 'A just-right swirl.' : p < CREAM_ZONE[0] ? 'Hold a little longer for a fuller swirl.' : 'Let go a touch earlier.'; },
    hint(t) { const k = (t % 2.4) / 2.4; return { x: CX, y: 640, down: k > 0.12 && k < 0.8, hold: clamp((k - 0.12) / 0.68, 0, 1) }; },
  },

  /* 5. COCOA ------------------------------------------------------------- */
  {
    id: 'cocoa', name: 'Cocoa', title: 'Dust with cocoa', sub: 'Shake the sifter over the cream.',
    enter(G) { G.sift = { x: 640, y: 190, vx: 0, vy: 0, lastDir: 0, energy: 0, fill: 1, tilt: 0, held: false }; },
    aim(G, p) { const off = G.ptype === 'touch' ? 80 : 0; const s = G.sift; s.x = clamp(p.x, 50, W - 60); s.y = clamp(p.y - off, 60, RIM_Y - 185); },
    down(G, p) { G.sift.held = true; this.aim(G, p); this.burst(G, 10); },
    move(G, p, isDown) {
      const s = G.sift; if (!isDown && G.ptype !== 'mouse') return;
      const ox = s.x; this.aim(G, p);
      const vx = (s.x - ox) / Math.max(1e-3, G.dtMove);
      const dir = Math.abs(vx) > 120 ? Math.sign(vx) : 0;
      if (isDown && dir && s.lastDir && dir !== s.lastDir) { this.burst(G, 26); sfx.shake(); s.tilt = dir * 0.18; }
      if (dir) s.lastDir = dir;
      if (isDown && Math.abs(vx) > 40 && Math.random() < 0.5) this.burst(G, 2);
    },
    up(G) { G.sift.held = false; },
    burst(G, n) {
      const s = G.sift;
      for (let i = 0; i < n; i++) {
        const x = s.x + rand(-36, 36), y = s.y + rand(4, 16), lx = x + rand(-6, 6);
        let land = null, kind = 'counter';
        const L = creamLanding(G.S, lx);
        if (L) { land = L[0]; kind = L[1]; }
        else if (Math.abs(lx - CX) < COLLAR_RX + 20) { land = COLLAR_Y - 20 + Math.random() * 30; kind = 'collar'; }
        else land = rand(BASE_Y + 20, 940);
        G.spawn({ x, y, vx: rand(-12, 12), vy: rand(30, 90), g: 520, life: 3, size: rand(1.1, 2.4), col: '#5b341c', dust: 1, land, kind, lx });
        if (Math.random() < 0.2) G.spawn({ x, y: y + 10, vx: rand(-20, 20), vy: rand(10, 40), g: 0, life: rand(0.6, 1.2), size: rand(10, 18), grow: 16, col: 'rgba(120,75,45,', smoke: 0.45 });
      }
    },
    land(G, p) {
      const S = G.S;
      if (typeof p.kind === 'number') {
        const ui = Math.floor(p.kind / CR.DV), vi = p.kind % CR.DV;
        S.rdust[p.kind] = Math.min(1.4, S.rdust[p.kind] + 0.07);
        for (const du of [-1, 1]) { const u2 = ui + du; if (u2 >= 0 && u2 < CR.DU) S.rdust[u2 * CR.DV + vi] = Math.min(1.4, S.rdust[u2 * CR.DV + vi] + 0.025); }
        S.creamV++;
      }
      else if (p.kind === 'collar') { const th = Math.acos(clamp((p.lx - CX) / COLLAR_RX, -1, 1)) * (Math.random() < 0.5 ? 1 : -1), i = Math.round((wrapAng(th) / TAU) * NSEG) % NSEG; S.cdust[i] = Math.min(1, S.cdust[i] + 0.05); }
      else if (S.specks.length < 500) S.specks.push([p.x, p.y, rand(0.8, 1.8)]);
    },
    update(G, dt) {
      const s = G.sift; s.tilt *= Math.pow(0.001, dt);
      if (s.held && Math.random() < dt * 8) this.burst(G, 1);
    },
    tool(G) { return (g) => drawSifter(g, G.sift.x, G.sift.y, 0.8, G.sift.tilt); },
    meter(G) { const v = dustCoverage(G.S); return { v, zone: [0.8, 1], label: v >= 0.8 ? 'Beautifully dusted' : 'Cocoa ' + Math.round(v * 100) + '%', good: v >= 0.8 }; },
    can(G) { return dustCoverage(G.S) >= 0.3; },
    goal(G) { return dustCoverage(G.S) >= 0.8; },
    stars(G) { const v = dustCoverage(G.S); return v >= 0.75 ? 3 : v >= 0.5 ? 2 : 1; },
    note(G, n) { return n === 3 ? 'Beautifully dusted.' : 'Shake over every side of the cream.'; },
    hint(t) { const k = t % 2.4; if (k < 0.6) return { x: lerp(640, CX + 40, k / 0.6), y: 270, down: true }; return { x: CX + Math.sin((k - 0.6) * 18) * 60, y: 270 + Math.cos((k - 0.6) * 9) * 6, down: true }; },
  },

  /* 6. WAFER ------------------------------------------------------------- */
  {
    id: 'wafer', name: 'Wafer', title: 'Add the wafer', sub: 'Drag it from the saucer onto the cream.',
    enter(G) { G.wf = { x: SAUCER.x, y: SAUCER.y - 8, ang: 0, s: 1, drag: false, home: true, valid: false, anchor: null, pop: 0 }; },
    down(G, p) {
      const w = G.wf; if (G.S.wafer && G.S.wafer.placed) return;
      w.drag = true; w.home = false; w.pop = 0; sfx.tick(); this.move(G, p, true);
    },
    move(G, p, isDown) {
      const w = G.wf; if (!w.drag || !isDown) return;
      const off = G.ptype === 'touch' ? 70 : 24;
      w.x = clamp(p.x, 40, W - 40); w.y = clamp(p.y - off, 140, H - 40);
      const top = creamTopAt(G.S, w.x);
      w.valid = top != null && w.y > top - 150 && w.y < top + 90;
      w.anchor = w.valid ? { x: w.x, y: top + 10 } : null;
    },
    up(G) {
      const w = G.wf; if (!w.drag) return; w.drag = false;
      if (w.valid && w.anchor) {
        const lean = clamp((w.anchor.x - CX) / 120, -1, 1) * 0.42;
        const dust = dustAt(G.S, w.anchor.x);
        G.S.wafer = { x: w.anchor.x, y: w.anchor.y, ang: lean, sink: -60, placed: true, dust, t: 0 };
        sfx.squish(); setTimeout(() => sfx.crunch(), 120); buzz(25);
        G.say('Perfect!', w.anchor.x, w.anchor.y - 170, '#ffe1a0');
      } else { sfx.whoosh(); G.say('Drop it on the cream', CX, 250, '#ffffff'); }
    },
    update(G, dt) {
      const w = G.wf;
      if (G.S.wafer && G.S.wafer.placed) { const P = G.S.wafer; P.t += dt; P.sink = -60 * (1 - easeOutBack(P.t / 0.35)) + 28; return; }
      w.pop = Math.min(1, w.pop + dt * 6);
      if (w.drag) {
        const lean = clamp((w.x - CX) / 120, -1, 1) * 0.42;
        w.ang += (lean - w.ang) * Math.min(1, dt * 14);
      } else if (!w.home) {
        const hx = SAUCER.x, hy = SAUCER.y - 8;
        w.x += (hx - w.x) * Math.min(1, dt * 10); w.y += (hy - w.y) * Math.min(1, dt * 10); w.ang *= Math.pow(0.001, dt);
        if (Math.abs(w.x - hx) + Math.abs(w.y - hy) < 6) w.home = true;
      }
    },
    tool(G) {
      return (g) => {
        if (G.S.wafer && G.S.wafer.placed) return;
        const w = G.wf;
        if (w.home) { // lying flat on the saucer
          g.save(); g.translate(SAUCER.x, SAUCER.y - 8); g.rotate(-0.08); g.scale(0.74, 0.3); drawWafer(g, 0, 64, 0, 1); g.restore();
          return;
        }
        if (w.drag && w.valid && w.anchor) {
          g.save(); g.fillStyle = 'rgba(80,40,20,.25)'; g.beginPath(); g.ellipse(w.anchor.x, w.anchor.y, 34, 10, 0, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(255,225,150,.95)'; g.lineWidth = 2.5; g.setLineDash([5, 5]); g.lineDashOffset = -G.t * 18;
          g.beginPath(); g.ellipse(w.anchor.x, w.anchor.y, 42, 14, 0, 0, TAU); g.stroke(); g.restore();
        }
        drawWafer(g, w.x, w.y, w.ang, 0.85 + 0.15 * easeOutBack(w.pop));
      };
    },
    meter() { return null; },
    can(G) { return !!(G.S.wafer && G.S.wafer.placed); },
    goal(G) { return this.can(G); },
    stars() { return 3; },
    note() { return 'Wafer placed with style.'; },
    hint(t) {
      const k = (t % 2.8) / 2.8, top = 330;
      if (k < 0.1) return { x: SAUCER.x, y: SAUCER.y, down: false };
      if (k < 0.7) { const f = easeOut((k - 0.1) / 0.6); return { x: lerp(SAUCER.x, CX + 30, f), y: lerp(SAUCER.y, top, f), down: true }; }
      return { x: CX + 30, y: top, down: false };
    },
  },
];

/* ---------------------------------------------------------------------------
   Game shell: layout, input, loop, effects, finale, sharing, and the public API.
--------------------------------------------------------------------------- */
const svg = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const UI_ICON = {
  sound: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  redo: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  again: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',
};
const SMOKE_SPR = {};
const GOAL_LINES = { pour: 'Right on the line!', pipe: 'Full ring!', torch: 'Golden!', cream: 'Just right!', cocoa: 'Lovely dusting!', wafer: '' };
const TITLES = [[18, 'Taiyaki Bar would hire you!'], [16, 'Christmas market pro'], [13, 'Cosy and delicious'], [10, 'Homemade charm'], [0, 'Charmingly chaotic']];

function makeSnow() {
  const r = rng(9), a = [];
  for (let i = 0; i < 64; i++) {
    const front = i < 7;
    a.push({ x: r() * W, y: r() * H, r: front ? 5 + r() * 5 : 0.8 + r() * 2.4, vy: front ? 70 + r() * 40 : 18 + r() * 40, ph: r() * TAU, front });
  }
  return a;
}
function drawSnow(g, snow, front, t, oy) {
  const span = H + (oy || 0) * 1.7 + 20, top = -(oy || 0) - 10;
  for (const f of snow) {
    if (f.front !== front) continue;
    const x = f.x + Math.sin(t * 0.8 + f.ph) * 14, y = top + (((f.y - top) % span) + span) % span;
    g.fillStyle = front ? 'rgba(255,255,255,.18)' : `rgba(255,255,255,${0.35 + 0.35 * (f.r / 3.2)})`;
    g.beginPath(); g.arc(x, y, f.r, 0, TAU); g.fill();
  }
}

class Game {
  constructor(opts) {
    this.opts = opts || {};
    this.lights = makeLights(); this.snow = makeSnow();
    this.parts = []; this.texts = []; this.trail = [];
    this.t = 0; this.cam = { s: 1, y: 0 };
    this.ptype = COARSE ? 'touch' : 'mouse';
    this.dtMove = 0.016; this.lastMove = 0;
    this.build();
  }

  /* ---------- DOM ---------- */
  build() {
    const el = document.createElement('div');
    el.className = 'hcg-overlay';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', this.opts.gameTitle || 'Make your own Taiyaki Bar hot chocolate');
    el.innerHTML = `
      <div class="hcg-shell">
        <header class="hcg-top">
          <div class="hcg-brand"><span class="hcg-kicker">Taiyaki Bar · Prague</span><span class="hcg-title">${this.opts.gameTitle || 'Make your own hot chocolate'}</span></div>
          <div class="hcg-tools">
            <button type="button" class="hcg-ico hcg-mute"></button>
            <button type="button" class="hcg-ico hcg-close" aria-label="Close game">${svg(UI_ICON.close)}</button>
          </div>
        </header>
        <ol class="hcg-steps" aria-label="Steps"><span class="hcg-rail"></span><span class="hcg-rail-fill"></span>
          ${STEPS.map((s, i) => `<li class="hcg-dot" data-i="${i}" aria-label="Step ${i + 1}: ${s.name}"><svg viewBox="0 0 24 24">${ICONS[s.id]}</svg><b></b></li>`).join('')}
        </ol>
        <div class="hcg-meter" aria-hidden="true"><div class="hcg-track"><div class="hcg-zone"></div><div class="hcg-fill"></div><div class="hcg-fill2"></div></div><span class="hcg-mlabel"></span></div>
        <div class="hcg-stage"><canvas aria-label="Your hot chocolate. Use touch or the mouse to build it step by step."></canvas></div>
        <div class="hcg-copy" aria-live="polite"><h2 class="hcg-h"></h2><p class="hcg-p"></p></div>
        <div class="hcg-actions">
          <button type="button" class="hcg-btn hcg-ghost hcg-redo">${svg(UI_ICON.redo)}<span>Redo</span></button>
          <button type="button" class="hcg-btn hcg-primary hcg-next"><span>Next</span>${svg(UI_ICON.next)}</button>
        </div>
        <div class="hcg-results" aria-live="polite"></div>
      </div>`;
    this.root = el;
    const $ = (s) => el.querySelector(s);
    this.canvas = $('canvas'); this.ctx = this.canvas.getContext('2d');
    this.stage = $('.hcg-stage'); this.dots = [...el.querySelectorAll('.hcg-dot')];
    this.railFill = $('.hcg-rail-fill');
    this.mEl = $('.hcg-meter'); this.mZone = $('.hcg-zone'); this.mFill = $('.hcg-fill'); this.mFill2 = $('.hcg-fill2'); this.mLabel = $('.hcg-mlabel');
    this.hEl = $('.hcg-h'); this.pEl = $('.hcg-p');
    this.redoBtn = $('.hcg-redo'); this.nextBtn = $('.hcg-next'); this.muteBtn = $('.hcg-mute');
    this.copyEl = $('.hcg-copy'); this.actEl = $('.hcg-actions'); this.resEl = $('.hcg-results');
    this.setMuteIcon();
    $('.hcg-close').addEventListener('click', () => this.close());
    this.muteBtn.addEventListener('click', () => { sfx.unlock(); sfx.setMuted(!sfx.muted); this.setMuteIcon(); });
    this.nextBtn.addEventListener('click', () => this.next());
    this.redoBtn.addEventListener('click', () => this.redo());
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this.onDown(e));
    c.addEventListener('pointermove', (e) => this.onMove(e));
    c.addEventListener('pointerup', (e) => this.onUp(e));
    c.addEventListener('pointercancel', (e) => this.onUp(e));
    c.addEventListener('lostpointercapture', (e) => this.onUp(e));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    this._key = (e) => this.onKey(e);
    this._vis = () => { if (document.hidden) { sfx.suspend(); } else if (this.audio) sfx.unlock(); };
  }
  setMuteIcon() {
    this.muteBtn.innerHTML = svg(sfx.muted ? UI_ICON.mute : UI_ICON.sound);
    this.muteBtn.setAttribute('aria-label', sfx.muted ? 'Turn sound on' : 'Mute sound');
  }

  /* ---------- open / close ---------- */
  open() {
    API.current = this;
    this.prevFocus = document.activeElement;
    document.body.appendChild(this.root);
    this.prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    if (!this.opts.standalone) {
      try { history.pushState({ hcg: 1 }, ''); this.pushed = true; } catch (e) { /* ignore */ }
      this._pop = () => this.close(true);
      window.addEventListener('popstate', this._pop);
    }
    document.addEventListener('keydown', this._key); document.addEventListener('keyup', this._key);
    document.addEventListener('visibilitychange', this._vis);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
    requestAnimationFrame(() => this.root.classList.add('hcg-in'));
    this.resize(); this.newGame();
    this.running = true; this.last = performance.now();
    const loop = (now) => { if (!this.running) return; this.frame(now); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
    if (this.opts.fromGesture !== false) { sfx.unlock(); this.audio = !!sfx.ctx; }
    this.canvas.tabIndex = 0;
    setTimeout(() => this.canvas.focus({ preventScroll: true }), 50);
  }
  close(fromPop) {
    if (this.closed) return; this.closed = true;
    if (API.current === this) API.current = null;
    this.running = false; cancelAnimationFrame(this.raf); sfx.hush();
    if (this._pop) window.removeEventListener('popstate', this._pop);
    if (this.pushed && !fromPop) { this.pushed = false; try { history.back(); } catch (e) { /* ignore */ } }
    document.removeEventListener('keydown', this._key); document.removeEventListener('keyup', this._key);
    document.removeEventListener('visibilitychange', this._vis);
    if (this.ro) this.ro.disconnect();
    document.documentElement.style.overflow = this.prevOverflow || '';
    this.root.classList.remove('hcg-in');
    setTimeout(() => this.root.remove(), 280);
    if (this.prevFocus && this.prevFocus.focus) try { this.prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    if (this.opts.onClose) this.opts.onClose();
  }
  resize() {
    const r = this.stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // Portrait canvas: 4:5 at minimum, taller on phones so the scene fills the screen.
    const cw = Math.floor(Math.min(r.width, r.height * 0.8));
    const ch = Math.floor(Math.min(r.height, cw * 1.62));
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cw * ch * dpr * dpr > 3e6) dpr = Math.sqrt(3e6 / (cw * ch));
    const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
    this.canvas.style.width = cw + 'px'; this.canvas.style.height = ch + 'px';
    this.viewH = (ch / cw) * W;               // visible world height
    this.oy = (this.viewH - H) * 0.6;         // extra space goes mostly above the scene
    if (this.canvas.width !== pw || this.canvas.height !== ph || !this.L) {
      this.canvas.width = pw; this.canvas.height = ph;
      this.L = buildLayers(pw / W);
    }
  }

  /* ---------- flow ---------- */
  newGame() {
    this.S = freshState(); this.stars = [0, 0, 0, 0, 0, 0]; this.notes = [];
    this.phase = 'play'; this.parts = []; this.texts = [];
    this.cam = { s: 1, y: 0 }; this.finShift = 0;
    this.resEl.classList.remove('hcg-in'); this.resEl.innerHTML = '';
    this.copyEl.style.visibility = ''; this.actEl.style.visibility = '';
    this.dots.forEach((d) => d.classList.remove('is-done'));
    this.enter(0);
  }
  enter(i) {
    this.si = i; this.step = STEPS[i];
    this.snap = cloneState(this.S);
    this.goalHit = false; this.hintOn = true; this.hintT = 0; this.hintA = 0; this.idle = 0; this.trail = [];
    this.toolA = 0; this.isDown = false; this.touched = false;
    this.step.enter(this);
    this.dots.forEach((d, k) => { d.classList.toggle('is-on', k === i); });
    this.railFill.style.width = `calc(${(i / 5) * 100}% - ${(i / 5) * 44}px)`;
    this.hEl.textContent = this.step.title; this.pEl.textContent = this.step.sub;
    this.nextBtn.querySelector('span').textContent = i < 5 ? 'Next' : 'Serve it';
    this.mKey = '';
    this.syncUI(true);
  }
  next() {
    if (this.phase !== 'play' || !this.step.can(this)) return;
    sfx.unlock(); sfx.hush(); sfx.tick();
    const n = this.step.stars(this);
    this.stars[this.si] = n; this.notes[this.si] = this.step.note(this, n);
    const d = this.dots[this.si]; d.classList.add('is-done'); d.querySelector('b').textContent = n + '★';
    if (this.si < 5) this.enter(this.si + 1); else this.finale();
  }
  redo() {
    if (this.phase !== 'play') return;
    sfx.hush(); sfx.tick();
    this.S = cloneState(this.snap); this.parts = [];
    this.enter(this.si);
  }
  syncUI(force) {
    if (this.phase !== 'play') return;
    const st = this.step, can = st.can(this), goal = st.goal(this);
    this.nextBtn.disabled = !can;
    this.nextBtn.classList.toggle('is-ready', goal);
    const dirty = this.S.level !== this.snap.level || this.S.creamP !== this.snap.creamP || !!this.S.wafer !== !!this.snap.wafer || this.touched;
    this.redoBtn.classList.toggle('is-hidden', !dirty || (st.id === 'wafer' && !this.S.wafer));
    const m = st.meter(this);
    if (!m) { this.mEl.classList.add('is-off'); return; }
    const key = [m.v.toFixed(3), (m.v2 || 0).toFixed(3), m.label, m.good].join('|');
    if (!force && key === this.mKey) return;
    this.mKey = key;
    this.mEl.classList.remove('is-off'); this.mEl.classList.toggle('is-good', !!m.good);
    this.mZone.style.left = m.zone[0] * 100 + '%'; this.mZone.style.width = (m.zone[1] - m.zone[0]) * 100 + '%';
    this.mFill.style.width = clamp(m.v, 0, 1) * 100 + '%';
    this.mFill2.style.width = clamp(m.v2 || 0, 0, 1) * 100 + '%';
    this.mLabel.textContent = m.label;
  }

  /* ---------- input ---------- */
  pos(e) { const r = this.canvas.getBoundingClientRect(), k = W / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k - this.oy - this.cam.y }; }
  onDown(e) {
    if (this.isDown) return;
    e.preventDefault();
    sfx.unlock(); this.audio = !!sfx.ctx;
    try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    this.pid = e.pointerId; this.ptype = e.pointerType || 'mouse'; this.isDown = true;
    this.touched = true; this.hintOn = false; this.idle = 0; this.lastMove = performance.now();
    if (this.phase === 'play' && this.step.down) this.step.down(this, this.pos(e));
  }
  onMove(e) {
    if (this.isDown && e.pointerId !== this.pid) return;
    const now = performance.now();
    this.dtMove = clamp((now - this.lastMove) / 1000, 0.004, 0.1); this.lastMove = now;
    if (e.pointerType) this.ptype = e.pointerType;
    if (this.isDown) this.idle = 0;
    if (this.phase === 'play' && this.step.move) this.step.move(this, this.pos(e), this.isDown);
  }
  onUp(e) {
    if (!this.isDown || e.pointerId !== this.pid) return;
    this.isDown = false;
    if (this.phase === 'play' && this.step.up) this.step.up(this, this.pos(e));
  }
  onKey(e) {
    if (e.key === 'Escape' && e.type === 'keydown' && !this.opts.standalone) { this.close(); return; }
    if (this.phase !== 'play') return;
    const onBtn = e.target && e.target.closest && e.target.closest('button');
    if (e.code === 'Space' && this.step.key && !onBtn) {
      e.preventDefault(); if (e.repeat) return;
      sfx.unlock(); this.audio = !!sfx.ctx; this.hintOn = false; this.touched = true;
      this.step.key(this, e.type === 'keydown');
    }
    if (e.key === 'Enter' && e.type === 'keydown' && !onBtn) this.next();
  }

  /* ---------- effects ---------- */
  spawn(p) { if (this.parts.length > 900) return; p.t = 0; this.parts.push(p); }
  say(text, x, y, col) { this.texts.push({ text, x, y, col: col || '#fff', t: 0 }); }
  sparkle(x, y, n) {
    for (let i = 0; i < n; i++) this.spawn({ x: x + rand(-40, 40), y: y + rand(-30, 30), vx: rand(-80, 80), vy: rand(-140, -40), g: 120, life: rand(0.5, 1), size: rand(2, 4), col: '#ffe3a3', add: 1, star: 1 });
  }
  confetti() {
    const cols = ['#f6c66f', '#a8322d', '#f4efe6', '#3f7356', '#e8836f'];
    const n = REDUCED ? 30 : 110;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      this.spawn({ x: CX + side * 330, y: 820, vx: -side * rand(120, 420), vy: rand(-900, -520), g: 900, drag: 1.6, life: rand(2, 3.2), size: rand(6, 11), col: cols[i % cols.length], conf: 1, rot: rand(0, TAU), vr: rand(-12, 12) });
    }
  }
  updateParts(dt) {
    const keep = [];
    for (const p of this.parts) {
      p.t += dt;
      if (p.drag) { p.vx *= Math.pow(1 / (1 + p.drag), dt); p.vy = Math.min(p.vy, 600); }
      p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grow) p.size += p.grow * dt;
      if (p.rot != null) p.rot += p.vr * dt;
      if (p.dust && p.y >= p.land) { if (this.step && this.step.land) this.step.land(this, p); continue; }
      if (p.t < p.life && p.y < H + 40) keep.push(p);
    }
    this.parts = keep;
    for (const tx of this.texts) tx.t += dt;
    this.texts = this.texts.filter((tx) => tx.t < 1.4);
  }
  drawParts(g) {
    for (const p of this.parts) {
      const a = 1 - p.t / p.life;
      if (p.smoke) {
        if (!p.spr) { const c = mkCanvas(64, 64), cg = c.getContext('2d'); cg.drawImage(puff(), 0, 0); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = p.col + '1)'; cg.fillRect(0, 0, 64, 64); p.spr = SMOKE_SPR[p.col] || (SMOKE_SPR[p.col] = c); }
        g.globalAlpha = a * 0.55 * p.smoke; g.drawImage(p.spr, p.x - p.size * 1.6, p.y - p.size * 1.6, p.size * 3.2, p.size * 3.2); g.globalAlpha = 1; continue;
      }
      if (p.conf) {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.globalAlpha = Math.min(1, a * 2);
        g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * Math.abs(Math.cos(p.rot * 1.3)) + 1); g.restore(); continue;
      }
      if (p.add) { g.save(); g.globalCompositeOperation = 'lighter'; }
      g.globalAlpha = p.dust ? 1 : Math.min(1, a * 1.5);
      g.fillStyle = p.col;
      if (p.star) { star4(g, p.x, p.y, p.size * 2 * a + 1, p.col); }
      else { g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      if (p.add) g.restore();
    }
  }
  drawTexts(g) {
    for (const tx of this.texts) {
      const k = tx.t / 1.4, a = k < 0.15 ? k / 0.15 : 1 - smooth((k - 0.6) / 0.4), s = 0.8 + 0.2 * easeOutBack(Math.min(1, tx.t / 0.3));
      g.save(); g.globalAlpha = Math.max(0, a); g.translate(tx.x, tx.y - k * 50); g.scale(s, s);
      g.font = '700 40px Fraunces, Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(20,12,6,.65)'; g.lineJoin = 'round'; g.strokeText(tx.text, 0, 0);
      g.fillStyle = tx.col; g.fillText(tx.text, 0, 0); g.restore();
    }
  }
  drawHint(g, dt) {
    const want = this.hintOn && this.phase === 'play';
    this.hintA = clamp(this.hintA + (want ? dt * 3 : -dt * 5), 0, 1);
    if (this.hintA <= 0) { this.trail = []; return; }
    this.hintT += dt;
    const h = this.step.hint(this.hintT);
    if (h.down) this.trail.push([h.x, h.y]); else this.trail = [];
    if (this.trail.length > 18) this.trail.shift();
    g.save(); g.globalAlpha = this.hintA;
    for (let i = 0; i < this.trail.length; i++) {
      const [x, y] = this.trail[i], f = i / this.trail.length;
      g.fillStyle = `rgba(255,255,255,${0.35 * f})`; g.beginPath(); g.arc(x, y, 4 + f * 10, 0, TAU); g.fill();
    }
    const pulse = (this.hintT * 1.6) % 1;
    if (h.down) {
      g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - pulse)})`; g.lineWidth = 3;
      g.beginPath(); g.arc(h.x, h.y, 30 + pulse * 26, 0, TAU); g.stroke();
    }
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14;
    g.fillStyle = h.down ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.55)';
    g.beginPath(); g.arc(h.x, h.y, h.down ? 22 : 26, 0, TAU); g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, 30, 0, TAU); g.stroke();
    if (h.hold != null && h.down) {
      g.strokeStyle = '#f6c66f'; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.arc(h.x, h.y, 38, -Math.PI / 2, -Math.PI / 2 + TAU * h.hold); g.stroke();
    }
    g.restore();
  }

  /* ---------- loop ---------- */
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016); this.last = now; this.t += dt;
    for (const f of this.snow) f.y += f.vy * dt * (REDUCED ? 0.4 : 1);
    if (this.phase === 'play') {
      this.step.update(this, dt);
      if (!this.goalHit && this.step.goal(this)) {
        this.goalHit = true; sfx.chime(); buzz(20);
        const line = GOAL_LINES[this.step.id];
        if (line) this.say(line, CX, 230, '#ffe1a0');
        this.sparkle(CX, RIM_Y - 40, 14);
      }
      if (!this.isDown) { this.idle += dt; if (this.idle > 6 && !this.step.goal(this)) { this.hintOn = true; } }
      this.toolA = Math.min(1, this.toolA + dt * 4);
      this.syncUI(false);
    } else this.updateFinale(dt);
    this.updateParts(dt);
    this.render(dt);
  }
  render(dt) {
    const g = this.ctx, s = this.canvas.width / W, S = this.S;
    if (!this.L) return;
    g.setTransform(s, 0, 0, s, 0, s * (this.oy + this.cam.y));
    const st = this.phase === 'play' ? this.step : null;
    const toolFn = st && st.tool ? st.tool(this) : null;
    const k = easeOut(this.toolA);
    drawScene(g, S, this.L, {
      t: this.t, lights: this.lights,
      steam: S.level > 0.4 ? (S.creamP > 0 ? 0.55 : 1) : 0,
      fillLine: st && st.id === 'pour',
      stream: st && st.stream ? st.stream(this) : null,
      guide: st && st.id === 'pipe' && !st.goal(this) ? st.guide(this) : st && st.id === 'torch' ? st.guide(this) : null,
      snowBack: (gg) => drawSnow(gg, this.snow, false, this.t, this.oy),
      snowFront: (gg) => drawSnow(gg, this.snow, true, this.t, this.oy),
      tool: toolFn ? (gg) => { gg.save(); gg.globalAlpha = k; gg.translate((1 - k) * 80, -(1 - k) * 80); toolFn(gg); gg.restore(); } : null,
      particles: (gg) => this.drawParts(gg),
      viewTop: -this.oy - this.cam.y, viewBottom: this.viewH - this.oy - this.cam.y,
    });
    this.drawTexts(g);
    this.drawHint(g, dt);
  }

  /* ---------- finale ---------- */
  finale() {
    const S = this.S;
    this.phase = 'finale'; this.finT = 0; this.starShown = 0;
    this.dots.forEach((d) => d.classList.remove('is-on'));
    this.railFill.style.width = 'calc(100% - 44px)';
    this.mEl.classList.add('is-off');
    this.copyEl.style.visibility = 'hidden'; this.actEl.style.visibility = 'hidden';
    const side = S.wafer && S.wafer.x > CX ? -1 : 1, sx = CX + side * 46;
    const top = creamTopAt(S, sx);
    S.spoonAt = { x: sx, y: (top == null ? RIM_Y - 40 : top) + 16, ang: side * 0.36, dust: 0.6 };
    S.spoon = 0;
    this.total = this.stars.reduce((a, b) => a + b, 0);
    const best = parseInt(store.get('hcg-best') || '0', 10);
    this.newBest = this.total > best; if (this.newBest) store.set('hcg-best', String(this.total));
    sfx.whoosh();
  }
  updateFinale(dt) {
    const f = (this.finT += dt), S = this.S;
    S.spoon = clamp((f - 0.15) / 0.5, 0, 1);
    if (f > 0.55 && !this.fanfared) { this.fanfared = true; sfx.squish(); }
    if (f > 0.75 && !this.confettied) { this.confettied = true; this.confetti(); sfx.fanfare(); buzz([20, 60, 20]); }
    const k = easeOut((f - 0.6) / 0.9);
    this.cam.y = lerp(0, -(this.finShift || 0), k);
    if (f > 1.1 && !this.resultsShown) { this.resultsShown = true; this.showResults(); }
    if (this.resultsShown) {
      const big = this.total >= 16 ? 3 : this.total >= 11 ? 2 : 1;
      const want = Math.min(3, Math.floor((f - 1.35) / 0.28) + 1);
      while (this.starShown < want && this.starShown < 3) {
        const i = this.starShown++, el = this.resEl.querySelectorAll('.hcg-rbig i')[i];
        if (el) { el.classList.add('show'); if (i < big) { el.classList.add('on'); sfx.star(i); } }
      }
    }
  }
  showResults() {
    const total = this.total, title = TITLES.find(([n]) => total >= n)[1];
    let worst = -1; this.stars.forEach((n, i) => { if (n < 3 && (worst < 0 || n < this.stars[worst])) worst = i; });
    const tip = worst < 0 ? 'Every step perfect. Just like ours!' : `Tip for next time: ${this.notes[worst]}`;
    const photo = this.opts.photo ? `<div class="hcg-rphoto"><img src="${String(this.opts.photo).replace(/"/g, '&quot;')}" alt="The real Taiyaki Bar hot chocolate"><span>The real one from Taiyaki Bar, with its torched marshmallow rim. How does yours compare?</span></div>` : '';
    this.resEl.innerHTML = `
      <div class="hcg-rbig" aria-hidden="true"><i>★</i><i>★</i><i>★</i></div>
      <h2 class="hcg-rtitle">${title}</h2>
      <p class="hcg-rsum"><strong>${total} of 18 stars</strong>${this.newBest ? '<span class="hcg-rnew">New best</span>' : ''}</p>
      <div class="hcg-rgrid">${STEPS.map((s, i) => `<div class="hcg-rcell"><svg viewBox="0 0 24 24">${ICONS[s.id]}</svg>${s.name}<span>${'★'.repeat(this.stars[i])}<em>${'★'.repeat(3 - this.stars[i])}</em></span></div>`).join('')}</div>
      <p class="hcg-rtip">${tip}</p>
      ${photo}
      <div class="hcg-rrow">
        <button type="button" class="hcg-btn hcg-ghost hcg-again">${svg(UI_ICON.again)}<span>Make another</span></button>
        <button type="button" class="hcg-btn hcg-primary hcg-share">${svg(UI_ICON.share)}<span>Share</span></button>
      </div>`;
    // lift the drink so it sits above the results panel
    const cr = this.canvas.getBoundingClientRect(), pr = this.resEl.getBoundingClientRect(), kk = W / cr.width;
    const panelTop = (pr.top - cr.top) * kk - this.oy, viewTop = -this.oy;
    const S = this.S, ct = creamTopAt(S, CX) || RIM_Y - 60;
    let top = ct - 20;
    if (S.wafer) top = Math.min(top, S.wafer.y - 150);
    if (S.spoonAt) top = Math.min(top, S.spoonAt.y - 120);
    const need = 880 - panelTop, room = top - viewTop - 12;
    this.finShift = clamp(Math.min(need, room), 0, 360);
    this.resEl.querySelector('.hcg-again').addEventListener('click', () => { sfx.tick(); this.fanfared = this.confettied = this.resultsShown = false; this.newGame(); });
    this.resEl.querySelector('.hcg-share').addEventListener('click', (e) => this.share(e.currentTarget));
    requestAnimationFrame(() => this.resEl.classList.add('hcg-in'));
    this.resEl.tabIndex = -1; setTimeout(() => this.resEl.focus({ preventScroll: true }), 400);
  }
  renderShareCard() {
    const c = mkCanvas(1080, 1350), g = c.getContext('2d');
    const L = buildLayers(1.35);
    g.setTransform(1.35, 0, 0, 1.35, 0, 0);
    g.translate(0, 40);
    drawScene(g, this.S, L, { t: this.t, lights: this.lights, steam: 0.7, snowBack: (gg) => drawSnow(gg, this.snow, false, this.t) });
    g.setTransform(1, 0, 0, 1, 0, 0);
    let gr = g.createLinearGradient(0, 0, 0, 330);
    gr.addColorStop(0, 'rgba(8,12,10,.92)'); gr.addColorStop(1, 'rgba(8,12,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 1080, 330);
    g.textAlign = 'center';
    g.fillStyle = '#ef8a73'; g.font = '700 30px Inter, system-ui, sans-serif';
    g.fillText('T A I Y A K I   B A R   ·   P R A G U E', 540, 86);
    g.fillStyle = '#f4efe6'; g.font = '600 66px Fraunces, Georgia, "Times New Roman", serif';
    g.fillText('My hot chocolate', 540, 168);
    g.fillStyle = '#f6c66f'; g.font = '700 46px Inter, system-ui, sans-serif';
    g.fillText('★'.repeat(this.total >= 16 ? 3 : this.total >= 11 ? 2 : 1) + '  ' + this.total + '/18', 540, 240);
    gr = g.createLinearGradient(0, 1180, 0, 1350);
    gr.addColorStop(0, 'rgba(8,12,10,0)'); gr.addColorStop(1, 'rgba(8,12,10,.9)');
    g.fillStyle = gr; g.fillRect(0, 1180, 1080, 170);
    g.fillStyle = 'rgba(244,239,230,.85)'; g.font = '500 30px Inter, system-ui, sans-serif';
    g.fillText(this.opts.shareFooter || 'The Christmasiest Trip', 540, 1300);
    return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
  }
  async share(btn) {
    sfx.tick();
    const label = btn.querySelector('span'), old = label.textContent;
    label.textContent = 'Preparing…';
    try {
      const blob = await this.renderShareCard();
      const file = new File([blob], 'my-taiyaki-bar-hot-chocolate.png', { type: 'image/png' });
      const text = `I made a Taiyaki Bar hot chocolate: ${this.total}/18 stars!`;
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My Taiyaki Bar hot chocolate', text });
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        label.textContent = 'Saved image'; setTimeout(() => (label.textContent = old), 1800); return;
      }
    } catch (e) { /* share sheet dismissed */ }
    label.textContent = old;
  }
}

/* ---------- Teaser card for embedding in a page ---------- */
function demoState() {
  const S = freshState(), r = rng(5);
  S.level = 0.9;
  for (let i = 0; i < NSEG; i++) { S.amount[i] = 1 + r() * 0.15; S.toast[i] = 0.7 + r() * 0.22 + Math.sin(i * 0.7) * 0.06; }
  S.creamP = 1;
  for (let i = 0; i < S.rdust.length; i++) S.rdust[i] = 0.7 + r() * 0.5;
  const wx = CX - 34, top = creamTopAt(S, wx);
  S.wafer = { x: wx, y: top + 10, ang: -0.42, sink: 28, placed: true, dust: 0.8 };
  const sx = CX + 48, st = creamTopAt(S, sx);
  S.spoonAt = { x: sx, y: st + 16, ang: 0.36, dust: 0.8 }; S.spoon = 1;
  return S;
}
const CARD_TOP = 200;
function mountCard(el, opts) {
  opts = opts || {};
  el.innerHTML = `
    <div class="hcg-card"><div class="hcg-card-in">
      <div class="hcg-card-stage"><button type="button" class="hcg-card-art" aria-label="Play: make your own Taiyaki Bar hot chocolate"><canvas aria-hidden="true"></canvas><span class="hcg-play">${svg(UI_ICON.play)}Play</span></button></div>
      <div class="hcg-card-body">
        <div class="hcg-card-k">Mini game</div>
        <h3 class="hcg-card-h">${opts.title || 'Make your own Taiyaki Bar hot chocolate'}</h3>
        <p class="hcg-card-p">${opts.blurb || 'Pour, pipe the marshmallow, torch it golden, then top it off. Six quick steps.'}</p>
        <p class="hcg-card-best" hidden></p>
      </div>
    </div></div>`;
  const cv = el.querySelector('canvas'), art = el.querySelector('.hcg-card-art'), bestEl = el.querySelector('.hcg-card-best');
  const S = demoState(), lights = makeLights();
  const showBest = () => { const b = parseInt(store.get('hcg-best') || '0', 10); bestEl.hidden = !b; bestEl.textContent = b ? `Your best: ${b} of 18 stars` : ''; };
  const draw = () => {
    const r = art.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
    if (cv.width === cw && cv.height === ch) return;
    cv.width = cw; cv.height = ch;
    const sc = cw / W, L = buildLayers(sc), g = cv.getContext('2d');
    g.setTransform(sc, 0, 0, sc, 0, -CARD_TOP * sc);
    drawScene(g, S, L, { t: 1, lights, steam: 0.7, viewTop: CARD_TOP, viewBottom: CARD_TOP + W * (ch / cw) });
  };
  const ro = new ResizeObserver(draw); ro.observe(art);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { resetArtCaches(); cv.width = 0; draw(); });
  showBest();
  art.addEventListener('click', () => {
    sfx.unlock();
    const game = new Game({ ...opts, onClose: () => { showBest(); if (opts.onClose) opts.onClose(); } });
    game.open();
  });
  return { destroy() { ro.disconnect(); el.innerHTML = ''; } };
}

const API = {
  version: '2.0.0',
  /** The open game, if any (handy for debugging). */
  current: null,
  /** Render the teaser card (with a Play button) into `el`. Options: { photo, title, blurb, shareFooter } */
  mount: (el, opts) => mountCard(el, opts),
  /** Open the game straight away (call from a click handler so sound can start). */
  open: (opts) => { const g = new Game(opts); g.open(); return g; },
};
window.HotChocolateGame = API;
const autoMount = () => document.querySelectorAll('[data-hot-chocolate]:not([data-hcg-ready])').forEach((el) => {
  el.setAttribute('data-hcg-ready', '');
  API.mount(el, { photo: el.getAttribute('data-photo') || '', shareFooter: el.getAttribute('data-footer') || undefined });
});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount); else autoMount();

})();
