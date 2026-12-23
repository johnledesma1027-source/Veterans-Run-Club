// Paints the artwork at the top of the site. From the repo folder: node art/skyline.js
// (needs Playwright). Writes images/skyline-wide.jpg and images/skyline-tall.jpg.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const WIDE = {
  name: 'skyline-wide', W: 2560, H: 1440, horizon: 1000, shore: 1168, k: 1,
  sunX: .598, cluster: .668, cathedral: .903, dome: .495, bridge: [.085, .245, .405],
  boat: { x: .395, y: 1112, s: 1 }, lamp: .035, birds: [.815, .34],
  runners: [
    { x: .165, y: 1392, h: 326, pose: 'flight' },
    { x: .285, y: 1350, h: 304, pose: 'drive', cap: 1 },
    { x: .395, y: 1398, h: 340, pose: 'land', tail: 1 },
    { x: .505, y: 1352, h: 312, pose: 'flight' },
    { x: .590, y: 1400, h: 346, pose: 'stance', cap: 1 },
    { x: .690, y: 1356, h: 312, pose: 'flight', tail: 1 },
    { x: .792, y: 1386, h: 342, pose: 'drive', flag: 1 },
  ],
};
const TALL = {
  name: 'skyline-tall', W: 1080, H: 2200, horizon: 1700, shore: 1862, k: .64,
  sunX: .50, cluster: .575, cathedral: .865, dome: .27, bridge: [.045, .215, .40],
  boat: { x: .20, y: 1800, s: .58 }, lamp: null, birds: [.80, .66],
  runners: [
    { x: .135, y: 2140, h: 296, pose: 'land', tail: 1 },
    { x: .355, y: 2170, h: 330, pose: 'flight', cap: 1 },
    { x: .555, y: 2125, h: 290, pose: 'stance' },
    { x: .775, y: 2158, h: 322, pose: 'drive', flag: 1 },
  ],
};

