#!/usr/bin/env python3
"""Builds js/maps.js: world map, village, forest and the 3-floor cave.
Run:  python3 tools/build_maps.py        (prints the maps and checks reachability)
"""
import json, math, random, sys
from collections import deque

def grid(w, h, ch):
    return [[ch] * w for _ in range(h)]

def to_rows(g):
    return [''.join(r) for r in g]

def inb(g, x, y):
    return 0 <= y < len(g) and 0 <= x < len(g[0])

def disc(g, cx, cy, r, ch, rng=None, keep=()):
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            if inb(g, x, y) and (x - cx) ** 2 + (y - cy) ** 2 <= r * r and g[y][x] not in keep:
                g[y][x] = ch

def room(g, cx, cy, rx, ry, ch, rng, wobble=0.25, keep=()):
    for y in range(int(cy - ry - 2), int(cy + ry + 3)):
        for x in range(int(cx - rx - 2), int(cx + rx + 3)):
            if not inb(g, x, y):
                continue
            a = math.atan2(y - cy, x - cx)
            k = 1 + wobble * (math.sin(a * 3 + rng.random() * 0.6) * 0.5 + math.sin(a * 5 + 1.3) * 0.3)
            if ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1 and g[y][x] not in keep:
                g[y][x] = ch

def tunnel(g, pts, width, ch, rng, jitter=0.35, keep=()):
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        n = max(1, int(max(abs(x2 - x1), abs(y2 - y1)) * 3))
        for i in range(n + 1):
            t = i / n
            r = width / 2 + (rng.random() - 0.5) * jitter
            disc(g, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, max(0.55, r), ch, keep=keep)

def line(g, pts, ch, keep=()):
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        n = max(abs(x2 - x1), abs(y2 - y1))
        for i in range(n + 1):
            x = round(x1 + (x2 - x1) * i / max(1, n)); y = round(y1 + (y2 - y1) * i / max(1, n))
            if inb(g, x, y) and g[y][x] not in keep:
                g[y][x] = ch

def setc(g, cells, ch):
    for x, y in cells:
        g[y][x] = ch

# ---------------------------------------------------------------- VILLAGE
VILLAGE = [
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTT.HHHH.......tt..tt......HHHH.TT",
    "TT..HHHH....,,,,,,,,,,,,...HHHH..T",
    "TT..HHHH...,,==========,,..HHHH..T",
    "TT....,,,,,,===HH=======,,,,,,,..T",
    "TT..........,==HH=======,.....ttTT",
    "TTt..f...H..,===========,...HHHH.T",
    "TT..........,,=========,,...HHHH.T",
    "TT...........,,,,,,,,,,,....HHHH.T",
    "TT.HHHH..........,,.....HH....,..T",
    "TT.HHHH..........,,...........,,,,",
    "TT.HHHH..........,,,,,,,,,,,,,,,,,",
    "TT...,,,,,,,,,,,,,,...........,,,,",
    "TT..~~~~~.......,,....f......,...T",
    "TT.~~~~~~~......,,..HHHH.....,...T",
    "TT.~~~~~~~~.....,,..HHHH.....,tt.T",
    "TT..~~~~~~......,,..HHHH.....,...T",
    "TTT..~~~~....f..,,.....,,,,,,,...T",
    "TTT.............,,.....,....f....T",
    "TTTT..t.........,,..........tt..TT",
    "TTTTTT.....TTT.......TTT.....TTTT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
]
VILLAGE[21] = VILLAGE[21] + "T"

village = {
    'name': 'Brindlewood', 'tileset': 'village', 'tile': 56, 'grid': VILLAGE, 'music': 'field', 'light': 'dusk',
    'objects': [
        {'type': 'house', 'x': 4, 'y': 2, 'w': 4, 'h': 3, 'style': 'blue', 'door': 'The Elder\'s house. A warm smell of herbal tea drifts out.'},
        {'type': 'house', 'x': 27, 'y': 2, 'w': 4, 'h': 3, 'style': 'red', 'door': 'Pip\'s house. Muddy little boots sit by the door.'},
        {'type': 'house', 'x': 28, 'y': 7, 'w': 4, 'h': 3, 'style': 'thatch', 'door': 'Locked. Someone is snoring loudly inside.'},
        {'type': 'house', 'x': 3, 'y': 10, 'w': 4, 'h': 3, 'style': 'red', 'door': 'Your house! No time to rest now.'},
        {'type': 'house', 'x': 20, 'y': 15, 'w': 4, 'h': 3, 'style': 'forge', 'door': 'Hilda\'s forge. The anvil is still warm.'},
        {'type': 'heart', 'x': 15, 'y': 5, 'w': 2, 'h': 2},
        {'type': 'stall', 'x': 24, 'y': 10, 'w': 2, 'h': 1, 'talk': 'mira'},
        {'type': 'well', 'x': 9, 'y': 7, 'w': 1, 'h': 1},
        {'type': 'lamp', 'x': 11, 'y': 8}, {'type': 'lamp', 'x': 25, 'y': 8}, {'type': 'lamp', 'x': 29, 'y': 13}, {'type': 'lamp', 'x': 14, 'y': 18},
        {'type': 'save', 'x': 22, 'y': 6},
        {'type': 'sign', 'x': 31, 'y': 10, 'text': 'East: Brindle Plains. Beyond the Mistwood lie the Whispering Caves.'},
        {'type': 'chest', 'id': 'chest_v1', 'x': 2, 'y': 3, 'item': 'potion', 'qty': 1},
        {'type': 'npc', 'id': 'elder', 'x': 18, 'y': 7, 'art': 'npc_elder', 'talk': 'elder'},
        {'type': 'npc', 'id': 'hilda', 'x': 20, 'y': 18, 'art': 'npc_hilda', 'talk': 'hilda'},
        {'type': 'npc', 'id': 'pip', 'x': 12, 'y': 14, 'art': 'npc_pip', 'talk': 'pip', 'wander': 3, 'small': True},
        {'type': 'npc', 'id': 'tobin', 'x': 10, 'y': 18, 'art': 'npc_tobin', 'talk': 'tobin'},
        {'type': 'npc', 'id': 'mira', 'x': 24, 'y': 9, 'art': 'npc_mira', 'talk': 'mira'},
    ],
    'exits': [{'x': 33, 'y': y, 'to': 'world', 'at': [8, 27], 'requires': 'metElder', 'blocked': 'gate'} for y in (11, 12, 13)],
    'spawn': [18, 10],
}

