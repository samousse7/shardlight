#!/usr/bin/env python3
"""Turn a Gemini pixel-art sprite sheet into game sprites.

usage: python3 tools/make_sprites.py <id> <sheet.png> [--flip side,walk] [--preview out.png]

Heroes (kael, lyra, bram): a 3x3 sheet, read row by row:
    front, back, side | walk, idle, attack | cast, victory, kneel
Villagers: a 2x2 sheet: front, back | side, walk

Writes assets/spr/<id>_<pose>.png: background removed, scaled so the character
is about 90 px tall, one shared palette per character, clean outline, and the
body centred horizontally with the feet on the bottom row.
"""
import sys, os, cv2, numpy as np

# monster sheets: the poses are the monsters, read row by row
MONSTER_SHEETS = {
    'monsters1': ['mossblob', 'gloombat', 'frostimp', 'shardbeetle'],
    'monsters2': ['tidecrab', 'seawisp', 'barnacle', 'sireneel'],
    'colossus': ['colossus'], 'warden': ['warden'],
    'guardians': ['pyra', 'glacia', 'voltan', 'marina'],
}
GUARDIAN_IDS = {'pyra', 'glacia', 'voltan', 'marina'}
BOSSES = {'colossus', 'warden'}
# height in pixels in battle (shown at 2x, like the heroes)
MON_H = {'mossblob': 64, 'gloombat': 58, 'frostimp': 86, 'shardbeetle': 62, 'colossus': 210,
         'tidecrab': 74, 'seawisp': 74, 'barnacle': 108, 'sireneel': 118, 'warden': 212,
         'pyra': 196, 'glacia': 206, 'voltan': 220, 'marina': 220}
HERO_POSES = ['front', 'back', 'side', 'walk', 'idle', 'attack', 'cast', 'victory', 'kneel']
NPC_POSES = ['front', 'back', 'side', 'walk']
HEROES = {'kael', 'lyra', 'bram'}
# standing height in pixels for each character (front view)
HEIGHT = {'kael': 90, 'lyra': 86, 'bram': 98, 'elder': 88, 'pip': 66, 'hilda': 88, 'tobin': 88, 'mira': 86,
          'rourke': 94, 'nell': 64, 'gwen': 86, 'dorran': 90, 'hooded': 92}
# which pose sets the scale for each pose (battle poses can be drawn at another size)
REF = {'front': 'front', 'back': 'front', 'side': 'front', 'walk': 'front', 'idle': 'idle', 'attack': 'idle', 'cast': 'idle', 'victory': 'idle', 'kneel': 'idle'}
REF_H = {'front': 1.0, 'idle': 0.97}
INK = np.array([32, 16, 26], np.float32)  # BGR


def background_mask(img):
    h, w = img.shape[:2]
    border = np.concatenate([img[0], img[-1], img[:, 0], img[:, -1]]).astype(np.float32)
    bg = np.median(border, 0)
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    bgl = cv2.cvtColor(bg.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)[0, 0]
    near = (np.linalg.norm(lab - bgl, axis=2) < 14).astype(np.uint8)
    n, lab_cc = cv2.connectedComponents(near, connectivity=4)
    edge = set(np.unique(np.concatenate([lab_cc[0], lab_cc[-1], lab_cc[:, 0], lab_cc[:, -1]]))) - {0}
    bgm = np.isin(lab_cc, list(edge)) & (near > 0)
    # enclosed gaps (between an arm and the body, inside a cloak) that are exactly the background colour
    d = np.linalg.norm(lab - bgl, axis=2)
    nc, cc2, st, _ = cv2.connectedComponentsWithStats(near, connectivity=4)
    for i in range(1, nc):
        if i in edge or st[i, 4] < 150: continue
        reg = cc2 == i
        if d[reg].mean() < 4.5: bgm |= reg
    return ~bgm


