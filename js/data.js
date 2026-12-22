'use strict';
// ============================================================
//  DATA: heroes, magic, guardians, items, monsters, places, story
// ============================================================
const STATS = ['hp', 'str', 'vit', 'mag', 'spr', 'spd'];
const STAT_NAMES = { hp: 'HP', str: 'Strength', vit: 'Vitality', mag: 'Magic', spr: 'Spirit', spd: 'Speed' };
// elemental junctions: Elem-Atk gives attacks an element, Elem-Def shrinks damage from one
const ESLOTS = ['eatk', 'edef'];
const ESLOT_NAMES = { eatk: 'Elem-Atk', edef: 'Elem-Def' };
const ELEM_NAMES = { flame: 'Fire', frost: 'Ice', spark: 'Thunder', aqua: 'Water' };

const SPELLS = {
  flame: { name: 'Flame', elem: 'flame', power: 32, target: 'enemy', color: '#ff8a3a', link: { hp: 4, str: 0.22, vit: 0.05, mag: 0.26, spr: 0.08, spd: 0.04 } },
  frost: { name: 'Frost', elem: 'frost', power: 32, target: 'enemy', color: '#8fe8ff', link: { hp: 3, str: 0.12, vit: 0.16, mag: 0.2, spr: 0.18, spd: 0.05 } },
  spark: { name: 'Spark', elem: 'spark', power: 34, target: 'enemy', color: '#ffe85a', link: { hp: 3, str: 0.18, vit: 0.06, mag: 0.22, spr: 0.06, spd: 0.16 } },
  aqua: { name: 'Aqua', elem: 'aqua', power: 36, target: 'enemy', color: '#4ab8ff', link: { hp: 4, str: 0.1, vit: 0.2, mag: 0.22, spr: 0.2, spd: 0.06 } },
  heal: { name: 'Heal', elem: 'heal', power: 70, target: 'ally', color: '#8affb0', link: { hp: 10, str: 0.04, vit: 0.18, mag: 0.14, spr: 0.22, spd: 0.03 } },
};

const GUARDIANS = {
  pyra: { name: 'Pyra', title: 'Fox of Embers', elem: 'flame', power: 85, color: '#ff8a3a', art: 'guardian_pyra', slots: ['hp', 'str', 'mag', 'eatk'], charge: 3.2 },
  glacia: { name: 'Glacia', title: 'Owl of the Frozen Star', elem: 'frost', power: 85, color: '#8fe8ff', art: 'guardian_glacia', slots: ['hp', 'vit', 'spr', 'edef'], charge: 3.2 },
  voltan: { name: 'Voltan', title: 'Stag of Storms', elem: 'spark', power: 110, color: '#ffe85a', art: 'guardian_voltan', slots: ['str', 'spd', 'mag', 'eatk'], charge: 3.6 },
  marina: { name: 'Marina', title: 'Serpent of the Tides', elem: 'aqua', power: 125, color: '#4ab8ff', art: 'guardian_marina', slots: ['hp', 'vit', 'spr', 'mag', 'edef'], charge: 3.6 },
};

const ITEMS = {
  potion: { name: 'Potion', desc: 'Restores 250 HP to one friend.', heal: 250, target: 'ally' },
  hipotion: { name: 'Hi-Potion', desc: 'Restores 700 HP to one friend.', heal: 700, target: 'ally' },
  feather: { name: 'Revive Feather', desc: 'Brings a fallen friend back with some HP.', revive: 0.35, target: 'dead' },
  tonic: { name: 'Clear Tonic', desc: 'Restores 300 HP to the whole party.', healAll: 300, target: 'party' },
  megatonic: { name: 'Sea Tonic', desc: 'Restores 800 HP to the whole party.', healAll: 800, target: 'party' },
};

const HEROES = {
  kael: { name: 'Kael', art: 'hero_kael', role: 'Swordsman', color: '#7aa6ff', base: { hp: 520, str: 15, vit: 11, mag: 9, spr: 8, spd: 13 }, grow: { hp: 46, str: 1.5, vit: 1, mag: 0.8, spr: 0.8, spd: 0.6 }, limit: 'bladerush', limitName: 'Blade Rush', limitHelp: 'Tap when the light hits the gold zone!' },
  lyra: { name: 'Lyra', art: 'hero_lyra', role: 'Starcaller', color: '#c9a2ff', base: { hp: 420, str: 9, vit: 8, mag: 15, spr: 13, spd: 14 }, grow: { hp: 36, str: 0.7, vit: 0.7, mag: 1.6, spr: 1.2, spd: 0.7 }, limit: 'starfall', limitName: 'Starfall', limitHelp: 'Tap the falling stars!' },
  bram: { name: 'Bram', art: 'hero_bram', role: 'Brawler', color: '#ffb36a', base: { hp: 640, str: 17, vit: 14, mag: 6, spr: 7, spd: 9 }, grow: { hp: 62, str: 1.6, vit: 1.3, mag: 0.5, spr: 0.6, spd: 0.5 }, limit: 'quake', limitName: 'Quake Fist', limitHelp: 'Tap as fast as you can!' },
};

