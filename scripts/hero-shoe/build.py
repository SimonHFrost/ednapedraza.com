"""Makes the home hero's turning-shoe frames (js/hero-shoe.js) from the 9
studio photos "MEOW x STEVE MADDEN_GIF-01..09.jpg" (6617 x 4416).

    pip install numpy opencv-python-headless pillow
    python3 scripts/hero-shoe/build.py <folder with the 9 photos>

Writes assets/img/home/shoe/:
  back-NN.webp    frame NN around the shoe, graded to match the site's hero
                  photo (assets/img/home/hero.jpg is frame 5), inside one
                  soft-edged area shared by all frames (behind the name)
  front-NN.webp   the shoe alone where it crosses the name (in front of it)
  back-m-NN.webp  the same as back-NN for the phone photo (hero-mobile.jpg)
  front-m-NN.webp the shoe alone for phones, over the name there too
and assets/img/home/hero-recorte-mobile.webp (front-m-05 cut from
hero-mobile.jpg itself: the static phone photo's shoe in front of the name),
and prints where each sits, for the .hero-shoe rules in css/home.css.

How it works: the photos are one background with the shoe in a different
pose in each, so all 9 agree everywhere except around the shoe. The area
that changes (the shoe and its reflections on the bag and glass) is cut
from each photo, so nothing is invented. The shoe's cut-out for the name
uses GrabCut, seeded from where each photo differs from the background
the other photos agree on.

To use new photos of the same set-up: put them in a folder, run this, and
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
from masks import shoe_masks, plate_of
from cut import cutouts, fill, gapfill

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = os.path.join(ROOT, 'assets/img/home/')
OUT = os.path.join(SITE, 'shoe')
REF = 4                      # the hero photo is frame 5
PHONE_CROP = (1506, 3312)    # hero-mobile.jpg = columns 1506..4818 of a photo, full height
BAND = (0, 1000, 2600, 5100) # full-res rows/cols that hold the shoe's top (for the cut-out)
PBAND = (0, 1000, 2600, 5100) # the same for phones. Their name stays 82px from the top while the
                              # photo moves up at most 30px on short screens (css/home.css), so
                              # it never reaches below full-res row 940: the cut-out ends at 969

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

def front(graded, G, D, Band):
    # Name logo box in the 1800 x 1201 photo (css: 318, 20, 804 x 129 on a 1440 x 900 hero;
    # the photo is drawn 0.8 css px per photo px, 30.4 css px cut off at the top).
    top, bottom = int((20 + 30.4) / 0.8), int((148.9 + 30.4) / 0.8) + 4
    left, right = int(318 / 0.8), int((318 + 804.08) / 0.8) + 1
    S = 1800 / 6617
    plate, support = plate_of(Band, tol=14)
    Mf = gapfill(fill(cutouts(Band, plate, support)))
    known = support >= 3
    plate = cv2.inpaint(np.clip(plate, 0, 255).astype(np.uint8), (~known).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)
    Hh, Ww = int(round((BAND[1] - BAND[0]) * S)), int(round((BAND[3] - BAND[2]) * S)); ox = int(round(BAND[2] * S))
    # the background with no shoe, graded like the frames
    pl = D[REF].copy()
    pl[0:Hh, ox:ox + Ww] = cv2.resize(plate, (Ww, Hh), interpolation=cv2.INTER_AREA).astype(np.uint8)
    plate_g = G(pl, np.zeros(pl.shape[:2], np.uint8))
    fronts = []
    for i in range(9):
        I = Band[i].astype(np.float32); m = Mf[i]
        fg = cv2.erode(m, np.ones((5, 5))) > 0
        bgm = cv2.dilate(m, np.ones((9, 9))) == 0
        Fe = cv2.inpaint(Band[i], (~fg).astype(np.uint8) * 255, 6, cv2.INPAINT_TELEA).astype(np.float32)
        d = Fe - plate; n2 = (d * d).sum(2)
        al = np.clip(((I - plate) * d).sum(2) / np.maximum(n2, 1), 0, 1)
        al = np.where((n2 < 400) | ~known, (m > 0).astype(np.float32), al)
        alpha = np.where(fg, 1.0, np.where(bgm, 0.0, al)).astype(np.float32)
        alpha = cv2.GaussianBlur(alpha, (0, 0), 0.6)
        A = np.zeros((1201, 1800), np.float32)
        A[0:Hh, ox:ox + Ww] = cv2.resize(alpha, (Ww, Hh), interpolation=cv2.INTER_AREA)
        g = graded[i]
        a3 = A[..., None]
        clean = np.clip((g - (1 - a3) * plate_g) / np.maximum(a3, 0.15), 0, 255)
        rgb = np.where(a3 > 0.97, g, clean)
        # only where it can cover the logo; fade out just under the logo's bottom edge
        keep = np.zeros_like(A); keep[top - 2:bottom, left:right] = 1
        keep[bottom - 6:bottom, left:right] = np.linspace(1, 0, 6)[:, None]
        fronts.append((rgb, A * keep))
    ys, xs = np.where(np.stack([f[1] for f in fronts]).max(0) > 0)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    size = 0
    for i, (rgb, A) in enumerate(fronts):
        size += save(rgb[y0:y1, x0:x1], A[y0:y1, x0:x1], f'{OUT}/front-{i + 1:02d}.webp', 85)
    print('front rect', (x0, y0, x1 - x0, y1 - y0), 'total KB', size // 1024)
    return (int(x0), int(y0), int(x1 - x0), int(y1 - y0))

def front_phone(graded, G, P, PBand):
    """front-m-NN: the shoe alone in the phone photo (1080 x 1440), from its
    top down to full-res row 969, with the colours of back-m-NN so the two
    match where they overlap. The name sits between them (css/home.css)."""
    S = 1440 / 4416
    x_off = int(round((PBAND[2] - PHONE_CROP[0]) * S))
    plate, support = plate_of(PBand, tol=14)
    Mf = gapfill(fill(cutouts(PBand, plate, support, rows=(430, PBAND[1]))))
    known = support >= 3
    plate = cv2.inpaint(np.clip(plate, 0, 255).astype(np.uint8), (~known).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)
    Hh, Ww = int(round((PBAND[1] - PBAND[0]) * S)), int(round((PBAND[3] - PBAND[2]) * S))
    w = min(Ww, 1080 - x_off)   # the band runs past the phone crop's right edge
    pl = P[REF].copy()
    pl[0:Hh, x_off:x_off + w] = cv2.resize(plate, (Ww, Hh), interpolation=cv2.INTER_AREA)[:, :w].astype(np.uint8)
    plate_g = G(pl, np.zeros(pl.shape[:2], np.uint8))
    bottom = int(969 * S)
    fronts = []
    for i in range(9):
        I = PBand[i].astype(np.float32); m = Mf[i]
        fg = cv2.erode(m, np.ones((5, 5))) > 0
        bgm = cv2.dilate(m, np.ones((9, 9))) == 0
        Fe = cv2.inpaint(PBand[i], (~fg).astype(np.uint8) * 255, 6, cv2.INPAINT_TELEA).astype(np.float32)
        d = Fe - plate; n2 = (d * d).sum(2)
        al = np.clip(((I - plate) * d).sum(2) / np.maximum(n2, 1), 0, 1)
        al = np.where((n2 < 400) | ~known, (m > 0).astype(np.float32), al)
        alpha = np.where(fg, 1.0, np.where(bgm, 0.0, al)).astype(np.float32)
        alpha = cv2.GaussianBlur(alpha, (0, 0), 0.6)
        A = np.zeros((1440, 1080), np.float32)
        A[0:Hh, x_off:x_off + w] = cv2.resize(alpha, (Ww, Hh), interpolation=cv2.INTER_AREA)[:, :w]
        A[bottom:] = 0
        A[bottom - 6:bottom] *= np.linspace(1, 0, 6)[:, None]
        g = graded[i]
        a3 = A[..., None]
        clean = np.clip((g - (1 - a3) * plate_g) / np.maximum(a3, 0.15), 0, 255)
        fronts.append((np.where(a3 > 0.97, g, clean), A))
    ys, xs = np.where(np.stack([f[1] for f in fronts]).max(0) > 0)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    size = 0
    for i, (rgb, A) in enumerate(fronts):
        size += save(rgb[y0:y1, x0:x1], A[y0:y1, x0:x1], f'{OUT}/front-m-{i + 1:02d}.webp', 85)
    print('front phone rect', (x0, y0, x1 - x0, y1 - y0), 'total KB', size // 1024)
    # the static phone photo's own pixels with frame 5's cut-out, full size
    hero = cv2.imread(SITE + 'hero-mobile.jpg')[:, :, ::-1]
    A = fronts[REF][1]
    size = save(hero, A, SITE + 'hero-recorte-mobile.webp', 85)
    print('hero-recorte-mobile.webp KB', size // 1024)
    return (int(x0), int(y0), int(x1 - x0), int(y1 - y0))

def load(folder):
    files = sorted(glob.glob(os.path.join(folder, '*.jpg')))
    if len(files) != 9: sys.exit('expected 9 photos in %s, found %d' % (folder, len(files)))
    D, P, B, PB = [], [], [], []
    for f in files:
        im = cv2.imread(f)[:, :, ::-1]
        D.append(cv2.resize(im, (1800, 1201), interpolation=cv2.INTER_AREA))
        x, w = PHONE_CROP
        P.append(cv2.resize(im[:, x:x + w], (1080, 1440), interpolation=cv2.INTER_AREA))
        B.append(im[BAND[0]:BAND[1], BAND[2]:BAND[3]].copy())
        PB.append(im[PBAND[0]:PBAND[1], PBAND[2]:PBAND[3]].copy())
    return np.stack(D), np.stack(P), np.stack(B), np.stack(PB)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    D, P, Band, PBand = load(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/hero-shoe-source'))
    gD, aD, rD, GD = back('desktop', D, shoe_masks(D)[0], 'hero.jpg', '', 70)
    rF = front(gD, GD, D, Band)
    gP, aP, rP, GP = back('phone', P, shoe_masks(P)[0], 'hero-mobile.jpg', '-m', 66)
    rFP = front_phone(gP, GP, P, PBand)
    for name, (x, y, w, h), (W, H) in [('back', rD, (1800, 1201)), ('front', rF, (1800, 1201)), ('back phone', rP, (1080, 1440)), ('front phone', rFP, (1080, 1440))]:
        print('%-10s top: %.4f%%; left: %.4f%%; width: %.4f%%;' % (name, y / H * 100, x / W * 100, w / W * 100))
