# Bakes the relief maps and the graded talk photo. Run: uv run --no-project --with numpy --with pillow --with scipy python tools/bake.py
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import lil_matrix, csr_matrix
from scipy.sparse.linalg import spsolve
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SH = os.path.join(H, '../_shared/photos/'); OUT = os.path.join(H, 'img/')

def inflate(mask, s=4):
    """Balloon height of a mask: sqrt of the Poisson solution, 0 at the outline, 1 at the fattest point."""
    m = np.array(Image.fromarray((mask * 255).astype('uint8')).resize((mask.shape[1] // s, mask.shape[0] // s), Image.BOX)) > 127
    m[0, :] = m[:, 0] = m[:, -1] = False
    idx = -np.ones(m.shape, int); ys, xs = np.nonzero(m); idx[ys, xs] = np.arange(len(ys)); n = len(ys)
    r, c, v = [np.arange(n)], [np.arange(n)], [np.full(n, 4.0)]
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        y2 = np.clip(ys + dy, 0, m.shape[0] - 1); j = idx[y2, xs + dx]; ok = j >= 0
        # the body goes on below the picture: mirror there, so the relief does not close at the bottom edge
        r.append(np.nonzero(ok)[0]); c.append(j[ok]); v.append(-np.ones(ok.sum()))
    u = spsolve(csr_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c))), (n, n)), np.ones(n))
    h = np.zeros(m.shape); h[ys, xs] = np.sqrt(np.maximum(u, 0)); h /= h.max()
    return np.array(Image.fromarray(h.astype('float32')).resize((mask.shape[1], mask.shape[0]), Image.BICUBIC)).clip(0, 1)

def gauss(shape, cx, cy, sx, sy): y, x = np.mgrid[:shape[0], :shape[1]]; return np.exp(-((x - cx) / sx) ** 2 - ((y - cy) / sy) ** 2)

def relief(src, dst, depth_fn, erode, hair_y, detail, scale=0.5, clean=False):
    im = Image.open(SH + src).convert('RGBA'); a = np.array(im).astype(float); al = a[..., 3] / 255; rgb = a[..., :3]
    m = al > 0.6; lab, n = nd.label(m); m = lab == (np.argmax(nd.sum(m, lab, range(1, n + 1))) + 1); m = nd.binary_fill_holes(m)
    core = nd.binary_erosion(m, iterations=erode, border_value=1)
    dist, (iy, ix) = nd.distance_transform_edt(~nd.binary_erosion(core, iterations=3, border_value=1), return_indices=True)
    rgb = rgb[iy, ix]; rgb = np.where((dist > 0)[..., None], nd.gaussian_filter(rgb, (1.2, 1.2, 0)), rgb)
    if clean: # bits of the bright room that show through the curls
        l0 = rgb @ [0.3, 0.59, 0.11]; bright = (l0 > 62) & (rgb[..., 0] - rgb[..., 2] < 42) & (np.arange(a.shape[0])[:, None] < 262)
        f = nd.gaussian_filter(nd.binary_dilation(bright, iterations=2).astype(float), 1.5)[..., None]; rgb = rgb * (1 - f) + rgb * (34 / np.maximum(l0, 34))[..., None] * f
    sm = nd.gaussian_filter(core.astype(float), 2.2); alpha = np.clip((sm - 0.32) / 0.42, 0, 1)
    # curls at the outline of the hair: the outline follows the light and dark of the hair itself instead of a smooth cut
    L = rgb @ [0.3, 0.59, 0.11]; hp = L - nd.gaussian_filter(L, 9); hp = hp / (np.abs(hp).max() + 1e-6)
    y = np.arange(a.shape[0])[:, None]; hair = np.clip((hair_y - y) / 40, 0, 1)
    rs = np.random.default_rng(4); nz = nd.gaussian_filter(rs.standard_normal(L.shape), 5); nz /= nz.std(); nz2 = nd.gaussian_filter(rs.standard_normal(L.shape), 2.0); nz2 /= nz2.std()
    wide = nd.gaussian_filter(core.astype(float), 6); ah = np.clip((wide - 0.40 + 0.10 * nz + 0.05 * nz2) / 0.22, 0, 1); alpha = alpha * (1 - hair) + ah * hair
    d = depth_fn(m, L)
    hd = nd.gaussian_filter(L, 1.6) - nd.gaussian_filter(L, 8); d2 = d + detail * hd * np.clip(hair + 0.12, 0, 1) / 255
    ds = nd.gaussian_filter(d2, 1.2); gy, gx = np.gradient(ds); nx, ny, nz_ = -gx, gy, np.ones_like(gx); l = np.sqrt(nx**2 + ny**2 + 1); keep = nd.binary_dilation(m, iterations=10); nx, ny = nx / l * keep, ny / l * keep
    W, Hh = im.size; out = np.dstack([rgb, alpha * 255]).clip(0, 255).astype('uint8'); Image.fromarray(out, 'RGBA').save(OUT + dst + '.webp', quality=86, alpha_quality=92, method=6, exact=True)
    lo, hi = d.min(), d.max(); n8 = np.dstack([nx * 0.5 + 0.5, ny * 0.5 + 0.5, (nd.gaussian_filter(d, 2) - lo) / (hi - lo)]) * 255
    Image.fromarray(n8.clip(0, 255).astype('uint8')).resize((int(W * scale), int(Hh * scale)), Image.LANCZOS).save(OUT + dst + '-n.webp', lossless=True, method=6)
    print(dst, W, Hh, 'depth px', round(lo, 1), round(hi, 1), [os.path.getsize(OUT + dst + e) for e in ('.webp', '-n.webp')]); return d