const ENEMIES = {
  mossblob: { name: 'Mossblob', art: 'enemy_mossblob', lv: 3, hp: 150, str: 13, vit: 5, mag: 6, spr: 4, spd: 8, gil: 12, exp: 22, ap: 3, height: 130, weak: { flame: 2 }, resist: { frost: 0.5 }, draws: ['heal', 'flame'], moves: [['tackle', 1]], drop: { potion: 0.25 }, color: '#7fd65a' },
  gloombat: { name: 'Gloom Bat', art: 'enemy_gloombat', lv: 4, hp: 120, str: 15, vit: 4, mag: 8, spr: 5, spd: 17, gil: 15, exp: 24, ap: 3, height: 120, float: true, weak: { spark: 2 }, draws: ['spark'], moves: [['bite', 3], ['screech', 1]], drop: { potion: 0.15 }, color: '#a47aff' },
  frostimp: { name: 'Frost Imp', art: 'enemy_frostimp', lv: 5, hp: 190, str: 12, vit: 7, mag: 16, spr: 10, spd: 12, gil: 22, exp: 30, ap: 4, height: 175, weak: { flame: 2 }, absorb: ['frost'], draws: ['frost', 'heal'], moves: [['claw', 2], ['frostbite', 2]], drop: { tonic: 0.12 }, color: '#8fe8ff' },
  shardbeetle: { name: 'Shard Beetle', art: 'enemy_shardbeetle', lv: 6, hp: 270, str: 19, vit: 14, mag: 5, spr: 6, spd: 7, gil: 30, exp: 38, ap: 5, height: 125, weak: { spark: 2 }, draws: ['spark', 'frost'], moves: [['ram', 3], ['shardspray', 1]], drop: { hipotion: 0.12 }, color: '#b48aff' },
  tidecrab: { name: 'Tide Crab', art: 'enemy_tidecrab', lv: 10, hp: 430, str: 27, vit: 22, mag: 8, spr: 10, spd: 9, gil: 40, exp: 56, ap: 6, height: 150, weak: { spark: 2 }, resist: { frost: 0.5 }, draws: ['aqua', 'frost'], moves: [['pinch', 3], ['bubble', 1]], drop: { potion: 0.2, hipotion: 0.06 } },
  seawisp: { name: 'Sea Wisp', art: 'enemy_seawisp', lv: 10, hp: 320, str: 15, vit: 10, mag: 26, spr: 18, spd: 18, gil: 38, exp: 52, ap: 6, height: 150, float: true, weak: { flame: 2 }, absorb: ['aqua'], draws: ['aqua', 'heal'], moves: [['wisplight', 2], ['bubble', 2]], drop: { tonic: 0.06 } },
  barnacle: { name: 'Barnacle Brute', art: 'enemy_barnacle', lv: 12, hp: 640, str: 33, vit: 26, mag: 6, spr: 8, spd: 7, gil: 56, exp: 72, ap: 8, height: 220, weak: { frost: 2 }, resist: { aqua: 0.5 }, draws: ['frost', 'aqua'], moves: [['crush', 3], ['barnaclerain', 1]], drop: { hipotion: 0.12 } },
  sireneel: { name: 'Siren Eel', art: 'enemy_sireneel', lv: 13, hp: 540, str: 22, vit: 14, mag: 30, spr: 20, spd: 16, gil: 62, exp: 80, ap: 8, height: 240, weak: { spark: 2 }, absorb: ['aqua'], draws: ['aqua', 'spark', 'heal'], moves: [['tidalhymn', 2], ['eelbite', 2], ['brine', 1]], drop: { tonic: 0.1, feather: 0.05 } },
  warden: { name: 'Drowned Warden', art: 'boss_warden', boss: true, lv: 16, hp: 6600, str: 41, vit: 20, mag: 38, spr: 18, spd: 14, gil: 600, exp: 1100, ap: 50, height: 430, weak: { spark: 2 }, resist: { frost: 0.5 }, absorb: ['aqua'], draws: ['aqua', 'heal', '@marina'], moves: [['tidecrush', 3], ['maelstrom', 2], ['abyssdrain', 1]], color: '#3ad8ff', enrage: { move: 'deluge', text: 'The Warden calls the deep sea!' } },
  colossus: { name: 'Hollow Colossus', art: 'boss_colossus', boss: true, lv: 10, hp: 3000, str: 27, vit: 14, mag: 25, spr: 12, spd: 13, gil: 300, exp: 420, ap: 30, height: 430, weak: { spark: 2 }, resist: { frost: 0.5 }, draws: ['spark', 'heal', '@voltan'], moves: [['slam', 3], ['crystalrain', 2], ['drain', 1]], color: '#ff5ae0' },
};

