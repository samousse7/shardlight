'use strict';
// ============================================================
//  SHARDLIGHT engine core: canvas, input, timing, tweens,
//  particles, floating text, UI widgets
// ============================================================
const W = 1280, H = 720, TAU = Math.PI * 2;
const FONT = '"Avenir Next","Segoe UI","Helvetica Neue",system-ui,sans-serif';
const SERIF = '"Palatino","Palatino Linotype","Book Antiqua",Georgia,serif';

const G = {
  canvas: null, ctx: null, scale: 1, ox: 0, oy: 0, dpr: 1,
  t: 0, dt: 0, tap: null, taps: [], down: false, pointer: { x: -99, y: -99 },
  keys: {}, pressed: {}, scene: null, overlay: null,
  fade: { a: 0, color: '#000' }, shakeAmt: 0, flashA: 0, flashColor: '#fff',
  frame: 0,
};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

const Ease = {
  linear: t => t,
  inQuad: t => t * t,
  outQuad: t => 1 - (1 - t) * (1 - t),
  inCubic: t => t * t * t,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1,
};

// ---------- colour helpers ----------
function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
function shade(hex, amt) { // amt -1..1
  const [r, g, b] = hexToRgb(hex);
  const f = v => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return '#' + [f(r), f(g), f(b)].map(v => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('');
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
}
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

// ---------- canvas + input ----------
function initCanvas() {
  G.canvas = document.getElementById('game');
  G.ctx = G.canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  const c = G.canvas;
  c.addEventListener('pointerdown', e => {
    const p = toLogical(e); G.taps.push(p); G.down = true; G.pointer = p;
    if (typeof Sound !== 'undefined') Sound.unlock();
    e.preventDefault();
  }, { passive: false });
  c.addEventListener('pointermove', e => { G.pointer = toLogical(e); });
  window.addEventListener('pointerup', () => { G.down = false; });
  window.addEventListener('pointercancel', () => { G.down = false; });
  c.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!G.keys[k]) G.pressed[k] = true;
    G.keys[k] = true;
    if (typeof Sound !== 'undefined') Sound.unlock();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; G.keys[k] = false; });
  window.addEventListener('blur', () => { G.keys = {}; });
}
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  G.dpr = Math.min(window.devicePixelRatio || 1, 2);
  G.canvas.width = Math.round(vw * G.dpr);
  G.canvas.height = Math.round(vh * G.dpr);
  G.canvas.style.width = vw + 'px';
  G.canvas.style.height = vh + 'px';
  G.scale = Math.min(vw / W, vh / H);
  G.ox = (vw - W * G.scale) / 2;
  G.oy = (vh - H * G.scale) / 2;
}
function toLogical(e) {
  const r = G.canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left - G.ox) / G.scale, y: (e.clientY - r.top - G.oy) / G.scale };
}

// ---------- timers & tweens (game time) ----------
const Timers = {
  list: [],
  update(dt) {
    if (!this.list.length) return;
    const done = [];
    for (const t of this.list) { t.left -= dt; if (t.left <= 0) done.push(t); }
    if (done.length) { this.list = this.list.filter(t => t.left > 0); done.forEach(t => t.res()); }
  },
};
function wait(s) { return new Promise(res => Timers.list.push({ left: s, res })); }

const Tweens = {
  list: [],
  update(dt) {
    if (!this.list.length) return;
    const done = [];
    for (const tw of this.list) {
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.dur), e = tw.ease(p);
      for (const k in tw.to) tw.obj[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      if (p >= 1) done.push(tw);
    }
    if (done.length) { this.list = this.list.filter(t => !done.includes(t)); done.forEach(t => t.res()); }
  },
};
function tween(obj, to, dur, ease = Ease.outCubic) {
  return new Promise(res => {
    const from = {};
    for (const k in to) from[k] = obj[k] || 0;
    Tweens.list.push({ obj, from, to, dur: Math.max(0.0001, dur), t: 0, ease, res });
  });
}