def back(m, L):
    h, w = m.shape; y, x = np.mgrid[:h, :w]
    head = m & (y < 330); torso = m & (y > 318); pad = np.vstack([torso, torso[-1:].repeat(500, 0)])
    hd = inflate(np.vstack([np.zeros((40, w), bool), head]))[40:]; to = inflate(pad)[:h]
    # the back of a head is a ball, the neck a cylinder that sits deeper, the back a broad flat cylinder with a spine and shoulder blades
    zhead = 150 * hd ** 0.9 - 40; zneck = 85 * np.clip(1 - ((x - 420) / 105) ** 2, 0, 1) ** 0.5 - 62
    zt = 165 * to ** 0.75 + 16 * gauss(m.shape, 270, 610, 90, 130) + 16 * gauss(m.shape, 590, 610, 90, 130) - 14 * gauss(m.shape, 430, 700, 26, 300)
    k = np.clip((y - 262) / 40, 0, 1); z = np.where(y < 300, np.maximum(zhead * (1 - k) + zneck * k, zneck * (y > 240) - 200 * (y <= 240)), zneck)
    t = np.clip((y - 318) / 26, 0, 1); t = t * t * (3 - 2 * t); z = np.maximum(z * (1 - t) + zt * t, np.where(y > 330, zt, -99)); return nd.gaussian_filter(z, 5) * m

def front(m, L):
    h, w = m.shape; y, x = np.mgrid[:h, :w]; head = m & (y < 800); torso = m & (y > 740)
    hd = inflate(np.vstack([np.zeros((40, w), bool), head]))[40:]; to = inflate(np.vstack([torso, torso[-1:].repeat(600, 0)]))[:h]
    g = lambda *k: gauss(m.shape, *k)
    zh = 250 * hd ** 0.8 + 52 * g(690, 485, 42, 58) + 26 * g(690, 400, 26, 90) - 20 * g(600, 408, 52, 26) - 20 * g(782, 392, 52, 26) + 16 * g(697, 598, 80, 28) + 18 * g(700, 690, 80, 40) + 14 * g(690, 330, 150, 40)
    t = np.clip((y - 720) / 60, 0, 1); t = t * t * (3 - 2 * t); neck = np.clip((y - 640) / 80, 0, 1) * 90
    return nd.gaussian_filter((zh - neck) * (1 - t) + (230 * to ** 0.7 - 70) * t, 6) * m

relief('back-cut.webp', 'back', back, 5, 300, 420, clean=True)
relief('portrait-cut.webp', 'front', front, 6, 420, 260, 0.4)

# talk photo: him in his own colours, the room in midnight and powder blue, the gold curtain stays saffron
t = np.array(Image.open(SH + 'talk.webp').convert('RGB')).astype(float) / 255; cut = Image.open(SH + 'talk-cut.webp').convert('RGBA').split()[3]
w, h = cut.size; mk = np.zeros(t.shape[:2]); c = np.array(cut.resize((w // 2, h // 2), Image.LANCZOS)) / 255.0; ox, oy = 450, 157
H2 = min(c.shape[0], 708 - oy); mk[oy:oy + H2, ox:ox + c.shape[1]] = c[:H2]; mk = nd.gaussian_filter(nd.grey_erosion(mk, 3), 0.8)
L = t @ [0.3, 0.59, 0.11]; mid = np.array([9, 13, 34]) / 255; cob = np.array([38, 66, 140]) / 255; pow_ = np.array([205, 228, 246]) / 255
k = np.clip(L, 0, 1)[..., None]; duo = np.where(k < 0.62, mid + (cob - mid) * (k / 0.62) ** 1.5, cob + (pow_ - cob) * np.clip((k - 0.62) / 0.36, 0, 1) ** 1.6)
sat = t.max(-1) - t.min(-1); gold = np.clip((t[..., 0] - t[..., 2] - 0.28) * 5, 0, 1) * (np.arange(1108)[None] > 685); gold = nd.gaussian_filter(gold, 1.5)[..., None]
bg = duo * (1 - gold) + (np.array([242, 170, 40]) / 255 * (k ** 1.4) * 1.15) * gold
me = np.clip((t - 0.02) * 1.06, 0, 1) ** 1.08; out = bg * (1 - mk[..., None]) + me * mk[..., None]
Image.fromarray((out.clip(0, 1) * 255).astype('uint8')).save(OUT + 'talk.webp', quality=88, method=6); print('talk', os.path.getsize(OUT + 'talk.webp'))