function paint(o) {
  const { W, H, horizon: HZ, shore: SH, k } = o;
  const cv = document.getElementById('c'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const between = (a, b) => a + rnd() * (b - a);
  const lin = (x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => l.addColorStop(p, c)); return l; };
  const glow = (x, y, r, color, alpha = 1, mode = 'lighter') => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(${color},${alpha})`); q.addColorStop(.4, `rgba(${color},${alpha * .42})`); q.addColorStop(1, `rgba(${color},0)`);
    g.save(); g.globalCompositeOperation = mode; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) g.fillStyle = fill; g.fill(); };
  const box = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const line = (x0, y0, x1, y1, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const sunX = o.sunX * W, sunY = HZ - 122 * k;

  // Sky
  box(0, 0, W, HZ, lin(0, 0, 0, HZ, [[0, '#060a1c'], [.22, '#0f1535'], [.45, '#2b2257'], [.62, '#5e2d66'], [.75, '#a13c60'], [.86, '#e0653f'], [.94, '#f8a040'], [1, '#ffd988']]));
  for (let i = 0; i < W / 8; i++) { const y = Math.pow(rnd(), 1.8) * HZ * .42; dot(rnd() * W, y, between(.5, 1.5), `rgba(255,240,220,${between(.1, .7) * (1 - y / (HZ * .45))})`); }
  glow(sunX, sunY, 1100 * Math.max(k, .8), '255,140,60', .50);

  // Clouds: stretched noise, lit from underneath
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi,
    u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v; };
  const fbm = (x, y) => { let s = 0, a = .5; for (let i = 0; i < 6; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.11 + 9; a *= .52; } return s; };
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const cw = Math.ceil(W / 2), ch = Math.ceil(HZ / 2), clouds = new OffscreenCanvas(cw, ch), cg = clouds.getContext('2d'), img = cg.createImageData(cw, ch);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let y = 0; y < ch; y++) {
    const t = y / ch, weight = smooth(.12, .5, t) * (1 - smooth(.93, 1, t));
    for (let x = 0; x < cw; x++) {
      const px = x / 210, py = y / 34 + Math.sin(x / 300) * .5;
      const n = fbm(px + fbm(px * .7, py * .7) * 1.2, py);
      const a = smooth(.47, .74, n) * weight;
      if (a <= 0) continue;
      const under = Math.min(1, Math.max(0, (n - fbm(px + fbm(px * .7, py * .7) * 1.2, py + .22)) * 7));
      let c = t < .55 ? mix([26, 24, 62], [86, 40, 94], smooth(.15, .55, t)) : mix([86, 40, 94], [176, 62, 82], smooth(.55, .9, t));
      c = mix(c, t < .6 ? [214, 88, 124] : [255, 190, 100], under * smooth(.2, .7, t));
      const i = (y * cw + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = a * 235;
    }
  }
  cg.putImageData(img, 0, 0); g.drawImage(clouds, 0, 0, W, HZ);
  glow(sunX, sunY, 420 * k, '255,190,100', .75);
  dot(sunX, sunY, 72 * k, lin(0, sunY - 72 * k, 0, sunY + 72 * k, [[0, '#fff8dc'], [1, '#ffcf6a']]));

  // Pelicans
  g.fillStyle = '#1a0f26';
  [[0, 0, 1], [62, 26, .8], [118, 14, .66], [-58, 40, .72], [180, 52, .55]].forEach(([dx, dy, s]) => {
    const x = o.birds[0] * W + dx * k, y = o.birds[1] * HZ + dy * k, r = 34 * s * Math.max(k, .8);
    g.beginPath(); g.moveTo(x - r, y - r * .18); g.quadraticCurveTo(x - r * .45, y - r * .48, x, y); g.quadraticCurveTo(x + r * .45, y - r * .48, x + r, y - r * .18);
    g.quadraticCurveTo(x + r * .42, y - r * .2, x + r * .06, y + r * .16); g.quadraticCurveTo(x - r * .42, y - r * .2, x - r, y - r * .18); g.fill(); });

  // Distant rooftops in the haze
  for (let x = -20; x < W; x += between(18, 46) * k) {
    const near = Math.max(0, 1 - Math.abs(x - o.cluster * W) / (520 * k));
    const h = (between(14, 56) + near * between(10, 130)) * k;
    box(x, HZ - h, between(22, 54) * k, h, '#7a3556');
  }

  const windows = (x, y, w, h, sx, sy, ww, wh, p) => {
    for (let yy = y; yy < y + h - wh; yy += sy) for (let xx = x; xx <= x + w - ww; xx += sx)
      if (rnd() < p) box(xx, yy, ww, wh, `rgba(255,${between(186, 226) | 0},${between(100, 160) | 0},${between(.35, .95)})`); };

  // Superdome
  {
    const x = o.dome * W, w = 190 * k, base = HZ;
    g.fillStyle = lin(0, base - 170 * k, 0, base, [[0, '#8d4560'], [.35, '#4a2449'], [1, '#2b1634']]);
    g.beginPath(); g.moveTo(x - w * .9, base); g.lineTo(x - w * .84, base - 48 * k); g.bezierCurveTo(x - w * 1.08, base - 60 * k, x - w * 1.06, base - 90 * k, x - w, base - 96 * k);
    g.bezierCurveTo(x - w * .7, base - 188 * k, x + w * .7, base - 188 * k, x + w, base - 96 * k);
    g.bezierCurveTo(x + w * 1.06, base - 90 * k, x + w * 1.08, base - 60 * k, x + w * .84, base - 48 * k); g.lineTo(x + w * .9, base); g.fill();
    g.save(); g.clip();
    for (let i = -16; i <= 16; i++) line(x + i * w / 16, base - 96 * k, x + i * w / 17, base - 52 * k, 'rgba(255,190,100,.45)', 3 * k);
    g.restore();
    g.strokeStyle = '#ffc45e'; g.lineWidth = 4 * k; g.shadowColor = '#ffb347'; g.shadowBlur = 14 * k;
    [[96, 0], [52, .15]].forEach(([yy, d]) => { g.beginPath(); g.moveTo(x - w * (1 - d), base - yy * k); g.quadraticCurveTo(x, base - (yy + 17) * k, x + w * (1 - d), base - yy * k); g.stroke(); });
    g.shadowBlur = 0;
  }

  // Downtown towers
  const tower = (dx, w, h, style) => {
    const x = o.cluster * W + dx * k; w *= k; h *= k; const y = HZ - h;
    const body = lin(0, y, 0, HZ, [[0, '#1b1438'], [.6, '#2c1a43'], [1, '#512748']]);
    g.fillStyle = body;
    if (style === 'pyramid') { box(x, y, w, h, body); poly([[x, y + 1], [x + w / 2, y - 56 * k], [x + w, y + 1]], body); }
    else if (style === 'crown') { box(x, y, w, h, body); [[.1, 18], [.24, 36], [.38, 52]].forEach(([i, up]) => box(x + w * i, y - up * k, w * (1 - 2 * i), up * k + 2, body)); }
    else if (style === 'cross') { box(x + w * .22, y, w * .56, h, body); box(x, y + 26 * k, w, h - 26 * k, body); line(x + w / 2, y, x + w / 2, y - 64 * k, '#1b1438', 4 * k); }
    else { box(x, y, w, h, body); box(x + w * .18, y - 12 * k, w * .64, 14 * k, body); }
    if (style === 'spire') line(x + w * .5, y - 10 * k, x + w * .5, y - 90 * k, '#1b1438', 5 * k);
    const sunSide = x + w / 2 < sunX ? x + w - 4 * k : x;
    box(sunSide, y, 4 * k, h, lin(0, y, 0, HZ, [[0, 'rgba(255,128,96,.55)'], [1, 'rgba(255,200,110,.95)']]));
    if (style === 'fins') { for (let xx = x + 9 * k; xx < x + w - 6 * k; xx += 12 * k) box(xx, y + 14 * k, 3 * k, h - 14 * k, 'rgba(232,150,140,.22)'); windows(x + 13 * k, y + 20 * k, w - 24 * k, h - 30 * k, 12 * k, 13 * k, 6 * k, 6 * k, .34); }
    else if (style === 'crown' || style === 'pyramid') { for (let yy = y + 18 * k; yy < HZ - 8; yy += 15 * k) box(x + 6 * k, yy, w - 12 * k, 2 * k, 'rgba(232,150,150,.18)'); windows(x + 9 * k, y + 22 * k, w - 16 * k, h - 30 * k, 11 * k, 15 * k, 7 * k, 6 * k, .32); }
    else windows(x + 8 * k, y + 14 * k, w - 14 * k, h - 24 * k, 13 * k, 14 * k, 6 * k, 7 * k, .3);
    dot(x + w / 2, y - (style === 'spire' ? 90 : style === 'cross' ? 64 : style === 'pyramid' ? 56 : style === 'crown' ? 52 : 14) * k, 3.5 * k, '#ff5a4a');
  };
  tower(-330, 92, 212, 'slab'); tower(286, 62, 196, 'slab');
  tower(-228, 76, 322, 'pyramid'); tower(-132, 108, 468, 'fins'); tower(-6, 92, 404, 'crown');
  tower(104, 104, 232, 'slab'); tower(194, 60, 318, 'spire'); tower(316, 84, 268, 'cross');
  glow(sunX, sunY, 300 * k, '255,170,90', .22);

  // Jackson Square: the Cabildo, St. Louis Cathedral and the Presbytere
  {
    const cx = o.cathedral * W, c = k * .99, ink = '#1b0e27', lit = '#ffc86a';
    const arch = (x, y, w, h, f = lit) => { g.fillStyle = f; g.beginPath(); g.moveTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + w / 2); g.arc(x, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y + h); g.fill(); };
    [-1, 1].forEach(s => {
      const x = cx + s * 158 * c;
      box(x - 68 * c, HZ - 88 * c, 136 * c, 88 * c, ink);
      poly([[x - 74 * c, HZ - 88 * c], [x - 56 * c, HZ - 126 * c], [x + 56 * c, HZ - 126 * c], [x + 74 * c, HZ - 88 * c]], '#2a1533');
      poly([[x - 30 * c, HZ - 88 * c], [x, HZ - 110 * c], [x + 30 * c, HZ - 88 * c]], ink);
      box(x - 9 * c, HZ - 146 * c, 18 * c, 22 * c, ink); poly([[x - 12 * c, HZ - 146 * c], [x, HZ - 166 * c], [x + 12 * c, HZ - 146 * c]], ink);
      for (let i = -2; i <= 2; i++) { arch(x + i * 25 * c, HZ - 38 * c, 15 * c, 34 * c, 'rgba(255,190,100,.85)'); arch(x + i * 25 * c, HZ - 78 * c, 11 * c, 25 * c, rnd() < .65 ? lit : '#4a2741'); }
    });
    const spire = (x, w, base, tip) => {
      box(x - w / 2, HZ - base * c, w, base * c, ink);
      box(x - w / 2 - 4 * c, HZ - base * c - 2, w + 8 * c, 6 * c, '#33193a');
      poly([[x - w * .42, HZ - base * c], [x, HZ - tip * c], [x + w * .42, HZ - base * c]], ink);
      line(x, HZ - tip * c, x, HZ - (tip + 30) * c, ink, 3.5 * c); line(x - 8 * c, HZ - (tip + 19) * c, x + 8 * c, HZ - (tip + 19) * c, ink, 3.5 * c);
      line(x + (x < sunX ? 1 : -1) * w * .42, HZ - base * c, x, HZ - tip * c, 'rgba(255,170,100,.8)', 2.5 * c);
    };
    spire(cx - 62 * c, 38 * c, 172, 268); spire(cx + 62 * c, 38 * c, 172, 268);
    box(cx - 66 * c, HZ - 142 * c, 132 * c, 142 * c, ink);
    poly([[cx - 56 * c, HZ - 142 * c], [cx, HZ - 182 * c], [cx + 56 * c, HZ - 142 * c]], ink);
    spire(cx, 44 * c, 222, 352);
    g.shadowColor = lit; g.shadowBlur = 12 * c;
    dot(cx, HZ - 164 * c, 11 * c, '#ffe2a0');
    [-62, 0, 62].forEach(dx => arch(cx + dx * c, HZ - (dx ? 160 : 210) * c, 13 * c, 30 * c));
    [-40, -13, 14, 41].forEach(dx => arch(cx + dx * c, HZ - 112 * c, 13 * c, 36 * c));
    [-42, 0, 42].forEach(dx => arch(cx + dx * c, HZ - (dx ? 52 : 62) * c, (dx ? 20 : 27) * c, (dx ? 52 : 62) * c));
    g.shadowBlur = 0;
    glow(cx, HZ - 40 * c, 300 * c, '255,150,70', .20);
  }

  // Trees along the levee
  for (let x = -10; x < W + 10; x += between(9, 20) * k) {
    const r = between(7, 17) * k * (Math.abs(x - o.cathedral * W) < 250 * k ? 1.15 : 1);
    dot(x, HZ - r * .35, r, '#1d0f27');
  }
  g.fillStyle = lin(0, HZ - 130 * k, 0, HZ, [[0, 'rgba(255,140,80,0)'], [1, 'rgba(255,160,90,.22)']]); g.fillRect(0, HZ - 130 * k, W, 130 * k);

  // Crescent City Connection, with its string of lights
  {
    const [p1, p2, end] = o.bridge.map(v => v * W), deck = HZ - 64 * k, rise = 102 * k, sag = 54 * k, arm = (p2 - p1) * .62;
    const top = x => {
      if (x < p1 - arm || x > p2 + arm) return deck - 3;
      if (x < p1) return deck - rise * Math.pow((x - (p1 - arm)) / arm, 1.5);
      if (x > p2) return deck - rise * Math.pow((p2 + arm - x) / arm, 1.5);
      const u = Math.abs(x - (p1 + p2) / 2) / ((p2 - p1) / 2);
      return deck - rise + sag * (1 - Math.pow(u, 1.7));
    };
    const ink = '#1a0d24';
    g.strokeStyle = ink; g.lineWidth = 8 * k; g.beginPath();
    for (let x = p1 - arm; x <= Math.min(p2 + arm, end); x += 6) x === p1 - arm ? g.moveTo(x, top(x)) : g.lineTo(x, top(x)); g.stroke();
    const step = (p2 - p1) / 11;
    for (let x = p1 - arm, i = 0; x < Math.min(p2 + arm, end); x += step, i++) {
      line(x, top(x), x, deck, ink, 3.5 * k);
      line(x, i % 2 ? top(x) : deck, x + step, i % 2 ? deck : top(x + step), ink, 3 * k);
    }
    box(-10, deck - 4 * k, end + 10, 14 * k, ink);
    [p1, p2].forEach(p => { box(p - 9 * k, deck - rise - 6 * k, 18 * k, rise + 6 * k, ink); box(p - 17 * k, deck, 12 * k, HZ - deck + 6, ink); box(p + 5 * k, deck, 12 * k, HZ - deck + 6, ink); dot(p, deck - rise - 14 * k, 5 * k, '#ff5a4a'); });
    for (let x = 40; x < p1 - arm * .5; x += 92 * k) box(x, deck, 9 * k, HZ - deck + 6, ink);
    g.shadowColor = '#ffd48a'; g.shadowBlur = 12 * k;
    for (let x = p1 - arm; x <= Math.min(p2 + arm, end); x += 21 * k) dot(x, top(x) - 4 * k, 3.3 * k, '#fff0c4');
    for (let x = 8; x < end; x += 34 * k) dot(x, deck - 5 * k, 2.4 * k, '#ffd489');
    g.shadowBlur = 0;
  }

  // The Mississippi: rippled reflection, then the sun's glitter
  const snap = new OffscreenCanvas(W, HZ); snap.getContext('2d').drawImage(cv, 0, 0, W, HZ, 0, 0, W, HZ);
  box(0, HZ, W, H - HZ, '#2a1530');
  for (let y = HZ; y < SH + 10; y += 2) {
    const d = y - HZ, sy = Math.max(0, HZ - 2 - d * 1.85);
    const off = Math.sin(d * .42 + Math.sin(d * .09) * 3) * (1 + d * .055) + (rnd() - .5) * 3;
    g.drawImage(snap, 0, sy, W, 3, off - 8, y, W + 16, 2);
  }
  box(0, HZ, W, SH - HZ + 10, lin(0, HZ, 0, SH, [[0, 'rgba(40,14,44,.18)'], [1, 'rgba(9,8,30,.72)']]));
  for (let i = 0; i < W * .42; i++) {
    const d = Math.pow(rnd(), 1.2) * (SH - HZ), x = rnd() * W;
    box(x, HZ + d, between(8, 70), between(1, 2.4), rnd() < .5 ? `rgba(255,160,120,${between(.05, .2)})` : `rgba(5,3,18,${between(.15, .45)})`);
  }
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 520 * k; i++) {
    const d = Math.pow(rnd(), 1.15) * (SH - HZ), spread = (44 + d * 1.5) * k;
    const x = sunX + (rnd() + rnd() + rnd() - 1.5) * spread;
    const w = between(6, 30) * (.6 + d / (SH - HZ)) * Math.max(k, .75);
    box(x - w / 2, HZ + d + 1, w, between(1.4, 3.4), `rgba(255,${between(160, 215) | 0},90,${between(.25, .85) * (1 - d / (SH - HZ) * .45)})`);
  }
  g.restore();
  box(0, HZ - 2, W, 4, 'rgba(32,14,36,.9)');

  // Steamboat
  {
    const { x: fx, y, s } = o.boat, x = fx * W, L = 390 * s;
    const boat = new OffscreenCanvas(Math.ceil(L * 1.5), Math.ceil(250 * s)), b = boat.getContext('2d');
    b.scale(s, s); const ox = 90, wl = 224;
    const r = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };
    const p = (pts, c) => { b.fillStyle = c; b.beginPath(); pts.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.fill(); };
    b.strokeStyle = '#8f2c30'; b.lineWidth = 5;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) { b.beginPath(); b.moveTo(ox - 14, wl - 34); b.lineTo(ox - 14 + Math.cos(a) * 46, wl - 34 + Math.sin(a) * 46); b.stroke(); }
    b.beginPath(); b.arc(ox - 14, wl - 34, 46, 0, 7); b.stroke();
    p([[ox - 6, wl - 34], [ox + 390, wl - 40], [ox + 350, wl], [ox + 14, wl]], '#a57f86');
    p([[ox + 2, wl - 14], [ox + 364, wl - 14], [ox + 350, wl], [ox + 14, wl]], '#541a2a');
    const deck = (x, y, w, h) => { r(x, y, w, h, '#98737f'); r(x - 8, y - 6, w + 16, 6, '#4a2038');
      for (let xx = x + 8; xx < x + w - 10; xx += 17) r(xx, y + 7, 9, h - 14, '#ffc457');
      for (let xx = x; xx <= x + w; xx += 34) r(xx, y, 3, h, '#55324c'); };
    deck(ox + 16, wl - 74, 314, 36); deck(ox + 36, wl - 112, 262, 32); deck(ox + 92, wl - 140, 150, 22);
    deck(ox + 150, wl - 166, 52, 20);
    [ox + 236, ox + 266].forEach(sx => { r(sx, wl - 214, 15, 100, '#1a0d22'); r(sx - 4, wl - 220, 23, 9, '#e3ae35'); });
    r(ox + 348, wl - 108, 3, 68, '#2a1430'); for (let i = 0; i < 6; i++) r(ox + 351, wl - 108 + i * 4, 30, 4, i % 2 ? '#c4aaa4' : '#8f2c30'); r(ox + 351, wl - 108, 13, 12, '#2b3a78');
    const bx = x - L * .6, by = y - wl * s;
    g.save(); g.globalAlpha = .34;
    for (let i = 0; i < 70 * s; i += 2) g.drawImage(boat, 0, wl * s - 2 - i * 1.3, boat.width, 2, bx + Math.sin(i * .5) * (1 + i * .12), y + i, boat.width, 2);
    g.restore();
    for (let i = 0; i < 46; i++) box(x - L * .6 - between(-20, 260) * s, y + between(-3, 12) * s, between(14, 60) * s, 2, `rgba(255,215,180,${between(.12, .45)})`);
    for (let i = 0; i < 26; i++) glow(bx + (ox + 250 - i * 11) * s, by + (wl - 232 - i * 1.6 - between(-6, 6)) * s, (15 + i * 1.5) * s, '150,110,150', .2 * (1 - i / 28), 'source-over');
    g.drawImage(boat, bx, by);
    g.save(); g.globalAlpha = .6; g.shadowColor = '#ffc457'; g.shadowBlur = 24 * s; g.globalCompositeOperation = 'lighter'; box(bx + (ox + 30) * s, by + (wl - 56) * s, 290 * s, 3 * s, '#ffb347'); g.restore();
  }

  // Riverfront path
  box(0, SH, W, H - SH, lin(0, SH, 0, H, [[0, '#6d3240'], [.14, '#48202f'], [.55, '#24101f'], [1, '#07040a']]));
  g.save(); g.beginPath(); g.rect(0, SH, W, H - SH); g.clip();
  g.translate(sunX, SH); g.scale(1, .34); glow(0, 0, 1050 * Math.max(k, .8), '255,140,70', .46); g.restore();
  for (let i = -16; i <= 16; i++) line(sunX + i * 62, SH, sunX + i * 210, H, 'rgba(255,170,110,.07)', 3);
  for (let y = SH + 22, gap = 20; y < H; y += gap, gap *= 1.35) line(0, y, W, y, 'rgba(255,170,110,.06)', 2.5);
  for (let i = 0; i < W * 1.4; i++) box(rnd() * W, SH + rnd() * (H - SH), between(1, 4), 1.5, `rgba(255,190,140,${between(.02, .13)})`);

  // Railing
  {
    const rk = Math.max(k, .7), y = SH - 40 * rk;
    for (let x = 30; x < W; x += 74 * rk) { box(x, y, 7 * rk, 56 * rk, '#140a14'); box(x + (x < sunX ? 5 : 0) * rk, y, 2 * rk, 56 * rk, 'rgba(255,170,95,.55)'); dot(x + 3.5 * rk, y - 2, 6 * rk, '#140a14'); }
    box(0, y, W, 7 * rk, '#140a14'); box(0, y, W, 2 * rk, 'rgba(255,185,105,.7)'); box(0, y + 26 * rk, W, 4 * rk, '#140a14');
  }

  // Lamp post with two lanterns
  if (o.lamp != null) {
    const x = o.lamp * W, base = H - 36, y = base - 430, ink = '#0c060c';
    glow(x, y + 4, 230, '255,170,80', .42);
    poly([[x - 13, base], [x - 6, y + 40], [x + 6, y + 40], [x + 13, base]], ink); box(x - 19, base - 34, 38, 36, ink); box(x - 4, y - 22, 8, 66, ink);
    g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 46, y + 30); g.bezierCurveTo(x - 30, y - 8, x + 30, y - 8, x + 46, y + 30); g.stroke();
    [-46, 46].forEach(dx => { g.shadowColor = '#ffb95c'; g.shadowBlur = 26; poly([[x + dx - 13, y + 36], [x + dx + 13, y + 36], [x + dx + 9, y + 68], [x + dx - 9, y + 68]], '#ffdc8e'); g.shadowBlur = 0;
      poly([[x + dx - 17, y + 37], [x + dx, y + 22], [x + dx + 17, y + 37]], ink); box(x + dx - 11, y + 67, 22, 5, ink); line(x + dx, y + 36, x + dx, y + 68, ink, 2.5); });
  }

  // Runners
  const rad = d => d * Math.PI / 180;
  const step = (p, a, len) => [p[0] + Math.sin(rad(a)) * len, p[1] + Math.cos(rad(a)) * len];
  const capsule = (c, a, ra, b, rb) => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
    c.beginPath(); c.arc(a[0], a[1], ra, ang + t, ang - t + Math.PI * 2); c.arc(b[0], b[1], rb, ang - t, ang + t); c.closePath(); c.fill(); };
  const POSES = {
    flight: { lead: [50, 10], trail: [-30, -96], air: .05, lean: 10 },
    drive: { lead: [64, -14], trail: [-30, -50], air: .012, lean: 12 },
    stance: { lead: [12, -12], trail: [26, -92], air: 0, lean: 8 },
    land: { lead: [34, 6], trail: [-20, -86], air: 0, lean: 9 },
  };
  const skeleton = r => {
    const P = POSES[r.pose], h = r.h *= 1.06, hip = [0, 0];
    const chest = step(hip, 180 - P.lean, .29 * h);
    const legs = [P.lead, P.trail].map(([t, s]) => { const knee = step(hip, t, .245 * h), ankle = step(knee, s, .235 * h), toe = step(ankle, s + 82, .085 * h); return { t, s, knee, ankle, toe }; });
    const low = Math.max(...legs.flatMap(l => [l.ankle[1] + .026 * h, l.toe[1] + .018 * h]));
    const sh = [chest[0], chest[1] + .022 * h];
    const back = { u: -52, f: 34 }, fore = { u: 34, f: 128 };
    const armList = r.flag ? [back, { u: 30, f: 152 }] : (P === POSES.stance ? [{ u: -30, f: 52 }, { u: 18, f: 112 }] : [back, fore]);
    const arms = armList.map(a => { const elbow = step(sh, a.u, .165 * h), hand = step(elbow, a.f, .14 * h); return { elbow, hand }; });
    const head = step(chest, 180 - P.lean - 4, .112 * h);
    return { hip, chest, sh, legs, arms, head, dx: r.x * W, dy: r.y - low - P.air * h };
  };
  const body = (c, r, s) => {
    const h = r.h, { hip, chest, sh, legs, arms, head } = s;
    const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const l of legs) {
      capsule(c, hip, .05 * h, l.knee, .027 * h);
      capsule(c, hip, .062 * h, at(hip, l.knee, .58), .043 * h);           // shorts
      const calf = at(l.knee, l.ankle, .3); calf[0] -= Math.cos(rad(l.s)) * .007 * h; calf[1] += Math.sin(rad(l.s)) * .007 * h;
      capsule(c, l.knee, .028 * h, calf, .034 * h); capsule(c, calf, .034 * h, l.ankle, .0145 * h);
      capsule(c, l.ankle, .025 * h, l.toe, .016 * h);
      capsule(c, step(l.ankle, l.s - 70, .022 * h), .016 * h, l.toe, .016 * h); // heel and sole
    }
    const waist = at(hip, chest, .36);
    capsule(c, chest, .068 * h, waist, .048 * h); capsule(c, waist, .048 * h, hip, .058 * h);
    capsule(c, chest, .03 * h, head, .027 * h);                              // neck
    c.beginPath(); c.ellipse(head[0], head[1], .05 * h, .058 * h, rad(8), 0, 7); c.fill();
    capsule(c, head, .042 * h, [head[0] + .024 * h, head[1] + .028 * h], .022 * h); // face and chin
    for (const a of arms) {
      capsule(c, sh, .034 * h, a.elbow, .0195 * h); capsule(c, sh, .04 * h, at(sh, a.elbow, .5), .029 * h);
      capsule(c, a.elbow, .021 * h, a.hand, .0115 * h); c.beginPath(); c.arc(a.hand[0], a.hand[1], .017 * h, 0, 7); c.fill();
    }
    if (r.tail) {
      c.beginPath(); c.moveTo(head[0] - .02 * h, head[1] - .056 * h);
      c.bezierCurveTo(head[0] - .11 * h, head[1] - .075 * h, head[0] - .13 * h, head[1] + .02 * h, head[0] - .17 * h, head[1] + .055 * h);
      c.bezierCurveTo(head[0] - .11 * h, head[1] + .05 * h, head[0] - .085 * h, head[1] - .005 * h, head[0] - .035 * h, head[1]); c.fill();
    }
    if (r.cap) {
      c.beginPath(); c.ellipse(head[0] - .002 * h, head[1] - .022 * h, .054 * h, .046 * h, rad(8), Math.PI, 0); c.fill();
      capsule(c, [head[0] + .035 * h, head[1] - .028 * h], .009 * h, [head[0] + .092 * h, head[1] - .018 * h], .006 * h);
    }
  };

  const flag = (s, r) => {
    const h = r.h, grip = s.arms[1].hand, gx = s.dx + grip[0], gy = s.dy + grip[1];
    const foot = [gx - .03 * h, gy + .12 * h], tip = [gx + .10 * h, gy - .70 * h];
    const fw = Math.round(.86 * h), fh = Math.round(.50 * h), f = new OffscreenCanvas(fw, fh), c = f.getContext('2d');
    c.fillStyle = '#0b0809'; c.fillRect(0, 0, fw, fh);
    c.strokeStyle = '#e3ae35'; c.lineWidth = fh * .035; c.strokeRect(fh * .06, fh * .06, fw - fh * .12, fh - fh * .12);
    c.fillStyle = '#f0bc45'; c.textAlign = 'center'; c.font = `800 ${fh * .56}px BSS`; c.fillText('VRC', fw / 2, fh * .62);
    for (let i = 0; i < 3; i++) { const y = fh * (.27 + i * .12), len = fw * (.15 - i * .035); c.fillRect(fw * .235 - len, y, len, fh * .055); c.fillRect(fw * .765, y, len, fh * .055); }
    c.fillStyle = '#fff3da'; c.font = `700 ${fh * .15}px BSS`; c.fillText('VETERANS RUN CLUB', fw / 2, fh * .84);
    const top = [tip[0] - .005 * h, tip[1] + .03 * h];
    for (let i = 0; i < fw; i += 2) {                       // hang the cloth from the pole and let it ripple back
      const u = i / fw, wave = Math.sin(u * 7.4 - .4) * fh * .085 * u + u * fh * .10;
      const x = top[0] - i - 2, lean = 0;
      g.drawImage(f, fw - i - 2, 0, 2, fh, x + lean, top[1] + wave, 2.5, fh);
      g.fillStyle = `rgba(255,170,95,${Math.max(0, Math.cos(u * 7.4 - .4)) * .16})`; g.fillRect(x, top[1] + wave, 2.5, fh);
      g.fillStyle = `rgba(0,0,0,${Math.max(0, -Math.cos(u * 7.4 - .4)) * .3})`; g.fillRect(x, top[1] + wave, 2.5, fh);
      g.fillStyle = 'rgba(255,190,110,.85)'; g.fillRect(x, top[1] + wave, 2.5, 2.5);
    }
    g.lineCap = 'round'; line(foot[0], foot[1], tip[0], tip[1], '#120a10', .022 * h); line(foot[0] + .008 * h, foot[1], tip[0] + .008 * h, tip[1], 'rgba(255,190,110,.8)', .005 * h); g.lineCap = 'butt';
    dot(tip[0], tip[1], .024 * h, '#e3ae35');
  };

  [...o.runners].sort((a, b) => a.y - b.y).forEach(r => {
    const s = skeleton(r), h = r.h, toSun = r.x * W < sunX ? 1 : -1;
    g.save(); g.filter = `blur(${h * .018}px)`; g.fillStyle = 'rgba(0,0,0,.55)';
    g.beginPath(); g.ellipse(s.dx - toSun * h * .08, r.y + h * .012, h * .25, h * .032, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(s.dx, 2 * r.y - s.dy + h * .02); g.scale(1, -1); g.globalAlpha = .28; g.filter = `blur(${h * .012}px)`; g.fillStyle = '#05020a'; body(g, r, s); g.restore();
    if (r.flag) flag(s, r);
    const layer = (dx, dy, color) => { g.save(); g.translate(s.dx + dx, s.dy + dy); g.fillStyle = color; body(g, r, s); g.restore(); };
    layer(toSun * h * .011, -h * .007, '#ffab55');
    layer(0, 0, '#10080f');
    // gold wing print on the shirt
    const chest = [s.dx + s.chest[0] * .92, s.dy + s.chest[1] * .92 + h * .012];
    for (let i = 0; i < 3; i++) box(chest[0] - h * (.012 - i * .006), chest[1] + i * h * .012, h * (.05 - i * .012), h * .006, '#d9a433');
  });

  // Soft vignette, then fine grain so the gradients don't band
  const v = g.createRadialGradient(W * .55, H * .62, Math.min(W, H) * .45, W * .55, H * .62, Math.max(W, H) * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)'); box(0, 0, W, H, v);
  box(0, H - 90, W, 90, lin(0, H - 90, 0, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]));
  const data = g.getImageData(0, 0, W, H);
  for (let i = 0; i < data.data.length; i += 4) { const n = (rnd() - .5) * 5; data.data[i] += n; data.data[i + 1] += n; data.data[i + 2] += n; }
  g.putImageData(data, 0, 0);
  return cv.toDataURL('image/jpeg', .84);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<canvas id="c"></canvas>');
  const font = fs.readFileSync(path.join(root, 'fonts/big-shoulders-stencil.woff2')).toString('base64');
  await page.evaluate(async f => { const face = new FontFace('BSS', `url(data:font/woff2;base64,${f})`, { weight: '100 900' }); await face.load(); document.fonts.add(face); }, font);
  for (const scene of [WIDE, TALL]) {
    const url = await page.evaluate(paint, scene);
    const file = path.join(root, 'images', scene.name + '.jpg');
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file, fs.statSync(file).size);
  }
  await browser.close();
})();
