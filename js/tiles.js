'use strict';
// ============================================================
//  TILES: painted top-down maps (FF6-style layout, painterly look)
//  Materials are tileable painted textures; props are painted
//  sprites; each map is painted once into a big canvas.
// ============================================================
const LEGEND = {
  village: { '.': 'grass', ',': 'path', '=': 'cobble', '~': 'water', 'T': 'tree', 't': 'bush', 'f': 'flowers', 'B': 'bridge', 'H': 'grass', 'r': 'rock' },
  forest: { '.': 'moss', ',': 'path', 'f': 'fern', 'm': 'shroom', '~': 'water', 'B': 'bridge', 'T': 'tree', 'r': 'rock' },
  world: { '.': 'grass', ',': 'road', 'h': 'hill', 's': 'sand', '~': 'sea', 'B': 'bridge', 'M': 'mountain', 'F': 'forest', 't': 'grove', 'Z': 'rockslide', 'H': 'grass' },
  cave: { '#': 'wall', '.': 'floor', ',': 'gravel', '~': 'pool', 'B': 'bridge', 'c': 'crystal', 's': 'secret', 'x': 'rune', 'w': 'tide' },
};
const SOLID_KINDS = new Set(['water', 'sea', 'pool', 'tree', 'bush', 'rock', 'mountain', 'forest', 'grove', 'rockslide', 'wall', 'crystal']);
const PROP_KINDS = new Set(['tree', 'bush', 'rock', 'mountain', 'forest', 'grove', 'rockslide', 'crystal']);

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function wrapDraw(S, x, y, r, fn) {
  fn(x, y);
  if (x < r) fn(x + S, y); if (x > S - r) fn(x - S, y);
  if (y < r) fn(x, y + S); if (y > S - r) fn(x, y - S);
  if (x < r && y < r) fn(x + S, y + S); if (x > S - r && y > S - r) fn(x - S, y - S);
  if (x < r && y > S - r) fn(x + S, y - S); if (x > S - r && y < r) fn(x - S, y + S);
}

// ---------------------------------------------------------------- materials
const Mat = {
  cache: {},
  get(name) { return this.cache[name] || (this.cache[name] = this.make(name)); },
  pattern(ctx, name) { return ctx.createPattern(this.get(name), 'repeat'); },
  make(name) {
    const S = 256, c = mk(S, S), x = c.getContext('2d'), r = rng(hashStr(name));
    const blotch = (n, cols, rmin, rmax, a) => {
      for (let i = 0; i < n; i++) {
        const px = r() * S, py = r() * S, rad = rmin + r() * (rmax - rmin), col = cols[Math.floor(r() * cols.length)];
        wrapDraw(S, px, py, rad, (X, Y) => { x.fillStyle = rgrad(x, X, Y, rad, [[0, rgba(col, a)], [1, rgba(col, 0)]]); x.fillRect(X - rad, Y - rad, rad * 2, rad * 2); });
      }
    };
    const blades = (n, cols, lmin, lmax, w) => {
      x.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const px = r() * S, py = r() * S, l = lmin + r() * (lmax - lmin), a = -Math.PI / 2 + (r() - 0.5) * 0.9;
        x.strokeStyle = cols[Math.floor(r() * cols.length)]; x.lineWidth = w * (0.7 + r() * 0.6);
        wrapDraw(S, px, py, l, (X, Y) => { x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); });
      }
    };
    const specks = (n, cols, smin, smax) => {
      for (let i = 0; i < n; i++) {
        const px = r() * S, py = r() * S, s = smin + r() * (smax - smin);
        x.fillStyle = cols[Math.floor(r() * cols.length)];
        wrapDraw(S, px, py, s, (X, Y) => { x.beginPath(); x.ellipse(X, Y, s, s * 0.7, r() * 3, 0, TAU); x.fill(); });
      }
    };
    switch (name) {
      case 'grass':
        x.fillStyle = '#4e8a3a'; x.fillRect(0, 0, S, S);
        blotch(26, ['#6aa64a', '#3c7030', '#5d9a3e', '#7fb85a'], 30, 80, 0.35);
        blades(2600, ['#5f9e45', '#6fae4f', '#3f7432', '#86b85a', '#4c8a3a', '#99c86a'], 4, 9, 2);
        specks(40, ['rgba(255,250,200,0.5)', 'rgba(220,255,180,0.5)'], 0.8, 1.6);
        break;
      case 'wgrass':
        x.fillStyle = '#64a04a'; x.fillRect(0, 0, S, S);
        blotch(22, ['#7cb85a', '#4f8a3c', '#88c060', '#5a9440'], 40, 90, 0.35);
        blades(1600, ['#74b052', '#86c262', '#5a9644', '#9ccc70'], 3, 6, 1.8);
        break;
      case 'moss':
        x.fillStyle = '#345e2e'; x.fillRect(0, 0, S, S);
        blotch(24, ['#4a7a3a', '#26482a', '#5a7a32', '#3a5a28'], 30, 80, 0.4);
        blades(1500, ['#3f6e34', '#4e8040', '#2c5228', '#5f8a44'], 3, 7, 1.8);
        for (let i = 0; i < 180; i++) {
          const px = r() * S, py = r() * S, col = ['#8a6a32', '#a47838', '#6a5426', '#b8863a', '#7a4a22'][Math.floor(r() * 5)], a = r() * 3, s = 2.5 + r() * 3.5;
          x.fillStyle = rgba(col, 0.75);
          wrapDraw(S, px, py, s, (X, Y) => { x.beginPath(); x.ellipse(X, Y, s, s * 0.45, a, 0, TAU); x.fill(); });
        }
        break;
      case 'path': case 'road': {
        const base = name === 'path' ? '#a5845a' : '#c2a272';
        x.fillStyle = base; x.fillRect(0, 0, S, S);
        blotch(24, [shade(base, 0.12), shade(base, -0.15), shade(base, 0.06)], 25, 70, 0.45);
        specks(500, [shade(base, -0.25), shade(base, -0.35), shade(base, 0.2)], 0.6, 1.6);
        for (let i = 0; i < 90; i++) {
          const px = r() * S, py = r() * S, s = 2 + r() * 4, col = shade(base, (r() - 0.6) * 0.5);
          wrapDraw(S, px, py, s + 2, (X, Y) => {
            x.fillStyle = rgba('#3a2a14', 0.3); x.beginPath(); x.ellipse(X + 1, Y + 1.5, s, s * 0.7, 0, 0, TAU); x.fill();
            x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, s, s * 0.7, 0, 0, TAU); x.fill();
            x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.ellipse(X - s * 0.3, Y - s * 0.3, s * 0.45, s * 0.3, 0, 0, TAU); x.fill();
          });
        }
        break;
      }
      case 'cobble': {
        x.fillStyle = '#5c564e'; x.fillRect(0, 0, S, S);
        const rowsN = 11, colsN = 9, ch = S / rowsN, cw = S / colsN;
        for (let j = 0; j < rowsN; j++) for (let i = 0; i < colsN + 1; i++) {
          const ox = (j % 2) * cw / 2, px = i * cw + ox + (r() - 0.5) * 4, py = j * ch + (r() - 0.5) * 3, w = cw - 4 - r() * 3, h = ch - 4 - r() * 2;
          const col = shade('#a39b8e', (r() - 0.5) * 0.3);
          wrapDraw(S, px + w / 2, py + h / 2, w, (X, Y) => {
            const X0 = X - w / 2, Y0 = Y - h / 2;
            x.fillStyle = rgba('#2a2620', 0.5); UI.rr(x, X0 + 1, Y0 + 2, w, h, 6); x.fill();
            x.fillStyle = lgrad(x, X0, Y0, X0 + w, Y0 + h, [[0, shade(col, 0.15)], [1, shade(col, -0.2)]]); UI.rr(x, X0, Y0, w, h, 6); x.fill();
            x.fillStyle = 'rgba(255,255,255,0.14)'; UI.rr(x, X0 + 3, Y0 + 2, w * 0.6, h * 0.35, 4); x.fill();
          });
        }
        blotch(14, ['#ffe0b0', '#403830'], 30, 70, 0.12);
        break;
      }
      case 'sand':
        x.fillStyle = '#dcc48e'; x.fillRect(0, 0, S, S);
        blotch(20, ['#e8d4a2', '#c8ae78'], 30, 70, 0.4);
        specks(600, ['#b89a62', '#f2e2b8', '#c8aa72'], 0.5, 1.3);
        break;
      case 'floor':
        x.fillStyle = '#343c54'; x.fillRect(0, 0, S, S);
        blotch(28, ['#46506c', '#262c40', '#3c4660', '#2e3448'], 25, 70, 0.45);
        specks(500, ['#58627e', '#222838', '#4a5470'], 0.6, 1.8);
        x.strokeStyle = 'rgba(14,16,26,0.55)'; x.lineWidth = 1.4;
        for (let i = 0; i < 14; i++) {
          let px = r() * S, py = r() * S;
          x.beginPath(); x.moveTo(px, py);
          for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 30; py += (r() - 0.5) * 30; x.lineTo(px, py); }
          x.stroke();
        }
        break;
      case 'gravel':
        x.drawImage(this.get('floor'), 0, 0);
        for (let i = 0; i < 260; i++) {
          const px = r() * S, py = r() * S, s = 1.5 + r() * 3.5, col = shade('#5a6480', (r() - 0.5) * 0.5);
          wrapDraw(S, px, py, s, (X, Y) => { x.fillStyle = 'rgba(10,12,20,0.4)'; x.beginPath(); x.ellipse(X + 1, Y + 1, s, s * 0.7, 0, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, s, s * 0.7, 0, 0, TAU); x.fill(); });
        }
        break;
      case 'rune': {
        x.fillStyle = '#2a1630'; x.fillRect(0, 0, S, S);
        const n = 4, s = S / n;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const col = shade('#3a2040', (r() - 0.5) * 0.3);
          x.fillStyle = lgrad(x, i * s, j * s, i * s + s, j * s + s, [[0, shade(col, 0.12)], [1, shade(col, -0.2)]]);
          x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
        }
        specks(300, ['#4a2a50', '#1a0c1e'], 0.6, 1.6);
        x.strokeStyle = 'rgba(255,80,220,0.35)'; x.lineWidth = 1.6;
        for (let i = 0; i < 8; i++) { let px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 40; py += (r() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); }
        break;
      }
      case 'water': case 'sea': case 'pool': {
        const base = name === 'water' ? '#2e74b4' : name === 'sea' ? '#2a62a6' : '#18365a';
        x.fillStyle = base; x.fillRect(0, 0, S, S);
        blotch(22, [shade(base, 0.15), shade(base, -0.2)], 30, 80, 0.4);
        x.lineCap = 'round';
        for (let i = 0; i < 45; i++) {
          const px = r() * S, py = r() * S, l = 6 + r() * 16;
          x.strokeStyle = rgba(name === 'pool' ? '#5a9ad8' : '#9ad0ff', 0.1 + r() * 0.16); x.lineWidth = 1 + r();
          wrapDraw(S, px, py, l, (X, Y) => { x.beginPath(); x.arc(X, Y, l, 1.1 * Math.PI, 1.9 * Math.PI); x.stroke(); });
        }
        break;
      }
      case 'ceiling':
        x.fillStyle = '#121626'; x.fillRect(0, 0, S, S);
        blotch(30, ['#1c2236', '#0a0d18'], 20, 60, 0.6);
        specks(200, ['#262c44', '#0a0c16'], 0.8, 2.2);
        break;
      case 'face': {
        x.fillStyle = '#4a5068'; x.fillRect(0, 0, S, S);
        for (let i = 0; i < 70; i++) {
          const px = r() * S, w = 6 + r() * 22, col = shade('#4a5068', (r() - 0.5) * 0.45);
          x.fillStyle = col; x.fillRect(px, 0, w, S); if (px + w > S) x.fillRect(px - S, 0, w, S);
        }
        x.strokeStyle = 'rgba(16,18,30,0.6)'; x.lineWidth = 1.5;
        for (let i = 0; i < 40; i++) { const px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 6, py + 10 + r() * 30); x.stroke(); }
        x.strokeStyle = 'rgba(160,170,210,0.22)';
        for (let i = 0; i < 30; i++) { const px = r() * S, py = r() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 6 + r() * 16, py + (r() - 0.5) * 4); x.stroke(); }
        break;
      }
      case 'canopy': case 'fcanopy': {
        const pal = name === 'canopy' ? ['#3f7a34', '#2e5e2a', '#5a9440', '#24482a'] : ['#2c5a2c', '#1e4024', '#3e6e36', '#163020'];
        x.fillStyle = pal[1]; x.fillRect(0, 0, S, S);
        for (let i = 0; i < 160; i++) {
          const px = r() * S, py = r() * S, rad = 10 + r() * 18;
          wrapDraw(S, px, py, rad, (X, Y) => {
            x.fillStyle = rgrad(x, X - rad * 0.3, Y - rad * 0.3, rad * 1.1, [[0, pal[2]], [0.6, pal[0]], [1, pal[3]]]);
            x.beginPath(); x.arc(X, Y, rad, 0, TAU); x.fill();
          });
        }
        specks(300, [rgba('#b8e080', 0.35), rgba('#0a1a0c', 0.4)], 1, 2.5);
        break;
      }
      case 'highland':
        x.fillStyle = '#6a7a52'; x.fillRect(0, 0, S, S);
        blotch(30, ['#8a8a62', '#4a5a3a', '#7a6a4e'], 30, 70, 0.5);
        specks(200, ['#5a4a3a', '#9a9a7a'], 1, 3);
        break;
    }
    return c;
  },
};

