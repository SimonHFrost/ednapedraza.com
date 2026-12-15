"""Cuts the floating shoe out of each of the 9 studio photos with the
BiRefNet background-removal model, for build.py's front-NN layers (the shoe
on top of the EDNA PEDRAZA name). Run it once before build.py:

    pip install "rembg[cpu]" opencv-python-headless
    python3 scripts/hero-shoe/segment.py <folder with the 9 photos>

Writes <folder>/masks/01.png .. 09.png: the shoe's alpha (0-255) inside the
SEG area of each photo. The model (about 1 GB) downloads on the first run.
Each photo runs in its own process, because the model holds several GB of
memory and does not give it back between photos.
"""
import sys, os, glob, subprocess
SEG = (300, 3300, 2500, 5100)  # full-res rows/cols that hold the floating shoe in all 9 photos

def one(path, out):
    import cv2, numpy as np
    from PIL import Image
    from rembg import new_session, remove
    y0, y1, x0, x1 = SEG
    im = np.ascontiguousarray(cv2.imread(path)[y0:y1, x0:x1, ::-1])
    m = remove(Image.fromarray(im), session=new_session('birefnet-general'), only_mask=True)
    m.save(out)

if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == '--one':
        one(sys.argv[2], sys.argv[3]); sys.exit()
    folder = sys.argv[1]
    files = sorted(glob.glob(os.path.join(folder, '*.jpg')))
    if len(files) != 9: sys.exit('expected 9 photos in %s, found %d' % (folder, len(files)))
    os.makedirs(os.path.join(folder, 'masks'), exist_ok=True)
    for i, f in enumerate(files):
        out = os.path.join(folder, 'masks', '%02d.png' % (i + 1))
        subprocess.run([sys.executable, os.path.abspath(__file__), '--one', f, out], check=True)
        print('mask', out, flush=True)