def find_figures(fg, count):
    h, w = fg.shape
    m = fg.astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    k = max(3, int(h * 0.012))
    merged = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    n, cc, stats, cent = cv2.connectedComponentsWithStats(merged, connectivity=8)
    comps = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > h * w * 0.002]
    comps.sort(key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    comps = comps[:count]
    if len(comps) < count:
        raise SystemExit(f'found {len(comps)} figures, expected {count}: the poses may touch each other')
    # rows by vertical gaps, then left to right
    comps.sort(key=lambda i: cent[i][1])
    rows, cur = [], [comps[0]]
    for i in comps[1:]:
        if cent[i][1] - cent[cur[-1]][1] > h * 0.18: rows.append(cur); cur = [i]
        else: cur.append(i)
    rows.append(cur)
    order = [i for r in rows for i in sorted(r, key=lambda i: cent[i][0])]
    out = []
    for i in order:
        x, y, ww, hh = stats[i, :4]
        region = (cc == i)
        mask = (m > 0) & region
        ys, xs = np.where(mask)
        out.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, mask))
    return out


def downscale(rgb, alpha, s):
    h, w = alpha.shape
    nw, nh = max(1, round(w * s)), max(1, round(h * s))
    a = alpha.astype(np.float32) / 255
    pre = rgb.astype(np.float32) * a[..., None]
    pre_s = cv2.resize(pre, (nw, nh), interpolation=cv2.INTER_AREA)
    a_s = cv2.resize(a, (nw, nh), interpolation=cv2.INTER_AREA)
    col = pre_s / np.maximum(a_s[..., None], 1e-4)
    return np.clip(col, 0, 255), a_s


