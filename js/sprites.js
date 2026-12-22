'use strict';
// ============================================================
//  SPRITES: hand-made pixel-art characters (HD-2D style)
//  heads are hand-drawn grids, bodies are drawn pixel by pixel
//  from a skeleton so every pose and walk frame stays on-model
// ============================================================
const SPR = (() => {
  const FW = 56, FH = 64, OX = 4, OY = 8;           // frame size; pose space is shifted by OX/OY (feet at y=60)
  // ---------- colour ramps (hue-shifted, like hand pixel art) ----------
  const hex2hsl = h => {
    const n = parseInt(h.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let hh = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
    return [hh, s, l];
  };
  const hsl2hex = (h, s, l) => {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
  };
  const toward = (h, t, a) => { let d = ((t - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), a); };
  const RAMPS = {};
  // [highlight, base, shade, dark]
  const ramp = base => RAMPS[base] || (RAMPS[base] = (() => {
    const [h, s, l] = hex2hsl(base);
    return [hsl2hex(toward(h, 55, 10), s + 0.04, l + (1 - l) * 0.38), base, hsl2hex(toward(h, 250, 14), s + 0.03, l * 0.74), hsl2hex(toward(h, 255, 24), s, l * 0.5)];
  })());
  const mixHexs = (a, b, t) => { const p = x => [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)]; const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const INK = '#1a1020';
  const outlineOf = r => mixHexs(r[3], INK, 0.55);
  const rimOf = r => mixHexs(r[2], INK, 0.3);

  // ---------- pixel layers ----------
  class Layer {
    constructor() { this.d = new Array(FW * FH).fill(null); }
    put(x, y, px) { x = Math.round(x) + OX; y = Math.round(y) + OY; if (x < 0 || y < 0 || x >= FW || y >= FH) return; this.d[y * FW + x] = px; }
    at(x, y) { return (x < 0 || y < 0 || x >= FW || y >= FH) ? null : this.d[y * FW + x]; }
  }
  // a part: pixels of one material, auto-shaded from the top-left
  function part(r, opt = {}) {
    const L = new Layer(), tone = opt.tone == null ? 1 : opt.tone;
    const P = (x, y, t = tone) => L.put(x, y, { r, t });
    return {
      L, r, opt,
      px: P,
      rect(x, y, w, h, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + i, y + j, t); },
      poly(pts, t) {
        let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
        for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
          const xs = []; const yc = y + 0.5;
          for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
          xs.sort((p, q) => p - q);
          for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) P(x, y, t);
        }
      },
      line(x0, y0, x1, y1, w = 1, t) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2, o0 = -Math.floor((w - 1) / 2);
        for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) P(x + o0 + a, y + o0 + b, t); }
      },
      ell(cx, cy, rx, ry, t) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35); if (dx * dx + dy * dy <= 1) P(x, y, t); } },
    };
  }
  // shade a part: dark on the lower-right edge, light on the upper-left edge
  function shadeLayer(L, band) {
    const d = L.d, has = (x, y) => { const v = (x < 0 || y < 0 || x >= FW || y >= FH) ? null : d[y * FW + x]; return v && !v.fixed; };
    const out = d.map(v => v && !v.fixed && v.t === 1 ? { ...v } : v);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const v = d[y * FW + x]; if (!v || v.fixed || v.t !== 1) continue;
      if (!has(x + 1, y) || !has(x, y + 1) || (band > 1 && (!has(x + 2, y) || !has(x, y + 2)))) out[y * FW + x].t = 2;
      else if (!has(x - 1, y) || !has(x, y - 1)) out[y * FW + x].t = 0;
    }
    L.d = out;
  }
  // composite a layer onto the frame with a selective outline (lighter on lit edges)
  function comp(F, L, outline = true) {
    const d = L.d;
    for (let i = 0; i < d.length; i++) { const v = d[i]; if (v) F[i] = v.fixed ? v.c : v.r[v.t]; }
    if (!outline) return;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      if (d[y * FW + x]) continue;
      let best = null, lit = true;
      const chk = (nx, ny, isLit) => { if (nx < 0 || ny < 0 || nx >= FW || ny >= FH) return; const v = d[ny * FW + nx]; if (v && v.r) { if (!best || !isLit) { best = v; lit = lit && isLit; } } };
      chk(x + 1, y, true); chk(x, y + 1, true); chk(x - 1, y, false); chk(x, y - 1, false);
      if (best) F[y * FW + x] = lit ? rimOf(best.r) : outlineOf(best.r);
    }
  }

  // ---------- heads: face templates + hand-drawn hair ----------
  const FACE = {
    front: [
      '................', '................', '................',
      '....ssssssss....', '...ssssssssss...', '..ssssssssssss..', '..ssssssssssss..', '..ssssssssssss..',
      '..sseesssseesS..', '.ssslisssslisSS.', '.sssiissssiisSS.', '..srssssSsssrS..',
      '...sssssssssS...', '....sssmmssS....', '.....sssssS.....', '......ssSS......'],
    side: [
      '................', '................', '................',
      '....ssssssss....', '...sssssssssS...', '..ssssssssssSS..', '..ssssssssssSS..', '..sssssssssSSS..',
      '..seesssssssSS..', '.sslissssSssSS..', '.ssiissssSSsS...', 'ssrssssssSSS....',
      '.ssssssssSS.....', '..mssssssS......', '...ssssSS.......', '....sSSS........'],
    back: [
      '................', '................', '................',
      '....SSSSSSSS....', '...SSSSSSSSSS...', '..SSSSSSSSSSSS..', '..SSSSSSSSSSSS..', '..SSSSSSSSSSSS..',
      '..SSSSSSSSSSSS..', '.SSSSSSSSSSSSSS.', '.SSSSSSSSSSSSSS.', '..SSSSSSSSSSSS..',
      '...SSSSSSSSSS...', '....SSSSSSSS....', '.....SSSSSS.....', '......SSSS......'],
  };
  // overlay rows start 2 rows above the face template; '.' shows the face, 'x' erases
  const HAIR = {
    kael: {
      front: [
        '......H....H....', '....dHH...HHd...', '...dhHHhd.Hhhd..', '..dhhHHhhhHhhhd.', '.dhhHHhhhhhhhhhd',
        '.dhhhhhhhhhhhhhd', 'dhhHhhhhhhhhHhhd', 'dhhhhdhhhhhdhhhd', 'dhhhd.dhhhd.dhhd', 'dhhd...dhd...dhd',
        'dhd.....d.....dd', 'dd............dd', 'dd............d.', '.d............d.'],
      side: [
        '........H...H...', '......dHH.dHHd..', '....dhhHhhhHhhd.', '...dhHhhhhhhhhhd', '..dhHHhhhhhhhhhd',
        '.dhhHhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', '.dhhdhhhhhhhhhhd', '..dd.dhhhhhhhhhd', '...d..dhhhhhhhd.',
        '......dhhdhhhhd.', '.......dd.dhhd..', '..........dhd...', '...........d....'],
      back: [
        '......H....H....', '....dHH...HHd...', '...dhHHhd.Hhhd..', '..dhhHHhhhHhhhd.', '.dhhHHhhhhHhhhhd',
        '.dhhhHhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhdhhhhhhdhhhd',
        'dhhdhhhdhhhhdhhd', '.dhdhhdhhdhhhdd.', '.ddhhdhhhhdhhdd.', '..dddhdhhdhddd..', '...ddddddddd....'],
    },
    lyra: {
      front: [
        '................', '.....dhhhhd.....', '...dhHHhhhhhd...', '..dhHHhhhhhhhd..', '.dhHHhhhhhhhhhd.',
        '.dhHhhhhhhhhhhd.', 'dhhhhhhhdhhhhhhd', 'dhhhhhhd.dhhhhhd', 'dhhhhhd...dhhAhd', 'dhhhhd.....dhahd',
        'dhhd.........dhd', 'dhd...........hd', 'dhd...........hd', 'dhd...........hd', 'dhd...........hd', '.hd...........d.'],
      behind: [
        '', '', '', '', '', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd',
        'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd',
        'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd',
        'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', '.dhhhhhhhhhhhhd.', '..dhdhhhhhhdhd..', '...d.dhhhhd.d...'],
      side: [
        '................', '......dhhhhd....', '....dhHHhhhhhd..', '...dhHHhhhhhhhd.', '..dhHhhhhhhhhhhd',
        '.dhhhhhhhhhhhhhd', '.dhhhhhhhhhhhhhd', 'dhhhdhhhhhhhhhhd', '.dd..dhhhhhhhAhd', '.....dhhhhhhhahd',
        '......dhhhhhhhhd', '......dhdhhhhhhd', '.......d.dhhhhhd', '..........dhhhhd', '..........dhhhhd', '..........dhhhd.', '...........dhhd.'],
      sideBehind: [
        '', '', '', '', '', '', '', '', '', '', '', '', '', '',
        '........dhhhhhhd', '........dhhhhhhd', '.........dhhhhhd', '.........dhhhhhd', '.........dhhhhhd', '.........dhhhhhd',
        '.........dhhhhhd', '.........dhhhhhd', '..........dhhhhd', '..........dhhhhd', '..........dhhhhd', '..........dhhhd.', '...........dhhd.', '...........dhd..', '............d...'],
      back: [
        '................', '.....dhhhhd.....', '...dhHHhhhhhd...', '..dhHHhhhhhhhd..', '.dhHHhhhhhhhhhd.',
        '.dhHhhhhhhhhhhd.', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhAhd', 'dhhhhhhhhhhhhahd', 'dhhhhhhhhhhhhhhd',
        'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd',
        'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhdhhhhhhhdhhhd',
        'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhdhhhhdhhhhd', 'dhhhhhhhhhhhhhhd', '.dhhhhhhhhhhhhd.', '..dhdhhhhhhdhd..', '...d.dhhhhd.d...'],
    },
    bram: {
      front: [
        '......dHd.......', '.....dHhhd......', '......aAa.......', '....ddddhdddd...', '...dhhhhhhhhd...',
        '..dhhhhhhhhhhd..', '..dhhhhhhhhhhd..', '..d..........d..', '................', '..DDD.....DDD...',
        '................', '................', '................', '..B..........B..', '..BB........BB..',
        '...BBBBmmBBBB...', '....BBBBBBBb....', '.....bBBBBb.....'],
      side: [
        '........dHd.....', '.......dHhhd....', '........aAa.....', '....ddddhhddd...', '...dhhhhhhhhhd..',
        '..dhhhhhhhhhhhd.', '..dhhhhhhhhhhhd.', '...........ddd..', '................', '..DDD...........',
        '................', '................', '................', '.B......B.......', 'BBBBBBBBB.......',
        '.mBBBBBBb.......', '..BBBBBb........', '...bBBb.........'],
      back: [
        '......dHd.......', '.....dHhhd......', '......aAa.......', '....ddddddd.....', '...dhhhhhhhhd...',
        '..dhhhhhhhhhhd..', '..dhhhhhhhhhhd..', '..dhhhhhhhhhhd..', '..dhhhhhhhhhhd..', '...dhhhhhhhhd...'],
    },
    elder: {
      front: [
        '................', '......qaaq......', '....qaAAaaaq....', '...qaAAaaaaaq...', '..qaAaaaaaaaaq..',
        '.qaaHHhhhhHHaaq.', '.qaahd....dhaaq.', '.qaad......daaq.', '.qaa........aaq.', '.qa..........aq.',
        '.qa.eee..eee.aq.', '.qa.kkk..kkk.aq.', '.qa.kkk..kkk.aq.', '.qaB........Baq.', '.qaBBB....BBBaq.',
        '.qBBBBBmmBBBBBq.', 'qqBBBBBBBBBBBBqq', 'qaBBBBBBBBBBBBaq', 'qa.BBBBBBBBBB.aq', '....BBBBBBBB....', '.....bBBBBb.....', '......bBBb......'],
      side: [
        '................', '.......qaaq.....', '.....qaAAaaaq...', '....qaAAaaaaaq..', '...qaAaaaaaaaaq.',
        '..qaHhhhaaaaaaq.', '..qhd...daaaaaq.', '...d.....daaaaq.', '.........daaaaq.', '..........aaaaq.',
        '..eee.....aaaaq.', '..kkk.....aaaaq.', '..kkk......aaaq.', '.B........aaaq..', 'BBB......aaaaq..',
        '.mBBBBBB.aaaaaq.', '.BBBBBBB.qaaaaq.', '..BBBBBB..qaaq..', '..BBBBB.........', '...BBBb.........', '...bBb..........'],
      back: [
        '................', '......qaaq......', '....qaAAaaaq....', '...qaAAaaaaaq...', '..qaAaaaaaaaaq..',
        '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.',
        '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.',
        '.qqaaaaaaaaaaqq.', 'qqaaaaaaaaaaaaqq', 'qaaaaaaaaaaaaaaq'],
    },
    pip: {
      front: [
        '.....H....H.....', '...dhHhddhHhd...', '..dhHHhhhhHHhd..', '.dhhhhhhhhhhhhd.', '.dvccvvccvvccvd.',
        '.cAaAqcvvcAaAqc.', '.cqaaqcvvcqaaqc.', '.dccccdhhdccccd.', 'dhhhdhhdhhdhhhhd', 'dhhd.dd.dd.dhhhd', 'dhd..........dhd',
        '.d............d.', '................', '................', '................'],
      side: [
        '.......H...H....', '.....dhHhdhHhd..', '....dhHHhhhhHhd.', '...dhhhhhhhhhhhd', '..dvCvvhhhhhhhhd',
        '..vcCcvhhhhhhhhd', '..dvvvdhhhhhhhhd', '.dhhdhhhhhhhhhhd', 'dhd..dhhhhhhhhd.', '......dhhdhhhhd.',
        '.......dd.dhhd..', '..........dhd...', '...........d....'],
      back: [
        '.....H....H.....', '...dhHhddhHhd...', '..dhHHhhhhHHhd..', '.dhhhhhhhhhhhhd.', '.dcvvvvvvvvvvcd.',
        '.dhhhhhhhhhhhhd.', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhhhhhhhhhhhhhd', 'dhhdhhhhhhhdhhhd',
        '.dhhhdhhhdhhhdd.', '..ddhhhdhhhhdd..', '...dddddddddd...'],
    },
    hilda: {
      front: [
        '................', '......qaaq......', '....qaAAaaaq....', '...qaAaaaaaaq...', '..qaAaaaaaaaaq..',
        '..qaaaaaaaaaaq..', '.dhqqqqqqqqqqhd.', '.dhhhhdhhdhhhhd.', '.dhd.dd..dd.dhd.', '.dd..........dd.',
        '..d..........d..', '................', '................', '................'],
      side: [
        '................', '.......qaaq.....', '.....qaAAaaaq...', '....qaAaaaaaaq..', '...qaAaaaaaaaaq.',
        '...qaaaaaaaaaaq.', '..dqqqqqqqqqqqqa', '.dhhhdhhhhhhhhqa', '..dd.dhhhhhhhhd.', '......dhhhhhhhd.',
        '......dhhdhhhd..', '.......dd.dhd...', '..........dd....'],
      back: [
        '................', '......qaaq......', '....qaAAaaaq....', '...qaAaaaaaaq...', '..qaAaaaaaaaaq..',
        '..qaaaaaaaaaaq..', '.dqqqqqqqqqqqqd.', '.dhhhhhaahhhhhd.', '.dhhhhhaahhhhhd.', '.dhhhhaqqahhhhd.',
        '.dhhhhqaaqhhhhd.', '..dhhhhhhhhhhd..', '...ddhhhhhhdd...', '.....dddddd.....'],
    },
    tobin: {
      front: [
        '.......cC.......', '.....qacCaq.....', '...qaAAAaaaaq...', '..qaAAaaaaaaaq..', '..qaaaaaaaaaaq..',
        '.qqqqqqqqqqqqqq.', 'qaaaaaaaaaaaaaaq', '.dhd........dhd.', '.dd..........dd.', '..DDD....DDD....',
        '................', '................', '................', '..B..........B..', '..BBB......BBB..',
        '...BBBBmmBBBB...', '...BBBBBBBBBB...', '....bBBBBBBb....', '.....bBBBBb.....'],
      side: [
        '........cC......', '......qacCaq....', '....qaAAAaaaaq..', '...qaAAaaaaaaaq.', '...qaaaaaaaaaaq.',
        '..qqqqqqqqqqqqq.', 'qaaaaaaaaaaaaaaq', '.......dhhhhhd..', '........dhhhd...', '..DDD.....dd....',
        '................', '................', '................', '.B.......B......', 'BBBB....BB......',
        '.mBBBBBBB.......', '.BBBBBBBb.......', '..bBBBBb........', '...bBBb.........'],
      back: [
        '................', '.....qaaaaq.....', '...qaAAAaaaaq...', '..qaAAaaaaaaaq..', '..qaaaaaaaaaaq..',
        '.qqqqqqqqqqqqqq.', 'qaaaaaaaaaaaaaaq', '.dhhhhhhhhhhhhd.', '.dhhhhhhhhhhhhd.', '..dhhhhhhhhhhd..',
        '...dhhhhhhhhd...', '....dddddddd....'],
    },
    mira: {
      front: [
        '................', '......qaaq......', '....qaAAaaaq....', '...qaAaaaaaaq...', '..qaAaaaaaaaaq..',
        '.qaaaaaaaaaaaaq.', '.qaahhhhhhhhaaq.', '.qahHhhhhhhhhaq.', '.qahhd....dhhaq.', '.qad........daq.',
        '.qa..........aq.', '.qa..........aq.', 'qa.c........c.aq', 'qa.C........C.aq', 'qaa..........aaq', '.qaa........aaq.'],
      side: [
        '................', '.......qaaq.....', '.....qaAAaaaq...', '....qaAaaaaaaq..', '...qaAaaaaaaaaq.',
        '..qaaaaaaaaaaaq.', '..qahhhhhaaaaaq.', '..ahHhhhhhaaaaq.', '..hhd...daaaaaq.', '...d.....daaaaq.',
        '..........aaaaq.', '..........aaaaq.', '.........caaaaq.', '.........Caaaaq.', '.........aaaaaq.', '........aaaaaq..', '........qaaaq...'],
      back: [
        '................', '......qaaq......', '....qaAAaaaq....', '...qaAaaaaaaq...', '..qaAaaaaaaaaq..',
        '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.',
        '.qaaaaaaaaaaaaq.', '.qaaaaaaaaaaaaq.', 'qaaaaaaaaaaaaaaq', 'qaaaaaaaaaaaaaaq', 'qaaaaaaaaaaaaaaq', '.qaaaaaaaaaaaaq.', '..qaaaaaaaaaaq..'],
    },
  };

  // ---------- the cast ----------
  const CAST = {
    kael: { build: 'normal', skin: '#f0c4a0', hair: '#c4cce4', iris: '#3c86e8', top: '#2c4fa8', sleeve: '#2c4fa8', glove: '#3a3446', pants: '#3e3f56', boots: '#5a3a26', belt: '#6a4226', buckle: '#f0c858', plate: '#aab6cc', pauldron: '#aab6cc', tabard: '#24438f', trim: '#e8ebf4', cape: ['#e9ecf4', '#2c4fa8'], weapon: 'sword', blade: '#8fe0ff' },
    lyra: { build: 'slim', skin: '#f6d2b6', hair: '#f2dc9a', iris: '#8a4ce0', acc: '#f0c850', top: '#f2eff7', sleeve: '#f2eff7', cuff: '#7a4cc8', robe: '#f2eff7', robeTrim: '#7a4cc8', capelet: '#7a4cc8', capeTrim: '#f0c850', sash: '#5a3aa8', boots: '#5a3aa8', emblem: '#f0c850', weapon: 'staff', staffGem: '#c9a2ff' },
    bram: { build: 'big', skin: '#a8693f', hair: '#2c2428', beard: '#2c2428', iris: '#8a5a2a', acc: '#e8742e', top: '#e8742e', sleeve: null, wraps: '#ece4d2', glove: '#c99a3a', pants: '#6b5a48', boots: '#5a3a26', sash: '#3c6a3a', vneck: true, weapon: 'fists' },
    elder: { build: 'normal', skin: '#e8c2a0', hair: '#eeeeea', beard: '#f2f2ee', iris: '#4a6a8a', acc: '#7a5a3a', robe: '#3f6e4e', top: '#3f6e4e', sleeve: '#3f6e4e', robeTrim: '#d8b25a', sash: '#d8b25a', boots: '#4a3424', weapon: 'elderstaff', staffGem: '#7af0b0' },
    pip: { build: 'child', skin: '#f5cfae', hair: '#e07a34', iris: '#3a8a4a', acc: '#8fd8ff', acc2: '#5a3a26', top: '#3a7ad0', sleeve: '#3a7ad0', pants: '#7a5434', boots: '#5a3a26', scarf: '#f2c23a', belt: '#5a3a26', weapon: null },
    hilda: { build: 'normal', skin: '#e2ac86', hair: '#2e2434', iris: '#5a8a3a', acc: '#d8443a', top: '#efe2c8', sleeve: '#efe2c8', rolled: true, pants: '#44394a', boots: '#2e2424', apron: '#6e4628', belt: '#3a2a20', weapon: 'hammer' },
    tobin: { build: 'normal', skin: '#dcae8c', hair: '#c8c8c8', beard: '#cfcfcf', iris: '#3a6a8a', acc: '#d8a83a', acc2: '#fff2a0', top: '#6a5236', sleeve: '#6a5236', overalls: '#4a6a9a', pants: '#4a6a9a', boots: '#3a2a20', belt: '#3a2a20', weapon: 'pickaxe' },
    // chapter 2: heads reuse another character's hand-drawn hair grid with new colours
    rourke: { head: 'tobin', build: 'big', skin: '#d8a882', hair: '#6a5a4a', beard: '#8a7a6a', iris: '#2a5a8a', acc: '#2a3a6a', acc2: '#f0c850', top: '#2a3a6a', sleeve: '#2a3a6a', pants: '#3a3a48', boots: '#2a1a14', belt: '#5a3a26', buckle: '#f0c858', weapon: null },
    nell: { head: 'lyra', build: 'child', skin: '#f4d0b0', hair: '#d8603a', iris: '#3a8a6a', acc: '#f0e070', top: '#f2e8d8', sleeve: '#f2e8d8', robe: '#3a7ac0', robeTrim: '#f2e8d8', skirt: true, boots: '#5a3a26', weapon: null },
    gwen: { head: 'mira', build: 'normal', skin: '#f0c4a0', hair: '#8a4a2a', iris: '#6a4a2a', acc: '#f2ece0', acc2: '#d84a4a', top: '#c84a4a', sleeve: '#c84a4a', robe: '#6a3a2a', skirt: true, apron: '#f2ece0', belt: '#f2ece0', boots: '#3a2a20', weapon: null },
    dorran: { head: 'hilda', build: 'normal', skin: '#c88a5e', hair: '#4a3020', iris: '#3a5a6a', acc: '#3a6ab0', top: '#d8c8a0', sleeve: '#d8c8a0', rolled: true, pants: '#3a4a6a', boots: '#2a2a2a', belt: '#5a3a26', weapon: null },
    hooded: { head: 'mira', build: 'slim', skin: '#b8a0b8', hair: '#1a1020', iris: '#ff40e0', acc: '#2e1a40', acc2: '#d060ff', top: '#2e1a40', sleeve: '#2e1a40', robe: '#24142e', robeTrim: '#b040f0', sash: '#b040f0', boots: '#140c18', weapon: null },
    mira: { build: 'slim', skin: '#d89a70', hair: '#3a2230', iris: '#7a3a6a', acc: '#2a9a9a', acc2: '#f0c040', top: '#d84a8a', sleeve: '#d84a8a', robe: '#5a2a5a', robeTrim: '#f0b43a', sash: '#f0b43a', boots: '#3a2a20', weapon: null, skirt: true },
  };
  const BUILD = {
    normal: { sw: 6, ww: 5, hw: 3, arm: 3, leg: 4, torsoY: 1, legY: 1, headDy: 0 },
    slim: { sw: 5, ww: 4, hw: 2.5, arm: 3, leg: 3, torsoY: 1, legY: 1, headDy: 0 },
    big: { sw: 8, ww: 7, hw: 4, arm: 4, leg: 5, torsoY: 1.15, legY: 1.05, headDy: 0 },
    child: { sw: 5, ww: 4, hw: 2.5, arm: 3, leg: 3, torsoY: 0.72, legY: 0.62, headDy: 0 },
  };

  // ---------- poses (pose space: feet on y=52, centre x=24) ----------
  // front/back: L/R are screen left/right. side (facing left): N near arm/leg, F far.
  const P = (o) => o;
  const POSES = {
    front: {
      stand: P({ n: [24, 23], h: [24, 34], aL: [[16, 29], [16, 34]], aR: [[32, 29], [32, 34]], lL: [[21, 43], [21, 51]], lR: [[27, 43], [27, 51]] }),
      walk1: P({ n: [24, 23], h: [24, 34], aL: [[17, 29], [17, 33]], aR: [[32, 29], [31, 35]], lL: [[21, 42], [21, 49]], lR: [[27, 43], [27, 51]] }),
      walk2: P({ n: [24, 23], h: [24, 34], aL: [[16, 29], [17, 35]], aR: [[31, 29], [31, 33]], lL: [[21, 43], [21, 51]], lR: [[27, 42], [27, 49]] }),
    },
    side: {
      stand: P({ n: [24, 23], h: [24, 34], aN: [[23, 29], [23, 34]], aF: [[26, 29], [26, 33]], lN: [[23, 43], [23, 51]], lF: [[26, 43], [26, 51]] }),
      walk1: P({ n: [24, 23], h: [24, 34], aN: [[25, 29], [27, 33]], aF: [[23, 29], [20, 32]], lN: [[21, 43], [18, 51]], lF: [[27, 43], [29, 50]] }),
      walk2: P({ n: [24, 23], h: [24, 34], aN: [[22, 29], [19, 32]], aF: [[27, 29], [29, 33]], lN: [[27, 43], [29, 50]], lF: [[21, 43], [18, 51]] }),
    },
    battle: {
      idle: P({ n: [23, 23], h: [24, 34], aN: [[21, 29], [18, 32]], aF: [[27, 29], [27, 33]], lN: [[20, 43], [18, 51]], lF: [[28, 43], [30, 51]], w: 205 }),
      idle2: P({ n: [23, 24], h: [24, 34], aN: [[21, 30], [18, 33]], aF: [[27, 30], [27, 34]], lN: [[20, 43], [18, 51]], lF: [[28, 43], [30, 51]], w: 207 }),
      ready: P({ n: [21, 25], h: [24, 36], aN: [[19, 30], [16, 31]], aF: [[25, 31], [24, 34]], lN: [[18, 44], [16, 51]], lF: [[29, 44], [31, 51]], w: 215 }),
      run1: P({ n: [22, 24], h: [24, 34], aN: [[24, 29], [27, 32]], aF: [[22, 29], [19, 31]], lN: [[20, 43], [16, 50]], lF: [[28, 43], [31, 49]], w: 160 }),
      run2: P({ n: [22, 24], h: [24, 34], aN: [[21, 29], [18, 31]], aF: [[26, 29], [28, 32]], lN: [[28, 43], [31, 49]], lF: [[20, 43], [16, 50]], w: 200 }),
      attack1: P({ n: [26, 23], h: [25, 34], aN: [[28, 21], [30, 17]], aF: [[28, 28], [29, 32]], lN: [[20, 43], [18, 51]], lF: [[29, 43], [31, 51]], w: 300 }),
      attack2: P({ n: [19, 26], h: [23, 36], aN: [[16, 29], [12, 31]], aF: [[24, 31], [27, 34]], lN: [[17, 44], [14, 51]], lF: [[28, 45], [33, 51]], w: 165 }),
      cast: P({ n: [23, 23], h: [24, 34], aN: [[19, 25], [15, 22]], aF: [[21, 25], [17, 21]], lN: [[20, 43], [18, 51]], lF: [[28, 43], [30, 51]], w: 250 }),
      item: P({ n: [24, 23], h: [24, 34], aN: [[21, 19], [21, 14]], aF: [[27, 29], [27, 33]], lN: [[21, 43], [20, 51]], lF: [[27, 43], [28, 51]], w: 120 }),
      hurt: P({ n: [28, 24], h: [25, 35], aN: [[29, 29], [32, 31]], aF: [[30, 28], [33, 27]], lN: [[21, 43], [20, 51]], lF: [[28, 43], [31, 51]], w: 330 }),
      weak: P({ n: [21, 31], h: [25, 41], aN: [[19, 36], [18, 41]], aF: [[25, 37], [24, 41]], lN: [[19, 44], [19, 51]], lF: [[27, 50], [33, 51]], w: 95 }),
      victory: P({ n: [24, 23], h: [24, 34], aN: [[22, 17], [22, 11]], aF: [[28, 29], [27, 33]], lN: [[21, 43], [20, 51]], lF: [[27, 43], [28, 51]], w: 270 }),
    },
  };

  // weapons that are not held like a sword use their own angles
  const WANG = { staff: { idle: 255, idle2: 257, ready: 245, run1: 250, run2: 255, attack1: 300, attack2: 205, cast: 232, item: 268, hurt: 300, weak: 266, victory: 270 } };
  // build transform: scale widths from the centre line and heights from the feet
  function fit(pose, B) {
    const hipY0 = 34, feet = 52, hipY = feet - (feet - hipY0) * B.legY;
    const ty = y => y >= hipY0 ? feet - (feet - y) * B.legY : hipY - (hipY0 - y) * B.torsoY;
    const sx = B === BUILD.big ? 1.25 : B === BUILD.child ? 0.85 : 1;
    const tx = x => 24 + (x - 24) * sx;
    const T = p => [tx(p[0]), ty(p[1])];
    const o = {};
    for (const k in pose) o[k] = k === 'w' ? pose[k] : Array.isArray(pose[k][0]) ? pose[k].map(T) : T(pose[k]);
    // limbs keep the build's hip/shoulder spacing
    return o;
  }

  // ---------- body painting ----------
  function stamp(F, grid, x0, y0, pal, flip, under) {
    const L = new Layer();
    grid.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.' || ch === ' ') continue; const c = pal[ch]; if (!c) continue; const xi = flip ? 15 - i : i; L.put(x0 + xi, y0 + j, c === 'x' ? 'x' : { fixed: true, c: c.c, r: c.r }); } });
    return L;
  }
  function headPal(C) {
    const s = ramp(C.skin), h = ramp(C.hair), a = ramp(C.acc || '#888888'), c2 = ramp(C.acc2 || C.acc || '#888888'), b = ramp(C.beard || C.hair), irr = ramp(C.iris);
    const f = (c, r) => ({ c, r });
    return {
      s: f(s[1], s), S: f(s[2], s), z: f(s[3], s), k: f(s[1], s), K: f(s[2], s), r: f(mixHexs(s[1], '#ff7a8a', 0.35), s), m: f(mixHexs(s[3], '#a0404a', 0.5), s),
      e: f('#24182a', s), i: f(irr[1], irr), l: f('#ffffff', s),
      H: f(h[0], h), h: f(h[1], h), d: f(h[2], h), D: f(h[3], h),
      A: f(a[0], a), a: f(a[1], a), q: f(a[2], a), C: f(c2[0], c2), c: f(c2[1], c2), v: f(c2[2], c2),
      B: f(b[1], b), b: f(b[2], b),
    };
  }
  function headLayer(C, id, view, nx, ny) {
    const pal = headPal(C), L = new Layer(), face = FACE[view === 'back' ? 'back' : view === 'front' ? 'front' : 'side'];
    const hid = C.head || id, hair = HAIR[hid] && HAIR[hid][view === 'back' ? 'back' : view === 'front' ? 'front' : 'side'] || [];
    const x0 = Math.round(nx) - (view === 'side' ? 7 : 8), yF = Math.round(ny) - 16, yH = yF - 2;
    face.forEach((row, j) => { for (let i = 0; i < 16; i++) { const ch = row[i]; if (ch === '.') continue; const p = pal[ch]; L.put(x0 + i, yF + j, { fixed: true, c: p.c, r: p.r }); } });
    hair.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; if (ch === 'x') { L.put(x0 + i, yH + j, null); continue; } const p = pal[ch]; if (p) L.put(x0 + i, yH + j, { fixed: true, c: p.c, r: p.r }); } });
    return L;
  }
  function behindLayer(C, id, view, nx, ny) {
    const key = view === 'side' ? 'sideBehind' : view === 'front' ? 'behind' : null;
    const hid = C.head || id, g = key && HAIR[hid] && HAIR[hid][key]; if (!g) return null;
    const pal = headPal(C), L = new Layer(), x0 = Math.round(nx) - (view === 'side' ? 7 : 8), yH = Math.round(ny) - 18;
    g.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; const p = pal[ch]; if (p) L.put(x0 + i, yH + j, { fixed: true, c: p.c, r: p.r }); } });
    return L;
  }

  function weaponParts(C, kind, hand, ang, view) {
    const out = [], a = ang * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), [hx, hy] = hand;
    const at = d => [hx + dx * d, hy + dy * d];
    if (kind === 'sword') {
      const bl = part(ramp(C.blade)), gd = part(ramp('#e8c058')), gp = part(ramp('#4a3228'));
      const p0 = at(2.5), p1 = at(17);
      bl.line(p0[0], p0[1], p1[0], p1[1], 2);
      // bright edge
      const e0 = at(4), e1 = at(15); bl.line(e0[0] - dy * 0.6, e0[1] + dx * 0.6, e1[0] - dy * 0.6, e1[1] + dx * 0.6, 1, 0);
      const g0 = at(2); gd.line(g0[0] - dy * 2.5, g0[1] + dx * 2.5, g0[0] + dy * 2.5, g0[1] - dx * 2.5, 1);
      const q0 = at(-2.5); gp.line(hx, hy, q0[0], q0[1], 1); const pm = at(-3.5); gd.px(pm[0], pm[1]);
      out.push(gp, bl, gd);
    } else if (kind === 'staff' || kind === 'elderstaff') {
      const wd = part(ramp(kind === 'staff' ? '#8a5a34' : '#7a5032')), top = at(17), bot = at(-12);
      wd.line(bot[0], bot[1], top[0], top[1], 1);
      out.push(wd);
      if (kind === 'staff') {
        const gold = part(ramp(C.acc)), gem = part(ramp(C.staffGem));
        const c = at(19); gold.ell(c[0], c[1], 3, 3); const cut = part(ramp(C.acc)); // crescent: carve the inside
        gold.L.d = gold.L.d.map((v, i) => { const x = i % FW - OX, y = Math.floor(i / FW) - OY; return v && Math.hypot(x - c[0] + 1.2, y - c[1] + 0.6) < 2.6 ? null : v; });
        gem.px(c[0] - 1, c[1]); gem.px(c[0] - 1, c[1] - 1, 0); gem.px(c[0] - 2, c[1]); gem.px(c[0], c[1]); gem.px(c[0] - 1, c[1] + 1, 2);
        out.push(gold, gem);
      } else {
        const gem = part(ramp(C.staffGem)), c = at(17); wd.line(c[0], c[1], c[0] + 2, c[1] - 2, 1); gem.ell(c[0] + 1, c[1] - 3, 1.2, 1.5); out.push(gem);
      }
    } else if (kind === 'hammer') {
      const wd = part(ramp('#7a5032')), hd = part(ramp('#8a8f9e')), e = at(9);
      wd.line(hx, hy, e[0], e[1], 1); hd.rect(e[0] - 2, e[1] - 1, 5, 3); out.push(wd, hd);
    } else if (kind === 'pickaxe') {
      const wd = part(ramp('#7a5032')), hd = part(ramp('#9aa0ae')), e = at(11), b = at(-3);
      wd.line(b[0], b[1], e[0], e[1], 1); hd.line(e[0] - dy * 4 - dx, e[1] + dx * 4 - dy, e[0] + dy * 4 - dx, e[1] - dx * 4 - dy, 1); out.push(wd, hd);
    }
    return out;
  }

  function render(id, view, poseName, opts = {}) {
    const C = CAST[id], B = BUILD[C.build];
    const raw = view === 'battle' ? POSES.battle[poseName] : POSES[view === 'back' ? 'front' : view][poseName];
    const q = fit(raw, B);
    const F = new Array(FW * FH).fill(null);
    const sideish = view === 'side' || view === 'battle';
    const n = q.n, h = q.h, sw = B.sw, ww = B.ww, hw = B.hw;
    const R = k => ramp(C[k]);
    const layers = [];
    const add = (p, band = 1, outline = true) => { if (!p) return; if (p.L) { shadeLayer(p.L, band); layers.push([p.L, outline]); } else layers.push([p, outline]); };
    const darker = r => [r[1], r[2], r[3], mixHexs(r[3], INK, 0.4)];
    const legRamp = C.pants ? R('pants') : R('robe'), bootR = R('boots');
    const isRobe = !!C.robe;
    const weapon = view === 'battle' ? C.weapon : (C.weapon === 'sword' ? 'sheath' : C.weapon);

    const drawLeg = (hip, knee, foot, far, facing) => {
      const r = far ? darker(legRamp) : legRamp, br = far ? darker(bootR) : bootR;
      const p = part(r); p.line(hip[0], hip[1], knee[0], knee[1], B.leg); p.line(knee[0], knee[1], foot[0], foot[1] - 2, B.leg);
      const b = part(br);
      const wdt = Math.max(3, B.leg);
      if (facing === 'front') b.rect(Math.round(foot[0] - wdt / 2), Math.round(foot[1] - 3), wdt, 4);
      else { b.rect(Math.round(foot[0] - wdt / 2) - 1, Math.round(foot[1] - 3), wdt + 1, 4); b.rect(Math.round(foot[0] - wdt / 2) - 2, Math.round(foot[1] - 1), 2, 2); }
      return [p, b];
    };
    const drawArm = (sh, el, hand, far) => {
      const sl = C.sleeve ? R('sleeve') : ramp(C.skin), r = far ? darker(sl) : sl;
      const p = part(r); p.line(sh[0], sh[1], el[0], el[1], B.arm);
      const fore = part(far ? darker(C.sleeve && !C.rolled ? sl : ramp(C.skin)) : (C.sleeve && !C.rolled ? sl : ramp(C.skin)));
      fore.line(el[0], el[1], hand[0], hand[1], B.arm);
      const out = [p, fore];
      if (C.wraps) { const w = part(far ? darker(R('wraps')) : R('wraps')); const m = [(el[0] + hand[0]) / 2, (el[1] + hand[1]) / 2]; w.line(m[0], m[1], hand[0], hand[1], B.arm); out.push(w); }
      if (C.cuff) { const c = part(far ? darker(R('cuff')) : R('cuff')); c.line(hand[0] + (el[0] - hand[0]) * 0.3, hand[1] + (el[1] - hand[1]) * 0.3, hand[0] + (el[0] - hand[0]) * 0.15, hand[1] + (el[1] - hand[1]) * 0.15, B.arm + 1); out.push(c); }
      const hr = C.glove ? R('glove') : ramp(C.skin), hd = part(far ? darker(hr) : hr);
      const hs = C.weapon === 'fists' ? 3 : 2; hd.rect(Math.round(hand[0] - hs / 2), Math.round(hand[1] - hs / 2), hs, hs + (hs === 3 ? 0 : 1));
      out.push(hd);
      return out;
    };

    if (!sideish) {
      // ---------- front / back ----------
      const back = view === 'back';
      const shL = [n[0] - sw, n[1] + 2], shR = [n[0] + sw, n[1] + 2], hpL = [h[0] - hw, h[1] + 1], hpR = [h[0] + hw, h[1] + 1];
      if (C.cape && !back) { const cp = part(darker(ramp(C.cape[1]))); cp.poly([[shL[0] - 1, shL[1]], [shR[0] + 1, shR[1]], [shR[0] + 3, 43], [shL[0] - 3, 43]]); add(cp, 1); }
      const bh = behindLayer(C, id, 'front', n[0], n[1]); if (bh && !back) layers.push([bh, true]);
      if (weapon === 'sheath' && !back) { const s = part(ramp('#4a3a44')); s.line(shL[0] + 1, shL[1] - 4, shL[0] - 2, shL[1] - 7, 2); add(s); }
      for (const [L, k, f] of [[q.lL, hpL, 0], [q.lR, hpR, 0]]) drawLeg(k, L[0], L[1], false, 'front').forEach(p => add(p));
      if (isRobe) { const rb = part(R('robe')); const sway = poseName === 'walk1' ? -1 : poseName === 'walk2' ? 1 : 0; rb.poly([[h[0] - ww - 1, h[1] - 1], [h[0] + ww + 1, h[1] - 1], [h[0] + ww + 4 + sway, C.skirt ? 47 : 49], [h[0] - ww - 4 + sway, C.skirt ? 47 : 49]]); add(rb, 2); if (C.robeTrim) { const t = part(R('robeTrim')); t.rect(h[0] - ww - 4 + sway, C.skirt ? 46 : 48, ww * 2 + 9, 1); if (!back) t.rect(h[0] - 1, h[1] + 1, 2, 13); add(t, 1, false); } }
      const to = part(R('top')); to.poly([[shL[0], shL[1] - 1], [shR[0] + 1, shR[1] - 1], [h[0] + ww + 1, h[1] + 1], [h[0] - ww, h[1] + 1]]); add(to, 2);
      // details on the torso
      if (C.vneck && !back) { const v = part(ramp(C.skin)); v.poly([[n[0] - 2, n[1] + 1], [n[0] + 3, n[1] + 1], [n[0] + 0.5, n[1] + 7]]); add(v, 1, false); }
      if (C.overalls) { const o = part(R('overalls')); o.rect(n[0] - 3, n[1] + 5, 7, h[1] - n[1] - 3); o.rect(n[0] - 3, n[1] + 1, 1, 5); o.rect(n[0] + 3, n[1] + 1, 1, 5); add(o, 1, false); }
      if (C.plate && !back) { const pl = part(R('plate')); pl.poly([[n[0] - sw + 1, n[1] + 2], [n[0] + sw, n[1] + 2], [n[0] + sw - 1, n[1] + 8], [n[0] + 0.5, n[1] + 10], [n[0] - sw + 2, n[1] + 8]]); add(pl, 1); }
      if (C.apron && !back) { const ap = part(R('apron')); ap.poly([[n[0] - 3, n[1] + 3], [n[0] + 4, n[1] + 3], [h[0] + 5, h[1] + 9], [h[0] - 4, h[1] + 9]]); add(ap, 1); }
      if (C.emblem && !back) { const e = part(R('emblem')); e.px(n[0], n[1] + 5); e.px(n[0] - 1, n[1] + 5); e.px(n[0], n[1] + 4, 0); e.px(n[0], n[1] + 6, 2); add(e, 1, false); }
      if (C.sash || C.belt) { const s = part(C.sash ? R('sash') : R('belt')); s.rect(h[0] - ww - 1, h[1] - 1, ww * 2 + 3, 2); if (C.sash && C.build === 'big') { s.rect(h[0] + ww - 2, h[1] + 1, 2, 5); } add(s, 1); if (C.buckle && !back) { const bk = part(R('buckle')); bk.rect(h[0], h[1] - 1, 2, 2); add(bk, 1, false); } }
      if (C.tabard) { const tb = part(R('tabard')); tb.rect(h[0] - 3, h[1] + 1, 7, 9); add(tb, 1); const tt = part(R('trim')); tt.rect(h[0] - 3, h[1] + 9, 7, 1); tt.rect(h[0] - 3, h[1] + 1, 1, 8); tt.rect(h[0] + 3, h[1] + 1, 1, 8); add(tt, 1, false); }
      if (C.scarf) { const sc = part(R('scarf')); sc.rect(n[0] - 4, n[1], 9, 3); sc.rect(n[0] + 2, n[1] + 2, 2, 5); add(sc, 1); }
      // arms
      const shAL = [shL[0] + 1, shL[1]], shAR = [shR[0], shR[1]];
      drawArm(shAL, q.aL[0], q.aL[1], false).forEach(p => add(p));
      drawArm(shAR, q.aR[0], q.aR[1], false).forEach(p => add(p));
      if (C.capelet) { const cl = part(R('capelet')); cl.poly([[n[0] - sw - 2, n[1] + 6], [n[0] - sw + 1, n[1] + 1], [n[0] + sw, n[1] + 1], [n[0] + sw + 3, n[1] + 6]]); add(cl, 1); const ct = part(R('capeTrim')); ct.rect(n[0] - sw - 2, n[1] + 6, sw * 2 + 6, 1); add(ct, 1, false); }
      if (C.pauldron) { const pd = part(R('pauldron')); const s = back ? shL : shR; pd.ell(s[0] + (back ? -0.5 : 0.5), s[1] + 0.5, 2.6, 2); add(pd, 1); }
      if (back && C.cape) { const cp = part(ramp(C.cape[0])); cp.poly([[shL[0] - 1, shL[1] - 1], [shR[0] + 1, shR[1] - 1], [shR[0] + 3, 44], [shL[0] - 3, 44]]); for (const fx of [-3, 2]) cp.line(n[0] + fx, n[1] + 7, n[0] + fx + (fx < 0 ? -1 : 1), 43, 1, 2); cp.rect(shL[0] - 3, 43, sw * 2 + 7, 1, 2); add(cp, 2); const ln = part(ramp(C.cape[1])); ln.rect(shL[0] - 2, 44, sw * 2 + 5, 1); add(ln, 1, false); }
      if (back && weapon === 'sheath') { const s = part(ramp('#4a3a44')); s.line(shR[0] - 1, shR[1] - 5, shL[0] + 2, h[1] + 2, 2); add(s); const g = part(ramp('#e8c058')); g.line(shR[0] - 3, shR[1] - 5, shR[0] + 1, shR[1] - 3, 1); add(g); }
      layers.push([headLayer(C, id, back ? 'back' : 'front', n[0], n[1] + B.headDy), true]);
      // held tools
      if (weapon && weapon !== 'sheath' && weapon !== 'fists' && !back) weaponParts(C, weapon, q.aR[1], weapon === 'pickaxe' ? 300 : 272, view).forEach(p => add(p));
      if (weapon && weapon !== 'sheath' && weapon !== 'fists' && back) weaponParts(C, weapon, q.aL[1], weapon === 'pickaxe' ? 240 : 268, view).forEach(p => layers.unshift([(shadeLayer(p.L, 1), p.L), true]));
    } else {
      // ---------- side (facing left) ----------
      const shN = [n[0] - 0.5, n[1] + 2], shF = [n[0] + 1.5, n[1] + 2], hpN = [h[0] - 1, h[1] + 1], hpF = [h[0] + 1, h[1] + 1];
      const lean = n[0] - h[0];
      const holding = view === 'battle' && weapon && weapon !== 'fists' && q.w != null;
      // far arm, far leg
      drawArm(shF, q.aF[0], q.aF[1], true).forEach(p => add(p));
      drawLeg(hpF, q.lF[0], q.lF[1], true, 'side').forEach(p => add(p));
      if (C.cape) { const cp = part(ramp(C.cape[1])); const fl = poseName.startsWith('walk') || poseName.startsWith('run') || poseName === 'attack2' ? 4 : 1; cp.poly([[n[0] + 1, n[1] + 1], [n[0] + 5, n[1] + 2], [h[0] + 6 + fl, 46], [h[0] + 1, 46]]); add(cp, 1); }
      const bh = behindLayer(C, id, 'side', n[0], n[1]); if (bh) layers.push([bh, true]);
      if (weapon === 'sheath') { const s = part(ramp('#4a3a44')); s.line(n[0] + 5, n[1] - 1, h[0] + 6, h[1] + 4, 2); add(s); }
      if (isRobe) { /* robe covers both legs */ }
      else drawLeg(hpN, q.lN[0], q.lN[1], false, 'side').forEach(p => add(p));
      if (isRobe) {
        const rb = part(R('robe')), fw = q.lN[1][0], bw = q.lF[1][0], lo = Math.min(fw, bw), hi = Math.max(fw, bw), hem = C.skirt ? 47 : 49;
        const ft = drawLeg(hpN, q.lN[0], q.lN[1], false, 'side'); add(ft[1]);
        rb.poly([[h[0] - 4, h[1] - 1], [h[0] + 4, h[1] - 1], [Math.max(hi, h[0] + 3) + 3, hem], [Math.min(lo, h[0] - 3) - 3, hem]]); add(rb, 2);
        if (C.robeTrim) { const t = part(R('robeTrim')); t.rect(Math.min(lo, h[0] - 3) - 3, hem - 1, Math.max(hi, h[0] + 3) - Math.min(lo, h[0] - 3) + 6, 1); add(t, 1, false); }
      }
      const to = part(R('top'));
      const tw = C.build === 'big' ? 6 : C.build === 'child' ? 4 : 4.5;
      to.poly([[n[0] - tw + 0.5, n[1] + 1], [n[0] + tw, n[1] + 1], [h[0] + tw - 0.5, h[1] + 1], [h[0] - tw + 1, h[1] + 1]]); add(to, 2);
      if (C.vneck) { const v = part(ramp(C.skin)); v.poly([[n[0] - tw + 0.5, n[1] + 1], [n[0] - 1, n[1] + 1], [n[0] - tw + 1.5, n[1] + 6]]); add(v, 1, false); }
      if (C.overalls) { const o = part(R('overalls')); o.rect(n[0] - tw + 1, n[1] + 5, tw * 2 - 1, h[1] - n[1] - 3); o.rect(n[0], n[1] + 1, 1, 5); add(o, 1, false); }
      if (C.plate) { const pl = part(R('plate')); pl.poly([[n[0] - tw, n[1] + 2], [n[0] + 2, n[1] + 2], [n[0] + 1, n[1] + 9], [n[0] - tw + 1, n[1] + 8]]); add(pl, 1); }
      if (C.apron) { const ap = part(R('apron')); ap.poly([[n[0] - tw, n[1] + 3], [n[0] - tw + 3, n[1] + 3], [h[0] - tw + 3, h[1] + 9], [h[0] - tw - 1, h[1] + 9]]); add(ap, 1); }
      if (C.emblem) { const e = part(R('emblem')); e.px(n[0] - tw + 1, n[1] + 5); add(e, 1, false); }
      if (C.sash || C.belt) { const s = part(C.sash ? R('sash') : R('belt')); s.rect(h[0] - tw, h[1] - 1, tw * 2 + 1, 2); if (C.sash && C.build === 'big') s.rect(h[0] + tw - 2, h[1] + 1, 2, 6); add(s, 1); if (C.buckle) { const bk = part(R('buckle')); bk.rect(h[0] - tw, h[1] - 1, 2, 2); add(bk, 1, false); } }
      if (C.tabard) { const tb = part(R('tabard')); tb.poly([[h[0] - tw, h[1] + 1], [h[0] - tw + 4, h[1] + 1], [q.lN[0][0] + 1, h[1] + 10], [q.lN[0][0] - 3, h[1] + 10]]); add(tb, 1); }
      if (C.scarf) { const sc = part(R('scarf')); sc.rect(n[0] - 3, n[1], 7, 3); sc.rect(n[0] + 3, n[1] + 1, 4, 2); add(sc, 1); }
      if (C.capelet) { const cl = part(R('capelet')); cl.poly([[n[0] - tw - 1, n[1] + 6], [n[0] - tw + 1, n[1] + 1], [n[0] + tw, n[1] + 1], [n[0] + tw + 2, n[1] + 6]]); add(cl, 1); const ct = part(R('capeTrim')); ct.rect(n[0] - tw - 1, n[1] + 6, tw * 2 + 4, 1); add(ct, 1, false); }
      layers.push([headLayer(C, id, 'side', n[0] + 0.5, n[1] + B.headDy), true]);
      // near arm + weapon (the weapon goes behind the hand)
      const arm = drawArm(shN, q.aN[0], q.aN[1], false);
      if (C.pauldron) { const pd = part(R('pauldron')); pd.ell(shN[0] + 0.5, shN[1] + 0.5, 2.6, 2); arm.push(pd); }
      if (holding) { const ang = (WANG[weapon] && WANG[weapon][poseName]) || q.w; weaponParts(C, weapon, q.aN[1], ang, view).forEach(p => add(p)); }
      else if (view !== 'battle' && weapon && weapon !== 'sheath' && weapon !== 'fists') weaponParts(C, weapon, q.aN[1], weapon === 'pickaxe' ? 290 : 262, view).forEach(p => add(p));
      arm.forEach(p => add(p));
    }
    for (const [L, o] of layers) comp(F, L, o);
    // to canvas
    const c = document.createElement('canvas'); c.width = FW; c.height = FH;
    const x = c.getContext('2d'), im = x.createImageData(FW, FH);
    for (let i = 0; i < F.length; i++) { const v = F[i]; if (!v) continue; const n2 = parseInt(v.slice(1), 16); im.data[i * 4] = n2 >> 16 & 255; im.data[i * 4 + 1] = n2 >> 8 & 255; im.data[i * 4 + 2] = n2 & 255; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    return c;
  }
  // KO: the hurt frame laid on its back
  function koFrame(id) {
    // lying on the back, head away from the enemy
    const src = get(id, 'battle', 'hurt'), c = document.createElement('canvas'); c.width = FW; c.height = FH;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.translate(OX + 24, OY + 46); x.rotate(Math.PI / 2); x.drawImage(src, -(OX + 26), -(OY + 29));
    return c;
  }
  // ---------- high-resolution sprites made from Gemini sheets (assets/spr/<id>_<pose>.png) ----------
  const HI = {}, HICACHE = {};
  const HI_POSES = { hero: ['front', 'back', 'side', 'walk', 'idle', 'attack', 'cast', 'victory', 'kneel'], npc: ['front', 'back', 'side', 'walk'] };
  async function loadHi(loadImage) {
    await Promise.all(Object.keys(CAST).map(async id => {
      const list = ['kael', 'lyra', 'bram'].includes(id) ? HI_POSES.hero : HI_POSES.npc;
      const first = await loadImage(`assets/spr/${id}_front.png`); if (!first) return;
      const set = { front: first };
      await Promise.all(list.slice(1).map(async p => { const im = await loadImage(`assets/spr/${id}_${p}.png`); if (im) set[p] = im; }));
      if (set.back && set.side) HI[id] = set;
    }));
  }
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  // lift one leg (front/back views): squash the lower half of one side so the foot rises
  function shuffle(im, side) {
    const w = im.width, h = im.height, hip = Math.round(h * 0.66), [c, x] = cnv(w, h);
    x.drawImage(im, 0, 0);
    const half = Math.floor(w / 2), sx = side === 'L' ? 0 : half, sw = side === 'L' ? half : w - half, lift = Math.max(2, Math.round(h * 0.025));
    x.clearRect(sx, hip, sw, h - hip);
    x.drawImage(im, sx, hip, sw, h - hip, sx, hip, sw, h - hip - lift);
    return c;
  }
  // breathe: the upper body sinks one pixel
  function breathe(im) {
    const w = im.width, h = im.height, cut = Math.round(h * 0.6), [c, x] = cnv(w, h);
    x.drawImage(im, 0, cut, w, h - cut, 0, cut, w, h - cut);
    x.drawImage(im, 0, 0, w, cut, 0, 1, w, cut);
    return c;
  }
  function bob(im, dy) { const [c, x] = cnv(im.width, im.height + Math.abs(dy)); x.drawImage(im, 0, dy < 0 ? 0 : dy); return c; }
  function lying(im) { const [c, x] = cnv(im.height, im.width); x.translate(im.height, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0); return c; }
  function hiFrame(id, view, pose) {
    const k = id + view + pose; if (HICACHE[k]) return HICACHE[k];
    const H = HI[id], pick = (...names) => { for (const n of names) if (H[n]) return H[n]; return H.front; };
    let f;
    if (view === 'front' || view === 'back') { const b = H[view === 'front' ? 'front' : 'back']; f = pose === 'walk1' ? shuffle(b, 'L') : pose === 'walk2' ? shuffle(b, 'R') : b; }
    else if (view === 'side') f = pose === 'walk1' ? pick('walk', 'side') : pose === 'walk2' ? bob(pick('walk', 'side'), -1) : H.side;
    else f = ({
      idle: () => pick('idle', 'side'), idle2: () => breathe(pick('idle', 'side')), ready: () => pick('idle', 'side'),
      run1: () => pick('walk', 'side'), run2: () => H.side, attack1: () => pick('idle', 'side'), attack2: () => pick('attack', 'idle'),
      cast: () => pick('cast', 'idle'), item: () => pick('cast', 'idle'), hurt: () => pick('idle', 'side'), weak: () => pick('kneel', 'idle'),
      victory: () => pick('victory', 'idle'), ko: () => lying(H.side),
    }[pose] || (() => pick('idle', 'side')))();
    return (HICACHE[k] = f);
  }
  function hiWhite(f) { if (f._w) return f._w; const [c, x] = cnv(f.width, f.height); x.drawImage(f, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return (f._w = c); }
  function hiDraw(ctx, f, x, y, s, flip, alpha) {
    const dpr = (typeof G !== 'undefined' && G.dpr) || 1;
    ctx.save(); ctx.imageSmoothingEnabled = Math.abs(s * dpr - Math.round(s * dpr)) > 0.01; ctx.globalAlpha *= alpha;
    ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(f, -f.width * s / 2, -f.height * s, f.width * s, f.height * s);
    ctx.restore();
  }
  const CACHE = {};
  function get(id, view, pose) {
    const k = id + '|' + view + '|' + pose;
    if (!CACHE[k]) CACHE[k] = pose === 'ko' ? koFrame(id) : render(id, view, pose);
    return CACHE[k];
  }
  // draw a sprite with its feet at (x, y); scale should be an integer (or x1.5 on high-DPI)
  function draw(ctx, id, view, pose, x, y, scale, flip, alpha = 1) {
    if (HI[id]) return hiDraw(ctx, hiFrame(id, view, pose), x, y, scale / 2, flip, alpha);
    const c = get(id, view, pose);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= alpha;
    ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(c, -(OX + 24) * scale, -(OY + 52) * scale, FW * scale, FH * scale);
    ctx.restore();
  }
  // which frame to show while walking in a direction (face: 'down'|'up'|'left'|'right')
  function walkFrame(t) { const k = Math.floor(t * 8) % 4; return k === 1 ? 'walk1' : k === 3 ? 'walk2' : 'stand'; }
  // big pixel portrait (fallback for dialogue when no Gemini portrait exists)
  function portrait(id) {
    const k = id + '|portrait'; if (CACHE[k]) return CACHE[k];
    if (HI[id]) {
      const f = HI[id].front, L = Math.round(f.height * (id === 'pip' ? 0.5 : 0.42)), [c, x] = cnv(220, 220);
      x.drawImage(f, Math.round((f.width - L) / 2), 0, L, L, 0, 0, 220, 220);
      return (CACHE[k] = c);
    }
    const src = get(id, 'front', 'stand'), s = 10, c = document.createElement('canvas'); c.width = 22 * s; c.height = 22 * s;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const top = id === 'pip' ? 9 : 4;
    x.drawImage(src, OX + 24 - 11, OY + top, 22, 22, 0, 0, 22 * s, 22 * s);
    return (CACHE[k] = c);
  }
  // white copy of a frame, for hit flashes and target highlights
  function white(id, view, pose) {
    const k = id + '|' + view + '|' + pose + '|w'; if (CACHE[k]) return CACHE[k];
    const src = get(id, view, pose), c = document.createElement('canvas'); c.width = FW; c.height = FH;
    const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, FW, FH);
    return (CACHE[k] = c);
  }
  function drawWhite(ctx, id, view, pose, x, y, scale, alpha) {
    if (HI[id]) return hiDraw(ctx, hiWhite(hiFrame(id, view, pose)), x, y, scale / 2, false, alpha);
    const c = white(id, view, pose);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y));
    ctx.drawImage(c, -(OX + 24) * scale, -(OY + 52) * scale, FW * scale, FH * scale); ctx.restore();
  }
  return { get, draw, drawWhite, walkFrame, portrait, loadHi, hasHi: id => !!HI[id], CAST, has: id => !!CAST[id], FW, FH, OX, OY };
})();
const ART_TO_SPRITE = { hero_kael: 'kael', hero_lyra: 'lyra', hero_bram: 'bram', npc_elder: 'elder', npc_pip: 'pip', npc_hilda: 'hilda', npc_tobin: 'tobin', npc_mira: 'mira',
  npc_rourke: 'rourke', npc_nell: 'nell', npc_gwen: 'gwen', npc_dorran: 'dorran', npc_hooded: 'hooded' };
