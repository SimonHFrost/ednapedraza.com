import cv2, numpy as np
def shoe_region(M, grow, soft, F=None, ref=4, thr=10):
    u = (M > 0).any(0).astype(np.uint8) * 255
    if F is not None:
        b = [cv2.GaussianBlur(f.astype(np.float32), (0, 0), 1.5) for f in F]
        for i in range(len(F)):
            u |= ((np.abs(b[i] - b[ref]).max(2) > thr) * 255).astype(np.uint8)
        u = cv2.morphologyEx(u, cv2.MORPH_OPEN, np.ones((3, 3)))
    u = cv2.morphologyEx(u, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(u)
    keep = np.zeros_like(u)
    for j in range(1, n):
        if st[j, cv2.CC_STAT_AREA] > 150: keep[lab == j] = 255
    cnts, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    f = np.zeros_like(u); cv2.drawContours(f, cnts, -1, 255, -1)
    f = cv2.dilate(f, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1, 2 * grow + 1)))
    a = cv2.GaussianBlur(f.astype(np.float32) / 255, (0, 0), soft)
    a[a < 1 / 255] = 0
    return a
