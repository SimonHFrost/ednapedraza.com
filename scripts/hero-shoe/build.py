"""Makes the home hero's turning-shoe frames (js/hero-shoe.js) from the 9
studio photos "MEOW x STEVE MADDEN_GIF-01..09.jpg" (6617 x 4416).

    pip install numpy opencv-python-headless pillow
    python3 scripts/hero-shoe/segment.py <folder with the 9 photos>   (once)
    python3 scripts/hero-shoe/build.py <folder with the 9 photos>

Writes assets/img/home/shoe/:
  back-NN.webp    frame NN around the shoe, graded to match the site's hero
                  photo (assets/img/home/hero.jpg is frame 5), inside one
                  soft-edged area shared by all frames (behind the name)
  front-NN.webp   the whole shoe alone, the same pixels, on top of the name
  back-m-NN.webp  the same as back-NN for the phone photo (hero-mobile.jpg)
  front-m-NN.webp the same as front-NN for the phone photo
and assets/img/home/hero-recorte-mobile.webp (front-m-05's cut-out on
hero-mobile.jpg itself: the static phone photo's shoe on top of the name),
and prints where each sits, for the .hero-shoe rules in css/home.css.

How it works: the photos are one background with the shoe in a different
pose in each, so all 9 agree everywhere except around the shoe. The area
that changes (the shoe and its reflections on the bag and glass) is cut
from each photo, so nothing is invented. The shoe itself is cut out by
the BiRefNet background-removal model (segment.py), which keeps the strap's
edges and the gaps inside its loop clean, so the name shows through only
where the photo's background does.

To use new photos of the same set-up: put them in a folder, run both scripts, and
update the percentages in css/home.css if the printed rectangles changed.
If the hero photo itself changes, keep it as one of the frames (REF below)
and re-export hero.jpg / hero-mobile.jpg from that frame first.
"""
import sys, os, glob, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2, numpy as np
from PIL import Image
from grade import fit_lut, apply_lut
from region import shoe_region
from masks import shoe_masks

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = os.path.join(ROOT, 'assets/img/home/')
OUT = os.path.join(SITE, 'shoe')
REF = 4                      # the hero photo is frame 5
PHONE_CROP = (1506, 3312)    # hero-mobile.jpg = columns 1506..4818 of a photo, full height
from segment import SEG       # where segment.py's masks sit in the photos

def feats(g):
    X = []
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            X.append(np.roll(np.roll(g, dy, 0), dx, 1))
    for s in [4, 12, 30]: X.append(cv2.GaussianBlur(g, (0, 0), s))
    X.append(np.ones_like(g))
    return X

def grader(F, M, hero):
    m = M[REF] > 0
    lut_bg = fit_lut(F[REF][~m][None].astype(np.float32), hero[~m][None])
    lut_sh = fit_lut(F[REF][m][None].astype(np.float32), hero[m][None])
    def colour(f, mask):
        a = cv2.GaussianBlur(cv2.erode(mask, np.ones((5, 5))) / 255., (0, 0), 1.5)[..., None]
        return (apply_lut(f, lut_bg) * (1 - a) + apply_lut(f, lut_sh) * a).astype(np.float32)
    g = colour(F[REF], M[REF])
    rng = np.random.default_rng(0)
    ys = rng.integers(40, g.shape[0] - 40, 60000); xs = rng.integers(40, g.shape[1] - 40, 60000)
    W = []
    for c in range(3):
        X = feats(g[..., c]); A = np.stack([x[ys, xs] for x in X], 1)
        W.append(np.linalg.lstsq(A, hero[ys, xs, c], rcond=None)[0])
    def filt(g):
        out = np.zeros_like(g)
        for c in range(3): out[..., c] = sum(w * x for w, x in zip(W[c], feats(g[..., c])))
        return out
    return lambda f, mask: np.clip(filt(colour(f, mask)), 0, 255)

def save(rgb, alpha, path, q):
    rgba = np.dstack([rgb.astype(np.uint8), np.clip(alpha * 255 + .5, 0, 255).astype(np.uint8)])
    rgba[..., :3][rgba[..., 3] == 0] = 0
    Image.fromarray(rgba, 'RGBA').save(path, 'WEBP', quality=q, method=6, alpha_quality=70)
    return os.path.getsize(path)

