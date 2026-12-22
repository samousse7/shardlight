'use strict';
// ============================================================
//  MAIN: boot, title, intro
// ============================================================
class LoadingScene {
  constructor() { this.p = 0; }
  draw(ctx) {
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
    drawGlow(ctx, W / 2, 300, 120 + Math.sin(G.t * 3) * 10, '#8fe8ff', 0.7);
    UI.text(ctx, 'Painting the world...', W / 2, 420, { size: 26, weight: 600, align: 'center', color: '#c8d8ff' });
    UI.bar(ctx, W / 2 - 200, 450, 400, 10, this.p, '#8fe8ff', '#ffffff');
  }
}

class TitleScene {
  constructor() { this.ps = new PSystem(); this.started = !!(Sound.ac && Sound.ac.state === 'running'); this.confirm = false; this.t = 0; }
  enter() { if (this.started) Sound.music('title'); }
  update(dt) {
    this.t += dt; this.ps.update(dt);
    if (Math.random() < dt * 14) this.ps.emit({ x: W / 2 + rand(-160, 160), y: rand(160, 460), vx: rand(-15, 15), vy: rand(-50, -15), life: rand(2, 4), size: rand(3, 8), color: pick(['#8fe8ff', '#c9a2ff', '#ffffff']), alpha: 0.8 });
    if (!this.started && (G.pressed[' '] || G.pressed['Enter'])) this.start();
  }
  start() { this.started = true; Sound.unlock(); Sound.music('title'); Sound.sfx('select'); }
  onTap() { if (!this.started) this.start(); }
  draw(ctx) {
    ctx.drawImage(Art.get('bg_title'), 0, 0, W, H);
    drawGlow(ctx, 640, 280, 260 + Math.sin(this.t * 1.5) * 25, '#8fe8ff', 0.45);
    this.ps.draw(ctx);
  }
  drawUI(ctx) {
    const ty = 120 + Math.sin(this.t * 1.2) * 4;
    ctx.save();
    ctx.font = `700 112px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#6ad8ff'; ctx.shadowBlur = 40;
    ctx.fillStyle = lgrad(ctx, 0, ty - 50, 0, ty + 50, [[0, '#ffffff'], [0.55, '#d8f4ff'], [1, '#8ab4ff']]);
    ctx.fillText('SHARDLIGHT', W / 2, ty);
    ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.strokeText('SHARDLIGHT', W / 2, ty);
    ctx.restore();
    UI.text(ctx, 'Chapter 1  ·  The Heartcrystal', W / 2, ty + 78, { size: 26, weight: 600, align: 'center', color: '#c8dcff', font: SERIF });
    if (!this.started) {
      UI.text(ctx, 'Tap to start', W / 2, 560, { size: 30, weight: 700, align: 'center', alpha: 0.55 + 0.45 * Math.sin(this.t * 3) });
      return;
    }
    if (this.confirm) {
      UI.panel(ctx, W / 2 - 300, 470, 600, 190);
      UI.onPaper(() => UI.text(ctx, 'Start over? Your saved game will be replaced.', W / 2, 514, { size: 22, weight: 700, align: 'center' }));
      if (UI.button(ctx, W / 2 - 270, 560, 250, 70, 'Yes, new game', { size: 23 })) this.newGame();
      if (UI.button(ctx, W / 2 + 20, 560, 250, 70, 'No', { size: 24, sfx: 'cancel' })) this.confirm = false;
      return;
    }
    const save = hasSave();
    if (save && UI.button(ctx, W / 2 - 170, 470, 340, 72, 'Continue', { size: 30, glow: true })) this.continueGame();
    if (UI.button(ctx, W / 2 - 170, save ? 560 : 500, 340, 72, 'New Game', { size: 30 })) { if (save) this.confirm = true; else this.newGame(); }
    if (UI.button(ctx, W - 86, 20, 60, 60, Sound.muted ? '×' : '♪', { size: 28 })) Sound.setMuted(!Sound.muted);
    UI.text(ctx, 'A fan-made RPG inspired by classic Final Fantasy', W / 2, 690, { size: 16, align: 'center', color: 'rgba(200,210,255,0.6)' });
  }
  async newGame() {
    newGame(); saveGame();
    await fadeOut(0.6);
    setScene(new IntroScene());
    await fadeIn(0.6);
  }
  async continueGame() {
    if (!loadGame()) { this.newGame(); return; }
    await fadeOut(0.5);
    setScene(new ExploreScene(S.scene, S.pos, { quiet: false }));
    await fadeIn(0.5);
  }
}

class IntroScene {
  constructor() { this.i = 0; this.t = 0; this.ps = new PSystem(); this.leaving = false; }
  enter() { Sound.music('cave'); }
  update(dt) {
    this.t += dt; this.ps.update(dt);
    if (Math.random() < dt * 8) this.ps.emit({ x: rand(0, W), y: H + 10, vx: rand(-10, 10), vy: rand(-60, -20), life: rand(5, 9), size: rand(3, 8), color: '#c9a2ff', alpha: 0.6 });
    if (G.pressed[' '] || G.pressed['Enter']) this.onTap();
  }
  onTap() {
    if (this.leaving) return;
    if (this.t < 0.6) return;
    this.i++; this.t = 0; Sound.sfx('cursor');
    if (this.i >= INTRO_TEXT.length) this.leave();
  }
  async leave() {
    this.leaving = true;
    await fadeOut(0.8);
    setScene(new ExploreScene('village', S.pos, { dir: 'up' }));
    await fadeIn(0.8);
  }
  draw(ctx) {
    ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
    drawGlow(ctx, W / 2, 210, 90 + Math.sin(G.t) * 8, '#7a5aa8', 0.35 * Math.max(0, 1 - this.i * 0.2));
    this.ps.draw(ctx);
  }
  drawUI(ctx) {
    const line = INTRO_TEXT[Math.min(this.i, INTRO_TEXT.length - 1)];
    const a = Math.min(1, this.t * 1.5);
    const lines = UI.wrap(ctx, line, 900, 34, 500, SERIF);
    lines.forEach((l, k) => UI.text(ctx, l, W / 2, 360 + (k - (lines.length - 1) / 2) * 50, { size: 34, weight: 500, font: SERIF, align: 'center', color: '#efe6ff', alpha: a }));
    if (this.t > 1.2) UI.text(ctx, 'Tap to continue', W / 2, 640, { size: 18, align: 'center', color: '#a8a0c8', alpha: 0.5 + 0.4 * Math.sin(G.t * 3) });
    if (UI.button(ctx, W - 140, 24, 116, 44, 'Skip', { size: 18 })) { if (!this.leaving) this.leave(); }
  }
}

// ---------------- boot ----------------
(async function boot() {
  initCanvas();
  const loading = new LoadingScene();
  setScene(loading);
  startLoop();
  await Art.load(p => { loading.p = p; });
  setInterval(() => { if (S && !document.hidden && (G.scene instanceof ExploreScene || G.scene instanceof Battle)) S.time = (S.time || 0) + 1; }, 1000);
  setScene(new TitleScene());
  // offline play once installed from GitHub Pages
  try { if ('serviceWorker' in navigator && (/github\.io$/.test(location.hostname) || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
  // test/debug hooks
  window.GAME = {
    G, get S() { return S; }, Art, Sound,
    battle(ids, boss = false) { if (!S) newGame(); const f = G.scene instanceof ExploreScene ? G.scene : new ExploreScene(S.scene || 'world', S.pos); if (!(G.scene instanceof ExploreScene)) setScene(f); f.locked = false; return f.startBattle(ids, boss); },
    goto(id, x, y) { if (!S) newGame(); MapArt.drop(['world', id]); const sc = new ExploreScene(id, x === undefined ? null : [x, y], { quiet: true }); setScene(sc); return sc; },
    step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) stepFrame(dt); },
    tap(x, y) { G.taps.push({ x, y }); },
  };
})();
