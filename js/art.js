'use strict';
// ============================================================
//  ART: loads Gemini images from assets/ when present,
//  otherwise paints procedural placeholder illustrations.
//  Drop  assets/<key>.png  (or .jpg / .webp) to replace any piece.
// ============================================================
const ART_LIST = [
  { key: 'bg_title', kind: 'bg' }, { key: 'bg_plains', kind: 'bg' }, { key: 'bg_forest', kind: 'bg' },
  { key: 'bg_cave_gate', kind: 'bg' }, { key: 'bg_cave_depths', kind: 'bg' }, { key: 'bg_boss_hall', kind: 'bg' },
  { key: 'hero_kael', kind: 'sprite' }, { key: 'hero_lyra', kind: 'sprite' }, { key: 'hero_bram', kind: 'sprite' },
  { key: 'npc_elder', kind: 'sprite' }, { key: 'npc_pip', kind: 'sprite' }, { key: 'npc_hilda', kind: 'sprite' },
  { key: 'npc_tobin', kind: 'sprite' }, { key: 'npc_mira', kind: 'sprite' },
  { key: 'enemy_mossblob', kind: 'sprite' }, { key: 'enemy_gloombat', kind: 'sprite' }, { key: 'enemy_frostimp', kind: 'sprite' },
  { key: 'enemy_shardbeetle', kind: 'sprite' }, { key: 'boss_colossus', kind: 'sprite' },
  { key: 'guardian_pyra', kind: 'sprite' }, { key: 'guardian_glacia', kind: 'sprite' }, { key: 'guardian_voltan', kind: 'sprite' },
  { key: 'bg_coast', kind: 'bg' }, { key: 'bg_spire', kind: 'bg' }, { key: 'bg_spire_top', kind: 'bg' },
  { key: 'enemy_tidecrab', kind: 'sprite' }, { key: 'enemy_seawisp', kind: 'sprite' }, { key: 'enemy_barnacle', kind: 'sprite' }, { key: 'enemy_sireneel', kind: 'sprite' }, { key: 'boss_warden', kind: 'sprite' }, { key: 'guardian_marina', kind: 'sprite' },
];

const Art = {
  img: {}, real: {}, pixel: {}, _portraits: {}, _backdrops: {}, ui: {},
  async load(onProgress) {
    let done = 0;
    // optional Gemini menu ornaments (assets/ui/orn_corner.png, orn_crest.png, orn_strip.png)
    for (const k of ['corner', 'crest', 'strip']) loadImage(`assets/ui/orn_${k}.png`).then(im => { if (im) this.ui[k] = im; });
    const jobs = ART_LIST.map(async item => {
      let im = null;
      for (const ext of ['png', 'jpg', 'webp']) {
        im = await loadImage(`assets/${item.key}.${ext}`);
        if (im) break;
      }
      if (im) {
        try {
          this.img[item.key] = item.kind === 'bg' ? coverCanvas(im, W, H) : processSprite(im);
          this.real[item.key] = true;
        } catch (e) { im = null; }
      }
      if (!im) this.img[item.key] = PROC[item.key]();
      done++; if (onProgress) onProgress(done / ART_LIST.length);
    });
    // optional high-resolution pixel sprites made from Gemini sheets (tools/make_sprites.py)
    if (typeof SPR !== 'undefined') jobs.push(SPR.loadHi(loadImage));
    // optional pixel-art monsters (assets/spr/enemy_<id>.png, boss_<id>.png): replace the painted ones once everything is loaded
    const pixMon = {};
    const monKeys = (typeof ENEMIES !== 'undefined' ? Object.values(ENEMIES).map(e => e.art) : []).concat(typeof GUARDIANS !== 'undefined' ? Object.values(GUARDIANS).map(g => g.art) : []);
    jobs.push(...monKeys.map(async k => { const im = await loadImage(`assets/spr/${k}.png`); if (im) pixMon[k] = im; }));
    // optional Gemini dialogue portraits: assets/face_<id>.png (white background)
    this.faces = {};
    jobs.push(...['kael', 'lyra', 'bram', 'elder', 'pip', 'hilda', 'tobin', 'mira'].map(async id => {
      for (const ext of ['png', 'jpg', 'webp']) { const im = await loadImage(`assets/face_${id}.${ext}`); if (im) { try { this.faces[id] = processSprite(im); } catch (e) { } break; } }
    }));
    // optional Gemini repaints of whole maps: assets/map_<id>.png
    this.mapImg = {};
    const maps = typeof MAPS !== 'undefined' ? Object.keys(MAPS) : [];
    jobs.push(...maps.map(async id => {
      for (const ext of ['png', 'jpg', 'webp']) { const im = await loadImage(`assets/map_${id}.${ext}`); if (im) { this.mapImg[id] = im; break; } }
    }));
    await Promise.all(jobs);
    for (const k in pixMon) { this.img[k] = pixMon[k]; this.pixel[k] = true; this.real[k] = true; }
    await Promise.all(jobs);
  },
  get(k) { return this.img[k]; },
  // head-and-shoulders crop for dialogue boxes
  portrait(k) {
    if (this._portraits[k]) return this._portraits[k];
    const sid = typeof ART_TO_SPRITE !== 'undefined' && ART_TO_SPRITE[k];
    if (sid) {
      const c = mk(220, 220), x = c.getContext('2d'), f = this.faces && this.faces[sid];
      if (f) { const s = 220 / Math.min(f.width, f.height * 0.95); x.imageSmoothingQuality = 'high'; x.drawImage(f, (220 - f.width * s) / 2, 6, f.width * s, f.height * s); }
      else { x.imageSmoothingEnabled = false; x.drawImage(SPR.portrait(sid), 0, 0, 220, 220); }
      this._portraits[k] = c; return c;
    }
    const src = this.img[k]; if (!src) return null;
    const c = mk(220, 220), x = c.getContext('2d');
    if (k.startsWith('guardian_')) {
      if (this.pixel[k]) x.imageSmoothingEnabled = false;
      const f = Math.min(200 / src.width, 200 / src.height);
      x.drawImage(src, (220 - src.width * f) / 2, (220 - src.height * f) / 2, src.width * f, src.height * f);
      this._portraits[k] = c; return c;
    }
    const s = Math.min(src.width, src.height * 0.42);
    const sx = (src.width - s) / 2 - (this.real[k] ? 0 : s * 0.06);
    x.drawImage(src, sx, 0, s, s, 0, 0, 220, 220);
    this._portraits[k] = c; return c;
  },
  // gentle vignette so Gemini backgrounds match the painted look
  vignette() {
    if (this._vig) return this._vig;
    const c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = rgrad(x, W / 2, H / 2, W * 0.75, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,12,0.55)']]);
    x.fillRect(0, 0, W, H);
    return (this._vig = c);
  },
  // softened, darker copy of a scene for battles
  backdrop(k) {
    if (this._backdrops[k]) return this._backdrops[k];
    const src = this.img[k];
    const small = mk(W / 5, H / 5); const sx = small.getContext('2d');
    sx.drawImage(src, 0, 0, W / 5, H / 5);
    const c = mk(W, H), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, W, H);
    x.globalAlpha = 0.55; x.drawImage(small, 0, 0, W, H); x.globalAlpha = 1;
    if (this.real[k]) x.drawImage(this.vignette(), 0, 0);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(5,8,25,0.25)'); g.addColorStop(0.55, 'rgba(5,8,25,0.05)'); g.addColorStop(1, 'rgba(5,6,20,0.55)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    this._backdrops[k] = c; return c;
  },
};

