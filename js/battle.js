'use strict';
// ============================================================
//  BATTLE: ATB, Attack, Draw, Magic, Guardians (summon + boost),
//  Limits (three minigames), items, victory / defeat
// ============================================================
const HERO_POS = [[872, 350], [994, 432], [1116, 514]];
const ENEMY_POS = { 1: [[340, 470]], 2: [[270, 400], [440, 500]], 3: [[215, 372], [440, 440], [250, 520]] };
function weightedPick(list) { const tot = list.reduce((s, [, w]) => s + w, 0); let r = Math.random() * tot; for (const [id, w] of list) { r -= w; if (r <= 0) return id; } return list[0][0]; }

Art.silhouette = function (k) {
  this._sil = this._sil || {};
  if (this._sil[k]) return this._sil[k];
  const src = this.img[k], c = mk(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return (this._sil[k] = c);
};

class Battle {
  constructor(opt) {
    this.opt = opt;
    this.snap = JSON.stringify(S);
    this.ps = new PSystem(); this.fl = new Floaters();
    this.heroes = S.party.map((h, i) => this.heroActor(h, i));
    const n = opt.enemies.length;
    const counts = {};
    this.enemies = opt.enemies.map((id, i) => {
      const e = this.enemyActor(id, opt.boss ? [345, 528] : ENEMY_POS[n][i], i);
      counts[id] = (counts[id] || 0) + 1;
      if (opt.enemies.filter(x => x === id).length > 1) e.name += ' ' + 'ABC'[counts[id] - 1];
      return e;
    });
    this.all = [...this.heroes, ...this.enemies];
    this.ready = []; this.queue = []; this.busy = false; this.menu = null;
    this.banner = null; this.state = 'intro'; this.cin = null; this.mini = null; this.result = null;
    this.bolts = []; this.slashes = []; this.drewGuardian = false; this.help = null;
    this.affStart = S.party.map(h => Object.assign({}, h.aff || {}));
  }
  heroActor(h, i) {
    const st = heroStats(h), d = HEROES[h.id];
    return { side: 'hero', ref: h, id: h.id, def: d, name: d.name, art: d.art, lv: h.lv, stats: st, hp: Math.max(1, h.hp), maxHp: st.hpMax, hx: HERO_POS[i][0], hy: HERO_POS[i][1], ox: 0, oy: 0, kb: 0, sc: 1, alpha: 1, flash: 0, height: 180, atb: rand(0.25, 0.65), pose: null, dead: false, phase: rand(0, TAU) };
  }
  enemyActor(id, pos, i) {
    const d = ENEMIES[id];
    return { side: 'enemy', id, def: d, name: d.name, art: d.art, lv: d.lv, stats: { str: d.str, vit: d.vit, mag: d.mag, spr: d.spr, spd: d.spd }, hp: d.hp, maxHp: d.hp, hx: pos[0], hy: pos[1], ox: 0, oy: 0, kb: 0, sc: 1, alpha: 1, flash: 0, height: Art.pixel && Art.pixel[d.art] ? Art.img[d.art].height * 2 : d.height, atb: rand(0, 0.45), dead: false, phase: rand(0, TAU), float: !!d.float, boss: !!d.boss, pixel: !!(Art.pixel && Art.pixel[d.art]) };
  }
  refreshStats(a) {
    if (a.side !== 'hero') return;
    a.stats = heroStats(a.ref); a.maxHp = a.stats.hpMax; a.hp = Math.min(a.hp, a.maxHp);
  }
  enter() {
    Sound.music(this.opt.boss ? 'boss' : 'battle');
    this.enemies.forEach(e => { e.ox = -520; });
    this.heroes.forEach(h => { h.ox = 420; });
    (async () => {
      await Promise.all([...this.enemies.map(e => tween(e, { ox: 0 }, 0.65, Ease.outCubic)),
      ...this.heroes.map((h, i) => wait(i * 0.08).then(() => tween(h, { ox: 0 }, 0.55, Ease.outCubic)))]);
      this.showBanner(this.opt.boss ? 'The Hollow Colossus awakens!' : (this.enemies.length > 1 ? 'Monsters appear!' : `A ${this.enemies[0].def.name} appears!`), 1.3);
      this.state = 'running';
    })();
  }
  showBanner(text, dur = 1.1) { this.banner = { text, t: dur, max: dur }; }

  // ---------------- loop ----------------
  update(dt) {
    this.ps.update(dt); this.fl.update(dt);
    this.bolts.forEach(b => b.t -= dt); this.bolts = this.bolts.filter(b => b.t > 0);
    this.slashes.forEach(s => s.t -= dt); this.slashes = this.slashes.filter(s => s.t > 0);
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    if (this.help) { this.help.t -= dt; if (this.help.t <= 0) this.help = null; }
    if (Math.random() < dt * 5) this.ps.emit({ x: rand(0, W), y: rand(260, 540), vx: rand(-10, 10), vy: rand(-22, -6), life: rand(3, 6), size: rand(4, 9), color: this.opt.mote || '#bcd8ff', alpha: 0.3 });
    for (const a of this.all) if (a.flash > 0) a.flash = Math.max(0, a.flash - dt * 3.5);
    if (this.cin && this.cin.pulse > 0) this.cin.pulse = Math.max(0, this.cin.pulse - dt * 5);
    const key = G.pressed[' '] || G.pressed['Enter'];
    if (key && (this.mini || (this.cin && this.cin.on))) this.onTap({ x: W / 2, y: H / 2, key: true });
    if (this.mini) this.updateMini(dt);
    if (this.state !== 'running') return;
    if (this.wantRun && !this.busy) { this.wantRun = false; this.doRun(); return; }
    if (!this.busy && this.queue.length) this.runNext();
    else if (!this.busy && !this.ready.length && !this.queue.length) this.tick(dt);
    const active = this.ready[0];
    if (active && (!this.menu || this.menu.a !== active)) this.openMenu(active);
    if (!active && this.menu) this.menu = null;
  }
  tick(dt) {
    const k = 1.45;
    for (const a of this.all) {
      if (a.dead || a.waiting) continue;
      if (a.charging) {
        a.charging.t += dt * k * (a.stats.spd + 30) / 45;
        if (a.charging.t >= a.charging.need) { a.waiting = true; this.queue.push({ type: 'summon', a, gid: a.charging.gid }); }
        continue;
      }
      a.atb = Math.min(1, a.atb + dt * k * (a.stats.spd + 22) / 100 * (a.enraged ? 1.25 : 1));
      if (a.atb >= 1) {
        a.waiting = true;
        if (a.side === 'hero') { this.ready.push(a); Sound.sfx('cursor'); }
        else this.queue.push({ type: 'enemy', a });
      }
    }
  }
  openMenu(a) { this.menu = { a, mode: 'main' }; tween(a, { ox: -36 }, 0.2); }
  commit(act) {
    const a = this.menu.a;
    this.ready = this.ready.filter(x => x !== a);
    this.menu = null;
    if (act.type === 'gfstart') {
      a.charging = { gid: act.gid, t: 0, need: summonNeed(a.ref, act.gid) };
      a.atb = 0; a.waiting = false;
      Sound.sfx('charge');
      this.fl.add(`Calling ${GUARDIANS[act.gid].name}...`, a.hx, a.hy - a.height - 20, { size: 24, color: GUARDIANS[act.gid].color, vy: -30 });
      tween(a, { ox: 0 }, 0.2);
      return;
    }
    act.a = a; this.queue.push(act);
  }
  async runNext() {
    const act = this.queue.shift();
    const a = act.a;
    if (a.dead) { a.waiting = false; a.charging = null; return; }
    this.busy = true;
    try { await this.execute(act); } catch (e) { console.error(e); }
    a.pose = null; a.atb = 0; a.waiting = false;
    if (act.type === 'summon') a.charging = null;
    await wait(0.14);
    this.busy = false;
    this.checkEnd();
  }
  execute(act) {
    const a = act.a;
    switch (act.type) {
      case 'attack': return this.doAttack(a, this.validTarget(act.t, 'enemy'));
      case 'magic': return this.castSpell(a, act.spell, this.validTarget(act.t, SPELLS[act.spell].target === 'ally' ? 'ally' : 'enemy'));
      case 'draw': return this.doDraw(a, this.validTarget(act.t, 'enemy'), act.spell, act.mode);
      case 'item': return this.useItem(a, act.item, act.t);
      case 'summon': return this.doSummon(a, act.gid);
      case 'limit': return this.doLimit(a, this.validTarget(act.t, 'enemy'));
      case 'enemy': return this.enemyAct(a);
    }
  }
  validTarget(t, kind) {
    if (kind === 'enemy') return t && !t.dead && t.side === 'enemy' ? t : pick(this.enemies.filter(e => !e.dead));
    if (kind === 'ally') return t && !t.dead ? t : this.heroes.filter(h => !h.dead).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    return t;
  }
  checkEnd() {
    if (this.state !== 'running') return;
    if (this.enemies.every(e => e.dead)) this.victory();
    else if (this.heroes.every(h => h.dead)) this.defeat();
  }

  // ---------------- maths ----------------
  phys(a, t, mult = 1) {
    const base = a.side === 'hero' ? a.stats.str * 3 + a.lv * 2 : a.stats.str * 4 + a.lv * 3;
    let d = base * mult * rand(0.92, 1.08) * 100 / (100 + t.stats.vit * 4);
    const crit = a.side === 'hero' && Math.random() < 0.07;
    if (crit) d *= 1.6;
    return { dmg: Math.max(1, Math.round(d)), crit };
  }
  magic(a, t, power) { return Math.max(1, Math.round(power * (a.stats.mag + 10) / 10 * rand(0.94, 1.06) * 100 / (100 + t.stats.spr * 4))); }
  center(t) { return { x: t.hx + t.ox + t.kb, y: t.hy + t.oy - t.height * 0.48 - (t.float ? 40 : 0) }; }
  damage(t, amount, o = {}) {
    if (!t || t.dead) return 0;
    let mult = 1, tag = null;
    const d = t.def;
    if (o.elem && t.side === 'enemy') {
      if (d.absorb && d.absorb.includes(o.elem)) { this.heal(t, Math.round(amount * 0.7)); this.fl.add('ABSORB', this.center(t).x, this.center(t).y - t.height * 0.4, { color: '#8fe8ff', size: 26 }); return 0; }
      if (d.weak && d.weak[o.elem]) { mult = d.weak[o.elem]; tag = 'WEAK!'; }
      else if (d.resist && d.resist[o.elem]) { mult = d.resist[o.elem]; tag = 'Resist'; }
    }
    if (o.elem && t.side === 'hero') { const red = elemDef(t.ref, o.elem); if (red > 0) { mult *= 1 - red; tag = 'Guard'; } }
    if (t.charging) mult *= 0.5;
    const n = Math.max(1, Math.round(amount * mult));
    t.hp = Math.max(0, t.hp - n);
    const c = this.center(t);
    this.fl.add(String(n), c.x + rand(-16, 16), c.y + rand(-10, 10), { color: o.crit ? '#ffe36a' : '#ffffff', size: o.crit ? 54 : 44 });
    if (tag) { this.fl.add(tag, c.x, c.y - t.height * 0.42, { color: tag === 'WEAK!' ? '#ffb43a' : tag === 'Guard' ? '#9ad8ff' : '#a8b8d8', size: 30, vy: -40 }); if (tag === 'WEAK!') Sound.sfx('weak'); }
    if (o.crit) this.fl.add('CRITICAL!', c.x, c.y - t.height * 0.55, { color: '#ffe36a', size: 26, vy: -30 });
    if (t.charging) this.fl.add('Shielded', c.x, c.y + 40, { color: '#d8c8ff', size: 20, vy: -20 });
    t.flash = 1; shake(o.crit ? 11 : t.side === 'hero' ? 6 : 4);
    t.kb = t.side === 'enemy' ? -22 : 22; tween(t, { kb: 0 }, 0.3, Ease.outCubic);
    if (t.hp <= 0) this.kill(t);
    return n;
  }
  heal(t, n) {
    if (!t || t.dead) return;
    t.hp = Math.min(t.maxHp, t.hp + Math.round(n));
    const c = this.center(t);
    this.fl.add('+' + Math.round(n), c.x, c.y, { color: '#8affb0', size: 42 });
  }
  kill(t) {
    t.dead = true; t.waiting = false; t.charging = null;
    this.ready = this.ready.filter(x => x !== t);
    this.queue = this.queue.filter(q => q.a !== t);
    const c = this.center(t);
    if (t.side === 'enemy') {
      Sound.sfx('die');
      this.ps.burst(c.x, c.y, t.boss ? 120 : 40, { type: 'shard', color: t.def.color, size: t.boss ? 16 : 9, speed: t.boss ? 600 : 320, life: 1.1, g: 300, add: false });
      this.ps.burst(c.x, c.y, 24, { color: t.def.color, size: t.boss ? 60 : 26, speed: 180, life: 0.8 });
      tween(t, { alpha: 0, sc: 1.12 }, t.boss ? 1.2 : 0.5);
    } else {
      this.fl.add('KO', c.x, c.y - 40, { color: '#ff7a7a', size: 34 });
      Sound.sfx('die');
    }
  }

  // ---------------- actions ----------------
  async doAttack(a, t, mult = 1) {
    if (!t) return;
    const off = a.side === 'hero' ? (t.boss ? 215 : 100) : -100;
    a.pose = 'run';
    await tween(a, { ox: t.hx + off - a.hx, oy: t.hy - a.hy + 8 }, 0.26, Ease.inOutCubic);
    a.pose = 'attack1'; await wait(0.07); a.pose = 'attack2';
    const el = a.side === 'hero' ? elemAtk(a.ref) : null, elSp = el && Object.keys(SPELLS).find(k => SPELLS[k].elem === el);
    this.slashFx(t, el ? SPELLS[elSp].color : a.side === 'hero' ? '#e6eeff' : '#ffb0c8');
    if (el) this.ps.burst(this.center(t).x, this.center(t).y, 18, { color: SPELLS[elSp].color, size: 14, speed: 300, life: 0.45 });
    Sound.sfx(a.side === 'hero' ? 'slash' : 'hit');
    const r = this.phys(a, t, mult);
    this.damage(t, r.dmg, { crit: r.crit, elem: el });
    await wait(0.28);
    a.pose = 'ready';
    await tween(a, { ox: 0, oy: 0 }, 0.3, Ease.outCubic);
  }
  slashFx(t, color, big = 1) {
    const c = this.center(t);
    this.slashes.push({ x: c.x, y: c.y, t: 0.22, max: 0.22, rot: rand(-0.9, -0.4), color, r: 80 * big * (t.boss ? 1.6 : 1) });
    this.ps.burst(c.x, c.y, 14, { type: 'spark', color, size: 9, speed: 520, life: 0.32, drag: 4 });
    this.ps.burst(c.x, c.y, 4, { color, size: 30 * big, speed: 40, life: 0.25 });
  }
  async castAnim(a, color) {
    a.pose = 'cast';
    Sound.sfx('charge');
    tween(a, { oy: -12 }, 0.2);
    const cx = a.hx + a.ox, cy = a.hy - a.height * 0.45 - (a.float ? 40 : 0);
    for (let i = 0; i < 18; i++) { const an = rand(0, TAU), r = rand(50, 95); this.ps.emit({ x: cx + Math.cos(an) * r, y: cy + Math.sin(an) * r, vx: -Math.cos(an) * r * 2.2, vy: -Math.sin(an) * r * 2.2, life: 0.45, size: rand(8, 15), color }); }
    this.ps.emit({ type: 'ring', x: cx, y: a.hy, color, r0: 10, r1: 80, life: 0.5, size: 4, flat: 0.32 });
    await wait(0.45);
  }
  async spellFx(sp, t, big = 1) {
    const { x: cx, y: cy } = this.center(t);
    if (sp === 'flame') {
      Sound.sfx('flame');
      for (let k = 0; k < 3; k++) {
        this.ps.burst(cx + rand(-30, 30) * big, cy + rand(-30, 30) * big, 22, { color: '#ff7a2a', size: 30 * big, speed: 200 * big, life: 0.6, drag: 3 });
        this.ps.burst(cx, cy, 12, { color: '#ffd25a', size: 16 * big, speed: 130 * big, life: 0.5, g: -300 });
        this.ps.ring(cx, cy, '#ff9a4a', 110 * big, 0.4, 8);
        flash('#ff8a3a', 0.16); shake(5 * big);
        await wait(0.14);
      }
      for (let i = 0; i < 22; i++) this.ps.emit({ x: cx + rand(-60, 60) * big, y: cy + rand(-20, 40), vx: rand(-20, 20), vy: rand(-180, -80), life: rand(0.6, 1.1), size: rand(5, 9), color: '#ffb03a' });
    } else if (sp === 'aqua') {
      Sound.sfx('frost');
      // a spinning water sphere that bursts into a wave
      for (let i = 0; i < 26; i++) { const an = i / 26 * TAU; this.ps.emit({ type: 'glow', x: cx + Math.cos(an) * 90 * big, y: cy + Math.sin(an) * 60 * big, vx: -Math.sin(an) * 260 * big, vy: Math.cos(an) * 170 * big, life: 0.4, size: 12 * big, color: i % 2 ? '#4ab8ff' : '#bff4ff' }); }
      await wait(0.32);
      this.ps.burst(cx, cy, 34, { color: '#3aa8ff', size: 18 * big, speed: 360 * big, life: 0.7, g: 600, drag: 1 });
      this.ps.burst(cx, cy, 18, { color: '#e0faff', size: 10 * big, speed: 240 * big, life: 0.5, g: 500 });
      this.ps.emit({ type: 'ring', x: cx, y: t.hy, color: '#7fd8ff', r0: 20, r1: 160 * big, life: 0.6, size: 7, flat: 0.32 });
      this.ps.ring(cx, cy, '#8fe0ff', 130 * big, 0.45, 8);
      flash('#7fd0ff', 0.25); shake(6 * big);
      await wait(0.25);
    } else if (sp === 'frost') {
      Sound.sfx('frost');
      for (let i = 0; i < 18; i++) { const an = i / 18 * TAU, r = 170 * big; this.ps.emit({ type: 'shard', x: cx + Math.cos(an) * r, y: cy + Math.sin(an) * r * 0.7, vx: -Math.cos(an) * r * 3, vy: -Math.sin(an) * r * 0.7 * 3, life: 0.33, size: 14 * big, color: '#dff8ff', rot: an + Math.PI / 2 }); }
      await wait(0.3);
      this.ps.burst(cx, cy, 30, { type: 'shard', color: '#bff0ff', size: 12 * big, speed: 380 * big, life: 0.7, drag: 2.5, add: false });
      this.ps.burst(cx, cy, 16, { color: '#8fe8ff', size: 34 * big, speed: 120, life: 0.6 });
      this.ps.ring(cx, cy, '#cff6ff', 140 * big, 0.5, 8);
      flash('#bff4ff', 0.3); shake(6 * big);
      await wait(0.2);
    } else if (sp === 'spark') {
      Sound.sfx('spark');
      for (let k = 0; k < 3; k++) { this.bolts.push({ x1: cx + rand(-90, 90), y1: -20, x2: cx + rand(-12, 12), y2: cy, t: 0.3, w: 7 * big }); await wait(0.07); }
      this.ps.burst(cx, cy, 30, { type: 'spark', color: '#fff27a', size: 10, speed: 520 * big, life: 0.45, drag: 3 });
      this.ps.burst(cx, cy, 10, { color: '#ffe85a', size: 40 * big, speed: 60, life: 0.4 });
      flash('#fff7c0', 0.45); shake(8 * big);
      await wait(0.2);
    } else if (sp === 'heal') {
      Sound.sfx('heal');
      this.ps.emit({ type: 'ring', x: cx, y: t.hy, color: '#8affb0', r0: 10, r1: 95, life: 0.7, size: 5, flat: 0.32 });
      for (let i = 0; i < 30; i++) this.ps.emit({ type: i % 3 ? 'glow' : 'star', x: cx + rand(-50, 50), y: t.hy + rand(-10, 10), vx: rand(-15, 15), vy: rand(-230, -90), life: rand(0.6, 1.1), size: rand(6, 12), color: i % 2 ? '#8affb0' : '#fff6a0', rot: rand(0, TAU) });
      await wait(0.45);
    }
  }
  async castSpell(a, sp, t, free = false) {
    if (!t) return;
    const sd = SPELLS[sp];
    if (!free) { a.ref.stock[sp] = Math.max(0, (a.ref.stock[sp] || 0) - 1); this.refreshStats(a); }
    this.showBanner(sd.name, 1.0);
    await this.castAnim(a, sd.color);
    await this.spellFx(sp, t);
    if (sp === 'heal') this.heal(t, sd.power * (a.stats.mag + 10) / 10 * rand(0.95, 1.05));
    else this.damage(t, this.magic(a, t, sd.power), { elem: sd.elem });
    if (a.side === 'hero') for (const g in GUARDIANS) if (S.guardians[g].owned && GUARDIANS[g].elem === sd.elem) addAffinity(a.ref, g, 1);
    await wait(0.35);
    await tween(a, { ox: 0, oy: 0 }, 0.2);
  }
  drawList(t) { return t.def.draws.filter(d => d[0] !== '@' || !S.guardians[d.slice(1)].owned); }
  async doDraw(a, t, sp, mode) {
    if (!t) return;
    this.showBanner('Draw', 0.8);
    Sound.sfx('draw');
    const gid = sp[0] === '@' ? sp.slice(1) : null;
    const color = gid ? GUARDIANS[gid].color : SPELLS[sp].color;
    const s = this.center(t), tx = a.hx + a.ox, ty = a.hy - a.height * 0.5;
    a.pose = 'cast';
    tween(a, { oy: -8 }, 0.2);
    for (let k = 0; k < 13; k++) {
      for (let j = 0; j < 4; j++) { const ox = rand(-30, 30), oy = rand(-30, 30); this.ps.emit({ x: s.x + ox, y: s.y + oy, vx: (tx - s.x - ox) / 0.5, vy: (ty - s.y - oy) / 0.5, life: 0.5, size: rand(7, 13), color }); }
      await wait(0.05);
    }
    await wait(0.3);
    tween(a, { oy: 0 }, 0.2);
    if (gid) {
      if (Math.random() < 0.45 + a.stats.mag / 80) {
        S.guardians[gid].owned = true; this.drewGuardian = true;
        Sound.sfx('gain'); flash(color, 0.6); shake(10);
        this.ps.burst(tx, ty, 50, { type: 'spark', color, size: 10, speed: 500, life: 0.6, drag: 2 });
        this.showBanner(`${GUARDIANS[gid].name}, ${GUARDIANS[gid].title}, is free!`, 2.4);
      } else { this.fl.add('It resists!', tx, ty - 70, { color: '#c8c8e0', size: 30 }); Sound.sfx('miss'); }
      return;
    }
    const n = clamp(Math.floor(rand(0, 3.4) + (a.stats.mag + a.lv) / 9 - t.lv / 12), 0, 9);
    if (n === 0) { this.fl.add('Draw failed', tx, ty - 70, { color: '#c8c8e0', size: 30 }); Sound.sfx('miss'); return; }
    if (mode === 'cast') {
      const target = SPELLS[sp].target === 'ally' ? this.validTarget(null, 'ally') : t;
      await this.castSpell(a, sp, target, true);
      return;
    }
    const got = addStock(a.ref, sp, n);
    this.refreshStats(a);
    Sound.sfx('gain');
    this.fl.add(got ? `+${got} ${SPELLS[sp].name}` : `${SPELLS[sp].name} is full`, tx, ty - 70, { color, size: 34 });
  }
  async useItem(a, id, t) {
    const it = ITEMS[id];
    if (!(S.items[id] > 0)) return;
    S.items[id]--;
    this.showBanner(it.name, 1);
    a.pose = 'item';
    await tween(a, { oy: -10 }, 0.15);
    if (it.revive) {
      t = t && t.dead ? t : this.heroes.find(h => h.dead);
      if (t) {
        t.dead = false; t.alpha = 1; t.atb = 0; t.hp = Math.round(t.maxHp * it.revive);
        await this.spellFx('heal', t);
        this.fl.add('Revived!', this.center(t).x, this.center(t).y - 60, { color: '#fff6a0', size: 32 });
      }
    } else if (it.healAll) {
      const al = this.heroes.filter(h => !h.dead);
      await Promise.all(al.map(h => this.spellFx('heal', h)));
      al.forEach(h => this.heal(h, it.healAll));
    } else {
      t = this.validTarget(t, 'ally');
      await this.spellFx('heal', t);
      this.heal(t, it.heal);
    }
    await wait(0.3);
    await tween(a, { ox: 0, oy: 0 }, 0.2);
  }
  async doSummon(a, gid) {
    const g = GUARDIANS[gid];
    const c = this.cin = { g, gid, a: 0, gx: W + 380, gy: 390, sc: 0.7, boost: 0, on: false, pulse: 0, show: 1 };
    this.showBanner(g.name, 1.2);
    Sound.sfx('summon');
    await tween(c, { a: 0.9 }, 0.45);
    for (let i = 0; i < 40; i++) this.ps.emit({ x: rand(0, W), y: rand(0, H), vx: rand(-40, 40), vy: rand(-80, -20), life: rand(1, 2), size: rand(6, 16), color: g.color });
    await tween(c, { gx: W * 0.6, sc: 1 }, 0.75, Ease.outBack);
    c.on = true; c.time = 2.6;
    for (let k = 0; k < 26; k++) { await wait(0.1); c.time -= 0.1; }
    c.on = false;
    await tween(c, { gx: W * 0.42, sc: 1.18 }, 0.22, Ease.inCubic);
    Sound.sfx('blast'); flash(g.color, 0.75); shake(20);
    await tween(c, { a: 0.25, show: 0 }, 0.25);
    const glv = guardianLevel(gid);
    const alive = this.enemies.filter(e => !e.dead);
    await Promise.all(alive.map(e => this.spellFx(g.elem, e, 1.7)));
    const base = g.power * (1 + 0.12 * (glv - 1)) * (a.lv + a.stats.mag + 22) / 12;
    alive.forEach(e => this.damage(e, base * (1 + c.boost) * rand(0.95, 1.05) * 100 / (100 + e.stats.spr * 4), { elem: g.elem }));
    await wait(0.6);
    await tween(c, { a: 0 }, 0.35);
    this.cin = null;
    if (a.side === 'hero' && addAffinity(a.ref, gid, 5)) this.fl.add(`${g.name} affinity +5`, a.hx, a.hy - a.height - 30, { size: 22, color: g.color, vy: -40 });
  }
  async doLimit(a, t) {
    const d = HEROES[a.id];
    this.showBanner(d.limitName, 1.5);
    this.help = { text: d.limitHelp, t: d.limit === 'bladerush' ? 4.5 : 3.2 };
    Sound.sfx('limit'); flash('#ffffff', 0.5);
    for (let i = 0; i < 30; i++) this.ps.emit({ x: a.hx + rand(-60, 60), y: a.hy + rand(-10, 10), vx: rand(-20, 20), vy: rand(-320, -120), life: rand(0.5, 0.9), size: rand(8, 16), color: d.color });
    await wait(0.5);
    if (d.limit === 'bladerush') await this.limitBlade(a, t);
    else if (d.limit === 'starfall') await this.limitStars(a);
    else await this.limitQuake(a);
    await tween(a, { ox: 0, oy: 0 }, 0.3);
  }
  triggerBar(dur) {
    return new Promise(res => { const z0 = rand(0.5, 0.78); this.mini = { type: 'trigger', t: 0, dur, z0, z1: z0 + 0.18, res }; });
  }
  async limitBlade(a, t) {
    let perfect = 0;
    for (let i = 0; i < 6; i++) {
      const alive = this.enemies.filter(e => !e.dead); if (!alive.length) break;
      if (!t || t.dead) t = alive[0];
      const ok = await this.triggerBar(0.9 - i * 0.06);
      if (ok) { perfect++; Sound.sfx('perfect'); this.fl.add('PERFECT!', W / 2, 190, { color: '#ffe36a', size: 34, vy: -30 }); }
      const off = t.boss ? 215 : 100;
      a.pose = 'attack1';
      await tween(a, { ox: t.hx + off - a.hx + rand(-24, 24), oy: t.hy - a.hy + rand(-16, 16) }, 0.1, Ease.inCubic);
      a.pose = 'attack2';
      this.slashFx(t, ok ? '#ffe36a' : '#e6eeff', ok ? 1.4 : 1);
      Sound.sfx(ok ? 'crit' : 'slash');
      const r = this.phys(a, t, ok ? 1.3 : 0.75);
      this.damage(t, r.dmg, { crit: r.crit });
      await wait(0.08);
    }
    const alive = this.enemies.filter(e => !e.dead);
    if (perfect >= 4 && alive.length) {
      this.showBanner('Shard Break!', 1.3);
      a.pose = 'victory';
      await tween(a, { ox: -330, oy: -150 }, 0.25, Ease.outCubic);
      a.pose = 'attack2';
      Sound.sfx('blast'); flash('#ffffff', 0.85); shake(20);
      alive.forEach(e => { this.slashFx(e, '#9ae8ff', 2.2); this.damage(e, this.phys(a, e, 2.4).dmg); });
      await wait(0.5);
    }
  }
  limitStars(a) { a.pose = 'cast'; return new Promise(res => { this.mini = { type: 'stars', t: 0, dur: 4.4, stars: [], hits: 0, next: 0.2, a, res }; }); }
  async limitQuake(a) {
    const pw = await new Promise(res => { this.mini = { type: 'mash', t: 0, dur: 2.6, power: 0, pulse: 0, res }; });
    a.pose = 'attack1';
    await tween(a, { ox: -300, oy: -270 }, 0.35, Ease.outCubic);
    a.pose = 'attack2';
    await tween(a, { ox: -380, oy: 0 }, 0.16, Ease.inCubic);
    Sound.sfx('blast'); shake(26); flash('#ffcf8a', 0.6);
    const gx = a.hx - 380, gy = a.hy;
    for (let i = 0; i < 3; i++) this.ps.emit({ type: 'ring', x: gx, y: gy, color: '#ffb36a', r0: 20, r1: 500 + i * 120, life: 0.6 + i * 0.15, size: 10, flat: 0.3 });
    this.ps.burst(gx, gy, 50, { type: 'shard', color: '#8a7a6a', size: 12, speed: 600, life: 1, g: 900, add: false, angle: -Math.PI / 2, spread: 1.2 });
    this.enemies.filter(e => !e.dead).forEach(e => this.damage(e, this.phys(a, e, 1.3 + pw * 2.4).dmg));
    await wait(0.6);
  }
  updateMini(dt) {
    const m = this.mini; m.t += dt;
    if (m.type === 'trigger' && m.t >= m.dur) { this.mini = null; m.res(false); }
    else if (m.type === 'stars') {
      m.next -= dt;
      if (m.next <= 0 && m.t < m.dur - 0.9) { m.next = 0.32; m.stars.push({ x: rand(140, 1140), y: rand(110, 440), t: 0, life: 1.3 }); }
      m.stars.forEach(s => s.t += dt); m.stars = m.stars.filter(s => s.t < s.life);
      if (m.t >= m.dur || this.enemies.every(e => e.dead)) { this.mini = null; m.res(m.hits); }
    } else if (m.type === 'mash') {
      m.power = Math.max(0, m.power - dt * 0.12); m.pulse = Math.max(0, m.pulse - dt * 6);
      if (m.t >= m.dur) { this.mini = null; m.res(m.power); }
    }
  }
  tapMini(p) {
    const m = this.mini;
    if (m.type === 'trigger') { const q = m.t / m.dur; this.mini = null; m.res(q >= m.z0 && q <= m.z1); }
    else if (m.type === 'stars') {
      const s = m.stars.find(s => p.key || dist(s.x, s.y, p.x, p.y) < 70);
      if (!s) return;
      m.stars = m.stars.filter(x => x !== s); m.hits++;
      Sound.sfx('star', m.hits * 2);
      const alive = this.enemies.filter(e => !e.dead); if (!alive.length) return;
      const e = pick(alive), c = this.center(e);
      for (let i = 0; i < 10; i++) this.ps.emit({ type: 'spark', x: s.x, y: s.y, vx: (c.x - s.x) / 0.22 + rand(-40, 40), vy: (c.y - s.y) / 0.22 + rand(-40, 40), life: 0.22, size: 10, color: '#fff6c0' });
      this.ps.burst(s.x, s.y, 10, { type: 'star', color: '#ffe9a0', size: 12, speed: 200, life: 0.5 });
      wait(0.22).then(() => { if (!e.dead) { this.ps.burst(c.x, c.y, 12, { color: '#c9a2ff', size: 24, speed: 160, life: 0.4 }); this.damage(e, this.magic(m.a, e, 26)); } });
    } else if (m.type === 'mash') { m.power = Math.min(1, m.power + 0.075); m.pulse = 1; Sound.sfx('boost', m.power * 30); }
  }
  async enemyAct(e) {
    const d = e.def;
    let id;
    const rage = d.enrage || { move: 'shatterpulse', text: 'The Colossus is enraged!' };
    if (d.boss && !e.enraged && e.hp < e.maxHp * 0.5) { e.enraged = true; id = rage.move; this.showBanner(rage.text, 1.4); shake(10); await wait(1); }
    else if (d.boss && e.enraged && Math.random() < 0.22) id = rage.move;
    else id = weightedPick(d.moves);
    const m = MOVES[id];
    const alive = this.heroes.filter(h => !h.dead); if (!alive.length) return;
    const t = Math.random() < 0.3 ? [...alive].sort((x, y) => x.hp - y.hp)[0] : pick(alive);
    this.showBanner(m.name, 1.0);
    if (m.kind === 'phys') return this.doAttack(e, t, m.mult);
    await this.castAnim(e, m.color);
    const targets = m.all ? alive : [t];
    await this.enemyFx(m, targets, e);
    for (const h of targets) { const dmg = this.magic(e, h, m.power); this.damage(h, dmg, { elem: m.elem }); if (m.drain) this.heal(e, dmg); }
    await wait(0.35);
    await tween(e, { oy: 0 }, 0.2);
  }
  async enemyFx(m, targets, e) {
    const ec = this.center(e);
    if (m.fx === 'frost') return Promise.all(targets.map(t => this.spellFx('frost', t, 0.9)));
    if (m.fx === 'wave') {
      Sound.sfx('miss');
      for (let i = 0; i < 3; i++) { this.ps.emit({ type: 'ring', x: ec.x, y: ec.y, color: m.color, r0: 10, r1: 900, life: 0.7, size: 8 }); await wait(0.12); }
      await wait(0.25); return;
    }
    if (m.fx === 'shards' || m.fx === 'drain') {
      Sound.sfx(m.fx === 'drain' ? 'draw' : 'frost');
      for (let k = 0; k < 10; k++) {
        for (const t of targets) {
          const c = this.center(t);
          const [sx, sy, tx, ty] = m.fx === 'drain' ? [c.x, c.y, ec.x, ec.y] : [ec.x, ec.y, c.x, c.y];
          this.ps.emit({ type: m.fx === 'drain' ? 'glow' : 'shard', x: sx + rand(-20, 20), y: sy + rand(-20, 20), vx: (tx - sx) / 0.35, vy: (ty - sy) / 0.35, life: 0.35, size: rand(8, 13), color: m.color, rot: Math.atan2(ty - sy, tx - sx) + Math.PI / 2 });
        }
        await wait(0.04);
      }
      await wait(0.25); return;
    }
    if (m.fx === 'rain') {
      Sound.sfx('frost');
      for (let k = 0; k < 14; k++) {
        for (const t of targets) { const c = this.center(t); this.ps.emit({ type: 'shard', x: c.x + rand(-70, 70), y: -30, vx: rand(-40, 40), vy: 1300, life: (c.y + 30) / 1300, size: 16, color: '#ff9ae8', rot: 0 }); }
        await wait(0.05);
      }
      targets.forEach(t => { const c = this.center(t); this.ps.burst(c.x, c.y, 18, { type: 'shard', color: '#ff7ad8', size: 9, speed: 300, life: 0.5, add: false }); });
      flash('#ff5ae0', 0.3); shake(10); await wait(0.15); return;
    }
    if (m.fx === 'pulse') {
      Sound.sfx('blast'); flash('#ff3fd0', 0.6); shake(22);
      for (let i = 0; i < 4; i++) { this.ps.emit({ type: 'ring', x: ec.x, y: ec.y, color: '#ff5ae0', r0: 20, r1: 1300, life: 0.8, size: 14 }); await wait(0.1); }
      await wait(0.2);
    }
  }
  doRun() {
    this.state = 'run'; this.menu = null;
    Sound.sfx('miss'); this.showBanner('Escaped!', 1);
    this.heroes.forEach(h => tween(h, { ox: 520 }, 0.6, Ease.inCubic));
    wait(0.7).then(() => this.finish('run'));
  }
  syncHeroes() { this.heroes.forEach(h => { h.ref.hp = h.dead ? 1 : Math.max(1, h.hp); }); }
  async victory() {
    this.state = 'victory'; this.menu = null; this.ready = [];
    await wait(0.8);
    Sound.music('victory');
    this.heroes.filter(h => !h.dead).forEach((h, i) => (async () => { await wait(i * 0.12); await tween(h, { oy: -46 }, 0.2, Ease.outQuad); await tween(h, { oy: 0 }, 0.22, Ease.inQuad); })());
    const exp = this.enemies.reduce((s, e) => s + e.def.exp, 0), ap = this.enemies.reduce((s, e) => s + e.def.ap, 0), gil = this.enemies.reduce((s, e) => s + (e.def.gil || 0), 0);
    S.gil = (S.gil || 0) + gil;
    const items = [];
    this.enemies.forEach(e => { for (const k in (e.def.drop || {})) if (Math.random() < e.def.drop[k]) { S.items[k] = (S.items[k] || 0) + 1; items.push(ITEMS[k].name); } });
    this.syncHeroes();
    const lines = [];
    this.heroes.forEach(h => { if (!h.dead) { const ups = gainExp(h.ref, exp); if (ups.length) lines.push(`${h.name} reached level ${h.ref.lv}!`); } });
    for (const g in S.guardians) {
      if (!S.guardians[g].owned) continue;
      const before = guardianLevel(g); S.guardians[g].ap += ap;
      if (guardianLevel(g) > before) lines.push(`${GUARDIANS[g].name} grew to level ${guardianLevel(g)}!`);
    }
    this.heroes.forEach((h, i) => {
      if (!h.dead) heroGuardians(h.ref).forEach(g => addAffinity(h.ref, g, 1));
      for (const g in GUARDIANS) {
        const was = Math.floor(((this.affStart[i] || {})[g] || 0) / 25), now = Math.floor(affinity(h.ref, g) / 25);
        if (now > was) lines.push(`${GUARDIANS[g].name} and ${h.name} grew closer! Summons are faster.`);
      }
    });
    decayAffinity();
    // now and then a monster leaves its Ninefold card behind
    if (typeof CARDS !== 'undefined' && S.cards) {
      const seen = new Set();
      for (const e of this.enemies) { const id = e.def ? e.def.id || e.id : e.id; if (!id || seen.has(id) || !CARDS[id] || CARDS[id].rare) continue; seen.add(id);
        if (Math.random() < 0.08) { addCard(S, id); lines.push(`Found a ${cardName(id)} card!`); } }
    }
    if (lines.length) wait(0.9).then(() => Sound.sfx('levelup'));
    this.result = { exp, ap, gil, items, lines, t: 0 };
  }
  async defeat() {
    this.state = 'defeat'; this.menu = null;
    Sound.music(null);
    await wait(1.2);
    this.result = { defeat: true, t: 0 };
  }
  async finish(kind) {
    if (this.finishing) return; this.finishing = true;
    await fadeOut(0.45);
    if (kind === 'win') this.opt.onWin(this); else this.opt.onRun(this);
  }

  // ---------------- input ----------------
  onTap(p) {
    if (this.cin && this.cin.on) {
      this.cin.boost = Math.min(1, this.cin.boost + 0.055); this.cin.pulse = 1;
      Sound.sfx('boost', this.cin.boost * 30);
      this.ps.burst(p.key ? W * 0.6 : p.x, p.key ? 400 : p.y, 6, { color: this.cin.g.color, size: 16, speed: 200, life: 0.4 });
      return;
    }
    if (this.mini) { this.tapMini(p); return; }
    if (this.result && !this.result.defeat && this.result.t > 0.8) { this.finish('win'); return; }
    if (this.menu && this.menu.mode === 'target') {
      const cands = this.targetCandidates();
      const hit = cands.find(a => this.hitActor(a, p));
      if (hit) { Sound.sfx('select'); this.menu.then(hit); }
    }
  }
  targetCandidates() {
    const k = this.menu.kind;
    if (k === 'enemy') return this.enemies.filter(e => !e.dead);
    if (k === 'dead') return this.heroes.filter(h => h.dead);
    return this.heroes.filter(h => !h.dead);
  }
  hitActor(a, p) {
    const im = Art.get(a.art), s = a.height / im.height, w = Math.max(110, im.width * s);
    const top = a.hy - a.height - (a.float ? 40 : 0) - 10;
    return p.x > a.hx + a.ox - w / 2 && p.x < a.hx + a.ox + w / 2 && p.y > top && p.y < a.hy + 20;
  }
  target(kind, then) { this.menu.prev = this.menu.mode; this.menu.mode = 'target'; this.menu.kind = kind; this.menu.then = then; }

  // ---------------- drawing ----------------
  draw(ctx) {
    // reframe the scene so its ground sits where the fighters stand
    ctx.drawImage(Art.backdrop(this.opt.bg), -64, -235, W * 1.1, H * 1.22);
    ctx.fillStyle = lgrad(ctx, 0, 560, 0, H, [[0, 'rgba(5,6,16,0)'], [1, 'rgba(5,6,16,0.95)']]); ctx.fillRect(0, 560, W, H - 560);
    const list = [...this.all].sort((a, b) => a.hy - b.hy);
    for (const a of list) this.drawShadow(ctx, a);
    for (const a of list) {
      if (a.charging) { const c = GUARDIANS[a.charging.gid].color; drawGlow(ctx, a.hx + a.ox, a.hy - 60, 110 + Math.sin(G.t * 8) * 10, c, 0.6); }
      this.drawActor(ctx, a);
    }
    // target arrows
    if (this.menu && this.menu.mode === 'target') {
      for (const a of this.targetCandidates()) {
        const x = a.hx + a.ox, y = a.hy - a.height - (a.float ? 40 : 0) - 26 + Math.sin(G.t * 7) * 7;
        ctx.save(); ctx.fillStyle = '#ffd86a'; ctx.strokeStyle = '#3a2400'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - 16, y - 18); ctx.lineTo(x + 16, y - 18); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    // ready markers
    for (const a of this.ready) {
      if (this.menu && this.menu.a === a) continue;
      const x = a.hx + a.ox, y = a.hy - a.height - 18 + Math.sin(G.t * 5) * 4;
      drawGlow(ctx, x, y, 16, '#ffe36a', 0.9);
    }
    this.drawBolts(ctx);
    this.drawSlashes(ctx);
    this.ps.draw(ctx);
    // enemy HP bars
    for (const e of this.enemies) {
      if (e.dead || e.boss) continue;
      UI.bar(ctx, e.hx - 50, e.hy + 14, 100, 9, e.hp / e.maxHp, '#ff6a6a', '#ffb36a');
    }
    this.fl.draw(ctx);
  }
  heroPose(a) {
    if (a.dead) return 'ko';
    if (a.pose === 'run') return Math.floor(G.t * 12) % 2 ? 'run1' : 'run2';
    if (a.pose) return a.pose;
    if (this.state === 'victory') return 'victory';
    if (a.charging) return 'cast';
    if (a.flash > 0.25 || Math.abs(a.kb) > 6) return 'hurt';
    if (this.menu && this.menu.a === a) return 'ready';
    if (a.hp / a.maxHp <= 0.3) return 'weak';
    return Math.floor(G.t * 1.6 + a.phase) % 2 ? 'idle2' : 'idle';
  }
  drawShadow(ctx, a) {
    if (a.alpha < 0.05) return;
    if (a.side === 'hero' && SPR.has(a.id)) {
      ctx.save(); ctx.globalAlpha = 0.4 * a.alpha; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(a.hx + a.ox + a.kb + (a.dead ? 8 : 0), a.hy + a.oy * 0.1 - 4, a.dead ? 92 : 50, 13, 0, 0, TAU); ctx.fill(); ctx.restore();
      return;
    }
    const im = Art.get(a.art), s = a.height / im.height;
    ctx.save(); ctx.globalAlpha = 0.4 * a.alpha * (a.float ? 0.6 : 1);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(a.hx + a.ox + a.kb, a.hy + a.oy * 0.1, im.width * s * 0.36, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  drawActor(ctx, a) {
    if (a.alpha < 0.01) return;
    if (a.side === 'hero' && SPR.has(a.id)) {
      const pose = this.heroPose(a), x = a.hx + a.ox + a.kb, y = a.hy + a.oy;
      SPR.draw(ctx, a.id, 'battle', pose, x, y, 4, false, a.dead ? 0.85 : a.alpha);
      if (a.flash > 0) SPR.drawWhite(ctx, a.id, 'battle', pose, x, y, 4, a.flash * 0.85 * a.alpha);
      const tgt = this.menu && this.menu.mode === 'target' && this.targetCandidates().includes(a);
      if (tgt) SPR.drawWhite(ctx, a.id, 'battle', pose, x, y, 4, 0.18 + 0.12 * Math.sin(G.t * 7));
      return;
    }
    const im = Art.get(a.art);
    const s = a.height / im.height * a.sc;
    // pixel monsters: no squash (it would warp the pixels), a 2-pixel bob instead
    const br = a.dead || a.pixel ? 0 : Math.sin(G.t * 2.4 + a.phase) * 0.014;
    const bob = a.pixel && !a.dead ? Math.round(Math.sin(G.t * 2.4 + a.phase)) * 2 : 0;
    const x = Math.round(a.hx + a.ox + a.kb), y = Math.round(a.hy + a.oy - (a.float ? 40 - Math.sin(G.t * 3 + a.phase) * 9 : 0)) + bob;
    ctx.save(); ctx.translate(x, y); if (a.pixel) ctx.imageSmoothingEnabled = false;
    if (a.dead && a.side === 'hero') { ctx.translate(30, -10); ctx.rotate(-1.32); ctx.globalAlpha = 0.8; }
    else ctx.globalAlpha = a.alpha;
    ctx.scale(s * (1 - br * 0.6), s * (1 + br));
    ctx.drawImage(im, -im.width / 2, -im.height);
    if (a.dead && a.side === 'hero') { ctx.globalAlpha = 0.45; ctx.globalCompositeOperation = 'source-atop'; }
    if (a.flash > 0) { ctx.globalAlpha = a.flash * 0.85 * a.alpha; ctx.drawImage(Art.silhouette(a.art), -im.width / 2, -im.height); }
    const tgt = this.menu && this.menu.mode === 'target' && this.targetCandidates().includes(a);
    if (tgt) { ctx.globalAlpha = 0.18 + 0.12 * Math.sin(G.t * 7); ctx.drawImage(Art.silhouette(a.art), -im.width / 2, -im.height); }
    ctx.restore();
  }
  drawBolts(ctx) {
    for (const b of this.bolts) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const pts = []; const n = 9;
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lerp(b.x1, b.x2, t) + (i && i < n ? rand(-22, 22) : 0), lerp(b.y1, b.y2, t)]); }
      [[b.w * 3, 'rgba(255,230,90,0.25)'], [b.w, '#fff27a'], [b.w * 0.35, '#ffffff']].forEach(([w, c]) => {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      });
      ctx.restore();
    }
  }
  drawSlashes(ctx) {
    for (const s of this.slashes) {
      const k = 1 - s.t / s.max;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(s.x, s.y); ctx.rotate(s.rot);
      ctx.strokeStyle = s.color; ctx.globalAlpha = 1 - k; ctx.lineCap = 'round';
      ctx.lineWidth = 14 * (1 - k) + 2;
      ctx.beginPath(); ctx.arc(0, 0, s.r, -1.4 + k * 0.6, 1.4 * (0.3 + k)); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.restore();
    }
  }
  drawUI(ctx) {
    if (this.cin) this.drawCinematic(ctx);
    const boss = this.enemies.find(e => e.boss);
    if (boss && !boss.dead && !this.cin) {
      UI.onPaper(() => {
        UI.panel(ctx, 340, 10, 600, 66, { r: 12 });
        UI.text(ctx, boss.name, 362, 32, { size: 20, weight: 700, color: '#7a2a5a', font: SERIF });
        UI.bar(ctx, 362, 48, 556, 12, boss.hp / boss.maxHp, '#c02a9a', '#ff6a3a');
      });
    }
    if (this.banner) {
      const b = this.banner, a = Math.min(1, b.t * 5, (b.max - b.t) * 8);
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = `700 26px ${FONT}`; const w = Math.max(260, ctx.measureText(b.text).width + 70);
      UI.onPaper(() => {
        UI.panel(ctx, W / 2 - w / 2, boss && !boss.dead ? 86 : 26, w, 54, { r: 12 });
        UI.text(ctx, b.text, W / 2, (boss && !boss.dead ? 86 : 26) + 28, { size: 26, weight: 700, align: 'center' });
      });
      ctx.restore();
    }
    if (this.mini) this.drawMini(ctx);
    if (this.help && !this.cin) UI.text(ctx, this.help.text, W / 2, this.mini && this.mini.type === 'trigger' ? 236 : 186, { size: 28, weight: 800, align: 'center', color: '#fff6c0', stroke: '#1a1030', strokeW: 6, alpha: Math.min(1, this.help.t * 2) });
    if (this.cin) return;
    this.drawStatus(ctx);
    this.drawCommands(ctx);
    if (this.result) this.drawResult(ctx);
  }
  drawCinematic(ctx) {
    const c = this.cin, g = c.g;
    ctx.fillStyle = `rgba(4,2,14,${c.a})`; ctx.fillRect(0, 0, W, H);
    if (c.show > 0.01) {
      ctx.save(); ctx.globalAlpha = c.show; ctx.globalCompositeOperation = 'lighter'; ctx.translate(c.gx, c.gy - 40); ctx.rotate(G.t * 0.25);
      for (let i = 0; i < 28; i++) { ctx.rotate(TAU / 28); ctx.fillStyle = rgba(g.color, 0.09 + 0.05 * (i % 2)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1200, -26); ctx.lineTo(1200, 26); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      drawGlow(ctx, c.gx, c.gy - 120, 330 + c.pulse * 40, g.color, 0.75 * c.show);
      const pix = Art.pixel[g.art], im = Art.get(g.art), h = pix ? Math.round(im.height * 2 * c.sc) : 440 * c.sc * (1 + c.pulse * 0.05), s = h / im.height;
      ctx.save(); ctx.globalAlpha = c.show; if (pix) ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round(c.gx - im.width * s / 2), Math.round(c.gy + 190 - h), Math.round(im.width * s), h); ctx.restore();
      UI.text(ctx, g.name, 60, 90, { size: 64, weight: 700, font: SERIF, color: '#ffffff', alpha: c.show, shadowColor: g.color, blur: 20 });
      UI.text(ctx, g.title, 64, 140, { size: 24, weight: 600, color: g.color, alpha: c.show });
    }
    if (c.on) {
      const a = 0.75 + 0.25 * Math.sin(G.t * 14);
      UI.text(ctx, 'TAP TAP TAP to BOOST!', W / 2, 600, { size: 38, weight: 800, align: 'center', color: '#fff6c0', stroke: '#1a1030', strokeW: 7, alpha: a });
      UI.bar(ctx, W / 2 - 260, 638, 520, 24, c.boost, g.color, '#ffffff');
      UI.text(ctx, `Power x${(1 + c.boost).toFixed(1)}`, W / 2 + 280, 650, { size: 22, weight: 800, color: '#ffffff' });
      UI.bar(ctx, W / 2 - 260, 672, 520, 6, Math.max(0, c.time) / 2.6, '#9aa8ff', '#d8e0ff');
    }
  }
  drawMini(ctx) {
    const m = this.mini;
    if (m.type === 'trigger') {
      const x = 390, y = 160, w = 500, h = 40, q = m.t / m.dur;
      UI.panel(ctx, x - 14, y - 14, w + 28, h + 28, { r: 14 });
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; UI.rr(ctx, x, y, w, h, 8); ctx.fill();
      ctx.fillStyle = lgrad(ctx, x + w * m.z0, 0, x + w * m.z1, 0, [[0, '#ffb43a'], [1, '#ffe36a']]); ctx.fillRect(x + w * m.z0, y + 3, w * (m.z1 - m.z0), h - 6);
      drawGlow(ctx, x + w * q, y + h / 2, 40, '#ffffff', 1);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + w * q - 3, y - 6, 6, h + 12);
      UI.text(ctx, 'TAP!', x + w + 60, y + h / 2, { size: 30, weight: 800, color: '#ffe36a', align: 'center' });
    } else if (m.type === 'stars') {
      for (const s of m.stars) {
        const k = s.t / s.life, sc = k < 0.2 ? Ease.outBack(k / 0.2) : 1 - Math.max(0, k - 0.8) * 5;
        drawGlow(ctx, s.x, s.y, 70 * sc, '#ffe9a0', 0.9);
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(G.t * 2); ctx.scale(sc, sc); ctx.fillStyle = '#fffbe6'; ctx.strokeStyle = '#c99a2a'; ctx.lineWidth = 3; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 34, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      UI.text(ctx, `Stars: ${m.hits}`, W / 2, 300, { size: 30, weight: 800, align: 'center', color: '#fff6c0', stroke: '#1a1030', strokeW: 6 });
      UI.bar(ctx, W / 2 - 200, 320, 400, 10, 1 - m.t / m.dur, '#c9a2ff', '#ffffff');
    } else if (m.type === 'mash') {
      const cx = W / 2, cy = 320, r = 70 * (1 + m.pulse * 0.18);
      drawGlow(ctx, cx, cy, r * 2.4, '#ffb36a', 0.6 + m.power * 0.4);
      ctx.save(); ctx.fillStyle = lgrad(ctx, 0, cy - r, 0, cy + r, [[0, '#ffd08a'], [1, '#c8702a']]); ctx.strokeStyle = '#3a1a00'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      UI.text(ctx, 'TAP!', cx, cy + 2, { size: 40, weight: 900, align: 'center', color: '#3a1a00', shadow: false });
      UI.bar(ctx, cx - 240, cy + 100, 480, 22, m.power, '#ffb36a', '#ffffff');
      UI.bar(ctx, cx - 240, cy + 130, 480, 6, 1 - m.t / m.dur, '#9aa8ff', '#d8e0ff');
    }
  }
  drawStatus(ctx) {
    const x = 500, y = 548, w = 764, h = 164;
    UI.panel(ctx, x, y, w, h);
    this.heroes.forEach((a, i) => {
      const ry = y + 16 + i * 46, mid = ry + 21;
      const active = this.menu && this.menu.a === a;
      if (active) { ctx.save(); ctx.fillStyle = 'rgba(255,220,120,0.16)'; UI.rr(ctx, x + 8, ry - 1, w - 16, 44, 8); ctx.fill(); ctx.restore(); }
      if (!this.mini && UI.hit(x, ry - 2, w, 46)) {
        if (this.menu && this.menu.mode === 'target' && this.targetCandidates().includes(a)) { Sound.sfx('select'); this.menu.then(a); }
        else if (this.ready.includes(a) && this.ready[0] !== a) { this.ready = [a, ...this.ready.filter(r => r !== a)]; if (this.menu) tween(this.menu.a, { ox: 0 }, 0.15); Sound.sfx('cursor'); }
      }
      const low = a.hp / a.maxHp;
      UI.text(ctx, a.name, x + 24, mid, { size: 25, weight: 800, color: a.dead ? '#8a8fa8' : a.def.color });
      const hpCol = a.dead ? '#ff6a6a' : low < 0.3 ? '#ff7a6a' : low < 0.55 ? '#ffe36a' : '#ffffff';
      UI.text(ctx, String(a.hp), x + 250, mid - 4, { size: 28, weight: 800, color: hpCol, align: 'right' });
      UI.text(ctx, `/ ${a.maxHp}`, x + 258, mid - 2, { size: 17, weight: 600, color: '#b8c4e8' });
      UI.bar(ctx, x + 150, mid + 13, 180, 6, a.hp / a.maxHp, '#4adf8a', '#bfffd0');
      if (a.dead) UI.text(ctx, 'KO', x + 420, mid, { size: 24, weight: 800, color: '#ff7a7a' });
      else if (a.charging) {
        UI.text(ctx, GUARDIANS[a.charging.gid].name, x + 360, mid - 10, { size: 15, weight: 700, color: GUARDIANS[a.charging.gid].color });
        UI.bar(ctx, x + 360, mid + 2, 220, 14, a.charging.t / a.charging.need, '#7a5aff', GUARDIANS[a.charging.gid].color);
      } else {
        const full = a.atb >= 1;
        UI.bar(ctx, x + 360, mid - 7, 220, 16, a.atb, full ? '#ffb43a' : '#3a6aff', full ? '#ffe36a' : '#8ab4ff');
      }
      if (!a.dead && low <= 0.3) UI.text(ctx, 'LIMIT', x + 600, mid, { size: 20, weight: 900, color: '#ffe36a', alpha: 0.6 + 0.4 * Math.sin(G.t * 8) });
      else if (this.ready.includes(a)) UI.text(ctx, 'READY', x + 600, mid, { size: 18, weight: 800, color: '#ffe9a0' });
      if (!a.dead) UI.text(ctx, 'Lv ' + a.lv, x + w - 22, mid, { size: 16, weight: 700, color: '#b8c4e8', align: 'right' });
    });
  }
  drawCommands(ctx) {
    const x = 16, y = 548, w = 470, h = 164;
    UI.panel(ctx, x, y, w, h);
    const m = this.menu;
    if (!m || this.state !== 'running' || this.mini) {
      const names = {};
      this.enemies.filter(e => !e.dead).forEach(e => { names[e.def.name] = (names[e.def.name] || 0) + 1; });
      Object.entries(names).forEach(([n, c], i) => UI.text(ctx, c > 1 ? `${n}  x${c}` : n, x + 26, y + 32 + i * 36, { size: 24, weight: 700 }));
      return;
    }
    const a = m.a, hasG = heroGuardians(a.ref).length > 0;
    const pr = Art.portrait(a.art);
    ctx.save(); ctx.beginPath(); ctx.arc(x + 38, y + 32, 22, 0, TAU); ctx.clip(); ctx.fillStyle = '#e8d6ae'; ctx.fill(); ctx.drawImage(pr, x + 16, y + 10, 44, 44); ctx.restore(); ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; ctx.beginPath(); ctx.arc(x + 38, y + 32, 22, 0, TAU); ctx.stroke();
    const back = () => { if (UI.button(ctx, x + w - 104, y + 12, 90, 36, 'Back', { size: 18, sfx: 'cancel' })) { m.mode = m.mode === 'target' ? (m.prev || 'main') : (m.mode === 'drawhow' ? 'drawpick' : 'main'); if (m.mode === 'drawpick' && !m.drawT) m.mode = 'main'; } };
    const title = (t) => UI.text(ctx, t, x + 72, y + 32, { size: 21, weight: 700, color: '#ffffff', maxW: 270 });
    const gx = (i, cols, bw) => x + 16 + (i % cols) * (bw + 8), gy = (i, cols) => y + 60 + Math.floor(i / cols) * 52;
    if (m.mode === 'main') {
      UI.text(ctx, a.name, x + 72, y + 32, { size: 24, weight: 800, color: a.def.color });
      UI.text(ctx, hasG ? 'Choose a command' : 'Junction a guardian in the Menu to use magic', x + 72 + 80, y + 33, { size: 15, weight: 600, color: '#b8c4e8', maxW: 300 });
      const bw = 140, bh = 46;
      const limit = a.hp <= a.maxHp * 0.3;
      const cmds = [
        [limit ? 'LIMIT!' : 'Attack', true, () => (limit && a.def.limit !== 'bladerush') ? this.commit({ type: 'limit' }) : this.target('enemy', t => this.commit({ type: limit ? 'limit' : 'attack', t })), limit],
        ['Draw', hasG, () => this.target('enemy', t => { m.drawT = t; m.mode = 'drawpick'; })],
        ['Magic', hasG && Object.values(a.ref.stock).some(v => v > 0), () => { m.mode = 'magic'; }],
        ['Guardian', hasG, () => { m.mode = 'gf'; }],
        ['Item', Object.values(S.items).some(v => v > 0), () => { m.mode = 'item'; }],
        ['Run', !this.opt.boss, () => { this.wantRun = true; this.ready = []; this.menu = null; }],
      ];
      cmds.forEach(([label, ok, fn, glow], i) => {
        if (UI.button(ctx, gx(i, 3, bw), gy(i, 3), bw, bh, label, { disabled: !ok, glow, selected: glow, size: 22 })) fn();
      });
    } else if (m.mode === 'magic') {
      title('Magic'); back();
      const list = Object.keys(SPELLS).filter(s => a.ref.stock[s] > 0);
      list.forEach((s, i) => {
        if (UI.button(ctx, gx(i, 2, 211), gy(i, 2), 211, 46, SPELLS[s].name, { badge: 'x' + a.ref.stock[s], size: 21, align: 'left', color: SPELLS[s].color })) {
          this.target(SPELLS[s].target === 'ally' ? 'ally' : 'enemy', t => this.commit({ type: 'magic', spell: s, t }));
        }
      });
    } else if (m.mode === 'drawpick') {
      title(`Draw from ${m.drawT.name}`); back();
      if (m.drawT.dead) { m.mode = 'main'; return; }
      this.drawList(m.drawT).forEach((s, i) => {
        const g = s[0] === '@' ? GUARDIANS[s.slice(1)] : null;
        const label = g ? `${g.name} (Guardian!)` : SPELLS[s].name;
        if (UI.button(ctx, gx(i, 2, 211), gy(i, 2), 211, 46, label, { size: 20, align: 'left', color: g ? g.color : SPELLS[s].color, glow: !!g, glowColor: g && g.color, badge: g ? '' : 'x' + (a.ref.stock[s] || 0) })) {
          if (g) this.commit({ type: 'draw', spell: s, t: m.drawT });
          else { m.drawSp = s; m.mode = 'drawhow'; }
        }
      });
    } else if (m.mode === 'drawhow') {
      title(`${SPELLS[m.drawSp].name}: keep it or use it?`); back();
      if (UI.button(ctx, x + 16, y + 60, 211, 90, 'Stock', { sub: `Keep it (you have ${a.ref.stock[m.drawSp] || 0})`, size: 26 })) this.commit({ type: 'draw', spell: m.drawSp, t: m.drawT, mode: 'stock' });
      if (UI.button(ctx, x + 235, y + 60, 211, 90, 'Cast', { sub: 'Use it right now', size: 26 })) this.commit({ type: 'draw', spell: m.drawSp, t: m.drawT, mode: 'cast' });
    } else if (m.mode === 'gf') {
      title('Call a Guardian'); back();
      heroGuardians(a.ref).forEach((g, i) => {
        const G_ = GUARDIANS[g];
        if (UI.button(ctx, gx(i, 2, 211), gy(i, 2), 211, 46, G_.name, { size: 20, align: 'left', color: G_.color, badge: 'Lv ' + guardianLevel(g), sub: `Affinity ${affinity(a.ref, g)}  ·  ${summonSecs(a.ref, g).toFixed(1)}s` })) this.commit({ type: 'gfstart', gid: g });
      });
    } else if (m.mode === 'item') {
      title('Items'); back();
      Object.keys(ITEMS).filter(k => S.items[k] > 0).forEach((k, i) => {
        if (UI.button(ctx, gx(i, 2, 211), gy(i, 2), 211, 46, ITEMS[k].name, { size: 19, align: 'left', badge: 'x' + S.items[k] })) {
          const it = ITEMS[k];
          if (it.target === 'party') this.commit({ type: 'item', item: k });
          else if (it.target === 'dead') { if (this.heroes.some(h => h.dead)) this.target('dead', t => this.commit({ type: 'item', item: k, t })); else this.fl.add('Nobody is KO', 250, 520, { size: 24, color: '#c8d0ff' }); }
          else this.target('ally', t => this.commit({ type: 'item', item: k, t }));
        }
      });
    } else if (m.mode === 'target') {
      title(m.kind === 'enemy' ? 'Tap a monster' : m.kind === 'dead' ? 'Tap a fallen friend' : 'Tap a friend'); back();
      UI.text(ctx, 'Tap the target on the battlefield or in the list.', x + 26, y + 100, { size: 17, color: '#b8c4e8', maxW: w - 50 });
    }
  }
  drawResult(ctx) {
    const r = this.result; r.t += G.rawDt;
    ctx.fillStyle = `rgba(4,6,20,${Math.min(0.55, r.t)})`; ctx.fillRect(0, 0, W, H);
    const pw = 600, ph = r.defeat ? 260 : Math.max(340, 212 + (r.items.length ? 34 : 0) + r.lines.length * 32), px = W / 2 - pw / 2, py = Math.max(30, Math.min(150, (H - ph) / 2 - 40));
    const k = Ease.outBack(Math.min(1, r.t * 2.5));
    ctx.save(); ctx.translate(W / 2, py + ph / 2); ctx.scale(k, k); ctx.translate(-W / 2, -(py + ph / 2));
    UI.panel(ctx, px, py, pw, ph, { r: 18 });
    if (r.defeat) {
      UI.text(ctx, 'The party has fallen...', W / 2, py + 64, { size: 40, weight: 700, font: SERIF, align: 'center', color: '#ffb8c8' });
      UI.text(ctx, 'Try a different plan: draw magic, junction it, or call a guardian!', W / 2, py + 116, { size: 18, align: 'center', color: '#c8d0f0', maxW: pw - 40 });
      ctx.restore();
      if (UI.button(ctx, px + 50, py + 160, 240, 64, 'Try Again', { size: 26 })) { S = JSON.parse(this.snap); const b = new Battle(this.opt); setScene(b); }
      if (UI.button(ctx, px + 310, py + 160, 240, 64, 'Title Screen', { size: 24 })) { fadeOut(0.4).then(() => { setScene(new TitleScene()); fadeIn(0.4); }); }
      return;
    }
    UI.text(ctx, 'Victory!', W / 2, py + 58, { size: 54, weight: 700, font: SERIF, align: 'center', color: '#ffe9a0', shadowColor: '#c88a2a', blur: 16 });
    UI.text(ctx, `EXP  +${r.exp}`, px + 70, py + 122, { size: 26, weight: 800 });
    UI.text(ctx, `AP  +${r.ap}`, px + 260, py + 122, { size: 26, weight: 800, color: '#c9e0ff' });
    UI.text(ctx, `Gil  +${r.gil}`, px + 410, py + 122, { size: 26, weight: 800, color: '#ffd86a' });
    let ly = py + 168;
    if (r.items.length) { UI.text(ctx, 'Found: ' + r.items.join(', '), px + 70, ly, { size: 20, color: '#bfffd0' }); ly += 34; }
    r.lines.forEach(l => { UI.text(ctx, l, px + 70, ly, { size: 21, weight: 700, color: '#ffe36a' }); ly += 32; });
    if (r.t > 0.8) UI.text(ctx, 'Tap to continue', W / 2, py + ph - 26, { size: 20, weight: 700, align: 'center', color: '#ffffff', alpha: 0.6 + 0.4 * Math.sin(G.t * 5) });
    ctx.restore();
  }
}
UI.paperize(Battle.prototype, ['drawStatus', 'drawCommands', 'drawResult']);