// ---------------------------------------------------------------- prop sprites
const Props = {
  cache: {},
  get(key, T, fn) { const k = key + '@' + T; return this.cache[k] || (this.cache[k] = fn()); },
};
function leafCanopy(x, cx, cy, rx, ry, pal, r, n = 14) {
  // back-to-front leaf clusters with soft light from the top-left
  const blobs = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r());
    blobs.push({ x: cx + Math.cos(a) * rx * 0.62 * d, y: cy + Math.sin(a) * ry * 0.62 * d, r: (0.36 + r() * 0.22) * Math.min(rx, ry) * 1.15 });
  }
  blobs.sort((a, b) => a.y - b.y);
  x.fillStyle = rgba('#081408', 0.45); x.beginPath(); x.ellipse(cx + rx * 0.08, cy + ry * 0.14, rx * 1.02, ry * 0.98, 0, 0, TAU); x.fill();
  for (const b of blobs) {
    x.fillStyle = rgrad(x, b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 1.25, [[0, pal[0]], [0.45, pal[1]], [0.85, pal[2]], [1, pal[3]]]);
    x.beginPath(); x.arc(b.x, b.y, b.r, 0, TAU); x.fill();
  }
  // leaf dabs
  for (let i = 0; i < 160; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), px = cx + Math.cos(a) * rx * 0.95 * d, py = cy + Math.sin(a) * ry * 0.95 * d;
    const lit = (px - cx) / rx + (py - cy) / ry < -0.1;
    x.fillStyle = lit ? rgba(pal[0], 0.7) : rgba(pal[3], 0.5);
    x.beginPath(); x.ellipse(px, py, 2.2 + r() * 2.5, 1.4 + r() * 1.5, r() * 3, 0, TAU); x.fill();
  }
  // rim light
  x.save(); x.globalCompositeOperation = 'lighter';
  x.fillStyle = rgrad(x, cx - rx * 0.45, cy - ry * 0.55, rx * 0.9, [[0, 'rgba(255,250,200,0.22)'], [1, 'rgba(255,250,200,0)']]);
  x.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8); x.restore();
}
function spriteTree(T, variant, style) {
  return Props.get(`tree_${style}_${variant}`, T, () => {
    const r = rng(1000 + variant * 77 + style.length);
    const w = Math.round(T * 2.0), h = Math.round(T * 2.6), c = mk(w, h), x = c.getContext('2d');
    const pine = style === 'forest' && variant % 3 === 2;
    const cx = w / 2, base = h - T * 0.12;
    // trunk
    const tw = T * 0.2;
    x.fillStyle = lgrad(x, cx - tw, 0, cx + tw, 0, [[0, '#7a5434'], [0.5, '#5a3a22'], [1, '#2e1c10']]);
    x.beginPath(); x.moveTo(cx - tw * 1.6, base); x.quadraticCurveTo(cx - tw * 0.7, base - T * 0.2, cx - tw * 0.7, base - T * 0.9); x.lineTo(cx + tw * 0.7, base - T * 0.9); x.quadraticCurveTo(cx + tw * 0.7, base - T * 0.2, cx + tw * 1.6, base); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(30,16,8,0.5)'; x.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) { const px = cx - tw * 0.5 + i * tw * 0.33; x.beginPath(); x.moveTo(px, base - 2); x.lineTo(px + (r() - 0.5) * 3, base - T * 0.8); x.stroke(); }
    if (pine) {
      const tiers = 5;
      for (let i = 0; i < tiers; i++) {
        const t = i / tiers, yy = base - T * 0.55 - t * T * 1.55, ww = T * (0.95 - t * 0.6);
        x.fillStyle = lgrad(x, cx - ww, 0, cx + ww, 0, [[0, '#4f8a4a'], [0.5, '#2e5e34'], [1, '#183a22']]);
        x.beginPath(); x.moveTo(cx - ww, yy);
        for (let k = 0; k <= 6; k++) x.lineTo(cx - ww + k * ww / 3, yy + (k % 2 ? -4 : 3));
        x.lineTo(cx + (r() - 0.5) * 3, yy - T * 0.75); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(180,230,150,0.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - ww * 0.9, yy - 2); x.lineTo(cx, yy - T * 0.72); x.stroke();
      }
    } else {
      const pals = {
        oak: [['#a6dc6a', '#6aaa44', '#3d7430', '#22482a'], ['#b8e07a', '#78b44c', '#467c34', '#28502c'], ['#ffd27a', '#e8943a', '#a85a24', '#5a2e18']],
        forest: [['#7ab85a', '#46803e', '#2a5430', '#14301e'], ['#8ac464', '#4e8a42', '#2e5a32', '#163420']],
      };
      const set = pals[style] || pals.oak;
      const pal = style === 'oak' && variant % 8 === 7 ? set[2] : set[variant % 2];
      leafCanopy(x, cx, base - T * 1.45, T * 0.92, T * 0.82, pal, r, 15);
    }
    return c;
  });
}
function spriteBush(T, v) {
  return Props.get('bush_' + v, T, () => {
    const r = rng(300 + v), w = T * 1.3, h = T * 1.1, c = mk(w, h), x = c.getContext('2d');
    leafCanopy(x, w / 2, h * 0.55, T * 0.55, T * 0.42, ['#a6dc6a', '#5f9e44', '#356a2e', '#1e3e22'], r, 9);
    if (v % 2) for (let i = 0; i < 6; i++) { x.fillStyle = ['#ff8aa8', '#ffe07a', '#ffffff'][i % 3]; x.beginPath(); x.arc(w / 2 + (r() - 0.5) * T * 0.8, h * 0.5 + (r() - 0.5) * T * 0.5, 2.6, 0, TAU); x.fill(); }
    return c;
  });
}
function spriteRock(T, v, cave) {
  return Props.get(`rock_${v}_${cave ? 1 : 0}`, T, () => {
    const r = rng(500 + v), w = T * 1.2, h = T * 1.0, c = mk(w, h), x = c.getContext('2d');
    const base = cave ? '#5a6078' : '#8a8a84';
    const pts = []; const n = 9;
    for (let i = 0; i < n; i++) { const a = Math.PI + i / (n - 1) * Math.PI; pts.push([w / 2 + Math.cos(a) * T * (0.42 + r() * 0.1), h * 0.85 + Math.sin(a) * T * (0.55 + r() * 0.15)]); }
    x.fillStyle = lgrad(x, 0, h * 0.2, w, h, [[0, shade(base, 0.3)], [0.55, base], [1, shade(base, -0.45)]]);
    x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.fill();
    x.strokeStyle = shade(base, -0.55); x.lineWidth = 1.5; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.moveTo(pts[1][0], pts[1][1]); x.lineTo(pts[4][0], pts[4][1] + 4); x.stroke();
    if (!cave) { x.fillStyle = 'rgba(90,140,60,0.7)'; x.beginPath(); x.ellipse(w * 0.4, h * 0.42, T * 0.18, T * 0.08, -0.3, 0, TAU); x.fill(); }
    return c;
  });
}
function spriteCrystal(T, v, col) {
  return Props.get(`crys_${v}_${col}`, T, () => {
    const r = rng(700 + v), w = T * 1.3, h = T * 1.8, c = mk(w, h), x = c.getContext('2d');
    const n = 3 + (v % 2);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * T * 0.22 + (r() - 0.5) * 6;
      crystalShape(x, w / 2 + off, h - T * 0.15, T * (0.6 + r() * 0.75) * (i === 1 ? 1.3 : 1), T * (0.24 + r() * 0.1), col, off / T * 0.6, false);
    }
    return c;
  });
}
function spriteMountain(T, v) {
  return Props.get('mtn_' + v, T, () => {
    const r = rng(900 + v), w = Math.round(T * 1.9), h = Math.round(T * 2.0), c = mk(w, h), x = c.getContext('2d');
    const cx = w / 2 + (r() - 0.5) * T * 0.2, base = h - T * 0.1, peakY = T * (0.15 + r() * 0.25), hw = T * (0.85 + r() * 0.1);
    const snow = v % 3 !== 2;
    // faces
    x.fillStyle = lgrad(x, cx - hw, 0, cx, 0, [[0, '#a89880'], [1, '#8a7a64']]);
    x.beginPath(); x.moveTo(cx - hw, base); x.lineTo(cx - hw * 0.45, base - (base - peakY) * 0.55); x.lineTo(cx, peakY); x.lineTo(cx + T * 0.05, base); x.closePath(); x.fill();
    x.fillStyle = lgrad(x, cx, 0, cx + hw, 0, [[0, '#6a5c4c'], [1, '#4a3e34']]);
    x.beginPath(); x.moveTo(cx, peakY); x.lineTo(cx + hw * 0.5, base - (base - peakY) * 0.5); x.lineTo(cx + hw, base); x.lineTo(cx + T * 0.05, base); x.closePath(); x.fill();
    // strata
    x.strokeStyle = 'rgba(40,30,24,0.35)'; x.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) { const yy = peakY + (base - peakY) * (0.25 + i * 0.12); x.beginPath(); x.moveTo(cx - hw * (0.2 + i * 0.12), yy); x.lineTo(cx + hw * (0.1 + i * 0.1), yy + 4); x.stroke(); }
    if (snow) {
      const sy = peakY + (base - peakY) * 0.32;
      x.fillStyle = '#f4f8ff';
      x.beginPath(); x.moveTo(cx, peakY); x.lineTo(cx - hw * 0.32, sy); x.lineTo(cx - hw * 0.18, sy - 4); x.lineTo(cx - hw * 0.05, sy + 3); x.lineTo(cx + hw * 0.12, sy - 3); x.lineTo(cx + hw * 0.3, sy + 2); x.closePath(); x.fill();
      x.fillStyle = 'rgba(150,170,210,0.55)'; x.beginPath(); x.moveTo(cx, peakY); x.lineTo(cx + hw * 0.3, sy + 2); x.lineTo(cx + hw * 0.12, sy - 3); x.lineTo(cx + 2, sy - 6); x.closePath(); x.fill();
    }
    x.strokeStyle = 'rgba(255,250,230,0.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, peakY); x.lineTo(cx - hw * 0.45, base - (base - peakY) * 0.55); x.stroke();
    // grassy foot
    x.fillStyle = lgrad(x, 0, base - T * 0.35, 0, base, [[0, 'rgba(90,150,70,0)'], [1, 'rgba(90,150,70,0.85)']]);
    x.beginPath(); x.moveTo(cx - hw, base); x.lineTo(cx - hw * 0.8, base - T * 0.3); x.lineTo(cx + hw * 0.8, base - T * 0.3); x.lineTo(cx + hw, base); x.closePath(); x.fill();
    return c;
  });
}
function spriteWorldForest(T, v) {
  return Props.get('wf_' + v, T, () => {
    const r = rng(1100 + v), w = T * 1.6, h = T * 1.7, c = mk(w, h), x = c.getContext('2d');
    const n = v >= 4 ? 1 + (v % 2) : 3 + (v % 2);
    const spots = [];
    for (let i = 0; i < n; i++) spots.push([0.25 + r() * 0.5, 0.35 + r() * 0.35]);
    spots.sort((a, b) => a[1] - b[1]);
    const pal = v % 3 === 0 ? ['#9ad070', '#58984a', '#2e6034', '#163420'] : ['#86c262', '#46863c', '#285830', '#143020'];
    for (const [sx, sy] of spots) {
      const px = w * sx, py = h * sy, rs = 0.28 + r() * 0.14;
      x.fillStyle = '#3a2416'; x.fillRect(px - 2, py + T * rs * 0.6, 4, T * 0.2);
      if (r() < 0.3) {
        x.fillStyle = lgrad(x, px - T * rs, 0, px + T * rs, 0, [[0, '#4f8a4a'], [1, '#183a22']]);
        x.beginPath(); x.moveTo(px - T * rs, py + T * rs * 0.7); x.lineTo(px, py - T * rs * 1.4); x.lineTo(px + T * rs, py + T * rs * 0.7); x.closePath(); x.fill();
      } else leafCanopy(x, px, py, T * rs, T * rs * 0.9, pal, r, 8);
    }
    return c;
  });
}
function spriteRockslide(T) {
  return Props.get('slide', T, () => {
    const w = T * 1.8, h = T * 1.6, c = mk(w, h), x = c.getContext('2d'); const r = rng(42);
    for (let i = 0; i < 7; i++) { const im = spriteRock(T * (0.6 + r() * 0.4), i, false); x.drawImage(im, r() * (w - im.width), h - im.height - r() * T * 0.5); }
    return c;
  });
}
function spriteHouse(T, style, wT, hT) {
  return Props.get(`house_${style}_${wT}_${hT}`, T, () => {
    const r = rng(hashStr(style) + 3);
    const ow = T * 0.25, w = wT * T + ow * 2, roofUp = T * 1.3, h = hT * T + roofUp, c = mk(w, h), x = c.getContext('2d');
    const L = ow, R = ow + wT * T, bottom = h - T * 0.06;
    const wallH = T * 1.55, wallTop = bottom - wallH;
    const S = {
      blue: { roof: '#4a6aa8', wall: '#e8dcc4', beam: '#5a3a22' }, red: { roof: '#b84a3a', wall: '#ecdcc0', beam: '#6a4428' },
      thatch: { roof: '#c8a050', wall: '#dcc8a8', beam: '#5a4028' }, forge: { roof: '#4a4450', wall: '#9a9488', beam: '#3a3438' },
    }[style] || { roof: '#8a5a3a', wall: '#e0d0b0', beam: '#5a3a22' };
    // foundation + walls
    x.fillStyle = lgrad(x, L, 0, R, 0, [[0, shade(S.wall, 0.08)], [1, shade(S.wall, -0.18)]]);
    x.fillRect(L, wallTop, wT * T, wallH);
    if (style === 'forge') {
      for (let j = 0; j < 5; j++) for (let i = 0; i < wT * 3; i++) {
        x.fillStyle = shade(S.wall, (r() - 0.5) * 0.25); const bw = T / 3;
        x.fillRect(L + i * bw + (j % 2) * bw / 2 + 1, wallTop + j * wallH / 5 + 1, bw - 2, wallH / 5 - 2);
      }
    } else {
      x.strokeStyle = S.beam; x.lineWidth = 5;
      x.strokeRect(L + 2.5, wallTop + 2.5, wT * T - 5, wallH - 5);
      x.beginPath(); x.moveTo(L, wallTop + wallH * 0.5); x.lineTo(R, wallTop + wallH * 0.5); x.stroke();
      for (let i = 1; i < wT; i++) { x.beginPath(); x.moveTo(L + i * T, wallTop); x.lineTo(L + i * T, bottom); x.stroke(); }
      x.lineWidth = 3; for (let i = 0; i < wT; i++) { x.beginPath(); x.moveTo(L + i * T, wallTop); x.lineTo(L + i * T + T, wallTop + wallH * 0.5); x.stroke(); }
    }
    x.fillStyle = '#6a625a'; x.fillRect(L - 2, bottom - T * 0.16, wT * T + 4, T * 0.16);
    // windows
    const winY = wallTop + wallH * 0.2;
    const doorX = L + wT * T / 2;
    for (const wx of [L + T * 0.55, R - T * 0.55]) {
      x.fillStyle = '#3a2a1a'; x.fillRect(wx - T * 0.27, winY - 3, T * 0.54, T * 0.5 + 6);
      x.fillStyle = lgrad(x, 0, winY, 0, winY + T * 0.5, [[0, '#ffe9a0'], [1, '#ffae4a']]); x.fillRect(wx - T * 0.22, winY, T * 0.44, T * 0.46);
      x.strokeStyle = '#3a2a1a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(wx, winY); x.lineTo(wx, winY + T * 0.46); x.moveTo(wx - T * 0.22, winY + T * 0.23); x.lineTo(wx + T * 0.22, winY + T * 0.23); x.stroke();
      if (style !== 'forge') { x.fillStyle = '#6a3a24'; x.fillRect(wx - T * 0.3, winY + T * 0.5, T * 0.6, T * 0.1); for (let i = 0; i < 5; i++) { x.fillStyle = ['#ff7aa0', '#ffd25a', '#ff9a5a'][i % 3]; x.beginPath(); x.arc(wx - T * 0.24 + i * T * 0.12, winY + T * 0.49, 3, 0, TAU); x.fill(); } }
    }
    // door
    x.fillStyle = style === 'forge' ? '#2a1a12' : '#5a3622';
    x.beginPath(); x.moveTo(doorX - T * 0.28, bottom - T * 0.12); x.lineTo(doorX - T * 0.28, bottom - T * 0.9); x.quadraticCurveTo(doorX, bottom - T * 1.1, doorX + T * 0.28, bottom - T * 0.9); x.lineTo(doorX + T * 0.28, bottom - T * 0.12); x.closePath(); x.fill();
    if (style === 'forge') { x.fillStyle = rgrad(x, doorX, bottom - T * 0.4, T * 0.5, [[0, 'rgba(255,170,60,0.95)'], [1, 'rgba(255,90,20,0)']]); x.fillRect(doorX - T * 0.5, bottom - T * 0.9, T, T * 0.8); }
    else { x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(doorX + i * T * 0.12, bottom - T * 0.15); x.lineTo(doorX + i * T * 0.12, bottom - T * 0.85); x.stroke(); } x.fillStyle = '#e8c860'; x.beginPath(); x.arc(doorX + T * 0.16, bottom - T * 0.5, 2.5, 0, TAU); x.fill(); }
    // roof (front slope) with overhang
    const roofTop = 0, roofBot = wallTop + T * 0.12;
    x.fillStyle = rgba('#000000', 0.25); x.fillRect(L, wallTop, wT * T, T * 0.22);
    x.fillStyle = lgrad(x, 0, roofTop, 0, roofBot, [[0, shade(S.roof, -0.35)], [0.12, shade(S.roof, 0.15)], [1, shade(S.roof, -0.25)]]);
    x.beginPath(); x.moveTo(T * 0.35, roofTop + T * 0.2); x.lineTo(w - T * 0.35, roofTop + T * 0.2); x.lineTo(w, roofBot); x.lineTo(0, roofBot); x.closePath(); x.fill();
    // roof texture
    if (style === 'thatch') {
      x.strokeStyle = 'rgba(90,60,20,0.45)'; x.lineWidth = 1.4;
      for (let i = 0; i < 160; i++) { const px = r() * w, py = roofTop + T * 0.25 + r() * (roofBot - roofTop - T * 0.3); x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py + 8); x.stroke(); }
    } else {
      const rowsN = 7;
      for (let j = 0; j < rowsN; j++) {
        const yy = roofTop + T * 0.2 + (j + 1) * (roofBot - roofTop - T * 0.2) / rowsN;
        x.strokeStyle = rgba(shade(S.roof, -0.5), 0.6); x.lineWidth = 2;
        x.beginPath();
        const inset = T * 0.35 * (1 - (j + 1) / rowsN);
        for (let px = inset; px < w - inset; px += T * 0.3) { x.moveTo(px, yy); x.quadraticCurveTo(px + T * 0.15, yy + 5, px + T * 0.3, yy); }
        x.stroke();
      }
    }
    x.strokeStyle = shade(S.roof, -0.55); x.lineWidth = 3;
    x.beginPath(); x.moveTo(T * 0.35, roofTop + T * 0.2); x.lineTo(w - T * 0.35, roofTop + T * 0.2); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(T * 0.35, roofTop + T * 0.2, w - T * 0.7, 3);
    // chimney
    const chx = w * (style === 'forge' ? 0.78 : 0.7);
    x.fillStyle = style === 'forge' ? '#5a5258' : '#8a5a46'; x.fillRect(chx - T * 0.16, roofTop - T * 0.05, T * 0.32, T * 0.7);
    x.fillStyle = '#3a3030'; x.fillRect(chx - T * 0.2, roofTop - T * 0.1, T * 0.4, T * 0.12);
    if (style === 'forge') { x.fillStyle = '#6a5a4a'; x.fillRect(L + T * 0.15, bottom - T * 1.5, T * 0.5, T * 0.32); x.fillStyle = '#c8c0b0'; x.fillRect(L + T * 0.2, bottom - T * 1.44, T * 0.4, T * 0.08); }
    c.meta = { chimney: [chx / T, -0.05], windows: [[(L + T * 0.55) / T, (winY + T * 0.23) / T], [(R - T * 0.55) / T, (winY + T * 0.23) / T]], forge: style === 'forge' ? [doorX / T, (bottom - T * 0.4) / T] : null, ox: ow, roofUp };
    return c;
  });
}
function spriteHeart(T) {
  return Props.get('heart', T, () => {
    const w = T * 2.6, h = T * 4.2, c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = lgrad(x, 0, h - T * 0.9, 0, h, [[0, '#8a8478'], [1, '#5a564e']]);
    x.beginPath(); x.ellipse(w / 2, h - T * 0.45, T * 1.15, T * 0.45, 0, 0, TAU); x.fill();
    x.fillStyle = '#a8a294'; x.beginPath(); x.ellipse(w / 2, h - T * 0.6, T * 1.0, T * 0.36, 0, 0, TAU); x.fill();
    crystalShape(x, w / 2 - T * 0.55, h - T * 0.6, T * 1.5, T * 0.5, '#9a7ad8', -0.25, false);
    crystalShape(x, w / 2 + T * 0.6, h - T * 0.6, T * 1.7, T * 0.5, '#9a7ad8', 0.2, false);
    crystalShape(x, w / 2, h - T * 0.55, T * 3.3, T * 0.95, '#b496f0', 0, false);
    return c;
  });
}
function spriteWell(T) {
  return Props.get('well', T, () => {
    const w = T * 1.3, h = T * 1.9, c = mk(w, h), x = c.getContext('2d'), cx = w / 2, by = h - T * 0.3;
    x.fillStyle = '#5a3a22'; x.fillRect(cx - T * 0.5, by - T * 1.4, 5, T * 1.2); x.fillRect(cx + T * 0.5 - 5, by - T * 1.4, 5, T * 1.2);
    x.fillStyle = '#8a4a34'; x.beginPath(); x.moveTo(cx - T * 0.65, by - T * 1.25); x.lineTo(cx, by - T * 1.7); x.lineTo(cx + T * 0.65, by - T * 1.25); x.closePath(); x.fill();
    x.fillStyle = lgrad(x, 0, by - T * 0.4, 0, by + T * 0.2, [[0, '#a8a094'], [1, '#6a645a']]);
    x.beginPath(); x.ellipse(cx, by, T * 0.5, T * 0.3, 0, 0, TAU); x.fill();
    x.fillStyle = '#9a9488'; x.fillRect(cx - T * 0.5, by - T * 0.3, T, T * 0.3);
    x.fillStyle = '#1a2a44'; x.beginPath(); x.ellipse(cx, by - T * 0.3, T * 0.4, T * 0.2, 0, 0, TAU); x.fill();
    x.strokeStyle = '#3a3a3a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, by - T * 1.25); x.lineTo(cx, by - T * 0.6); x.stroke();
    x.fillStyle = '#6a4a2a'; x.fillRect(cx - 5, by - T * 0.66, 10, 9);
    return c;
  });
}
function spriteLamp(T) {
  return Props.get('lamp', T, () => {
    const w = T * 0.6, h = T * 1.8, c = mk(w, h), x = c.getContext('2d'), cx = w / 2;
    x.fillStyle = '#2a2228'; x.fillRect(cx - 3, h * 0.25, 6, h * 0.72); x.fillRect(cx - 8, h - 8, 16, 6);
    x.fillStyle = '#3a3238'; x.fillRect(cx - 10, h * 0.2, 20, 5);
    x.fillStyle = '#ffe2a0'; x.fillRect(cx - 7, h * 0.08, 14, h * 0.13);
    x.strokeStyle = '#2a2228'; x.lineWidth = 2; x.strokeRect(cx - 7, h * 0.08, 14, h * 0.13);
    x.fillStyle = '#2a2228'; x.beginPath(); x.moveTo(cx - 10, h * 0.08); x.lineTo(cx, h * 0.02); x.lineTo(cx + 10, h * 0.08); x.fill();
    return c;
  });
}
function spriteStall(T) {
  return Props.get('stall', T, () => {
    const w = T * 2.3, h = T * 2.0, c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = '#5a3a22'; x.fillRect(T * 0.12, T * 0.4, 5, T * 1.5); x.fillRect(w - T * 0.12 - 5, T * 0.4, 5, T * 1.5);
    for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#f2ece0' : '#c8403a'; x.beginPath(); const sx = i * w / 6; x.moveTo(sx, T * 0.15); x.lineTo(sx + w / 6, T * 0.15); x.lineTo(sx + w / 6, T * 0.6); x.quadraticCurveTo(sx + w / 12, T * 0.75, sx, T * 0.6); x.closePath(); x.fill(); }
    x.fillStyle = lgrad(x, 0, h - T * 0.8, 0, h, [[0, '#a8743e'], [1, '#6a4422']]); x.fillRect(T * 0.05, h - T * 0.8, w - T * 0.1, T * 0.72);
    x.strokeStyle = 'rgba(40,20,8,0.5)'; x.lineWidth = 1.5; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(T * 0.05, h - T * 0.8 + i * T * 0.18); x.lineTo(w - T * 0.05, h - T * 0.8 + i * T * 0.18); x.stroke(); }
    const goods = ['#ff6a6a', '#6ad8ff', '#8aff8a', '#ffd86a', '#c89aff'];
    for (let i = 0; i < 7; i++) { x.fillStyle = goods[i % 5]; x.beginPath(); x.ellipse(T * 0.3 + i * T * 0.27, h - T * 0.86, 7, 9, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.arc(T * 0.27 + i * T * 0.27, h - T * 0.9, 2, 0, TAU); x.fill(); }
    return c;
  });
}
function spriteSign(T) {
  return Props.get('sign', T, () => {
    const w = T * 0.9, h = T * 1.2, c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = '#5a3a22'; x.fillRect(w / 2 - 3, h * 0.35, 6, h * 0.62);
    x.fillStyle = lgrad(x, 0, h * 0.1, 0, h * 0.45, [[0, '#c8945a'], [1, '#8a5a32']]); UI.rr(x, w * 0.08, h * 0.1, w * 0.84, h * 0.36, 4); x.fill();
    x.strokeStyle = '#4a2a14'; x.lineWidth = 2; UI.rr(x, w * 0.08, h * 0.1, w * 0.84, h * 0.36, 4); x.stroke();
    x.strokeStyle = 'rgba(60,30,10,0.6)'; x.lineWidth = 1.5; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(w * 0.22, h * (0.22 + i * 0.12)); x.lineTo(w * 0.78, h * (0.22 + i * 0.12)); x.stroke(); }
    return c;
  });
}
function spriteTown(T) {
  return Props.get('town', T, () => {
    const w = T * 2.6, h = T * 2.6, c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = 'rgba(160,130,90,0.8)'; x.beginPath(); x.ellipse(w / 2, h - T * 0.6, T * 1.2, T * 0.55, 0, 0, TAU); x.fill();
    const hs = [[0.25, 0.55, '#b84a3a'], [0.62, 0.48, '#4a6aa8'], [0.42, 0.78, '#c8a050'], [0.78, 0.8, '#b84a3a']];
    hs.sort((a, b) => a[1] - b[1]).forEach(([sx, sy, col]) => {
      const px = w * sx, py = h * sy, hw = T * 0.34;
      x.fillStyle = '#e8dcc4'; x.fillRect(px - hw, py - T * 0.3, hw * 2, T * 0.34);
      x.fillStyle = '#ffd27a'; x.fillRect(px - hw * 0.5, py - T * 0.22, 6, 6);
      x.fillStyle = col; x.beginPath(); x.moveTo(px - hw - 3, py - T * 0.28); x.lineTo(px, py - T * 0.62); x.lineTo(px + hw + 3, py - T * 0.28); x.closePath(); x.fill();
    });
    crystalShape(x, w * 0.5, h * 0.42, T * 0.9, T * 0.28, '#b496f0', 0, false);
    return c;
  });
}
function spriteShrine(T) {
  return Props.get('shrine', T, () => {
    const w = T * 2.4, h = T * 2.2, c = mk(w, h), x = c.getContext('2d'), by = h - T * 0.15;
    x.fillStyle = '#9a9488'; x.fillRect(T * 0.2, by - T * 0.3, w - T * 0.4, T * 0.3);
    x.fillStyle = '#b8b2a4'; x.fillRect(T * 0.35, by - T * 0.45, w - T * 0.7, T * 0.18);
    for (const px of [T * 0.55, w - T * 0.55]) { x.fillStyle = lgrad(x, px - 8, 0, px + 8, 0, [[0, '#d8d2c4'], [1, '#8a8478']]); x.fillRect(px - 8, by - T * 1.5, 16, T * 1.08); }
    x.fillStyle = '#7a4a6a'; x.beginPath(); x.moveTo(T * 0.25, by - T * 1.45); x.lineTo(w / 2, by - T * 2.0); x.lineTo(w - T * 0.25, by - T * 1.45); x.closePath(); x.fill();
    crystalShape(x, w / 2, by - T * 0.45, T * 0.8, T * 0.3, '#8fe8ff', 0, false);
    return c;
  });
}
// the Sunken Spire seen from the coast: a dark sea-stone lighthouse with a crystal lantern
function spriteSpire(T, lit) {
  return Props.get('spire' + (lit ? 'L' : ''), T, () => {
    const w = T * 2.4, h = T * 4.6, c = mk(w, h), x = c.getContext('2d'), cx = w / 2, by = h - T * 0.1;
    x.fillStyle = 'rgba(20,40,60,0.35)'; x.beginPath(); x.ellipse(cx, by - 4, T * 1.1, T * 0.35, 0, 0, TAU); x.fill();
    // base rocks
    x.fillStyle = '#4a5660'; x.beginPath(); x.ellipse(cx, by - T * 0.25, T * 1.05, T * 0.38, 0, 0, TAU); x.fill();
    // tower
    const top = T * 1.1, bw = T * 0.62, tw = T * 0.42;
    x.fillStyle = lgrad(x, cx - bw, 0, cx + bw, 0, [[0, '#7a8a96'], [0.45, '#5a6a78'], [1, '#2e3a48']]);
    x.beginPath(); x.moveTo(cx - bw, by - T * 0.3); x.lineTo(cx - tw, top); x.lineTo(cx + tw, top); x.lineTo(cx + bw, by - T * 0.3); x.closePath(); x.fill();
    // stone courses and seaweed
    x.strokeStyle = 'rgba(20,28,40,0.45)'; x.lineWidth = 1.5;
    for (let i = 1; i < 7; i++) { const y = by - T * 0.3 - i * (by - T * 0.3 - top) / 7, k = i / 7, hw = bw + (tw - bw) * k; x.beginPath(); x.moveTo(cx - hw, y); x.lineTo(cx + hw, y); x.stroke(); }
    x.fillStyle = '#2f6a4a'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(cx - bw * 0.8 + i * bw * 0.32, by - T * 0.45 - (i % 2) * 6, 5, 10, 0, 0, TAU); x.fill(); }
    // door
    x.fillStyle = '#1a1420'; x.beginPath(); x.moveTo(cx - 8, by - T * 0.3); x.lineTo(cx - 8, by - T * 0.75); x.arc(cx, by - T * 0.75, 8, Math.PI, 0); x.lineTo(cx + 8, by - T * 0.3); x.fill();
    // gallery and lantern
    x.fillStyle = '#3a4250'; x.fillRect(cx - tw - 6, top - 6, (tw + 6) * 2, 8);
    const col = lit ? '#bff4ff' : '#4a3a6a';
    x.fillStyle = col; x.fillRect(cx - tw * 0.7, top - T * 0.6, tw * 1.4, T * 0.55);
    x.fillStyle = '#2a2430'; for (let i = 0; i < 3; i++) x.fillRect(cx - tw * 0.7 + i * tw * 0.7 - 1.5, top - T * 0.6, 3, T * 0.55);
    x.fillStyle = '#5a3a4a'; x.beginPath(); x.moveTo(cx - tw - 4, top - T * 0.6); x.lineTo(cx, top - T * 1.0); x.lineTo(cx + tw + 4, top - T * 0.6); x.fill();
    return c;
  });
}
function spriteCaveMouth(T) {
  return Props.get('cavemouth', T, () => {
    const w = T * 1.8, h = T * 1.8, c = mk(w, h), x = c.getContext('2d'), by = h;
    x.fillStyle = '#6a5c4c'; x.beginPath(); x.moveTo(0, by); x.quadraticCurveTo(w * 0.1, T * 0.2, w / 2, T * 0.1); x.quadraticCurveTo(w * 0.9, T * 0.2, w, by); x.closePath(); x.fill();
    x.fillStyle = rgrad(x, w / 2, by - T * 0.3, T * 0.8, [[0, '#4a2a6a'], [0.6, '#140a20'], [1, '#08040e']]);
    x.beginPath(); x.moveTo(w * 0.22, by); x.quadraticCurveTo(w * 0.24, T * 0.55, w / 2, T * 0.5); x.quadraticCurveTo(w * 0.76, T * 0.55, w * 0.78, by); x.closePath(); x.fill();
    x.strokeStyle = '#3a3028'; x.lineWidth = 3; x.stroke();
    return c;
  });
}
function spriteLift(T) {
  return Props.get('lift', T, () => {
    const w = T * 1.3, h = T * 2.1, c = mk(w, h), x = c.getContext('2d'), by = h - T * 0.12;
    x.fillStyle = '#5a3a22'; x.fillRect(T * 0.1, T * 0.2, 6, by - T * 0.2); x.fillRect(w - T * 0.1 - 6, T * 0.2, 6, by - T * 0.2); x.fillRect(T * 0.05, T * 0.15, w - T * 0.1, 8);
    x.fillStyle = '#8a8a8a'; x.beginPath(); x.arc(w / 2, T * 0.25, 9, 0, TAU); x.fill();
    x.strokeStyle = '#c8b080'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2 - 5, T * 0.28); x.lineTo(w / 2 - 5, by - T * 0.4); x.moveTo(w / 2 + 5, T * 0.28); x.lineTo(w / 2 + 5, by - T * 0.4); x.stroke();
    x.fillStyle = lgrad(x, 0, by - T * 0.45, 0, by, [[0, '#a87a4a'], [1, '#6a4422']]); x.fillRect(T * 0.12, by - T * 0.45, w - T * 0.24, T * 0.4);
    x.strokeStyle = 'rgba(40,20,8,0.6)'; x.lineWidth = 1.5; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(T * 0.12 + i * (w - T * 0.24) / 4, by - T * 0.45); x.lineTo(T * 0.12 + i * (w - T * 0.24) / 4, by - T * 0.05); x.stroke(); }
    return c;
  });
}

