'use strict';
// ============================================================
//  FIELD MENU: Party, Junction, Items, System
// ============================================================
class FieldMenu {
  constructor(onClose) { this.onClose = onClose; this.tab = 'party'; this.hero = 0; this.pick = null; this.t = 0; this.msg = null; this.itemPick = null; }
  close() { Sound.sfx('cancel'); this.onClose(); }
  draw(ctx) {
    this.t += G.rawDt;
    const a = Math.min(1, this.t * 6);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(3,5,18,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    UI.panel(ctx, 24, 20, W - 48, H - 40, { r: 20 });
    UI.ornate(ctx, 24, 20, W - 48, H - 40);
    UI.ornDivider(ctx, 251, 54, H - 50);
    // tabs
    const tabs = [['party', 'Party'], ['link', 'Junction'], ['items', 'Items'], ['cards', 'Cards'], ['story', 'Story'], ['system', 'System']];
    const newStory = storyUnlocked(S).length > (S.storySeen || 0);
    tabs.forEach(([id, label], i) => {
      const isNew = id === 'story' && newStory && this.tab !== 'story';
      if (UI.button(ctx, 58, 56 + i * 64, 180, 54, label, { selected: this.tab === id, size: 24, glow: isNew, badge: isNew ? 'New' : null, badgeColor: '#c0501a' })) { this.tab = id; this.pick = null; this.itemPick = null; if (id === 'story') this.storyCh = null; }
    });
    if (UI.button(ctx, 58, H - 116, 180, 56, 'Close', { size: 24, sfx: 'cancel' })) { this.onClose(); return; }
    UI.text(ctx, 'Guardians', 64, 460, { size: 18, weight: 700, color: '#ffe9a0' });
    Object.keys(GUARDIANS).forEach((g, i) => {
      const own = S.guardians[g].owned, G_ = GUARDIANS[g];
      UI.text(ctx, own ? `${G_.name}  Lv ${guardianLevel(g)}` : '???', 64, 488 + i * 30, { size: 19, weight: 700, color: own ? G_.color : '#b8a888' });
    });
    if (this.tab === 'party') this.drawParty(ctx);
    else if (this.tab === 'link') this.drawLink(ctx);
    else if (this.tab === 'items') this.drawItems(ctx);
    else if (this.tab === 'story') this.drawStory(ctx);
    else if (this.tab === 'cards') this.drawCards(ctx);
    else this.drawSystem(ctx);
    if (this.msg) { this.msg.t -= G.rawDt; UI.text(ctx, this.msg.text, 760, H - 56, { size: 22, weight: 700, align: 'center', color: '#bfffd0', alpha: Math.min(1, this.msg.t * 2) }); if (this.msg.t <= 0) this.msg = null; }
  }
  heroCard(ctx, h, x, y, w, hh, compact) {
    const d = HEROES[h.id], st = heroStats(h);
    ctx.save(); ctx.fillStyle = 'rgba(140,100,50,0.08)'; UI.rr(ctx, x, y, w, hh, 14); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(110,80,48,0.35)'; UI.rr(ctx, x, y, w, hh, 14); ctx.stroke(); ctx.restore();
    const pr = Art.portrait(d.art);
    ctx.save(); UI.rr(ctx, x + 14, y + 14, 96, 96, 12); ctx.clip(); ctx.fillStyle = rgrad(ctx, x + 62, y + 56, 64, [[0, '#f6ead0'], [1, '#d9c193']]); ctx.fillRect(x + 14, y + 14, 96, 96); ctx.drawImage(pr, x + 14, y + 14, 96, 96); ctx.restore(); ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, x + 14, y + 14, 96, 96, 12); ctx.stroke();
    UI.text(ctx, d.name, x + 124, y + 34, { size: 28, weight: 800, color: d.color });
    UI.text(ctx, `${d.role}  ·  Lv ${h.lv}`, x + 124, y + 66, { size: 18, weight: 600, color: '#c8d0f0' });
    UI.text(ctx, `HP ${h.hp} / ${st.hpMax}`, x + 124, y + 96, { size: 19, weight: 700 });
    UI.bar(ctx, x + 14, y + 124, w - 28, 10, h.hp / st.hpMax, '#4adf8a', '#bfffd0');
    UI.text(ctx, `EXP to next level: ${expToNext(h.lv) - h.exp}`, x + 14, y + 152, { size: 16, color: '#b8c4e8' });
    UI.bar(ctx, x + 14, y + 166, w - 28, 6, h.exp / expToNext(h.lv), '#8ab4ff', '#ffffff');
    if (compact) return;
    let yy = y + 204;
    for (const s of ['str', 'vit', 'mag', 'spr', 'spd']) {
      UI.text(ctx, STAT_NAMES[s], x + 18, yy, { size: 19, color: '#d8def8' });
      UI.text(ctx, String(st[s]), x + w - 80, yy, { size: 21, weight: 800, align: 'right' });
      if (st.bonus[s]) UI.text(ctx, `+${st.bonus[s]}`, x + w - 18, yy, { size: 18, weight: 800, align: 'right', color: '#7affb0' });
      yy += 32;
    }
    const gs = heroGuardians(h);
    UI.text(ctx, gs.length ? 'Guardian: ' + gs.map(g => GUARDIANS[g].name).join(', ') : 'No guardian junctioned', x + 18, yy + 10, { size: 18, weight: 700, color: gs.length ? '#ffe9a0' : '#ff9a9a', maxW: w - 30 });
    const ea = elemAtk(h), ed = h.links.edef && slotOpen(h, 'edef') ? SPELLS[h.links.edef].elem : null;
    UI.text(ctx, `Attack: ${ea ? ELEM_NAMES[ea] : 'normal'}   ·   Guard: ${ed ? ELEM_NAMES[ed] + ' ' + Math.round(elemDef(h, ed) * 100) + '%' : 'none'}`, x + 18, yy + 40, { size: 16, color: '#c8d0f0', maxW: w - 30 });
    const mg = Object.keys(SPELLS).filter(s => h.stock[s] > 0).map(s => `${SPELLS[s].name} ${h.stock[s]}`).join('  ');
    UI.text(ctx, mg || 'No magic yet', x + 18, yy + 68, { size: 16, color: '#c8d0f0', maxW: w - 30 });
  }
  // hero picker with face portraits
  heroPicker(ctx, x, y, w, h) {
    S.party.forEach((p, i) => {
      const d = HEROES[p.id], bx = x + i * (w + 10), sel = this.hero === i, st = heroStats(p);
      if (UI.button(ctx, bx, y, w, h, '', { selected: sel })) { this.hero = i; this.pick = null; }
      const ps = h - 16, pr = Art.portrait(d.art);
      ctx.save(); UI.rr(ctx, bx + 8, y + 8, ps, ps, 9); ctx.clip();
      ctx.fillStyle = rgrad(ctx, bx + 8 + ps / 2, y + 8 + ps * 0.45, ps * 0.7, [[0, '#fbf1da'], [1, '#d6bd8e']]); ctx.fillRect(bx + 8, y + 8, ps, ps);
      ctx.drawImage(pr, bx + 8, y + 8, ps, ps); ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, bx + 8, y + 8, ps, ps, 9); ctx.stroke();
      const tx = bx + ps + 18;
      UI.text(ctx, d.name, tx, y + 24, { size: 22, weight: 800, color: sel ? '#3a2208' : d.color });
      UI.text(ctx, `Lv ${p.lv}  ·  ${d.role}`, tx, y + 46, { size: 13, weight: 700, color: sel ? '#5a3a10' : '#c8d0f0' });
      UI.bar(ctx, tx, y + h - 18, w - (tx - bx) - 14, 7, p.hp / st.hpMax, '#3a9a5a', '#7ad89a');
    });
  }
  drawParty(ctx) {
    UI.text(ctx, 'Party', 276, 64, { size: 34, weight: 700, font: SERIF });
    this.heroPicker(ctx, 270, 88, 232, 80);
    // gil and play time
    const mins = Math.floor((S.time || 0) / 60);
    ctx.save(); ctx.fillStyle = 'rgba(140,100,50,0.1)'; UI.rr(ctx, 1000, 88, 232, 80, 12); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(110,80,48,0.4)'; UI.rr(ctx, 1000, 88, 232, 80, 12); ctx.stroke(); ctx.restore();
    UI.text(ctx, 'Gil', 1018, 114, { size: 16, weight: 700, color: '#c8d0f0' });
    UI.text(ctx, String(S.gil || 0), 1214, 114, { size: 24, weight: 800, align: 'right', color: '#ffd86a' });
    UI.text(ctx, 'Time', 1018, 146, { size: 16, weight: 700, color: '#c8d0f0' });
    UI.text(ctx, `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`, 1214, 146, { size: 20, weight: 800, align: 'right' });

    const h = S.party[this.hero], d = HEROES[h.id], st = heroStats(h);
    // ---- showcase: full-body sprite on a lit stage
    const cx = 270, cy = 184, cw = 296, ch = 350;
    ctx.save();
    ctx.fillStyle = rgrad(ctx, cx + cw / 2, cy + ch * 0.42, cw * 0.75, [[0, '#fff8e6'], [0.6, '#ecdcb6'], [1, '#c9ad7c']]); UI.rr(ctx, cx, cy, cw, ch, 16); ctx.fill();
    ctx.save(); UI.rr(ctx, cx, cy, cw, ch, 16); ctx.clip(); drawGlow(ctx, cx + cw / 2, cy + ch * 0.48, 160, d.color, 0.35); ctx.restore();
    ctx.fillStyle = 'rgba(60,40,20,0.25)'; ctx.beginPath(); ctx.ellipse(cx + cw / 2, cy + ch - 54, 74, 14, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save(); UI.rr(ctx, cx, cy, cw, ch, 16); ctx.clip();
    SPR.draw(ctx, h.id, 'front', 'stand', cx + cw / 2, cy + ch - 52 + Math.sin(this.t * 2.2) * 1.5, 6, false);
    ctx.restore();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, cx, cy, cw, ch, 16); ctx.stroke();
    ctx.fillStyle = 'rgba(110,76,40,0.88)'; UI.rr(ctx, cx + 10, cy + ch - 46, cw - 20, 36, 10); ctx.fill();
    UI.text(ctx, d.name, cx + 24, cy + ch - 28, { size: 24, weight: 800, font: SERIF, color: '#fff1d4', light: true, shadowColor: 'rgba(30,16,4,0.8)', blur: 2 });
    UI.text(ctx, `${d.role}  ·  Lv ${h.lv}`, cx + cw - 22, cy + ch - 28, { size: 15, weight: 700, align: 'right', color: '#f4dfb8', light: true, shadowColor: 'rgba(30,16,4,0.8)', blur: 2 });
    UI.text(ctx, 'HP', cx + 2, cy + ch + 26, { size: 17, weight: 800, color: '#c8d0f0' });
    UI.text(ctx, `${h.hp}`, cx + 200, cy + ch + 24, { size: 26, weight: 800, align: 'right' });
    UI.text(ctx, `/ ${st.hpMax}`, cx + 206, cy + ch + 26, { size: 16, weight: 700, color: '#c8d0f0' });
    UI.bar(ctx, cx, cy + ch + 40, cw, 12, h.hp / st.hpMax, '#3a9a5a', '#7ad89a');
    UI.text(ctx, 'EXP', cx + 2, cy + ch + 74, { size: 17, weight: 800, color: '#c8d0f0' });
    UI.text(ctx, `${expToNext(h.lv) - h.exp} to Lv ${h.lv + 1}`, cx + cw, cy + ch + 74, { size: 15, weight: 700, align: 'right' });
    UI.bar(ctx, cx, cy + ch + 88, cw, 8, h.exp / expToNext(h.lv), '#4a6ad0', '#8ab4ff');

    // ---- stats, with the junction bonus in green
    const sx = 590, sw = 316;
    UI.text(ctx, 'Stats', sx, 196, { size: 22, weight: 700, color: '#ffe9a0' });
    const SCALE = { hp: 4000, str: 70, vit: 70, mag: 70, spr: 70, spd: 50 };
    STATS.forEach((s, i) => {
      const y = 226 + i * 50, val = s === 'hp' ? st.hpMax : st[s], bon = st.bonus[s] || 0, base = val - bon;
      UI.text(ctx, STAT_NAMES[s], sx, y, { size: 18, weight: 700 });
      UI.text(ctx, String(val), sx + sw - (bon ? 52 : 0), y, { size: 22, weight: 800, align: 'right' });
      if (bon) UI.text(ctx, `+${bon}`, sx + sw, y, { size: 16, weight: 800, align: 'right', color: '#2e7a3a' });
      const by = y + 15, k = sw / SCALE[s], bw0 = Math.min(sw, Math.max(9, base * k));
      ctx.save(); ctx.fillStyle = 'rgba(70,46,20,0.18)'; UI.rr(ctx, sx, by, sw, 9, 4.5); ctx.fill();
      ctx.fillStyle = lgrad(ctx, sx, 0, sx + sw, 0, [[0, '#a4783e'], [1, '#c89a58']]); UI.rr(ctx, sx, by, bw0, 9, 4.5); ctx.fill();
      if (bon) { ctx.fillStyle = lgrad(ctx, sx, 0, sx + sw, 0, [[0, '#4aa85a'], [1, '#7ad89a']]); ctx.fillRect(sx + bw0 - 2, by, Math.max(3, Math.min(sw - bw0 + 2, bon * k)), 9); }
      ctx.restore();
    });
    const ly = 534;
    ctx.save(); ctx.fillStyle = 'rgba(170,80,30,0.1)'; UI.rr(ctx, sx, ly, sw, 92, 12); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(150,70,30,0.4)'; UI.rr(ctx, sx, ly, sw, 92, 12); ctx.stroke(); ctx.restore();
    UI.text(ctx, 'Limit Break', sx + 14, ly + 22, { size: 14, weight: 800, color: '#a04a18' });
    UI.text(ctx, d.limitName, sx + 14, ly + 48, { size: 22, weight: 800, font: SERIF });
    UI.text(ctx, 'Below 30% HP: ' + d.limitHelp, sx + 14, ly + 74, { size: 13, color: '#c8d0f0', maxW: sw - 28 });

    // ---- junction summary
    const jx = 930, jw = 302;
    UI.text(ctx, 'Junction', jx, 196, { size: 22, weight: 700, color: '#ffe9a0' });
    const gs = heroGuardians(h);
    if (!gs.length) UI.text(ctx, 'No Guardian yet', jx, 236, { size: 16, weight: 700, color: '#a03a2a' });
    gs.forEach((g, i) => {
      const G_ = GUARDIANS[g], y = 214 + i * 56, pr = Art.portrait(G_.art);
      ctx.save(); UI.rr(ctx, jx, y, 48, 48, 9); ctx.clip(); ctx.fillStyle = '#f2e4c4'; ctx.fillRect(jx, y, 48, 48); if (pr) { if (Art.pixel[G_.art]) ctx.imageSmoothingEnabled = false; ctx.drawImage(pr, jx, y, 48, 48); } ctx.restore();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, jx, y, 48, 48, 9); ctx.stroke();
      UI.text(ctx, G_.name, jx + 60, y + 15, { size: 18, weight: 800, color: G_.color });
      UI.text(ctx, 'Lv ' + guardianLevel(g), jx + jw, y + 15, { size: 14, weight: 800, align: 'right' });
      UI.text(ctx, 'Affinity', jx + 60, y + 36, { size: 11, weight: 800, color: '#c8d0f0' });
      UI.bar(ctx, jx + 110, y + 31, jw - 150, 8, affinity(h, g) / 100, shade(G_.color, -0.25), G_.color);
      UI.text(ctx, String(affinity(h, g)), jx + jw, y + 36, { size: 13, weight: 800, align: 'right' });
    });
    let yy = 214 + Math.max(1, gs.length) * 56 + 8;
    const ea = elemAtk(h), edSp = h.links.edef && slotOpen(h, 'edef') ? h.links.edef : null, ed = edSp ? SPELLS[edSp].elem : null;
    const dot = (x, y, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#3e2914'; ctx.stroke(); };
    dot(jx + 6, yy, ea ? SPELLS[h.links.eatk].color : '#c8b898'); UI.text(ctx, `Attack: ${ea ? ELEM_NAMES[ea] : 'normal'}`, jx + 20, yy, { size: 15, weight: 700 });
    dot(jx + 6, yy + 26, ed ? SPELLS[edSp].color : '#c8b898'); UI.text(ctx, `Guard: ${ed ? ELEM_NAMES[ed] + ' -' + Math.round(elemDef(h, ed) * 100) + '%' : 'none'}`, jx + 20, yy + 26, { size: 15, weight: 700 });
    yy += 58;
    UI.text(ctx, 'Magic', jx, yy, { size: 18, weight: 700, color: '#ffe9a0' });
    Object.keys(SPELLS).forEach((sp, i) => {
      const px = jx + (i % 2) * 154, py = yy + 16 + Math.floor(i / 2) * 34, n = h.stock[sp] || 0, on = ALL_SLOTS().some(q => h.links[q] === sp && slotOpen(h, q));
      ctx.save(); ctx.fillStyle = n ? rgba(SPELLS[sp].color, 0.22) : 'rgba(110,80,48,0.08)'; UI.rr(ctx, px, py, 146, 28, 14); ctx.fill();
      ctx.lineWidth = on ? 2 : 1; ctx.strokeStyle = on ? '#2e7a3a' : 'rgba(110,80,48,0.35)'; UI.rr(ctx, px, py, 146, 28, 14); ctx.stroke(); ctx.restore();
      UI.text(ctx, SPELLS[sp].name, px + 12, py + 14.5, { size: 14, weight: 800, color: n ? SPELLS[sp].color : '#b0a080' });
      UI.text(ctx, String(n), px + 134, py + 14.5, { size: 14, weight: 800, align: 'right', color: n ? '#ffffff' : '#b0a080' });
    });
    if (UI.button(ctx, jx, 612, jw, 52, 'Change Junction', { size: 20, glow: !gs.length })) { this.tab = 'link'; this.pick = null; }
  }
  heroSheet(ctx, h, x, y, w, hh) {
    const d = HEROES[h.id], st = heroStats(h);
    ctx.save(); ctx.fillStyle = 'rgba(140,100,50,0.09)'; UI.rr(ctx, x, y, w, hh, 14); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(110,80,48,0.4)'; UI.rr(ctx, x, y, w, hh, 14); ctx.stroke(); ctx.restore();
    // big portrait in a framed well
    const pr = Art.portrait(d.art), ps = hh - 16;
    UI.parchment(ctx, x + 8, y + 8, ps, ps, { r: 12, frame: 7, rule: false, studs: false, fill: rgrad(ctx, x + 8 + ps / 2, y + 8 + ps * 0.42, ps * 0.62, [[0, '#f8ecd2'], [1, '#d6bd8e']]) });
    ctx.save(); UI.rr(ctx, x + 15, y + 15, ps - 14, ps - 14, 8); ctx.clip(); ctx.drawImage(pr, x + 13, y + 13, ps - 10, ps - 10); ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, x + 15, y + 15, ps - 14, ps - 14, 8); ctx.stroke();
    const tx = x + ps + 26;
    UI.text(ctx, d.name, tx, y + 26, { size: 32, weight: 700, font: SERIF, color: d.color });
    ctx.font = `700 32px ${SERIF}`; const nw = ctx.measureText(d.name).width;
    UI.text(ctx, `${d.role}  ·  Lv ${h.lv}`, tx + nw + 14, y + 28, { size: 17, weight: 700, color: '#c8d0f0' });
    UI.text(ctx, 'HP', tx, y + 58, { size: 15, weight: 800, color: '#c8d0f0' });
    UI.text(ctx, `${h.hp} / ${st.hpMax}`, tx + 30, y + 58, { size: 18, weight: 800 });
    UI.bar(ctx, tx + 140, y + 52, 150, 11, h.hp / st.hpMax, '#3aa86a', '#8ae0a0');
    UI.text(ctx, 'EXP', tx, y + 81, { size: 15, weight: 800, color: '#c8d0f0' });
    UI.text(ctx, `${expToNext(h.lv) - h.exp} to next`, tx + 38, y + 81, { size: 15, weight: 700 });
    UI.bar(ctx, tx + 140, y + 77, 150, 8, h.exp / expToNext(h.lv), '#4a7ad8', '#9ac0ff');
    const ea = elemAtk(h), ed = h.links.edef && slotOpen(h, 'edef') ? SPELLS[h.links.edef].elem : null, gs = heroGuardians(h);
    UI.text(ctx, `Attack: ${ea ? ELEM_NAMES[ea] : 'normal'}   ·   Guard: ${ed ? ELEM_NAMES[ed] + ' -' + Math.round(elemDef(h, ed) * 100) + '%' : 'none'}`, tx, y + 102, { size: 14, weight: 700, color: '#8a5a24' });
    UI.text(ctx, gs.length ? 'With ' + gs.map(g => GUARDIANS[g].name).join(' & ') : 'No Guardian yet', tx, y + 120, { size: 13, weight: 700, color: gs.length ? '#3a6a2a' : '#a03a2a' });
    this.radar(ctx, h, x + w - 106, y + hh / 2 + 1, 38);
  }
  radar(ctx, h, cx, cy, R) {
    const st = heroStats(h), all = S.party.map(p => heroStats(p));
    const val = (q, k) => k === 'hp' ? q.hpMax : q[k];
    const ref = k => Math.max(1, ...all.map(q => val(q, k))) * 1.08;
    const ang = i => -Math.PI / 2 + i * TAU / 6, pt = (i, r) => [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r];
    const poly = f => { ctx.beginPath(); STATS.forEach((k, i) => { const [px, py] = pt(i, f(k)); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
    ctx.save();
    ctx.fillStyle = 'rgba(250,240,215,0.7)'; poly(() => R); ctx.fill();
    ctx.strokeStyle = 'rgba(110,80,48,0.28)'; ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach(q => { poly(() => R * q); ctx.stroke(); });
    STATS.forEach((k, i) => { const [px, py] = pt(i, R); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke(); });
    const col = HEROES[h.id].color;
    ctx.fillStyle = rgba(col, 0.45); poly(k => R * Math.min(1, val(st, k) / ref(k))); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = shade(col, -0.35); ctx.stroke();
    ctx.fillStyle = rgba(shade(col, -0.45), 0.55); poly(k => R * Math.min(1, (val(st, k) - st.bonus[k]) / ref(k))); ctx.fill();
    ctx.restore();
    const short = { hp: 'HP', str: 'STR', vit: 'VIT', mag: 'MAG', spr: 'SPR', spd: 'SPD' };
    STATS.forEach((k, i) => {
      const [px, py] = pt(i, R + 12), al = Math.abs(Math.cos(ang(i))) < 0.2 ? 'center' : Math.cos(ang(i)) > 0 ? 'left' : 'right';
      const lx = al === 'left' ? px - 6 : al === 'right' ? px + 6 : px, ly = py + (i === 0 ? -3 : i === 3 ? 3 : 0);
      UI.text(ctx, `${short[k]} ${val(st, k)}`, lx, ly, { size: 12, weight: 800, align: al, color: st.bonus[k] ? '#2e7a3a' : '#5a4228' });
    });
  }
  drawLink(ctx) {
    const x0 = 270;
    const h = S.party[this.hero], st = heroStats(h), nm = HEROES[h.id].name;
    this.heroSheet(ctx, h, x0, 40, 730, 132);
    // hero switcher: portrait chips
    S.party.forEach((p, i) => {
      const bx = 1010 + i * 75, d = HEROES[p.id];
      if (UI.button(ctx, bx, 40, 70, 132, '', { selected: this.hero === i })) { this.hero = i; this.pick = null; }
      const pr = Art.portrait(d.art);
      ctx.save(); UI.rr(ctx, bx + 6, 48, 58, 58, 9); ctx.clip(); ctx.fillStyle = rgrad(ctx, bx + 35, 74, 40, [[0, '#fbf1da'], [1, '#d6bd8e']]); ctx.fillRect(bx + 6, 48, 58, 58); ctx.drawImage(pr, bx + 6, 48, 58, 58); ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, bx + 6, 48, 58, 58, 9); ctx.stroke();
      UI.text(ctx, d.name, bx + 35, 122, { size: 15, weight: 800, align: 'center', color: this.hero === i ? '#3a2208' : d.color });
      UI.text(ctx, 'Lv ' + p.lv, bx + 35, 144, { size: 13, weight: 700, align: 'center', color: '#c8d0f0' });
      UI.bar(ctx, bx + 10, 156, 50, 6, p.hp / heroStats(p).hpMax, '#3aa86a', '#8ae0a0');
    });
    // auto-junction presets, like FF8
    [['atk', 'Auto: Atk', 'attack'], ['mag', 'Auto: Mag', 'magic'], ['def', 'Auto: Def', 'defense']].forEach(([m, label, word], i) => {
      if (UI.button(ctx, x0 + 360 + i * 92, 180, 86, 38, label, { size: 15 })) { autoJunction(h, m); this.pick = null; this.msg = { text: `${nm}: junctioned for ${word}.`, t: 2.4 }; }
    });
    if (UI.button(ctx, x0 + 360 + 3 * 92, 180, 84, 38, 'Clear', { size: 15, sfx: 'cancel' })) { clearJunction(h); this.pick = null; this.msg = { text: `${nm}: all magic removed.`, t: 2 }; }

    // ---- Guardians: cards with level, slots and affinity
    UI.text(ctx, 'Guardians', x0 + 6, 198, { size: 22, weight: 700, color: '#ffe9a0' });
    const owned = Object.keys(GUARDIANS).filter(g => S.guardians[g].owned);
    owned.forEach((g, i) => {
      const G_ = GUARDIANS[g], owner = S.guardians[g].owner, mine = owner === h.id, cx = x0, cy = 214 + i * 106, cw = 340, ch = 100;
      if (UI.button(ctx, cx, cy, cw, ch, '', { selected: mine })) { setGuardianOwner(g, mine ? null : h.id); this.pick = null; }
      UI.onPaper(() => {
        const pr = Art.portrait(G_.art);
        ctx.save(); UI.rr(ctx, cx + 10, cy + 12, 78, 78, 10); ctx.clip(); ctx.fillStyle = rgrad(ctx, cx + 49, cy + 48, 56, [[0, '#fbf1da'], [1, '#d6bd8e']]); ctx.fillRect(cx + 10, cy + 12, 78, 78);
        if (pr) { if (Art.pixel[G_.art]) ctx.imageSmoothingEnabled = false; ctx.drawImage(pr, cx + 10, cy + 12, 78, 78); }
        ctx.restore(); ctx.lineWidth = 2; ctx.strokeStyle = '#6e5030'; UI.rr(ctx, cx + 10, cy + 12, 78, 78, 10); ctx.stroke();
        UI.text(ctx, G_.name, cx + 100, cy + 22, { size: 22, weight: 800, color: G_.color });
        UI.text(ctx, 'Lv ' + guardianLevel(g), cx + cw - 14, cy + 22, { size: 16, weight: 800, align: 'right' });
        UI.text(ctx, mine ? `Junctioned to ${nm} (tap to remove)` : owner ? `With ${HEROES[owner].name} (tap to take)` : 'Free (tap to junction)', cx + 100, cy + 44, { size: 13, weight: 700, color: mine ? '#3a6a2a' : '#c8d0f0', maxW: cw - 112 });
        let chx = cx + 100;
        G_.slots.forEach(sl => {
          const t = ESLOTS.includes(sl) ? ESLOT_NAMES[sl] : sl.toUpperCase();
          ctx.font = `700 11px ${FONT}`; const tw = ctx.measureText(t).width + 12;
          ctx.fillStyle = ESLOTS.includes(sl) ? 'rgba(170,80,30,0.18)' : 'rgba(110,80,48,0.16)'; UI.rr(ctx, chx, cy + 56, tw, 18, 6); ctx.fill();
          UI.text(ctx, t, chx + tw / 2, cy + 65.5, { size: 11, weight: 800, align: 'center', color: ESLOTS.includes(sl) ? '#a04a18' : '#5a4228' });
          chx += tw + 4;
        });
        const af = affinity(h, g);
        UI.text(ctx, 'Affinity', cx + 100, cy + 87, { size: 12, weight: 800, color: '#c8d0f0' });
        UI.bar(ctx, cx + 152, cy + 82, 92, 10, af / 100, shade(G_.color, -0.25), G_.color);
        UI.text(ctx, `${af}  ·  ${summonSecs(h, g).toFixed(1)}s`, cx + cw - 14, cy + 87, { size: 13, weight: 800, align: 'right' });
      });
    });
    if (!owned.length) UI.text(ctx, 'No Guardians yet.', x0 + 6, 236, { size: 18 });

    // ---- Junction slots: 6 stats + elemental attack/defense
    const sx = x0 + 360;
    [...STATS, ...ESLOTS].forEach((s, i) => {
      const y = 228 + i * 52 + (i >= STATS.length ? 6 : 0), ok = slotOpen(h, s), sp = h.links[s], has = sp && (h.stock[sp] || 0) > 0;
      const el = ESLOTS.includes(s);
      let badge, sub;
      if (!el) {
        badge = String(s === 'hp' ? st.hpMax : st[s]);
        sub = !ok ? 'Locked: needs a Guardian with ' + s.toUpperCase() : sp ? `${SPELLS[sp].name} x${h.stock[sp] || 0}  →  +${st.bonus[s]}` : 'Empty: tap to junction magic';
      } else {
        const e = sp ? SPELLS[sp].elem : null;
        badge = ok && has ? ELEM_NAMES[e] : '-';
        sub = !ok ? `Locked: needs a Guardian with ${ESLOT_NAMES[s]}` : !sp ? (s === 'eatk' ? 'Empty: give your attacks an element' : 'Empty: guard against an element')
          : s === 'eatk' ? `${SPELLS[sp].name} x${h.stock[sp] || 0}  →  attacks deal ${ELEM_NAMES[e]}` : `${SPELLS[sp].name} x${h.stock[sp] || 0}  →  ${ELEM_NAMES[e]} damage -${Math.round(elemDef(h, e) * 100)}%`;
      }
      const label = el ? ESLOT_NAMES[s] : STAT_NAMES[s];
      if (UI.button(ctx, sx, y, 360, 48, label, { sub, disabled: !ok, selected: this.pick === s, size: 20, align: 'left', badge, badgeColor: sp && el && ok ? SPELLS[sp].color : '#ffe9a6', subColor: sp ? '#2e7a3a' : undefined })) this.pick = this.pick === s ? null : s;
    });

    // ---- Spell picker with before/after preview, or the magic held
    const px = sx + 376;
    if (this.pick && slotOpen(h, this.pick)) {
      const s = this.pick, el = ESLOTS.includes(s);
      UI.text(ctx, `Junction to ${el ? ESLOT_NAMES[s] : STAT_NAMES[s]}`, px, 198, { size: 19, weight: 700, color: '#ffe9a0', maxW: 226 });
      const opts = [...Object.keys(SPELLS).filter(sp => !el || SPELLS[sp].elem !== 'heal'), null];
      opts.forEach((sp, i) => {
        const have = sp ? (h.stock[sp] || 0) : 0, used = sp && spellUsedElsewhere(h, sp, s);
        let sub, subColor;
        if (!sp) sub = 'Remove the magic';
        else if (!have) sub = 'You have none';
        else if (used) { const o = ALL_SLOTS().find(q => q !== s && h.links[q] === sp && slotOpen(h, q)); sub = `Used on ${ESLOTS.includes(o) ? ESLOT_NAMES[o] : STAT_NAMES[o]}`; }
        else if (el) sub = s === 'eatk' ? `x${have}  →  ${ELEM_NAMES[SPELLS[sp].elem]} attacks` : `x${have}  →  -${Math.round(Math.min(0.6, have * 0.006) * 100)}% ${ELEM_NAMES[SPELLS[sp].elem]}`;
        else {
          const keep = h.links[s]; h.links[s] = sp; const nv = heroStats(h); h.links[s] = keep;
          const cur = s === 'hp' ? st.hpMax : st[s], val = s === 'hp' ? nv.hpMax : nv[s], d = val - cur;
          sub = `${STAT_NAMES[s]} ${val}  (${d >= 0 ? '+' : ''}${d})`; subColor = d > 0 ? '#2e7a3a' : d < 0 ? '#a03a2a' : undefined;
        }
        if (UI.button(ctx, px, 214 + i * 56, 226, 50, sp ? SPELLS[sp].name : 'None', { sub, subColor, size: 19, disabled: sp && (!have || used), selected: h.links[s] === sp, color: sp ? SPELLS[sp].color : '#ffffff' })) {
          h.links[s] = sp; clampHp(h); this.pick = null;
        }
      });
    } else {
      UI.text(ctx, 'Magic held', px, 198, { size: 22, weight: 700, color: '#ffe9a0' });
      Object.keys(SPELLS).forEach((sp, i) => {
        UI.text(ctx, SPELLS[sp].name, px + 4, 230 + i * 30, { size: 20, weight: 700, color: SPELLS[sp].color });
        UI.text(ctx, String(h.stock[sp] || 0), px + 220, 230 + i * 30, { size: 20, weight: 800, align: 'right' });
      });
      UI.wrap(ctx, 'Draw more from monsters or Draw Points (up to 100 each).', 224, 13).forEach((l, i) => UI.text(ctx, l, px + 4, 384 + i * 17, { size: 13, color: '#c8d0f0' }));
      // affinity of every hero with every Guardian: it stays with the hero when a Guardian moves
      UI.text(ctx, 'Affinity', px, 430, { size: 20, weight: 700, color: '#ffe9a0' });
      S.party.forEach((p, j) => UI.text(ctx, HEROES[p.id].name, px + 128 + j * 34, 432, { size: 12, weight: 800, align: 'center', color: j === this.hero ? HEROES[p.id].color : '#c8d0f0' }));
      owned.forEach((g, i) => {
        const yy = 458 + i * 28;
        UI.text(ctx, GUARDIANS[g].name, px + 4, yy, { size: 16, weight: 700, color: GUARDIANS[g].color });
        S.party.forEach((p, j) => {
          const v = affinity(p, g), held = S.guardians[g].owner === p.id, cx = px + 128 + j * 34;
          if (j === this.hero) { ctx.fillStyle = 'rgba(200,150,50,0.22)'; UI.rr(ctx, cx - 16, yy - 12, 32, 24, 6); ctx.fill(); }
          UI.text(ctx, String(v), cx, yy, { size: 15, weight: held ? 900 : 600, align: 'center', color: held ? '#2e6a2a' : v > affinityFloor(p, g) ? '#8a5a24' : '#6b5236' });
        });
      });
      UI.wrap(ctx, 'Bold green = junctioned. Apart, it fades slowly, never below half its best.', 224, 12).forEach((l, i) => UI.text(ctx, l, px + 4, 452 + owned.length * 28 + i * 16, { size: 12, color: '#c8d0f0' }));
    }
  }
  drawStory(ctx) {
    const all = storyUnlocked(S);
    S.storySeen = Math.max(S.storySeen || 0, all.length);
    const cur = Math.max(...all.map(e => e.ch)), ch = this.storyCh || cur;
    UI.text(ctx, 'Story so far', 276, 64, { size: 34, weight: 700, font: SERIF });
    Object.keys(STORY_CHAPTERS).map(Number).forEach((c, i) => {
      const open = c <= cur;
      if (UI.button(ctx, 880 + i * 178, 38, 168, 50, open ? `Chapter ${c}` : '???', { size: 19, selected: c === ch, disabled: !open })) this.storyCh = c;
    });
    UI.text(ctx, `Chapter ${ch}  ·  ${STORY_CHAPTERS[ch]}`, 276, 112, { size: 22, weight: 700, font: SERIF, color: '#ffe9a0' });
    // open entries plus one '???' teaser, split evenly into two columns
    const list = STORY.filter(e => e.ch === ch), colW = 452, top = 138;
    const shown = [];
    for (const e of list) { const open = !e.flag || S.flags[e.flag]; shown.push({ e, open }); if (!open) break; }
    const split = Math.ceil(shown.length / 2);
    let y = top;
    shown.forEach(({ e, open }, i) => {
      if (i === split) y = top;
      const x = 276 + (i < split ? 0 : 1) * (colW + 28);
      const lines = open ? UI.wrap(ctx, e.text, colW - 30, 16, 500) : [];
      ctx.save(); ctx.translate(x + 8, y + 9); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = open ? '#b0582a' : '#c8b898'; ctx.fillRect(-5, -5, 10, 10); ctx.restore();
      if (open) {
        UI.text(ctx, e.title, x + 24, y + 10, { size: 20, weight: 800, font: SERIF, color: '#7a3a14' });
        lines.forEach((l, k) => UI.text(ctx, l, x + 24, y + 37 + k * 21, { size: 16, weight: 500 }));
      } else UI.text(ctx, '??? Keep playing to find out...', x + 24, y + 10, { size: 18, weight: 700, color: '#b8a888' });
      y += 28 + lines.length * 21 + 12;
    });
    // what to do next
    const gy = 584;
    ctx.save(); ctx.fillStyle = 'rgba(176,88,42,0.12)'; UI.rr(ctx, 276, gy, 956, 76, 14); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(150,70,30,0.45)'; UI.rr(ctx, 276, gy, 956, 76, 14); ctx.stroke(); ctx.restore();
    const gl = UI.wrap(ctx, storyGoal(S), 840, 20, 700).slice(0, 2);
    UI.text(ctx, 'Next', 298, gy + 38, { size: 16, weight: 800, color: '#a04a18' });
    gl.forEach((l, k) => UI.text(ctx, l, 366, gy + 38 - (gl.length - 1) * 13 + k * 26, { size: 20, weight: 700 }));
  }
  drawCards(ctx) {
    cardsInit(S);
    const cur = S.flags.ch3 ? 3 : S.flags.ch2 ? 2 : 1, album = CARD_DEFS.filter(c => c.ch <= cur);
    const owned = album.filter(c => S.cards[c.id]).length;
    UI.text(ctx, 'Ninefold', 276, 64, { size: 34, weight: 700, font: SERIF });
    UI.text(ctx, `Album ${owned} / ${album.length}   ·   ${cardCount(S)} cards in all`, 440, 66, { size: 16, weight: 700, color: '#c8d0f0' });
    // card clubs: beat every player in a town once
    Object.entries(CARD_REGIONS).filter(([, r]) => r.ch <= cur).forEach(([rid, r], i) => {
      const ps = Object.keys(CARD_PLAYERS).filter(k => CARD_PLAYERS[k].region === rid), beat = ps.filter(k => (S.cardStats[k] || {}).w > 0).length;
      UI.text(ctx, `${r.name}: ${beat}/${ps.length} beaten${S.cardClub[rid] ? '  ·  Club prize won!' : ''}`, 1232, 52 + i * 22, { size: 14, weight: 700, align: 'right', color: S.cardClub[rid] ? '#2e7a3a' : '#c8d0f0' });
    });
    // deck
    UI.text(ctx, 'Your deck', 276, 112, { size: 20, weight: 700, color: '#ffe9a0' });
    const deck = playerHand(S, {}), cw = 90;
    deck.forEach((id, i) => {
      const x = 276 + i * (cw + 12), y = 128;
      drawCardFace(ctx, id, x, y, cw, 'p', {});
      if (UI.hit(x, y, cw, cw * CARD_RATIO)) { this.cardSel = id; Sound.sfx('cursor'); }
    });
    UI.text(ctx, (S.deck || []).length ? 'Tap a card in the album, then "Use in deck".' : 'Your 5 strongest cards play for you.', 800, 150, { size: 14, color: '#c8d0f0', maxW: 420 });
    if (UI.button(ctx, 800, 172, 160, 48, 'Strongest', { size: 18 })) { S.deck = []; this.msg = { text: 'Your deck is now your 5 strongest cards.', t: 2 }; }
    // album
    UI.text(ctx, 'Album', 276, 270, { size: 20, weight: 700, color: '#ffe9a0' });
    const aw = 74, per = 12;
    album.forEach((c, i) => {
      const x = 276 + (i % per) * (aw + 6), y = 286 + Math.floor(i / per) * (aw * CARD_RATIO + 10), n = S.cards[c.id] || 0;
      if (n) {
        drawCardFace(ctx, c.id, x, y, aw, null, { lift: this.cardSel === c.id });
        if (n > 1) { ctx.fillStyle = '#3a220c'; UI.rr(ctx, x + aw - 26, y + aw * CARD_RATIO - 20, 24, 18, 6); ctx.fill(); UI.text(ctx, 'x' + n, x + aw - 14, y + aw * CARD_RATIO - 11, { size: 12, weight: 900, align: 'center', color: '#fff1d4', light: true, shadowColor: 'transparent' }); }
        if (UI.hit(x, y, aw, aw * CARD_RATIO)) { this.cardSel = c.id; Sound.sfx('cursor'); }
      } else {
        ctx.save(); ctx.globalAlpha = 0.45; drawCardBack(ctx, x, y, aw); ctx.restore();
        UI.text(ctx, String(CARDS[c.id].no), x + aw / 2, y + aw * CARD_RATIO / 2 + 26, { size: 13, weight: 800, align: 'center', color: '#fff1d4', light: true, shadowColor: 'transparent' });
      }
    });
    // selected card
    const sid = this.cardSel && S.cards[this.cardSel] ? this.cardSel : null, by = 594;
    ctx.save(); ctx.fillStyle = 'rgba(140,100,50,0.1)'; UI.rr(ctx, 276, by, 956, 74, 12); ctx.fill(); ctx.restore();
    if (!sid) { UI.text(ctx, 'Tap a card to see it. Win cards by beating Ninefold players (look for the card over their heads).', 296, by + 37, { size: 16, color: '#c8d0f0', maxW: 920 }); return; }
    const c = CARDS[sid];
    UI.text(ctx, cardName(sid), 296, by + 24, { size: 22, weight: 800, font: SERIF });
    UI.text(ctx, `Level ${c.lv}${c.el ? '  ·  ' + ELEM_NAMES[c.el] : ''}${c.rare ? '  ·  Rare' : ''}  ·  You have ${S.cards[sid]}`, 296, by + 52, { size: 15, weight: 700, color: '#c8d0f0' });
    const inDeck = (S.deck || []).filter(d => d === sid).length;
    if (UI.button(ctx, 700, by + 11, 200, 52, inDeck ? 'Remove from deck' : 'Use in deck', { size: 17, disabled: !inDeck && (S.deck || []).length >= 5 && false })) {
      S.deck = S.deck || [];
      if (inDeck) S.deck.splice(S.deck.indexOf(sid), 1);
      else { if (S.deck.length >= 5) S.deck.shift(); if (inDeck < S.cards[sid]) S.deck.push(sid); }
    }
    // refine, like FF8's Card Mod
    const m = c.mod, can = m && !c.rare && cardCount(S) > 5;
    let label = 'Refine', sub = c.rare ? 'Rare cards can\'t be refined' : !m ? '-' : cardCount(S) <= 5 ? 'Keep at least 5 cards' : '';
    let who = null;
    if (m && m.spell) { who = S.party.slice().sort((a, b) => (a.stock[m.spell] || 0) - (b.stock[m.spell] || 0))[0]; if (can) sub = `${HEROES[who.id].name} +${m.n} ${SPELLS[m.spell].name}`; }
    else if (m && m.item && can) sub = `+${m.n} ${ITEMS[m.item].name}`;
    if (UI.button(ctx, 914, by + 11, 300, 52, label, { size: 18, sub, disabled: !can })) {
      removeCard(S, sid);
      if (m.spell) addStock(who, m.spell, m.n); else S.items[m.item] = (S.items[m.item] || 0) + m.n;
      Sound.sfx('gain'); this.msg = { text: `Refined ${cardName(sid)}: ${sub}.`, t: 2.4 }; saveGame();
      if (!S.cards[sid]) this.cardSel = null;
    }
  }
  drawItems(ctx) {
    UI.text(ctx, 'Items', 276, 64, { size: 34, weight: 700, font: SERIF });
    UI.text(ctx, `Gil: ${S.gil || 0}`, W - 60, 64, { size: 26, weight: 800, align: 'right', color: '#ffd86a' });
    const keys = Object.keys(ITEMS).filter(k => S.items[k] > 0);
    if (!keys.length) UI.text(ctx, 'Your bag is empty.', 280, 130, { size: 22, color: '#c8d0f0' });
    keys.forEach((k, i) => {
      const it = ITEMS[k], usable = it.heal || it.healAll;
      if (UI.button(ctx, 270, 100 + i * 84, 420, 74, it.name, { sub: it.desc, badge: 'x' + S.items[k], align: 'left', size: 23, selected: this.itemPick === k, disabled: !usable })) this.itemPick = k;
    });
    if (this.itemPick) {
      const it = ITEMS[this.itemPick];
      if (!(S.items[this.itemPick] > 0)) { this.itemPick = null; return; }
      UI.text(ctx, `Use ${it.name} on...`, 730, 120, { size: 24, weight: 700 });
      S.party.forEach((h, i) => {
        const st = heroStats(h);
        if (UI.button(ctx, 730, 150 + i * 90, 460, 78, HEROES[h.id].name, { sub: `HP ${h.hp} / ${st.hpMax}`, align: 'left', size: 24, color: HEROES[h.id].color, disabled: h.hp >= st.hpMax && !it.healAll })) {
          if (it.healAll) S.party.forEach(p => { p.hp = Math.min(heroStats(p).hpMax, p.hp + it.healAll); });
          else h.hp = Math.min(st.hpMax, h.hp + it.heal);
          S.items[this.itemPick]--;
          Sound.sfx('heal');
          this.msg = { text: `${it.name} used!`, t: 2 };
        }
      });
    }
  }
  drawSystem(ctx) {
    UI.text(ctx, 'System', 276, 64, { size: 34, weight: 700, font: SERIF });
    if (UI.button(ctx, 270, 110, 360, 70, 'Save Game', { sub: 'Your game also saves on every new area', size: 26 })) { saveGame(); Sound.sfx('save'); this.msg = { text: 'Game saved!', t: 2 }; }
    if (UI.button(ctx, 270, 200, 360, 70, Sound.muted ? 'Sound: Off' : 'Sound: On', { size: 26 })) Sound.setMuted(!Sound.muted);
    if (UI.button(ctx, 270, 290, 360, 70, S.flags.peaceful ? 'Monsters: Off' : 'Monsters: On', { sub: 'Turn off random battles', size: 26 })) S.flags.peaceful = !S.flags.peaceful;
    if (UI.button(ctx, 270, 470, 360, 70, S.flags.mapCheck ? 'Map check: On' : 'Map check: Off', { sub: 'Shows blocked tiles in red (for Gemini maps)', size: 24 })) S.flags.mapCheck = !S.flags.mapCheck;
    if (UI.button(ctx, 270, 380, 360, 70, 'Title Screen', { size: 26 })) { saveGame(); fadeOut(0.4).then(() => { setScene(new TitleScene()); fadeIn(0.4); }); }
    if (UI.button(ctx, 680, 560, 300, 64, POST.off ? 'Effects: Low' : 'Effects: High', { sub: 'Low = smoother on older devices', size: 22 })) POST.set(!POST.off);
    const mins = Math.floor((S.time || 0) / 60);
    UI.text(ctx, `Play time: ${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`, 680, 140, { size: 22, color: '#c8d0f0' });
    UI.text(ctx, 'Controls', 680, 210, { size: 24, weight: 700, color: '#ffe9a0' });
    ['Tap the ground to walk, tap people to talk.', 'Keyboard: arrows to walk, Space to talk, M for menu.', 'In battle: tap a command, then tap the target.', 'Guardian summons: tap fast to BOOST!'].forEach((t, i) => UI.text(ctx, t, 680, 250 + i * 34, { size: 18, color: '#d8def8' }));
  }
}
UI.paperize(FieldMenu.prototype, ['draw']);
