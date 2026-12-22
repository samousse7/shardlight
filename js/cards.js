// ============================================================
//  NINEFOLD: the card game everyone in the kingdom plays
//  Rules engine ported from Ninefold (samousse7/ninefold) (3x3 board, Open, Same, Plus, Same Wall,
//  Combo, Elemental, Random, Sudden Death, trade rules, AI levels 1-5).
//  Everything chapter-specific is data: to add a chapter, add cards (ch: N),
//  a region (CARD_REGIONS) and players (CARD_PLAYERS). See CARDS.md.
// ============================================================

// ---- card set: lv sets the card's strength (1-10); art is a monster, a Guardian or a character sprite
const CARD_DEFS = [
  // Chapter 1
  { id: 'mossblob', lv: 1, el: null, art: { mon: 'mossblob' }, ch: 1, mod: { item: 'potion', n: 1 } },
  { id: 'gloombat', lv: 1, el: null, art: { mon: 'gloombat' }, ch: 1, mod: { item: 'potion', n: 1 } },
  { id: 'frostimp', lv: 2, el: 'frost', art: { mon: 'frostimp' }, ch: 1, mod: { spell: 'frost', n: 10 } },
  { id: 'shardbeetle', lv: 2, el: null, art: { mon: 'shardbeetle' }, ch: 1, mod: { spell: 'heal', n: 8 } },
  { id: 'pip', name: 'Pip', lv: 3, el: null, art: { spr: 'pip' }, ch: 1, mod: { item: 'hipotion', n: 1 } },
  { id: 'hilda', name: 'Hilda', lv: 4, el: 'flame', art: { spr: 'hilda' }, ch: 1, mod: { spell: 'flame', n: 20 } },
  { id: 'tobin', name: 'Old Tobin', lv: 4, el: null, art: { spr: 'tobin' }, ch: 1, mod: { item: 'tonic', n: 1 } },
  { id: 'mira', name: 'Mira', lv: 5, el: 'frost', art: { spr: 'mira' }, ch: 1, mod: { spell: 'frost', n: 25 } },
  { id: 'maren', name: 'Elder Maren', lv: 6, el: null, art: { spr: 'elder' }, ch: 1, mod: { spell: 'heal', n: 30 } },
  { id: 'colossus', lv: 7, el: null, art: { mon: 'colossus' }, ch: 1, rare: true },
  { id: 'pyra', lv: 8, el: 'flame', art: { gf: 'pyra' }, ch: 1, rare: true },
  { id: 'glacia', lv: 8, el: 'frost', art: { gf: 'glacia' }, ch: 1, rare: true },
  { id: 'voltan', lv: 8, el: 'spark', art: { gf: 'voltan' }, ch: 1, rare: true },
  // Chapter 2
  { id: 'tidecrab', lv: 2, el: 'aqua', art: { mon: 'tidecrab' }, ch: 2, mod: { spell: 'aqua', n: 10 } },
  { id: 'seawisp', lv: 3, el: 'spark', art: { mon: 'seawisp' }, ch: 2, mod: { spell: 'spark', n: 12 } },
  { id: 'barnacle', lv: 3, el: 'aqua', art: { mon: 'barnacle' }, ch: 2, mod: { spell: 'aqua', n: 12 } },
  { id: 'sireneel', lv: 4, el: 'aqua', art: { mon: 'sireneel' }, ch: 2, mod: { spell: 'aqua', n: 18 } },
  { id: 'nell', name: 'Nell', lv: 4, el: null, art: { spr: 'nell' }, ch: 2, mod: { item: 'hipotion', n: 1 } },
  { id: 'dorran', name: 'Dorran', lv: 5, el: 'aqua', art: { spr: 'dorran' }, ch: 2, mod: { spell: 'aqua', n: 25 } },
  { id: 'gwen', name: 'Gwen', lv: 5, el: 'flame', art: { spr: 'gwen' }, ch: 2, mod: { item: 'megatonic', n: 1 } },
  { id: 'rourke', name: 'Captain Rourke', lv: 6, el: 'aqua', art: { spr: 'rourke' }, ch: 2, mod: { spell: 'aqua', n: 40 } },
  { id: 'warden', lv: 7, el: 'aqua', art: { mon: 'warden' }, ch: 2, rare: true },
  { id: 'marina', lv: 8, el: 'aqua', art: { gf: 'marina' }, ch: 2, rare: true },
  // Chapter 3 and later: add cards here with ch: 3 ... (heroes are kept for the Lumen City tournament)
  { id: 'kael', name: 'Kael', lv: 9, el: 'frost', art: { spr: 'kael' }, ch: 3, rare: true },
  { id: 'lyra', name: 'Lyra', lv: 9, el: 'spark', art: { spr: 'lyra' }, ch: 3, rare: true },
  { id: 'bram', name: 'Bram', lv: 9, el: 'flame', art: { spr: 'bram' }, ch: 3, rare: true },
];

// ---- regions: house rules and trade rule, like in Ninefold (maps = where its players live)
const CARD_REGIONS = {
  brindlewood: { name: 'Brindlewood', ch: 1, rules: ['open'], trade: 'one', prize: 'pyra' },
  saltmere: { name: 'Saltmere', ch: 2, rules: ['open', 'same', 'elemental'], trade: 'one', prize: 'marina' },
  lumen: { name: 'Lumen City', ch: 3, rules: ['plus', 'combo', 'random', 'sudden'], trade: 'one', prize: 'kael' },
};

