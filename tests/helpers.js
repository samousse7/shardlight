window.TT = {
  sc() { return GAME.G.scene; },
  tapTile(x, y) { const s = GAME.G.scene, T = s.T; GAME.tap((x + 0.5) * T - s.cam.x, (y + 0.5) * T - s.cam.y); },
  where() { const s = GAME.G.scene; return s.p ? [s.id, s.p.x, s.p.y, !!s.dlg, !!s.chooser, !!s.shop, s.p.path.length] : [s.constructor.name, s.state]; },
  skipDlg() { const s = GAME.G.scene; let n = 0; while (s.dlg && n < 60) { s.dlg.shown = 999; s.dlg.tap(); n++; } return n; },
  walk(x, y) { const s = GAME.G.scene; const path = s.findPath([[x, y]]); if (!path) return 'nopath'; s.p.path = path; s.p.goal = [[x, y]]; s.p.pending = null; return path.length; },
};