// ---------- screen effects ----------
function shake(a) { G.shakeAmt = Math.max(G.shakeAmt, a); }
function flash(color = '#fff', a = 0.8) { G.flashColor = color; G.flashA = Math.max(G.flashA, a); }
async function fadeOut(dur = 0.35, color = '#000') { G.fade.color = color; await tween(G.fade, { a: 1 }, dur, Ease.linear); }
async function fadeIn(dur = 0.35) { await tween(G.fade, { a: 0 }, dur, Ease.linear); }

function snapshot() {
  const c = mk(W, H);
  c.getContext('2d').drawImage(G.canvas, G.ox * G.dpr, G.oy * G.dpr, W * G.scale * G.dpr, H * G.scale * G.dpr, 0, 0, W, H);
  return c;
}

// Final-Fantasy style "shatter swirl" before battle
function battleSwirl() {
  return new Promise(res => {
    const shot = snapshot();
    const o = { t: 0 };
    G.overlay = {
      update(dt) { o.t += dt; if (o.t >= 0.95) { G.overlay = null; res(); } },
      draw(ctx) {
        const p = o.t / 0.95;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        for (let i = 4; i >= 0; i--) {
          const q = clamp(p - i * 0.06, 0, 1);
          ctx.save();
          ctx.globalAlpha = (1 - i * 0.18) * (1 - Math.max(0, p - 0.75) * 4);
          ctx.translate(W / 2, H / 2);
          ctx.rotate(q * q * 2.6);
          const s = 1 + q * q * 2.4;
          ctx.scale(s, s);
          ctx.drawImage(shot, -W / 2, -H / 2);
          ctx.restore();
        }
        ctx.fillStyle = `rgba(255,255,255,${clamp((p - 0.55) * 2.2, 0, 1)})`;
        ctx.fillRect(0, 0, W, H);
      },
    };
  });
}

// ---------- glow sprite cache ----------
const GlowCache = {};
function glowSprite(color) {
  if (GlowCache[color]) return GlowCache[color];
  const c = mk(64, 64), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, rgba(color, 1));
  g.addColorStop(0.5, rgba(color, 0.3));
  g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  GlowCache[color] = c;
  return c;
}
function drawGlow(ctx, x, y, r, color, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2); ctx.restore();
}