// ---- players: keyed by NPC id. ai 1-5 (Novice to Legendary), pool = cards they may carry,
// rares = special cards they carry until you win them (with an optional story flag)
const CARD_PLAYERS = {
  pip: { region: 'brindlewood', ai: 1, pool: ['mossblob', 'gloombat', 'shardbeetle', 'frostimp'], rares: ['pip'],
    hi: 'Ninefold? YES! I\'ve been practising on the cat. The cat is not very good.', win: 'Aww! Okay, okay, pick a card. A deal\'s a deal!', lose: 'Ha! I won! Wait till I tell the cat!' },
  hilda: { region: 'brindlewood', ai: 1, pool: ['mossblob', 'gloombat', 'frostimp', 'shardbeetle'], rares: ['hilda'],
    hi: 'A quick game while the bread rises? Don\'t expect me to go easy, dear.', win: 'Well! You play like your mother did. Take your pick.', lose: 'Ha! Practice, dear. Lots of practice.' },
  tobin: { region: 'brindlewood', ai: 2, pool: ['gloombat', 'frostimp', 'shardbeetle', 'pip'], rares: ['tobin'],
    hi: 'I played Ninefold in the mines for forty years. Sit down, youngster.', win: 'Hmph. Forty years, and beaten by a whippersnapper.', lose: 'The mines teach patience. Come back when you have some.' },
  mira: { region: 'brindlewood', ai: 2, pool: ['frostimp', 'shardbeetle', 'gloombat', 'hilda'], rares: ['mira', 'glacia'],
    hi: 'The stars say you\'ll lose. Shall we test them?', win: 'The stars were... mistaken. How rude of them.', lose: 'The stars are never wrong. Well. Almost never.' },
  elder: { region: 'brindlewood', ai: 3, pool: ['frostimp', 'shardbeetle', 'hilda', 'tobin', 'mira'], rares: ['maren', 'colossus:bossDown'], need: 'metElder',
    hi: 'A game of Ninefold? Ho ho. I taught half this village to play.', win: 'Splendid! The student surpasses the teacher.', lose: 'Patience, young one. Watch the edges of the board.' },
  nell: { region: 'saltmere', ai: 2, pool: ['tidecrab', 'seawisp', 'barnacle', 'gloombat'], rares: ['nell'],
    hi: 'Grandpa taught me Ninefold. I always win. ALWAYS.', win: 'That\'s... not fair! ...Fine. Pick one.', lose: 'Told you! ALWAYS!' },
  dorran: { region: 'saltmere', ai: 2, talkLabel: 'Shop', pool: ['tidecrab', 'barnacle', 'seawisp', 'sireneel'], rares: ['dorran'],
    hi: 'A game? Sure. Slow day for fish anyway.', win: 'Hah. Got me hook, line and sinker.', lose: 'The sea gives, the sea takes. Mostly takes.' },
  gwen: { region: 'saltmere', ai: 3, talkLabel: 'Inn', pool: ['seawisp', 'barnacle', 'sireneel', 'nell', 'hilda'], rares: ['gwen', 'voltan'],
    hi: 'Sailors play here every night. I\'ve learned a trick or two, love.', win: 'Well played! Soup\'s on me tonight.', lose: 'Ha! Never bet against the innkeeper, love.' },
  rourke: { region: 'saltmere', ai: 3, pool: ['sireneel', 'barnacle', 'dorran', 'gwen', 'seawisp'], rares: ['rourke', 'warden:boss2Down'], need: 'metRourke',
    hi: 'Ninefold, eh? I\'ve played it in every port from here to the Far Isles.', win: 'Blast my barnacles! You\'ve got a captain\'s nerve.', lose: 'Ha! The sea does not forgive mistakes, and neither do I.' },
};

const CARD_RULE_INFO = {
  open: ['Open', 'You can see your opponent\'s cards.'],
  same: ['Same', 'If your numbers match the touching sides of two or more neighbours, they all flip.'],
  plus: ['Plus', 'If two or more neighbours add up to the same total with your touching sides, they flip.'],
  wall: ['Same Wall', 'The board edges count as A for the Same rule.'],
  combo: ['Combo', 'Cards flipped by Same or Plus go on to capture their weaker neighbours.'],
  elemental: ['Elemental', 'Marked squares give +1 to a card of that element and -1 to every other card.'],
  random: ['Random', 'Your hand is dealt at random from your 15 strongest cards.'],
  sudden: ['Sudden Death', 'A draw restarts the game, each side keeping the cards in its colour.'],
};
const CARD_EL_COLOR = { flame: '#ff8a3a', frost: '#8fe8ff', spark: '#ffe85a', aqua: '#4ab8ff' };

// ---- card values, generated like Ninefold (sum and cap grow with level), unique per card
const CARD_LV_SUM = [0, 12, 14, 16, 18, 20, 22, 24, 26, 28, 29], CARD_LV_CAP = [0, 6, 7, 7, 8, 8, 9, 9, 9, 10, 10];
function cardRng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function cardRanks(seed, lv) {
  const R = cardRng(seed), r = [1, 1, 1, 1]; let left = CARD_LV_SUM[lv] - 4, g = 0;
  const capOf = k => { const c = CARD_LV_CAP[lv]; if (c < 10) return c; return r.some((v, j) => j !== k && v >= 10) ? 9 : 10; };
  while (left > 0 && g++ < 800) {
    const w = r.map((v, k) => v >= capOf(k) ? 0 : v + 0.6); const tot = w.reduce((a, b) => a + b, 0);
    let x = R() * tot, k = 0; for (; k < 3; k++) { x -= w[k]; if (x <= 0) break; }
    if (r[k] < capOf(k)) { r[k]++; left--; }
  }
  return r;
}
const CARDS = {};
(() => {
  const used = {};
  CARD_DEFS.forEach((d, i) => {
    let s = 0; for (const ch of d.id) s = (s * 31 + ch.charCodeAt(0)) | 0;
    s = Math.abs(s) + 101; let r = cardRanks(s, d.lv);
    while (used[r.join()]) { s += 17; r = cardRanks(s, d.lv); }
    used[r.join()] = 1;
    CARDS[d.id] = Object.assign({ no: i + 1, r }, d);   // r = [top, right, bottom, left]
  });
})();
function cardName(id) {
  const c = CARDS[id]; if (!c) return id;
  if (c.name) return c.name;
  if (c.art.mon && ENEMIES[c.art.mon]) return ENEMIES[c.art.mon].name;
  if (c.art.gf) return GUARDIANS[c.art.gf].name;
  return id;
}
const rankTxt = v => v >= 10 ? 'A' : String(v);