def main():
    args = sys.argv[1:]
    prev = None
    flip = set()
    if '--flip' in args:
        i = args.index('--flip'); flip = set(args[i + 1].split(',')); del args[i:i + 2]
    if '--preview' in args:
        i = args.index('--preview'); prev = args[i + 1]; del args[i:i + 2]
    sid, src = args[0], args[1]
    monster = sid in MONSTER_SHEETS
    poses = MONSTER_SHEETS[sid] if monster else HERO_POSES if sid in HEROES else NPC_POSES
    img = cv2.imread(src, cv2.IMREAD_COLOR)
    if img is None: raise SystemExit('cannot read ' + src)
    fg = background_mask(img)
    # trim the anti-aliased rim that still carries background colour
    e = max(2, round(img.shape[0] / 420))
    fg = cv2.erode(fg.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * e + 1, 2 * e + 1))) > 0
    figs = find_figures(fg, len(poses))
    crops = {}
    for pose, (x0, y0, x1, y1, mask) in zip(poses, figs):
        c, m = img[y0:y1, x0:x1], (mask[y0:y1, x0:x1] * 255).astype(np.uint8)
        if pose in flip: c, m = c[:, ::-1], m[:, ::-1]   # pose drawn facing right: turn it to face left
        crops[pose] = (c, m)
    target = HEIGHT.get(sid, 88)
    small = {}
    for pose in poses:
        if monster: s = MON_H[pose] / crops[pose][1].shape[0]
        else:
            ref = REF[pose] if REF[pose] in crops else 'front'
            s = target * REF_H[ref] / crops[ref][1].shape[0]
        col, a = downscale(crops[pose][0], crops[pose][1], s)
        small[pose] = (col, a)
    # one palette for the whole character (monsters: one palette each)
    def palette(groups):
        allpx = np.concatenate([c[a > 0.5] for c, a in groups]).astype(np.float32)
        lab_all = cv2.cvtColor(allpx.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
        K = min(40, max(8, len(lab_all) // 40))
        _, _, cen = cv2.kmeans(lab_all, K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5), 3, cv2.KMEANS_PP_CENTERS)
        return cen, cv2.cvtColor(cen.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_LAB2BGR).reshape(-1, 3).astype(np.float32)
    shared = None if monster else palette(list(small.values()))
    os.makedirs('assets/spr', exist_ok=True)
    sheet = []
    for pose in poses:
        col, a = small[pose]
        centers, pal_bgr = shared or palette([small[pose]])
        h, w = a.shape
        op = a > 0.5
        lab = cv2.cvtColor(np.clip(col, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
        idx = np.argmin(((lab[:, None, :] - centers[None, :, :]) ** 2).sum(2), 1)
        q = pal_bgr[idx].reshape(h, w, 3)
        # drop lonely pixels and tiny detached specks
        nb = cv2.filter2D(op.astype(np.float32), -1, np.ones((3, 3), np.float32), borderType=cv2.BORDER_CONSTANT) - op
        op = op & (nb >= 2)
        ncc, lab_cc, st_cc, _ = cv2.connectedComponentsWithStats(op.astype(np.uint8), connectivity=8)
        for ci in range(1, ncc):
            if st_cc[ci, 4] < 10: op[lab_cc == ci] = False
        # pad so outlines fit, then outline edges that are not already dark
        P = 2
        q = cv2.copyMakeBorder(q, P, P, P, P, cv2.BORDER_CONSTANT, value=0)
        op = cv2.copyMakeBorder(op.astype(np.uint8), P, P, P, P, cv2.BORDER_CONSTANT, value=0).astype(bool)
        lum = (q @ np.array([0.114, 0.587, 0.299], np.float32)) / 255
        out_a = op.copy(); out_c = q.copy()
        H2, W2 = op.shape
        for y in range(H2):
            for x in range(W2):
                if op[y, x]: continue
                best = None
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W2 and 0 <= ny < H2 and op[ny, nx] and lum[ny, nx] > 0.22:
                        if best is None or lum[ny, nx] < lum[best]: best = (ny, nx)
                if best is not None:
                    out_a[y, x] = True; out_c[y, x] = q[best] * 0.35 + INK * 0.65
        # trim, then centre the body (feet) horizontally
        ys, xs = np.where(out_a)
        out_c = out_c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; out_a = out_a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        hh, ww = out_a.shape
        feet = out_a[int(hh * 0.72):]
        fx = np.where(feet.any(0))[0]
        cx = (fx.min() + fx.max() + 1) / 2 if len(fx) else ww / 2
        half = int(np.ceil(max(cx, ww - cx)))
        left = half - int(round(cx))
        canvas = np.zeros((hh, half * 2, 4), np.uint8)
        canvas[:, left:left + ww, :3] = np.clip(out_c, 0, 255).astype(np.uint8)
        canvas[:, left:left + ww, 3] = out_a * 255
        if monster:
            # monsters: keep the whole silhouette centred, named like the game's art keys
            canvas = np.zeros((hh, ww, 4), np.uint8); canvas[:, :, :3] = np.clip(out_c, 0, 255).astype(np.uint8); canvas[:, :, 3] = out_a * 255
            name = ('guardian_' if pose in GUARDIAN_IDS else 'boss_' if pose in BOSSES else 'enemy_') + pose
        else: name = f'{sid}_{pose}'
        cv2.imwrite(f'assets/spr/{name}.png', canvas)
        sheet.append(canvas)
        print(f'{name}: {canvas.shape[1]}x{canvas.shape[0]}')
    if prev:
        S = 4; hmax = max(c.shape[0] for c in sheet); wsum = sum(c.shape[1] + 10 for c in sheet)
        board = np.full((hmax * S + 20, wsum * S + 20, 3), (70, 90, 74), np.uint8)
        x = 10
        for c in sheet:
            big = cv2.resize(c, None, fx=S, fy=S, interpolation=cv2.INTER_NEAREST)
            y = 10 + (hmax - c.shape[0]) * S
            a = big[..., 3:] / 255.0
            board[y:y + big.shape[0], x:x + big.shape[1]] = (big[..., :3] * a + board[y:y + big.shape[0], x:x + big.shape[1]] * (1 - a)).astype(np.uint8)
            x += (c.shape[1] + 10) * S
        cv2.imwrite(prev, board)


if __name__ == '__main__':
    main()
