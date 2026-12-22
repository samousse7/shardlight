// auto-player used for balance tests (runs inside the page)
window.SIM2 = async function (lv, stocks, runs) {
  const results = [];
  for (let r = 0; r < runs; r++) {
    newGame();
    S.party.forEach((h, i) => { h.lv = lv; Object.assign(h.stock, stocks[i]); });
    S.guardians.pyra.ap = 80; S.guardians.glacia.ap = 80; S.guardians.voltan.owned = true; S.guardians.voltan.owner = 'bram'; S.guardians.voltan.ap = 40; S.items.hipotion = 3; S.items.tonic = 1;
    S.party.forEach(h => autoLink(h)); S.party.forEach(h => h.hp = heroStats(h).hpMax);
    let won = null, b = null;
    const opt = { enemies: ['warden'], boss: true, bg: 'bg_spire_top', onWin: () => { won = true; }, onRun: () => { won = 'run'; } };
    b = new Battle(opt); setScene(b);
    let t = 0;
    while (t < 400 && won === null) {
      // auto decisions
      if (b.mini) { const m = b.mini; if (m.type === 'trigger') { if (m.t / m.dur > (m.z0 + m.z1) / 2 && Math.random() < 0.7) b.tapMini({ key: true }); } else if (Math.random() < 0.25) b.tapMini({ key: true, x: 0, y: 0 }); }
      if (b.cin && b.cin.on && Math.random() < 0.2) b.onTap({ key: true, x: 0, y: 0 });
      if (b.result) { if (b.result.defeat) { won = false; break; } won = true; break; }
      if (b.menu && b.menu.mode === 'main' && b.state === 'running') {
        const a = b.menu.a, boss = b.enemies[0], st = a.ref.stock;
        const hurt = b.heroes.filter(h => !h.dead && h.hp < h.maxHp * 0.45).sort((x, y) => x.hp - y.hp)[0];
        const dead = b.heroes.find(h => h.dead);
        const hasG = heroGuardians(a.ref).length > 0;
        if (dead && S.items.feather > 0) b.commit({ type: 'item', item: 'feather', t: dead });
        else if (hurt && hasG && st.heal > 0) b.commit({ type: 'magic', spell: 'heal', t: hurt });
        else if (hurt && S.items.potion > 0 && Math.random() < 0.5) b.commit({ type: 'item', item: 'potion', t: hurt });
        else if (a.hp <= a.maxHp * 0.3) b.commit({ type: 'limit', t: boss });
        else if (hasG && b.drawList(boss).includes('@marina') && Math.random() < 0.3) b.commit({ type: 'draw', spell: '@marina', t: boss });
        else if (hasG && Math.random() < 0.25) b.commit({ type: 'gfstart', gid: heroGuardians(a.ref)[0] });
        else if (hasG && st.spark > 0 && Math.random() < 0.5) b.commit({ type: 'magic', spell: 'spark', t: boss });
        else if (hasG && Math.random() < 0.3) b.commit({ type: 'draw', spell: 'spark', t: boss, mode: 'cast' });
        else b.commit({ type: 'attack', t: boss });
      }
      stepFrame(1 / 30); t += 1 / 30;
      for (let k = 0; k < 6; k++) await null;
    }
    results.push({ won, time: Math.round(t), bossHp: b.enemies[0].hp, heroes: b.heroes.map(h => h.dead ? 'KO' : h.hp), marina: S.guardians.marina.owned, items: JSON.stringify(S.items) });
  }
  return results;
};