function loadImage(src) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => res(im.naturalWidth > 4 ? im : null);
    im.onerror = () => res(null);
    im.src = src;
  });
}
function coverCanvas(im, w, h) {
  const c = mk(w, h), x = c.getContext('2d');
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
}
// Gemini images come on white: flood-fill the white away from the borders, then trim.
function processSprite(im) {
  const maxH = 720;
  const s = Math.min(1, maxH / im.naturalHeight, 900 / im.naturalWidth);
  const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
  const c = mk(w, h), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), a = d.data;
  const corner = [0, w - 1, (h - 1) * w, h * w - 1].map(i => a[i * 4 + 3]);
  if (corner.every(v => v > 200)) {
    const seen = new Uint8Array(w * h), stack = [];
    const isBg = i => { const r = a[i * 4], g = a[i * 4 + 1], b = a[i * 4 + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mn > 226 && mx - mn < 30; };
    for (let X = 0; X < w; X++) { stack.push(X, (h - 1) * w + X); }
    for (let Y = 0; Y < h; Y++) { stack.push(Y * w, Y * w + w - 1); }
    while (stack.length) {
      const i = stack.pop();
      if (seen[i] || !isBg(i)) continue;
      seen[i] = 1;
      const X = i % w, Y = (i - X) / w;
      if (X > 0) stack.push(i - 1); if (X < w - 1) stack.push(i + 1);
      if (Y > 0) stack.push(i - w); if (Y < h - 1) stack.push(i + w);
    }
    for (let i = 0; i < w * h; i++) if (seen[i]) a[i * 4 + 3] = 0;
    // feather light fringe pixels touching removed background
    for (let i = 0; i < w * h; i++) {
      if (seen[i]) continue;
      const X = i % w;
      const nb = (X > 0 && seen[i - 1]) || (X < w - 1 && seen[i + 1]) || seen[i - w] || seen[i + w];
      if (nb) {
        const mn = Math.min(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]);
        if (mn > 170) a[i * 4 + 3] = Math.round(a[i * 4 + 3] * clamp((255 - mn) / 85, 0.15, 1));
      }
    }
    x.putImageData(d, 0, 0);
  }
  // trim
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    if (a[(Y * w + X) * 4 + 3] > 10) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
  }
  if (x1 <= x0 || y1 <= y0) return c;
  const out = mk(x1 - x0 + 9, y1 - y0 + 9);
  out.getContext('2d').drawImage(c, x0 - 4, y0 - 4, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

// ============================================================
//  Painting helpers
// ============================================================
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function lgrad(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rgrad(ctx, x, y, r, stops, r0 = 0) { const g = ctx.createRadialGradient(x, y, r0, x, y, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function blob(ctx, x, y, r, color, a = 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = rgrad(ctx, x, y, r, [[0, rgba(color, 0.9)], [0.35, rgba(color, 0.35)], [1, rgba(color, 0)]]); ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
function ridge(ctx, r, baseY, amp, fill, freq = 1, w = W, h = H) {
  const p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU;
  ctx.beginPath(); ctx.moveTo(-10, h + 10);
  for (let x = -10; x <= w + 10; x += 6) {
    const y = baseY + amp * (0.55 * Math.sin(x * 0.004 * freq + p1) + 0.3 * Math.sin(x * 0.012 * freq + p2) + 0.15 * Math.sin(x * 0.031 * freq + p3));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w + 10, h + 10); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function starField(ctx, r, n, yMax, a = 1) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * yMax, s = r() * 1.6 + 0.3;
    ctx.fillStyle = `rgba(255,255,255,${(r() * 0.7 + 0.2) * a * (1 - y / yMax * 0.7)})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    if (r() < 0.05) blob(ctx, x, y, 8, '#bcd4ff', 0.5);
  }
}
function lightRays(ctx, x, y, angle, n, len, color, a) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const an = angle + (i - n / 2) * 0.09 + Math.sin(i * 7.3) * 0.03, w = 30 + (i * 37) % 60;
    ctx.save(); ctx.translate(x + (i - n / 2) * 60, y); ctx.rotate(an);
    ctx.fillStyle = lgrad(ctx, 0, 0, 0, len, [[0, rgba(color, a)], [1, rgba(color, 0)]]);
    ctx.beginPath(); ctx.moveTo(-w * 0.3, 0); ctx.lineTo(w * 0.3, 0); ctx.lineTo(w, len); ctx.lineTo(-w, len); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function conifer(ctx, x, baseY, h, color, r) {
  const w = h * 0.36; ctx.fillStyle = color;
  ctx.fillRect(x - h * 0.025, baseY - h * 0.15, h * 0.05, h * 0.15);
  for (let i = 0; i < 4; i++) {
    const t = i / 4, yy = baseY - h * 0.12 - t * h * 0.78, ww = w * (1 - t * 0.7);
    ctx.beginPath(); ctx.moveTo(x - ww, yy); ctx.lineTo(x + ww, yy); ctx.lineTo(x + (r() - 0.5) * 6, yy - h * 0.38); ctx.closePath(); ctx.fill();
  }
}
function roundTree(ctx, x, baseY, h, color, r, light) {
  ctx.fillStyle = shade(color, -0.25); ctx.fillRect(x - h * 0.04, baseY - h * 0.45, h * 0.08, h * 0.45);
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU, d = r() * h * 0.22, rr = h * (0.16 + r() * 0.12);
    const cx = x + Math.cos(a) * d * 1.3, cy = baseY - h * 0.62 + Math.sin(a) * d;
    ctx.fillStyle = lgrad(ctx, cx - rr, cy - rr, cx + rr, cy + rr, [[0, light || shade(color, 0.18)], [1, shade(color, -0.2)]]);
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.fill();
  }
}
function house(ctx, x, baseY, w, h, wall, roof, r) {
  const roofH = h * 0.55;
  ctx.save();
  // wall
  ctx.fillStyle = lgrad(ctx, x, 0, x + w, 0, [[0, shade(wall, 0.1)], [1, shade(wall, -0.3)]]);
  ctx.fillRect(x, baseY - h, w, h);
  // timber beams
  ctx.strokeStyle = shade(wall, -0.55); ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, baseY - h + 2, w - 4, h - 4);
  ctx.beginPath(); ctx.moveTo(x, baseY - h * 0.5); ctx.lineTo(x + w, baseY - h * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, baseY - h); ctx.lineTo(x + w * 0.5, baseY - h * 0.5); ctx.stroke();
  // roof
  ctx.fillStyle = lgrad(ctx, 0, baseY - h - roofH, 0, baseY - h, [[0, shade(roof, 0.15)], [1, shade(roof, -0.35)]]);
  ctx.beginPath(); ctx.moveTo(x - w * 0.12, baseY - h + 4); ctx.lineTo(x + w * 0.5, baseY - h - roofH); ctx.lineTo(x + w * 1.12, baseY - h + 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = shade(roof, -0.5); ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) { const t = i / 5; ctx.beginPath(); ctx.moveTo(x - w * 0.12 + w * 0.62 * t, baseY - h + 4 - roofH * t); ctx.lineTo(x + w * 1.12 - w * 0.62 * t, baseY - h + 4 - roofH * t); ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1; }
  // chimney
  if (r() < 0.7) { ctx.fillStyle = shade(wall, -0.4); ctx.fillRect(x + w * 0.7, baseY - h - roofH * 0.8, w * 0.1, roofH * 0.5); }
  // windows (warm light)
  const nw = w > 120 ? 2 : 1;
  for (let i = 0; i < nw; i++) {
    const wx = x + w * (nw === 1 ? 0.35 : 0.18 + i * 0.44), wy = baseY - h * 0.85, ww = w * 0.2, wh = h * 0.26;
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = 'rgba(255,170,60,0.6)'; ctx.fillRect(wx, wy + wh * 0.5, ww, wh * 0.5);
    ctx.strokeStyle = shade(wall, -0.6); ctx.lineWidth = 3; ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
    blob(ctx, wx + ww / 2, wy + wh / 2, ww * 1.6, '#ffb24a', 0.55);
  }
  // door
  ctx.fillStyle = shade(wall, -0.65); const dw = w * 0.2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.62, baseY); ctx.lineTo(x + w * 0.62, baseY - h * 0.38); ctx.quadraticCurveTo(x + w * 0.62 + dw / 2, baseY - h * 0.48, x + w * 0.62 + dw, baseY - h * 0.38); ctx.lineTo(x + w * 0.62 + dw, baseY); ctx.fill();
  ctx.restore();
}
function grass(ctx, r, x0, x1, y, n, color, hgt = 18) {
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), yy = y + r() * 6, h = hgt * (0.5 + r());
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + (r() - 0.5) * 8, yy - h * 0.6, x + (r() - 0.5) * 14, yy - h); ctx.stroke();
  }
}
function pebbles(ctx, r, x0, y0, x1, y1, n, base) {
  for (let i = 0; i < n; i++) {
    const t = r(), y = y0 + t * t * (y1 - y0), x = x0 + r() * (x1 - x0), s = (4 + r() * 10) * (0.5 + (y - y0) / (y1 - y0));
    ctx.fillStyle = shade(base, (r() - 0.5) * 0.4);
    ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.55, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.ellipse(x - s * 0.2, y - s * 0.15, s * 0.5, s * 0.25, 0, 0, TAU); ctx.fill();
  }
}
function crystalShape(ctx, x, baseY, h, w, color, lean = 0, glow = true) {
  const top = { x: x + lean * h, y: baseY - h };
  ctx.save();
  if (glow) blob(ctx, x + lean * h * 0.5, baseY - h * 0.5, h * 0.9, color, 0.45);
  const L = { x: x - w / 2, y: baseY - h * 0.18 }, R = { x: x + w / 2, y: baseY - h * 0.2 }, S1 = { x: x - w * 0.42 + lean * h * 0.7, y: baseY - h * 0.78 }, S2 = { x: x + w * 0.4 + lean * h * 0.7, y: baseY - h * 0.8 };
  // left facet
  ctx.fillStyle = lgrad(ctx, L.x, 0, x, 0, [[0, shade(color, 0.45)], [1, shade(color, 0.1)]]);
  ctx.beginPath(); ctx.moveTo(x - w * 0.3, baseY); ctx.lineTo(L.x, L.y); ctx.lineTo(S1.x, S1.y); ctx.lineTo(top.x, top.y); ctx.lineTo(x + lean * h * 0.3, baseY - h * 0.15); ctx.closePath(); ctx.fill();
  // right facet
  ctx.fillStyle = lgrad(ctx, x, 0, R.x, 0, [[0, shade(color, -0.1)], [1, shade(color, -0.45)]]);
  ctx.beginPath(); ctx.moveTo(x + w * 0.3, baseY); ctx.lineTo(R.x, R.y); ctx.lineTo(S2.x, S2.y); ctx.lineTo(top.x, top.y); ctx.lineTo(x + lean * h * 0.3, baseY - h * 0.15); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba('#ffffff', 0.55); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(x + lean * h * 0.3, baseY - h * 0.15); ctx.stroke();
  ctx.strokeStyle = rgba(shade(color, -0.6), 0.8); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - w * 0.3, baseY); ctx.lineTo(L.x, L.y); ctx.lineTo(S1.x, S1.y); ctx.lineTo(top.x, top.y); ctx.lineTo(S2.x, S2.y); ctx.lineTo(R.x, R.y); ctx.lineTo(x + w * 0.3, baseY); ctx.stroke();
  ctx.restore();
}
function crystalCluster(ctx, r, x, baseY, size, color) {
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const off = (i - n / 2) * size * 0.28 + (r() - 0.5) * size * 0.2;
    crystalShape(ctx, x + off, baseY + r() * 6, size * (0.45 + r() * 0.7), size * (0.18 + r() * 0.12), color, off / size * 0.5, i === 0);
  }
}
function vignette(ctx, a = 0.6) {
  ctx.fillStyle = rgrad(ctx, W / 2, H / 2, W * 0.75, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,0)'], [1, `rgba(0,0,10,${a})`]], 0);
  ctx.fillRect(0, 0, W, H);
}
function rockMass(ctx, r, pts, base) {
  ctx.save();
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  ctx.fillStyle = base; ctx.fill(); ctx.clip();
  for (let i = 0; i < 60; i++) {
    const x = pts[0][0] + (r() - 0.2) * 900, y = r() * H, s = 30 + r() * 90;
    ctx.fillStyle = rgba(r() < 0.5 ? shade(base, 0.25) : shade(base, -0.35), 0.35);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * 0.2); ctx.lineTo(x + s * 0.7, y + s * 0.8); ctx.lineTo(x - s * 0.2, y + s * 0.6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ============================================================
//  Backgrounds
// ============================================================
function bgVillage() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(11);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#18204d'], [0.3, '#3b3d7c'], [0.5, '#b0607c'], [0.62, '#f2a874'], [1, '#f6c48a']]);
  ctx.fillRect(0, 0, W, H);
  starField(ctx, r, 130, 220, 0.8);
  blob(ctx, 640, 420, 420, '#ffb070', 0.7);
  // clouds
  for (let i = 0; i < 9; i++) {
    const x = r() * W, y = 150 + r() * 160, w = 160 + r() * 260;
    ctx.fillStyle = rgba(i % 2 ? '#e48a8a' : '#a86a9a', 0.35);
    ctx.beginPath(); ctx.ellipse(x, y, w, 14 + r() * 10, 0, 0, TAU); ctx.fill();
  }
  ridge(ctx, r, 360, 60, '#6c5a92', 1);
  ridge(ctx, r, 395, 40, '#54497c', 1.4);
  // hill with the Heartcrystal
  ctx.fillStyle = '#3f3a66'; ctx.beginPath(); ctx.ellipse(640, 430, 260, 70, 0, Math.PI, TAU); ctx.fill();
  crystalShape(ctx, 640, 398, 230, 70, '#9a7ad8', 0, false);
  crystalShape(ctx, 590, 402, 90, 34, '#8a6ac8', -0.25, false);
  crystalShape(ctx, 692, 402, 110, 36, '#8a6ac8', 0.2, false);
  // trees behind houses
  for (let i = 0; i < 16; i++) { const x = r() * W; if (Math.abs(x - 640) < 220) continue; conifer(ctx, x, 452, 120 + r() * 90, '#2e2a4e', r); }
  // houses
  const L = [[20, 150, 150], [170, 130, 120], [300, 120, 105]], Rr = [[860, 120, 110], [985, 140, 135], [1130, 150, 150]];
  const roofs = ['#a8483c', '#4f6aa0', '#8a5a3c'];
  [...L, ...Rr].forEach(([x, w, h], i) => house(ctx, x, 470, w, h, i % 2 ? '#c9a88a' : '#b89272', roofs[i % 3], r));
  // ground
  ctx.fillStyle = lgrad(ctx, 0, 460, 0, H, [[0, '#7b6a5a'], [0.4, '#6a584a'], [1, '#3a2d26']]);
  ctx.fillRect(0, 462, W, H);
  ctx.fillStyle = lgrad(ctx, 0, 455, 0, 500, [[0, '#4f6b3c'], [1, 'rgba(79,107,60,0)']]);
  ctx.fillRect(0, 455, W, 45);
  pebbles(ctx, r, 0, 490, W, H, 420, '#8d7a66');
  grass(ctx, r, 0, W, 462, 220, '#5d7d43', 14);
  // lamp posts
  [[110, 560], [460, 520], [820, 520], [1170, 560]].forEach(([x, y]) => {
    ctx.fillStyle = '#2a2228'; ctx.fillRect(x - 4, y - 140, 8, 140); ctx.fillRect(x - 14, y - 150, 28, 14);
    ctx.fillStyle = '#ffe2a0'; ctx.fillRect(x - 9, y - 168, 18, 20);
    blob(ctx, x, y - 158, 90, '#ffb14a', 0.8);
  });
  // foreground bushes
  for (let i = 0; i < 12; i++) {
    const x = i < 6 ? r() * 200 - 40 : W - r() * 200 + 40, y = H - r() * 40;
    ctx.fillStyle = shade('#26331f', (r() - 0.5) * 0.3); ctx.beginPath(); ctx.arc(x, y, 50 + r() * 50, 0, TAU); ctx.fill();
  }
  vignette(ctx, 0.5);
  return c;
}
function bgForest() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(23);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#d8ecc0'], [0.35, '#9fc690'], [0.6, '#5f8f5f'], [1, '#2c4a30']]);
  ctx.fillRect(0, 0, W, H);
  blob(ctx, 980, 80, 380, '#fff6c8', 0.9);
  for (let i = 0; i < 26; i++) { const x = r() * W; ctx.fillStyle = rgba('#7fa890', 0.8); ctx.fillRect(x, 0, 16 + r() * 20, 470); roundTree(ctx, x + 10, 300, 260, '#86ad8a', r); }
  for (let i = 0; i < 18; i++) { const x = r() * W; ctx.fillStyle = '#4b6e4f'; ctx.fillRect(x, 0, 26 + r() * 28, 480); roundTree(ctx, x + 18, 230, 300, '#4f7a4c', r, '#6e9a5a'); }
  lightRays(ctx, 900, -40, 0.45, 9, 760, '#fff3c0', 0.16);
  // path + ground
  ctx.fillStyle = lgrad(ctx, 0, 450, 0, H, [[0, '#527f3e'], [1, '#2f4e28']]); ctx.fillRect(0, 450, W, H - 450);
  ctx.fillStyle = lgrad(ctx, 0, 470, 0, H, [[0, '#a68558'], [1, '#6b5236']]);
  ctx.beginPath(); ctx.moveTo(0, 500); ctx.bezierCurveTo(300, 470, 900, 470, W, 490); ctx.lineTo(W, 700); ctx.bezierCurveTo(900, 690, 300, 700, 0, 690); ctx.closePath(); ctx.fill();
  pebbles(ctx, r, 0, 500, W, 690, 200, '#8a6e4a');
  grass(ctx, r, 0, W, 470, 260, '#6a9a4a', 18);
  grass(ctx, r, 0, W, 695, 220, '#3e6a32', 24);
  // big trunks at edges
  [[40, 90], [180, 60], [1120, 70], [1230, 100]].forEach(([x, w]) => {
    ctx.fillStyle = lgrad(ctx, x - w / 2, 0, x + w / 2, 0, [[0, '#4a3a2a'], [0.4, '#2e2418'], [1, '#17110c']]);
    ctx.beginPath(); ctx.moveTo(x - w / 2, 0); ctx.lineTo(x + w / 2, 0); ctx.lineTo(x + w * 0.65, H); ctx.lineTo(x - w * 0.7, H); ctx.closePath(); ctx.fill();
  });
  // glowing mushrooms
  for (let i = 0; i < 14; i++) {
    const x = r() * W, y = 470 + r() * 30;
    ctx.fillStyle = '#e8e0c8'; ctx.fillRect(x - 2, y - 10, 4, 10);
    ctx.fillStyle = '#7fe8ff'; ctx.beginPath(); ctx.ellipse(x, y - 10, 9, 5, 0, Math.PI, TAU); ctx.fill();
    blob(ctx, x, y - 10, 26, '#5fd8ff', 0.6);
  }
  // foreground leaves
  for (let i = 0; i < 30; i++) {
    const x = r() < 0.5 ? r() * 160 : W - r() * 160, y = r() * 140;
    ctx.fillStyle = rgba('#1f3a22', 0.9); ctx.beginPath(); ctx.ellipse(x, y, 40, 14, r() * TAU, 0, TAU); ctx.fill();
  }
  vignette(ctx, 0.45);
  return c;
}
function bgCaveGate() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(37);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#14283f'], [0.35, '#2f5a6e'], [0.6, '#8ab4a8'], [1, '#c7d9b8']]);
  ctx.fillRect(0, 0, W, H);
  starField(ctx, r, 70, 200, 0.6);
  ridge(ctx, r, 380, 50, '#3d5d68', 1.2);
  for (let i = 0; i < 12; i++) conifer(ctx, r() * 380, 470, 140 + r() * 120, '#1f3640', r);
  // cliff
  const cliff = [[360, H], [400, 300], [470, 180], [560, 120], [700, 90], [850, 110], [980, 70], [1120, 120], [1280, 90], [1280, H]];
  rockMass(ctx, r, cliff, '#3d4652');
  // cave mouth
  ctx.save();
  ctx.beginPath(); ctx.moveTo(620, 470); ctx.bezierCurveTo(600, 300, 680, 230, 770, 230); ctx.bezierCurveTo(860, 230, 930, 300, 910, 470); ctx.closePath();
  ctx.fillStyle = rgrad(ctx, 765, 380, 240, [[0, '#8a4fd0'], [0.35, '#3c1f6a'], [1, '#0d0718']]); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = '#262b34'; ctx.stroke();
  ctx.restore();
  blob(ctx, 765, 380, 180, '#a46aff', 0.6);
  crystalCluster(ctx, r, 600, 470, 90, '#a77cff');
  crystalCluster(ctx, r, 940, 470, 110, '#6fe0ff');
  crystalCluster(ctx, r, 1180, 470, 70, '#a77cff');
  // ground
  ctx.fillStyle = lgrad(ctx, 0, 460, 0, H, [[0, '#6b726a'], [1, '#2c302d']]); ctx.fillRect(0, 462, W, H);
  pebbles(ctx, r, 0, 470, W, H, 360, '#7a8078');
  grass(ctx, r, 0, 560, 466, 120, '#5e7b55', 16);
  for (let i = 0; i < 8; i++) { const x = r() * W, y = 560 + r() * 140; ctx.fillStyle = shade('#3a3f3c', (r() - .5) * .3); ctx.beginPath(); ctx.ellipse(x, y, 40 + r() * 40, 18 + r() * 12, 0, 0, TAU); ctx.fill(); }
  vignette(ctx, 0.55);
  return c;
}
function bgCaveDepths() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(41);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#070d20'], [0.45, '#13284a'], [0.65, '#0e1d36'], [1, '#060a16']]);
  ctx.fillRect(0, 0, W, H);
  // back wall layers
  ridge(ctx, r, 250, 80, '#0f1d38', 1.5);
  ridge(ctx, r, 330, 60, '#142644', 2);
  // stalactites
  for (let i = 0; i < 34; i++) {
    const x = r() * W, l = 40 + r() * 170, w = 14 + r() * 30;
    ctx.fillStyle = lgrad(ctx, x - w, 0, x + w, 0, [[0, '#243a5e'], [1, '#0a1428']]);
    ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + (r() - 0.5) * 10, l); ctx.closePath(); ctx.fill();
  }
  // crystals
  [[180, 440, 120, '#4fe4ff'], [420, 430, 80, '#7a9cff'], [880, 440, 140, '#4fe4ff'], [1120, 430, 90, '#9a7aff'], [650, 420, 60, '#4fe4ff']].forEach(([x, y, s, col]) => crystalCluster(ctx, r, x, y, s, col));
  // underground pool
  ctx.fillStyle = lgrad(ctx, 0, 440, 0, 470, [[0, '#1d4a7a'], [1, '#0c2140']]); ctx.fillRect(0, 440, W, 30);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = rgba('#7fe8ff', 0.15 + r() * 0.3); ctx.fillRect(r() * W, 445 + r() * 20, 20 + r() * 60, 2); }
  // floor
  ctx.fillStyle = lgrad(ctx, 0, 468, 0, H, [[0, '#2a3a54'], [1, '#0c1222']]); ctx.fillRect(0, 468, W, H);
  pebbles(ctx, r, 0, 480, W, H, 300, '#2f4060');
  for (let i = 0; i < 18; i++) crystalShape(ctx, r() * W, 520 + r() * 190, 18 + r() * 26, 10, r() < .5 ? '#4fe4ff' : '#8a8aff', (r() - .5) * .6, true);
  vignette(ctx, 0.7);
  return c;
}
function bgBossHall() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(53);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#12060f'], [0.4, '#341033'], [0.62, '#24091f'], [1, '#09030a']]);
  ctx.fillRect(0, 0, W, H);
  blob(ctx, 640, 300, 420, '#c02a9a', 0.55);
  // pillars
  [90, 290, 990, 1190].forEach((x, i) => {
    const w = 80 - (i % 3) * 6;
    ctx.fillStyle = lgrad(ctx, x - w / 2, 0, x + w / 2, 0, [[0, '#4a2a44'], [0.5, '#2a1428'], [1, '#12070f']]);
    ctx.fillRect(x - w / 2, 0, w, 480);
    ctx.fillStyle = '#3a1f36'; ctx.fillRect(x - w / 2 - 12, 440, w + 24, 40); ctx.fillRect(x - w / 2 - 12, 60, w + 24, 30);
    for (let k = 0; k < 6; k++) { ctx.strokeStyle = rgba('#ff4fd8', 0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w / 2 + 8, 100 + k * 60); ctx.lineTo(x + w / 2 - 8, 120 + k * 60); ctx.stroke(); }
  });
  // giant corrupted crystal
  crystalShape(ctx, 640, 470, 420, 190, '#7a2a8a', 0, true);
  crystalShape(ctx, 520, 470, 220, 90, '#5a1f6a', -0.2, false);
  crystalShape(ctx, 770, 470, 250, 100, '#5a1f6a', 0.18, false);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba('#ff5ae0', 0.7); ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); let x = 640 + (r() - .5) * 120, y = 120 + r() * 200; ctx.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .5) * 50; y += 20 + r() * 30; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
  // floor
  ctx.fillStyle = lgrad(ctx, 0, 470, 0, H, [[0, '#3a1a34'], [1, '#0c0409']]); ctx.fillRect(0, 470, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = rgba('#ff3fc8', 0.35 + r() * 0.3); ctx.lineWidth = 2 + r() * 2;
    ctx.beginPath(); let x = 640, y = 480; ctx.moveTo(x, y); const a = Math.PI * (0.05 + r() * 0.9);
    for (let k = 0; k < 7; k++) { x += Math.cos(a) * 60 * (1 - k * 0.05) * (r() < .5 ? 1 : 1) + (r() - .5) * 30; y += Math.sin(a) * 40 + r() * 10; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
  pebbles(ctx, r, 0, 490, W, H, 160, '#3a2034');
  vignette(ctx, 0.75);
  return c;
}
function bgPlains() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(61);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#4f8ad8'], [0.4, '#9ac8f0'], [0.62, '#e8f0e0'], [1, '#bcd88a']]);
  ctx.fillRect(0, 0, W, H);
  blob(ctx, 260, 120, 260, '#fff8d8', 0.8);
  for (let i = 0; i < 10; i++) {
    const x = r() * W, y = 60 + r() * 220, w = 90 + r() * 160;
    for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x + (k - 2) * w * 0.25, y + Math.sin(k) * 8, w * 0.32, w * 0.16, 0, 0, TAU); ctx.fill(); }
  }
  ridge(ctx, r, 330, 70, '#8aa6c8', 1);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ridge(ctx, r, 380, 50, '#6a8ab0', 1.5);
  ridge(ctx, r, 420, 30, '#6a9a5a', 2);
  for (let i = 0; i < 20; i++) roundTree(ctx, r() * W, 440 + r() * 10, 50 + r() * 40, '#4f8a42', r);
  ctx.fillStyle = lgrad(ctx, 0, 450, 0, H, [[0, '#7ab850'], [1, '#3f6e2e']]); ctx.fillRect(0, 452, W, H);
  ctx.fillStyle = lgrad(ctx, 0, 470, 0, H, [[0, '#c8a874'], [1, '#8a6a42']]);
  ctx.beginPath(); ctx.moveTo(500, 460); ctx.lineTo(780, 460); ctx.lineTo(1100, H); ctx.lineTo(180, H); ctx.closePath(); ctx.fill();
  pebbles(ctx, r, 250, 480, 1000, H, 120, '#a8885a');
  grass(ctx, r, 0, W, 470, 300, '#8ac860', 16);
  grass(ctx, r, 0, W, 690, 200, '#4f8a3a', 26);
  for (let i = 0; i < 40; i++) { const x = r() * W, y = 480 + r() * 230; ctx.fillStyle = ['#ff8aa8', '#ffe07a', '#ffffff'][i % 3]; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); }
  vignette(ctx, 0.35);
  return c;
}
function bgTitle() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(7);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#04071a'], [0.5, '#121f55'], [0.8, '#2e2b6a'], [1, '#433a7a']]);
  ctx.fillRect(0, 0, W, H);
  starField(ctx, r, 260, 520, 1);
  // aurora
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  [['#3fffc0', 160, 0.18], ['#6a8cff', 210, 0.16], ['#e05aff', 250, 0.1]].forEach(([col, y, a], k) => {
    for (let i = 0; i < 40; i++) {
      const x = i * 34, yy = y + Math.sin(i * 0.35 + k) * 40;
      ctx.fillStyle = lgrad(ctx, 0, yy - 120, 0, yy + 20, [[0, rgba(col, 0)], [0.8, rgba(col, a)], [1, rgba(col, 0)]]);
      ctx.fillRect(x, yy - 120, 36, 140);
    }
  });
  ctx.restore();
  ridge(ctx, r, 520, 70, '#1d1d48', 1);
  ridge(ctx, r, 590, 50, '#131333', 1.6);
  ridge(ctx, r, 650, 30, '#0a0a1e', 2);
  for (let i = 0; i < 30; i++) conifer(ctx, r() * W, 690 + r() * 30, 60 + r() * 80, '#070716', r);
  blob(ctx, 640, 300, 260, '#7fd8ff', 0.6);
  crystalShape(ctx, 640, 420, 300, 110, '#8fd8ff', 0, true);
  return c;
}

// ============================================================
//  Characters (stylized illustrated figures, facing LEFT)
// ============================================================
const OL = '#1c1526';
function part(ctx, pathFn, color, o = {}) {
  ctx.save(); ctx.beginPath(); pathFn(ctx);
  const x0 = o.x0 ?? -80, x1 = o.x1 ?? 80;
  ctx.fillStyle = o.flat ? color : lgrad(ctx, x0, o.y0 ?? 0, x1, o.y1 ?? 0, [[0, shade(color, 0.25)], [0.5, color], [1, shade(color, -0.38)]]);
  ctx.fill();
  if (o.ol !== false) { ctx.lineWidth = o.lw || 3.4; ctx.strokeStyle = o.olc || OL; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}
function limb(ctx, pts, color, width) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else ctx.lineTo(pts[1][0], pts[1][1]); };
  path(); ctx.lineWidth = width + 7; ctx.strokeStyle = OL; ctx.stroke();
  path(); ctx.lineWidth = width; ctx.strokeStyle = lgrad(ctx, -70, 0, 70, 0, [[0, shade(color, 0.22)], [1, shade(color, -0.32)]]); ctx.stroke();
  ctx.restore();
}
function poly(ctx, pts) { pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }

function figure(spec) {
  const scale = spec.scale || 1;
  const c = mk(380 * scale, 520 * scale), ctx = c.getContext('2d');
  ctx.translate(c.width / 2 + 10 * scale, c.height - 14 * scale);
  ctx.scale(scale, scale);
  const sk = spec.skin, top = spec.top, bot = spec.bottom || '#4a4f60', boots = spec.boots || '#5a3a26';
  const hs = spec.headScale || 1;

  // long hair / cape behind everything
  if (spec.hair && (spec.hairStyle === 'long' || spec.hairStyle === 'elder')) {
    part(ctx, k => { k.moveTo(-40, -446); k.bezierCurveTo(30, -470, 84, -420, 80, -360); k.bezierCurveTo(78, -300, 74, -240, 56, spec.hairStyle === 'elder' ? -290 : -190); k.bezierCurveTo(40, -210, 30, -260, 24, -330); k.closePath(); }, spec.hair);
  }
  if (spec.cape) part(ctx, k => poly(k, [[-40, -320], [50, -322], [92, -60], [40, -40], [-10, -70]]), spec.cape);
  if (spec.hairStyle === 'braid') {
    for (let i = 0; i < 6; i++) part(ctx, k => k.ellipse(46 + i * 2, -360 + i * 26, 15 - i, 17, 0, 0, TAU), spec.hair);
  }
  // back arm
  limb(ctx, [[42, -306], [64, -250], [52, -196]], spec.sleeve || top, 30);
  ctx.save(); ctx.fillStyle = sk; ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(52, -192, 14, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  if (spec.weapon === 'gauntlets') part(ctx, k => k.roundRect(30, -220, 46, 52, 14), '#b07a3a');

  // legs
  if (!spec.robe) {
    part(ctx, k => poly(k, [[8, -196], [44, -196], [40, -110], [36, -58], [12, -58], [12, -110]]), shade(bot, -0.15));
    part(ctx, k => poly(k, [[12, -66], [38, -66], [40, -6], [36, 2], [-4, 2], [-8, -8], [10, -20]]), shade(boots, -0.15));
    part(ctx, k => poly(k, [[-50, -196], [-12, -196], [-16, -112], [-20, -58], [-46, -58], [-48, -112]]), bot);
    part(ctx, k => poly(k, [[-48, -66], [-18, -66], [-16, -6], [-20, 2], [-68, 2], [-70, -10], [-50, -20]]), boots);
  }
  // skirt / robe / coat tails
  if (spec.robe) {
    part(ctx, k => { k.moveTo(-56, -300); k.lineTo(56, -300); k.bezierCurveTo(64, -180, 76, -60, 74, -4); k.lineTo(-80, -4); k.bezierCurveTo(-76, -80, -66, -200, -56, -300); }, spec.robe);
    part(ctx, k => k.ellipse(-50, -4, 24, 9, 0, 0, TAU), boots);
  } else if (spec.skirt) {
    part(ctx, k => { k.moveTo(-50, -212); k.lineTo(46, -212); k.lineTo(72, -98); k.quadraticCurveTo(50, -84, 30, -96); k.quadraticCurveTo(0, -82, -26, -96); k.quadraticCurveTo(-56, -82, -80, -98); k.closePath(); }, spec.skirt);
    ctx.save(); ctx.strokeStyle = spec.trim || '#e9cf7a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-76, -104); ctx.quadraticCurveTo(-56, -90, -26, -102); ctx.quadraticCurveTo(0, -88, 30, -102); ctx.quadraticCurveTo(50, -90, 68, -104); ctx.stroke(); ctx.restore();
  } else if (spec.coat) {
    part(ctx, k => poly(k, [[-54, -214], [52, -214], [66, -112], [24, -128], [-8, -108], [-64, -118]]), spec.coat);
  }
  // torso
  const tw = spec.build || 1;
  part(ctx, k => { k.moveTo(-58 * tw, -318); k.quadraticCurveTo(0, -332, 58 * tw, -318); k.lineTo(48 * tw, -236); k.lineTo(46 * tw, -186); k.lineTo(-48 * tw, -186); k.lineTo(-52 * tw, -236); k.closePath(); }, spec.coat || top);
  if (spec.vest) part(ctx, k => poly(k, [[-30 * tw, -316], [30 * tw, -316], [40 * tw, -190], [-42 * tw, -190]]), spec.vest);
  if (spec.apron) part(ctx, k => { k.moveTo(-36, -290); k.lineTo(30, -290); k.lineTo(40, -120); k.lineTo(-48, -120); k.closePath(); }, spec.apron);
  if (spec.trim) { ctx.save(); ctx.strokeStyle = spec.trim; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14, -322); ctx.lineTo(-10, spec.coat ? -116 : -190); ctx.stroke(); ctx.restore(); }
  // belt
  part(ctx, k => k.rect(-50 * tw, -204, 98 * tw, 16), spec.belt || '#3a2a22', { lw: 2.5 });
  part(ctx, k => k.rect(-18, -206, 16, 20), '#d8b25a', { lw: 2 });
  // collar / scarf
  if (spec.fur) part(ctx, k => { k.moveTo(-60, -318); k.bezierCurveTo(-50, -350, 46, -352, 62, -318); k.bezierCurveTo(30, -300, -30, -300, -60, -318); }, spec.fur);
  if (spec.scarf) {
    part(ctx, k => { k.moveTo(-34, -344); k.lineTo(30, -344); k.lineTo(34, -320); k.lineTo(-36, -318); k.closePath(); }, spec.scarf);
    part(ctx, k => { k.moveTo(22, -334); k.bezierCurveTo(60, -330, 84, -300, 96, -270); k.lineTo(74, -262); k.bezierCurveTo(64, -290, 44, -310, 18, -318); k.closePath(); }, spec.scarf);
  }
  // neck + head (scaled about neck)
  ctx.save();
  ctx.translate(-4, -330); ctx.scale(hs, hs); ctx.translate(4, 330);
  part(ctx, k => k.rect(-18, -352, 30, 30), sk, { lw: 3 });
  // back hair mass
  if (spec.hairStyle === 'spiky') part(ctx, k => poly(k, [[-56, -398], [-58, -432], [-40, -460], [-8, -476], [24, -470], [50, -452], [78, -446], [58, -424], [84, -404], [58, -390], [70, -360], [42, -350], [36, -372]]), spec.hair);
  if (spec.hairStyle === 'short' || spec.hairStyle === 'braid') part(ctx, k => { k.moveTo(-52, -400); k.bezierCurveTo(-50, -456, 40, -470, 52, -404); k.lineTo(44, -360); k.lineTo(-30, -380); k.closePath(); }, spec.hair);
  // ear
  part(ctx, k => k.ellipse(36, -382, 9, 13, 0, 0, TAU), sk, { lw: 3 });
  // face
  part(ctx, k => { k.moveTo(-4, -438); k.bezierCurveTo(30, -438, 44, -410, 42, -382); k.bezierCurveTo(40, -352, 14, -332, -18, -332); k.bezierCurveTo(-42, -334, -54, -360, -54, -386); k.bezierCurveTo(-54, -418, -34, -438, -4, -438); }, sk, { x0: -60, x1: 50 });
  // blush
  ctx.save(); ctx.fillStyle = 'rgba(255,120,120,0.22)'; ctx.beginPath(); ctx.ellipse(-30, -362, 10, 6, 0, 0, TAU); ctx.fill(); ctx.restore();
  // eyes
  const eye = (x, rx) => {
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, -386, rx, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = lgrad(ctx, 0, -396, 0, -376, [[0, shade(spec.eye, -0.4)], [1, shade(spec.eye, 0.3)]]);
    ctx.beginPath(); ctx.ellipse(x - rx * 0.15, -385, rx * 0.72, 8.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#120a1a'; ctx.beginPath(); ctx.ellipse(x - rx * 0.15, -385, rx * 0.35, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - rx * 0.3, -389, 2.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(x, -386, rx + 1, 12, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = shade(spec.hair || '#333', -0.3); ctx.beginPath(); ctx.moveTo(x - rx - 2, -404 - (spec.brow || 0)); ctx.lineTo(x + rx + 1, -406 + (spec.brow || 0)); ctx.stroke();
    ctx.restore();
  };
  eye(-14, 9); eye(-41, 6);
  // nose + mouth
  ctx.save(); ctx.strokeStyle = shade(sk, -0.45); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-52, -376); ctx.lineTo(-48, -366); ctx.stroke();
  ctx.strokeStyle = '#7a2c3a'; ctx.beginPath(); ctx.moveTo(-38, -351); ctx.quadraticCurveTo(-30, spec.smile ? -345 : -349, -22, -351); ctx.stroke();
  ctx.restore();
  if (spec.beard) {
    part(ctx, k => { k.moveTo(-54, -372); k.bezierCurveTo(-60, spec.hairStyle === 'elder' ? -250 : -320, 10, spec.hairStyle === 'elder' ? -250 : -310, 40, -366); k.bezierCurveTo(20, -350, -10, -344, -30, -356); k.closePath(); }, spec.beard);
    part(ctx, k => { k.moveTo(-46, -356); k.quadraticCurveTo(-30, -366, -14, -356); k.quadraticCurveTo(-30, -350, -46, -356); }, spec.beard, { lw: 2 });
  }
  // bangs / front hair
  if (spec.hairStyle === 'spiky') part(ctx, k => poly(k, [[-60, -404], [-70, -374], [-50, -408], [-46, -394], [-30, -412], [-22, -398], [-6, -416], [6, -402], [22, -420], [36, -404], [30, -440], [-10, -458], [-44, -446]]), spec.hair);
  if (spec.hairStyle === 'long' || spec.hairStyle === 'elder') {
    part(ctx, k => { k.moveTo(-58, -392); k.bezierCurveTo(-64, -440, -20, -462, 20, -450); k.bezierCurveTo(44, -440, 48, -420, 40, -400); k.lineTo(26, -410); k.lineTo(10, -396); k.lineTo(0, -412); k.lineTo(-18, -394); k.lineTo(-28, -410); k.lineTo(-46, -392); k.closePath(); }, spec.hair);
    if (spec.hairStyle === 'long') part(ctx, k => { k.moveTo(-56, -404); k.bezierCurveTo(-70, -370, -66, -330, -58, -300); k.lineTo(-48, -306); k.bezierCurveTo(-52, -340, -50, -372, -44, -398); k.closePath(); }, spec.hair);
  }
  if (spec.hairStyle === 'short' || spec.hairStyle === 'braid') part(ctx, k => poly(k, [[-56, -398], [-50, -430], [-30, -452], [10, -458], [40, -440], [30, -418], [14, -426], [0, -410], [-16, -424], [-30, -406], [-44, -414]]), spec.hair);
  if (spec.cap) {
    part(ctx, k => { k.moveTo(-50, -408); k.bezierCurveTo(-50, -470, 46, -476, 46, -408); k.closePath(); }, spec.cap);
    part(ctx, k => k.ellipse(-50, -406, 34, 8, -0.08, 0, TAU), shade(spec.cap, -0.2));
    part(ctx, k => k.arc(0, -466, 7, 0, TAU), '#fff', { lw: 2 });
  }
  if (spec.hat) {
    part(ctx, k => k.ellipse(-6, -420, 88, 22, -0.06, 0, TAU), spec.hat);
    part(ctx, k => { k.moveTo(-50, -424); k.bezierCurveTo(-48, -486, 40, -490, 38, -424); k.closePath(); }, spec.hat);
    ctx.save(); ctx.strokeStyle = '#8a3a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-48, -432); ctx.quadraticCurveTo(-6, -440, 38, -432); ctx.stroke(); ctx.restore();
  }
  if (spec.circlet) { ctx.save(); ctx.strokeStyle = '#f2d27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(-6, -420, 50, 12, -0.1, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke(); ctx.restore(); blob(ctx, -54, -416, 14, '#9ae8ff', 0.9); }
  ctx.restore();

  // weapon behind front hand
  const hx = -84, hy = -214;
  if (spec.weapon === 'sword') {
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.42);
    part(ctx, k => poly(k, [[-7, 20], [7, 20], [9, 210], [0, 236], [-9, 210]]), '#cfd8ea', { x0: -10, x1: 10 });
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, 26); ctx.lineTo(-3, 214); ctx.stroke(); ctx.restore();
    part(ctx, k => k.roundRect(-30, 8, 60, 14, 6), '#3a4a7a');
    part(ctx, k => k.arc(0, 15, 9, 0, TAU), '#5fe0ff', { lw: 2 });
    part(ctx, k => k.roundRect(-6, -32, 12, 40, 4), '#4a2e22');
    ctx.restore();
    blob(ctx, hx - 4, hy + 8, 22, '#5fe0ff', 0.7);
  }
  if (spec.weapon === 'staff' || spec.weapon === 'elderstaff') {
    const topY = spec.weapon === 'staff' ? -460 : -430;
    part(ctx, k => { k.moveTo(hx - 6, -20); k.lineTo(hx + 4, -20); k.lineTo(hx + 6, topY); k.lineTo(hx - 4, topY); k.closePath(); }, spec.weapon === 'staff' ? '#e8e2d0' : '#6a4a2a', { x0: hx - 8, x1: hx + 8 });
    if (spec.weapon === 'staff') {
      ctx.save(); ctx.translate(hx + 1, topY - 18); ctx.fillStyle = '#c8f0ff'; ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? 11 : 26, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      blob(ctx, hx + 1, topY - 18, 60, '#8fe8ff', 0.9);
    } else { part(ctx, k => k.arc(hx + 1, topY - 10, 14, 0, TAU), '#9ff0c0', { lw: 2.5 }); blob(ctx, hx + 1, topY - 10, 40, '#6affb0', 0.8); }
  }
  if (spec.weapon === 'rod') {
    ctx.save(); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx + 10, hy + 30); ctx.lineTo(hx - 120, hy - 260); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,240,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx - 120, hy - 260); ctx.quadraticCurveTo(hx - 150, hy - 120, hx - 140, hy + 20); ctx.stroke(); ctx.restore();
  }
  if (spec.weapon === 'hammer') {
    part(ctx, k => { k.moveTo(hx - 5, hy); k.lineTo(hx + 5, hy); k.lineTo(hx - 14, hy + 150); k.lineTo(hx - 24, hy + 148); k.closePath(); }, '#6a4a2a');
    part(ctx, k => k.roundRect(hx - 52, hy + 130, 62, 40, 6), '#7a8090');
  }
  // front arm
  limb(ctx, [[-44, -306], [-70, -258], [hx, hy]], spec.sleeve || top, 32);
  if (spec.cuff) part(ctx, k => k.roundRect(hx - 6, hy - 30, 26, 16, 4), spec.cuff, { lw: 2.5 });
  ctx.save(); ctx.fillStyle = sk; ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 15, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
  if (spec.weapon === 'gauntlets') {
    part(ctx, k => k.roundRect(hx - 30, hy - 30, 54, 58, 16), '#c88a3e');
    ctx.save(); ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx - 22, hy - 6); ctx.lineTo(hx + 16, hy - 6); ctx.stroke(); ctx.restore();
    blob(ctx, hx - 3, hy - 4, 20, '#ffb14a', 0.6);
  }

  // global lighting pass
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = lgrad(ctx, 0, 0, c.width, 0, [[0, 'rgba(255,236,210,0.10)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(30,10,70,0.28)']]);
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = lgrad(ctx, 0, c.height * 0.55, 0, c.height, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(15,5,40,0.3)']]);
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-over';
  return trimCanvas(c);
}
function trimCanvas(c) {
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y += 2) for (let X = 0; X < c.width; X += 2) {
    if (d[(y * c.width + X) * 4 + 3] > 8) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0) return c;
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(c.width - 1, x1 + 4); y1 = Math.min(c.height - 1, y1 + 4);
  const o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}

// ============================================================
//  Monsters (facing RIGHT, toward the party)
// ============================================================
function monsterCanvas(w, h, fn) {
  const c = mk(w, h), ctx = c.getContext('2d');
  fn(ctx, w, h);
  return trimCanvas(c);
}
function cuteEye(ctx, x, y, r, iris = '#1a1030', glow) {
  ctx.save();
  if (glow) blob(ctx, x, y, r * 2.4, glow, 0.8);
  ctx.fillStyle = glow ? '#fffbe0' : '#fff'; ctx.strokeStyle = OL; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = iris; ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.1, r * 0.55, r * 0.75, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.1, y - r * 0.3, r * 0.22, 0, TAU); ctx.fill();
  ctx.restore();
}
function mossblob() {
  return monsterCanvas(300, 260, (ctx) => {
    ctx.translate(150, 250);
    part(ctx, k => { k.moveTo(-120, 0); k.bezierCurveTo(-130, -120, -60, -190, 10, -186); k.bezierCurveTo(90, -184, 134, -110, 122, 0); k.quadraticCurveTo(100, 10, 80, -4); k.quadraticCurveTo(60, 12, 30, -2); k.quadraticCurveTo(0, 12, -30, -2); k.quadraticCurveTo(-70, 12, -120, 0); }, '#6cc04e', { x0: -120, x1: 120, y0: -190, y1: 0 });
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-50, -130, 30, 16, -0.5, 0, TAU); ctx.fill();
    for (let i = 0; i < 7; i++) part(ctx, k => k.ellipse(-70 + i * 24, -170 + Math.abs(i - 3) * 9, 20, 12, 0, Math.PI, TAU), '#3f7a2c', { lw: 2.5 });
    part(ctx, k => k.rect(18, -214, 12, 30), '#f4ead2', { lw: 2.5 });
    part(ctx, k => { k.moveTo(-10, -208); k.bezierCurveTo(-6, -246, 58, -246, 60, -208); k.closePath(); }, '#d8443a');
    ctx.fillStyle = '#fff'; [[6, -222], [30, -232], [46, -216]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); });
    cuteEye(ctx, 20, -100, 18); cuteEye(ctx, 70, -96, 15);
    ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(30, -60); ctx.quadraticCurveTo(52, -44, 74, -58); ctx.stroke();
  });
}
function gloombat() {
  return monsterCanvas(380, 280, (ctx) => {
    ctx.translate(190, 150);
    const wing = (s) => {
      ctx.save(); ctx.scale(s, 1);
      part(ctx, k => { k.moveTo(20, -20); k.bezierCurveTo(80, -90, 140, -100, 175, -60); k.lineTo(160, -30); k.quadraticCurveTo(140, -10, 128, 10); k.quadraticCurveTo(108, -6, 92, 22); k.quadraticCurveTo(70, 2, 50, 30); k.closePath(); }, '#4a2c78', { x0: 0, x1: 180 });
      ctx.strokeStyle = rgba('#b48aff', 0.6); ctx.lineWidth = 2.5;
      [[160, -30], [128, 10], [92, 22]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(30, -18); ctx.lineTo(x, y); ctx.stroke(); });
      ctx.restore();
    };
    wing(1); wing(-1);
    part(ctx, k => k.ellipse(0, 0, 60, 66, 0, 0, TAU), '#6a4aa8', { x0: -60, x1: 60 });
    part(ctx, k => poly(k, [[-40, -40], [-52, -104], [-12, -56]]), '#5a3a98');
    part(ctx, k => poly(k, [[40, -40], [56, -104], [14, -56]]), '#5a3a98');
    ctx.fillStyle = rgba('#d8b8ff', 0.4); ctx.beginPath(); ctx.ellipse(-4, 20, 34, 34, 0, 0, TAU); ctx.fill();
    cuteEye(ctx, -8, -16, 14, '#3a1a00', '#ffd23a'); cuteEye(ctx, 30, -14, 12, '#3a1a00', '#ffd23a');
    ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, 20); ctx.quadraticCurveTo(14, 30, 34, 18); ctx.stroke();
    ctx.fillStyle = '#fff'; poly(ctx, [[4, 23], [10, 23], [7, 36]]); ctx.fill(); ctx.beginPath(); poly(ctx, [[22, 24], [28, 22], [26, 35]]); ctx.fill();
    part(ctx, k => poly(k, [[-20, 60], [-12, 78], [-4, 60]]), '#3a2060', { lw: 2 });
    part(ctx, k => poly(k, [[10, 60], [18, 78], [26, 60]]), '#3a2060', { lw: 2 });
  });
}
function frostimp() {
  return monsterCanvas(300, 360, (ctx) => {
    ctx.translate(140, 350);
    part(ctx, k => { k.moveTo(-30, -60); k.bezierCurveTo(-110, -40, -120, -130, -90, -150); k.lineTo(-80, -140); k.bezierCurveTo(-96, -110, -80, -70, -24, -80); k.closePath(); }, '#3d86c8');
    crystalShape(ctx, -92, -140, 40, 18, '#bff4ff', -0.4, true);
    part(ctx, k => poly(k, [[-30, -110], [-10, -110], [-14, -10], [-40, -4]]), '#3a7ab8');
    part(ctx, k => poly(k, [[10, -110], [30, -110], [40, -4], [12, -10]]), '#3a7ab8');
    part(ctx, k => k.ellipse(-24, -4, 22, 10, 0, 0, TAU), '#2a5a90');
    part(ctx, k => k.ellipse(28, -4, 22, 10, 0, 0, TAU), '#2a5a90');
    part(ctx, k => k.ellipse(0, -150, 52, 62, 0, 0, TAU), '#5aa7e0', { x0: -52, x1: 52 });
    ctx.fillStyle = rgba('#d8f4ff', 0.45); ctx.beginPath(); ctx.ellipse(6, -138, 30, 38, 0, 0, TAU); ctx.fill();
    limb(ctx, [[30, -180], [74, -160], [86, -190]], '#5aa7e0', 20);
    crystalShape(ctx, 92, -186, 80, 26, '#a8eeff', 0.25, true);
    limb(ctx, [[-34, -180], [-60, -150], [-50, -120]], '#4a97d0', 20);
    part(ctx, k => k.ellipse(6, -252, 64, 56, 0, 0, TAU), '#64b2ea', { x0: -60, x1: 70 });
    part(ctx, k => poly(k, [[-56, -258], [-92, -280], [-54, -232]]), '#5aa7e0');
    part(ctx, k => poly(k, [[64, -258], [100, -284], [64, -232]]), '#4a97d0');
    crystalShape(ctx, -24, -298, 64, 22, '#e2fbff', -0.35, false);
    crystalShape(ctx, 38, -298, 70, 24, '#e2fbff', 0.3, false);
    cuteEye(ctx, 16, -258, 13, '#062a50', '#7ff0ff'); cuteEye(ctx, 50, -254, 11, '#062a50', '#7ff0ff');
    ctx.fillStyle = '#20103a'; ctx.beginPath(); ctx.moveTo(4, -228); ctx.quadraticCurveTo(36, -200, 66, -230); ctx.quadraticCurveTo(36, -216, 4, -228); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); poly(ctx, [[12 + i * 13, -226], [20 + i * 13, -226], [16 + i * 13, -216]]); ctx.fill(); }
  });
}
function shardbeetle() {
  return monsterCanvas(380, 270, (ctx) => {
    ctx.translate(180, 250);
    ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = -60 + i * 55; ctx.beginPath(); ctx.moveTo(x, -50); ctx.lineTo(x - 26, -20); ctx.lineTo(x - 20, 0); ctx.stroke(); ctx.strokeStyle = '#2a2040'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = OL; ctx.lineWidth = 9; }
    part(ctx, k => k.ellipse(0, -80, 140, 70, 0, 0, TAU), '#2e2a48', { x0: -140, x1: 140 });
    // crystal shell
    const cols = ['#9a7aff', '#6fe0ff', '#b892ff', '#7ab8ff'];
    for (let i = 0; i < 7; i++) {
      const x = -110 + i * 34, hh = 60 + Math.sin(i * 1.7) * 24 + (i === 3 ? 30 : 0);
      crystalShape(ctx, x, -100, hh, 38, cols[i % 4], (i - 3) * 0.08, i % 2 === 0);
    }
    part(ctx, k => k.ellipse(130, -80, 48, 40, 0, 0, TAU), '#3a3258', { x0: 90, x1: 170 });
    cuteEye(ctx, 140, -92, 10, '#000', '#ff6ad8'); cuteEye(ctx, 162, -88, 8, '#000', '#ff6ad8');
    ctx.strokeStyle = OL; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(164, -64); ctx.quadraticCurveTo(200, -60, 196, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(150, -58); ctx.quadraticCurveTo(176, -40, 168, -18); ctx.stroke();
    ctx.strokeStyle = '#c8b8ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(164, -64); ctx.quadraticCurveTo(200, -60, 196, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(150, -58); ctx.quadraticCurveTo(176, -40, 168, -18); ctx.stroke();
  });
}
function colossus() {
  return monsterCanvas(640, 680, (ctx) => {
    ctx.translate(320, 670);
    const rock = '#4c4460';
    part(ctx, k => poly(k, [[-120, -200], [-60, -200], [-50, 0], [-150, 0]]), shade(rock, -0.15));
    part(ctx, k => poly(k, [[60, -200], [120, -200], [150, 0], [50, 0]]), shade(rock, -0.1));
    part(ctx, k => poly(k, [[-200, -500], [200, -500], [170, -320], [120, -190], [-120, -190], [-170, -320]]), rock, { x0: -200, x1: 200 });
    ctx.save(); ctx.strokeStyle = rgba('#1a1424', 0.8); ctx.lineWidth = 3;
    [[-150, -460, -60, -380], [40, -480, 140, -400], [-100, -300, -20, -240], [60, -320, 130, -260]].forEach(([a, b, c2, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c2, d); ctx.stroke(); });
    ctx.restore();
    // core
    blob(ctx, 0, -380, 160, '#ff3fd0', 0.9);
    crystalShape(ctx, 0, -330, 110, 70, '#ff6ae0', 0, false);
    // glowing cracks
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba('#ff5ae0', 0.85); ctx.lineWidth = 4;
    [[0, -380, -130, -440], [0, -380, 140, -450], [0, -380, -90, -230], [0, -380, 100, -240]].forEach(([a, b, c2, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo((a + c2) / 2 + 14, (b + d) / 2 - 10); ctx.lineTo(c2, d); ctx.stroke(); });
    ctx.restore();
    // arms
    part(ctx, k => poly(k, [[-200, -500], [-280, -470], [-300, -300], [-250, -190], [-190, -230], [-200, -360]]), shade(rock, 0.05), { x0: -300, x1: -180 });
    part(ctx, k => poly(k, [[-300, -210], [-220, -210], [-210, -120], [-310, -110]]), shade(rock, -0.1));
    part(ctx, k => poly(k, [[200, -500], [280, -470], [300, -300], [250, -190], [190, -230], [200, -360]]), shade(rock, -0.15), { x0: 180, x1: 300 });
    part(ctx, k => poly(k, [[220, -210], [300, -210], [310, -110], [210, -120]]), shade(rock, -0.25));
    // shoulder crystals
    crystalCluster(ctx, rng(5), -200, -500, 140, '#b45aff');
    crystalCluster(ctx, rng(9), 200, -500, 150, '#b45aff');
    // head
    part(ctx, k => poly(k, [[-70, -500], [70, -500], [60, -580], [20, -610], [-30, -606], [-64, -576]]), shade(rock, 0.1), { x0: -70, x1: 70 });
    blob(ctx, 4, -556, 50, '#ff3f6a', 0.9);
    ctx.fillStyle = '#fff0f6'; ctx.beginPath(); ctx.ellipse(-16, -556, 14, 6, -0.1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(32, -554, 12, 6, 0.1, 0, TAU); ctx.fill();
    crystalShape(ctx, 0, -600, 70, 30, '#d07aff', 0, true);
  });
}

// ============================================================
//  Guardians (summons)
// ============================================================
function flame(ctx, x, y, h, w, lean) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = lgrad(ctx, 0, y, 0, y - h, [[0, 'rgba(255,90,20,0.95)'], [0.5, 'rgba(255,170,40,0.85)'], [1, 'rgba(255,240,150,0)']]);
  ctx.beginPath(); ctx.moveTo(x - w, y); ctx.bezierCurveTo(x - w, y - h * 0.5, x + lean * h - w * 0.3, y - h * 0.7, x + lean * h, y - h);
  ctx.bezierCurveTo(x + lean * h + w * 0.2, y - h * 0.6, x + w, y - h * 0.4, x + w, y); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function pyra() {
  return monsterCanvas(600, 480, (ctx) => {
    ctx.translate(290, 450);
    for (let i = 0; i < 3; i++) flame(ctx, 120 + i * 20, -120, 300 - i * 40, 40, 0.35 - i * 0.25);
    blob(ctx, 120, -260, 200, '#ff8a2a', 0.7);
    part(ctx, k => { k.moveTo(-120, -150); k.bezierCurveTo(-110, -230, 60, -250, 140, -170); k.bezierCurveTo(160, -120, 120, -80, 60, -80); k.lineTo(-90, -80); k.closePath(); }, '#e8662a', { x0: -120, x1: 160 });
    part(ctx, k => poly(k, [[-90, -100], [-70, -100], [-80, 0], [-104, 0]]), '#c94e1e');
    part(ctx, k => poly(k, [[70, -96], [96, -96], [104, 0], [80, 0]]), '#a83e16');
    part(ctx, k => poly(k, [[-40, -100], [-16, -100], [-20, -6], [-46, -6]]), '#e8662a');
    part(ctx, k => poly(k, [[30, -96], [54, -96], [60, -6], [34, -6]]), '#c94e1e');
    part(ctx, k => { k.moveTo(-130, -150); k.bezierCurveTo(-130, -110, -90, -90, -60, -100); k.bezierCurveTo(-60, -140, -90, -170, -130, -150); }, '#fff4e0');
    // head
    part(ctx, k => { k.moveTo(-110, -190); k.bezierCurveTo(-150, -260, -200, -250, -240, -228); k.quadraticCurveTo(-200, -204, -170, -190); k.bezierCurveTo(-150, -170, -120, -166, -100, -176); k.closePath(); }, '#f07a32', { x0: -240, x1: -100 });
    part(ctx, k => poly(k, [[-130, -240], [-112, -312], [-96, -232]]), '#f07a32');
    part(ctx, k => poly(k, [[-160, -244], [-170, -316], [-128, -250]]), '#e0662a');
    part(ctx, k => poly(k, [[-116, -270], [-112, -312], [-104, -266]]), '#2a1410', { lw: 1.5 });
    part(ctx, k => k.arc(-238, -226, 7, 0, TAU), '#2a1410', { lw: 2 });
    blob(ctx, -170, -232, 30, '#ffe060', 1);
    ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.ellipse(-170, -232, 10, 5, -0.3, 0, TAU); ctx.fill();
    for (let i = 0; i < 10; i++) flame(ctx, -110 + i * 26, -150 - Math.sin(i) * 20, 40 + (i % 3) * 18, 10, -0.2);
  });
}
function glacia() {
  return monsterCanvas(640, 500, (ctx) => {
    ctx.translate(320, 470);
    const wing = s => {
      ctx.save(); ctx.scale(s, 1);
      for (let i = 0; i < 9; i++) {
        const a = -0.3 - i * 0.16, len = 250 - i * 14;
        ctx.save(); ctx.translate(40, -250); ctx.rotate(a);
        part(ctx, k => poly(k, [[0, -16], [len, -6], [len + 30, 0], [len, 8], [0, 16]]), i % 2 ? '#bfe8ff' : '#e6f8ff', { x0: 0, x1: len });
        ctx.restore();
      }
      ctx.restore();
    };
    blob(ctx, 0, -260, 260, '#9adfff', 0.7);
    wing(1); wing(-1);
    part(ctx, k => k.ellipse(0, -210, 90, 130, 0, 0, TAU), '#e2f4ff', { x0: -90, x1: 90 });
    ctx.strokeStyle = rgba('#7ab8e8', 0.7); ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(0, -220 + i * 22, 50 - i * 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    part(ctx, k => k.ellipse(0, -360, 80, 66, 0, 0, TAU), '#f2fbff', { x0: -80, x1: 80 });
    crystalShape(ctx, -46, -410, 60, 20, '#a8ecff', -0.35, false);
    crystalShape(ctx, 0, -414, 80, 24, '#d8f8ff', 0, false);
    crystalShape(ctx, 46, -410, 60, 20, '#a8ecff', 0.35, false);
    cuteEye(ctx, -30, -362, 22, '#0a3a6a', '#7ff0ff'); cuteEye(ctx, 30, -362, 22, '#0a3a6a', '#7ff0ff');
    part(ctx, k => poly(k, [[-10, -338], [10, -338], [0, -316]]), '#ffc860', { lw: 2.5 });
    part(ctx, k => k.ellipse(-30, -84, 26, 10, 0, 0, TAU), '#ffc860', { lw: 2.5 });
    part(ctx, k => k.ellipse(30, -84, 26, 10, 0, 0, TAU), '#ffc860', { lw: 2.5 });
  });
}
function bolt(ctx, x, y, x2, y2, color, w) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(x, y); const n = 5;
  for (let i = 1; i <= n; i++) { const t = i / n; ctx.lineTo(lerp(x, x2, t) + (i < n ? Math.sin(i * 12.9) * 14 : 0), lerp(y, y2, t) + (i < n ? Math.cos(i * 7.7) * 10 : 0)); }
  ctx.stroke(); ctx.restore();
}
function voltan() {
  return monsterCanvas(600, 560, (ctx) => {
    ctx.translate(310, 540);
    blob(ctx, -120, -400, 220, '#ffe04a', 0.6);
    part(ctx, k => { k.moveTo(-130, -260); k.bezierCurveTo(-120, -320, 120, -320, 160, -260); k.bezierCurveTo(170, -200, 140, -180, 100, -180); k.lineTo(-110, -180); k.closePath(); }, '#3a3a8a', { x0: -130, x1: 170 });
    [[-100, -190, -112], [-60, -190, -66], [80, -186, 92], [120, -186, 134]].forEach(([x, y, x2], i) => {
      part(ctx, k => poly(k, [[x - 12, y], [x + 12, y], [x2 + 8, -10], [x2 - 10, -10]]), i % 2 ? '#2a2a6a' : '#34348a');
      part(ctx, k => k.ellipse(x2 - 1, -6, 14, 8, 0, 0, TAU), '#1a1a3a', { lw: 2 });
    });
    part(ctx, k => { k.moveTo(-110, -250); k.bezierCurveTo(-150, -320, -170, -380, -150, -410); k.lineTo(-110, -400); k.bezierCurveTo(-110, -350, -90, -300, -60, -270); k.closePath(); }, '#4646a0', { x0: -170, x1: -60 });
    // head
    part(ctx, k => { k.moveTo(-140, -400); k.bezierCurveTo(-180, -430, -230, -410, -252, -380); k.quadraticCurveTo(-230, -360, -190, -370); k.bezierCurveTo(-160, -370, -130, -380, -120, -392); k.closePath(); }, '#5050b0', { x0: -252, x1: -120 });
    blob(ctx, -190, -398, 26, '#fff27a', 1);
    ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.ellipse(-190, -398, 9, 4, -0.2, 0, TAU); ctx.fill();
    // lightning antlers
    const ant = (x, y, s) => {
      bolt(ctx, x, y, x + 40 * s, y - 120, '#ffe85a', 7);
      bolt(ctx, x + 20 * s, y - 60, x + 80 * s, y - 100, '#ffe85a', 5);
      bolt(ctx, x + 30 * s, y - 90, x - 10 * s, y - 160, '#fff7b0', 5);
      bolt(ctx, x + 40 * s, y - 120, x + 90 * s, y - 170, '#ffe85a', 4);
    };
    ant(-160, -418, 1); ant(-150, -420, -0.8);
    for (let i = 0; i < 6; i++) bolt(ctx, -60 + i * 40, -310, -40 + i * 40 + 20, -350, '#9ad8ff', 2.5);
  });
}

// ============================================================
//  Registry
// ============================================================
// ======================= CHAPTER 2 ART =======================
function tidecrab() {
  return monsterCanvas(400, 300, (ctx) => {
    ctx.translate(200, 280);
    // legs
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = s * (40 + i * 26); ctx.strokeStyle = OL; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x * 0.6, -60); ctx.quadraticCurveTo(x * 1.2, -70, x * 1.25, -4); ctx.stroke(); ctx.strokeStyle = '#b8442e'; ctx.lineWidth = 6; ctx.stroke(); }
    // shell
    part(ctx, k => { k.moveTo(-120, -60); k.bezierCurveTo(-130, -150, 130, -150, 120, -60); k.quadraticCurveTo(0, -30, -120, -60); }, '#d8583a', { x0: -120, x1: 120, y0: -150, y1: -40 });
    ctx.fillStyle = 'rgba(255,220,180,0.35)'; ctx.beginPath(); ctx.ellipse(-40, -118, 46, 14, -0.2, 0, TAU); ctx.fill();
    // barnacles and seaweed on the shell
    [[-70, -100], [-20, -126], [40, -120], [80, -96]].forEach(([x, y], i) => part(ctx, k => k.ellipse(x, y, 10 - i % 2 * 3, 7, 0, 0, TAU), '#e8dcc0', { lw: 2.5, flat: true }));
    part(ctx, k => { k.moveTo(56, -128); k.quadraticCurveTo(70, -160, 60, -176); k.quadraticCurveTo(80, -150, 70, -124); }, '#3a9a5a', { lw: 2 });
    // claws
    const claw = (s, big) => {
      ctx.save(); ctx.scale(s, 1);
      limb(ctx, [[90, -80], [140, -110], [150, -150]], '#c84a32', 18);
      part(ctx, k => { k.moveTo(130, -150); k.bezierCurveTo(110, -220, 200, -240, 210, -170); k.lineTo(170, -168); k.quadraticCurveTo(160, -150, 130, -150); }, '#e0643e', { x0: 110, x1: 210 });
      part(ctx, k => { k.moveTo(170, -166); k.quadraticCurveTo(206, -160, 214, -128); k.quadraticCurveTo(184, -136, 162, -150); }, '#c84a32', { x0: 160, x1: 214 });
      ctx.restore();
    };
    claw(-1); claw(1);
    // eye stalks
    for (const [x, r] of [[24, 14], [62, 12]]) { limb(ctx, [[x, -110], [x + 4, -150]], '#c84a32', 8); cuteEye(ctx, x + 4, -160, r, '#1a1030'); }
    ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(30, -76); ctx.quadraticCurveTo(46, -66, 62, -76); ctx.stroke();
  });
}
function seawisp() {
  return monsterCanvas(300, 340, (ctx) => {
    ctx.translate(150, 190);
    blob(ctx, 0, -20, 150, '#4ae0ff', 0.55);
    // tendrils
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const x = -60 + i * 20; ctx.strokeStyle = rgba(i % 2 ? '#9af0ff' : '#6ab8ff', 0.85); ctx.lineWidth = 7 - Math.abs(i - 3); ctx.beginPath(); ctx.moveTo(x, 20); ctx.bezierCurveTo(x - 20, 60, x + 24, 100, x - 6 + Math.sin(i) * 14, 140); ctx.stroke(); }
    // bell
    ctx.save(); ctx.globalAlpha = 0.92;
    part(ctx, k => { k.moveTo(-90, 20); k.bezierCurveTo(-110, -120, 110, -120, 90, 20); k.quadraticCurveTo(60, 36, 30, 22); k.quadraticCurveTo(0, 38, -30, 22); k.quadraticCurveTo(-60, 36, -90, 20); }, '#5ac8f0', { x0: -90, x1: 90, olc: '#1a3a5a' });
    ctx.restore();
    ctx.fillStyle = 'rgba(230,252,255,0.55)'; ctx.beginPath(); ctx.ellipse(-34, -56, 26, 14, -0.5, 0, TAU); ctx.fill();
    blob(ctx, 0, -20, 50, '#ffffff', 0.7);
    cuteEye(ctx, -18, -24, 12, '#0a2a50', '#bff8ff'); cuteEye(ctx, 22, -22, 11, '#0a2a50', '#bff8ff');
    ctx.strokeStyle = '#0a2a50'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(4, -2, 9, 0.2, Math.PI - 0.2); ctx.stroke();
  });
}
function barnacle() {
  return monsterCanvas(400, 380, (ctx) => {
    ctx.translate(190, 370);
    part(ctx, k => k.ellipse(-50, -14, 40, 18, 0, 0, TAU), '#4a4a58');
    part(ctx, k => k.ellipse(50, -14, 40, 18, 0, 0, TAU), '#3a3a48');
    limb(ctx, [[-44, -40], [-50, -20]], '#5a5a6a', 34); limb(ctx, [[44, -40], [50, -20]], '#4a4a5a', 34);
    // body: a boulder covered in barnacles
    part(ctx, k => { k.moveTo(-120, -60); k.bezierCurveTo(-150, -230, 130, -280, 130, -120); k.quadraticCurveTo(120, -40, -120, -60); }, '#5e6070', { x0: -140, x1: 130 });
    const r = rng(7);
    for (let i = 0; i < 16; i++) { const x = -100 + r() * 200, y = -230 + r() * 150, s = 7 + r() * 9; if (x > 0 && x < 105 && y > -200 && y < -130) continue; part(ctx, k => { k.moveTo(x - s, y + s * 0.6); k.lineTo(x - s * 0.5, y - s); k.lineTo(x + s * 0.5, y - s); k.lineTo(x + s, y + s * 0.6); k.closePath(); }, '#e8dcc0', { lw: 2, flat: true }); ctx.fillStyle = '#4a3a3a'; ctx.beginPath(); ctx.ellipse(x, y - s * 0.7, s * 0.35, s * 0.2, 0, 0, TAU); ctx.fill(); }
    part(ctx, k => { k.moveTo(-30, -250); k.quadraticCurveTo(-50, -300, -24, -320); k.quadraticCurveTo(-10, -290, -14, -250); }, '#3a8a5a', { lw: 2 });
    // arms with huge encrusted fists
    limb(ctx, [[-100, -170], [-150, -130], [-150, -80]], '#5a5c6c', 30);
    part(ctx, k => k.ellipse(-156, -64, 42, 36, 0, 0, TAU), '#6a6c7c', { x0: -200, x1: -110 });
    limb(ctx, [[100, -170], [160, -150], [180, -110]], '#5a5c6c', 30);
    part(ctx, k => k.ellipse(186, -92, 46, 40, 0, 0, TAU), '#6a6c7c', { x0: 140, x1: 230 });
    for (const [x, y] of [[-170, -80], [-140, -50], [176, -110], [200, -76]]) part(ctx, k => k.ellipse(x, y, 8, 6, 0, 0, TAU), '#e8dcc0', { lw: 2, flat: true });
    cuteEye(ctx, 30, -160, 14, '#2a1a00', '#ffd23a'); cuteEye(ctx, 74, -156, 12, '#2a1a00', '#ffd23a');
    ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(20, -190); ctx.lineTo(48, -180); ctx.moveTo(84, -182); ctx.lineTo(64, -174); ctx.stroke();
  });
}
function sireneel() {
  return monsterCanvas(380, 420, (ctx) => {
    ctx.translate(170, 410);
    // coiled tail in the water
    part(ctx, k => k.ellipse(0, -20, 130, 30, 0, 0, TAU), '#3a4ab8', { x0: -130, x1: 130 });
    ctx.lineCap = 'round';
    const body = [[-60, -30], [-120, -150], [40, -200], [60, -290]];
    const path = w => { ctx.beginPath(); ctx.moveTo(body[0][0], body[0][1]); ctx.bezierCurveTo(body[1][0], body[1][1], body[2][0], body[2][1], body[3][0], body[3][1]); ctx.lineWidth = w; };
    path(52); ctx.strokeStyle = OL; ctx.stroke();
    path(44); ctx.strokeStyle = lgrad(ctx, -120, 0, 60, 0, [[0, '#7a6ae8'], [1, '#2a3a98']]); ctx.stroke();
    path(14); ctx.strokeStyle = rgba('#d8c8ff', 0.6); ctx.stroke();
    // dorsal fin crest like flowing hair
    part(ctx, k => { k.moveTo(30, -300); k.bezierCurveTo(-30, -330, -90, -260, -80, -190); k.quadraticCurveTo(-40, -240, 10, -250); k.closePath(); }, '#c060e0', { x0: -90, x1: 30 });
    // head
    part(ctx, k => k.ellipse(84, -312, 56, 40, -0.25, 0, TAU), '#5a5ad8', { x0: 30, x1: 140 });
    part(ctx, k => { k.moveTo(124, -300); k.quadraticCurveTo(160, -296, 150, -276); k.quadraticCurveTo(130, -282, 112, -284); }, '#3a3aa8');
    part(ctx, k => poly(k, [[50, -340], [36, -380], [74, -346]]), '#c060e0');
    cuteEye(ctx, 92, -326, 12, '#200040', '#ff8af0');
    ctx.fillStyle = '#20103a'; ctx.beginPath(); ctx.ellipse(132, -292, 14, 9, 0.2, 0, TAU); ctx.fill();
    // music notes of the hymn
    ctx.fillStyle = rgba('#ffb8ff', 0.85); for (const [x, y] of [[170, -340], [200, -300], [184, -380]]) { ctx.beginPath(); ctx.ellipse(x, y, 7, 5, -0.4, 0, TAU); ctx.fill(); ctx.fillRect(x + 5, y - 22, 2.5, 22); }
  });
}
function warden() {
  return monsterCanvas(620, 620, (ctx) => {
    ctx.translate(300, 600);
    blob(ctx, 0, -280, 300, '#1a6aff', 0.4);
    // dark crystal it is coiled around
    crystalShape(ctx, -40, -40, 300, 120, '#3a2a8a', -0.05, true);
    crystalShape(ctx, 40, -50, 200, 80, '#5a3ab0', 0.15, true);
    // serpent coils
    ctx.lineCap = 'round';
    const coil = (pts, w, c1, c2) => {
      const p = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); };
      p(); ctx.lineWidth = w + 9; ctx.strokeStyle = OL; ctx.stroke();
      p(); ctx.lineWidth = w; ctx.strokeStyle = lgrad(ctx, -200, 0, 200, 0, [[0, c1], [1, c2]]); ctx.stroke();
      p(); ctx.lineWidth = w * 0.22; ctx.strokeStyle = rgba('#bff4ff', 0.45); ctx.stroke();
    };
    coil([[-240, -30], [-260, -160], [200, -120], [180, -230]], 70, '#2a8ab0', '#0a3a6a');
    coil([[180, -230], [160, -330], [-220, -300], [-170, -400]], 62, '#2a9ac0', '#0a4a7a');
    // sea-glass plates along the coils
    const r = rng(9);
    for (let i = 0; i < 12; i++) { const t = i / 11, x = -200 + t * 380 + (r() - 0.5) * 30, y = -90 - Math.sin(t * Math.PI) * 60 - (i % 2) * 150; crystalShape(ctx, x, y, 34 + r() * 22, 16, i % 3 ? '#7fe8ff' : '#b8ffe0', (r() - 0.5) * 0.8, false); }
    // neck and head with a coral crown
    limb(ctx, [[-170, -400], [-130, -470], [-60, -480]], '#2a8ab0', 54);
    part(ctx, k => { k.moveTo(-90, -520); k.bezierCurveTo(-40, -560, 80, -540, 110, -490); k.quadraticCurveTo(60, -450, -70, -450); k.closePath(); }, '#2a9ac0', { x0: -90, x1: 110, y0: -560, y1: -450 });
    part(ctx, k => { k.moveTo(40, -470); k.quadraticCurveTo(100, -470, 130, -450); k.quadraticCurveTo(80, -430, 20, -446); }, '#0a4a7a');
    for (let i = 0; i < 5; i++) part(ctx, k => poly(k, [[-70 + i * 30, -526 + Math.abs(i - 2) * 6], [-62 + i * 30, -580 + Math.abs(i - 2) * 14], [-50 + i * 30, -524]]), '#ff7a6a', { lw: 2.5 });
    ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ctx.beginPath(); poly(ctx, [[30 + i * 15, -462], [38 + i * 15, -462], [34 + i * 15, -448]]); ctx.fill(); }
    cuteEye(ctx, 30, -500, 15, '#000', '#3affff'); cuteEye(ctx, 70, -494, 12, '#000', '#3affff');
    // kelp hanging from the coils
    for (const [x, y] of [[-200, -80], [120, -160], [-120, -330]]) part(ctx, k => { k.moveTo(x, y); k.quadraticCurveTo(x - 18, y + 50, x + 6, y + 90); k.quadraticCurveTo(x + 8, y + 40, x + 12, y); }, '#2a7a4a', { lw: 2 });
  });
}
function marina() {
  return monsterCanvas(560, 520, (ctx) => {
    ctx.translate(280, 470);
    blob(ctx, 0, -220, 260, '#4ab8ff', 0.6);
    ctx.lineCap = 'round';
    // flowing water body
    const p = () => { ctx.beginPath(); ctx.moveTo(-220, -10); ctx.bezierCurveTo(-60, -40, -260, -260, -40, -300); ctx.bezierCurveTo(100, -320, 60, -380, 120, -400); };
    p(); ctx.lineWidth = 66; ctx.strokeStyle = rgba('#0a3a6a', 0.9); ctx.stroke();
    p(); ctx.lineWidth = 56; ctx.strokeStyle = lgrad(ctx, -220, 0, 120, 0, [[0, '#3aa8e8'], [1, '#8fe8ff']]); ctx.stroke();
    p(); ctx.lineWidth = 16; ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.stroke();
    // fins
    for (const [x, y, a] of [[-150, -110, -0.6], [-110, -250, 0.4], [-10, -300, -0.2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); part(ctx, k => { k.moveTo(0, 0); k.bezierCurveTo(-40, -60, -100, -40, -110, -10); k.quadraticCurveTo(-50, -10, 0, 20); }, '#9af0ff', { x0: -110, x1: 0, olc: '#0a3a6a', lw: 2.5 }); ctx.restore(); }
    // head
    part(ctx, k => { k.moveTo(90, -420); k.bezierCurveTo(130, -470, 220, -450, 230, -410); k.quadraticCurveTo(190, -380, 110, -380); k.closePath(); }, '#6ad0ff', { x0: 90, x1: 230, olc: '#0a3a6a' });
    part(ctx, k => { k.moveTo(100, -430); k.bezierCurveTo(40, -500, 0, -470, -10, -440); k.quadraticCurveTo(40, -450, 96, -410); }, '#bff8ff', { olc: '#0a3a6a', lw: 2.5 });
    blob(ctx, 150, -436, 26, '#ffffff', 0.9);
    part(ctx, k => k.arc(150, -440, 8, 0, TAU), '#f8f0ff', { flat: true, lw: 2, olc: '#0a3a6a' });
    cuteEye(ctx, 186, -420, 10, '#00204a', '#bff8ff');
    // droplets
    for (let i = 0; i < 18; i++) { const r = rng(i + 3)(), x = -240 + i * 28, y = -40 - r * 380; ctx.fillStyle = rgba('#dffaff', 0.8); ctx.beginPath(); ctx.ellipse(x, y, 4, 6, 0, 0, TAU); ctx.fill(); }
  });
}
function bgCoast() {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(71);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#3a7ad8'], [0.38, '#9ad0f4'], [0.5, '#e8f4f0'], [1, '#e8d4a0']]); ctx.fillRect(0, 0, W, H);
  blob(ctx, 980, 110, 240, '#fff8d8', 0.8);
  for (let i = 0; i < 8; i++) { const x = r() * W, y = 50 + r() * 180, w = 90 + r() * 150; for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.beginPath(); ctx.ellipse(x + (k - 2) * w * 0.25, y + Math.sin(k) * 8, w * 0.32, w * 0.15, 0, 0, TAU); ctx.fill(); } }
  // sea with the Spire on the horizon
  ctx.fillStyle = lgrad(ctx, 0, 330, 0, 470, [[0, '#2a6ab8'], [1, '#4ab0d8']]); ctx.fillRect(0, 330, W, 140);
  ctx.fillStyle = '#4a5a6a'; ctx.beginPath(); ctx.moveTo(180, 334); ctx.lineTo(196, 230); ctx.lineTo(214, 230); ctx.lineTo(230, 334); ctx.fill();
  ctx.fillStyle = '#5a3a6a'; ctx.fillRect(194, 214, 22, 18);
  for (let i = 0; i < 70; i++) { ctx.fillStyle = rgba('#ffffff', 0.25 + r() * 0.4); ctx.fillRect(r() * W, 340 + r() * 125, 14 + r() * 40, 2); }
  // surf line and sand
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(0, 470); for (let x = 0; x <= W; x += 40) ctx.quadraticCurveTo(x + 20, 462 + Math.sin(x) * 6, x + 40, 470); ctx.lineTo(W, 486); ctx.lineTo(0, 486); ctx.fill();
  ctx.fillStyle = lgrad(ctx, 0, 480, 0, H, [[0, '#e8d4a0'], [1, '#c8a46a']]); ctx.fillRect(0, 482, W, H);
  pebbles(ctx, r, 0, 500, W, H, 160, '#b8946a');
  for (let i = 0; i < 14; i++) { const x = r() * W, y = 520 + r() * 180; ctx.fillStyle = ['#f8e8e0', '#ffb0a0', '#f0d8a0'][i % 3]; ctx.beginPath(); ctx.ellipse(x, y, 6, 4, r(), 0, TAU); ctx.fill(); }
  rockMass(ctx, r, [[0, 520], [60, 440], [150, 450], [210, 520]], '#6a6a72');
  rockMass(ctx, r, [[1110, 520], [1170, 430], [1260, 440], [1290, 520]], '#5a5a62');
  vignette(ctx, 0.35);
  return c;
}
function bgSpire(top) {
  const c = mk(W, H), ctx = c.getContext('2d'), r = rng(top ? 93 : 83);
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, top ? [[0, '#0a0a26'], [0.5, '#1a1a4a'], [1, '#0a1026']] : [[0, '#081620'], [0.5, '#123a4a'], [1, '#06121a']]); ctx.fillRect(0, 0, W, H);
  if (top) {
    starField(ctx, r, 160, 360, 0.9);
    blob(ctx, 640, 230, 260, '#7a5aff', 0.7);
    crystalShape(ctx, 640, 420, 280, 110, '#6a4ad8', 0, true);
    crystalShape(ctx, 560, 420, 150, 60, '#4a8aff', -0.25, true); crystalShape(ctx, 720, 420, 170, 64, '#4a8aff', 0.25, true);
  }
  // arches and pillars of sea stone
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 232;
    ctx.fillStyle = lgrad(ctx, x - 30, 0, x + 30, 0, [[0, '#3a5a68'], [1, '#162a34']]);
    ctx.fillRect(x - 28, top ? 120 : 40, 56, 400);
    ctx.fillStyle = '#2a7a5a'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x - 20 + k * 13, 440 - (k % 2) * 30, 6, 22, 0, 0, TAU); ctx.fill(); }
  }
  if (!top) for (let i = 0; i < 5; i++) { const x = 176 + i * 232; ctx.strokeStyle = '#1e3a46'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(x, 200, 90, Math.PI, 0); ctx.stroke(); }
  lightRays(ctx, top ? 640 : 900, 0, Math.PI / 2 + 0.25, 7, 600, top ? '#8a7aff' : '#8fe8ff', 0.08);
  // floor of shallow water
  ctx.fillStyle = lgrad(ctx, 0, 450, 0, H, [[0, '#1a5a6a'], [1, '#06202a']]); ctx.fillRect(0, 452, W, H);
  for (let i = 0; i < 90; i++) { ctx.fillStyle = rgba(top ? '#b8a8ff' : '#9af0ff', 0.12 + r() * 0.3); ctx.fillRect(r() * W, 460 + r() * 250, 16 + r() * 60, 2); }
  for (let i = 0; i < 12; i++) crystalShape(ctx, r() * W, 520 + r() * 190, 18 + r() * 26, 10, r() < 0.5 ? '#7fe8ff' : '#b8ffe0', (r() - 0.5) * 0.6, true);
  vignette(ctx, 0.65);
  return c;
}

const PROC = {
  bg_title: bgTitle, bg_village: bgVillage, bg_plains: bgPlains, bg_forest: bgForest, bg_cave_gate: bgCaveGate, bg_cave_depths: bgCaveDepths, bg_boss_hall: bgBossHall,
  hero_kael: () => figure({ skin: '#f3cba8', hair: '#2b3150', hairStyle: 'spiky', eye: '#3b7bd8', top: '#2a3d7c', coat: '#263872', sleeve: '#2a3d7c', trim: '#c9d6ee', bottom: '#4b4f5e', boots: '#5a3824', fur: '#e8e4dc', scarf: '#c0303e', weapon: 'sword', cuff: '#c9d6ee' }),
  hero_lyra: () => figure({ skin: '#f6d6bd', hair: '#c8c2e8', hairStyle: 'long', eye: '#8a4ad8', top: '#2e8a8a', sleeve: '#e8f2f2', skirt: '#2a7a80', trim: '#ecd07a', bottom: '#e8e2d8', boots: '#3a4a6a', vest: '#f2f6f8', weapon: 'staff', circlet: true, smile: true, build: 0.9 }),
  hero_bram: () => figure({ skin: '#e0a882', hair: '#c45a24', hairStyle: 'short', beard: '#b04e1e', eye: '#c8842a', top: '#efe2c4', vest: '#3f6a3a', sleeve: '#efe2c4', bottom: '#6a4a32', boots: '#3a2a20', weapon: 'gauntlets', build: 1.2, brow: 3 }),
  npc_elder: () => figure({ skin: '#e8c4a4', hair: '#f2f2f0', hairStyle: 'elder', beard: '#f4f4f2', eye: '#4a6a8a', top: '#5a3e6e', robe: '#5a3e6e', sleeve: '#5a3e6e', trim: '#d8b25a', weapon: 'elderstaff', boots: '#3a2a2a' }),
  npc_pip: () => figure({ scale: 0.68, headScale: 1.25, skin: '#f5cfae', hair: '#7a4a2a', hairStyle: 'short', eye: '#3a8a4a', top: '#d84a3a', sleeve: '#d84a3a', bottom: '#3a5a8a', boots: '#5a3a26', cap: '#f2c23a', smile: true }),
  npc_tobin: () => figure({ skin: '#e2b896', hair: '#c8c8c8', hairStyle: 'short', beard: '#d8d8d8', eye: '#3a6a8a', top: '#3a5a8a', vest: '#5a7aa8', sleeve: '#d8ccb0', bottom: '#5a4a3a', boots: '#3a2a20', weapon: 'rod', hat: '#d8b866', build: 1.05 }),
  npc_mira: () => figure({ skin: '#e8b48a', hair: '#3a2230', hairStyle: 'long', eye: '#7a3a6a', top: '#c8407a', sleeve: '#c8407a', skirt: '#2a8a8a', trim: '#ffd86a', bottom: '#4a3a3a', boots: '#3a2a20', apron: '#f2e6c8', smile: true, build: 0.95, hat: null, scarf: '#ffb43a' }),
  npc_hilda: () => figure({ skin: '#eab896', hair: '#8a3a22', hairStyle: 'braid', eye: '#5a8a3a', top: '#c8b8a0', sleeve: '#c8b8a0', apron: '#6a4630', bottom: '#4a3a3a', boots: '#2a2020', weapon: 'hammer', build: 1.05, smile: true }),
  enemy_mossblob: mossblob, enemy_gloombat: gloombat, enemy_frostimp: frostimp, enemy_shardbeetle: shardbeetle, boss_colossus: colossus,
  guardian_pyra: pyra, guardian_glacia: glacia, guardian_voltan: voltan,
  enemy_tidecrab: tidecrab, enemy_seawisp: seawisp, enemy_barnacle: barnacle, enemy_sireneel: sireneel, boss_warden: warden, guardian_marina: marina,
  bg_coast: bgCoast, bg_spire: () => bgSpire(false), bg_spire_top: () => bgSpire(true),
};