// ---------------------------------------------------------------- blob layers
function blobLayer(ctx, cells, T, r, fill, rnd, rough = true) {
  const set = new Set(cells.map(([x, y]) => x + ',' + y));
  ctx.beginPath();
  for (const [x, y] of cells) {
    const cx = (x + 0.5) * T, cy = (y + 0.5) * T, rr = r * T * (0.94 + rnd() * 0.12), bw = r * T * 0.92;
    ctx.moveTo(cx + rr, cy); ctx.arc(cx, cy, rr, 0, TAU);
    if (set.has((x + 1) + ',' + y)) ctx.rect(cx, cy - bw, T, bw * 2);
    if (set.has(x + ',' + (y + 1))) ctx.rect(cx - bw, cy, bw * 2, T);
    if (set.has((x + 1) + ',' + y) && set.has(x + ',' + (y + 1)) && set.has((x + 1) + ',' + (y + 1))) ctx.rect(cx, cy, T, T);
    for (const dx of [1, -1]) {
      if (set.has((x + dx) + ',' + (y + 1)) && !set.has((x + dx) + ',' + y) && !set.has(x + ',' + (y + 1))) {
        const ex = cx + dx * T, ey = cy + T, k = bw * 0.72;
        ctx.moveTo(cx + k, cy - dx * k); ctx.lineTo(ex + k, ey - dx * k); ctx.lineTo(ex - k, ey + dx * k); ctx.lineTo(cx - k, cy + dx * k); ctx.closePath();
      }
    }
    if (rough) for (let k = 0; k < 2; k++) {
      const a = rnd() * TAU, d = r * T * (0.55 + rnd() * 0.4), br = T * (0.12 + rnd() * 0.14);
      const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d;
      ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, TAU);
    }
  }
  ctx.fillStyle = fill; ctx.fill();
}