// ---- collection helpers
const CARD_STARTER = ['mossblob', 'mossblob', 'gloombat', 'gloombat', 'frostimp', 'shardbeetle', 'shardbeetle'];
function cardsInit(S) {
  if (!S.cards) { S.cards = {}; CARD_STARTER.forEach(id => S.cards[id] = (S.cards[id] || 0) + 1); }
  S.deck = S.deck || []; S.cardStats = S.cardStats || {}; S.cardClub = S.cardClub || {}; S.cardRares = S.cardRares || {};
}
function cardCount(S) { return Object.values(S.cards || {}).reduce((a, b) => a + b, 0); }
function addCard(S, id, n = 1) { S.cards[id] = (S.cards[id] || 0) + n; }
function removeCard(S, id) {
  if (!S.cards[id]) return false;
  if (--S.cards[id] <= 0) delete S.cards[id];
  // keep the deck valid
  const have = {}; S.deck = S.deck.filter(d => { have[d] = (have[d] || 0) + 1; return have[d] <= (S.cards[d] || 0); });
  return true;
}
const cardPower = id => CARDS[id].r.reduce((a, b) => a + b, 0) + (CARDS[id].rare ? 0.5 : 0);
function bestCards(S, n) {
  const all = []; for (const id in S.cards) for (let k = 0; k < S.cards[id]; k++) all.push(id);
  return all.sort((a, b) => cardPower(b) - cardPower(a)).slice(0, n);
}
function playerHand(S, R) {
  if (R.random) { const pool = bestCards(S, 15); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } return pool.slice(0, 5); }
  const deck = (S.deck || []).slice(0, 5), best = bestCards(S, 30), left = {};
  for (const id in S.cards) left[id] = S.cards[id];
  deck.forEach(d => left[d]--);
  for (const id of best) { if (deck.length >= 5) break; if (left[id] > 0) { deck.push(id); left[id]--; } }
  return deck;
}
// what a player is still holding back for you
function playerRares(S, pid) {
  return (CARD_PLAYERS[pid].rares || []).map(r => r.split(':')).filter(([id, flag]) => !S.cardRares[pid + ':' + id] && (!flag || S.flags[flag])).map(([id]) => id);
}
function npcHand(S, pid) {
  const P = CARD_PLAYERS[pid], hand = [], pool = P.pool.slice();
  const rares = playerRares(S, pid), st = S.cardStats[pid] || {};
  // the special card shows up half the time, and always after you've lost to them twice
  if (rares.length && (Math.random() < 0.5 || (st.l || 0) >= 2)) hand.push(rares[0]);
  while (hand.length < 5) hand.push(pool[Math.floor(Math.random() * pool.length)]);
  return hand.sort(() => Math.random() - 0.5);
}
function cardPlayerHere(S, npcId) {
  const P = CARD_PLAYERS[npcId]; if (!P) return null;
  const reg = CARD_REGIONS[P.region];
  if (P.need && !S.flags[P.need]) return null;
  if (!S.flags.metElder) return null;
  return reg ? P : null;
}