// ---------- particles ----------
class PSystem {
  constructor() { this.p = []; }
  emit(o) {
    const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 1, size: 10, color: '#ffffff', type: 'glow', g: 0, drag: 0, rot: 0, vr: 0, grow: 0, alpha: 1, add: true, r0: 0, r1: 60 }, o);
    p.max = p.life; this.p.push(p); return p;
  }
  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.angle !== undefined ? o.angle + rand(-(o.spread || 0.5), o.spread || 0.5) : rand(0, TAU);
      const s = rand(o.speedMin || 40, o.speed || 220);
      this.emit(Object.assign({}, o, { x: x + rand(-(o.jitter || 0), o.jitter || 0), y: y + rand(-(o.jitter || 0), o.jitter || 0), vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand((o.life || 0.8) * 0.55, o.life || 0.8), rot: rand(0, TAU), vr: rand(-6, 6) }));
    }
  }
  ring(x, y, color, r1 = 120, life = 0.5, width = 6) { this.emit({ x, y, type: 'ring', color, r0: 4, r1, life, size: width }); }
  update(dt) {
    for (const p of this.p) {
      p.life -= dt; p.vy += p.g * dt;
      if (p.drag) { const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.size += p.grow * dt;
    }
    this.p = this.p.filter(p => p.life > 0 && p.size > 0);
  }
  draw(ctx) {
    for (const p of this.p) {
      const k = p.life / p.max;
      ctx.globalAlpha = p.alpha * Math.min(1, k * 2.2);
      ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      if (p.type === 'glow') {
        const s = p.size; ctx.drawImage(glowSprite(p.color), p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.type === 'spark') {
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.35; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke();
      } else if (p.type === 'shard') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        const s = p.size; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.4, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.4, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      } else if (p.type === 'ring') {
        const r = lerp(p.r0, p.r1, Ease.outCubic(1 - k));
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size * k + 1;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (p.flat || 1), 0, 0, TAU); ctx.stroke();
      } else if (p.type === 'star') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        const s = p.size; ctx.beginPath();
        for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.28 : s; const a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------- floating text ----------
class Floaters {
  constructor() { this.list = []; }
  add(text, x, y, o = {}) {
    this.list.push(Object.assign({ text, x, y, vy: -60, life: 1.1, max: 1.1, color: '#ffffff', size: 40, stroke: '#1a1030', t: 0, font: FONT, weight: 800 }, o));
  }
  update(dt) { for (const f of this.list) { f.t += dt; f.life -= dt; f.y += f.vy * dt; f.vy *= (1 - 2.2 * dt); } this.list = this.list.filter(f => f.life > 0); }
  draw(ctx) {
    for (const f of this.list) {
      const pop = f.t < 0.18 ? Ease.outBack(f.t / 0.18) : 1;
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(pop, pop);
      ctx.globalAlpha = Math.min(1, f.life * 3);
      ctx.font = `${f.weight} ${f.size}px ${f.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, f.size * 0.16); ctx.strokeStyle = f.stroke; ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color; ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }
}

// ---------- UI widgets (immediate mode, tap is consumed) ----------
const UI = {
  pressFx: [],
  hit(x, y, w, h) {
    const t = G.tap;
    if (t && t.x >= x && t.x <= x + w && t.y >= y && t.y <= y + h) { G.tap = null; return true; }
    return false;
  },
  rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  },
  panel(ctx, x, y, w, h, o = {}) {
    // every panel is parchment now; small panels get a thinner frame and no studs
    const small = Math.min(w, h) < 90;
    UI.parchment(ctx, x, y, w, h, { r: o.r ?? 14, frame: small ? 7 : 12, studs: !small, rule: !small });
  },
  // ---- tribal ornaments for the big menu frame (drawn; replaced by Gemini art in assets/ui/ when present)
  ORN: { dark: '#4a2e14', mid: '#7a5228', gold: '#f0d080' },
  _blade(ctx, p0, c, p2, wmax, side = 1, steps = 26) {
    // a tapered, slightly curved blade from p0 to p2 (pointed at both ends, fattest near p0)
    const L = [], R = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1];
      const dx = 2 * u * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]), dy = 2 * u * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]), l = Math.hypot(dx, dy) || 1;
      const w = wmax * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.06)), 0.7) * (1 - t * 0.6) / 2;
      L.push([x - dy / l * w * side, y + dx / l * w * side]); R.push([x + dy / l * w * 0.35 * side, y - dx / l * w * 0.35 * side]);
    }
    ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); L.forEach(q => ctx.lineTo(q[0], q[1])); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
  },
  _koru(ctx, cx, cy, r0, a0, turns, w0) {
    // a tapered spiral (koru) winding inwards
    const L = [], R = [], steps = 56, a1 = a0 + turns * TAU;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, r = r0 * (1 - 0.82 * t), a = a0 + (a1 - a0) * t, w = (w0 * (1 - t) + 1.2) / 2;
      L.push([cx + Math.cos(a) * (r + w), cy + Math.sin(a) * (r + w)]); R.push([cx + Math.cos(a) * (r - w), cy + Math.sin(a) * (r - w)]);
    }
    ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); L.forEach(q => ctx.lineTo(q[0], q[1])); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
  },
  _ornFill(ctx, strong = true) {
    // gilded metal with a dark outline, readable on the frame and on the dark background
    ctx.fillStyle = UI._goldGrad || (UI._goldGrad = (() => { const g = ctx.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.45, '#e2b85a'); g.addColorStop(1, '#9a6a24'); return g; })());
    ctx.fill(); ctx.lineWidth = strong ? 1.6 : 1.2; ctx.strokeStyle = '#3a220c'; ctx.stroke();
  },
  // corner piece in local space: the corner is at (0,0), the frame runs along +x and +y
  ornCorner(ctx) {
    UI._blade(ctx, [28, -2], [64, -20], [130, -15], 8, 1); UI._ornFill(ctx, false);
    UI._blade(ctx, [-2, 28], [-20, 64], [-15, 130], 8, -1); UI._ornFill(ctx, false);
    UI._blade(ctx, [28, 6], [80, -4], [176, 6], 12, 1); UI._ornFill(ctx);
    UI._blade(ctx, [6, 28], [-4, 80], [6, 176], 12, -1); UI._ornFill(ctx);
    UI._koru(ctx, 14, 14, 19, Math.PI * 1.25, 1.55, 9); UI._ornFill(ctx);
    for (const [x, y, r] of [[50, 16, 3.2], [64, 15, 2.6], [77, 14, 2.1], [16, 50, 3.2], [15, 64, 2.6], [14, 77, 2.1]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); UI._ornFill(ctx, false); }
    // little crystal in the eye of the spiral
    ctx.beginPath(); ctx.moveTo(14, 5); ctx.lineTo(21, 14); ctx.lineTo(14, 23); ctx.lineTo(7, 14); ctx.closePath();
    ctx.fillStyle = lgrad(ctx, 14, 5, 14, 23, [[0, '#e0fbff'], [0.5, '#8fe8ff'], [1, '#8a6ae0']]); ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#3a220c'; ctx.stroke();
  },
  ornCrest(ctx, cx, cy, big) {
    const k = big ? 1 : 0.72;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.scale(sx, 1);
      UI._blade(ctx, [34, 4], [76, 16], [124, 8], 7, -1); UI._ornFill(ctx, false);
      UI._blade(ctx, [34, -4], [84, -16], [150, -3], 10, 1); UI._ornFill(ctx);
      UI._koru(ctx, 26, 0, 12, Math.PI * 0.9, 1.4, 6.5); UI._ornFill(ctx);
      for (const [x, y, r] of [[160, -3, 2.8], [171, -3, 2.2], [181, -3, 1.7]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); UI._ornFill(ctx, false); }
      ctx.restore();
    }
    if (big) { ctx.globalAlpha = 0.5 + 0.2 * Math.sin(G.t * 2.4); drawGlow(ctx, 0, 0, 34, '#9ae8ff', 0.7); ctx.globalAlpha = 1; }
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(11, -2); ctx.lineTo(0, 17); ctx.lineTo(-11, -2); ctx.closePath();
    ctx.fillStyle = lgrad(ctx, 0, -19, 0, 17, [[0, '#e0fbff'], [0.5, '#8fe8ff'], [1, '#9a6ae8']]); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#3a220c'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(0, 17); ctx.moveTo(-11, -2); ctx.lineTo(11, -2); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke();
    ctx.restore();
  },
  // shark-tooth band printed on the frame between a and b (horizontal when vertical=false)
  ornTeeth(ctx, a, b, at, vertical) {
    const st = typeof Art !== 'undefined' && Art.ui && Art.ui.strip;
    if (st) {
      // Gemini strip, tiled along the frame band
      const hh = 16, k = hh / st.height, tw = st.width * k;
      ctx.save(); if (vertical) { ctx.translate(at, 0); ctx.rotate(Math.PI / 2); ctx.translate(0, 0); }
      const yy = vertical ? -hh / 2 : at - hh / 2;
      ctx.beginPath(); ctx.rect(a, yy, b - a, hh); ctx.clip();
      for (let p = a; p < b; p += tw) ctx.drawImage(st, p, yy, tw, hh);
      ctx.restore(); return;
    }
    const step = 12, h = 7;
    ctx.beginPath();
    for (let p = a; p + step <= b; p += step) {
      if (vertical) { ctx.moveTo(at - h / 2, p); ctx.lineTo(at + h / 2, p + step / 2); ctx.lineTo(at - h / 2, p + step); }
      else { ctx.moveTo(p, at + h / 2); ctx.lineTo(p + step / 2, at - h / 2); ctx.lineTo(p + step, at + h / 2); }
    }
    ctx.fillStyle = rgba('#3a220c', 0.55); ctx.fill();
  },
  ornate(ctx, x, y, w, h) {
    const img = typeof Art !== 'undefined' && Art.ui;
    ctx.save();
    const b = 12, mid = b / 2;
    // printed teeth on the frame band, leaving room for corners and crests
    const gem = img && img.corner, e = gem ? 110 : 160, ct = gem ? 100 : 190, cb = gem ? 80 : 150;
    UI.ornTeeth(ctx, x + e, x + w / 2 - ct, y + mid, false); UI.ornTeeth(ctx, x + w / 2 + ct, x + w - e, y + mid, false);
    UI.ornTeeth(ctx, x + e, x + w / 2 - cb, y + h - mid, false); UI.ornTeeth(ctx, x + w / 2 + cb, x + w - e, y + h - mid, false);
    UI.ornTeeth(ctx, y + e, y + h - e, x + mid, true); UI.ornTeeth(ctx, y + e, y + h - e, x + w - mid, true);
    if (img && img.corner) {
      // Gemini corner: its bar sits on the frame band, the jewelled knot fills the corner
      const c = img.corner, cs = 135 / c.width, off = 0.1173 * c.width * cs - mid;
      for (const [sx, sy, px, py] of [[1, 1, x, y], [-1, 1, x + w, y], [1, -1, x, y + h], [-1, -1, x + w, y + h]]) {
        ctx.save(); ctx.translate(px, py); ctx.scale(sx, sy); ctx.drawImage(c, -off, -off, c.width * cs, c.height * cs); ctx.restore();
      }
      if (img.crest) {
        const cr = img.crest, tw = 220, th = cr.height * tw / cr.width;
        ctx.save(); ctx.globalAlpha = 0.45 + 0.2 * Math.sin(G.t * 2.4); drawGlow(ctx, x + w / 2, y + mid, 30, '#9ae8ff', 0.7); ctx.restore();
        ctx.drawImage(cr, x + w / 2 - tw / 2, y + mid - th * 0.45, tw, th);
        const bw = 180, bh = cr.height * bw / cr.width;
        ctx.save(); ctx.translate(x + w / 2, y + h - mid); ctx.scale(1, -1); ctx.drawImage(cr, -bw / 2, -bh * 0.45, bw, bh); ctx.restore();
      }
    } else {
      for (const [sx, sy, px, py] of [[1, 1, x, y], [-1, 1, x + w, y], [1, -1, x, y + h], [-1, -1, x + w, y + h]]) {
        ctx.save(); ctx.translate(px, py); ctx.scale(sx, sy); UI.ornCorner(ctx); ctx.restore();
      }
      UI.ornCrest(ctx, x + w / 2, y + 4, true);
      UI.ornCrest(ctx, x + w / 2, y + h - 3, false);
    }
    ctx.restore();
  },
  // a carved divider line with small diamonds and a knot in the middle
  ornDivider(ctx, x, y0, y1) {
    ctx.save();
    ctx.strokeStyle = rgba(UI.ORN.dark, 0.35); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 3, y0); ctx.lineTo(x - 3, y1); ctx.moveTo(x + 3, y0); ctx.lineTo(x + 3, y1); ctx.stroke();
    ctx.fillStyle = rgba(UI.ORN.dark, 0.45);
    for (let yy = y0 + 24; yy < y1 - 12; yy += 40) { ctx.beginPath(); ctx.moveTo(x, yy - 5); ctx.lineTo(x + 4, yy); ctx.lineTo(x, yy + 5); ctx.lineTo(x - 4, yy); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  },
  // parchment panel: light beige paper inside a darker beige frame with brass corner studs
  _paper: null,
  paperTex() {
    if (UI._paper) return UI._paper;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 2600; i++) { const v = r(); x.fillStyle = v < 0.5 ? `rgba(120,84,40,${0.05 + r() * 0.08})` : `rgba(255,250,235,${0.08 + r() * 0.1})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
    x.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const px = r() * 256, py = r() * 256, a = r() * Math.PI, l = 6 + r() * 22; x.strokeStyle = `rgba(130,92,48,${0.04 + r() * 0.06})`; x.lineWidth = 0.8 + r(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 10; i++) { const px = r() * 256, py = r() * 256, rr = 14 + r() * 30, g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, 'rgba(160,118,62,0.07)'); g.addColorStop(1, 'rgba(160,118,62,0)'); x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    return (UI._paper = c);
  },
  parchment(ctx, x, y, w, h, o = {}) {
    const r = o.r ?? 14, b = o.frame ?? 12, studs = o.studs !== false;
    ctx.save();
    ctx.shadowColor = 'rgba(25,14,4,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = lgrad(ctx, 0, y, 0, y + h, [[0, '#bf9c68'], [0.5, '#a5814f'], [1, '#86643a']]); UI.rr(ctx, x, y, w, h, r); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.strokeStyle = '#4e3620'; UI.rr(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,238,200,0.5)'; UI.rr(ctx, x + 3.5, y + 3.5, w - 7, h - 7, Math.max(2, r - 2)); ctx.stroke();
    const ix = x + b, iy = y + b, iw = w - 2 * b, ih = h - 2 * b, ir = Math.max(3, r - b + 3);
    ctx.fillStyle = o.fill || lgrad(ctx, 0, iy, 0, iy + ih, [[0, '#faf2dc'], [1, '#eedfbd']]); UI.rr(ctx, ix, iy, iw, ih, ir); ctx.fill();
    ctx.save(); UI.rr(ctx, ix, iy, iw, ih, ir); ctx.clip();
    ctx.globalAlpha = 0.6; ctx.fillStyle = ctx.createPattern(UI.paperTex(), 'repeat'); ctx.fillRect(ix, iy, iw, ih); ctx.globalAlpha = 1;
    ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(150,108,56,0.16)'; UI.rr(ctx, ix, iy, iw, ih, ir); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(110,76,38,0.18)'; UI.rr(ctx, ix, iy, iw, ih, ir); ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, ix, iy, iw, ih, ir); ctx.stroke();
    if (o.rule !== false) { ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(130,94,52,0.45)'; UI.rr(ctx, ix + 6, iy + 6, iw - 12, ih - 12, Math.max(2, ir - 4)); ctx.stroke(); }
    if (studs) for (const [cx, cy] of [[x + b * 0.5 + 2, y + b * 0.5 + 2], [x + w - b * 0.5 - 2, y + b * 0.5 + 2], [x + b * 0.5 + 2, y + h - b * 0.5 - 2], [x + w - b * 0.5 - 2, y + h - b * 0.5 - 2]]) {
      const s = Math.min(7, b * 0.5); ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s, cy); ctx.closePath();
      ctx.fillStyle = lgrad(ctx, cx, cy - s, cx, cy + s, [[0, '#fff0c0'], [1, '#b08a3a']]); ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#4e3620'; ctx.stroke();
    }
    ctx.restore();
  },
  button(ctx, x, y, w, h, label, o = {}) {
    const tapped = !o.disabled && UI.hit(x, y, w, h);
    const hover = !o.disabled && G.pointer.x >= x && G.pointer.x <= x + w && G.pointer.y >= y && G.pointer.y <= y + h;
    const r = o.r ?? 10;
    ctx.save();
    let top = '#efe0bc', bot = '#d4bb8c', edge = '#6a4c2c';
    if (o.selected) { top = '#f6d67e'; bot = '#cf9b34'; edge = '#5a3a10'; }
    if (o.disabled) { top = '#e4dac4'; bot = '#d0c3a6'; edge = '#a6967a'; }
    ctx.shadowColor = 'rgba(40,22,6,0.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    ctx.fillStyle = lgrad(ctx, 0, y, 0, y + h, [[0, top], [1, bot]]); UI.rr(ctx, x, y, w, h, r); ctx.fill();
    ctx.shadowColor = 'transparent';
    if (o.glow) {
      const a = 0.45 + 0.35 * Math.sin(G.t * 6);
      ctx.lineWidth = 4; ctx.strokeStyle = rgba(o.glowColor || '#ffc43a', a); UI.rr(ctx, x - 2, y - 2, w + 4, h + 4, r + 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,252,240,0.45)'; UI.rr(ctx, x + 3, y + 3, w - 6, h * 0.4, Math.max(2, r - 3)); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = hover ? '#2e1c0c' : edge; UI.rr(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,246,220,0.6)'; UI.rr(ctx, x + 3.5, y + 3.5, w - 7, h - 7, Math.max(2, r - 3)); ctx.stroke();
    const size = o.size || Math.min(26, h * 0.42);
    const ty = o.sub ? y + h * 0.4 : y + h / 2 + 1;
    const emb = { shadowColor: 'rgba(255,248,228,0.65)', blur: 0, shadowY: 1.2, light: true };
    const col = o.disabled ? '#9a8a70' : o.selected ? '#3a2208' : UI.ink(o.color);
    UI.text(ctx, label, x + (o.align === 'left' ? 16 : w / 2), ty, Object.assign({ size, align: o.align || 'center', color: col, weight: 700, maxW: w - 16 }, emb));
    if (o.sub) UI.text(ctx, o.sub, x + (o.align === 'left' ? 16 : w / 2), y + h * 0.74, Object.assign({ size: size * 0.62, align: o.align || 'center', color: o.disabled ? '#a89a80' : o.subColor ? UI.ink(o.subColor) : '#76593a', weight: 600, maxW: w - 16 }, emb));
    if (o.badge) UI.text(ctx, o.badge, x + w - 12, y + h / 2 + 1, Object.assign({ size: size * 0.8, align: 'right', color: o.disabled ? '#a89a80' : UI.ink(o.badgeColor || '#ffe9a6'), weight: 800 }, emb));
    ctx.restore();
    if (tapped) { UI.pressFx.push({ x, y, w, h, t: 0 }); if (typeof Sound !== 'undefined') Sound.sfx(o.sfx || 'select'); }
    return tapped;
  },
  drawPressFx(ctx) {
    for (const p of UI.pressFx) {
      p.t += G.rawDt || 0.016;
      ctx.save(); ctx.globalAlpha = Math.max(0, 0.5 - p.t * 3); ctx.fillStyle = '#fff';
      UI.rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill(); ctx.restore();
    }
    UI.pressFx = UI.pressFx.filter(p => p.t < 0.2);
  },
  // run a draw method with parchment inks switched on
  paperize(proto, names) { names.forEach(n => { const f = proto[n]; proto[n] = function (...a) { const was = UI.paper; UI.paper = true; try { return f.apply(this, a); } finally { UI.paper = was; } }; }); },
  onPaper(fn) { const was = UI.paper; UI.paper = true; try { return fn(); } finally { UI.paper = was; } },
  // set while drawing on parchment: light colours are turned into readable dark inks
  paper: false,
  _ink: {},
  ink(c) {
    if (!c || c === '#fff' || c === '#ffffff' || c === 'white') return '#3b2614';
    if (UI._ink[c]) return UI._ink[c];
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c); if (!m) return c;
    let hx = m[1]; if (hx.length === 3) hx = hx.split('').map(q => q + q).join('');
    let r = parseInt(hx.slice(0, 2), 16), g = parseInt(hx.slice(2, 4), 16), b = parseInt(hx.slice(4, 6), 16);
    const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255, sat = Math.max(r, g, b) - Math.min(r, g, b);
    let out = c;
    if (/^#ffe9a0$/i.test(c) || /^#ffe9a6$/i.test(c)) out = '#8a4a14';
    else if (L > 0.5 && sat < 60) out = '#6b5236';
    else if (L > 0.4) { const f = 0.34 / L; r = r * f * 0.78 + 59 * 0.22; g = g * f * 0.78 + 38 * 0.22; b = b * f * 0.78 + 20 * 0.22; out = `rgb(${r | 0},${g | 0},${b | 0})`; }
    return (UI._ink[c] = out);
  },
  text(ctx, s, x, y, o = {}) {
    if (UI.paper && !o.light) {
      o = Object.assign({}, o, { color: UI.ink(o.color) });
      if (!o.shadowColor) { o.shadowColor = 'rgba(255,248,228,0.7)'; o.blur = 0; o.shadowY = 1.5; }
      if (o.stroke) o.stroke = null;
    }
    ctx.save();
    ctx.font = `${o.weight || 600} ${o.size || 22}px ${o.font || FONT}`;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || 5; ctx.strokeStyle = o.stroke; ctx.strokeText(s, x, y, o.maxW); }
    if (o.shadow !== false) { ctx.shadowColor = o.shadowColor || 'rgba(0,0,20,0.75)'; ctx.shadowBlur = o.blur ?? 4; ctx.shadowOffsetY = o.shadowY ?? 2; }
    ctx.fillStyle = o.color || '#fff';
    ctx.fillText(s, x, y, o.maxW);
    ctx.restore();
  },
  wrap(ctx, s, maxW, size, weight = 600, font = FONT) {
    ctx.save(); ctx.font = `${weight} ${size}px ${font}`;
    const words = s.split(' '), lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    ctx.restore(); return lines;
  },
  bar(ctx, x, y, w, h, ratio, c1, c2, o = {}) {
    ratio = clamp(ratio, 0, 1);
    ctx.save();
    ctx.fillStyle = o.bg || (UI.paper ? 'rgba(70,46,20,0.32)' : 'rgba(0,0,0,0.55)'); UI.rr(ctx, x, y, w, h, h / 2); ctx.fill();
    if (ratio > 0) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; UI.rr(ctx, x, y, Math.max(h, w * ratio), h, h / 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; UI.rr(ctx, x + 2, y + 1, Math.max(h, w * ratio) - 4, h * 0.38, h * 0.2); ctx.fill();
    }
    ctx.lineWidth = 1.5; ctx.strokeStyle = UI.paper ? 'rgba(70,46,20,0.6)' : 'rgba(255,255,255,0.35)'; UI.rr(ctx, x, y, w, h, h / 2); ctx.stroke();
    ctx.restore();
  },
};

// ---------- main loop ----------
let _last = 0;
function startLoop() {
  requestAnimationFrame(t => { _last = t; requestAnimationFrame(frame); });
}
function frame(now) {
  const raw = Math.min(0.05, Math.max(0, (now - _last) / 1000));
  _last = now;
  stepFrame(raw);
  requestAnimationFrame(frame);
}
function stepFrame(raw) {
  G.rawDt = raw; G.dt = raw; G.t += raw; G.frame++;
  G.tap = G.taps.shift() || null;
  if (G.overlay || G.fade.a > 0.5) G.tap = null;
  Timers.update(raw);
  Tweens.update(raw);
  if (G.overlay && G.overlay.update) G.overlay.update(raw);
  if (G.scene && G.scene.update) G.scene.update(raw);
  render();
  if (G.tap && G.scene && G.scene.onTap && !G.overlay && G.fade.a < 0.5) G.scene.onTap(G.tap);
  G.tap = null;
  G.pressed = {};
}
function render() {
  const ctx = G.ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.canvas.width, G.canvas.height);
  const s = G.scale * G.dpr;
  let sx = 0, sy = 0;
  if (G.shakeAmt > 0.2) { sx = rand(-G.shakeAmt, G.shakeAmt); sy = rand(-G.shakeAmt, G.shakeAmt); G.shakeAmt *= Math.pow(0.0008, G.rawDt); } else G.shakeAmt = 0;
  ctx.setTransform(s, 0, 0, s, G.ox * G.dpr, G.oy * G.dpr);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.save(); ctx.translate(sx, sy);
  if (G.scene && G.scene.draw) G.scene.draw(ctx);
  ctx.restore();
  if (G.scene && G.scene.drawUI) G.scene.drawUI(ctx);
  UI.drawPressFx(ctx);
  if (G.flashA > 0.01) { ctx.fillStyle = rgba(G.flashColor, G.flashA); ctx.fillRect(0, 0, W, H); G.flashA *= Math.pow(0.002, G.rawDt); } else G.flashA = 0;
  if (G.overlay) G.overlay.draw(ctx);
  if (G.fade.a > 0.001) { ctx.fillStyle = rgba(G.fade.color, G.fade.a); ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
function setScene(s) { if (G.scene && G.scene.exit) G.scene.exit(); G.scene = s; if (s.enter) s.enter(); }