// ---------------------------------------------------------------- map painter
const MapArt = {
  cache: {},
  get(id) { return this.cache[id] || (this.cache[id] = paintMap(id, MAPS[id])); },
  drop(keep) { for (const k in this.cache) if (!keep.includes(k)) delete this.cache[k]; },
};
function paintMap(id, map) {
  const T = map.tile, rows = map.grid, Wt = rows[0].length, Ht = rows.length, ts = map.tileset;
  const leg = LEGEND[ts], rnd = rng(hashStr(id) + 17);
  const edgeKind = ts === 'cave' ? 'wall' : ts === 'world' ? 'mountain' : 'tree';
  // some tiles change with the story: the rockslide is smashed, the tide drains
  const live = k => k === 'tide' ? (S.flags.tideLow ? 'floor' : 'pool') : k === 'rockslide' && S.flags.rockslide ? 'road' : k;
  const kindAt = (x, y) => (x < 0 || y < 0 || x >= Wt || y >= Ht) ? edgeKind : live(leg[rows[y][x]]);
  const cells = k => { const out = []; for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) if (kindAt(x, y) === k) out.push([x, y]); return out; };
  const c = mk(Wt * T, Ht * T), ctx = c.getContext('2d');
  const lights = [], props = [], baked = [], water = [];
  const gimg = Art.mapImg && Art.mapImg[id];
  if (gimg) {
    const g = map.gemini, fw = g.full[0], fh = g.full[1], iw = gimg.naturalWidth || gimg.width, ih = gimg.naturalHeight || gimg.height;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(gimg, g.pad[0] / fw * iw, g.pad[1] / fh * ih, Wt * T / fw * iw, Ht * T / fh * ih, 0, 0, c.width, c.height);
    // the painting shows the drained hall: while the tide is high, flood it with see-through water
    const tide = cells('pool').filter(([x, y]) => leg[rows[y][x]] === 'tide');
    if (tide.length) {
      blobLayer(ctx, tide, T, 0.74, 'rgba(10,40,70,0.45)', rnd);
      ctx.save(); ctx.globalAlpha = 0.6; blobLayer(ctx, tide, T, 0.66, Mat.pattern(ctx, 'pool'), rnd); ctx.restore();
      blobLayer(ctx, tide, T, 0.6, 'rgba(140,220,255,0.12)', rnd);
    }
    return finishMap(id, map, c, ctx, T, Wt, Ht, ts, kindAt, rnd, lights, props, baked, water, true);
  }
  // 1. ground
  const ground = { village: 'grass', forest: 'moss', world: 'wgrass', cave: 'floor' }[ts];
  ctx.fillStyle = Mat.pattern(ctx, ground); ctx.fillRect(0, 0, c.width, c.height);
  const walkableKind = k => !SOLID_KINDS.has(k);
  // 2. ground layers
  if (ts === 'world') {
    // highland under mountains, sand coast, hills
    blobLayer(ctx, cells('mountain'), T, 0.72, Mat.pattern(ctx, 'highland'), rnd);
    blobLayer(ctx, cells('forest'), T, 0.7, Mat.pattern(ctx, 'canopy'), rnd);
    blobLayer(ctx, [...cells('sand'), ...cells('sea')], T, 0.7, Mat.pattern(ctx, 'sand'), rnd);
    for (const [x, y] of cells('hill')) {
      const cx = (x + 0.5 + (rnd() - 0.5) * 0.3) * T, cy = (y + 0.62) * T, hw = T * (0.42 + rnd() * 0.14), hh = T * 0.3;
      ctx.fillStyle = 'rgba(30,60,20,0.35)'; ctx.beginPath(); ctx.ellipse(cx + 4, cy + hh * 0.55, hw * 1.05, hh * 0.45, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = lgrad(ctx, 0, cy - hh, 0, cy + hh * 0.6, [[0, '#a8d878'], [0.55, '#6aa84a'], [1, '#3f7a32']]);
      ctx.beginPath(); ctx.moveTo(cx - hw, cy + hh * 0.5); ctx.bezierCurveTo(cx - hw * 0.8, cy - hh * 1.2, cx + hw * 0.8, cy - hh * 1.2, cx + hw, cy + hh * 0.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(230,250,190,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - hw * 0.6, cy - hh * 0.2); ctx.quadraticCurveTo(cx - hw * 0.2, cy - hh * 0.75, cx + hw * 0.2, cy - hh * 0.62); ctx.stroke();
      ctx.strokeStyle = '#4f8a3a'; ctx.lineWidth = 1.6;
      for (let b = 0; b < 5; b++) { const bx = cx - hw * 0.6 + b * hw * 0.3; ctx.beginPath(); ctx.moveTo(bx, cy + hh * 0.45); ctx.lineTo(bx + (rnd() - 0.5) * 4, cy + hh * 0.1); ctx.stroke(); }
    }
  }
  const pathKind = ts === 'world' ? 'road' : 'path';
  const paths = cells(pathKind);
  if (paths.length) {
    blobLayer(ctx, paths, T, 0.6, ts === 'forest' ? 'rgba(30,20,10,0.35)' : 'rgba(70,50,25,0.35)', rnd);
    ctx.save(); ctx.translate(0, -2); blobLayer(ctx, paths, T, 0.52, Mat.pattern(ctx, ts === 'world' ? 'road' : 'path'), rnd); ctx.restore();
  }
  if (paths.length) {
    ctx.fillStyle = Mat.pattern(ctx, ground);
    for (const [x, y] of paths) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = kindAt(x + dx, y + dy);
      if (nk === pathKind || nk === 'bridge' || nk === 'cobble' || SOLID_KINDS.has(nk)) continue;
      for (let i = 0; i < 3; i++) {
        const t = rnd(), bx = (x + 0.5 + dx * 0.5 + (dx === 0 ? t - 0.5 : 0)) * T, by = (y + 0.5 + dy * 0.5 + (dy === 0 ? t - 0.5 : 0)) * T, br = T * (0.08 + rnd() * 0.12);
        ctx.beginPath(); ctx.arc(bx + dx * br * 0.4, by + dy * br * 0.4, br, 0, TAU); ctx.fill();
      }
    }
  }
  const cob = cells('cobble');
  if (ts === 'village') for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) if (rows[y][x] === 'H' && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => kindAt(x + dx, y + dy) === 'cobble').length >= 1 && map.objects.some(o => o.type === 'heart' && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) cob.push([x, y]);
  if (cob.length) {
    blobLayer(ctx, cob, T, 0.68, '#4a443c', rnd, false);
    blobLayer(ctx, cob, T, 0.62, Mat.pattern(ctx, 'cobble'), rnd, false);
  }
  if (ts === 'cave') {
    blobLayer(ctx, cells('gravel'), T, 0.62, Mat.pattern(ctx, 'gravel'), rnd);
    const rune = cells('rune');
    blobLayer(ctx, rune, T, 0.66, Mat.pattern(ctx, 'rune'), rnd, false);
    for (let i = 0; i < rune.length; i += 9) { const [x, y] = rune[i]; lights.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: T * 2.2, color: '#ff3fd0', a: 0.35, flick: 0.2 }); }
  }
  // water
  const wk = ts === 'world' ? 'sea' : ts === 'cave' ? 'pool' : 'water';
  const wc = cells(wk);
  if (wc.length) {
    const shore = ts === 'cave' ? '#1c2234' : ts === 'world' ? '#c8b27a' : '#6a5a3a';
    blobLayer(ctx, wc, T, 0.74, shore, rnd);
    blobLayer(ctx, wc, T, 0.64, ts === 'cave' ? 'rgba(120,170,230,0.25)' : 'rgba(225,245,255,0.55)', rnd);
    blobLayer(ctx, wc, T, 0.6, Mat.pattern(ctx, wk), rnd);
    const deep = wc.filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => kindAt(x + dx, y + dy) === wk));
    for (const [x, y] of deep) { const cx = (x + 0.5) * T, cy = (y + 0.5) * T; ctx.fillStyle = rgrad(ctx, cx, cy, T * 0.9, [[0, 'rgba(8,24,60,0.16)'], [1, 'rgba(8,24,60,0)']]); ctx.fillRect(cx - T, cy - T, T * 2, T * 2); }
    wc.forEach(([x, y]) => water.push([x, y]));
    if (ts === 'village') for (let i = 0; i < 6; i++) { const [x, y] = wc[Math.floor(rnd() * wc.length)]; const px = (x + rnd()) * T, py = (y + rnd()) * T; ctx.fillStyle = '#5a9a4a'; ctx.beginPath(); ctx.arc(px, py, T * 0.16, 0.3, TAU - 0.3); ctx.lineTo(px, py); ctx.fill(); if (i % 2) { ctx.fillStyle = '#ffb0d0'; ctx.beginPath(); ctx.arc(px + 3, py - 3, 3.5, 0, TAU); ctx.fill(); } }
  }
  // bridges
  for (const [x, y] of cells('bridge')) {
    const vert = !walkableKind(kindAt(x - 1, y)) || !walkableKind(kindAt(x + 1, y)) ? (walkableKind(kindAt(x, y - 1)) || walkableKind(kindAt(x, y + 1))) : false;
    const px = x * T, py = y * T;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + 3, py + 5, T, T);
    ctx.fillStyle = lgrad(ctx, px, py, px + T, py + T, [[0, '#b08050'], [1, '#7a5230']]); ctx.fillRect(px, py, T, T);
    ctx.strokeStyle = 'rgba(50,28,12,0.7)'; ctx.lineWidth = 1.6;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); if (vert) { ctx.moveTo(px, py + i * T / 5); ctx.lineTo(px + T, py + i * T / 5); } else { ctx.moveTo(px + i * T / 5, py); ctx.lineTo(px + i * T / 5, py + T); } ctx.stroke(); }
    ctx.fillStyle = '#5a3a1e';
    if (vert) { ctx.fillRect(px, py, 5, T); ctx.fillRect(px + T - 5, py, 5, T); }
    else { ctx.fillRect(px, py, T, 5); ctx.fillRect(px, py + T - 5, T, 5); }
  }
  // 3. scattered details
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
    const k = kindAt(x, y), px = x * T, py = y * T;
    if (k === 'flowers' || (k === 'grass' && rnd() < 0.12)) {
      const n = k === 'flowers' ? 14 : 3;
      for (let i = 0; i < n; i++) {
        const fx = px + rnd() * T, fy = py + rnd() * T, col = ['#ff8aa8', '#ffe07a', '#ffffff', '#b8a2ff', '#ff9a5a'][Math.floor(rnd() * 5)];
        ctx.fillStyle = '#3a6a2a'; ctx.fillRect(fx - 0.5, fy, 1.2, 4);
        ctx.fillStyle = col; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 2.2, fy + Math.sin(a) * 2.2, 1.8, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(fx, fy, 1.2, 0, TAU); ctx.fill();
      }
    }
    if (k === 'fern' || (k === 'moss' && rnd() < 0.18)) {
      const n = k === 'fern' ? 4 : 1;
      for (let i = 0; i < n; i++) {
        const fx = px + T * (0.2 + rnd() * 0.6), fy = py + T * (0.4 + rnd() * 0.5);
        for (let f = 0; f < 5; f++) {
          const a = -Math.PI / 2 + (f - 2) * 0.45, l = T * (0.25 + rnd() * 0.12);
          ctx.strokeStyle = f % 2 ? '#5a9a48' : '#3f7a3a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + Math.cos(a) * l * 0.6, fy + Math.sin(a) * l * 0.6 - 3, fx + Math.cos(a) * l, fy + Math.sin(a) * l); ctx.stroke();
        }
      }
    }
    if (k === 'shroom') {
      for (let i = 0; i < 3; i++) {
        const fx = px + T * (0.2 + rnd() * 0.6), fy = py + T * (0.5 + rnd() * 0.4), s = 3 + rnd() * 3;
        ctx.fillStyle = '#ece2c8'; ctx.fillRect(fx - 1.2, fy - s, 2.4, s);
        ctx.fillStyle = '#6ae8ff'; ctx.beginPath(); ctx.ellipse(fx, fy - s, s * 1.3, s * 0.8, 0, Math.PI, TAU); ctx.fill();
      }
      lights.push({ x: (x + 0.5) * T, y: (y + 0.7) * T, r: T * 1.1, color: '#5fe0ff', a: 0.55, flick: 0.1 });
    }
    if ((k === 'path' || k === 'road') && rnd() < 0.3) {
      // grass tufts creeping over the edges of paths
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = kindAt(x + dx, y + dy);
        if (nk === k || nk === 'bridge' || nk === 'cobble') continue;
        for (let i = 0; i < 3; i++) {
          const fx = px + T * (dx === 0 ? rnd() : dx > 0 ? 0.92 : 0.08), fy = py + T * (dy === 0 ? rnd() : dy > 0 ? 0.92 : 0.1);
          ctx.strokeStyle = ts === 'forest' ? '#3f7a3a' : '#5f9a44'; ctx.lineWidth = 1.8;
          for (let b = 0; b < 4; b++) { ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + (rnd() - 0.5) * 8, fy - 4 - rnd() * 6); ctx.stroke(); }
        }
      }
    }
    if ((k === 'floor' || k === 'gravel') && rnd() < 0.06) crystalShape(ctx, px + rnd() * T, py + T * (0.5 + rnd() * 0.4), T * (0.2 + rnd() * 0.2), T * 0.1, rnd() < 0.5 ? '#6fe0ff' : '#a77cff', (rnd() - 0.5) * 0.6, false);
  }
  // 4. cave walls (3/4 view)
  if (ts === 'cave') paintCaveWalls(ctx, rows, Wt, Ht, T, kindAt, rnd);
  if (ts === 'cave') { const pr = rng(hashStr(id) + 5); (map.objects || []).filter(o => o.type === 'deco' && o.kind === 'puddle').forEach(o => paintPuddle(ctx, o.x, o.y, T, pr)); }
  paintRails(ctx, map.rails, T);
  return finishMap(id, map, c, ctx, T, Wt, Ht, ts, kindAt, rnd, lights, props, baked, water, false);
}
function finishMap(id, map, c, ctx, T, Wt, Ht, ts, kindAt, rnd, lights, props, baked, water, repainted) {
  const walkableKind = k => !SOLID_KINDS.has(k);
  if (repainted) {
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      const k = kindAt(x, y);
      if (k === 'shroom') lights.push({ x: (x + 0.5) * T, y: (y + 0.7) * T, r: T * 1.1, color: '#5fe0ff', a: 0.55, flick: 0.1 });
      if (k === 'sea' || k === 'water' || k === 'pool') water.push([x, y]);
      if (k === 'rune' && (x * 7 + y * 3) % 9 === 0) lights.push({ x: (x + 0.5) * T, y: (y + 0.5) * T, r: T * 2.2, color: id.startsWith('spire') ? '#3fe0ff' : '#ff3fd0', a: 0.35, flick: 0.2 });
    }
  }
  // 5. props from tiles
  const walkAt = (x, y) => x >= 0 && y >= 0 && x < Wt && y < Ht && walkableKind(kindAt(x, y));
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
    const k = kindAt(x, y);
    if (!PROP_KINDS.has(k)) continue;
    let img = null, ax = (x + 0.5) * T, ay = (y + 0.94) * T;
    const v = Math.floor(rnd() * 8);
    if (k === 'tree') img = spriteTree(T, v, ts === 'forest' ? 'forest' : 'oak');
    else if (k === 'bush') img = spriteBush(T, v);
    else if (k === 'rock') img = spriteRock(T, v % 4, ts === 'cave');
    else if (k === 'crystal') { const col = rnd() < 0.6 ? '#6fe0ff' : '#a77cff'; img = spriteCrystal(T, v % 4, col); lights.push({ x: ax, y: ay - T * 0.6, r: T * 2.4, color: col, a: 0.85, flick: 0.08 }); }
    else if (k === 'mountain') img = spriteMountain(T, v);
    else if (k === 'forest') img = spriteWorldForest(T, v % 4);
    else if (k === 'grove') img = spriteWorldForest(T, 4 + v % 3);
    else if (k === 'rockslide') img = spriteRockslide(T);
    if (!img) continue;
    const big = k === 'tree' || k === 'mountain' || k === 'forest';
    const jx = big ? (rnd() - 0.5) * T * 0.5 : 0, jy = big ? (rnd() - 0.5) * T * 0.3 : 0;
    const interior = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].every(([dx, dy]) => kindAt(x + dx, y + dy) === k);
    if (k === 'mountain' && interior && rnd() < 0.35) continue;
    const sc = big ? (interior && k === 'mountain' ? 0.95 + rnd() * 0.45 : 0.88 + rnd() * 0.24) : 1;
    const p = { img, x: ax + jx, y: ay + jy, s: sc, flip: rnd() < 0.5 && k !== 'mountain', live: k === 'rockslide' };
    // dynamic if the player can stand just above (behind) it
    let dyn = ts === 'village' && (k === 'tree' || k === 'bush') && !interior;
    for (let dy = -2; dy <= -1 && !dyn; dy++) for (let dx = -1; dx <= 1; dx++) if (walkAt(x + dx, y + dy)) { dyn = true; break; }
    p.sway = (k === 'tree' || k === 'bush' || k === 'forest' || k === 'grove') ? 0.02 + rnd() * 0.015 : 0;
    p.ph = rnd() * TAU;
    (dyn ? props : baked).push(p);
  }
  // soft shadows under everything
  const shadow = p => { ctx.fillStyle = 'rgba(10,20,10,0.28)'; ctx.beginPath(); ctx.ellipse(p.x + T * 0.12, p.y - T * 0.04, p.img.width * 0.36 * (p.s || 1), T * 0.22, 0, 0, TAU); ctx.fill(); };
  if (repainted) {
    // the painting shows the cleared road: draw the rockslide on top until it is smashed
    baked.filter(p => p.live).forEach(p => { p.s = 1.5; shadow(p); drawProp(ctx, p); });
    props.forEach(p => { if (!p.live) { p.img = stencilProp(c, p); p.s = 1; p.flip = false; } });
  }
  else {
    [...baked, ...props].forEach(shadow);
    baked.sort((a, b) => a.y - b.y).forEach(p => drawProp(ctx, p));
  }
  return { canvas: c, props, lights, water, T, Wt, Ht, kindAt, repainted };
}
function drawProp(ctx, p, t) {
  const im = p.img, s = p.s || 1, w = im.width * s, h = im.height * s;
  if (t !== undefined && p.sway) {
    const sh = Math.sin(t * 1.4 + p.ph) * p.sway + Math.sin(t * 3.1 + p.ph * 2) * p.sway * 0.3;
    ctx.save(); ctx.translate(p.x, p.y); ctx.transform(1, 0, sh, 1, 0, 0);
    if (p.flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return;
  }
  if (p.flip) { ctx.save(); ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, p.y - h, w, h); ctx.restore(); }
  else ctx.drawImage(im, p.x - w / 2, p.y - h, w, h);
}
function paintCaveWalls(ctx, rows, Wt, Ht, T, kindAt, rnd) {
  const isW = (x, y) => { const k = kindAt(x, y); return k === 'wall' || k === 'secret'; };
  const ceil = Mat.pattern(ctx, 'ceiling'), face = Mat.pattern(ctx, 'face');
  // floor variation: lighter worn patches and damp spots
  for (let i = 0; i < Wt * Ht * 0.08; i++) {
    const x = Math.floor(rnd() * Wt), y = Math.floor(rnd() * Ht);
    if (isW(x, y)) continue;
    const cx = (x + rnd()) * T, cy = (y + rnd()) * T, rr = T * (0.4 + rnd() * 0.8);
    ctx.fillStyle = rgrad(ctx, cx, cy, rr, [[0, rnd() < 0.5 ? 'rgba(120,140,190,0.16)' : 'rgba(10,14,26,0.22)'], [1, 'rgba(0,0,0,0)']]);
    ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  // floor ambient occlusion first
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
    if (isW(x, y)) continue;
    const px = x * T, py = y * T;
    if (isW(x, y - 1)) { ctx.fillStyle = lgrad(ctx, 0, py, 0, py + T * 0.5, [[0, 'rgba(0,0,8,0.55)'], [1, 'rgba(0,0,8,0)']]); ctx.fillRect(px, py, T, T * 0.5); }
    if (isW(x - 1, y)) { ctx.fillStyle = lgrad(ctx, px, 0, px + T * 0.3, 0, [[0, 'rgba(0,0,8,0.45)'], [1, 'rgba(0,0,8,0)']]); ctx.fillRect(px, py, T * 0.3, T); }
    if (isW(x + 1, y)) { ctx.fillStyle = lgrad(ctx, px + T, 0, px + T * 0.7, 0, [[0, 'rgba(0,0,8,0.45)'], [1, 'rgba(0,0,8,0)']]); ctx.fillRect(px + T * 0.7, py, T * 0.3, T); }
  }
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
    if (!isW(x, y)) continue;
    const px = x * T, py = y * T, secret = kindAt(x, y) === 'secret';
    ctx.fillStyle = ceil; ctx.fillRect(px, py, T, T);
    const below = !isW(x, y + 1);
    if (below) {
      const fh = T * 0.96, fy = py + T - fh;
      ctx.fillStyle = face; ctx.fillRect(px, fy, T, fh);
      ctx.fillStyle = lgrad(ctx, 0, fy, 0, py + T, [[0, 'rgba(190,200,240,0.22)'], [0.25, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,12,0.5)']]); ctx.fillRect(px, fy, T, fh);
      ctx.strokeStyle = 'rgba(150,160,200,0.18)'; ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const sy = fy + fh * (0.25 + k * 0.22) + (rnd() - 0.5) * 4; ctx.beginPath(); ctx.moveTo(px, sy); ctx.quadraticCurveTo(px + T / 2, sy + (rnd() - 0.5) * 6, px + T, sy + (rnd() - 0.5) * 4); ctx.stroke(); }
      if (rnd() < 0.18) { const gx = px + rnd() * T, gy = fy + fh * (0.3 + rnd() * 0.5); for (let k = 0; k < 4; k++) { ctx.fillStyle = rnd() < 0.5 ? '#8ff0ff' : '#c8a8ff'; ctx.beginPath(); ctx.arc(gx + (rnd() - 0.5) * 12, gy + (rnd() - 0.5) * 8, 1.4 + rnd() * 1.6, 0, TAU); ctx.fill(); } }
      if (rnd() < 0.25) { ctx.fillStyle = 'rgba(70,120,70,0.35)'; ctx.beginPath(); ctx.ellipse(px + rnd() * T, fy + 4, 8 + rnd() * 8, 3, 0, 0, TAU); ctx.fill(); }
      // rocky lip
      ctx.fillStyle = ceil;
      for (let i = 0; i < 3; i++) { const bx = px + (i + rnd() * 0.8) * T / 3, br = T * (0.08 + rnd() * 0.1); ctx.beginPath(); ctx.arc(bx, fy, br, 0, Math.PI); ctx.fill(); }
      ctx.strokeStyle = 'rgba(200,210,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, fy + 1); ctx.lineTo(px + T, fy + 1); ctx.stroke();
      // rubble at the foot
      for (let i = 0; i < 2; i++) { const bx = px + rnd() * T, br = 2 + rnd() * 4; ctx.fillStyle = '#3a4058'; ctx.beginPath(); ctx.ellipse(bx, py + T + 1, br * 1.4, br, 0, 0, TAU); ctx.fill(); }
      if (secret) {
        ctx.strokeStyle = 'rgba(20,10,30,0.9)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(px + T * 0.5, fy + 4); ctx.lineTo(px + T * 0.42, fy + fh * 0.4); ctx.lineTo(px + T * 0.58, fy + fh * 0.65); ctx.lineTo(px + T * 0.48, py + T); ctx.moveTo(px + T * 0.42, fy + fh * 0.4); ctx.lineTo(px + T * 0.25, fy + fh * 0.55); ctx.stroke();
        ctx.strokeStyle = 'rgba(160,220,255,0.3)'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    if (!isW(x, y - 1)) {
      ctx.fillStyle = ceil; for (let i = 0; i < 3; i++) { const bx = px + (i + rnd() * 0.8) * T / 3, br = T * (0.07 + rnd() * 0.08); ctx.beginPath(); ctx.arc(bx, py, br, Math.PI, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(170,180,230,0.25)'; ctx.fillRect(px, py, T, 3);
    }
    for (const dx of [-1, 1]) if (!isW(x + dx, y)) {
      ctx.fillStyle = ceil;
      for (let i = 0; i < 2; i++) { const by = py + (0.15 + rnd() * 0.5) * T, br = T * (0.06 + rnd() * 0.08); ctx.beginPath(); ctx.arc(dx > 0 ? px + T : px, by, br, 0, TAU); ctx.fill(); }
    }
    if (!isW(x - 1, y)) { ctx.fillStyle = 'rgba(170,180,230,0.16)'; ctx.fillRect(px, py, 3, below ? T * 0.26 : T); }
    if (!isW(x + 1, y)) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + T - 3, py, 3, T); }
  }
}

// ============================================================
//  Detail props (village life and old mine)
// ============================================================
function spriteBarrel(T) {
  return Props.get('barrel', T, () => {
    const w = T * 0.72, h = T * 0.95, c = mk(w, h), x = c.getContext('2d'), cx = w / 2;
    x.fillStyle = lgrad(x, 0, 0, w, 0, [[0, '#9a6a3a'], [0.35, '#c08a50'], [1, '#5a3a1e']]);
    x.beginPath(); x.moveTo(cx - w * 0.4, h * 0.2); x.quadraticCurveTo(cx - w * 0.52, h * 0.58, cx - w * 0.4, h * 0.96); x.lineTo(cx + w * 0.4, h * 0.96); x.quadraticCurveTo(cx + w * 0.52, h * 0.58, cx + w * 0.4, h * 0.2); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(50,28,12,0.55)'; x.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(cx + i * w * 0.15, h * 0.22); x.quadraticCurveTo(cx + i * w * 0.19, h * 0.58, cx + i * w * 0.15, h * 0.95); x.stroke(); }
    x.strokeStyle = '#3a3a40'; x.lineWidth = 3;
    for (const yy of [0.36, 0.8]) { x.beginPath(); x.moveTo(cx - w * 0.47, h * yy); x.quadraticCurveTo(cx, h * yy + 4, cx + w * 0.47, h * yy); x.stroke(); }
    x.fillStyle = lgrad(x, 0, h * 0.08, 0, h * 0.3, [[0, '#d8a868'], [1, '#9a6a3a']]); x.beginPath(); x.ellipse(cx, h * 0.2, w * 0.4, h * 0.11, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(60,34,14,0.6)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, h * 0.2, w * 0.26, h * 0.06, 0, 0, TAU); x.stroke();
    return c;
  });
}
function spriteCrate(T) {
  return Props.get('crate', T, () => {
    const w = T * 0.86, h = T * 0.92, c = mk(w, h), x = c.getContext('2d'), top = h * 0.28;
    x.fillStyle = lgrad(x, 0, 0, 0, top, [[0, '#d8a868'], [1, '#b0804a']]); x.beginPath(); x.moveTo(w * 0.06, top); x.lineTo(w * 0.16, 2); x.lineTo(w * 0.94, 2); x.lineTo(w * 0.94, top); x.closePath(); x.fill();
    x.fillStyle = lgrad(x, 0, top, w, h, [[0, '#a8743e'], [1, '#6a4422']]); x.fillRect(w * 0.06, top, w * 0.88, h - top - 2);
    x.strokeStyle = '#4a2c14'; x.lineWidth = 3; x.strokeRect(w * 0.06 + 1.5, top + 1.5, w * 0.88 - 3, h - top - 5);
    x.beginPath(); x.moveTo(w * 0.08, top + 2); x.lineTo(w * 0.92, h - 4); x.moveTo(w * 0.92, top + 2); x.lineTo(w * 0.08, h - 4); x.stroke();
    x.strokeStyle = 'rgba(40,20,8,0.4)'; x.lineWidth = 1.2; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(w * 0.06, top + i * (h - top) / 4); x.lineTo(w * 0.94, top + i * (h - top) / 4); x.stroke(); }
    return c;
  });
}
function spriteBench(T) {
  return Props.get('bench', T, () => {
    const w = T * 1.9, h = T * 0.95, c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = '#4a2c14'; for (const lx of [w * 0.12, w * 0.85]) { x.fillRect(lx, h * 0.5, 6, h * 0.48); }
    x.fillStyle = lgrad(x, 0, h * 0.1, 0, h * 0.35, [[0, '#b8844a'], [1, '#8a5a2e']]); x.fillRect(w * 0.06, h * 0.08, w * 0.88, h * 0.12); x.fillRect(w * 0.06, h * 0.24, w * 0.88, h * 0.1);
    x.fillStyle = lgrad(x, 0, h * 0.45, 0, h * 0.62, [[0, '#c8945a'], [1, '#8a5a2e']]); x.fillRect(w * 0.04, h * 0.45, w * 0.92, h * 0.16);
    x.fillStyle = '#5a3a1e'; for (const lx of [w * 0.1, w * 0.86]) x.fillRect(lx, h * 0.06, 5, h * 0.42);
    return c;
  });
}
function spriteFlowerbed(T) {
  return Props.get('flowerbed', T, () => {
    const w = T * 1.95, h = T * 0.9, c = mk(w, h), x = c.getContext('2d'), r = rng(808);
    x.fillStyle = lgrad(x, 0, h * 0.55, 0, h, [[0, '#9a6a3a'], [1, '#5a3a1e']]); x.fillRect(2, h * 0.55, w - 4, h * 0.42);
    x.fillStyle = '#3a2416'; x.beginPath(); x.ellipse(w / 2, h * 0.56, w * 0.47, h * 0.14, 0, 0, TAU); x.fill();
    for (let i = 0; i < 34; i++) {
      const fx = w * 0.08 + r() * w * 0.84, fy = h * 0.18 + r() * h * 0.42;
      x.strokeStyle = '#3f7a32'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + (r() - 0.5) * 3, h * 0.56); x.stroke();
      const col = ['#ff6a8a', '#ffd24a', '#ffffff', '#b88aff', '#ff9a4a'][Math.floor(r() * 5)];
      x.fillStyle = col; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; x.beginPath(); x.arc(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6, 2.2, 0, TAU); x.fill(); }
      x.fillStyle = '#ffe23a'; x.beginPath(); x.arc(fx, fy, 1.4, 0, TAU); x.fill();
    }
    return c;
  });
}
function spriteFence(T, wT) {
  return Props.get('fence_' + wT, T, () => {
    const w = wT * T, h = T * 0.8, c = mk(w, h), x = c.getContext('2d');
    x.fillStyle = lgrad(x, 0, h * 0.25, 0, h * 0.42, [[0, '#c89a62'], [1, '#8a603a']]); x.fillRect(0, h * 0.25, w, h * 0.12); x.fillRect(0, h * 0.58, w, h * 0.12);
    for (let i = 0; i <= wT * 2; i++) {
      const px = i * T / 2 + 2; x.fillStyle = lgrad(x, px - 4, 0, px + 4, 0, [[0, '#b8844a'], [1, '#6a4422']]);
      x.beginPath(); x.moveTo(px - 4, h); x.lineTo(px - 4, h * 0.12); x.lineTo(px, h * 0.02); x.lineTo(px + 4, h * 0.12); x.lineTo(px + 4, h); x.closePath(); x.fill();
    }
    return c;
  });
}
function spriteCart(T) {
  return Props.get('cart', T, () => {
    const w = T * 2.1, h = T * 1.4, c = mk(w, h), x = c.getContext('2d'), r = rng(9);
    x.fillStyle = '#e8c860'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(w * 0.2 + r() * w * 0.6, h * 0.25 + r() * h * 0.22, 10, 6, r() * 3, 0, TAU); x.fill(); }
    x.strokeStyle = '#c8a040'; x.lineWidth = 1.4; for (let i = 0; i < 30; i++) { const px = w * 0.2 + r() * w * 0.6, py = h * 0.2 + r() * h * 0.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 12, py - 6); x.stroke(); }
    x.fillStyle = lgrad(x, 0, h * 0.42, 0, h * 0.72, [[0, '#a8743e'], [1, '#6a4422']]); x.fillRect(w * 0.12, h * 0.42, w * 0.76, h * 0.28);
    x.strokeStyle = '#4a2c14'; x.lineWidth = 2; x.strokeRect(w * 0.12, h * 0.42, w * 0.76, h * 0.28);
    x.fillStyle = '#5a3a1e'; x.fillRect(w * 0.86, h * 0.55, w * 0.14, 5);
    for (const wx of [w * 0.26, w * 0.74]) { x.fillStyle = '#4a2c14'; x.beginPath(); x.arc(wx, h * 0.78, h * 0.18, 0, TAU); x.fill(); x.strokeStyle = '#8a5a2e'; x.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; x.beginPath(); x.moveTo(wx - Math.cos(a) * h * 0.15, h * 0.78 - Math.sin(a) * h * 0.15); x.lineTo(wx + Math.cos(a) * h * 0.15, h * 0.78 + Math.sin(a) * h * 0.15); x.stroke(); } }
    return c;
  });
}
function spriteMinecart(T) {
  return Props.get('minecart', T, () => {
    const w = T * 1.05, h = T * 1.0, c = mk(w, h), x = c.getContext('2d');
    crystalShape(x, w * 0.35, h * 0.42, T * 0.35, T * 0.16, '#6fe0ff', -0.3, false);
    crystalShape(x, w * 0.6, h * 0.42, T * 0.42, T * 0.18, '#a77cff', 0.2, false);
    x.fillStyle = '#3a3a44'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(w * 0.25 + i * w * 0.1, h * 0.4, 6, 4, 0, 0, TAU); x.fill(); }
    x.fillStyle = lgrad(x, 0, h * 0.36, 0, h * 0.8, [[0, '#7a7a88'], [1, '#3a3a46']]);
    x.beginPath(); x.moveTo(w * 0.05, h * 0.36); x.lineTo(w * 0.95, h * 0.36); x.lineTo(w * 0.85, h * 0.8); x.lineTo(w * 0.15, h * 0.8); x.closePath(); x.fill();
    x.strokeStyle = '#2a2a32'; x.lineWidth = 2; x.stroke();
    x.strokeStyle = 'rgba(200,200,220,0.4)'; x.beginPath(); x.moveTo(w * 0.08, h * 0.4); x.lineTo(w * 0.92, h * 0.4); x.stroke();
    x.fillStyle = '#1a1a20'; for (const wx of [w * 0.28, w * 0.72]) { x.beginPath(); x.arc(wx, h * 0.84, h * 0.1, 0, TAU); x.fill(); }
    return c;
  });
}
function spriteStalagmite(T, v) {
  return Props.get('stalag_' + v, T, () => {
    const r = rng(1300 + v), w = T * 0.95, h = T * 1.35, c = mk(w, h), x = c.getContext('2d');
    const n = 2 + (v % 2);
    for (let i = 0; i < n; i++) {
      const cx = w * (0.3 + 0.4 * i / Math.max(1, n - 1)) + (r() - 0.5) * 6, hh = h * (0.5 + r() * 0.45) * (i === 0 ? 1 : 0.75), bw = T * (0.18 + r() * 0.08);
      x.fillStyle = lgrad(x, cx - bw, 0, cx + bw, 0, [[0, '#7a80a0'], [0.45, '#4e546e'], [1, '#262a3a']]);
      x.beginPath(); x.moveTo(cx - bw, h - 2); x.quadraticCurveTo(cx - bw * 0.5, h - hh * 0.5, cx + (r() - 0.5) * 4, h - hh); x.quadraticCurveTo(cx + bw * 0.5, h - hh * 0.5, cx + bw, h - 2); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(200,210,255,0.3)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx - bw * 0.5, h - 6); x.quadraticCurveTo(cx - bw * 0.3, h - hh * 0.5, cx, h - hh + 4); x.stroke();
    }
    return c;
  });
}
function spriteShrooms(T, v) {
  return Props.get('shrooms_' + v, T, () => {
    const r = rng(1500 + v), w = T * 0.9, h = T * 0.7, c = mk(w, h), x = c.getContext('2d');
    const col = v % 2 ? '#7ae8ff' : '#c89aff';
    for (let i = 0; i < 4; i++) {
      const fx = w * (0.2 + r() * 0.6), fy = h * (0.6 + r() * 0.35), s = 4 + r() * 6;
      x.fillStyle = '#e8e0d0'; x.fillRect(fx - 1.5, fy - s * 1.4, 3, s * 1.4);
      x.fillStyle = lgrad(x, 0, fy - s * 2.2, 0, fy - s * 1.2, [[0, '#ffffff'], [0.35, col], [1, shade(col, -0.35)]]);
      x.beginPath(); x.ellipse(fx, fy - s * 1.4, s * 1.4, s * 0.9, 0, Math.PI, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(fx - s * 0.4, fy - s * 1.8, 1.5, 0, TAU); x.fill();
    }
    return c;
  });
}
function paintRails(ctx, path, T) {
  if (!path || path.length < 2) return;
  const pts = path.map(([x, y]) => [(x + 0.5) * T, (y + 0.5) * T]);
  ctx.save();
  // sleepers
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (let k = 0; k < 3; k++) {
      const t = k / 3, sx = ax + dx * t, sy = ay + dy * t;
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 7; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(sx - nx * T * 0.3, sy - ny * T * 0.3); ctx.lineTo(sx + nx * T * 0.3, sy + ny * T * 0.3); ctx.stroke();
    }
  }
  // rails
  for (const side of [-1, 1]) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = pts[Math.max(0, i - 1)], [qx, qy] = pts[Math.min(pts.length - 1, i + 1)], dx = qx - px, dy = qy - py, L = Math.hypot(dx, dy) || 1;
      const ox = -dy / L * T * 0.2 * side, oy = dx / L * T * 0.2 * side;
      i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy);
    });
    ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(190,195,215,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
}
function paintPuddle(ctx, x, y, T, r) {
  const cx = (x + 0.5) * T + (r() - 0.5) * T * 0.4, cy = (y + 0.6) * T, w = T * (0.35 + r() * 0.3), h = w * 0.45;
  ctx.fillStyle = 'rgba(8,14,30,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy, w, h, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = lgrad(ctx, 0, cy - h, 0, cy + h, [[0, 'rgba(120,170,230,0.35)'], [1, 'rgba(40,70,120,0.1)']]); ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.85, h * 0.75, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(200,230,255,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(cx - w * 0.2, cy - h * 0.2, w * 0.4, h * 0.25, 0, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
}
function stencilProp(src, p) {
  const im = p.img, s = p.s || 1, w = Math.round(im.width * s), h = Math.round(im.height * s);
  const c2 = mk(w, h), x = c2.getContext('2d');
  x.drawImage(src, p.x - w / 2, p.y - h, w, h, 0, 0, w, h);
  x.globalCompositeOperation = 'destination-in';
  if (p.flip) { x.translate(w, 0); x.scale(-1, 1); }
  x.drawImage(im, 0, 0, w, h);
  return c2;
}
