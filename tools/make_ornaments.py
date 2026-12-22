#!/usr/bin/env python3
# Turn a Gemini "ornaments" sheet (corner on top, crest in the middle, border strip at the bottom,
# on a white background) into assets/ui/orn_corner.png, orn_crest.png and orn_strip.png.
#   python3 tools/make_ornaments.py gemini/sheets/ornaments.jpg
import sys, os
import numpy as np, cv2

def main(path):
    img = cv2.imread(path, cv2.IMREAD_COLOR)
    h, w = img.shape[:2]
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    border = np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3), lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((lab - bg) ** 2).sum(axis=2))
    near = (dist < 12).astype(np.uint8)
    # background = near-white connected to the edges, plus enclosed near-white holes (inside spirals)
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(near, 4)
    edge = set(np.unique(np.concatenate([lbl[0], lbl[-1], lbl[:, 0], lbl[:, -1]])))
    bgmask = np.isin(lbl, list(edge)) & (near > 0)
    for i in range(1, n):
        if i in edge: continue
        m = lbl == i
        if stats[i, cv2.CC_STAT_AREA] > 25 and dist[m].mean() < 7: bgmask |= m
    fg = (~bgmask).astype(np.uint8)
    # drop specks
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 30: fg[lbl == i] = 0
    # soft edge alpha
    alpha = np.clip((dist - 4) / 14, 0, 1)
    inner = cv2.erode(fg, np.ones((3, 3), np.uint8), iterations=2)
    alpha = np.where(inner > 0, 1.0, alpha) * fg
    a8 = (alpha * 255).astype(np.uint8)
    rgba = np.dstack([img, a8])
    # group the pieces: dilate so dots and gems join their ornament, then keep the 3 biggest groups
    grp = cv2.dilate(fg, np.ones((15, 15), np.uint8))
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(grp, 8)
    groups = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])[:3]
    if len(groups) < 3: sys.exit(f'Expected 3 separate elements, found {len(groups)}. Ask Gemini to keep them apart.')
    boxes = {i: (stats[i, 0], stats[i, 1], stats[i, 2], stats[i, 3]) for i in groups}
    strip = max(groups, key=lambda i: boxes[i][2] / max(1, boxes[i][3]))
    rest = [i for i in groups if i != strip]
    corner = min(rest, key=lambda i: boxes[i][0] + boxes[i][1])
    crest = [i for i in rest if i != corner][0]
    os.makedirs('assets/ui', exist_ok=True)
    for gi, name in [(corner, 'corner'), (crest, 'crest'), (strip, 'strip')]:
        mask = (lbl == gi) & (fg > 0)
        ys, xs = np.where(mask)
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        part = rgba.copy(); part[:, :, 3] = np.where(lbl == gi, part[:, :, 3], 0)
        crop = part[max(0, y0 - 3):y1 + 4, max(0, x0 - 3):x1 + 4]
        if name == 'strip':
            # find the repeat length and keep whole repeats from the middle so it tiles
            gray = cv2.cvtColor(np.ascontiguousarray(crop[:, :, :3]), cv2.COLOR_BGR2GRAY).astype(np.float32)
            prof = gray.mean(axis=0); prof -= prof.mean()
            best, bp = None, None
            for p in range(60, min(700, len(prof) // 3)):
                a_, b_ = prof[:-p], prof[p:]
                if a_.std() < 1e-3 or b_.std() < 1e-3: continue
                c = np.corrcoef(a_, b_)[0, 1]
                if best is None or c > best + 0.02: best, bp = c, p
            reps = max(1, 240 // bp)
            mid = len(prof) // 2 - (reps * bp) // 2
            crop = crop[:, mid:mid + reps * bp]
            print(f'strip repeat {bp}px x{reps} (match {best:.2f})')
        target = {'corner': 420, 'crest': 720}.get(name)
        if target and crop.shape[1] > target:
            crop = cv2.resize(crop, (target, round(crop.shape[0] * target / crop.shape[1])), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'assets/ui/orn_{name}.png', crop)
        print(name, crop.shape[1], 'x', crop.shape[0])

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'gemini/sheets/ornaments.jpg')