# ---------------------------------------------------------------- WORLD
def build_world():
    W, H = 48, 34
    g = grid(W, H, '.')
    rng = random.Random(4)
    # mountains: north block, flanks of the forest, borders
    for y in range(H):
        for x in range(W):
            if y <= 2 or x <= 1 or x >= W - 2:
                g[y][x] = 'M'
            if y <= 8 and not (22 <= x <= 43 and 3 <= y <= 7):
                g[y][x] = 'M'
            if 8 <= y <= 12 and x <= 9: g[y][x] = 'M'
            if 8 <= y <= 15 and x >= 35: g[y][x] = 'M'
            if y >= 16 and x >= 44: g[y][x] = 'M'
    # soften the valley edges
    for (x, y) in [(22, 3), (23, 3), (42, 3), (43, 3), (43, 4), (22, 7), (36, 7), (37, 7), (38, 7), (39, 7), (35, 3), (36, 3), (37, 3), (38, 3)]:
        g[y][x] = 'M'
    # forest: an organic blob from x 10..34, y 8..18
    for y in range(8, 20):
        for x in range(8, 36):
            k = ((x - 22) / 13.5) ** 2 + ((y - 13) / 6.2) ** 2
            if k <= 1 + 0.08 * math.sin(x * 1.3 + y): g[y][x] = 'F'
    for x in range(10, 35): g[8][x] = 'F' if g[8][x] != 'M' else 'M'
    # sea in the south-west, river from the east mountains to the sea
    for y in range(29, H):
        for x in range(0, W):
            if y >= 31 - (1 if x < 20 else 0) + (1 if x > 30 else 0) or (y >= 30 and x < 14):
                g[y][x] = '~'
    river = [(40, 15), (38, 17), (36, 19), (34, 21), (33, 23), (31, 25), (30, 27), (29, 29), (28, 31)]
    for (x1, y1), (x2, y2) in zip(river, river[1:]):
        n = 8
        for i in range(n + 1):
            cx = x1 + (x2 - x1) * i / n; cy = y1 + (y2 - y1) * i / n
            disc(g, cx, cy, 1.1, '~', keep=('M',))
    # sand along the coast
    for y in range(H):
        for x in range(W):
            if g[y][x] == '.' and any(inb(g, x + dx, y + dy) and g[y + dy][x + dx] == '~' and y + dy >= 29 for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                g[y][x] = 's'
    # roads
    line(g, [(24, 8), (24, 5), (41, 5), (41, 3)], ',', keep=())
    line(g, [(22, 19), (22, 27), (8, 27)], ',')
    line(g, [(10, 27), (10, 17), (4, 17)], ',')
    line(g, [(22, 24), (41, 24), (41, 26)], ',')
    # bridge where the road crosses the river
    for x in range(W):
        if g[24][x] == ',' and any(g[24 + dy][x] == '~' for dy in (-1, 1)):
            pass
    for x in range(28, 37):
        if g[23][x] == '~' or g[25][x] == '~':
            if g[24][x] == ',': g[24][x] = 'B'
    # make sure the river does not cut the road: wherever it crossed, it is a bridge now
    for y in range(H):
        for x in range(W):
            pass
    # rockslide blocking the west road (chapter 2)
    g[17][3] = 'Z'; g[16][3] = 'M'; g[18][3] = 'M'; g[17][2] = ','
    g[16][2] = 'M'; g[18][2] = 'M'
    # village footprint and the shrine
    for (x, y) in [(5, 26), (6, 26), (5, 27), (6, 27)]: g[y][x] = 'H'
    g[27][7] = ','
    for (x, y) in [(41, 27), (42, 27)]: g[y][x] = 'H'
    # decoration: hills and groves
    for _ in range(70):
        x, y = rng.randrange(2, W - 2), rng.randrange(19, 30)
        if g[y][x] == '.':
            g[y][x] = rng.choice('hhht')
    for _ in range(25):
        x, y = rng.randrange(23, 43), rng.randrange(3, 8)
        if g[y][x] == '.': g[y][x] = rng.choice('ht')
    for _ in range(20):
        x, y = rng.randrange(10, 22), rng.randrange(13, 19)
        if g[y][x] == '.': g[y][x] = rng.choice('hht')
    # keep tiles next to roads clear of groves
    for y in range(H):
        for x in range(W):
            if g[y][x] == 't' and any(inb(g, x + dx, y + dy) and g[y + dy][x + dx] in ',B' for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                g[y][x] = 'h'
    return to_rows(g)

world = {
    'name': 'Brindle Plains', 'tileset': 'world', 'tile': 48, 'grid': build_world(), 'music': 'world', 'light': 'day', 'battleBg': 'bg_plains',
    'enc': {'min': 26, 'max': 42, 'tiles': '.hs', 'groups': [['mossblob'], ['mossblob', 'mossblob'], ['gloombat'], ['gloombat', 'mossblob']]},
    'objects': [
        {'type': 'town', 'x': 5, 'y': 26, 'w': 2, 'h': 2},
        {'type': 'shrine', 'x': 41, 'y': 27, 'w': 2, 'h': 1},
        {'type': 'cave', 'x': 41, 'y': 2},
        {'type': 'chest', 'id': 'chest_shrine', 'x': 43, 'y': 26, 'item': 'hipotion', 'qty': 1},
        {'type': 'sign', 'x': 5, 'y': 16, 'text': 'West: the coast road to Saltmere and the Sunken Spire.'},
        {'type': 'rockslide', 'x': 3, 'y': 17},
        {'type': 'sign', 'x': 23, 'y': 20, 'text': 'North: the Mistwood. The only way to the Whispering Caves.'},
        {'type': 'sign', 'x': 40, 'y': 26, 'text': 'The Old Shrine. Travellers leave gifts for those who walk far.'},
    ],
    'exits': [
        {'x': 7, 'y': 27, 'to': 'village', 'at': [32, 12]},
        {'x': 22, 'y': 19, 'to': 'forest', 'at': [19, 30]},
        {'x': 24, 'y': 8, 'to': 'forest', 'at': [19, 1]},
        {'x': 41, 'y': 3, 'to': 'cave1', 'at': [17, 24]},
        {'x': 2, 'y': 17, 'to': 'coast', 'at': [37, 13]},
    ],
    'onEnter': 'worldFirst',
}

# ---------------------------------------------------------------- FOREST
def build_forest():
    W, H = 40, 32
    g = grid(W, H, 'T')
    rng = random.Random(9)
    keep = ()
    # main trail south -> north with a westward bend
    tunnel(g, [(19.5, 31), (19.5, 25), (18, 21), (15, 17), (14, 12), (15, 8), (19, 5), (19.5, 0)], 3.2, '.', rng)
    # east fork to the sunlit clearing, looping back to the trail
    tunnel(g, [(19.5, 24), (25, 23), (30, 21), (31, 17)], 2.6, '.', rng)
    room(g, 31, 13, 4.5, 3.6, '.', rng)
    tunnel(g, [(28, 11), (23, 10), (16, 10)], 2.4, '.', rng)
    # west fork over the stream to a dead-end grove
    tunnel(g, [(19, 24), (13, 25), (8, 24)], 2.6, '.', rng)
    room(g, 5, 23, 3.2, 3.4, '.', rng)
    # side path to a hidden glade
    tunnel(g, [(14, 14), (9, 13), (6, 12)], 2.2, '.', rng)
    room(g, 4.5, 11, 2.8, 2.4, '.', rng)
    # small north-east nook
    tunnel(g, [(19, 6), (26, 5), (31, 4)], 2.2, '.', rng)
    room(g, 33, 4, 2.6, 2.0, '.', rng)
    # dirt trail down the middle of the main path
    line(g, [(19, 31), (19, 25), (18, 21), (15, 17), (14, 12), (15, 8), (19, 5), (19, 0)], ',')
    line(g, [(19, 24), (25, 23), (30, 21), (31, 17), (31, 13)], ',')
    line(g, [(28, 11), (16, 10)], ',')
    line(g, [(19, 24), (13, 25), (8, 24)], ',')
    # stream from the north-east corner to the west edge
    stream = [(39, 15), (34, 18), (28, 20), (22, 27), (16, 27), (11, 25), (10, 20), (6, 17), (0, 16)]
    for (x1, y1), (x2, y2) in zip(stream, stream[1:]):
        n = 12
        for i in range(n + 1):
            x = round(x1 + (x2 - x1) * i / n); y = round(y1 + (y2 - y1) * i / n)
            for dx in (0, 1):
                if inb(g, x + dx, y):
                    g[y][x + dx] = 'B' if g[y][x + dx] in ',.' and g[y][x + dx] == ',' else ('~' if g[y][x + dx] != 'B' else 'B')
    # wherever the stream cut a trail, put a bridge back
    for y in range(H):
        for x in range(W):
            if g[y][x] == '~':
                up, dn = (g[y - 1][x] if y > 0 else 'T'), (g[y + 1][x] if y < H - 1 else 'T')
                lt, rt = (g[y][x - 1] if x > 0 else 'T'), (g[y][x + 1] if x < W - 1 else 'T')
    # explicit bridges on trails
    for (x, y) in BRIDGES_FOREST:
        g[y][x] = 'B'
    # ferns and mushrooms on open ground
    for y in range(H):
        for x in range(W):
            if g[y][x] == '.' and rng.random() < 0.08:
                g[y][x] = rng.choice('ffm')
    for (x, y) in [(33, 12), (28, 15), (34, 15)]:
        if g[y][x] in '.fm': g[y][x] = 'r'
    return to_rows(g)

BRIDGES_FOREST = []

def fix_forest_bridges(rows):
    g = [list(r) for r in rows]
    H, W = len(g), len(g[0])
    # a trail ',' tile that the stream overwrote becomes a bridge: detect '~' with trail on both sides
    changed = True
    for y in range(H):
        for x in range(W):
            if g[y][x] != '~':
                continue
            v = y > 0 and y < H - 1 and g[y - 1][x] in ',.fmB' and g[y + 1][x] in ',.fmB'
            h = x > 0 and x < W - 1 and g[y][x - 1] in ',.fmB' and g[y][x + 1] in ',.fmB'
            if v or h:
                g[y][x] = 'B'
    return to_rows(g)

forest_rows = fix_forest_bridges(build_forest())
forest = {
    'name': 'Mistwood', 'tileset': 'forest', 'tile': 56, 'grid': forest_rows, 'music': 'forest', 'light': 'forest', 'battleBg': 'bg_forest',
    'enc': {'min': 22, 'max': 36, 'tiles': '.,fmB', 'groups': [['mossblob', 'mossblob'], ['gloombat'], ['gloombat', 'mossblob'], ['mossblob', 'mossblob', 'mossblob']]},
    'objects': [
        {'type': 'chest', 'id': 'chest_f1', 'x': 4, 'y': 22, 'item': 'potion', 'qty': 2},
        {'type': 'chest', 'id': 'chest_f2', 'x': 4, 'y': 10, 'item': 'tonic', 'qty': 1},
        {'type': 'chest', 'id': 'chest_f3', 'x': 34, 'y': 4, 'gil': 150},
        {'type': 'draw', 'id': 'dp_forest', 'x': 32, 'y': 12, 'spell': 'flame'},
        {'type': 'sign', 'x': 21, 'y': 26, 'text': 'North: the caves. East: a sunny clearing. West: the old grove.'},
    ],
    'exits': [{'x': x, 'y': 31, 'to': 'world', 'at': [22, 20]} for x in (18, 19, 20)] + [{'x': x, 'y': 0, 'to': 'world', 'at': [24, 7]} for x in (18, 19, 20)],
    'onEnter': 'forestFirst',
}

# ---------------------------------------------------------------- CAVE B1
def build_cave1():
    W, H = 36, 26
    g = grid(W, H, '#'); rng = random.Random(21)
    tunnel(g, [(17, 25), (17, 20)], 3.2, '.', rng)
    room(g, 17, 17, 6.5, 3.2, '.', rng)
    tunnel(g, [(11, 17), (8, 16)], 2.4, '.', rng)
    room(g, 5.5, 16, 3.6, 4.2, '.', rng)
    tunnel(g, [(17, 14), (16.5, 9)], 2.4, '.', rng)
    room(g, 15, 6, 6.5, 3.2, '.', rng)
    tunnel(g, [(21, 6), (26, 5)], 2.2, '.', rng)
    room(g, 30, 5, 3.8, 2.8, '.', rng)
    tunnel(g, [(22, 18), (29, 18.5), (30.5, 11), (30, 8)], 2.3, '.', rng)
    # underground pool in the north hall
    room(g, 12, 6.5, 2.4, 1.3, '~', rng, wobble=0.1)
    # gravel patches
    for _ in range(30):
        x, y = rng.randrange(W), rng.randrange(H)
        if g[y][x] == '.': g[y][x] = ','
    # crystals growing at the edges of rooms (only in alcoves, never blocking a path)
    for (x, y) in [(3, 13), (8, 19), (20, 4), (33, 4), (11, 19), (23, 16)]:
        if g[y][x] in '.,': g[y][x] = 'c'
    g[25][16] = g[25][18] = '.'
    return to_rows(g)

cave1 = {
    'name': 'Whispering Caves B1', 'tileset': 'cave', 'tile': 56, 'grid': build_cave1(), 'music': 'cave', 'light': 'cave', 'battleBg': 'bg_cave_gate',
    'enc': {'min': 20, 'max': 34, 'tiles': '.,', 'safe': [[15, 18, 4]], 'groups': [['gloombat', 'gloombat'], ['frostimp'], ['mossblob', 'gloombat'], ['frostimp', 'mossblob']]},
    'objects': [
        {'type': 'save', 'x': 14, 'y': 18},
        {'type': 'lift', 'id': 'lift_b1', 'x': 20, 'y': 15, 'end': 'bottom'},
        {'type': 'chest', 'id': 'chest_c1a', 'x': 4, 'y': 14, 'item': 'potion', 'qty': 2},
        {'type': 'chest', 'id': 'chest_c1b', 'x': 5, 'y': 19, 'gil': 120},
        {'type': 'chest', 'id': 'chest_c1c', 'x': 11, 'y': 4, 'item': 'tonic', 'qty': 1},
        {'type': 'stairs', 'x': 31, 'y': 4, 'dir': 'down'},
        {'type': 'torch', 'x': 15, 'y': 19}, {'type': 'torch', 'x': 19, 'y': 19},
    ],
    'exits': [{'x': x, 'y': 25, 'to': 'world', 'at': [41, 4]} for x in (16, 17, 18)] + [{'x': 31, 'y': 4, 'to': 'cave2', 'at': [5, 5]}],
    'onEnter': 'caveFirst',
}

# ---------------------------------------------------------------- CAVE B2
def build_cave2():
    W, H = 40, 30
    g = grid(W, H, '#'); rng = random.Random(33)
    room(g, 5.5, 4.5, 4, 2.8, '.', rng)
    tunnel(g, [(9, 5), (14, 6.5), (18, 7)], 2.4, '.', rng)
    tunnel(g, [(22, 7), (25, 7)], 2.4, '.', rng)
    room(g, 28, 7, 4.5, 2.6, '.', rng)
    tunnel(g, [(30, 9), (32, 15), (34, 22)], 2.3, '.', rng)
    tunnel(g, [(5, 7), (6, 13), (7, 17)], 2.4, '.', rng)
    room(g, 7.5, 20, 4, 3.4, '.', rng)
    tunnel(g, [(10, 23), (14, 23.5), (18, 23)], 2.4, '.', rng)
    tunnel(g, [(22, 23), (27, 24), (31, 25)], 2.4, '.', rng)
    room(g, 34.5, 25, 4, 2.8, '.', rng)
    tunnel(g, [(6, 23), (4, 26.5)], 2.0, '.', rng)
    room(g, 3.5, 27, 2.2, 1.4, '.', rng)
    # alcove east of the north-east hall and the hidden room above it
    tunnel(g, [(32, 7.5), (35, 7.5)], 1.6, '.', rng)
    room(g, 35.5, 2.6, 2.8, 1.3, '.', rng, wobble=0.05)
    # river through the middle with two bridges
    for y in range(H):
        for x in range(19, 22):
            g[y][x] = '~'
    for x in range(19, 22):
        g[7][x] = 'B'; g[6][x] = 'B' if g[6][18] == '.' and g[6][22] == '.' else '~'
        g[23][x] = 'B'
    for (x, y) in [(18, 7), (22, 7), (18, 23), (22, 23)]:
        g[y][x] = '.'
    for _ in range(40):
        x, y = rng.randrange(W), rng.randrange(H)
        if g[y][x] == '.': g[y][x] = ','
    for (x, y) in [(2, 3), (9, 3), (25, 5), (31, 9), (10, 18), (37, 24), (2, 21)]:
        if g[y][x] in '.,': g[y][x] = 'c'
    return to_rows(g)

def secret_cave2(rows):
    g = [list(r) for r in rows]
    # the cracked wall between the alcove and the hidden room
    for y in range(4, 7):
        if g[y][35] == '#':
            g[y][35] = 's'
    return to_rows(g)

cave2 = {
    'name': 'Whispering Caves B2', 'tileset': 'cave', 'tile': 56, 'grid': secret_cave2(build_cave2()), 'music': 'cave', 'light': 'cave', 'battleBg': 'bg_cave_depths',
    'enc': {'min': 20, 'max': 34, 'tiles': '.,B', 'groups': [['frostimp', 'gloombat'], ['shardbeetle'], ['frostimp', 'frostimp'], ['shardbeetle', 'gloombat']]},
    'objects': [
        {'type': 'stairs', 'x': 4, 'y': 3, 'dir': 'up'},
        {'type': 'stairs', 'x': 36, 'y': 26, 'dir': 'down'},
        {'type': 'chest', 'id': 'chest_c2a', 'x': 3, 'y': 27, 'item': 'hipotion', 'qty': 1},
        {'type': 'chest', 'id': 'chest_c2b', 'x': 34, 'y': 2, 'item': 'feather', 'qty': 1},
        {'type': 'chest', 'id': 'chest_c2c', 'x': 27, 'y': 5, 'gil': 200},
        {'type': 'draw', 'id': 'dp_secret', 'x': 37, 'y': 2, 'spell': 'spark'},
        {'type': 'torch', 'x': 17, 'y': 21}, {'type': 'torch', 'x': 23, 'y': 5},
    ],
    'exits': [{'x': 4, 'y': 3, 'to': 'cave1', 'at': [30, 5]}, {'x': 36, 'y': 26, 'to': 'cave3', 'at': [28, 30]}],
}

# ---------------------------------------------------------------- CAVE B3
def build_cave3():
    W, H = 34, 34
    g = grid(W, H, '#'); rng = random.Random(57)
    room(g, 28, 30, 4, 2.2, '.', rng)
    tunnel(g, [(24, 30), (18, 30.5), (11, 29)], 2.4, '.', rng)
    room(g, 7.5, 27, 3.4, 3.2, '.', rng)
    tunnel(g, [(7.5, 24), (8.5, 20), (10, 17)], 2.4, '.', rng)
    room(g, 15.5, 15.5, 6.2, 2.8, '.', rng)
    tunnel(g, [(18, 30), (20, 26), (22, 23)], 2.2, '.', rng)
    room(g, 24.5, 21.5, 3, 2, '.', rng)
    tunnel(g, [(15.5, 13), (16, 10)], 3.2, '.', rng)
    room(g, 16, 6, 9, 4, 'x', rng, wobble=0.12)
    for _ in range(30):
        x, y = rng.randrange(W), rng.randrange(H)
        if g[y][x] == '.': g[y][x] = ','
    for (x, y) in [(31, 29), (4, 25), (11, 26), (26, 20), (21, 14), (9, 14)]:
        if g[y][x] in '.,': g[y][x] = 'c'
    return to_rows(g)

cave3 = {
    'name': 'Heart of the Hollow', 'tileset': 'cave', 'tile': 56, 'grid': build_cave3(), 'music': 'cave', 'light': 'deep', 'battleBg': 'bg_cave_depths',
    'enc': {'min': 22, 'max': 34, 'tiles': '.,', 'safe': [[15, 15, 4], [16, 6, 12]], 'groups': [['shardbeetle', 'frostimp'], ['frostimp', 'frostimp', 'gloombat'], ['shardbeetle', 'shardbeetle']]},
    'objects': [
        {'type': 'stairs', 'x': 30, 'y': 31, 'dir': 'up'},
        {'type': 'save', 'x': 12, 'y': 16},
        {'type': 'lift', 'id': 'lift_b3', 'x': 19, 'y': 16, 'end': 'top'},
        {'type': 'chest', 'id': 'chest_c3a', 'x': 25, 'y': 21, 'item': 'tonic', 'qty': 1},
        {'type': 'chest', 'id': 'chest_c3b', 'x': 6, 'y': 28, 'item': 'hipotion', 'qty': 1},
        {'type': 'boss', 'x': 15, 'y': 4, 'w': 3, 'h': 2, 'flag': 'bossDown'},
        {'type': 'trigger', 'x': 10, 'y': 8, 'w': 13, 'h': 1, 'script': 'bossHall', 'unless': 'bossDown'},
        {'type': 'torch', 'x': 13, 'y': 13}, {'type': 'torch', 'x': 18, 'y': 13},
    ],
    'exits': [{'x': 30, 'y': 31, 'to': 'cave2', 'at': [35, 25]}],
    'onEnter': 'deepFirst',
}


# ================================================================ CHAPTER 2
# ---------------------------------------------------------------- SALTMERE COAST (overworld)
def build_coast():
    W, H = 40, 30
    g = grid(W, H, '.')
    rng = random.Random(77)
    for y in range(H):
        for x in range(W):
            if y <= 2 or x >= 38 and not (11 <= y <= 15): g[y][x] = 'M'
            if x <= 1 and y < 12: g[y][x] = 'M'
            if 3 <= y <= 6 and 12 <= x <= 34 and ((x - 23) / 11.5) ** 2 + ((y - 4.5) / 2.6) ** 2 <= 1: g[y][x] = 'F'
            if y <= 9 and x >= 35: g[y][x] = 'M'
            if y >= 17 and x >= 36: g[y][x] = 'M'
    # the sea: south and west, with a wobbly shore
    for y in range(H):
        for x in range(W):
            shore = 20 + round(1.2 * math.sin(x * 0.45) + 0.6 * math.sin(x * 1.3))
            if y >= shore and x < 36 or (x <= 3 - (1 if y < 16 else 0) and y >= 12) or (x <= 2 and y >= 10):
                g[y][x] = '~'
    # the Spire's islet
    disc(g, 21.5, 25.5, 2.3, 's')
    for (x, y) in [(20, 23), (21, 23), (20, 24), (21, 24)]: g[y][x] = 's'
    # sand along the shore
    for y in range(H):
        for x in range(W):
            if g[y][x] == '.' and any(inb(g, x + dx, y + dy) and g[y + dy][x + dx] == '~' for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                g[y][x] = 's'
    # roads and the causeway
    line(g, [(39, 13), (12, 13), (12, 11), (7, 11), (7, 10)], ',')
    line(g, [(23, 13), (23, 19)], ',')
    for y in range(17, 26):
        if g[y][23] in '~s' and y >= 19: g[y][23] = 'B' if g[y][23] == '~' else 's'
    g[24][23] = 'B'; g[25][23] = 's'; g[25][22] = 's'
    # Saltmere footprint
    for (x, y) in [(6, 8), (7, 8), (6, 9), (7, 9)]: g[y][x] = 'H'
    # hills and groves
    for _ in range(60):
        x, y = rng.randrange(3, 37), rng.randrange(7, 20)
        if g[y][x] == '.': g[y][x] = rng.choice('hhht')
    for y in range(H):
        for x in range(W):
            if g[y][x] == 't' and any(inb(g, x + dx, y + dy) and g[y + dy][x + dx] in ',B' for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                g[y][x] = 'h'
    return to_rows(g)

coast = {
    'name': 'Saltmere Coast', 'tileset': 'world', 'tile': 48, 'grid': build_coast(), 'music': 'world', 'light': 'day', 'battleBg': 'bg_coast',
    'enc': {'min': 22, 'max': 36, 'tiles': '.hs', 'safe': [[7, 11, 3], [22, 25, 3], [36, 13, 2]], 'groups': [['tidecrab'], ['seawisp'], ['tidecrab', 'seawisp'], ['seawisp', 'seawisp'], ['tidecrab', 'tidecrab']]},
    'objects': [
        {'type': 'town', 'x': 6, 'y': 8, 'w': 2, 'h': 2},
        {'type': 'spire', 'x': 21, 'y': 23, 'w': 2, 'h': 2},
        {'type': 'sign', 'x': 35, 'y': 12, 'text': 'West: the harbour town of Saltmere. South: the causeway to the Sunken Spire.'},
        {'type': 'sign', 'x': 24, 'y': 18, 'text': 'Causeway to the Sunken Spire. Mind the tide.'},
        {'type': 'chest', 'id': 'chest_coast1', 'x': 34, 'y': 16, 'item': 'hipotion', 'qty': 1},
        {'type': 'chest', 'id': 'chest_coast2', 'x': 4, 'y': 14, 'gil': 200},
    ],
    'exits': [
        {'x': 39, 'y': 13, 'to': 'world', 'at': [4, 17]},
        {'x': 7, 'y': 10, 'to': 'port', 'at': [31, 8]},
        {'x': 22, 'y': 25, 'to': 'spire1', 'at': [18, 22], 'requires': 'metRourke', 'blocked': 'causeway'},
    ],
    'onEnter': 'coastFirst',
}

# ---------------------------------------------------------------- SALTMERE (port town)
def build_port():
    W, H = 34, 24
    g = grid(W, H, '.')
    rng = random.Random(88)
    for y in range(H):
        for x in range(W):
            if y <= 0 or x <= 1 or (x >= 33 and not 6 <= y <= 10): g[y][x] = 'T'
            if y >= 15: g[y][x] = '~'
    for x in range(2, 33): g[1][x] = 'T' if x % 5 else 't'
    for x in range(2, 34):
        g[13][x] = '='; g[14][x] = '='
    disc(g, 13, 6.5, 3.6, '=')
    # docks
    for y in range(15, 21): g[y][8] = 'B'; g[y][9] = 'B'
    for x in range(6, 12): g[20][x] = 'B'
    for y in range(15, 22): g[y][20] = 'B'; g[y][21] = 'B'
    for x in range(18, 24): g[21][x] = 'B'
    # paths
    line(g, [(33, 8), (17, 8), (13, 8)], ',')
    line(g, [(6, 5), (6, 7), (10, 7)], ',')
    line(g, [(24, 5), (24, 7), (17, 7)], ',')
    line(g, [(5, 12), (5, 13)], ','); line(g, [(29, 12), (29, 13)], ',')
    line(g, [(13, 10), (13, 13)], ','); line(g, [(24, 8), (24, 12), (24, 13)], ',')
    for _ in range(40):
        x, y = rng.randrange(2, 32), rng.randrange(2, 13)
        if g[y][x] == '.': g[y][x] = rng.choice('ffft')
    return g

def finish_port(g, objs):
    for o in objs:
        if o['type'] in ('house', 'stall'):
            for dy in range(o['h']):
                for dx in range(o['w']): g[o['y'] + dy][o['x'] + dx] = 'H'
    # keep a clear row in front of every door, and never block the paths
    for o in objs:
        if o['type'] == 'house':
            for dx in range(o['w']):
                x, y = o['x'] + dx, o['y'] + o['h']
                if g[y][x] in 'ft': g[y][x] = '.'
    return to_rows(g)

PORT_OBJS = [
    {'type': 'house', 'x': 3, 'y': 2, 'w': 4, 'h': 3, 'style': 'thatch', 'door': "Nell's house. Seashells line the windowsill."},
    {'type': 'house', 'x': 22, 'y': 2, 'w': 4, 'h': 3, 'style': 'blue', 'door': 'The Salty Gull Inn. Talk to Gwen out front to rest.'},
    {'type': 'house', 'x': 3, 'y': 9, 'w': 4, 'h': 3, 'style': 'red', 'door': "Harbour office. Charts of the coast cover every wall."},
    {'type': 'house', 'x': 27, 'y': 9, 'w': 4, 'h': 3, 'style': 'thatch', 'door': "Dorran's net loft. It smells strongly of fish."},
    {'type': 'stall', 'x': 15, 'y': 10, 'w': 2, 'h': 1, 'talk': 'saltshop'},
    {'type': 'save', 'x': 13, 'y': 5},
    {'type': 'lamp', 'x': 7, 'y': 12}, {'type': 'lamp', 'x': 17, 'y': 12}, {'type': 'lamp', 'x': 26, 'y': 12}, {'type': 'lamp', 'x': 31, 'y': 7},
    {'type': 'sign', 'x': 31, 'y': 10, 'text': 'Saltmere Harbour. East: the coast road back to Brindle Plains.'},
    {'type': 'chest', 'id': 'chest_port1', 'x': 6, 'y': 20, 'item': 'tonic', 'qty': 1},
    {'type': 'chest', 'id': 'chest_port2', 'x': 2, 'y': 6, 'gil': 150},
    {'type': 'barrel', 'x': 6, 'y': 14}, {'type': 'crate', 'x': 11, 'y': 14}, {'type': 'barrel', 'x': 18, 'y': 14}, {'type': 'crate', 'x': 23, 'y': 14},
    {'type': 'bench', 'x': 10, 'y': 12}, {'type': 'bench', 'x': 20, 'y': 12},
    {'type': 'flowerbed', 'x': 8, 'y': 3}, {'type': 'flowerbed', 'x': 20, 'y': 3},
    {'type': 'npc', 'id': 'rourke', 'x': 20, 'y': 20, 'art': 'npc_rourke', 'talk': 'rourke'},
    {'type': 'npc', 'id': 'gwen', 'x': 26, 'y': 6, 'art': 'npc_gwen', 'talk': 'gwen'},
    {'type': 'npc', 'id': 'nell', 'x': 11, 'y': 10, 'art': 'npc_nell', 'talk': 'nell', 'wander': 3, 'small': True},
    {'type': 'npc', 'id': 'dorran', 'x': 16, 'y': 9, 'art': 'npc_dorran', 'talk': 'saltshop'},
]
port = {
    'name': 'Saltmere', 'tileset': 'village', 'tile': 56, 'grid': finish_port(build_port(), PORT_OBJS), 'music': 'field', 'light': 'day',
    'objects': PORT_OBJS,
    'exits': [{'x': 33, 'y': y, 'to': 'coast', 'at': [7, 11]} for y in (7, 8, 9)],
    'onEnter': 'portFirst',
}

# ---------------------------------------------------------------- SUNKEN SPIRE 1F: the flooded hall ('w' = tide water)
def build_spire1():
    W, H = 36, 26
    g = grid(W, H, '#'); rng = random.Random(31)
    tunnel(g, [(18, 25), (18, 21)], 3.2, '.', rng)
    room(g, 18, 20, 5.5, 2.6, '.', rng)
    tunnel(g, [(18, 17), (18, 15)], 3, '.', rng)
    room(g, 18, 10.5, 9.5, 4.6, 'w', rng, wobble=0.15)
    for (x, y) in [(13, 8), (23, 8), (13, 13), (23, 13)]: g[y][x] = '#'
    tunnel(g, [(18, 5.5), (18, 3)], 3, '.', rng)
    room(g, 18, 2.6, 3.4, 1.4, '.', rng, wobble=0.05)
    tunnel(g, [(23, 20), (30, 20), (30.5, 17)], 2.4, '.', rng)
    room(g, 30.5, 15, 3.2, 2.4, '.', rng)
    tunnel(g, [(8.5, 10.5), (6, 10.5)], 2.4, 'w', rng)
    room(g, 4.5, 10.5, 2.6, 3, '.', rng)
    for _ in range(26):
        x, y = rng.randrange(W), rng.randrange(H)
        if g[y][x] == '.': g[y][x] = ','
    for (x, y) in [(13, 20), (33, 13), (2, 8), (22, 2)]:
        if g[y][x] in '.,': g[y][x] = 'c'
    for x in (17, 18, 19): g[25][x] = '.'
    return to_rows(g)

spire1 = {
    'name': 'Sunken Spire 1F', 'tileset': 'cave', 'tile': 56, 'grid': build_spire1(), 'music': 'cave', 'light': 'tide', 'battleBg': 'bg_spire',
    'enc': {'min': 20, 'max': 32, 'tiles': '.,w', 'safe': [[16, 21, 4]], 'groups': [['tidecrab', 'tidecrab'], ['seawisp', 'tidecrab'], ['barnacle'], ['seawisp', 'seawisp']]},
    'objects': [
        {'type': 'save', 'x': 15, 'y': 20},
        {'type': 'wheel', 'x': 30, 'y': 13, 'w': 2, 'h': 1},
        {'type': 'chest', 'id': 'chest_s1a', 'x': 4, 'y': 9, 'item': 'feather', 'qty': 1},
        {'type': 'chest', 'id': 'chest_s1b', 'x': 32, 'y': 16, 'item': 'hipotion', 'qty': 1},
        {'type': 'stairs', 'x': 18, 'y': 2, 'dir': 'up'},
        {'type': 'torch', 'x': 14, 'y': 18}, {'type': 'torch', 'x': 22, 'y': 18}, {'type': 'torch', 'x': 29, 'y': 12}, {'type': 'torch', 'x': 16, 'y': 1}, {'type': 'torch', 'x': 20, 'y': 1},
    ],
    'exits': [{'x': x, 'y': 25, 'to': 'coast', 'at': [22, 26]} for x in (17, 18, 19)] + [{'x': 18, 'y': 2, 'to': 'spire2', 'at': [18, 21]}],
    'onEnter': 'spireFirst',
}

# ---------------------------------------------------------------- SUNKEN SPIRE 2F: the keepers' maze and the cracked wall
def build_spire2():
    W, H = 36, 26
    g = grid(W, H, '#'); rng = random.Random(41)
    room(g, 18, 20.5, 4.6, 2.6, '.', rng)
    tunnel(g, [(14, 21), (8, 20.5)], 2.4, '.', rng)
    room(g, 6.5, 15, 3.4, 4.4, '.', rng)
    tunnel(g, [(6.5, 11), (7, 6)], 2.4, '.', rng)
    room(g, 12, 4.5, 6, 2.4, '.', rng)
    room(g, 9.5, 4.5, 1.6, 0.9, '~', rng, wobble=0.05)
    tunnel(g, [(17, 4.5), (25, 4.5)], 2.4, '.', rng)
    room(g, 28.5, 7, 4, 3.2, '.', rng)
    tunnel(g, [(28.5, 10), (28, 14)], 2.2, '.', rng)
    room(g, 27.5, 15.5, 2.6, 1.8, '.', rng)
    room(g, 31, 21, 2.6, 2.2, '.', rng)
    for x in range(23, 29): g[21][x] = 's'
    for _ in range(26):
        x, y = rng.randrange(W), rng.randrange(H)
        if g[y][x] == '.': g[y][x] = ','
    for (x, y) in [(4, 18), (16, 3), (31, 5), (25, 16)]:
        if g[y][x] in '.,': g[y][x] = 'c'
    return to_rows(g)

spire2 = {
    'name': 'Sunken Spire 2F', 'tileset': 'cave', 'tile': 56, 'grid': build_spire2(), 'music': 'cave', 'light': 'tide', 'battleBg': 'bg_spire',
    'enc': {'min': 20, 'max': 32, 'tiles': '.,', 'safe': [[18, 21, 3]], 'groups': [['sireneel'], ['barnacle', 'seawisp'], ['tidecrab', 'sireneel'], ['barnacle', 'tidecrab']]},
    'objects': [
        {'type': 'stairs', 'x': 18, 'y': 22, 'dir': 'down'},
        {'type': 'stairs', 'x': 30, 'y': 4, 'dir': 'up'},
        {'type': 'chest', 'id': 'chest_s2a', 'x': 5, 'y': 12, 'gil': 300},
        {'type': 'chest', 'id': 'chest_s2b', 'x': 14, 'y': 3, 'item': 'potion', 'qty': 3},
        {'type': 'chest', 'id': 'chest_s2c', 'x': 32, 'y': 20, 'item': 'megatonic', 'qty': 1},
        {'type': 'draw', 'id': 'dp_s2', 'x': 30, 'y': 22, 'spell': 'aqua'},
        {'type': 'torch', 'x': 16, 'y': 18}, {'type': 'torch', 'x': 21, 'y': 18}, {'type': 'torch', 'x': 27, 'y': 4},
    ],
    'exits': [{'x': 18, 'y': 22, 'to': 'spire1', 'at': [18, 4]}, {'x': 30, 'y': 4, 'to': 'spire3', 'at': [15, 26]}],
    'onEnter': 'spire2First',
}

# ---------------------------------------------------------------- SUNKEN SPIRE 3F: the lantern room
def build_spire3():
    W, H = 30, 30
    g = grid(W, H, '#'); rng = random.Random(61)
    room(g, 15, 26, 4, 1.8, '.', rng)
    tunnel(g, [(15, 24), (15, 19)], 3, '.', rng)
    room(g, 15, 17, 5.5, 2.2, '.', rng)
    room(g, 8, 17, 2.4, 1.8, '.', rng)
    tunnel(g, [(11, 17), (9, 17)], 2, '.', rng)
    tunnel(g, [(15, 15), (15, 13)], 3, '.', rng)
    room(g, 15, 7.5, 8, 4.4, 'x', rng, wobble=0.1)
    for (x, y) in [(9, 8), (21, 8)]: g[y][x] = '~'
    for _ in range(20):
        x, y = rng.randrange(W), rng.randrange(H)
        if g[y][x] == '.': g[y][x] = ','
    for (x, y) in [(10, 25), (20, 25), (21, 17), (6, 16)]:
        if g[y][x] in '.,': g[y][x] = 'c'
    g[27][15] = '.'
    return to_rows(g)

spire3 = {
    'name': 'Lantern Room', 'tileset': 'cave', 'tile': 56, 'grid': build_spire3(), 'music': 'cave', 'light': 'deep', 'battleBg': 'bg_spire',
    'enc': {'min': 24, 'max': 36, 'tiles': '.,', 'safe': [[15, 17, 4], [15, 8, 12]], 'groups': [['sireneel', 'seawisp'], ['barnacle', 'barnacle'], ['sireneel', 'tidecrab']]},
    'objects': [
        {'type': 'stairs', 'x': 15, 'y': 27, 'dir': 'down'},
        {'type': 'save', 'x': 12, 'y': 17},
        {'type': 'chest', 'id': 'chest_s3a', 'x': 7, 'y': 17, 'item': 'hipotion', 'qty': 2},
        {'type': 'boss', 'x': 14, 'y': 4, 'w': 3, 'h': 2, 'flag': 'boss2Down', 'enemy': 'warden', 'art': 'boss_warden', 'color': '#3ad8ff', 'talk': 'wardenHall', 'after': 'afterWarden', 'bg': 'bg_spire_top'},
        {'type': 'trigger', 'x': 9, 'y': 9, 'w': 13, 'h': 1, 'script': 'wardenHall', 'unless': 'boss2Down'},
        {'type': 'torch', 'x': 12, 'y': 15}, {'type': 'torch', 'x': 18, 'y': 15},
    ],
    'exits': [{'x': 15, 'y': 27, 'to': 'spire2', 'at': [30, 5]}],
    'onEnter': 'spire3First',
}

MAPS = {'world': world, 'village': village, 'forest': forest, 'cave1': cave1, 'cave2': cave2, 'cave3': cave3,
        'coast': coast, 'port': port, 'spire1': spire1, 'spire2': spire2, 'spire3': spire3}

# ---------------------------------------------------------------- checks
WALK = {
    'village': set('.,=fBH'), 'world': set('.,hsBZ'), 'forest': set('.,fmB'), 'cave': set('.,Bsxw'),
}

def footprint(o):
    return [(o['x'] + dx, o['y'] + dy) for dy in range(o.get('h', 1)) for dx in range(o.get('w', 1))]

SOLID_OBJ = {'house', 'heart', 'stall', 'well', 'lamp', 'save', 'sign', 'chest', 'npc', 'town', 'shrine', 'boss', 'lift', 'draw', 'spire', 'wheel', 'barrel', 'crate', 'bench', 'flowerbed', 'fence', 'cart', 'minecart', 'stalagmite'}

def check(mid, m):
    rows = m['grid']; H = len(rows); W = len(rows[0]); ok = True
    for i, r in enumerate(rows):
        if len(r) != W: print(f'  !! {mid} row {i} has {len(r)} cols, expected {W}'); ok = False
    walk = WALK[m['tileset']]
    solid = set()
    for o in m['objects']:
        if o['type'] in SOLID_OBJ:
            for c in footprint(o): solid.add(c)
    if m['tileset'] == 'village':
        for o in m['objects']:
            if o['type'] in ('house', 'heart', 'stall', 'well'):
                for (x, y) in footprint(o):
                    if rows[y][x] != 'H': print(f'  !! {mid} {o["type"]} at {o["x"]},{o["y"]} footprint tile {x},{y} is {rows[y][x]!r}'); ok = False
    def passable(x, y):
        return 0 <= x < W and 0 <= y < H and rows[y][x] in walk and (x, y) not in solid and rows[y][x] != 'H'
    incoming = [tuple(e['at']) for om in MAPS.values() for e in om['exits'] if e['to'] == mid]
    start = tuple(m.get('spawn') or incoming[0])
    if not passable(*start): print(f'  !! {mid} spawn {start} not walkable ({rows[start[1]][start[0]]})'); ok = False
    starts = [start] + [a for a in incoming if passable(*a)]
    seen = set(starts); q = deque(starts)
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in seen and passable(*n):
                seen.add(n); q.append(n)
    for a in incoming:
        if not passable(*a): print(f'  !! {mid} landing tile {a} is blocked'); ok = False
    def reach_adj(cells):
        return any((x + dx, y + dy) in seen for (x, y) in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    for e in m['exits']:
        if (e['x'], e['y']) not in seen and not reach_adj([(e['x'], e['y'])]):
            print(f'  !! {mid} exit {e["x"]},{e["y"]} -> {e["to"]} unreachable ({rows[e["y"]][e["x"]]})'); ok = False
        dest = MAPS[e['to']]; ax, ay = e['at']
        dr = dest['grid']
        if dr[ay][ax] not in WALK[dest['tileset']]:
            print(f'  !! {mid} exit to {e["to"]} lands on {ax},{ay} = {dr[ay][ax]!r}'); ok = False
        if any((x['x'], x['y']) == (ax, ay) for x in dest['exits']):
            print(f'  !! {mid} exit to {e["to"]} lands on an exit tile {ax},{ay}'); ok = False
    for o in m['objects']:
        if o['type'] in ('torch', 'cave', 'trigger', 'support', 'bunting', 'deco') or o['type'] in DECO_SOLID: continue
        fp = footprint(o)
        if o['type'] in ('stairs',):
            if fp[0] not in seen and not reach_adj(fp): print(f'  !! {mid} stairs at {fp[0]} unreachable'); ok = False
            continue
        if not reach_adj(fp):
            print(f'  !! {mid} {o["type"]} {o.get("id", "")} at {o["x"]},{o["y"]} not reachable'); ok = False
        for (x, y) in fp:
            if m['tileset'] != 'village' and rows[y][x] not in walk and o['type'] not in ('town', 'shrine', 'spire', 'rockslide'):
                print(f'  !! {mid} {o["type"]} at {x},{y} sits on {rows[y][x]!r}'); ok = False
    print(f'{mid}: {W}x{H}, reachable tiles {len(seen)}', 'OK' if ok else 'PROBLEMS')
    return ok


# ---------------------------------------------------------------- decoration
DECO_SOLID = {'barrel', 'crate', 'bench', 'flowerbed', 'fence', 'cart', 'minecart', 'stalagmite'}

def reach_ok(mid, m):
    """quiet version of check(): every exit, landing and interactable stays reachable"""
    rows = m['grid']; H = len(rows); W = len(rows[0]); walk = WALK[m['tileset']]
    solid = set()
    for o in m['objects']:
        if o['type'] in SOLID_OBJ:
            for c in footprint(o): solid.add(c)
    def passable(x, y):
        return 0 <= x < W and 0 <= y < H and rows[y][x] in walk and (x, y) not in solid and rows[y][x] != 'H'
    incoming = [tuple(e['at']) for om in MAPS.values() for e in om['exits'] if e['to'] == mid]
    starts = [a for a in ([tuple(m['spawn'])] if m.get('spawn') else []) + incoming]
    if not all(passable(*a) for a in starts): return False
    seen = set(starts); q = deque(starts)
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in seen and passable(*n): seen.add(n); q.append(n)
    adj = lambda cells: any((x + dx, y + dy) in seen for (x, y) in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    for e in m['exits']:
        if (e['x'], e['y']) not in seen and not adj([(e['x'], e['y'])]): return False
    for o in m['objects']:
        if o['type'] in ('torch', 'cave', 'trigger', 'support', 'bunting', 'deco') or o['type'] in DECO_SOLID: continue
        if not adj(footprint(o)): return False
    # keep a free tile in front of every house door
    for o in m['objects']:
        if o['type'] == 'house':
            d = (o['x'] + o['w'] // 2, o['y'] + o['h'])
            if d not in seen: return False
    return True

def occupied(m, x, y):
    return any(x >= o['x'] and x < o['x'] + o.get('w', 1) and y >= o['y'] and y < o['y'] + o.get('h', 1) for o in m['objects'] if o['type'] not in ('trigger', 'support', 'bunting'))

def try_place(mid, m, obj):
    rows = m['grid']; walk = WALK[m['tileset']]
    for (x, y) in footprint(obj):
        if not (0 <= y < len(rows) and 0 <= x < len(rows[0])) or rows[y][x] not in walk or rows[y][x] == 'H': return False
        if occupied(m, x, y): return False
        if any(e['x'] == x and e['y'] == y for e in m['exits']): return False
    m['objects'].append(obj)
    if obj['type'] in DECO_SOLID and not reach_ok(mid, m):
        m['objects'].pop(); return False
    return True

def wall_adjacent(rows, x, y):
    return any(rows[y + dy][x + dx] == '#' for dx, dy in ((1, 0), (-1, 0), (0, -1)) if 0 <= y + dy < len(rows) and 0 <= x + dx < len(rows[0]))

def decorate_village(m):
    rng = random.Random(3)
    rows = m['grid']
    # barrels and crates beside houses, flower beds and benches around the plaza
    for o in [o for o in m['objects'] if o['type'] == 'house']:
        for (x, y) in [(o['x'] - 1, o['y'] + o['h'] - 1), (o['x'] + o['w'], o['y'] + o['h'] - 1), (o['x'] - 1, o['y'] + o['h'] - 2), (o['x'] + o['w'], o['y'] + o['h'] - 2)]:
            if 0 <= y < len(rows) and 0 <= x < len(rows[0]) and rows[y][x] in '.f' and rng.random() < 0.75:
                try_place('village', m, {'type': rng.choice(['barrel', 'crate']), 'x': x, 'y': y})
    for (x, y, w) in [(13, 9, 2), (21, 9, 2)]:
        pass
    for (x, y) in [(3, 6), (8, 3), (26, 6), (9, 15), (25, 19), (5, 20), (14, 2)]:
        try_place('village', m, {'type': 'flowerbed', 'x': x, 'y': y, 'w': 2, 'h': 1})
    for (x, y) in [(14, 9), (21, 9)]:
        try_place('village', m, {'type': 'bench', 'x': x, 'y': y, 'w': 2, 'h': 1})
    try_place('village', m, {'type': 'cart', 'x': 24, 'y': 16, 'w': 2, 'h': 1})
    for (x, y, w) in [(3, 13, 3), (12, 19, 3), (27, 20, 3)]:
        try_place('village', m, {'type': 'fence', 'x': x, 'y': y, 'w': w, 'h': 1})
    m['objects'].append({'type': 'bunting', 'x1': 11, 'y1': 8, 'x2': 25, 'y2': 8})
    m['objects'].append({'type': 'bunting', 'x1': 25, 'y1': 8, 'x2': 29, 'y2': 13})

def corridor_supports(rows, rng, n, spacing=5):
    H, W = len(rows), len(rows[0]); out = []
    floor = lambda x, y: 0 <= x < W and 0 <= y < H and rows[y][x] in '.,'
    cand = []
    for y in range(1, H - 1):
        x = 0
        while x < W:
            if floor(x, y):
                x0 = x
                while x < W and floor(x, y): x += 1
                L = x - x0
                if 2 <= L <= 3 and rows[y][x0 - 1] == '#' and x < W and rows[y][x] == '#' and all(floor(c, y - 1) and floor(c, y + 1) for c in range(x0, x0 + L)):
                    cand.append((x0, y, L))
            else:
                x += 1
    rng.shuffle(cand)
    for c in cand:
        if all(abs(c[0] - o[0]) + abs(c[1] - o[1]) >= spacing for o in out): out.append(c)
        if len(out) >= n: break
    return [{'type': 'support', 'x': x, 'y': y, 'w': L, 'lantern': i % 2 == 0} for i, (x, y, L) in enumerate(out)]

def bfs_path(rows, a, b):
    H, W = len(rows), len(rows[0]); prev = {a: None}; q = deque([a])
    while q:
        c = q.popleft()
        if c == b: break
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (c[0] + dx, c[1] + dy)
            if 0 <= n[0] < W and 0 <= n[1] < H and n not in prev and rows[n[1]][n[0]] in '.,':
                prev[n] = c; q.append(n)
    if b not in prev: return []
    out = []; c = b
    while c: out.append(list(c)); c = prev[c]
    return out[::-1]

def decorate_cave(mid, m, seed, rails=None, cart=None):
    rng = random.Random(seed); rows = m['grid']; H, W = len(rows), len(rows[0])
    m['objects'].extend(corridor_supports(rows, rng, 4))
    if rails:
        path = bfs_path(rows, tuple(rails[0]), tuple(rails[1]))
        m['rails'] = path
        if cart: try_place(mid, m, {'type': 'minecart', 'x': cart[0], 'y': cart[1]})
    floors = [(x, y) for y in range(H) for x in range(W) if rows[y][x] in '.,' and wall_adjacent(rows, x, y)]
    rng.shuffle(floors)
    placed = {'crate': 0, 'barrel': 0, 'stalagmite': 0}
    goal = {'crate': 3, 'barrel': 2, 'stalagmite': 6}
    for (x, y) in floors:
        if all(placed[k] >= goal[k] for k in goal): break
        kind = rng.choice([k for k in goal if placed[k] < goal[k]])
        if any(abs(x - o['x']) + abs(y - o['y']) < 3 for o in m['objects'] if o['type'] in DECO_SOLID): continue
        if rows[y][x] == 'x': continue
        if try_place(mid, m, {'type': kind, 'x': x, 'y': y}): placed[kind] += 1
    # non-blocking details
    opens = [(x, y) for y in range(H) for x in range(W) if rows[y][x] in '.,' and not occupied(m, x, y)]
    rng.shuffle(opens)
    for (x, y) in opens[:8]: m['objects'].append({'type': 'deco', 'kind': 'shrooms', 'x': x, 'y': y})
    for (x, y) in opens[8:14]: m['objects'].append({'type': 'deco', 'kind': 'puddle', 'x': x, 'y': y})

def gemini_frame(m):
    T = m['tile']; w = len(m['grid'][0]) * T; h = len(m['grid']) * T
    best = None
    for name, r in [('1:1', 1), ('4:3', 4 / 3), ('3:2', 3 / 2), ('16:9', 16 / 9), ('3:4', 3 / 4), ('2:3', 2 / 3)]:
        if w / h <= r: W2, H2 = round(h * r), h
        else: W2, H2 = w, round(w / r)
        waste = W2 * H2 - w * h
        if best is None or waste < best[0]: best = (waste, name, W2, H2)
    _, name, W2, H2 = best
    px, py = (W2 - w) // 2, (H2 - h) // 2
    return {'ratio': name, 'full': [W2, H2], 'pad': [px, py]}

decorate_village(village)
decorate_cave('cave1', cave1, 101, rails=[[16, 17], [6, 17]], cart=[3, 17])
decorate_cave('cave2', cave2, 202, rails=[[9, 20], [16, 23]], cart=[8, 22])
decorate_cave('cave3', cave3, 303)
forest['flow'] = [-0.7, 0.7]; cave2['flow'] = [0, 1]; world['flow'] = [0.3, 0.1]
for _m in MAPS.values(): _m['gemini'] = gemini_frame(_m)

if __name__ == '__main__':
    allok = True
    # with the tide high, the wheel must still be reachable from the entrance
    _r = spire1['grid']; _seen = {(18, 22)}; _q = deque([(18, 22)])
    _solid = {c for o in spire1['objects'] if o['type'] in SOLID_OBJ for c in footprint(o)}
    while _q:
        _x, _y = _q.popleft()
        for _dx, _dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            _n = (_x + _dx, _y + _dy)
            if _n not in _seen and 0 <= _n[1] < len(_r) and 0 <= _n[0] < len(_r[0]) and _r[_n[1]][_n[0]] in '.,Bsx' and _n not in _solid:
                _seen.add(_n); _q.append(_n)
    _wheel_ok = any((30 + dx, 13 + dy) in _seen for dx in (0, 1) for dy in (-1, 1))
    _stairs_blocked = (18, 3) not in _seen
    print('spire1 high tide: wheel reachable', _wheel_ok, '| stairs blocked until drained', _stairs_blocked)
    allok &= _wheel_ok and _stairs_blocked
    for mid, m in MAPS.items():
        if '-q' not in sys.argv:
            print(f'\n=== {mid} ===')
            for i, r in enumerate(m['grid']): print(f'{i:2d} {r}')
        allok &= check(mid, m)
    out = 'const MAPS = ' + json.dumps(MAPS, separators=(',', ':')) + ';\n'
    open('js/maps.js', 'w').write("'use strict';\n// generated by tools/build_maps.py\n" + out)
    print('\nwrote js/maps.js', 'ALL OK' if allok else 'WITH PROBLEMS')
