"""Cuts the from-behind photo into the layers of the stealth scene, and prepares the talk photo.
Usage: python scripts/photo-layers.py back.jpg back-mask.png talk.jpg   (needs numpy and pillow)"""
import sys
import numpy as np
from PIL import Image, ImageFilter

BACK, MASK, TALK = sys.argv[1:4]
OUT = 'public/images/me/'
rng = np.random.default_rng(3)


def blur(x, r):
    """Gaussian blur of a 0..255 plane, or of every plane of an image."""
    if x.ndim == 3:
        return np.stack([blur(x[..., c], r) for c in range(x.shape[2])], -1)
    return np.asarray(Image.fromarray(x.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float)


def grain(a, s):
    n = blur(128 + rng.normal(0, s, a.shape[:2]) * 1.7, .7) - 128
    return np.clip(a + n[..., None], 0, 255)


def save(a, name, q, size=None):
    im = Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA' if a.shape[2] == 4 else 'RGB')
    (im.resize(size, Image.LANCZOS) if size else im).save(OUT + name, quality=q, method=6)


def double(path):
    im = Image.open(path).convert('RGB')
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 70, 2))
    return np.asarray(im, float)


a = double(BACK)
h, w = a.shape[:2]
soft = Image.open(MASK).convert('L').resize((w, h), Image.BICUBIC)

# The room: a little deeper and cooler, to sit on the black page.
room = 255 * (a * np.array([.93, .96, 1.02]) / 255).clip(0, 1) ** 1.12
save(grain(room, 5), 'back-room.webp', 80)

# The room gone dark, with the figure filled from its surroundings so nothing doubles behind it.
keep = 255 - np.asarray(soft.filter(ImageFilter.MaxFilter(13)), float)
fill = blur(room * keep[..., None] / 255, 60) / np.maximum(blur(keep, 60) / 255, .04)[..., None]
dark = blur(room * keep[..., None] / 255 + fill * (1 - keep[..., None] / 255), 14)
lum = dark.mean(-1, keepdims=True)
dark = (lum * .55 + dark * .45) * np.array([.86, .95, 1.12]) * .42
save(grain(dark, 3), 'back-dark.webp', 74, (w // 2, h // 2))

# The figure: the edge pulled in a touch, and bright specks of the room between the curls toned to hair.
al = ((blur(np.asarray(soft, float), 1.1) / 255 - .18) / .74).clip(0, 1)
yy, xx = np.mgrid[0:h, 0:w]
light, sat = a.mean(-1), a.max(-1) - a.min(-1)
skin = (yy > 560) & (xx > 1390) & (xx < 1650)
inner = np.asarray(soft.filter(ImageFilter.MinFilter(17)), float)
speck = (yy < 640) & (light > 70) & ((sat < 62) | (inner < 230)) & ~skin
k = blur(speck * 255., 1.2)[..., None] / 255
fig = grain(a * (1 - k) + (np.array([24, 20, 19]) + a * .1) * k, 3)
ys, xs = np.where(al > .02)
x0, x1, y0 = xs.min(), xs.max() + 1, ys.min()
cut = np.dstack([fig, al * 255])[y0:h, x0:x1]
save(cut, 'back-lucas.webp', 86)
print('figure, percent of the photo: left %.3f top %.3f width %.3f' % (100 * x0 / w, 100 * y0 / h, 100 * (x1 - x0) / w))

t = double(TALK)
save(grain(255 * (t / 255) ** 1.08, 5), 'talk.webp', 80)

if len(sys.argv) > 4:  # a look at the layers together
    m = al[..., None]
    Image.fromarray((dark * (1 - m) + fig * m).clip(0, 255).astype('uint8')).resize((w // 2, h // 2)).save(sys.argv[4])
