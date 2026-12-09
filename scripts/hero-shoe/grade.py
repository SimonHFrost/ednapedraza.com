# Colour grade as a 3D lookup table fitted from one photo to its graded copy.
import cv2, numpy as np, sys
N = 17
def fit_lut(src, dst):
    idx = np.clip(np.round(src / 255 * (N - 1)).astype(int), 0, N - 1)
    flat = (idx[..., 0] * N * N + idx[..., 1] * N + idx[..., 2]).ravel()
    cnt = np.bincount(flat, minlength=N ** 3)
    lut = np.zeros((N ** 3, 3))
    for c in range(3): lut[:, c] = np.bincount(flat, weights=dst[..., c].ravel(), minlength=N ** 3)
    grid = np.stack(np.meshgrid(*[np.linspace(0, 255, N)] * 3, indexing='ij'), -1).reshape(-1, 3)
    known = cnt > 20
    lut = np.where(known[:, None], lut / np.maximum(cnt, 1)[:, None], np.nan)
    # fill empty bins from the nearest known bin's offset
    kg, kv = grid[known], (lut[known] - grid[known])
    for i in np.where(~known)[0]:
        d = ((kg - grid[i]) ** 2).sum(1); j = np.argsort(d)[:4]; w = 1 / (np.sqrt(d[j]) + 1)
        lut[i] = grid[i] + (kv[j] * w[:, None]).sum(0) / w.sum()
    return lut
def apply_lut(img, lut):
    x = img.astype(np.float32) / 255 * (N - 1); i0 = np.clip(np.floor(x).astype(int), 0, N - 2); t = x - i0
    L = lut.reshape(N, N, N, 3); out = 0
    for dr in (0, 1):
        for dg in (0, 1):
            for db in (0, 1):
                w = (t[..., 0] if dr else 1 - t[..., 0]) * (t[..., 1] if dg else 1 - t[..., 1]) * (t[..., 2] if db else 1 - t[..., 2])
                out = out + w[..., None] * L[i0[..., 0] + dr, i0[..., 1] + dg, i0[..., 2] + db]
    return out
def usm(img, sigma, amount):
    return img + amount * (img - cv2.GaussianBlur(img, (0, 0), sigma))