// ---- rules engine (ported from Ninefold)
const NBT = []; for (let i = 0; i < 9; i++) NBT.push([i >= 3 ? i - 3 : -1, i % 3 < 2 ? i + 1 : -1, i < 6 ? i + 3 : -1, i % 3 > 0 ? i - 1 : -1]);
function cVal(st, i, d) { const c = st.board[i], card = CARDS[c.id]; let v = card.r[d]; const e = st.els[i]; if (e) v += card.el === e ? 1 : -1; return v; }
function cBasic(ns, i, who) {
  const got = [];
  for (let d = 0; d < 4; d++) {
    const n = NBT[i][d]; if (n < 0) continue; const nc = ns.board[n]; if (!nc || nc.owner === who) continue;
    if (cVal(ns, i, d) > cVal(ns, n, (d + 2) % 4)) { ns.board[n] = { id: nc.id, owner: who }; got.push(n); }
  }
  return got;
}
function cApply(st, h, c, R, ev) {
  const who = st.turn, opp = who === 'p' ? 'o' : 'p';
  const ns = { board: st.board.slice(), els: st.els, hands: { p: st.hands.p.slice(), o: st.hands.o.slice() }, turn: opp };
  const id = ns.hands[who].splice(h, 1)[0];
  ns.board[c] = { id, owner: who };
  const flip = n => { ns.board[n] = { id: ns.board[n].id, owner: who }; };
  if (R.same || R.plus) {
    const my = CARDS[id].r, info = [];
    for (let d = 0; d < 4; d++) {
      const n = NBT[c][d];
      if (n < 0) { if (R.same && R.wall) info.push({ n: -1, my: my[d], th: 10, wall: true }); continue; }
      const nc = ns.board[n]; if (!nc) continue; info.push({ n, my: my[d], th: CARDS[nc.id].r[(d + 2) % 4], wall: false });
    }
    const got = [];
    if (R.same) {
      const m = info.filter(x => x.my === x.th);
      if (m.length >= 2) { const f = m.filter(x => !x.wall && ns.board[x.n].owner === opp).map(x => x.n); if (f.length) { f.forEach(flip); got.push(...f); ev && ev.push({ k: 'same', cells: f }); } }
    }
    if (R.plus) {
      const nw = info.filter(x => !x.wall), f = [];
      for (let a = 0; a < nw.length; a++) for (let b = a + 1; b < nw.length; b++)
        if (nw[a].my + nw[a].th === nw[b].my + nw[b].th) [nw[a], nw[b]].forEach(x => { if (ns.board[x.n].owner === opp && !f.includes(x.n)) f.push(x.n); });
      if (f.length) { f.forEach(flip); got.push(...f); ev && ev.push({ k: 'plus', cells: f }); }
    }
    const q = R.combo ? got.slice() : [];
    while (q.length) { const x = q.shift(); const g = cBasic(ns, x, who); if (g.length) { ev && ev.push({ k: 'combo', cells: g }); q.push(...g); } }
  }
  const b = cBasic(ns, c, who); if (b.length && ev) ev.push({ k: 'basic', cells: b });
  return ns;
}
const cFull = st => st.board.every(Boolean);
function cScore(st, w) { let s = st.hands[w].length; for (const c of st.board) if (c && c.owner === w) s++; return s; }
function cEval(st, w) {
  const o = w === 'p' ? 'o' : 'p', s = cScore(st, w) - cScore(st, o);
  if (cFull(st)) return s * 100;
  let e = 0;
  for (let i = 0; i < 9; i++) {
    const c = st.board[i]; if (!c) continue; const sg = c.owner === w ? 1 : -1;
    for (let d = 0; d < 4; d++) { const n = NBT[i][d]; if (n >= 0 && !st.board[n]) e += sg * (cVal(st, i, d) - 5) * 0.45; }
  }
  return s * 10 + e;
}
function cMoves(st) {
  const hand = st.hands[st.turn], seen = {}, hs = [];
  hand.forEach((x, k) => { if (!seen[x]) { seen[x] = 1; hs.push(k); } });
  const out = []; for (const h of hs) for (let c = 0; c < 9; c++) if (!st.board[c]) out.push({ h, c });
  return out;
}
function cNegamax(st, depth, alpha, beta, R) {
  if (depth === 0 || cFull(st)) return cEval(st, st.turn);
  let best = -Infinity;
  for (const m of cMoves(st)) {
    const v = -cNegamax(cApply(st, m.h, m.c, R), depth - 1, -beta, -alpha, R);
    if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return best;
}
const cShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function cAiChoose(st, lvl, R) {
  const who = st.turn;
  const mv = cShuffle(cMoves(st)).map(m => ({ m, v: cEval(cApply(st, m.h, m.c, R), who) })).sort((a, b) => b.v - a.v);
  const ri = n => Math.floor(Math.random() * n);
  if (lvl === 1) return Math.random() < 0.5 ? mv[ri(mv.length)].m : mv[ri(Math.min(3, mv.length))].m;
  if (lvl === 2) return (Math.random() < 0.22 && mv[1]) ? mv[1].m : mv[0].m;
  const empty = st.board.filter(x => !x).length;
  const depth = lvl === 3 ? 2 : lvl === 4 ? (empty <= 4 ? empty : 2) : (empty <= 6 ? empty : 3);
  if (lvl === 4) {
    const sc = mv.map(({ m }) => ({ m, v: -cNegamax(cApply(st, m.h, m.c, R), depth - 1, -Infinity, Infinity, R) })).sort((a, b) => b.v - a.v);
    return (Math.random() < 0.125 && sc[1]) ? sc[1].m : sc[0].m;
  }
  let best = -Infinity, bm = mv[0].m, alpha = -Infinity;
  for (const { m } of mv) { const v = -cNegamax(cApply(st, m.h, m.c, R), depth - 1, -Infinity, -alpha, R); if (v > best) { best = v; bm = m; } if (v > alpha) alpha = v; }
  return bm;
}
function cGenEls(R) {
  const e = Array(9).fill(null); if (!R.elemental) return e;
  const els = Object.keys(CARD_EL_COLOR), n = 2 + Math.floor(Math.random() * 3);
  cShuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n).forEach(i => e[i] = els[Math.floor(Math.random() * els.length)]);
  return e;
}

