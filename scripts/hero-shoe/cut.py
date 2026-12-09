# Strap cut-outs in the logo band: GrabCut seeded from where the frame clearly
# differs from / matches the agreed background.
import cv2, numpy as np
def cutouts(Band, plate, support, rows=(430, 900)):
    r0, r1 = rows
    out = []
    for i in range(len(Band)):
        I = Band[i, r0:r1]
        P = plate[r0:r1]; S = support[r0:r1]
        d = np.abs(I.astype(np.float32) - P).max(2)
        rough = (d > 40).astype(np.uint8)
        rough = cv2.morphologyEx(rough, cv2.MORPH_OPEN, np.ones((5, 5)))
        near = cv2.dilate(rough, np.ones((61, 61))) > 0
        mask = np.full(d.shape, cv2.GC_PR_BGD, np.uint8)
        mask[~near] = cv2.GC_BGD
        mask[(d < 12) & (S >= 3) & ~cv2.dilate(rough, np.ones((15, 15))).astype(bool)] = cv2.GC_BGD
        mask[rough > 0] = cv2.GC_PR_FGD
        sure = (d > 90) & (S >= 4)
        hsv = cv2.cvtColor(I, cv2.COLOR_RGB2HSV)
        sure |= (hsv[..., 2] < 70) & (rough > 0)   # the black lining
        mask[cv2.erode(sure.astype(np.uint8), np.ones((3, 3))) > 0] = cv2.GC_FGD
        bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
        cv2.grabCut(np.ascontiguousarray(I[:, :, ::-1]), mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
        m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8) * 255
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3)))
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        keep = np.zeros_like(m)
        for j in range(1, n):
            if st[j, cv2.CC_STAT_AREA] > 400: keep[lab == j] = 255
        full = np.zeros(Band.shape[1:3], np.uint8); full[r0:r1] = keep
        out.append(full)
    return np.stack(out)

def fill(M):
    out = []
    for m in M:
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
        inv = 255 - m; n, lab, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
        for j in range(1, n):
            if st[j, cv2.CC_STAT_AREA] < 2500: m[lab == j] = 255
        out.append(m)
    return np.stack(out)

def gapfill(M, gap=48):
    """Fills short gaps along rows and columns (highlights on the silver strap
    that look like the white squares behind), but not the wide gap inside the
    strap's loop."""
    out = []
    for m in M:
        b = m > 0
        f = b.copy()
        for arr, res in ((b, f), (b.T, f.T)):
            for r in range(arr.shape[0]):
                row = arr[r]
                idx = np.flatnonzero(row)
                if len(idx) < 2: continue
                d = np.diff(idx)
                for k in np.flatnonzero((d > 1) & (d <= gap)):
                    res[r, idx[k]:idx[k + 1]] = True
        out.append(f.astype(np.uint8) * 255)
    return np.stack(out)