const MOVES = {
  pinch: { name: 'Iron Pinch', kind: 'phys', mult: 1.1 },
  bubble: { name: 'Bubble Burst', kind: 'mag', power: 26, elem: 'aqua', fx: 'frost', color: '#4ab8ff' },
  wisplight: { name: 'Wisp Light', kind: 'mag', power: 30, fx: 'drain', drain: true, color: '#9af0ff' },
  brine: { name: 'Brine Wave', kind: 'mag', power: 34, elem: 'aqua', all: true, fx: 'wave', color: '#4ab8ff' },
  crush: { name: 'Barnacle Crush', kind: 'phys', mult: 1.3 },
  barnaclerain: { name: 'Shell Spray', kind: 'mag', power: 26, all: true, fx: 'shards', color: '#d8c8a0' },
  tidalhymn: { name: 'Tidal Hymn', kind: 'mag', power: 32, elem: 'aqua', all: true, fx: 'wave', color: '#7a9cff' },
  eelbite: { name: 'Eel Bite', kind: 'phys', mult: 1.1 },
  tidecrush: { name: 'Tide Crush', kind: 'phys', mult: 1.3 },
  maelstrom: { name: 'Maelstrom', kind: 'mag', power: 52, elem: 'aqua', all: true, fx: 'rain', color: '#3ad8ff' },
  abyssdrain: { name: 'Abyss Drain', kind: 'mag', power: 38, drain: true, fx: 'drain', color: '#3ad8ff' },
  deluge: { name: 'Black Deluge', kind: 'mag', power: 74, all: true, fx: 'pulse', color: '#2a8aff' },
  tackle: { name: 'Tackle', kind: 'phys', mult: 1 },
  bite: { name: 'Bite', kind: 'phys', mult: 1.05 },
  screech: { name: 'Screech', kind: 'mag', power: 14, all: true, fx: 'wave', color: '#b48aff' },
  claw: { name: 'Claw', kind: 'phys', mult: 1 },
  frostbite: { name: 'Frostbite', kind: 'mag', power: 30, elem: 'frost', fx: 'frost', color: '#8fe8ff' },
  ram: { name: 'Crystal Ram', kind: 'phys', mult: 1.2 },
  shardspray: { name: 'Shard Spray', kind: 'mag', power: 16, all: true, fx: 'shards', color: '#b48aff' },
  slam: { name: 'Colossal Slam', kind: 'phys', mult: 1.25 },
  crystalrain: { name: 'Crystal Rain', kind: 'mag', power: 40, all: true, fx: 'rain', color: '#ff5ae0' },
  drain: { name: 'Light Drain', kind: 'mag', power: 30, drain: true, fx: 'drain', color: '#ff5ae0' },
  shatterpulse: { name: 'Shatter Pulse', kind: 'mag', power: 56, all: true, fx: 'pulse', color: '#ff3fd0' },
};

// ---------- story ----------
const SPEAKERS = {
  kael: { name: 'Kael', art: 'hero_kael', color: '#7aa6ff' },
  lyra: { name: 'Lyra', art: 'hero_lyra', color: '#c9a2ff' },
  bram: { name: 'Bram', art: 'hero_bram', color: '#ffb36a' },
  elder: { name: 'Elder Maren', art: 'npc_elder', color: '#d8b25a' },
  pip: { name: 'Pip', art: 'npc_pip', color: '#f2c23a' },
  hilda: { name: 'Hilda', art: 'npc_hilda', color: '#ff9a7a' },
  tobin: { name: 'Old Tobin', art: 'npc_tobin', color: '#8ad0ff' },
  mira: { name: 'Mira', art: 'npc_mira', color: '#ff8ad8' },
  colossus: { name: '???', art: 'boss_colossus', color: '#ff5ae0' },
  rourke: { name: 'Captain Rourke', art: 'npc_rourke', color: '#7ab0ff' },
  nell: { name: 'Nell', art: 'npc_nell', color: '#ff9a6a' },
  gwen: { name: 'Gwen', art: 'npc_gwen', color: '#ffb0b0' },
  dorran: { name: 'Dorran', art: 'npc_dorran', color: '#9ad8a0' },
  warden: { name: '???', art: 'boss_warden', color: '#3ad8ff' },
  marina: { name: 'Marina', art: 'guardian_marina', color: '#4ab8ff' },
  hooded: { name: 'Hooded Stranger', art: 'npc_hooded', color: '#d060ff' },
  voltan: { name: 'Voltan', art: 'guardian_voltan', color: '#ffe85a' },
};

