#!/usr/bin/env python3
"""Align a Gemini repaint onto the exported layout, then save it as assets/map_<id>.jpg
usage: python3 tools/align_gemini.py <map_id> <gemini_image>"""
import sys, json, cv2, numpy as np

def load_maps():
    s = open('js/maps.js').read()
    return json.loads(s[s.index('{'):s.rindex(';')])

def align(mid, src):
    lay = cv2.imread(f'gemini/layout_{mid}.jpg')
    gem = cv2.imread(src)
    H, W = lay.shape[:2]
    g0 = cv2.resize(gem, (W, H), interpolation=cv2.INTER_AREA)
    k = 0.25
    def prep(im):
        g = cv2.cvtColor(cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        return cv2.GaussianBlur(g, (0, 0), 2.0)
    a, b = prep(lay), prep(g0)
    def score(x, y): return float(np.corrcoef(x.ravel(), y.ravel())[0, 1])
    before = score(a, b)
    warp = np.eye(2, 3, dtype=np.float32)
    try:
        _, warp = cv2.findTransformECC(a, b, warp, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), None, 5)
    except cv2.error as e:
        print(mid, 'ECC failed, keeping plain stretch', e)
    full = warp.copy(); full[:, 2] /= k
    out = cv2.warpAffine(g0, full, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT_101)
    valid = cv2.warpAffine(np.full((H, W), 255, np.uint8), full, (W, H), flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    if (valid < 255).any():
        out = fill_edges(mid, out, valid)
    after = score(a, prep(out))
    return lay, out, before, after, full

SOLID_CH = {'village': 'T', 'forest': 'T', 'world': 'M', 'cave': '#'}

def fill_edges(mid, img, valid):
    # strips the repaint did not cover get rock/tree texture from a fully solid patch of the same painting
    M = load_maps(); m = M[mid]; T = m['tile']; px, py = m['gemini']['pad']
    rows = m['grid']; Ht, Wt = len(rows), len(rows[0]); ch = SOLID_CH[m['tileset']]
    best = None
    for size in (5, 4, 3, 2):
        for y in range(1, Ht - size - 1):
            for x in range(1, Wt - size - 1):
                if all(rows[y + j][x + i] == ch for j in range(-1, size + 1) for i in range(-1, size + 1)):
                    if valid[py + y * T:py + (y + size) * T, px + x * T:px + (x + size) * T].min() == 255:
                        best = (x, y, size); break
            if best: break
        if best: break
    if not best:
        print(mid, 'no solid patch found, keeping mirrored edges'); return img
    x, y, n = best
    patch = img[py + y * T:py + (y + n) * T, px + x * T:px + (x + n) * T]
    ph, pw = patch.shape[:2]
    H, W = img.shape[:2]
    # overlapping, cross-faded copies (no mirroring, so no symmetric shapes)
    ov = max(16, min(ph, pw) // 4)
    rx = np.ones(pw, np.float32); rx[:ov] = np.linspace(0, 1, ov); ry = np.ones(ph, np.float32); ry[:ov] = np.linspace(0, 1, ov)
    tex = np.zeros((H + ph, W + pw, 3), np.float32); acc = np.zeros((H + ph, W + pw, 1), np.float32)
    rng = np.random.default_rng(7)
    for ty in range(0, H, ph - ov):
        for tx in range(0, W, pw - ov):
            pc = patch if rng.random() < 0.5 else patch[:, ::-1]
            a = ((ry if ty else np.ones(ph, np.float32))[:, None] * (rx if tx else np.ones(pw, np.float32))[None, :])[..., None]
            tex[ty:ty + ph, tx:tx + pw] = tex[ty:ty + ph, tx:tx + pw] * (1 - a) + pc * a
    tex = tex[:H, :W]
    mask = cv2.erode(valid, np.ones((9, 9), np.uint8))
    mask = cv2.GaussianBlur(mask, (0, 0), 10).astype(np.float32)[..., None] / 255
    print(f'{mid}: filled {int((valid < 255).sum())} edge pixels from solid patch at tile {x},{y} ({n}x{n})')
    return (img * mask + tex * (1 - mask)).astype(np.uint8)

def overlay(mid, img, M):
    m = M[mid]; T = m['tile']; px, py = m['gemini']['pad']
    rows = m['grid']; H, W = len(rows), len(rows[0])
    solid_k = {'village': '~Tt', 'forest': '~Tr', 'world': 'M~FtZ', 'cave': '#~c'}[m['tileset']]
    ov = img.copy()
    for y in range(H):
        for x in range(W):
            solid = rows[y][x] in solid_k
            if solid:
                cv2.rectangle(ov, (px + x * T, py + y * T), (px + (x + 1) * T - 1, py + (y + 1) * T - 1), (40, 40, 255), -1)
    for o in m['objects']:
        if o['type'] in ('house', 'heart', 'stall', 'well', 'barrel', 'crate', 'bench', 'flowerbed', 'fence', 'cart', 'minecart', 'stalagmite', 'lift', 'boss'):
            cv2.rectangle(ov, (px + o['x'] * T, py + o['y'] * T), (px + (o['x'] + o.get('w', 1)) * T - 1, py + (o['y'] + o.get('h', 1)) * T - 1), (255, 80, 40), -1)
    return cv2.addWeighted(ov, 0.32, img, 0.68, 0)

if __name__ == '__main__':
    M = load_maps()
    mid, src = sys.argv[1], sys.argv[2]
    lay, out, before, after, full = align(mid, src)
    print(f'{mid}: match {before:.3f} -> {after:.3f}  scale x{full[0,0]:.3f} y{full[1,1]:.3f} shift {full[0,2]:.0f},{full[1,2]:.0f}')
    cv2.imwrite(f'assets/map_{mid}.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 90])
    ov = overlay(mid, out, M)
    cv2.imwrite(f'/tmp/gem/check_{mid}.jpg', cv2.resize(ov, None, fx=0.5, fy=0.5), [cv2.IMWRITE_JPEG_QUALITY, 85])