def back(name, F, M, hero_file, suffix, q):
    hero = cv2.imread(SITE + hero_file)[:, :, ::-1].astype(np.float32)
    G = grader(F, M, hero)
    a = shoe_region(M, 10, 5, F, REF, 12)
    ys, xs = np.where(a > 0); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    graded, size = [], 0
    for i in range(9):
        g = G(F[i], M[i]); graded.append(g)
        size += save(g[y0:y1, x0:x1], a[y0:y1, x0:x1], f'{OUT}/back{suffix}-{i + 1:02d}.webp', q)
    print(name, 'back rect', (x0, y0, x1 - x0, y1 - y0), 'total KB', size // 1024)
    return graded, a, (int(x0), int(y0), int(x1 - x0), int(y1 - y0)), G

def front(name, graded, G, F, M, plate, masks, crop, size, suffix, q, reach=12):
    """front{suffix}-NN: the whole floating shoe alone, from segment.py's
    masks, drawn on top of the name. Its colours are the frame's own
    (graded like back-NN), with the background taken out of its soft edge."""
    x, w = crop; Wo, Ho = size
    plate_g = G(np.clip(plate, 0, 255).astype(np.uint8), np.zeros(plate.shape[:2], np.uint8))
    y0, y1, x0, x1 = SEG
    canvas = np.zeros((4416, 6617), np.uint8)
    alphas = []
    for i in range(9):
        canvas[y0:y1, x0:x1] = masks[i]
        alphas.append(cv2.resize(canvas[:, x:x + w], (Wo, Ho), interpolation=cv2.INTER_AREA).astype(np.float32) / 255)
    fronts = []
    for i in range(9):
        A = alphas[i]
        # Only the shoe that turns: the model also takes bits of the still life
        # around it (a celery leaf by the heel, the bag under the toe, the cloth
        # in the narrow top of the strap's loop). Those look the same in at
        # least two of the other photos where the model sees no shoe there.
        same = np.zeros(A.shape, np.uint8)
        for k in range(9):
            if k != i: same += (alphas[k] < .05) & (np.abs(F[i].astype(np.int16) - F[k]).max(2) < 12)
        still = cv2.morphologyEx(((same >= 2) & (A > .5)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5)))
        A *= 1 - cv2.GaussianBlur(cv2.dilate(still, np.ones((3, 3))).astype(np.float32), (0, 0), 1)
        # The bag's reflections change from photo to photo, so where the toe
        # meets it that test is not enough: keep only what is near where this
        # photo clearly differs from the background (M: the shoe, with holes
        # where its dark lining is in the same place in several photos; those
        # holes are filled, as nothing outside the shoe is enclosed by it).
        near = cv2.dilate(M[i], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1, 2 * reach + 1)))
        out = np.pad(near, 1); cv2.floodFill(out, None, (0, 0), 128)
        near[out[1:-1, 1:-1] != 128] = 255
        A *= cv2.GaussianBlur(near.astype(np.float32) / 255, (0, 0), 2)
        # and the shoe is one piece: drop whatever is left apart from it
        n, lab, st, _ = cv2.connectedComponentsWithStats((A > .5).astype(np.uint8))
        if n > 1:
            shoe = 1 + st[1:, cv2.CC_STAT_AREA].argmax()
            A[cv2.dilate((lab == shoe).astype(np.uint8), np.ones((5, 5))) == 0] = 0
        A[A < 4 / 255] = 0
        g = graded[i]; a3 = A[..., None]
        clean = np.clip((g - (1 - a3) * plate_g) / np.maximum(a3, 0.15), 0, 255)
        fronts.append((np.where(a3 > 0.97, g, clean), A))
    ys, xs = np.where(np.stack([f[1] for f in fronts]).max(0) > 0)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    total = 0
    for i, (rgb, A) in enumerate(fronts):
        total += save(rgb[y0:y1, x0:x1], A[y0:y1, x0:x1], f'{OUT}/front{suffix}-{i + 1:02d}.webp', q)
    print(name, 'front rect', (x0, y0, x1 - x0, y1 - y0), 'total KB', total // 1024)
    return fronts, (int(x0), int(y0), int(x1 - x0), int(y1 - y0))

def recorte_phone(fronts):
    """hero-recorte-mobile.webp: the static phone photo's own pixels with
    frame 5's cut-out, full size: its shoe on top of the name."""
    hero = cv2.imread(SITE + 'hero-mobile.jpg')[:, :, ::-1]
    total = save(hero, fronts[REF][1], SITE + 'hero-recorte-mobile.webp', 80)
    print('hero-recorte-mobile.webp KB', total // 1024)

def load(folder):
    files = sorted(glob.glob(os.path.join(folder, '*.jpg')))
    if len(files) != 9: sys.exit('expected 9 photos in %s, found %d' % (folder, len(files)))
    masks = sorted(glob.glob(os.path.join(folder, 'masks', '*.png')))
    if len(masks) != 9: sys.exit('no shoe masks in %s/masks: run segment.py on the folder first' % folder)
    D, P = [], []
    for f in files:
        im = cv2.imread(f)[:, :, ::-1]
        D.append(cv2.resize(im, (1800, 1201), interpolation=cv2.INTER_AREA))
        x, w = PHONE_CROP
        P.append(cv2.resize(im[:, x:x + w], (1080, 1440), interpolation=cv2.INTER_AREA))
    S = [cv2.imread(m, cv2.IMREAD_GRAYSCALE) for m in masks]
    return np.stack(D), np.stack(P), S

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    D, P, S = load(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/hero-shoe-source'))
    MD, plD, _ = shoe_masks(D)
    gD, aD, rD, GD = back('desktop', D, MD, 'hero.jpg', '', 70)
    _, rF = front("desktop", gD, GD, D, MD, plD, S, (0, 6617), (1800, 1201), '', 75)
    del D, gD
    MP, plP, _ = shoe_masks(P)
    gP, aP, rP, GP = back('phone', P, MP, 'hero-mobile.jpg', '-m', 66)
    fP, rFP = front("phone", gP, GP, P, MP, plP, S, PHONE_CROP, (1080, 1440), '-m', 75)
    recorte_phone(fP)
    for name, (x, y, w, h), (W, H) in [('back', rD, (1800, 1201)), ('front', rF, (1800, 1201)), ('back phone', rP, (1080, 1440)), ('front phone', rFP, (1080, 1440))]:
        print('%-11s top: %.4f%%; left: %.4f%%; width: %.4f%%;' % (name, y / H * 100, x / W * 100, w / W * 100))