const INTRO_TEXT = [
  'For a thousand years, the Heartcrystal of Brindlewood has sung softly over the valley.',
  'Its light kept the fields green and the winters gentle.',
  'Tonight, its song fell silent.',
  'Its light is draining away into the earth... and three friends are about to find out why.',
];

// ---- Story so far: each entry unlocks when its flag is set (shown in the Menu, Story tab)
const STORY_CHAPTERS = { 1: 'The Heartcrystal', 2: 'The Sunken Spire' };
const STORY = [
  { ch: 1, flag: null, title: 'The song goes silent', text: 'For a thousand years the Heartcrystal of Brindlewood sang over the valley. Tonight its song stopped, and its light began draining into the earth.' },
  { ch: 1, flag: 'metElder', title: 'Two guardians', text: 'Elder Maren gave Kael Pyra, the Fox of Embers, and Lyra Glacia, the Owl of the Frozen Star. With a guardian, a hero can draw magic from monsters.' },
  { ch: 1, flag: 'sawForest', title: 'Into the Mistwood', text: 'Past the Brindle Plains, the trail wound into the Mistwood, a deep forest of tall trees, streams and little glowing mushrooms.' },
  { ch: 1, flag: 'sawGate', title: 'The Whispering Caves', text: 'High in the northern mountains, the crystals of the Whispering Caves glowed a sickly purple. Deep below, something was humming.' },
  { ch: 1, flag: 'bossDown', title: 'The Colossus', text: 'At the bottom waited the Colossus, a giant of rock and crystal drinking the Heartcrystal\'s light. When it fell, Voltan, the Stag of Storms, broke free!' },
  { ch: 1, flag: 'demoDone', title: 'The song returns', text: 'The Heartcrystal sang again. But Elder Maren was worried: a monster like that does not wake up by itself, and crystals all over the kingdom are going dark.' },
  { ch: 2, flag: 'ch2', title: 'A gull from the sea', text: 'A messenger gull brought a letter from Captain Rourke of Saltmere: the great crystal of the Sunken Spire has gone dark, and ships are breaking on the rocks.' },
  { ch: 2, flag: 'rockslide', title: 'Quake Fist!', text: 'For years a rockslide had blocked the western road. Bram smashed it to pieces with his Quake Fist, and the way to the coast was open.' },
  { ch: 2, flag: 'metRourke', title: 'Captain Rourke', text: 'The lighthouse had burned for three hundred years, until four nights ago. Since then, said Rourke, the Spire floods and drains as if the sea were breathing.' },
  { ch: 2, flag: 'nellTalk', title: 'Nell\'s secret', text: 'Nell, the old keeper\'s granddaughter, whispered that the crystal now listens to something that sings in the dark... and that supplies hide behind a cracked wall.' },
  { ch: 2, flag: 'tideLow', title: 'The tide wheel', text: 'Inside the Spire, Bram heaved the giant tide wheel. Old gates groaned open deep below, and the flooded hall drained away.' },
  { ch: 2, flag: 'boss2Down', title: 'The Warden', text: 'In the lantern room, a vast sea serpent was coiled around the dark crystal. "The Master has spoken," it hissed. The heroes freed Marina, the Serpent of the Tides.' },
  { ch: 2, flag: 'boss2Down', title: 'The Hooded Stranger', text: 'A hooded figure stepped out of a violet light. "Two crystals freed. It changes nothing. The kingdom\'s light will sink." Then he vanished.' },
  { ch: 2, flag: 'ch2Done', title: 'Across the sea', text: 'Someone is putting out the crystals on purpose. Rourke offered his ship to Lumen City, across the eastern sea, where the royal scholars may know who.' },
];
function storyUnlocked(S) { return STORY.filter(e => !e.flag || S.flags[e.flag]); }
// what to do next, for a child picking the game up again
function storyGoal(S) {
  const f = S.flags;
  if (!f.metElder) return 'Talk to Elder Maren by the Heartcrystal.';
  if (!f.sawForest) return 'Leave the village and cross the Brindle Plains to the Mistwood.';
  if (!f.sawGate) return 'Go through the Mistwood to the Whispering Caves in the northern mountains.';
  if (!f.bossDown) return 'Go down to the bottom of the Whispering Caves and find what is drinking the light.';
  if (!f.demoDone) return 'Go home to Brindlewood and talk to Elder Maren.';
  if (!f.rockslide) return 'Head west across the Brindle Plains to the rockslide. Bram can smash it!';
  if (!f.metRourke) return 'Follow the coast road west to Saltmere and find Captain Rourke by the docks.';
  if (!f.tideLow) return 'Cross the causeway to the Sunken Spire and find the great tide wheel.';
  if (!f.boss2Down) return 'Climb the Sunken Spire to the lantern room at the very top.';
  if (!f.ch2Done) return 'Return to Saltmere and talk to Captain Rourke.';
  return 'Chapter 3 is coming soon! Explore, collect magic and make your guardians stronger.';
}

