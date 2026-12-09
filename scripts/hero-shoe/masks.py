# Shoe masks per frame. The photos are one background with the shoe pasted in, so
# away from the shoe all 9 frames agree. For each pixel, the background is the value
# that most frames agree on (the shoe shows different parts in each frame, so its
# values rarely agree). A frame's shoe is where it differs from that background.
import cv2, numpy as np
def plate_of(F, tol=14, rows=64):
    n, H, W, _ = F.shape
    plate = np.zeros((H, W, 3), np.float32); support = np.zeros((H, W), np.int16)
    for y in range(0, H, rows):
        f = F[:, y:y + rows].astype(np.int16)
        agree = np.stack([(np.abs(f - f[j]).max(-1) <= tol) for j in range(n)])  # j, k, h, w
        cnt = agree.sum(1)
        best = cnt.argmax(0)
        sel = np.take_along_axis(agree, best[None, None], 0)[0]  # k, h, w
        plate[y:y + rows] = (f * sel[..., None]).sum(0) / np.maximum(sel.sum(0), 1)[..., None]
        support[y:y + rows] = cnt.max(0)
    return plate, support
def shoe_masks(F, thr=40, k=5, tol=14):
    plate, support = plate_of(F, tol)
    known = support >= 2
    plate = cv2.inpaint(np.clip(plate, 0, 255).astype(np.uint8), (~known).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)
    M = []
    for f in F:
        d = np.abs(f.astype(np.float32) - plate).max(axis=2)
        m = ((d > thr) | ~known).astype(np.uint8) * 255
        m = cv2.medianBlur(m, k)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        keep = np.zeros_like(m)
        if n > 1:
            big = st[1:, cv2.CC_STAT_AREA].max()
            for j in range(1, n):
                if st[j, cv2.CC_STAT_AREA] > max(30, big * 0.002): keep[lab == j] = 255
        # fill small holes only (keep the gaps inside the strap and heel open)
        inv = 255 - keep
        n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv)
        for j in range(1, n2):
            if st2[j, cv2.CC_STAT_AREA] < 40: keep[lab2 == j] = 255
        M.append(keep)
    return np.stack(M), plate, known
