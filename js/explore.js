'use strict';
// ============================================================
//  EXPLORE: top-down maps (world map, village, forest, caves)
//  tile movement, tap-to-walk, NPCs, lighting, encounters
// ============================================================
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SOLID_OBJ = new Set(['house', 'heart', 'stall', 'well', 'lamp', 'save', 'sign', 'chest', 'town', 'shrine', 'boss', 'lift', 'draw', 'spire', 'wheel', 'rockslide', 'barrel', 'crate', 'bench', 'flowerbed', 'fence', 'cart', 'minecart', 'stalagmite']);
// objects already painted into a Gemini repaint (only their glows are drawn at runtime)
const PAINTED_TYPES = new Set(['house', 'heart', 'stall', 'well', 'lamp', 'sign', 'town', 'shrine', 'cave', 'barrel', 'crate', 'bench', 'flowerbed', 'fence', 'cart', 'minecart', 'stalagmite', 'support', 'lift', 'deco', 'spire']);
const FX = {
  dusk: { tilt: 0.8, bloom: 0.2, grade: ['#ffc8a0', '#a890e8'], gradeA: 0.42, vig: 0.5 },
  day: { tilt: 1.0, bloom: 0.1, grade: ['#fff2dc', '#dce8ff'], gradeA: 0.35, vig: 0.32 },
  forest: { tilt: 0.85, bloom: 0.2, grade: ['#fff0c0', '#9ad0b0'], gradeA: 0.35, vig: 0.45 },
  cave: { tilt: 0.55, bloom: 0.3, grade: ['#b8dcff', '#6a68b0'], gradeA: 0.4, vig: 0.55 },
  deep: { tilt: 0.55, bloom: 0.34, grade: ['#ffb8f0', '#6a3890'], gradeA: 0.4, vig: 0.6 },
  tide: { tilt: 0.6, bloom: 0.3, grade: ['#c8f4ff', '#3a7a98'], gradeA: 0.36, vig: 0.5 },
};
const POST = {
  ready: false, off: false, manual: false, n: 0, acc: 0,
  load() { try { const v = localStorage.getItem('shardlight_fx'); if (v) { this.manual = true; this.off = v === 'low'; } } catch (e) { } },
  set(low) { this.off = low; this.manual = true; try { localStorage.setItem('shardlight_fx', low ? 'low' : 'high'); } catch (e) { } },
  watch(dt) {
    if (this.manual || this.n > 240) return;
    this.n++; if (this.n > 60) this.acc += dt;
    if (this.n === 240 && this.acc / 180 > 0.034) this.off = true;
  },
  init() {
    if (this.ready) return; this.ready = true;
    this.b1 = mk(W / 4, H / 4); this.b2 = mk(W / 8, H / 8); this.b3 = mk(W / 8, H / 8); this.mix = mk(W / 2, H / 2);
    const m = this.mask = mk(W / 2, H / 2), x = m.getContext('2d');
    x.fillStyle = lgrad(x, 0, 0, 0, H / 2, [[0, 'rgba(0,0,0,1)'], [0.26, 'rgba(0,0,0,0)'], [0.76, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]);
    x.fillRect(0, 0, W / 2, H / 2);
    const v = this.vig = mk(W, H), y = v.getContext('2d');
    y.fillStyle = rgrad(y, W / 2, H / 2, W * 0.72, [[0, 'rgba(0,0,10,0)'], [0.55, 'rgba(0,0,10,0)'], [1, 'rgba(0,0,10,1)']]); y.fillRect(0, 0, W, H);
  },
  apply(ctx, mode) {
    const f = FX[mode]; if (!f || POST.off) return;
    this.init();
    const s = G.scale * G.dpr, src = G.canvas;
    const b1 = this.b1.getContext('2d'), b2 = this.b2.getContext('2d'), mx = this.mix.getContext('2d');
    b1.drawImage(src, G.ox * G.dpr, G.oy * G.dpr, W * s, H * s, 0, 0, W / 4, H / 4);
    b2.drawImage(this.b1, 0, 0, W / 8, H / 8);
    // bright-pass: multiplying the image by itself keeps only the lights
    const b3 = this.b3.getContext('2d');
    b3.globalCompositeOperation = 'source-over'; b3.drawImage(this.b2, 0, 0);
    b3.globalCompositeOperation = 'multiply'; b3.drawImage(this.b2, 0, 0); b3.drawImage(this.b2, 0, 0); b3.drawImage(this.b2, 0, 0);
    // tilt-shift: blurred copy at the top and bottom of the screen
    mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, W / 2, H / 2);
    mx.drawImage(this.b2, 0, 0, W / 2, H / 2);
    mx.globalCompositeOperation = 'destination-in'; mx.drawImage(this.mask, 0, 0);
    ctx.save();
    ctx.globalAlpha = f.tilt; ctx.drawImage(this.mix, 0, 0, W, H);
    // soft bloom
    ctx.globalAlpha = Math.min(1, f.bloom * 2.6); ctx.globalCompositeOperation = 'screen'; ctx.drawImage(this.b3, 0, 0, W, H);
    // colour grade
    ctx.globalAlpha = f.gradeA; ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, f.grade[0]], [1, f.grade[1]]]); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = f.vig; ctx.drawImage(this.vig, 0, 0);
    ctx.restore();
  },
};
let FOG = null;
function fogLayer() {
  if (FOG) return FOG;
  const S2 = 512, c = mk(S2, S2), x = c.getContext('2d'), r = rng(31);
  for (let i = 0; i < 40; i++) { const px = r() * S2, py = r() * S2, rad = 40 + r() * 90; wrapDraw(S2, px, py, rad, (X, Y) => { x.fillStyle = rgrad(x, X, Y, rad, [[0, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(X - rad, Y - rad, rad * 2, rad * 2); }); }
  return (FOG = c);
}
const PRICES = { potion: 40, hipotion: 120, feather: 150, tonic: 100, megatonic: 380 };
const SHOPS = {
  brindle: { name: 'Mira\'s Stall', art: 'npc_mira', who: 'mira', quote: '"Everything a hero needs, nothing a hero doesn\'t!"', items: ['potion', 'hipotion', 'feather', 'tonic'] },
  saltmere: { name: 'Dorran\'s Catch & Cure', art: 'npc_dorran', who: 'dorran', quote: '"Fresh from the sea. Cures what ails ye!"', items: ['potion', 'hipotion', 'feather', 'tonic', 'megatonic'] },
};
const INN_PRICE = 30;

class Dialogue {
  constructor(lines, onDone) {
    this.lines = lines || []; this.i = -1; this.onDone = onDone; this.cur = null; this.shown = 0; this.special = null; this.done = false;
    this.next();
  }
  next() {
    this.i++;
    while (this.i < this.lines.length && !Array.isArray(this.lines[this.i])) {
      const o = this.lines[this.i];
      if (o.do) o.do(S);
      if (o.sfx) Sound.sfx(o.sfx);
      if (o.shake) shake(o.shake);
      if (o.fx && G.scene && G.scene.dlgFx) G.scene.dlgFx(o);
      if (o.battle || o.ending || o.ending2 || o.card || o.card2 || o.shop || o.inn) { this.special = o; this.i = this.lines.length; break; }
      if (o.note) { this.cur = { who: null, text: o.note }; this.shown = 0; return; }
      this.i++;
    }
    if (this.i >= this.lines.length) { this.cur = null; this.done = true; if (this.onDone) this.onDone(this.special); return; }
    const [who, text] = this.lines[this.i];
    this.cur = { who, text }; this.shown = 0;
  }
  update(dt) {
    if (!this.cur) return;
    const before = Math.floor(this.shown);
    this.shown = Math.min(this.cur.text.length, this.shown + dt * 60);
    if (Math.floor(this.shown) !== before && Math.floor(this.shown) % 3 === 0 && this.shown < this.cur.text.length) Sound.sfx('talk');
  }
  tap() {
    if (!this.cur) return;
    if (this.shown < this.cur.text.length) this.shown = this.cur.text.length;
    else { Sound.sfx('cursor'); this.next(); }
  }
  draw(ctx) {
    if (!this.cur) return;
    const sp = this.cur.who ? SPEAKERS[this.cur.who] : null;
    const bx = sp ? 212 : 140, by = 518, bw = sp ? 1040 : 1000, bh = 176;
    const INK = '#3b2614', NOTE = '#6e3a16';
    if (sp) {
      const pr = Art.portrait(sp.art), px = 24, py = by, ps = 176, b = 11;
      UI.parchment(ctx, px, py, ps, ps, { r: 18, frame: 11, rule: false, fill: rgrad(ctx, px + ps / 2, py + ps * 0.42, ps * 0.62, [[0, '#f6ead0'], [1, '#d9c193']]) });
      ctx.save(); UI.rr(ctx, px + b, py + b, ps - 2 * b, ps - 2 * b, 11); ctx.clip();
      ctx.drawImage(pr, px + b - 2, py + b - 2, ps - 2 * b + 4, ps - 2 * b + 4);
      ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, px + b, py + b, ps - 2 * b, ps - 2 * b, 11); ctx.stroke();
    }
    UI.parchment(ctx, bx, by, bw, bh, { r: 18 });
    if (sp) {
      ctx.font = `800 22px ${FONT}`; const nw = ctx.measureText(sp.name).width + 62, tx = bx + 26, ty = by - 22, th = 40;
      ctx.save();
      ctx.shadowColor = 'rgba(25,14,4,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = lgrad(ctx, 0, ty, 0, ty + th, [[0, '#9a7646'], [1, '#6a4b28']]); UI.rr(ctx, tx, ty, nw, th, 10); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 2; ctx.strokeStyle = '#3e2914'; UI.rr(ctx, tx + 1, ty + 1, nw - 2, th - 2, 10); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,232,190,0.45)'; UI.rr(ctx, tx + 3.5, ty + 3.5, nw - 7, th - 7, 7); ctx.stroke();
      const gx = tx + 20, gy = ty + th / 2;
      ctx.fillStyle = sp.color; ctx.beginPath(); ctx.arc(gx, gy, 6.5, 0, TAU); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#2e1e0e'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(gx - 2, gy - 2, 2, 0, TAU); ctx.fill();
      ctx.restore();
      UI.text(ctx, sp.name, tx + 36, ty + th / 2 + 1, { size: 22, weight: 800, color: '#fff1d4', shadowColor: 'rgba(30,16,4,0.85)', blur: 2 });
    }
    const lines = UI.wrap(ctx, this.cur.text, bw - 76, 28, 600);
    let left = Math.floor(this.shown);
    lines.forEach((l, i) => {
      const part = l.slice(0, Math.max(0, left)); left -= l.length + 1;
      UI.text(ctx, part, bx + 40, by + 50 + i * 40, { size: 28, weight: 600, color: this.cur.who ? INK : NOTE, shadowColor: 'rgba(255,250,232,0.75)', blur: 0, shadowY: 1.5 });
    });
    if (this.shown >= this.cur.text.length) {
      const ay = by + bh - 28 + Math.sin(G.t * 6) * 4, ax = bx + bw - 40;
      ctx.fillStyle = '#8a5a24'; ctx.strokeStyle = '#3e2914'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ax - 10, ay - 7); ctx.lineTo(ax + 10, ay - 7); ctx.lineTo(ax, ay + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
}

let LIGHT_MASK = null;
function lightMask() {
  if (LIGHT_MASK) return LIGHT_MASK;
  const c = mk(256, 256), x = c.getContext('2d');
  x.fillStyle = rgrad(x, 128, 128, 128, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.85)'], [0.7, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]);
  x.fillRect(0, 0, 256, 256);
  return (LIGHT_MASK = c);
}
let CLOUDS = null;
function cloudLayer() {
  if (CLOUDS) return CLOUDS;
  const S2 = 1024, c = mk(S2, S2), x = c.getContext('2d'), r = rng(77);
  for (let i = 0; i < 26; i++) {
    const cx = r() * S2, cy = r() * S2;
    for (let k = 0; k < 6; k++) {
      const px = cx + (r() - 0.5) * 220, py = cy + (r() - 0.5) * 90, rad = 60 + r() * 90;
      wrapDraw(S2, px, py, rad, (X, Y) => { x.fillStyle = rgrad(x, X, Y, rad, [[0, 'rgba(10,20,40,0.5)'], [1, 'rgba(10,20,40,0)']]); x.fillRect(X - rad, Y - rad, rad * 2, rad * 2); });
    }
  }
  return (CLOUDS = c);
}

class ExploreScene {
  constructor(id, at, opts = {}) {
    this.id = id; this.map = MAPS[id]; this.art = MapArt.get(id); this.T = this.map.tile;
    this.Wt = this.art.Wt; this.Ht = this.art.Ht;
    S.scene = id;
    this.objs = this.map.objects.filter(o => o.type !== 'npc').map(o => Object.assign({ w: 1, h: 1 }, o));
    this.npcs = this.map.objects.filter(o => o.type === 'npc').map(o => Object.assign({}, o, { fx: o.x, fy: o.y, moving: false, t: 0, home: [o.x, o.y], timer: rand(1.5, 4), face: -1, dir: 'down', from: null, to: null }));
    const sp = at || this.map.spawn;
    this.p = { x: sp[0], y: sp[1], fx: sp[0], fy: sp[1], moving: false, t: 0, from: null, to: null, dir: opts.dir || 'down', face: opts.face || -1, walkT: 0, path: [], pending: null };
    this.ps = new PSystem(); this.fl = new Floaters();
    this.light = mk(W, H); this.lctx = this.light.getContext('2d');
    this.dlg = null; this.menu = null; this.chooser = null; this.shop = null; this.card = null; this.locked = false;
    this.nameT = opts.quiet ? 0 : 3.2; this.dpUsed = {}; this.opts = opts;
    this.encLeft = this.map.enc ? randi(this.map.enc.min, this.map.enc.max) : 0;
    this.speed = this.id === 'world' ? 6.5 : 5.6;
    this.buildSolid();
    this.buildLights();
    this.cam = { x: 0, y: 0 }; this.snapCamera();
    this.marker = null;
    if (this.id === 'world') this.buildMinimap();
  }
  // ---------------- grid ----------------
  buildSolid() {
    this.solidSet = new Set();
    for (const o of this.objs) {
      if (!SOLID_OBJ.has(o.type)) continue;
      if (o.type === 'boss' && S.flags[o.flag]) continue;
      if (o.type === 'rockslide' && S.flags.rockslide) continue;
      for (let dy = 0; dy < o.h; dy++) for (let dx = 0; dx < o.w; dx++) this.solidSet.add((o.x + dx) + ',' + (o.y + dy));
    }
  }
  solid(x, y) {
    if (x < 0 || y < 0 || x >= this.Wt || y >= this.Ht) return true;
    return SOLID_KINDS.has(this.art.kindAt(x, y)) || this.solidSet.has(x + ',' + y);
  }
  npcAt(x, y) { return this.npcs.find(n => (n.x === x && n.y === y) || (n.moving && n.to && n.to[0] === x && n.to[1] === y)); }
  passable(x, y) { return !this.solid(x, y) && !this.npcAt(x, y); }
  objAt(x, y) { return this.objs.find(o => o.type !== 'trigger' && o.type !== 'torch' && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h && !(o.type === 'boss' && S.flags[o.flag]) && !(o.type === 'rockslide' && S.flags.rockslide)); }
  // ---------------- lights ----------------
  buildLights() {
    const T = this.T, L = this.art.lights.slice();
    for (const o of this.objs) {
      const cx = (o.x + o.w / 2) * T, cy = (o.y + o.h / 2) * T;
      if (o.type === 'lamp') L.push({ x: cx, y: (o.y - 0.5) * T, r: T * 3.4, color: '#ffb14a', a: 1, flick: 0.06 });
      if (o.type === 'save') L.push({ x: cx, y: cy - T * 0.6, r: T * 3.2, color: '#8fe8ff', a: 0.9, flick: 0.05 });
      if (o.type === 'draw') L.push({ x: cx, y: cy - T * 0.5, r: T * 2.6, color: SPELLS[o.spell].color, a: 0.9, flick: 0.1 });
      if (o.type === 'torch') L.push({ x: cx, y: (o.y + 0.45) * T, r: T * 3.8, color: '#ffa040', a: 1, flick: 0.18 });
      if (o.type === 'heart') L.push({ x: cx, y: (o.y - 0.6) * T, r: T * 4.5, color: '#b496f0', a: 0.8, flick: 0.05, heart: true });
      if (o.type === 'stairs') L.push({ x: cx, y: cy, r: T * 1.6, color: o.dir === 'up' ? '#c8d8ff' : '#6a5aa8', a: 0.5, flick: 0 });
      if (o.type === 'support' && o.lantern) L.push({ x: (o.x + o.w / 2) * T, y: (o.y - 0.3) * T, r: T * 3.2, color: '#ffc46a', a: 0.95, flick: 0.12 });
      if (o.type === 'deco' && o.kind === 'shrooms') L.push({ x: (o.x + 0.5) * T, y: (o.y + 0.6) * T, r: T * 1.5, color: (o.x + o.y) % 2 ? '#7ae8ff' : '#c89aff', a: 0.75, flick: 0.12 });
      if (o.type === 'minecart') L.push({ x: (o.x + 0.5) * T, y: (o.y + 0.2) * T, r: T * 1.6, color: '#6fe0ff', a: 0.6, flick: 0.05 });
      if (o.type === 'boss' && !S.flags[o.flag]) L.push({ x: cx, y: cy - T, r: T * 5, color: o.color || '#ff3fd0', a: 0.9, flick: 0.15, boss: true });
      if (o.type === 'spire') L.push({ x: cx, y: (o.y - 2.2) * T, r: T * 2.6, color: S.flags.boss2Down ? '#bff4ff' : '#8a5aff', a: S.flags.boss2Down ? 1 : 0.5, flick: 0.08 });
      if (o.type === 'house') {
        const im = spriteHouse(T, o.style, o.w, o.h), m = im.meta;
        const ox = o.x * T - m.ox, oy = (o.y + o.h) * T - im.height;
        m.windows.forEach(([wx, wy]) => { L.push({ x: ox + wx * T, y: oy + wy * T, r: T * 1.7, color: '#ffb14a', a: 0.8, flick: 0.05 }); L.push({ x: ox + wx * T, y: (o.y + o.h) * T + T * 0.5, r: T * 1.5, a: 0.55, flick: 0.03 }); });
        L.push({ x: (o.x + o.w / 2) * T, y: (o.y + o.h) * T + T * 0.35, r: T * 1.3, color: '#ffb870', a: 0.5, flick: 0.04 });
        if (m.forge) L.push({ x: ox + m.forge[0] * T, y: oy + m.forge[1] * T, r: T * 2.6, color: '#ff8a2a', a: 1, flick: 0.2 });
        o.chimney = [ox + m.chimney[0] * T, oy + m.chimney[1] * T];
      }
    }
    if (this.map.light === 'forest') {
      const r = rng(5);
      for (let i = 0; i < 60; i++) {
        const x = Math.floor(r() * this.Wt), y = Math.floor(r() * this.Ht);
        if (!this.solid(x, y)) L.push({ x: (x + r()) * T, y: (y + r()) * T, r: T * (1.2 + r() * 1.4), color: '#fff2b0', a: 0.55, flick: 0.04, dapple: true });
      }
    }
    this.lights = L;
  }
  buildMinimap() {
    const src = this.art.canvas, w = 230, h = Math.round(w * src.height / src.width);
    const c = mk(w, h), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h);
    this.mini = c;
  }
  // ---------------- lifecycle ----------------
  enter() {
    Sound.music(this.map.music);
    if (this.returning) { this.returning = false; return; }
    S.pos = [this.p.x, this.p.y];
    saveGame();
    const script = this.opts.script || (this.map.onEnter && TALK[this.map.onEnter] ? TALK[this.map.onEnter](S) : null);
    if (script) { this.locked = true; wait(0.5).then(() => { this.locked = false; this.say(script); }); }
  }
  say(lines, after) {
    if (!lines || !lines.length) { if (after) after(); return; }
    this.p.path = []; this.p.pending = null;
    this.dlg = new Dialogue(lines, special => {
      this.dlg = null;
      if (special && special.battle === 'boss') { const b = this.bossObj(); this.startBattle([(b && b.enemy) || 'colossus'], true, b && b.bg); }
      else if (special && special.ending) this.goEnding();
      else if (special && special.ending2) this.goEnding2();
      else if (special && special.card) this.showCard(1);
      else if (special && special.card2) this.showCard(2);
      else if (special && special.shop) this.openShop(special.shop === true ? 'brindle' : special.shop);
      else if (special && special.inn) this.offerInn();
      if (after) after();
    });
  }
  snapCamera() {
    const t = this.camTarget(); this.cam.x = t.x; this.cam.y = t.y;
  }
  camTarget() {
    const T = this.T, mw = this.Wt * T, mh = this.Ht * T;
    const px = (this.p.fx + 0.5) * T - W / 2, py = (this.p.fy + 0.5) * T - H / 2 + 30;
    return { x: mw <= W ? (mw - W) / 2 : clamp(px, 0, mw - W), y: mh <= H ? (mh - H) / 2 : clamp(py, 0, mh - H) };
  }
  // ---------------- update ----------------
  update(dt) {
    this.ps.update(dt); this.fl.update(dt);
    if (this.nameT > 0) this.nameT -= dt;
    this.ambient(dt);
    this.updateNpcs(dt);
    this.updateBirds(dt);
    POST.watch(dt);
    const t = this.camTarget(), k = Math.min(1, dt * 9);
    this.cam.x += (t.x - this.cam.x) * k; this.cam.y += (t.y - this.cam.y) * k;
    const p = this.p;
    if (p.moving) {
      p.t += dt * this.speed; p.walkT += dt;
      if (p.t >= 1) { p.moving = false; p.x = p.to[0]; p.y = p.to[1]; p.fx = p.x; p.fy = p.y; this.arrive(); }
      else { p.fx = lerp(p.from[0], p.to[0], p.t); p.fy = lerp(p.from[1], p.to[1], p.t); }
    }
    if (this.dlg) { this.dlg.update(dt); if (G.pressed[' '] || G.pressed['Enter']) this.dlg.tap(); return; }
    if (this.menu && G.pressed['Escape']) { this.menu = null; return; }
    if (this.menu || this.chooser || this.shop || this.card || this.locked) return;
    if (G.pressed['Escape'] || G.pressed['m']) { this.openMenu(); return; }
    if (!p.moving) {
      const kd = G.keys.ArrowUp || G.keys.w ? 'up' : G.keys.ArrowDown || G.keys.s ? 'down' : G.keys.ArrowLeft || G.keys.a ? 'left' : G.keys.ArrowRight || G.keys.d ? 'right' : null;
      if (kd) { p.path = []; p.pending = null; this.tryStep(kd, true); }
      else if (p.path.length) { const d = p.path.shift(); if (!this.tryStep(d, false)) this.repath(); }
      else if (p.pending) { const fn = p.pending; p.pending = null; fn(); }
      if (G.pressed[' '] || G.pressed['Enter']) this.interactFacing();
    }
  }
  tryStep(dir, keyboard) {
    const p = this.p, [dx, dy] = DIRV[dir];
    p.dir = dir; if (dx) p.face = dx > 0 ? 1 : -1;
    const nx = p.x + dx, ny = p.y + dy;
    if (!this.passable(nx, ny)) return false;
    p.from = [p.x, p.y]; p.to = [nx, ny]; p.t = 0; p.moving = true;
    S.flags.walked = true;
    return true;
  }
  repath() {
    const p = this.p;
    if (!p.goal) { p.path = []; p.pending = null; return; }
    const path = this.findPath(p.goal);
    if (path) p.path = path; else { p.path = []; p.pending = null; }
  }
  findPath(goals) {
    const p = this.p, key = (x, y) => x + ',' + y, gset = new Set(goals.map(([x, y]) => key(x, y)));
    if (gset.has(key(p.x, p.y))) return [];
    const prev = new Map([[key(p.x, p.y), null]]), q = [[p.x, p.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const d of ['up', 'down', 'left', 'right']) {
        const [dx, dy] = DIRV[d], nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (prev.has(k) || !this.passable(nx, ny)) continue;
        prev.set(k, [key(x, y), d]);
        if (gset.has(k)) {
          const out = []; let c = k;
          while (prev.get(c)) { const [pk, dd] = prev.get(c); out.unshift(dd); c = pk; }
          return out;
        }
        if (prev.size > 4000) return null;
        q.push([nx, ny]);
      }
    }
    return null;
  }
  arrive() {
    const p = this.p, x = p.x, y = p.y;
    S.pos = [x, y];
    if (Math.floor(p.walkT * 4) % 2 === 0) Sound.sfx('step');
    const ex = this.map.exits.find(e => e.x === x && e.y === y);
    if (ex) {
      if (ex.requires && !S.flags[ex.requires]) {
        p.path = []; p.pending = null;
        this.say(TALK.blocked ? TALK.blocked(ex.blocked) : [['kael', 'Not yet.']], () => this.stepBack());
        return;
      }
      this.goTo(ex.to, ex.at, { dir: p.dir, face: p.face });
      return;
    }
    if (this.art.kindAt(x, y) === 'secret' && !S.flags['secret_' + this.id + x] && !S.flags['secret_' + this.id]) {
      S.flags['secret_' + this.id + x] = true; S.flags['secret_' + this.id] = true;
      Sound.sfx('chest'); this.fl.add('Hidden passage!', (x + 0.5) * this.T, y * this.T - 20, { color: '#ffe9a0', size: 30, vy: -30 });
    }
    for (const tr of this.objs.filter(o => o.type === 'trigger')) {
      if (x >= tr.x && x < tr.x + tr.w && y >= tr.y && y < tr.y + tr.h && !(tr.unless && S.flags[tr.unless])) {
        p.path = []; p.pending = null;
        this.say(TALK[tr.script](S));
        return;
      }
    }
    const enc = this.map.enc;
    if (enc && !S.flags.peaceful && enc.tiles.includes(this.map.grid[y][x]) && !(enc.safe || []).some(([sx, sy, r]) => Math.abs(sx - x) + Math.abs(sy - y) <= r)) {
      this.encLeft--;
      if (this.encLeft <= 0) { this.encLeft = randi(enc.min, enc.max); p.path = []; p.pending = null; this.startBattle(pick(enc.groups)); }
    }
  }
  stepBack() {
    const p = this.p, [dx, dy] = DIRV[p.dir];
    const bx = p.x - dx, by = p.y - dy;
    if (this.passable(bx, by)) { p.from = [p.x, p.y]; p.to = [bx, by]; p.t = 0; p.moving = true; p.dirLock = true; }
  }
  updateNpcs(dt) {
    for (const n of this.npcs) {
      if (n.moving) {
        n.t += dt * 2.2;
        if (n.t >= 1) { n.moving = false; n.x = n.to[0]; n.y = n.to[1]; n.fx = n.x; n.fy = n.y; }
        else { n.fx = lerp(n.from[0], n.to[0], n.t); n.fy = lerp(n.from[1], n.to[1], n.t); }
        continue;
      }
      if (!n.wander || this.dlg) continue;
      n.timer -= dt;
      if (n.timer > 0) continue;
      n.timer = rand(1.5, 4);
      const d = pick(['up', 'down', 'left', 'right']), [dx, dy] = DIRV[d], nx = n.x + dx, ny = n.y + dy;
      const p = this.p;
      if (Math.abs(nx - n.home[0]) + Math.abs(ny - n.home[1]) > n.wander) continue;
      if (this.solid(nx, ny) || this.npcAt(nx, ny) || (p.x === nx && p.y === ny) || (p.moving && p.to[0] === nx && p.to[1] === ny)) continue;
      if (this.map.exits.some(e => e.x === nx && e.y === ny)) continue;
      n.from = [n.x, n.y]; n.to = [nx, ny]; n.t = 0; n.moving = true; n.dir = d; if (dx) n.face = dx > 0 ? 1 : -1;
    }
  }
  ambient(dt) {
    const T = this.T, cx = this.cam.x, cy = this.cam.y, mode = this.map.light;
    const rx = () => cx + rand(0, W), ry = () => cy + rand(0, H);
    if (mode === 'dusk') {
      const hc = S.flags.bossDown && this.objs.find(o => o.type === 'heart');
      if (hc && Math.random() < dt * 14) { const a = rand(0, TAU), d = rand(10, T * 1.6); this.ps.emit({ type: Math.random() < 0.4 ? 'star' : 'glow', x: (hc.x + 1) * T + Math.cos(a) * d, y: (hc.y - 0.8) * T + Math.sin(a) * d * 0.7, vx: Math.cos(a) * 12, vy: rand(-50, -20), vr: 2, rot: rand(0, TAU), life: rand(1.2, 2.4), size: rand(4, 9), color: pick(['#e8d8ff', '#c9a2ff', '#ffffff']), alpha: 0.9 }); }
      if (Math.random() < dt * 4) this.ps.emit({ x: rx(), y: ry(), vx: rand(-10, 10), vy: rand(-14, 4), life: rand(3, 6), size: rand(5, 9), color: '#e8ff8a', alpha: 0.8 });
      for (const o of this.objs) if (o.chimney && Math.random() < dt * 2.2) this.ps.emit({ x: o.chimney[0] + rand(-4, 4), y: o.chimney[1], vx: rand(4, 14), vy: rand(-30, -18), life: rand(2.5, 4), size: rand(10, 16), grow: 10, color: '#9a90a8', alpha: 0.25, add: false });
    } else if (mode === 'forest') {
      if (Math.random() < dt * 3) this.ps.emit({ type: 'shard', x: rx(), y: cy - 10, vx: rand(10, 40), vy: rand(30, 60), vr: rand(-2, 2), life: rand(6, 10), size: rand(4, 6), color: pick(['#8ac464', '#c8a040', '#6aa448']), add: false, alpha: 0.85 });
      if (Math.random() < dt * 2) this.ps.emit({ x: rx(), y: ry(), vx: rand(-8, 8), vy: rand(-10, 4), life: rand(3, 6), size: rand(4, 8), color: '#d8ff9a', alpha: 0.7 });
    } else if (mode === 'cave' || mode === 'deep' || mode === 'tide') {
      const pxw = (this.p.fx + 0.5) * T, pyw = (this.p.fy + 0.5) * T;
      if (Math.random() < dt * 2.2) {
        const tx = Math.floor((pxw + rand(-420, 420)) / T), ty = Math.floor((pyw + rand(-260, 240)) / T);
        if (!this.solid(tx, ty)) {
          const dx = (tx + rand(0.2, 0.8)) * T, dy = (ty + rand(0.3, 0.9)) * T;
          this.ps.emit({ type: 'spark', x: dx, y: dy - 90, vy: 300, life: 0.3, size: 7, color: '#bfe8ff', alpha: 0.8 });
          wait(0.3).then(() => { this.ps.emit({ type: 'ring', x: dx, y: dy, color: '#9fd8ff', r0: 2, r1: 16, life: 0.6, size: 2, flat: 0.4, alpha: 0.7 }); this.ps.burst(dx, dy, 4, { color: '#cfefff', size: 3, speed: 60, life: 0.3, g: 400, angle: -Math.PI / 2, spread: 1.2 }); });
        }
      }
      if (Math.random() < dt * 6) this.ps.emit({ x: pxw + rand(-250, 250), y: pyw + rand(-200, 150), vx: rand(-6, 6), vy: rand(-10, -2), life: rand(3, 5), size: rand(3, 6), color: mode === 'deep' ? '#ff7ae0' : mode === 'tide' ? '#9af0e0' : '#bcd8ff', alpha: 0.6 });
    } else if (mode === 'day') {
      if (Math.random() < dt * 1.2) this.ps.emit({ type: 'star', x: rx(), y: ry(), vx: rand(15, 30), vy: rand(-6, 6), vr: 2, life: rand(4, 7), size: 3, color: '#ffffff', alpha: 0.7, add: false });
    }
  }
  updateBirds(dt) {
    if (this.map.light !== 'day' && this.map.light !== 'dusk') return;
    this.birds = this.birds || []; this.birdT = (this.birdT ?? rand(2, 6)) - dt;
    if (this.birdT <= 0) {
      this.birdT = rand(9, 16);
      const left = Math.random() < 0.5, y0 = rand(80, H - 260), n = randi(3, 6), sp = rand(120, 170) * (left ? 1 : -1);
      for (let i = 0; i < n; i++) this.birds.push({ x: (left ? -40 : W + 40) - Math.sign(sp) * i * 26, y: y0 + Math.abs(i - n / 2) * 14, vx: sp, ph: rand(0, TAU) });
    }
    for (const b of this.birds) { b.x += b.vx * dt; b.y += Math.sin(G.t * 1.5 + b.ph) * 6 * dt; }
    this.birds = this.birds.filter(b => b.x > -120 && b.x < W + 120);
  }
  // ---------------- transitions ----------------
  async goTo(to, at, opts = {}) {
    if (this.leaving) return;
    this.leaving = true; this.locked = true;
    Sound.sfx('door');
    await fadeOut(0.3);
    MapArt.drop(['world', to]);
    setScene(new ExploreScene(to, at, opts));
    await fadeIn(0.35);
  }
  // story effects run from dialogue lines: { fx: 'appear' | 'step' | 'vanish', who, at, dir }
  dlgFx(o) {
    const T = this.T, find = () => this.npcs.find(n => n.id === o.who);
    if (o.fx === 'appear') {
      const [x, y] = o.at, n = { type: 'npc', id: o.who, art: 'npc_' + o.who, x, y, fx: x, fy: y, moving: false, t: 0, home: [x, y], timer: 1e9, face: -1, dir: 'down', from: null, to: null, alpha: 0, story: true };
      this.npcs.push(n); tween(n, { alpha: 1 }, 0.9);
      flash('#b040f0', 0.45); shake(5);
      this.ps.burst((x + 0.5) * T, (y + 0.3) * T, 60, { color: '#c060ff', size: 11, speed: 300, life: 1, drag: 2 });
      this.ps.burst((x + 0.5) * T, (y + 0.9) * T, 24, { type: 'shard', color: '#7a2ad0', size: 9, speed: 220, life: 0.9, g: 300, add: false });
      this.lights.push({ x: (x + 0.5) * T, y: (y + 0.2) * T, r: T * 3.2, color: '#b040f0', a: 0.9, flick: 0.18, story: o.who });
      const p = this.p, dx = x - p.x, dy = y - p.y;
      p.dir = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right'); if (dx) p.face = dx > 0 ? 1 : -1;
    } else if (o.fx === 'step') {
      const n = find(); if (!n) return;
      const [dx, dy] = DIRV[o.dir || 'down'], nx = n.x + dx, ny = n.y + dy;
      if (this.solid(nx, ny) || (this.p.x === nx && this.p.y === ny)) return;
      n.from = [n.x, n.y]; n.to = [nx, ny]; n.t = 0; n.moving = true; n.dir = o.dir || 'down';
      const l = this.lights.find(q => q.story === o.who); if (l) tween(l, { x: (nx + 0.5) * T, y: (ny + 0.2) * T }, 0.45);
    } else if (o.fx === 'vanish') {
      const n = find(); if (!n) return;
      flash('#c060ff', 0.8);
      this.ps.burst((n.fx + 0.5) * T, (n.fy + 0.4) * T, 90, { color: '#d080ff', size: 13, speed: 520, life: 1.1, drag: 2 });
      this.ps.burst((n.fx + 0.5) * T, (n.fy + 0.4) * T, 30, { type: 'spark', color: '#ffffff', size: 8, speed: 640, life: 0.5, drag: 3 });
      tween(n, { alpha: 0 }, 0.35).then(() => { this.npcs = this.npcs.filter(q => q !== n); });
      this.lights = this.lights.filter(q => q.story !== o.who);
    }
  }
  bossObj() { return this.objs.find(o => o.type === 'boss'); }
  async startBattle(enemies, boss = false, bossBg = null) {
    if (this.inBattle) return;
    this.inBattle = true;
    Sound.sfx('encounter');
    await battleSwirl();
    const mote = { forest: '#e8ffb0', deep: '#ff6ae0', day: '#ffffff', tide: '#9af0e0' }[this.map.light] || '#8fe8ff';
    const b = new Battle({ enemies, boss, bg: boss ? (bossBg || 'bg_boss_hall') : (this.map.battleBg || 'bg_plains'), mote, onWin: bt => this.afterBattle(bt, true), onRun: bt => this.afterBattle(bt, false) });
    setScene(b);
    G.flashA = 0;
  }
  async afterBattle(bt, won) {
    this.inBattle = false;
    this.returning = true;
    setScene(this);
    saveGame();
    if (won && bt.opt.boss) {
      const o = this.bossObj();
      S.flags[o.flag || 'bossDown'] = true; this.buildSolid(); saveGame();
      this.ps.burst((o.x + 1.5) * this.T, (o.y + 1) * this.T, 70, { type: 'shard', color: o.color || '#ff7ad8', size: 12, speed: 500, life: 1.2, g: 400, add: false });
      this.lights = this.lights.filter(l => !l.boss);
      this.say(TALK[o.after || 'afterBoss'](S, bt.drewGuardian));
    }
    await fadeIn(0.45);
  }
  async goEnding() {
    this.locked = true;
    await fadeOut(0.9, '#ffffff');
    MapArt.drop(['world', 'village']);
    setScene(new ExploreScene('village', [17, 8], { quiet: true, script: TALK.ending(S), dir: 'up' }));
    await fadeIn(1.0);
  }
  async goEnding2() {
    this.locked = true;
    await fadeOut(0.9, '#ffffff');
    MapArt.drop(['world', 'port']);
    setScene(new ExploreScene('port', [20, 18], { quiet: true, script: TALK.ending2(S), dir: 'down' }));
    await fadeIn(1.0);
  }
  showCard(ch = 1) { this.card = { t: 0, ch }; Sound.music('title'); saveGame(); }
  // the story changed a tile (rockslide, tide): repaint this map
  refreshArt() {
    MapArt.drop(['world'].filter(k => k !== this.id));
    delete MapArt.cache[this.id];
    this.art = MapArt.get(this.id); this.buildSolid(); this.buildLights();
    if (this.id === 'world') this.buildMinimap();
  }
  offerInn() {
    this.chooser = { title: `Rest at the Salty Gull Inn for ${INN_PRICE} Gil? (You have ${S.gil || 0})`, options: [{ label: 'Rest', sub: `${INN_PRICE} Gil`, color: '#8fe8ff', fn: async () => {
      if ((S.gil || 0) < INN_PRICE) { this.say([['gwen', 'Oh dear, you\'re a little short. Come back when you have the Gil, loves.']]); return; }
      S.gil -= INN_PRICE; this.locked = true;
      await fadeOut(0.6); healParty(); saveGame(); Sound.sfx('save'); await wait(0.6); await fadeIn(0.6);
      this.locked = false;
      this.say([{ note: 'You slept like logs. Your party is fully healed and your journey is saved.' }, ['gwen', 'Good morning! Breakfast is on the house.']]);
    } }] };
  }
  // ---------------- interaction ----------------
  interactFacing() {
    const p = this.p, [dx, dy] = DIRV[p.dir], x = p.x + dx, y = p.y + dy;
    const n = this.npcAt(x, y); if (n) return this.interact({ npc: n });
    const o = this.objAt(x, y); if (o) return this.interact({ obj: o });
  }
  faceTo(tx, ty) {
    const p = this.p, dx = tx - p.x, dy = ty - p.y;
    if (Math.abs(dx) >= Math.abs(dy) && dx) { p.dir = dx > 0 ? 'right' : 'left'; p.face = dx > 0 ? 1 : -1; } else if (dy) p.dir = dy > 0 ? 'down' : 'up';
  }
  interact(e) {
    const p = this.p, T = this.T;
    if (e.npc) {
      const n = e.npc;
      this.faceTo(n.x, n.y); if (p.x !== n.x) n.face = p.x > n.x ? 1 : -1; n.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir];
      // Ninefold players offer a game, unless they have something new to say (the '!' bubble)
      const P = typeof cardPlayerHere === 'function' && cardPlayerHere(S, n.id) && !(TALK.alert && TALK.alert(n.id, S));
      if (P) {
        const st = S.cardStats[n.id] || {}, rec = st.w || st.l || st.d ? `Won ${st.w || 0}  ·  Lost ${st.l || 0}` : 'Not played yet';
        this.chooser = { title: `${(SPEAKERS[n.id] || {}).name || n.id}`, options: [
          { label: P.talkLabel || 'Talk', sub: P.talkLabel ? 'Open' : 'Chat', color: '#ffffff', fn: () => this.say(TALK[n.talk](S)) },
          { label: 'Ninefold', sub: rec, color: '#d8b25a', fn: () => this.say([[n.id, P.hi]], () => startCardDuel(this, n.id)) },
        ] };
        return;
      }
      const lines = TALK[n.talk](S);
      this.say(lines);
      return;
    }
    const o = e.obj;
    this.faceTo(clamp(p.x, o.x, o.x + o.w - 1), clamp(p.y, o.y, o.y + o.h - 1));
    const at = [(o.x + o.w / 2) * T, (o.y + o.h / 2) * T];
    switch (o.type) {
      case 'save':
        healParty(); saveGame(); Sound.sfx('save');
        this.ps.burst(at[0], at[1] - T * 0.6, 30, { type: 'star', color: '#bff4ff', size: 10, speed: 200, life: 0.8 });
        this.say([{ note: 'The save crystal hums warmly. Your party is fully healed and your journey is saved.' }]);
        break;
      case 'chest':
        if (S.flags[o.id]) { this.say([{ note: 'The chest is empty.' }]); break; }
        S.flags[o.id] = true; Sound.sfx('chest');
        this.ps.burst(at[0], at[1] - T * 0.3, 26, { type: 'star', color: '#ffe9a0', size: 10, speed: 220, life: 0.8 });
        if (o.gil) { S.gil = (S.gil || 0) + o.gil; this.say([{ note: `Found ${o.gil} Gil!` }]); }
        else { S.items[o.item] = (S.items[o.item] || 0) + o.qty; this.say([{ note: `Found ${o.qty > 1 ? o.qty + ' ' : ''}${ITEMS[o.item].name}${o.qty > 1 ? 's' : ''}!` }]); }
        saveGame();
        break;
      case 'draw': this.drawPoint(o, at); break;
      case 'sign': this.say([{ note: o.text }]); break;
      case 'house': this.say([{ note: o.door }]); break;
      case 'heart': this.say([{ note: S.flags.bossDown ? 'The Heartcrystal glows bright and sings softly. The whole valley feels warmer.' : 'The Heartcrystal. Its light flickers weakly, like a candle about to go out.' }]); break;
      case 'well': this.say([{ note: 'A deep stone well. Far below, you can hear water... and something glinting? No, just a coin.' }]); break;
      case 'stall': this.say(TALK[o.talk || 'mira'](S)); break;
      case 'rockslide': { const was = !!S.flags.rockslide; this.say(TALK.rockslide(S), () => { if (S.flags.rockslide && !was) { this.refreshArt(); this.ps.burst(at[0], at[1], 50, { type: 'shard', color: '#a89880', size: 12, speed: 420, life: 1, g: 500, add: false }); } }); break; }
      case 'wheel': { const was = !!S.flags.tideLow; this.say(TALK.wheel(S), () => { if (S.flags.tideLow && !was) { flash('#bff4ff', 0.4); this.refreshArt(); } }); break; }
      case 'spire': this.say([{ note: S.flags.boss2Down ? 'The Sunken Spire. Its lantern shines bright over the waves again.' : 'The Sunken Spire. Its great lantern is dark.' }]); break;
      case 'shrine': this.say([{ note: 'An old shrine with a small blue crystal. You feel a little braver.' }]); break;
      case 'lift': this.useLift(o); break;
      case 'boss': this.say(TALK[o.talk || 'bossHall'](S)); break;
    }
  }
  drawPoint(o, at) {
    const sp = SPELLS[o.spell], T = this.T, p = this.p;
    if (this.dpUsed[o.id]) { this.say([{ note: 'The Draw Point is resting. Its magic will return when you come back later.' }]); return; }
    this.chooser = {
      title: `A rare Draw Point: ${sp.name}! Who will draw it?`,
      options: S.party.map(h => ({
        label: HEROES[h.id].name, sub: `has ${h.stock[o.spell] || 0}`, color: HEROES[h.id].color,
        fn: () => {
          const st = heroStats(h);
          const n = clamp(Math.floor(rand(5, 9) + (st.mag + h.lv) / 6), 3, 15);
          const got = addStock(h, o.spell, n);
          this.dpUsed[o.id] = true;
          Sound.sfx('draw');
          const px = (p.fx + 0.5) * T, py = (p.fy + 0.2) * T;
          for (let i = 0; i < 30; i++) this.ps.emit({ x: at[0] + rand(-20, 20), y: at[1] - T * 0.5 + rand(-20, 20), vx: (px - at[0]) / 0.6, vy: (py - at[1] + T * 0.5) / 0.6, life: 0.6, size: rand(8, 14), color: sp.color });
          wait(0.5).then(() => { Sound.sfx('gain'); this.say([{ note: got ? `${HEROES[h.id].name} drew ${got} ${sp.name}! Junction it in the Menu to grow stronger.` : `${HEROES[h.id].name} can't hold any more ${sp.name}.` }]); });
        },
      })),
    };
  }
  useLift(o) {
    if (o.end === 'top') {
      if (!S.flags.lift) { this.say([{ note: 'An old miners\' rope lift. You release the brake and the platform rattles down... it now connects these depths to the cave entrance!' }, { do: S => { S.flags.lift = true; saveGame(); }, sfx: 'gain' }]); return; }
      this.chooser = { title: 'Ride the rope lift up to the cave entrance?', options: [{ label: 'Ride up', sub: 'Back to B1', fn: () => this.goTo('cave1', [20, 16], { dir: 'down' }) }] };
    } else {
      if (!S.flags.lift) { this.say([{ note: 'An old rope lift. The rope is pulled up somewhere far, far below. Someone would have to release it from the bottom.' }]); return; }
      this.chooser = { title: 'Ride the rope lift down to the deepest hall?', options: [{ label: 'Ride down', sub: 'To the depths', fn: () => this.goTo('cave3', [19, 17], { dir: 'down' }) }] };
    }
  }
  openMenu() { Sound.sfx('select'); this.p.path = []; this.p.pending = null; this.menu = new FieldMenu(() => { this.menu = null; }); }
  openShop(kind = 'brindle') { this.shop = { sel: null, t: 0, msg: null, kind }; }
  // full map without lighting or people, padded for Gemini (used to make repaint layouts)
  renderLayout() {
    const T = this.T, g = this.map.gemini, c = mk(g.full[0], g.full[1]), x = c.getContext('2d');
    x.fillStyle = { cave: '#121626', world: '#6a7a52' }[this.map.tileset] || '#1e3a20'; x.fillRect(0, 0, c.width, c.height);
    this.layoutMode = true;
    x.save(); x.translate(g.pad[0], g.pad[1]);
    x.drawImage(this.art.canvas, 0, 0);
    for (const o of this.objs) if (o.type === 'stairs') this.drawStairs(x, o);
    const skip = new Set(['chest', 'save', 'draw', 'boss', 'trigger', 'bunting', 'stairs', 'torch', 'wheel', 'npc']);
    const list = this.art.props.map(pr => ({ y: pr.y, f: () => drawProp(x, pr) }));
    for (const o of this.objs) if (!skip.has(o.type)) list.push({ y: (o.y + o.h) * T, f: () => this.drawObj(x, o) });
    list.sort((a, b) => a.y - b.y).forEach(e => e.f());
    x.restore();
    this.layoutMode = false;
    return c;
  }
  // ---------------- input ----------------
  onTap(t) {
    if (this.card) {
      if (this.card.t > 2) {
        const ch = this.card.ch; this.card = null;
        if (ch === 2) { S.flags.ch2Done = true; saveGame(); Sound.music(this.map.music); return; }
        S.flags.demoDone = true; saveGame(); Sound.music(this.map.music);
        if (!S.flags.ch2) this.say(TALK.ch2Intro(S));
      }
      return;
    }
    if (this.dlg) { this.dlg.tap(); return; }
    if (this.menu || this.chooser || this.shop || this.locked) return;
    const T = this.T, wx = t.x + this.cam.x, wy = t.y + this.cam.y;
    const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    const p = this.p;
    // tapped someone or something?
    let target = null;
    for (const n of this.npcs) {
      const h = (n.small ? 1.3 : 1.75) * T;
      if (wx > (n.fx + 0.1) * T && wx < (n.fx + 0.9) * T && wy > (n.fy + 1) * T - h && wy < (n.fy + 1) * T) { target = { npc: n, cells: [[n.x, n.y]] }; break; }
    }
    if (!target) {
      const o = this.objAt(tx, ty) || this.objAt(tx, ty + 1);
      if (o && o.type !== 'stairs') { const cells = []; for (let dy = 0; dy < o.h; dy++) for (let dx = 0; dx < o.w; dx++) cells.push([o.x + dx, o.y + dy]); target = { obj: o, cells }; }
    }
    if (target) {
      const goals = [];
      for (const [cx, cy] of target.cells) for (const d of ['down', 'up', 'left', 'right']) { const [dx, dy] = DIRV[d], gx = cx + dx, gy = cy + dy; if ((gx === p.x && gy === p.y) || this.passable(gx, gy)) goals.push([gx, gy]); }
      const path = this.findPath(goals);
      if (path === null) return;
      p.path = path; p.goal = goals;
      p.pending = () => this.interact(target);
      this.marker = { x: (target.cells[0][0] + 0.5) * T, y: (target.cells[0][1] + 0.9) * T, t: 0.5 };
      return;
    }
    let goal = null;
    if (this.passable(tx, ty) || (tx === p.x && ty === p.y)) goal = [tx, ty];
    else {
      let best = null, bd = 9;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const gx = tx + dx, gy = ty + dy, d = Math.abs(dx) + Math.abs(dy); if (d < bd && this.passable(gx, gy)) { bd = d; best = [gx, gy]; } }
      goal = best;
    }
    if (!goal) return;
    const path = this.findPath([goal]);
    if (path === null) return;
    p.path = path; p.goal = [goal]; p.pending = null;
    this.marker = { x: (goal[0] + 0.5) * T, y: (goal[1] + 0.85) * T, t: 0.5 };
  }
  // ---------------- drawing ----------------
  draw(ctx) {
    const T = this.T, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y), art = this.art.canvas;
    ctx.fillStyle = this.map.tileset === 'cave' ? '#05060c' : '#10180e'; ctx.fillRect(0, 0, W, H);
    const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(art.width - sx, W - (sx - cx)), sh = Math.min(art.height - sy, H - (sy - cy));
    if (sw > 0 && sh > 0) ctx.drawImage(art, sx, sy, sw, sh, sx - cx, sy - cy, sw, sh);
    ctx.save(); ctx.translate(-cx, -cy);
    this.drawWater(ctx, cx, cy);
    // floor-level objects
    for (const o of this.objs) if (o.type === 'stairs') this.drawStairs(ctx, o);
    // y-sorted scene
    const list = [];
    const vx0 = cx - T * 2, vx1 = cx + W + T * 2, vy0 = cy - T, vy1 = cy + H + T * 3;
    for (const pr of this.art.props) if (pr.x > vx0 && pr.x < vx1 && pr.y > vy0 && pr.y < vy1) list.push({ y: pr.y, f: () => drawProp(ctx, pr, G.t) });
    for (const o of this.objs) {
      if (o.type === 'stairs' || o.type === 'trigger') continue;
      const by = (o.y + o.h) * T;
      if ((o.x + o.w + 2) * T < vx0 || (o.x - 2) * T > vx1 || by < vy0 || by - T * 5 > vy1) continue;
      if (o.type === 'bunting') continue;
      const sy = o.type === 'torch' ? by + 1 : o.type === 'support' ? by + 2 : o.type === 'deco' ? by - T * 0.6 : by - 0.5;
      list.push({ y: sy, f: () => this.drawObj(ctx, o) });
    }
    for (const n of this.npcs) list.push({ y: (n.fy + 1) * T - 0.4, f: () => {
      const a = n.alpha ?? 1; if (a <= 0.01) return;
      ctx.save(); ctx.globalAlpha *= a;
      if (n.story) { drawGlow(ctx, (n.fx + 0.5) * T, (n.fy + 0.35) * T, T * (1.4 + 0.12 * Math.sin(G.t * 3)), '#9a30e0', 0.38); if (Math.random() < 0.3) this.ps.emit({ x: (n.fx + 0.2 + Math.random() * 0.6) * T, y: (n.fy + 0.9) * T, vx: rand(-10, 10), vy: rand(-50, -20), life: rand(0.6, 1.1), size: rand(4, 9), color: '#8a2ad0' }); }
      this.drawChar(ctx, n.art, n.fx, n.fy, n.small ? 1.3 : 1.75, n.face, n.moving ? G.t + n.x : 0, n.id, n.dir);
      ctx.restore();
    } });
    const p = this.p;
    list.push({ y: (p.fy + 1) * T - 0.3, f: () => this.drawChar(ctx, 'hero_kael', p.fx, p.fy, this.id === 'world' ? 1.5 : 1.75, p.face, p.moving ? p.walkT : 0, null, p.dir) });
    list.sort((a, b) => a.y - b.y).forEach(e => e.f());
    // ghost of the hero over anything that hides him (trees, roofs)
    { const d = p.dir, view = d === 'down' ? 'front' : d === 'up' ? 'back' : 'side';
      SPR.draw(ctx, 'kael', view, p.moving ? SPR.walkFrame(p.walkT) : 'stand', (p.fx + 0.5) * T, (p.fy + 1) * T - T * 0.1, this.id === 'world' ? 1.5 : 2, d === 'right', 0.5); }
    for (const o of this.objs) if (o.type === 'bunting') this.drawBunting(ctx, o);
    if (S.flags.mapCheck) {
      ctx.save(); ctx.fillStyle = 'rgba(255,40,60,0.28)'; ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T)), x1 = Math.min(this.Wt, x0 + Math.ceil(W / T) + 2), y1 = Math.min(this.Ht, y0 + Math.ceil(H / T) + 2);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (this.solid(x, y)) ctx.fillRect(x * T, y * T, T, T); ctx.strokeRect(x * T, y * T, T, T); }
      ctx.restore();
    }
    if (this.marker && this.marker.t > 0) {
      this.marker.t -= G.rawDt; const k = 1.4 - this.marker.t;
      ctx.save(); ctx.globalAlpha = this.marker.t * 2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(this.marker.x, this.marker.y, 22 * k, 8 * k, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    this.ps.draw(ctx);
    this.fl.draw(ctx);
    ctx.restore();
    this.drawLighting(ctx, cx, cy);
    if (this.layoutMode) return;
    this.drawAtmosphere(ctx, cx, cy);
    POST.apply(ctx, this.map.light);
  }
  drawAtmosphere(ctx, cx, cy) {
    const mode = this.map.light;
    if (mode === 'cave' || mode === 'deep' || mode === 'forest' || mode === 'tide') {
      if (POST.off) return;
      const fg = fogLayer(), a = mode === 'forest' ? 0.06 : 0.035;
      ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'screen';
      for (const [sp, sc] of [[10, 1.6], [-6, 2.3]]) {
        const sz = 512 * sc, ox = ((G.t * sp + cx * 0.8) % sz + sz) % sz, oy = ((cy * 0.8) % sz + sz) % sz;
        for (let i = -1; i <= Math.ceil(W / sz); i++) for (let j = -1; j <= Math.ceil(H / sz); j++) ctx.drawImage(fg, i * sz - ox, j * sz - oy, sz, sz);
      }
      ctx.restore();
    }
    if (this.birds && this.birds.length) {
      ctx.save(); ctx.strokeStyle = mode === 'dusk' ? 'rgba(30,20,40,0.85)' : 'rgba(40,40,60,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (const b of this.birds) { const f = Math.sin(G.t * 10 + b.ph) * 6; ctx.beginPath(); ctx.moveTo(b.x - 9, b.y - f); ctx.quadraticCurveTo(b.x - 3, b.y - 2, b.x, b.y); ctx.quadraticCurveTo(b.x + 3, b.y - 2, b.x + 9, b.y - f); ctx.stroke(); }
      ctx.restore();
    }
  }
  drawWater(ctx, cx, cy) {
    const T = this.T, t = G.t;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const col = this.map.tileset === 'cave' ? 'rgba(120,180,255,0.22)' : 'rgba(220,240,255,0.32)';
    for (const [x, y] of this.art.water) {
      const px = x * T, py = y * T;
      if (px < cx - T || px > cx + W || py < cy - T || py > cy + H) continue;
      for (let i = 0; i < 2; i++) {
        const ph = (x * 7.3 + y * 3.1 + i * 2.1), a = (Math.sin(t * 1.6 + ph) + 1) / 2;
        const fl = this.map.flow, drift = fl ? ((t * 22 + ph * 13) % T) - T / 2 : 0;
        const wx = px + T * (0.25 + 0.5 * ((ph * 0.37) % 1)) + (fl ? fl[0] * drift : 0), wy = py + T * (0.3 + 0.4 * ((ph * 0.61) % 1)) + (fl ? fl[1] * drift : 0);
        ctx.strokeStyle = col; ctx.globalAlpha = a; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(wx - 7 - a * 3, wy); ctx.quadraticCurveTo(wx, wy - 3, wx + 7 + a * 3, wy); ctx.stroke();
      }
    }
    ctx.restore();
  }
  drawStairs(ctx, o) {
    const T = this.T, px = o.x * T, py = o.y * T;
    ctx.save();
    if (this.art.repainted) { /* painted by Gemini: arrow only */ }
    else if (o.dir === 'down') {
      ctx.fillStyle = '#05040a'; UI.rr(ctx, px + 4, py + 4, T - 8, T - 6, 6); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = shade('#4a4f68', -0.15 * i); ctx.fillRect(px + 8 + i * 2, py + 8 + i * (T - 16) / 4, T - 16 - i * 4, (T - 16) / 4 - 3); }
      ctx.strokeStyle = 'rgba(180,170,255,0.5)'; ctx.lineWidth = 2; UI.rr(ctx, px + 4, py + 4, T - 8, T - 6, 6); ctx.stroke();
    } else {
      for (let i = 0; i < 4; i++) { ctx.fillStyle = shade('#6a7090', 0.12 * (3 - i)); ctx.fillRect(px + 6, py + T - 10 - i * 11, T - 12, 10); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + 6, py + T - 2 - i * 11, T - 12, 2); }
      ctx.fillStyle = rgrad(ctx, px + T / 2, py + 6, T * 0.6, [[0, 'rgba(220,230,255,0.6)'], [1, 'rgba(220,230,255,0)']]); ctx.fillRect(px - T * 0.2, py - T * 0.3, T * 1.4, T);
    }
    const bob = Math.sin(G.t * 4) * 3;
    if (this.layoutMode) { ctx.restore(); return; }
    ctx.fillStyle = '#ffe9a0'; ctx.beginPath();
    if (o.dir === 'down') { ctx.moveTo(px + T / 2 - 8, py - 10 + bob); ctx.lineTo(px + T / 2 + 8, py - 10 + bob); ctx.lineTo(px + T / 2, py - 2 + bob); }
    else { ctx.moveTo(px + T / 2 - 8, py - 2 + bob); ctx.lineTo(px + T / 2 + 8, py - 2 + bob); ctx.lineTo(px + T / 2, py - 10 + bob); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  drawChar(ctx, art, fx, fy, hT, face, walk, id, dir) {
    const sid = ART_TO_SPRITE[art];
    if (sid && !this.layoutMode) {
      // pixel sprite: 4 directions, 4-frame walk cycle
      const T = this.T, x = (fx + 0.5) * T, y = (fy + 1) * T - T * 0.1, sc = this.id === 'world' ? 1.5 : 2;
      const d = dir || (face > 0 ? 'right' : 'left'), view = d === 'down' ? 'front' : d === 'up' ? 'back' : 'side';
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y - 2, 10 * sc, 3.4 * sc, 0, 0, TAU); ctx.fill(); ctx.restore();
      SPR.draw(ctx, sid, view, walk ? SPR.walkFrame(walk) : 'stand', x, y, sc, d === 'right');
      if (id && typeof cardPlayerHere === 'function' && cardPlayerHere(S, id) && !(TALK.alert && TALK.alert(id, S))) {
        // Ninefold player: a little card floats over their head
        const top = sid === 'pip' || sid === 'nell' ? 40 : 50, by = y - top * sc - 34 + Math.sin(G.t * 3 + fx) * 3;
        ctx.save(); ctx.translate(x, by + 13); ctx.rotate(Math.sin(G.t * 2 + fx) * 0.12); drawCardBack(ctx, -11, -13, 22); ctx.restore();
      }
      if (id && TALK.alert && TALK.alert(id, S)) {
        const top = sid === 'pip' ? 40 : 50, by = y - top * sc - 10 + Math.sin(G.t * 5) * 4;
        ctx.save(); ctx.fillStyle = '#ffe36a'; ctx.strokeStyle = '#3a2400'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, by, 15, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
        UI.text(ctx, '!', x, by + 1, { size: 22, weight: 900, align: 'center', color: '#3a2400', shadow: false });
      }
      return;
    }
    const T = this.T, im = Art.get(art), h = hT * T, s = h / im.height;
    const x = (fx + 0.5) * T, y = (fy + 1) * T - T * 0.12;
    const bob = walk ? Math.abs(Math.sin(walk * 12)) * 5 : 0, tilt = walk ? Math.sin(walk * 12) * 0.05 : 0;
    const br = walk ? 0 : Math.sin(G.t * 2.2 + fx * 3) * 0.012;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(x, y, T * 0.34, T * 0.13, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(x, y - bob); ctx.rotate(tilt);
    ctx.scale((face > 0 ? -1 : 1) * s * (1 - br * 0.5), s * (1 + br));
    ctx.drawImage(im, -im.width / 2, -im.height);
    ctx.restore();
    if (id && TALK.alert && TALK.alert(id, S)) {
      const by = y - h - 22 + Math.sin(G.t * 5) * 4;
      ctx.save(); ctx.fillStyle = '#ffe36a'; ctx.strokeStyle = '#3a2400'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, by, 15, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      UI.text(ctx, '!', x, by + 1, { size: 22, weight: 900, align: 'center', color: '#3a2400', shadow: false });
    }
  }
  drawBunting(ctx, o) {
    if (this.art.repainted && this.layoutMode) return;
    const T = this.T, x1 = (o.x1 + 0.5) * T, y1 = (o.y1 + 1) * T - T * 1.55, x2 = (o.x2 + 0.5) * T, y2 = (o.y2 + 1) * T - T * 1.55;
    const n = Math.max(6, Math.round(Math.hypot(x2 - x1, y2 - y1) / 34)), sag = T * 0.6;
    const pt = t => [lerp(x1, x2, t), lerp(y1, y2, t) + Math.sin(t * Math.PI) * sag + Math.sin(G.t * 2 + t * 6) * 2];
    ctx.save(); ctx.strokeStyle = 'rgba(60,40,30,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const [px, py] = pt(i / 20); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
    const cols = ['#ff5a6a', '#ffd24a', '#6ad0ff', '#8aff8a', '#ff9ad8'];
    for (let i = 1; i < n; i++) {
      const t = i / n, [px, py] = pt(t), fl = Math.sin(G.t * 5 + i * 1.7) * 0.25;
      ctx.save(); ctx.translate(px, py); ctx.rotate(fl); ctx.fillStyle = cols[i % 5];
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  drawObj(ctx, o) {
    const T = this.T, cx = (o.x + o.w / 2) * T, by = (o.y + o.h) * T;
    if (this.art.repainted && PAINTED_TYPES.has(o.type)) {
      if (o.type === 'heart') { const on = S.flags.bossDown; drawGlow(ctx, cx, by - T * 2.1, on ? T * 3.4 : T * 2, on ? '#c9a2ff' : '#7a5aa8', on ? 0.6 : 0.25); if (on) this.heartRays(ctx, cx, by - T * 2.4); }
      if (o.type === 'spire' && S.flags.boss2Down) drawGlow(ctx, cx, by - T * 3.9, T * 1.6, '#bff4ff', 0.5 + 0.2 * Math.sin(G.t * 3));
      if (o.type === 'lamp') drawGlow(ctx, cx, by - T * 1.55, T * 0.8, '#ffb14a', 0.7);
      if (o.type === 'support' && o.lantern) drawGlow(ctx, cx, (o.y - 0.3) * T, T * 0.7, '#ffc46a', 0.8 + Math.sin(G.t * 9 + o.x) * 0.1);
      return;
    }
    const glow = this.layoutMode ? () => { } : drawGlow;
    const shadowOnly = false;
    const shadowE = (w, a = 0.3) => { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(cx + T * 0.08, by - T * 0.08, w, T * 0.18, 0, 0, TAU); ctx.fill(); };
    const blit = (im, ax = cx, ay = by, sc = 1) => ctx.drawImage(im, ax - im.width * sc / 2, ay - im.height * sc, im.width * sc, im.height * sc);
    switch (o.type) {
      case 'barrel': shadowE(T * 0.3); blit(spriteBarrel(T), cx, by - T * 0.05); break;
      case 'crate': shadowE(T * 0.36); blit(spriteCrate(T), cx, by - T * 0.05); break;
      case 'bench': shadowE(T * 0.85, 0.22); blit(spriteBench(T), cx, by - T * 0.05); break;
      case 'flowerbed': shadowE(T * 0.9, 0.25); blit(spriteFlowerbed(T), cx, by); break;
      case 'fence': { const im = spriteFence(T, o.w); ctx.drawImage(im, o.x * T, by - im.height); break; }
      case 'cart': shadowE(T * 0.9); blit(spriteCart(T), cx, by); break;
      case 'minecart': shadowE(T * 0.42); blit(spriteMinecart(T), cx, by - T * 0.02); break;
      case 'stalagmite': shadowE(T * 0.34, 0.35); blit(spriteStalagmite(T, (o.x * 3 + o.y) % 4), cx, by - T * 0.04); break;
      case 'deco': if (o.kind === 'shrooms') { blit(spriteShrooms(T, (o.x + o.y) % 2), cx, by - T * 0.05); glow(ctx, cx, by - T * 0.4, T * 0.5, (o.x + o.y) % 2 ? '#7ae8ff' : '#c89aff', 0.5 + 0.2 * Math.sin(G.t * 2 + o.x)); } break;
      case 'support': {
        const x0 = o.x * T + 3, x1 = (o.x + o.w) * T - 3, top = o.y * T - T * 0.75, bot = (o.y + 1) * T - T * 0.1;
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x0 - 2, bot - 4, 14, 6); ctx.fillRect(x1 - 12, bot - 4, 14, 6);
        for (const px of [x0, x1 - 10]) { ctx.fillStyle = lgrad(ctx, px, 0, px + 10, 0, [[0, '#a8743e'], [1, '#5a3a1e']]); ctx.fillRect(px, top, 10, bot - top); }
        ctx.fillStyle = lgrad(ctx, 0, top - 4, 0, top + 12, [[0, '#b8844a'], [1, '#6a4422']]); ctx.fillRect(x0 - 6, top - 4, x1 - x0 + 12, 14);
        ctx.strokeStyle = 'rgba(40,20,8,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 10, top + 10); ctx.lineTo(x0 + 26, top + 26); ctx.moveTo(x1 - 10, top + 10); ctx.lineTo(x1 - 26, top + 26); ctx.stroke();
        if (o.lantern) {
          const lx = (x0 + x1) / 2, sw = Math.sin(G.t * 1.6 + o.x) * 3;
          ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx, top + 10); ctx.lineTo(lx + sw, top + 26); ctx.stroke();
          ctx.fillStyle = '#ffd27a'; ctx.fillRect(lx + sw - 5, top + 26, 10, 12); ctx.strokeStyle = '#3a2a1a'; ctx.strokeRect(lx + sw - 5, top + 26, 10, 12);
          glow(ctx, lx + sw, top + 32, T * 0.7, '#ffc46a', 0.85 + Math.sin(G.t * 9 + o.x) * 0.1);
        }
        break;
      }
      case 'house': { const im = spriteHouse(T, o.style, o.w, o.h); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(o.x * T + 6, by - T * 0.15, o.w * T, T * 0.3); ctx.drawImage(im, o.x * T - im.meta.ox, by - im.height); break; }
      case 'heart': {
        shadowE(T * 1.1);
        const on = S.flags.bossDown, im = spriteHeart(T);
        glow(ctx, cx, by - T * 2.1, on ? T * 3.4 : T * 2, on ? '#c9a2ff' : '#7a5aa8', on ? 0.75 + 0.15 * Math.sin(G.t * 2) : 0.3 + 0.1 * Math.sin(G.t * 1.3));
        blit(im, cx, by + T * 0.15);
        if (on) { glow(ctx, cx, by - T * 2.6, T * 1.2, '#ffffff', 0.4 + 0.2 * Math.sin(G.t * 3)); if (!this.layoutMode) this.heartRays(ctx, cx, by - T * 2.4); }
        break;
      }
      case 'stall': shadowE(T * 1.1); blit(spriteStall(T)); break;
      case 'well': shadowE(T * 0.55); blit(spriteWell(T), cx, by + T * 0.1); break;
      case 'lamp': shadowE(T * 0.25); blit(spriteLamp(T)); glow(ctx, cx, by - T * 1.55, T * 0.8, '#ffb14a', 0.8 + Math.sin(G.t * 9 + o.x) * 0.05); break;
      case 'sign': shadowE(T * 0.3); blit(spriteSign(T)); break;
      case 'town': blit(spriteTown(T), cx, by + T * 0.35, 1.4); break;
      case 'shrine': blit(spriteShrine(T), cx, by + T * 0.15); break;
      case 'cave': blit(spriteCaveMouth(T), cx, by + 2); break;
      case 'spire': blit(spriteSpire(T, S.flags.boss2Down), cx, by + 2); if (S.flags.boss2Down) drawGlow(ctx, cx, by - T * 3.9, T * 1.6, '#bff4ff', 0.5 + 0.2 * Math.sin(G.t * 3)); break;
      case 'wheel': {
        const r = T * 0.78, wy = by - T * 0.95, sp = S.flags.tideLow ? G.t * 0.2 : 0;
        shadowE(T * 1.1, 0.4);
        ctx.save(); ctx.fillStyle = '#4a3424'; ctx.fillRect(cx - T * 0.9, by - T * 0.35, T * 1.8, T * 0.3); ctx.fillRect(cx - 6, wy, 12, by - wy - T * 0.2);
        ctx.translate(cx, wy); ctx.rotate(sp);
        ctx.strokeStyle = '#2a1c14'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#8a6040'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12)); ctx.stroke(); ctx.fillStyle = '#a07450'; ctx.beginPath(); ctx.arc(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12), 6, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#c8a060'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
        ctx.restore();
        if (!S.flags.tideLow) drawGlow(ctx, cx, wy, T * 1.2, '#8fe8ff', 0.18 + 0.1 * Math.sin(G.t * 3));
        break;
      }
      case 'lift': shadowE(T * 0.5); blit(spriteLift(T), cx, by + T * 0.05); if (S.flags.lift) glow(ctx, cx, by - T * 0.3, T * 0.9, '#ffe9a0', 0.3); break;
      case 'torch': {
        const onFloor = !this.solid(o.x, o.y), fx = cx, fy = o.y * T + (onFloor ? -T * 0.1 : T * 0.42), fl = Math.sin(G.t * 17 + o.x) * 0.15 + Math.sin(G.t * 7) * 0.1;
        if (onFloor) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(fx, (o.y + 0.9) * T, 10, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a3a2a'; ctx.fillRect(fx - 3, fy, 6, T * 0.95); ctx.fillStyle = '#6a5a4a'; ctx.fillRect(fx - 9, fy - 2, 18, 7); }
        else { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(fx - 3, fy, 6, T * 0.3); }
        glow(ctx, fx, fy - 6, T * (0.9 + fl), '#ff9a3a', 0.9);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.ellipse(fx, fy - 6, 5, 10 + fl * 10, 0, 0, TAU); ctx.fill(); ctx.restore();
        if (Math.random() < 0.08) this.ps.emit({ x: fx, y: fy - 12, vx: rand(-10, 10), vy: rand(-50, -25), life: rand(0.5, 1), size: rand(3, 5), color: '#ffb04a' });
        break;
      }
      case 'boss': {
        if (S.flags[o.flag]) break;
        const im = Art.get(o.art || 'boss_colossus'), h = T * 3.6, s = h / im.height;
        shadowE(T * 1.4, 0.45);
        glow(ctx, cx, by - h * 0.5, T * 3, o.color || '#ff3fd0', 0.35 + 0.15 * Math.sin(G.t * 2));
        ctx.save(); ctx.translate(Math.round(cx), Math.round(by + Math.sin(G.t * 1.4) * 3));
        if (Art.pixel[o.art || 'boss_colossus']) { ctx.imageSmoothingEnabled = false; const ps = Math.max(1, Math.round(s * 2) / 2); ctx.scale(ps, ps); } else ctx.scale(s, s);
        ctx.drawImage(im, -im.width / 2, -im.height); ctx.restore();
        break;
      }
      case 'save': {
        const y = by - T * 1.0 + Math.sin(G.t * 2) * 6;
        shadowE(T * 0.32);
        glow(ctx, cx, y, T * 1.4, '#8fe8ff', 0.7);
        ctx.save(); ctx.translate(cx, y); ctx.scale(Math.cos(G.t * 1.4) * 0.3 + 0.7, 1);
        ctx.fillStyle = lgrad(ctx, -18, 0, 18, 0, [[0, '#e6fbff'], [0.5, '#8fe8ff'], [1, '#3a8ad8']]); ctx.strokeStyle = '#1a3a6a'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, -T * 0.55); ctx.lineTo(T * 0.3, 0); ctx.lineTo(0, T * 0.55); ctx.lineTo(-T * 0.3, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        if (Math.random() < 0.12) this.ps.emit({ x: cx + rand(-24, 24), y: by - rand(0, 30), vy: -50, life: 1, size: 5, color: '#bff4ff', type: 'star', rot: rand(0, TAU) });
        break;
      }
      case 'chest': {
        const open = S.flags[o.id], y = by - T * 0.12, w = T * 0.78, h = T * 0.42;
        shadowE(T * 0.42);
        ctx.save(); ctx.translate(cx, y);
        ctx.fillStyle = lgrad(ctx, 0, -h, 0, 0, [[0, '#a8622a'], [1, '#5a3010']]); ctx.strokeStyle = '#2a1404'; ctx.lineWidth = 2.5;
        UI.rr(ctx, -w / 2, -h, w, h, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8b84a'; ctx.fillRect(-w / 2, -h * 0.62, w, 5); ctx.fillRect(-5, -h * 0.78, 10, 13);
        if (open) { ctx.fillStyle = '#3a1a08'; UI.rr(ctx, -w / 2, -h - T * 0.18, w, T * 0.2, 5); ctx.fill(); ctx.stroke(); }
        else { ctx.fillStyle = lgrad(ctx, 0, -h - T * 0.3, 0, -h, [[0, '#c8783a'], [1, '#8a4a1a']]); ctx.beginPath(); ctx.moveTo(-w / 2, -h); ctx.quadraticCurveTo(0, -h - T * 0.36, w / 2, -h); ctx.closePath(); ctx.fill(); ctx.stroke(); glow(ctx, 0, -h * 0.6, T * 0.8, '#ffe36a', 0.22 + 0.12 * Math.sin(G.t * 3)); }
        ctx.restore();
        break;
      }
      case 'draw': {
        const sp = SPELLS[o.spell], used = this.dpUsed[o.id], y = by - T * 0.8;
        ctx.save(); ctx.fillStyle = rgba(sp.color, 0.35); ctx.beginPath(); ctx.ellipse(cx, by - T * 0.15, T * 0.45, T * 0.14, 0, 0, TAU); ctx.fill(); ctx.restore();
        glow(ctx, cx, y, used ? T * 0.5 : T * (1.1 + Math.sin(G.t * 4) * 0.1), sp.color, used ? 0.3 : 0.9);
        if (!used) for (let i = 0; i < 3; i++) { const a = G.t * 3 + i * TAU / 3; glow(ctx, cx + Math.cos(a) * T * 0.45, y + Math.sin(a) * T * 0.18, T * 0.22, sp.color, 0.9); }
        break;
      }
    }
  }
  heartRays(ctx, x, y) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(G.t * 0.15);
    for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); const a = 0.07 + 0.04 * Math.sin(G.t * 2 + i); ctx.fillStyle = lgrad(ctx, 0, 0, 0, -this.T * 4, [[0, `rgba(220,200,255,${a})`], [1, 'rgba(220,200,255,0)']]); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(22, -this.T * 4); ctx.lineTo(-22, -this.T * 4); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  drawLighting(ctx, cx, cy) {
    const mode = this.map.light, T = this.T;
    if (mode === 'day') {
      const cl = cloudLayer(), ox = ((G.t * 14 + cx * 0.6) % 1024 + 1024) % 1024, oy = ((G.t * 6 + cy * 0.6) % 1024 + 1024) % 1024;
      ctx.save(); ctx.globalAlpha = 0.5;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ctx.drawImage(cl, -ox + i * 1024, -oy + j * 1024);
      ctx.restore();
      return;
    }
    // Gemini repaints already carry painted shadows and lantern light, so they get a lighter darkness layer
    const dark = this.art.repainted
      ? ({ dusk: 'rgba(30,18,62,0.4)', forest: 'rgba(6,22,14,0.34)', cave: 'rgba(2,4,12,0.5)', deep: 'rgba(8,2,12,0.54)', tide: 'rgba(2,12,18,0.42)' }[mode] || 'rgba(0,0,0,0.35)')
      : ({ dusk: 'rgba(30,18,62,0.48)', forest: 'rgba(6,22,14,0.42)', cave: 'rgba(2,4,12,0.86)', deep: 'rgba(8,2,12,0.88)', tide: 'rgba(2,14,22,0.66)' }[mode] || 'rgba(0,0,0,0.5)');
    const L = this.lctx, m = lightMask();
    L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, W, H);
    L.fillStyle = dark; L.fillRect(0, 0, W, H);
    L.globalCompositeOperation = 'destination-out';
    const pr = { dusk: 2.6, forest: 2.4, cave: 4.6, deep: 4.2 }[mode] || 3;
    const px = (this.p.fx + 0.5) * T - cx, py = (this.p.fy + 0.3) * T - cy;
    const all = [...this.lights, { x: px + cx, y: py + cy, r: T * pr, a: 1, flick: mode === 'cave' || mode === 'deep' || mode === 'tide' ? 0.04 : 0, player: true }];
    const glows = [];
    for (const l of all) {
      const sx = l.x - cx, sy = l.y - cy;
      let r = l.r; if (l.heart && S.flags.bossDown) r *= 1.6;
      if (sx < -r || sx > W + r || sy < -r || sy > H + r) continue;
      const f = l.flick ? 1 + Math.sin(G.t * 11 + l.x * 0.1) * l.flick * 0.6 + Math.sin(G.t * 23 + l.y) * l.flick * 0.4 : 1;
      L.globalAlpha = Math.min(1, l.a * (l.dapple ? 0.6 + 0.25 * Math.sin(G.t * 0.8 + l.x) : 1));
      L.drawImage(m, sx - r * f, sy - r * f, r * 2 * f, r * 2 * f);
      if (l.color && !l.dapple) glows.push([sx, sy, r * 0.55 * f, l.color, l.a * 0.35]);
    }
    L.globalAlpha = 1;
    ctx.drawImage(this.light, 0, 0);
    for (const g of glows) drawGlow(ctx, g[0], g[1], g[2], g[3], g[4]);
    if (mode === 'forest') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = ((i * 310 - cx * 0.3) % 1600 + 1600) % 1600 - 200, a = 0.05 + 0.03 * Math.sin(G.t * 0.5 + i);
        ctx.save(); ctx.translate(x, -40); ctx.rotate(0.35);
        ctx.fillStyle = lgrad(ctx, 0, 0, 0, 900, [[0, `rgba(255,245,190,${a})`], [1, 'rgba(255,245,190,0)']]);
        ctx.fillRect(-30, 0, 60 + i * 12, 900); ctx.restore();
      }
      ctx.restore();
    }
    if (mode === 'dusk') {
      ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, 'rgba(255,140,90,0.12)'], [1, 'rgba(60,20,90,0.1)']]); ctx.fillRect(0, 0, W, H);
    }
  }
  drawUI(ctx) {
    if (this.nameT > 0) {
      const a = Math.min(1, this.nameT * 2, (3.2 - this.nameT) * 3);
      ctx.save(); ctx.globalAlpha = a;
      ctx.fillStyle = lgrad(ctx, 0, 0, 640, 0, [[0, 'rgba(8,10,30,0.85)'], [1, 'rgba(8,10,30,0)']]); ctx.fillRect(0, 30, 640, 70);
      UI.text(ctx, this.map.name, 40, 66, { size: 40, weight: 700, font: SERIF, color: '#fff3d8' });
      ctx.restore();
    }
    const busy = this.dlg || this.menu || this.chooser || this.card || this.shop;
    if (this.id === 'world' && this.mini && !busy) this.drawMinimap(ctx);
    if (!busy) {
      if (UI.button(ctx, W - 170, 16, 154, 56, 'Menu', { size: 24, glow: storyUnlocked(S).length > (S.storySeen || 0) })) this.openMenu();
      if (UI.button(ctx, W - 236, 16, 56, 56, Sound.muted ? '×' : '♪', { size: 26 })) Sound.setMuted(!Sound.muted);
      if (!S.flags.walked && this.id === 'village') UI.text(ctx, 'Tap where you want to go. Tap people to talk.', W / 2, 660, { size: 24, weight: 700, align: 'center', color: '#ffffff', stroke: 'rgba(10,10,30,0.85)', strokeW: 6, alpha: 0.7 + 0.3 * Math.sin(G.t * 3) });
    }
    if (this.dlg) this.dlg.draw(ctx);
    if (this.chooser) this.drawChooser(ctx);
    if (this.shop) this.drawShop(ctx);
    if (this.menu) this.menu.draw(ctx);
    if (this.card) this.drawCard(ctx);
  }
  drawMinimap(ctx) {
    const m = this.mini, x = 18, y = H - m.height - 18;
    ctx.save(); ctx.globalAlpha = 0.9;
    UI.panel(ctx, x - 6, y - 6, m.width + 12, m.height + 12, { r: 10 });
    ctx.drawImage(m, x, y);
    const s = m.width / (this.Wt * this.T);
    const mark = (tx, ty, col, r) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + (tx + 0.5) * this.T * s, y + (ty + 0.5) * this.T * s, r, 0, TAU); ctx.fill(); };
    mark(5.5, 26.5, '#ffd27a', 4); mark(41, 3, '#c9a2ff', 4); mark(41.5, 27, '#8fe8ff', 3);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(G.t * 6);
    mark(this.p.fx, this.p.fy, '#ffffff', 4.5);
    ctx.restore();
  }
  drawChooser(ctx) {
    const c = this.chooser, n = c.options.length, w = Math.max(520, 60 + n * 238), h = 230, x = W / 2 - w / 2, y = 380;
    UI.panel(ctx, x, y, w, h);
    UI.text(ctx, c.title, x + 30, y + 40, { size: 24, weight: 700, maxW: w - 60 });
    c.options.forEach((o, i) => {
      if (UI.button(ctx, x + 30 + i * 238, y + 76, 222, 80, o.label, { sub: o.sub, size: 26, color: o.color })) { this.chooser = null; o.fn(); }
    });
    if (UI.button(ctx, x + w - 150, y + 170, 120, 44, 'Cancel', { size: 18, sfx: 'cancel' })) this.chooser = null;
  }
  drawShop(ctx) {
    const s = this.shop; s.t += G.rawDt;
    ctx.fillStyle = 'rgba(3,5,18,0.6)'; ctx.fillRect(0, 0, W, H);
    const shop = SHOPS[s.kind] || SHOPS.brindle, list = shop.items, step = list.length > 4 ? 72 : 80;
    const x = 200, y = list.length > 4 ? 46 : 70, w = 880, h = list.length > 4 ? 628 : 560;
    UI.panel(ctx, x, y, w, h, { r: 18 });
    const pr = Art.portrait(shop.art);
    ctx.save(); UI.rr(ctx, x + 24, y + 24, 110, 110, 12); ctx.clip(); ctx.fillStyle = rgrad(ctx, x + 79, y + 70, 80, [[0, '#f6ead0'], [1, '#d9c193']]); ctx.fillRect(x + 24, y + 24, 110, 110); ctx.drawImage(pr, x + 24, y + 24, 110, 110); ctx.restore(); ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, x + 24, y + 24, 110, 110, 12); ctx.stroke();
    UI.text(ctx, shop.name, x + 154, y + 54, { size: 34, weight: 700, font: SERIF, color: '#ffe9a0' });
    UI.text(ctx, shop.quote, x + 154, y + 96, { size: 19, color: '#c8d0f0' });
    UI.text(ctx, `Gil: ${S.gil || 0}`, x + w - 30, y + 54, { size: 28, weight: 800, align: 'right', color: '#ffd86a' });
    list.forEach((k, i) => {
      const it = ITEMS[k], price = PRICES[k], can = (S.gil || 0) >= price, yy = y + 142 + i * step;
      UI.text(ctx, it.name, x + 40, yy + 22, { size: 26, weight: 800 });
      UI.text(ctx, it.desc, x + 40, yy + 52, { size: 17, color: '#b8c4e8' });
      UI.text(ctx, `You have ${S.items[k] || 0}`, x + 520, yy + 36, { size: 18, color: '#c8d0f0', align: 'right' });
      if (UI.button(ctx, x + 560, yy + 6, 280, 62, `Buy  ${price} Gil`, { size: 22, disabled: !can })) {
        S.gil -= price; S.items[k] = (S.items[k] || 0) + 1; Sound.sfx('chest'); s.msg = { text: `Bought a ${it.name}!`, t: 1.8 }; saveGame();
      }
    });
    if (s.msg) { s.msg.t -= G.rawDt; UI.text(ctx, s.msg.text, x + 40, y + h - 40, { size: 22, weight: 700, color: '#bfffd0', alpha: Math.min(1, s.msg.t * 2) }); if (s.msg.t <= 0) s.msg = null; }
    if (UI.button(ctx, x + w - 210, y + h - 76, 180, 56, 'Leave', { size: 22, sfx: 'cancel' })) { this.shop = null; this.say([[shop.who in SPEAKERS ? shop.who : 'kael', 'Come back anytime, heroes!']]); }
  }
  drawCard(ctx) {
    const c = this.card; c.t += G.rawDt;
    ctx.fillStyle = `rgba(3,4,14,${Math.min(0.92, c.t)})`; ctx.fillRect(0, 0, W, H);
    const a = clamp(c.t - 0.4, 0, 1);
    const two = c.ch === 2;
    UI.text(ctx, two ? 'End of Chapter 2' : 'End of Chapter 1', W / 2, 220, { size: 30, weight: 600, align: 'center', color: '#c8d0ff', alpha: a });
    UI.text(ctx, two ? 'The Lighthouse Rekindled' : 'The Heartcrystal Sings', W / 2, 290, { size: 60, weight: 700, font: SERIF, align: 'center', color: '#fff3d8', alpha: a, shadowColor: two ? '#4ab8ff' : '#c9a2ff', blur: 24 });
    UI.text(ctx, two ? 'Thank you for playing!' : 'Next...', W / 2, 380, { size: 28, weight: 600, align: 'center', alpha: clamp(c.t - 1, 0, 1) });
    UI.text(ctx, two ? 'Chapter 3: Lumen City, coming soon...' : 'Chapter 2: The Sunken Spire', W / 2, 430, { size: two ? 24 : 34, weight: two ? 600 : 700, font: two ? undefined : SERIF, align: 'center', color: '#9ad8ff', alpha: clamp(c.t - 1.4, 0, 1) });
    if (c.t > 2) UI.text(ctx, two ? 'Tap to keep exploring' : 'Tap to begin', W / 2, 560, { size: 22, weight: 700, align: 'center', alpha: 0.6 + 0.4 * Math.sin(G.t * 4) });
  }
}

UI.paperize(ExploreScene.prototype, ['drawChooser', 'drawShop']);
POST.load();
