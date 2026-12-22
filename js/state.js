'use strict';
// ============================================================
//  STATE: party, links (junction), levels, saving
// ============================================================
const SAVE_KEY = 'shardlight_save_v2';
let S = null;

function newHero(id, lv, stock) {
  const h = { id, lv, exp: 0, hp: 0, stock: Object.assign({ flame: 0, frost: 0, spark: 0, heal: 0 }, stock), links: { hp: null, str: null, vit: null, mag: null, spr: null, spd: null, eatk: null, edef: null }, aff: {}, affPeak: {} };
  h.hp = heroStats(h).hpMax;
  return h;
}
function newGame() {
  S = {
    party: [], items: { potion: 2 }, flags: {}, gil: 100,
    guardians: { pyra: { owned: true, ap: 0, owner: 'kael' }, glacia: { owned: true, ap: 0, owner: 'lyra' }, voltan: { owned: false, ap: 0, owner: null }, marina: { owned: false, ap: 0, owner: null } },
    scene: 'village', pos: [18, 10], time: 0,
  };
  S.party = [newHero('kael', 5, { flame: 6 }), newHero('lyra', 5, { heal: 10, frost: 4 }), newHero('bram', 5, {})];
  S.party[0].links.str = 'flame';
  S.party[1].links.hp = 'heal';
  S.party[0].aff.pyra = 25; S.party[1].aff.glacia = 25;
  cardsInit(S);
  S.party.forEach(h => { h.affPeak = Object.assign({}, h.aff); });
  S.party.forEach(h => { h.hp = heroStats(h).hpMax; });
}
const heroById = id => S.party.find(h => h.id === id);
function heroGuardians(h) { return Object.keys(GUARDIANS).filter(g => S.guardians[g].owned && S.guardians[g].owner === h.id); }
function heroSlots(h) {
  const set = new Set();
  heroGuardians(h).forEach(g => GUARDIANS[g].slots.forEach(s => set.add(s)));
  return STATS.filter(s => set.has(s));
}
function heroESlots(h) {
  const set = new Set();
  heroGuardians(h).forEach(g => GUARDIANS[g].slots.forEach(s => set.add(s)));
  return ESLOTS.filter(s => set.has(s));
}
const ALL_SLOTS = () => [...STATS, ...ESLOTS];
// old saves could hold one spell in two slots: only the first open one counts
function spellUsedBefore(h, sp, slot) { const all = ALL_SLOTS(); const i = all.indexOf(slot); return all.slice(0, i).some(o => h.links[o] === sp && slotOpen(h, o)); }
function slotOpen(h, slot) { return ESLOTS.includes(slot) ? heroESlots(h).includes(slot) : heroSlots(h).includes(slot); }
// the spell already junctioned to another open slot of this hero, if any (one spell per slot, like FF8)
function spellUsedElsewhere(h, sp, slot) { return ALL_SLOTS().some(o => o !== slot && h.links[o] === sp && slotOpen(h, o)); }
function elemAtk(h) { const sp = h.links.eatk; return sp && slotOpen(h, 'eatk') && (h.stock[sp] || 0) > 0 ? SPELLS[sp].elem : null; }
function elemDef(h, elem) { const sp = h.links.edef; if (!sp || !slotOpen(h, 'edef') || SPELLS[sp].elem !== elem) return 0; return Math.min(0.6, (h.stock[sp] || 0) * 0.006); }
// ---- affinity: grows as a hero calls a guardian or casts its element; high affinity = faster summons
function affinity(h, gid) { return Math.min(100, Math.floor((h.aff && h.aff[gid]) || 0)); }
function addAffinity(h, gid, n) {
  h.aff = h.aff || {}; h.affPeak = h.affPeak || {};
  const before = affinity(h, gid); h.aff[gid] = Math.min(100, ((h.aff[gid]) || 0) + n);
  h.affPeak[gid] = Math.max(h.affPeak[gid] || 0, h.aff[gid]);
  return affinity(h, gid) - before;
}
// a hero keeps their own affinity with each Guardian when it moves to someone else, but while
// they are apart it fades slowly: 1 point every 3 battles, never below half of its best
function affinityFloor(h, gid) { return Math.floor(((h.affPeak && h.affPeak[gid]) || 0) * 0.5); }
function decayAffinity() {
  S.party.forEach(h => {
    for (const g in GUARDIANS) {
      if (!S.guardians[g].owned || S.guardians[g].owner === h.id || !(h.aff && h.aff[g] > 0)) continue;
      h.aff[g] = Math.max(affinityFloor(h, g), h.aff[g] - 1 / 3);
    }
  });
}
function summonNeed(h, gid) { return GUARDIANS[gid].charge * (1.15 - 0.7 * affinity(h, gid) / 100); }
function summonSecs(h, gid) { const spd = heroStats(h).spd; return summonNeed(h, gid) / (1.45 * (spd + 30) / 45); }
function linkBonus(h, stat) {
  const sp = h.links[stat];
  if (!sp || !heroSlots(h).includes(stat) || spellUsedBefore(h, sp, stat)) return 0;
  return Math.floor(SPELLS[sp].link[stat] * (h.stock[sp] || 0));
}
function heroStats(h) {
  const d = HEROES[h.id], L = h.lv - 1, o = {};
  const bonus = {};
  for (const s of STATS) {
    bonus[s] = linkBonus(h, s);
    o[s] = Math.floor(d.base[s] + d.grow[s] * L) + bonus[s];
  }
  o.hpMax = o.hp; o.bonus = bonus;
  return o;
}
function clampHp(h) { const m = heroStats(h).hpMax; if (h.hp > m) h.hp = m; }
function guardianLevel(gid) { return Math.min(10, 1 + Math.floor(S.guardians[gid].ap / 40)); }
function expToNext(lv) { return 60 + lv * 30; }
function gainExp(h, n) {
  const ups = [];
  h.exp += n;
  while (h.exp >= expToNext(h.lv) && h.lv < 50) {
    const before = heroStats(h).hpMax;
    h.exp -= expToNext(h.lv); h.lv++;
    const after = heroStats(h).hpMax;
    if (h.hp > 0) h.hp += after - before;
    ups.push(h.lv);
  }
  return ups;
}
function setGuardianOwner(gid, heroId) {
  S.guardians[gid].owner = heroId;
  S.party.forEach(clampHp);
}
const AUTO_ORDER = {
  atk: ['str', 'eatk', 'hp', 'spd', 'vit', 'edef', 'mag', 'spr'],
  mag: ['mag', 'spr', 'hp', 'spd', 'vit', 'edef', 'str', 'eatk'],
  def: ['hp', 'vit', 'spr', 'edef', 'str', 'spd', 'mag', 'eatk'],
};
function clearJunction(h) { for (const s of ALL_SLOTS()) h.links[s] = null; clampHp(h); }
function autoJunction(h, mode = 'atk') {
  for (const s of ALL_SLOTS()) h.links[s] = null;
  const used = new Set();
  for (const s of AUTO_ORDER[mode].filter(q => slotOpen(h, q))) {
    let best = null, bv = 0;
    for (const sp in SPELLS) {
      if (used.has(sp) || !h.stock[sp]) continue;
      const elemental = SPELLS[sp].elem !== 'heal';
      const v = ESLOTS.includes(s) ? (elemental ? h.stock[sp] : 0) : SPELLS[sp].link[s] * h.stock[sp];
      if (v > bv) { bv = v; best = sp; }
    }
    if (best) { h.links[s] = best; used.add(best); }
  }
  clampHp(h);
}
function autoLink(h) { autoJunction(h, 'atk'); }
function addStock(h, sp, n) { const before = h.stock[sp] || 0; h.stock[sp] = Math.min(100, before + n); return h.stock[sp] - before; }
function healParty() { S.party.forEach(h => { h.hp = heroStats(h).hpMax; }); }

function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d || !d.party || !MAPS[d.scene] || !Array.isArray(d.pos)) return false;
    newGame();
    Object.assign(S, d);
    S.guardians = Object.assign({ pyra: { owned: true, ap: 0, owner: 'kael' }, glacia: { owned: true, ap: 0, owner: 'lyra' }, voltan: { owned: false, ap: 0, owner: null }, marina: { owned: false, ap: 0, owner: null } }, d.guardians);
    S.party.forEach(h => {
      h.links = Object.assign({ hp: null, str: null, vit: null, mag: null, spr: null, spd: null, eatk: null, edef: null }, h.links);
      if (!h.aff) h.aff = h.id === 'kael' ? { pyra: 25 } : h.id === 'lyra' ? { glacia: 25 } : {};
      if (!h.affPeak) h.affPeak = Object.assign({}, h.aff);
    });
    cardsInit(S);
    return true;
  } catch (e) { return false; }
}