// ---- drawing a card
const CARD_RATIO = 1.25;
function cardArt(ctx, c, x, y, w, h) {
  // the card picture: pixel monster, Guardian, or a character's front sprite
  const a = c.art;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (a.spr) {
    // upper body fills the window, like a portrait card
    const small = a.spr === 'pip' || a.spr === 'nell';
    ctx.imageSmoothingEnabled = false;
    SPR.draw(ctx, a.spr, 'front', 'stand', x + w / 2, y + h * (small ? 1.0 : 1.22), 2 * (h * 1.3) / 92, false);
  } else {
    const key = a.mon ? ENEMIES[a.mon].art : GUARDIANS[a.gf].art, im = Art.get(key);
    if (im) {
      const k = Math.min(w / im.width, h / im.height) * (a.gf ? 1.05 : 0.95), iw = im.width * k, ih = im.height * k;
      if (Art.pixel[key]) ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, x + w / 2 - iw / 2, y + h - ih - h * 0.02, iw, ih);
    }
  }
  ctx.restore();
}
function drawCardFace(ctx, id, x, y, w, owner, o = {}) {
  const c = CARDS[id], h = w * CARD_RATIO, r = Math.max(6, w * 0.08);
  ctx.save();
  if (o.flip !== undefined) { ctx.translate(x + w / 2, 0); ctx.scale(Math.max(0.02, Math.abs(o.flip)), 1); ctx.translate(-(x + w / 2), 0); }
  if (o.lift) { ctx.shadowColor = 'rgba(255,220,120,0.9)'; ctx.shadowBlur = 22; }
  else { ctx.shadowColor = 'rgba(20,10,0,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3; }
  const col = owner === 'p' ? [['#5a8ae8', '#2a4aa8']] : owner === 'o' ? [['#e86a5a', '#a8302a']] : [['#d8c49a', '#a88a5a']];
  ctx.fillStyle = lgrad(ctx, 0, y, 0, y + h, [[0, col[0][0]], [1, col[0][1]]]); UI.rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.shadowColor = 'transparent';
  // picture window
  const ix = x + w * 0.07, iy = y + w * 0.07, iw = w * 0.86, ih = h - w * 0.14;
  ctx.fillStyle = rgrad(ctx, ix + iw / 2, iy + ih * 0.45, iw * 0.8, [[0, '#fff6e0'], [1, c.rare ? '#e0c27a' : '#d8c49a']]); UI.rr(ctx, ix, iy, iw, ih, r * 0.7); ctx.fill();
  cardArt(ctx, c, ix, iy + ih * 0.08, iw, ih * 0.9);
  ctx.lineWidth = Math.max(1.5, w * 0.02); ctx.strokeStyle = c.rare ? '#c89a2a' : '#3a2410'; UI.rr(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.stroke();
  // the four numbers, Triple Triad style, top-left
  const fs = Math.max(10, w * 0.165), cx = x + w * 0.23, cy = y + w * 0.27, dx = w * 0.135, dy = w * 0.15;
  const pos = [[cx, cy - dy], [cx + dx, cy], [cx, cy + dy], [cx - dx, cy]];
  ctx.fillStyle = 'rgba(30,18,6,0.5)'; ctx.beginPath(); ctx.arc(cx, cy, w * 0.23, 0, TAU); ctx.fill();
  c.r.forEach((v, i) => UI.text(ctx, rankTxt(v), pos[i][0], pos[i][1], { size: fs, weight: 900, align: 'center', color: '#ffffff', light: true, stroke: '#1a0e04', strokeW: Math.max(2, fs * 0.18), shadowColor: 'transparent' }));
  if (c.el) {
    const gx = x + w * 0.83, gy = y + w * 0.17, s = w * 0.09;
    ctx.beginPath(); ctx.moveTo(gx, gy - s); ctx.lineTo(gx + s * 0.75, gy); ctx.lineTo(gx, gy + s); ctx.lineTo(gx - s * 0.75, gy); ctx.closePath();
    ctx.fillStyle = CARD_EL_COLOR[c.el]; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#1a0e04'; ctx.stroke();
  }
  if (o.name) UI.text(ctx, cardName(id), x + w / 2, y + h - w * 0.1, { size: Math.max(10, w * 0.1), weight: 800, align: 'center', color: '#ffffff', light: true, stroke: '#1a0e04', strokeW: 3, maxW: w * 0.9, shadowColor: 'transparent' });
  ctx.restore();
}
function drawCardBack(ctx, x, y, w, o = {}) {
  const h = w * CARD_RATIO, r = Math.max(6, w * 0.08);
  ctx.save();
  if (o.flip !== undefined) { ctx.translate(x + w / 2, 0); ctx.scale(Math.max(0.02, Math.abs(o.flip)), 1); ctx.translate(-(x + w / 2), 0); }
  ctx.shadowColor = 'rgba(20,10,0,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = lgrad(ctx, 0, y, 0, y + h, [[0, '#3a2a5a'], [1, '#1a1230']]); UI.rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(1.5, w * 0.025); ctx.strokeStyle = '#d8b25a'; UI.rr(ctx, x + w * 0.07, y + w * 0.07, w * 0.86, h - w * 0.14, r * 0.7); ctx.stroke();
  const cx = x + w / 2, cy = y + h / 2, s = w * 0.2;
  ctx.beginPath(); ctx.moveTo(cx, cy - s * 1.4); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s * 1.4); ctx.lineTo(cx - s, cy); ctx.closePath();
  ctx.fillStyle = lgrad(ctx, cx, cy - s, cx, cy + s, [[0, '#e0fbff'], [0.5, '#8fe8ff'], [1, '#9a6ae8']]); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#1a0e04'; ctx.stroke();
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ctx.fillStyle = 'rgba(216,178,90,0.7)'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * s * 1.9, cy + Math.sin(a) * s * 1.9, w * 0.018, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ============================================================
//  DUEL SCENE
// ============================================================
class CardScene {
  constructor(o) {
    this.o = o;                    // { pid, back: ExploreScene }
    this.P = CARD_PLAYERS[o.pid]; this.reg = CARD_REGIONS[this.P.region];
    this.R = {}; this.reg.rules.forEach(k => this.R[k] = true);
    this.sp = SPEAKERS[o.pid] || { name: o.pid, art: 'npc_' + o.pid, color: '#ffffff' };
    this.t = 0; this.fx = []; this.banner = null; this.sel = -1; this.busy = false; this.round = 1;
    this.origP = playerHand(S, this.R); this.origO = npcHand(S, o.pid);
    this.start(this.origP, this.origO);
  }
  start(hp, ho) {
    this.st = { board: Array(9).fill(null), els: cGenEls(this.R), hands: { p: hp.slice(), o: ho.slice() }, turn: Math.random() < 0.5 ? 'p' : 'o' };
    this.anim = Array(9).fill(null); this.result = null; this.sel = -1;
    this.say(this.st.turn === 'p' ? 'You go first!' : `${this.sp.name} goes first.`, 1.4);
    if (this.st.turn === 'o') this.aiSoon(1.5);
  }
  say(text, dur = 1.1, color) { this.banner = { text, t: 0, dur, color }; }
  aiSoon(d) { this.busy = true; setTimeout(() => this.aiMove(), d * 1000); }
  async aiMove() {
    if (this.result) return;
    const m = cAiChoose(this.st, this.P.ai, this.R);
    await this.play(m.h, m.c);
  }
  async play(h, c) {
    this.busy = true;
    const who = this.st.turn, ev = [], id = this.st.hands[who][h];
    this.st = cApply(this.st, h, c, this.R, ev);
    this.anim[c] = { t: 0, drop: true };
    Sound.sfx('step');
    await wait(0.32);
    for (const e of ev) {
      if (e.k !== 'basic') { this.say(e.k === 'same' ? 'Same!' : e.k === 'plus' ? 'Plus!' : 'Combo!', 0.9, '#ffd86a'); Sound.sfx('boost'); await wait(0.45); }
      e.cells.forEach(n => { this.anim[n] = { t: 0, flip: true }; });
      Sound.sfx('cursor');
      await wait(0.42);
    }
    if (cFull(this.st)) { await wait(0.4); return this.end(); }
    this.busy = false; this.sel = -1;
    if (this.st.turn === 'o') this.aiSoon(0.7);
  }
  async end() {
    const sp = cScore(this.st, 'p'), so = cScore(this.st, 'o');
    if (sp === so && this.R.sudden && this.round < 5) {
      this.say('Sudden Death!', 1.4, '#ff8a6a'); await wait(1.5); this.round++;
      const mine = w => this.st.board.filter(c => c && c.owner === w).map(c => c.id).concat(this.st.hands[w]);
      return this.start(mine('p'), mine('o'));
    }
    const win = sp > so ? 'p' : so > sp ? 'o' : null, P = this.P, pid = this.o.pid;
    const stt = S.cardStats[pid] = S.cardStats[pid] || { w: 0, l: 0, d: 0 };
    stt[win === 'p' ? 'w' : win === 'o' ? 'l' : 'd']++;
    this.result = { win, sp, so, pick: null, took: null, prize: null };
    if (win === 'p') { Sound.sfx('levelup'); this.say('You win!', 99, '#ffd86a'); }
    else if (win === 'o') {
      Sound.sfx('cancel'); this.say(`${this.sp.name} wins`, 99, '#ff9a8a');
      // trade: they take one card, never a rare one, and never if you'd drop below 5 cards
      if (this.reg.trade !== 'none' && cardCount(S) > 5) {
        const can = this.origP.filter(id => !CARDS[id].rare && S.cards[id]).sort((a, b) => cardPower(b) - cardPower(a));
        if (can.length) { this.result.took = can[0]; removeCard(S, can[0]); }
      }
    } else { Sound.sfx('select'); this.say('Draw!', 99); }
    saveGame();
    this.busy = false;
  }
  takeCard(id) {
    const r = this.result; if (r.pick) return;
    r.pick = id; addCard(S, id); Sound.sfx('gain');
    const pid = this.o.pid;
    if ((CARD_PLAYERS[pid].rares || []).some(x => x.split(':')[0] === id)) S.cardRares[pid + ':' + id] = true;
    // beat every player of a region once: club prize
    const reg = this.P.region, all = Object.keys(CARD_PLAYERS).filter(k => CARD_PLAYERS[k].region === reg);
    if (!S.cardClub[reg] && all.every(k => (S.cardStats[k] || {}).w > 0)) {
      S.cardClub[reg] = true; const pz = CARD_REGIONS[reg].prize; if (pz) { addCard(S, pz); r.prize = pz; }
    }
    saveGame();
  }
  async leave() {
    if (this.leaving) return; this.leaving = true;
    await fadeOut(0.35);
    const back = this.o.back, r = this.result, P = this.P;
    setScene(back);
    const lines = [[this.o.pid, r.win === 'p' ? P.win : r.win === 'o' ? P.lose : 'A draw! Let\'s play again sometime.']];
    if (r.took) lines.push({ note: `${this.sp.name} took your ${cardName(r.took)} card. Win it back next time!` });
    if (r.prize) lines.push({ note: `You've beaten every Ninefold player in ${this.reg.name}! Club prize: the ${cardName(r.prize)} card!`, sfx: 'chest' });
    back.say(lines);
    await fadeIn(0.35);
  }
  update(dt) {
    this.t += dt;
    for (const a of this.anim) if (a) a.t += dt;
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
  }
  // ---- layout
  cell(i) { const cw = 140, ch = 175, gx = 10, x0 = W / 2 - (cw * 3 + gx * 2) / 2, y0 = 118; return { x: x0 + (i % 3) * (cw + gx), y: y0 + Math.floor(i / 3) * (ch + gx), w: cw, h: ch }; }
  handPos(who, k, n) { const w = 112, step = Math.min(106, 470 / Math.max(1, n - 1)); return { x: who === 'p' ? 56 : W - 56 - w, y: 112 + k * step, w }; }
  draw(ctx) {
    // table: dark felt with a soft light pool
    ctx.fillStyle = lgrad(ctx, 0, 0, 0, H, [[0, '#2a1c14'], [1, '#140c08']]); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.5; drawGlow(ctx, W / 2, H / 2 + 20, 520, '#c89a5a', 0.35); ctx.restore();
    UI.onPaper(() => this.drawTop(ctx));
    // board
    const b0 = this.cell(0), b8 = this.cell(8);
    UI.parchment(ctx, b0.x - 22, b0.y - 22, b8.x + b8.w - b0.x + 44, b8.y + b8.h - b0.y + 44, { r: 18 });
    for (let i = 0; i < 9; i++) {
      const c = this.cell(i), e = this.st.els[i];
      ctx.save(); ctx.fillStyle = 'rgba(110,80,48,0.14)'; UI.rr(ctx, c.x, c.y, c.w, c.h, 10); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(110,80,48,0.35)'; UI.rr(ctx, c.x, c.y, c.w, c.h, 10); ctx.stroke();
      if (e) { ctx.globalAlpha = 0.5 + 0.15 * Math.sin(this.t * 3 + i); drawGlow(ctx, c.x + c.w / 2, c.y + c.h / 2, 60, CARD_EL_COLOR[e], 0.55); ctx.globalAlpha = 1;
        UI.text(ctx, ELEM_NAMES[e], c.x + c.w / 2, c.y + c.h / 2, { size: 16, weight: 800, align: 'center', color: shade(CARD_EL_COLOR[e], -0.45), light: true, shadowColor: 'transparent' }); }
      ctx.restore();
      const bc = this.st.board[i];
      if (bc) {
        const a = this.anim[i]; let flip, dy = 0, owner = bc.owner;
        if (a && a.flip && a.t < 0.36) { const k = a.t / 0.36; flip = Math.cos(k * Math.PI); if (k < 0.5) owner = owner === 'p' ? 'o' : 'p'; }
        if (a && a.drop && a.t < 0.25) dy = -40 * (1 - a.t / 0.25);
        drawCardFace(ctx, bc.id, c.x + 5, c.y + 5 + dy, c.w - 10, owner, { flip });
        if (a && a.drop && a.t < 0.4) { ctx.save(); ctx.globalAlpha = 1 - a.t / 0.4; drawGlow(ctx, c.x + c.w / 2, c.y + c.h / 2, 90, '#fff0c0', 0.6); ctx.restore(); }
      } else if (this.st.turn === 'p' && this.sel >= 0 && !this.busy && !this.result) {
        ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.t * 5); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd86a'; UI.rr(ctx, c.x + 3, c.y + 3, c.w - 6, c.h - 6, 9); ctx.stroke(); ctx.restore();
        if (UI.hit(c.x, c.y, c.w, c.h)) this.play(this.sel, i);
      }
    }
    // hands
    const open = this.R.open;
    ['p', 'o'].forEach(who => {
      const hand = this.st.hands[who];
      hand.forEach((id, k) => {
        const p = this.handPos(who, k, hand.length), sel = who === 'p' && this.sel === k;
        const x = p.x + (sel ? 26 : 0);
        if (who === 'p' || open) drawCardFace(ctx, id, x, p.y, p.w, who, { lift: sel });
        else drawCardBack(ctx, x, p.y, p.w);
        if (who === 'p' && this.st.turn === 'p' && !this.busy && !this.result && UI.hit(p.x, p.y, p.w, Math.min(p.w * CARD_RATIO, k === hand.length - 1 ? 999 : this.handPos(who, k + 1, hand.length).y - p.y))) { this.sel = this.sel === k ? -1 : k; Sound.sfx('cursor'); }
      });
    });
    // turn marker
    if (!this.result) {
      const px = this.st.turn === 'p' ? 112 : W - 112, a = 0.6 + 0.4 * Math.sin(this.t * 5);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.moveTo(px - 12, 96); ctx.lineTo(px + 12, 96); ctx.lineTo(px, 108); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    if (this.banner && !this.result) {
      const b = this.banner, a = Math.min(1, b.t * 6, (b.dur - b.t) * 5);
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      UI.text(ctx, b.text, W / 2, H / 2 + 10, { size: 54, weight: 900, align: 'center', font: SERIF, color: b.color || '#fff4dc', light: true, stroke: '#2a1404', strokeW: 6, shadowColor: 'rgba(0,0,0,0.6)', blur: 10 });
      ctx.restore();
    }
    if (this.result) UI.onPaper(() => this.drawResult(ctx));
    if (!this.result && !this.busy && this.st.turn === 'p' && this.sel < 0)
      UI.text(ctx, 'Pick a card, then a square', W / 2, H - 24, { size: 18, weight: 700, align: 'center', color: '#f4e2c0', light: true, shadowColor: 'rgba(0,0,0,0.8)', blur: 4 });
    if (!this.result && UI.button(ctx, W / 2 + 252, H - 50, 110, 38, 'Rules', { size: 16 })) this.showRules = !this.showRules;
    if (this.showRules && !this.result) UI.onPaper(() => {
      UI.panel(ctx, W / 2 - 330, 150, 660, 70 + this.reg.rules.length * 58);
      UI.text(ctx, `${this.reg.name} rules  ·  Trade: winner takes one card`, W / 2 - 300, 188, { size: 20, weight: 800, color: '#ffe9a0' });
      this.reg.rules.forEach((k, i) => { UI.text(ctx, CARD_RULE_INFO[k][0], W / 2 - 300, 226 + i * 58, { size: 18, weight: 800 }); UI.text(ctx, CARD_RULE_INFO[k][1], W / 2 - 300, 250 + i * 58, { size: 15, color: '#c8d0f0', maxW: 600 }); });
      if (UI.hit(0, 0, W, H)) this.showRules = false;
    });
  }
  drawTop(ctx) {
    const sp = cScore(this.st, 'p'), so = cScore(this.st, 'o');
    // you
    UI.panel(ctx, 24, 14, 300, 70, { r: 14 });
    const kp = Art.portrait(HEROES.kael.art);
    ctx.save(); UI.rr(ctx, 36, 24, 50, 50, 8); ctx.clip(); ctx.fillStyle = '#e8d6ae'; ctx.fillRect(36, 24, 50, 50); ctx.drawImage(kp, 36, 24, 50, 50); ctx.restore();
    UI.text(ctx, 'You', 98, 40, { size: 20, weight: 800, color: '#2a4aa8' });
    UI.text(ctx, `${this.reg.name}`, 98, 64, { size: 13, weight: 700, color: '#c8d0f0' });
    UI.text(ctx, String(sp), 300, 50, { size: 40, weight: 900, align: 'right', color: '#2a4aa8' });
    // them
    UI.panel(ctx, W - 324, 14, 300, 70, { r: 14 });
    const op = Art.portrait(this.sp.art);
    ctx.save(); UI.rr(ctx, W - 86, 24, 50, 50, 8); ctx.clip(); ctx.fillStyle = '#e8d6ae'; ctx.fillRect(W - 86, 24, 50, 50); ctx.drawImage(op, W - 86, 24, 50, 50); ctx.restore();
    UI.text(ctx, this.sp.name, W - 98, 40, { size: 19, weight: 800, align: 'right', color: '#a8302a', maxW: 170 });
    UI.text(ctx, ['', 'Novice', 'Adept', 'Expert', 'Master', 'Legend'][this.P.ai], W - 98, 64, { size: 13, weight: 700, align: 'right', color: '#c8d0f0' });
    UI.text(ctx, String(so), W - 300, 50, { size: 40, weight: 900, color: '#a8302a' });
    // rules in the middle
    UI.panel(ctx, W / 2 - 200, 20, 400, 56, { r: 12 });
    UI.text(ctx, this.reg.rules.map(k => CARD_RULE_INFO[k][0]).join('  ·  ') + (this.round > 1 ? `  ·  Round ${this.round}` : ''), W / 2, 48, { size: 17, weight: 800, align: 'center', maxW: 370 });
  }
  drawResult(ctx) {
    const r = this.result, x = W / 2 - 360, y = 150, w = 720, h = 420;
    ctx.fillStyle = 'rgba(10,5,0,0.55)'; ctx.fillRect(0, 0, W, H);
    UI.panel(ctx, x, y, w, h, { r: 18 });
    UI.text(ctx, r.win === 'p' ? 'You win!' : r.win === 'o' ? `${this.sp.name} wins` : 'Draw!', W / 2, y + 52, { size: 42, weight: 800, align: 'center', font: SERIF, color: r.win === 'p' ? '#8a4a14' : r.win === 'o' ? '#a8302a' : '#5a4228' });
    UI.text(ctx, `${r.sp}  -  ${r.so}`, W / 2, y + 96, { size: 24, weight: 800, align: 'center' });
    if (r.win === 'p' && !r.pick) {
      UI.text(ctx, 'Choose one of their cards to keep:', W / 2, y + 138, { size: 19, weight: 700, align: 'center' });
      const cw = 112, gap = 18, x0 = W / 2 - (cw * 5 + gap * 4) / 2;
      this.origO.forEach((id, k) => {
        const cx = x0 + k * (cw + gap), cy = y + 166;
        drawCardFace(ctx, id, cx, cy, cw, 'o', { name: true, lift: CARDS[id].rare });
        if (CARDS[id].rare) UI.text(ctx, 'Rare!', cx + cw / 2, cy + cw * CARD_RATIO + 16, { size: 15, weight: 900, align: 'center', color: '#a04a18' });
        if (UI.hit(cx, cy, cw, cw * CARD_RATIO)) this.takeCard(id);
      });
      return;
    }
    if (r.pick) {
      drawCardFace(ctx, r.pick, W / 2 - 70, y + 130, 140, 'p', { name: true, lift: true });
      UI.text(ctx, `You got the ${cardName(r.pick)} card!`, W / 2, y + 330, { size: 21, weight: 800, align: 'center' });
      if (r.prize) UI.text(ctx, `Club prize: ${cardName(r.prize)}!`, W / 2, y + 356, { size: 17, weight: 800, align: 'center', color: '#a04a18' });
    } else if (r.took) {
      drawCardFace(ctx, r.took, W / 2 - 70, y + 130, 140, 'o', { name: true });
      UI.text(ctx, `${this.sp.name} took your ${cardName(r.took)} card.`, W / 2, y + 330, { size: 20, weight: 800, align: 'center' });
    } else UI.text(ctx, r.win === 'o' ? 'You keep all your cards this time.' : 'No cards change hands.', W / 2, y + 200, { size: 20, weight: 700, align: 'center' });
    if (UI.button(ctx, W / 2 - 220, y + h - 70, 200, 52, 'Play again', { size: 20 })) {
      this.origP = playerHand(S, this.R); this.origO = npcHand(S, this.o.pid); this.round = 1; this.start(this.origP, this.origO);
    }
    if (UI.button(ctx, W / 2 + 20, y + h - 70, 200, 52, 'Leave', { size: 20, sfx: 'cancel' })) this.leave();
  }
}
// start a duel from the field
async function startCardDuel(back, pid) {
  if (cardCount(S) < 5) { back.say([{ note: 'You need at least 5 cards to play Ninefold.' }]); return; }
  back.locked = true; Sound.sfx('encounter');
  await fadeOut(0.35);
  setScene(new CardScene({ pid, back }));
  back.locked = false;
  await fadeIn(0.35);
}