const PIP_TIPS = [
  [['pip', 'Are you going to the caves? I saw purple lightning up there!'], ['pip', 'Grandma Maren says monsters carry magic inside them. Use DRAW in a fight to take it!']],
  [['pip', 'Old Tobin says the miners hid secret rooms behind CRACKED walls in the caves. Look carefully!']],
  [['pip', 'Tip! When a hero is badly hurt, the Attack button turns into LIMIT. It is SUPER strong!']],
  [['pip', 'Each monster hates one kind of magic. If you hit its weakness, it says WEAK!']],
  [['pip', 'Mira sells potions at her stall. Monsters drop Gil when you beat them!']],
];

const TALK = {
  alert(id, S) { return (id === 'elder' && (!S.flags.metElder || (S.flags.bossDown && !S.flags.ch2))) || (id === 'hilda' && (!S.flags.hildaGift || (S.flags.ch2 && !S.flags.hildaGift2))) || (id === 'rourke' && !S.flags.metRourke); },
  blocked(kind) {
    if (kind === 'causeway') return [['kael', 'The causeway is slick and the waves are huge.'], ['lyra', 'Let\'s ask in Saltmere first. Someone there must know the safe way across.']];
    return [['kael', 'I should talk to Elder Maren first. She looked worried.']];
  },
  elder(S) {
    if (S.flags.boss2Down) return [['elder', 'Two crystals relit! The gulls say every sailor in Saltmere is singing your names.'], ['elder', 'A hooded stranger, you say... Be careful, children. Rest here whenever you need.']];
    if (S.flags.ch2) return [['elder', 'Saltmere lies past the rockslide, along the coast road to the west.'], ['elder', 'Bram\'s fists should make short work of those rocks.']];
    if (S.flags.bossDown) return TALK.ch2Intro(S);
    if (S.flags.metElder) return [['elder', 'The Whispering Caves lie north, on the other side of the Mistwood.'], ['elder', 'Remember: DRAW magic from monsters, then LINK it to your stats in the Menu. The more you hold, the stronger you grow.']];
    return [
      ['elder', 'Kael! Lyra! Bram! Thank the stars you are here.'],
      ['elder', 'Look at the Heartcrystal. Its light is fading. Something deep in the Whispering Caves is drinking it.'],
      ['kael', 'Then we go up there and stop it.'],
      ['elder', 'Brave words. You will need more than swords. Pyra and Glacia, the village guardians, have chosen to walk with you.'],
      ['elder', 'A hero JUNCTIONED to a guardian can DRAW magic out of monsters, cast it... or junction it to their own body to grow stronger.'],
      ['lyra', 'Binding magic to our strength? Just like the old stories!'],
      ['elder', 'Exactly. Open the Menu and choose Junction. Kael holds Pyra, Lyra holds Glacia. The more you call a guardian, the faster it answers you.'],
      ['bram', 'And if something big shows up, we call the guardians and tap like crazy. Got it!'],
      ['elder', 'Leave by the east road, cross the plains and go through the Mistwood. The caves are beyond it.'],
      { do: S => { S.flags.metElder = true; } },
    ];
  },
  pip(S) {
    if (S.flags.boss2Down) return [['pip', 'A sea monster AND a hooded villain?! This is the best story EVER.']];
    if (S.flags.ch2) return [['pip', 'Saltmere has REAL ships! Bring me back a seashell? Pleeease?']];
    if (S.flags.bossDown) return [['pip', 'You beat a GIANT rock monster?! When I grow up I want to be a hero too!']];
    const i = (S.flags.pipTalk || 0) % PIP_TIPS.length;
    S.flags.pipTalk = (S.flags.pipTalk || 0) + 1;
    return PIP_TIPS[i];
  },
  hilda(S) {
    if (!S.flags.hildaGift) return [
      ['hilda', 'Heading for the caves? Not empty-handed, you aren\'t.'],
      ['hilda', 'Here. Three Potions and a Revive Feather. Bring them back used, that means you\'re alive.'],
      { do: S => { S.flags.hildaGift = true; S.items.potion = (S.items.potion || 0) + 3; S.items.feather = (S.items.feather || 0) + 1; }, sfx: 'chest', note: 'Received 3 Potions and 1 Revive Feather!' },
    ];
    if (S.flags.ch2 && !S.flags.hildaGift2) return [
      ['hilda', 'Off to the sea now? Then take these. Two Hi-Potions, fresh from Mira.'],
      { do: S => { S.flags.hildaGift2 = true; S.items.hipotion = (S.items.hipotion || 0) + 2; }, sfx: 'chest', note: 'Received 2 Hi-Potions!' },
      ['hilda', 'Sea monsters hate lightning. Water carries it right through their shells.'],
    ];
    if (S.flags.bossDown) return [['hilda', 'Ha! I knew you\'d come back in one piece. Mostly.']];
    return [['hilda', 'When a guardian is summoned, tap the screen like mad to BOOST its power. Trust me.']];
  },
  tobin(S) {
    if (S.flags.ch2 && !S.flags.boss2Down) return [['tobin', 'The Sunken Spire? My cousin kept that lighthouse, years back.'], ['tobin', 'Keepers and miners are the same breed. They hide their best supplies behind cracked walls!']];
    if (S.flags.bossDown) return [['tobin', 'Fifty years I mined those caves, and never saw the crystals sing like this. Well done, young ones.']];
    const n = (S.flags.tobinTalk || 0); S.flags.tobinTalk = n + 1;
    if (n % 2 === 0) return [
      ['tobin', 'The Whispering Caves? I dug tunnels there when I was your age.'],
      ['tobin', 'We built a rope lift from the deepest hall back up to the entrance. If you release it from the bottom, it\'ll save your legs on the way back.'],
    ];
    return [['tobin', 'And keep an eye out for cracked walls. Old miners loved their hidden storerooms. Some of us hid our best treasure there!']];
  },
  mira(S) {
    if (!S.flags.metMira) { S.flags.metMira = true; return [['mira', 'Oh! The famous heroes! Potions, Feathers, Tonics, the best prices in Brindlewood.'], ['mira', 'Monsters drop Gil when you beat them. Come spend it here!'], { shop: true }]; }
    return [['mira', 'Welcome back! Take a look.'], { shop: true }];
  },
  worldFirst(S) {
    if (S.flags.sawWorld) return null;
    S.flags.sawWorld = true;
    return [
      ['lyra', 'The Brindle Plains... The Mistwood is to the north. The caves must be on the other side.'],
      ['bram', 'Monsters roam the grass. Stay on the road if you want a quiet walk!'],
    ];
  },
  forestFirst(S) {
    if (S.flags.sawForest) return null;
    S.flags.sawForest = true;
    return [
      ['kael', 'The Mistwood. The trail splits everywhere.'],
      ['lyra', 'The caves are north. But people say there is a sunny clearing to the east with old magic in it...'],
    ];
  },
  caveFirst(S) {
    if (S.flags.sawGate) return null;
    S.flags.sawGate = true;
    return [
      ['lyra', 'The Whispering Caves... the crystals are glowing purple. That is not right.'],
      ['bram', 'Smells like trouble. Good thing I brought my fists.'],
      ['kael', 'There\'s a save crystal. Let\'s rest before we go deeper.'],
    ];
  },
  deepFirst(S) {
    if (S.flags.sawDeep) return null;
    S.flags.sawDeep = true;
    return [
      ['kael', 'The air is humming... we\'re close.'],
      ['lyra', 'There, a save crystal. And that wooden thing... is it the old rope lift Tobin talked about?'],
    ];
  },
  bossHall(S) {
    if (S.flags.bossDown) return null;
    return [
      { shake: 14, sfx: 'blast' },
      ['colossus', 'WHO... DISTURBS... THE FEAST?'],
      ['lyra', 'It\'s made of rock and crystal... and it\'s drinking the Heartcrystal\'s light!'],
      ['colossus', 'THE LIGHT IS MINE. YOU WILL BECOME... STONE.'],
      ['bram', 'Wait, I can see something trapped inside it. A guardian made of lightning!'],
      ['lyra', 'If we DRAW from the Colossus, maybe we can set it free!'],
      ['kael', 'Everyone, get ready!'],
      { battle: 'boss' },
    ];
  },
  afterBoss(S, drewGuardian) {
    return [
      drewGuardian
        ? ['voltan', 'You freed me in the middle of the fight. Clever. I am Voltan, and my storm is yours.']
        : ['voltan', 'The stone is broken... I am free! I am Voltan, Stag of Storms. My storm is yours.'],
      { do: S => { S.guardians.voltan.owned = true; }, sfx: 'gain', note: 'Voltan, Stag of Storms, joined you! Junction it in the Menu.' },
      ['lyra', 'Look! The light is flowing back toward the village!'],
      ['kael', 'Let\'s go home.'],
      { ending: true },
    ];
  },
  // ======================= CHAPTER 2: THE SUNKEN SPIRE =======================
  ch2Intro(S) {
    return [
      ['pip', 'Kael! Lyra! Bram! A bird! A big white bird landed on the Heartcrystal!'],
      ['elder', 'A messenger gull... from Saltmere, the port town beyond the western road.'],
      ['elder', '"The great crystal of the Sunken Spire has gone dark. Without its light, ships are breaking on the rocks. Please send help." It is signed: Captain Rourke.'],
      ['lyra', 'Another crystal going dark... just like the Heartcrystal.'],
      ['kael', 'Then we go west.'],
      ['elder', 'The western road has been buried under a rockslide for years. No one has been able to move it.'],
      ['bram', 'No one had a Quake Fist before. Leave that rock to me!'],
      ['elder', 'Then go, children. Saltmere is past the rocks, along the coast. And be careful: whatever woke the Colossus may be waiting there too.'],
      { do: S => { S.flags.ch2 = true; S.flags.metElder = true; }, sfx: 'gain', note: 'Chapter 2: The Sunken Spire. Head west across the Brindle Plains to the rockslide.' },
    ];
  },
  rockslide(S) {
    if (!S.flags.ch2) return [{ note: 'A wall of fallen rock blocks the road west. It looks like it has been here for years.' }];
    if (S.flags.rockslide) return [{ note: 'Rubble. The road west is open.' }];
    return [
      ['kael', 'This is the rockslide the Elder told us about.'],
      ['bram', 'Stand back, everyone. QUAKE... FIST!'],
      { shake: 18, sfx: 'blast' },
      { do: S => { S.flags.rockslide = true; }, note: 'Bram smashed the rockslide to pieces! The road west is open.' },
      ['lyra', '...Did you really have to make it explode?'],
      ['bram', 'Yes.'],
    ];
  },
  coastFirst(S) {
    if (S.flags.sawCoast) return null;
    S.flags.sawCoast = true;
    return [
      ['lyra', 'The sea! I have never seen it this close.'],
      ['kael', 'Saltmere should be at the end of the coast road, to the west.'],
      ['bram', 'And that dark tower out on the rocks... that must be the Sunken Spire.'],
    ];
  },
  portFirst(S) {
    if (S.flags.sawPort) return null;
    S.flags.sawPort = true;
    return [['kael', 'Saltmere. Let\'s find Captain Rourke. The harbour master should be down by the docks.']];
  },
  rourke(S) {
    if (S.flags.boss2Down) return [['rourke', 'Every ship on this coast owes you a drink. Fruit juice, for the young ones.'], ['rourke', 'When you are ready for the capital, my ship is yours.']];
    if (S.flags.metRourke) return [['rourke', 'The causeway starts on the beach, south of the coast road. Inside the Spire, find the old tide wheel.'], ['rourke', 'And mind the Siren Eels. Their song hurts the whole party. Lightning shuts them up.']];
    return [
      ['rourke', 'You came from Brindlewood? Over the rockslide? Ha! Then you are exactly the kind of fools I need.'],
      ['rourke', 'The lighthouse on the Sunken Spire has burned for three hundred years. Four nights ago, it went black.'],
      ['rourke', 'Since then the tide has gone wrong. The lower halls of the Spire flood and drain like the sea is breathing.'],
      ['lyra', 'Something is drinking its light, like the Colossus did to our Heartcrystal.'],
      ['rourke', 'The causeway to the Spire starts on the beach, south of the coast road. Inside, look for the old tide wheel. The keepers used it to drain the flooded hall.'],
      ['rourke', 'Gwen at the inn will patch you up, and Dorran sells potions. Bring my light back, heroes.'],
      { do: S => { S.flags.metRourke = true; } },
    ];
  },
  nell(S) {
    if (S.flags.boss2Down) return [['nell', 'Grandpa\'s light is back! I\'m going to be a lighthouse keeper too, just like him.']];
    const n = (S.flags.nellTalk || 0); S.flags.nellTalk = n + 1;
    if (n % 2 === 0) return [['nell', 'My grandpa was the lighthouse keeper. He said the crystal at the top "listens to the sea".'], ['nell', 'Lately it only listens to something else... something that sings in the dark.']];
    return [['nell', 'Grandpa told me the keepers hid emergency supplies behind a cracked wall on the second floor. Shh, it\'s a secret!']];
  },
  gwen(S) { return [['gwen', 'Welcome to the Salty Gull! Soft beds, hot soup, and a view of the sea.'], { inn: true }]; },
  saltshop(S) {
    if (!S.flags.metDorran) { S.flags.metDorran = true; return [['dorran', 'Heroes, eh? Then you\'ll want my Sea Tonic. Heals the whole crew at once.'], ['dorran', 'Tip from an old fisherman: Sea Wisps hate fire, Barnacle Brutes hate ice.'], { shop: 'saltmere' }]; }
    return [['dorran', 'Back again? Have a look.'], { shop: 'saltmere' }];
  },
  spireFirst(S) {
    if (S.flags.sawSpire) return null;
    S.flags.sawSpire = true;
    return [
      ['kael', 'The Sunken Spire... the water is everywhere.'],
      ['lyra', 'The stairs up must be across that flooded hall. We need to find the tide wheel Rourke told us about.'],
      ['bram', 'A save crystal! Let\'s rest before we get wet.'],
    ];
  },
  wheel(S) {
    if (S.flags.tideLow) return [{ note: 'The great tide wheel is locked open. The flooded hall stays dry.' }];
    return [
      ['kael', 'The tide wheel! It\'s huge.'],
      ['bram', 'Let me. Hnnnngh...!'],
      { shake: 12, sfx: 'blast' },
      { do: S => { S.flags.tideLow = true; saveGame(); }, sfx: 'gain', note: 'The great wheel turns. Deep below, old gates groan open... and the water drains out of the flooded hall!' },
      ['lyra', 'The way to the stairs is open!'],
    ];
  },
  spire2First(S) {
    if (S.flags.sawSpire2) return null;
    S.flags.sawSpire2 = true;
    return [['lyra', 'Can you hear that? Singing... from above. It\'s beautiful, but it makes my head hurt.'], ['kael', 'Nell said the keepers hid supplies behind a cracked wall on this floor. Keep your eyes open.']];
  },
  spire3First(S) {
    if (S.flags.sawSpire3 || S.flags.boss2Down) return null;
    S.flags.sawSpire3 = true;
    return [['bram', 'The lantern room is right above us. I can feel something huge breathing up there.'], ['kael', 'Save crystal. Let\'s get ready.']];
  },
  wardenHall(S) {
    if (S.flags.boss2Down) return null;
    return [
      { shake: 14, sfx: 'blast' },
      ['warden', 'THE LIGHT... SINKS... INTO THE DEEP.'],
      ['lyra', 'It\'s coiled around the lighthouse crystal!'],
      ['warden', 'THE SEA WILL SWALLOW THE SHORE. THE MASTER HAS SPOKEN.'],
      ['kael', 'Master? Who sent you?!'],
      ['bram', 'There\'s something trapped inside it again. A guardian made of water!'],
      ['lyra', 'Then we DRAW it out, just like we freed Voltan!'],
      { battle: 'boss' },
    ];
  },
  afterWarden(S, drewGuardian) {
    return [
      drewGuardian
        ? ['marina', 'You pulled me from that beast\'s heart in the middle of the fight. I am Marina, Serpent of the Tides. The sea remembers kindness.']
        : ['marina', 'The beast is gone, and I am free. I am Marina, Serpent of the Tides. Let my waters guard you.'],
      { do: S => { S.guardians.marina.owned = true; }, sfx: 'gain', note: 'Marina, Serpent of the Tides, joined you! Junction it in the Menu.' },
      ['lyra', 'Look! The lighthouse crystal is shining again!'],
      { fx: 'appear', who: 'hooded', at: [15, 6], sfx: 'charge', note: 'A cold violet light flickers where the beast fell...' },
      ['hooded', '...So the children of Brindlewood are real.'],
      ['kael', 'Who\'s there?!'],
      { fx: 'step', who: 'hooded', dir: 'down' },
      ['hooded', 'Two crystals freed. It changes nothing. The kingdom\'s light will sink, one shard at a time.'],
      ['bram', 'Hey! Who are you calling little?!'],
      ['hooded', 'Enjoy the sunrise, little heroes. It may be one of the last.'],
      { fx: 'vanish', who: 'hooded', shake: 8, sfx: 'blast', note: 'The hooded stranger vanished in a flash of violet light.' },
      ['bram', '...I don\'t like that guy.'],
      ['kael', 'Let\'s get back to Saltmere and tell Captain Rourke.'],
      { ending2: true },
    ];
  },
  ending2(S) {
    return [
      ['rourke', 'Look at her shine! Ships are already turning toward the harbour.'],
      ['nell', 'Grandpa\'s light! Thank you, thank you, thank you!'],
      ['lyra', 'But that hooded stranger... they talked about "the kingdom\'s light".'],
      ['kael', 'The Heartcrystal, the Spire... someone is putting out the crystals on purpose.'],
      ['rourke', 'Then you\'ll want the capital. Lumen City lies across the eastern sea. The royal scholars know more about crystals than anyone alive.'],
      ['rourke', 'My ship sails whenever you are ready.'],
      ['bram', 'A ship? Do they have food on ships?'],
      { card2: true },
    ];
  },
  ending(S) {
    return [
      ['elder', 'You did it! Listen... the Heartcrystal sings again!'],
      ['elder', 'But that Colossus did not wake up by itself. Crystals all over the kingdom are going dark.'],
      ['kael', 'Then this is only the beginning.'],
      ['bram', 'Can we at least eat first?'],
      { card: true },
    ];
  },
};
