# Bakes the silhouette and the graded talk photo. Run: uv run --no-project --with numpy --with pillow --with scipy python tools/bake.py
import os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SH = os.path.join(H, '../_shared/photos/'); OUT = os.path.join(H, 'img/')


# ---- him against the light: only alpha and a rim, no photo colours ----
# matte from the original photo: his hair and sweater are dark, the room behind is bright, so the strands come from the photo itself
S = 3; X0, Y0, X1, Y1 = 540, 160, 992, 713 # his part of back.webp
src = np.array(Image.open(SH + 'back.webp').convert('RGB').crop((X0, Y0, X1, Y1)).resize(((X1 - X0) * S, (Y1 - Y0) * S), Image.LANCZOS)).astype(float); L = src @ [0.3, 0.59, 0.11]; h, w = L.shape
cut = Image.open(SH + 'back-cut.webp').convert('RGBA').split()[3]
# where the cut-out lies on the photo: 850 x 1056 is 2 x a crop that starts at SX, SY
def put(sx, sy): m = Image.new('L', (1102, 713)); m.paste(cut.resize((425, 528), Image.LANCZOS), (sx, sy)); return m
gray = np.array(Image.open(SH + 'back.webp').convert('L')).astype(float); best = None
for sx in range(545, 557):
    for sy in range(178, 192):
        m = np.array(put(sx, sy)) > 128; ring = nd.binary_dilation(m, iterations=3) & ~nd.binary_dilation(m); s = gray[ring].mean() - gray[m].mean()
        if best is None or s > best[0]: best = (s, sx, sy)
print('cut-out at', best); hard = np.array(put(*best[1:]).crop((X0, Y0, X1, Y1)).resize((w, h), Image.LANCZOS)).astype(float) / 255
hard = nd.gaussian_filter((hard > 0.5).astype(float), 3) > 0.5
y, x = np.mgrid[:h, :w]; core = nd.binary_erosion(hard, iterations=8 * S // 2, border_value=1); wide = nd.binary_dilation(hard, iterations=7 * S)
fg = nd.minimum_filter(L, 9); bgm = np.where(wide, np.nan, L); ok = ~wide; k = nd.gaussian_filter(ok.astype(float), 14 * S) + 1e-6; bg = nd.gaussian_filter(np.where(ok, L, 0), 14 * S) / k # brightness of the room next to him
a = np.clip((bg - L - 0.10 * bg) / (0.62 * bg), 0, 1); a = np.where(core, 1, np.where(wide, a, 0))
chin = 128 * S # below the hair the plain outline is better: skin and the people behind him are neither dark nor bright
soft = nd.gaussian_filter(hard.astype(float), 1.6); hair = np.clip((chin - y) / (10.0 * S), 0, 1) * np.where((x > 214 * S) & (y > 104 * S), 0, 1); a = a * hair + soft * (1 - hair); a = np.maximum(a, core)
lab, n = nd.label(a > 0.25); big = nd.sum(a > 0.25, lab, range(1, n + 1)); a = a * nd.gaussian_filter(nd.binary_dilation(np.isin(lab, 1 + np.nonzero(big > 60)[0]), iterations=3).astype(float), 1)
OUT_H = int(1.80 / 0.56 * 418 * S); full = np.zeros((OUT_H + 40, w + 120)); full[20:20 + h, 60:60 + w] = a # 418 px are his shoulders, 0.56 m
# from the hem down he is drawn: straight trousers, weight on both feet, a hand at each side of what the photo shows
im = Image.new('L', (full.shape[1] * 2, full.shape[0] * 2)); d = ImageDraw.Draw(im); F = full.shape[0] - 20; T = 20 + h
def curve(pts, n=40): # smooth closed outline through the points
    p = np.array(pts, float); m = len(p); o = []
    for i in range(m):
        p0, p1, p2, p3 = p[i - 1], p[i], p[(i + 1) % m], p[(i + 2) % m]
        for t_ in np.linspace(0, 1, n, endpoint=False): o.append(0.5 * (2 * p1 + (p2 - p0) * t_ + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t_ ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t_ ** 3))
    return [(q[0] * 2, q[1] * 2) for q in o]
np.save('/tmp/arena-a.npy', a) if os.environ.get('DBG') else None
edgeL = 60 + int(np.nonzero(a[h - 6] > 0.5)[0].min()); edgeR = 60 + int(np.nonzero(a[h - 6] > 0.5)[0].max()); print('hem', edgeL, edgeR, 'height', F, 'top of drawn part', T)
W0 = edgeR - edgeL; hipL, hipR = edgeL + 0.035 * W0, edgeR - 0.165 * W0; cx = (hipL + hipR) / 2; K = F - T; crotch = T + 0.205 * K
full[T - 140:, :edgeL + 5] = 0 # cloth he holds, not him
torso = [(edgeL + 90, T - 130), (edgeL + 5, T - 50), (edgeL + 4, T + 0.02 * K), (hipL + 2, T + 0.14 * K), (hipL - 6, T + 0.18 * K), (cx, crotch + 20), (hipR + 6, T + 0.18 * K), (hipR, T + 0.14 * K), (hipR - 4, T - 50), (hipR - 90, T - 130)]; d.polygon(curve(torso), fill=255)
for pts in ([(hipL + 60, T + 0.04 * K), (hipL - 4, T + 0.16 * K), (hipL + 6, T + 0.34 * K), (hipL + 30, T + 0.54 * K), (hipL + 40, T + 0.74 * K), (hipL + 46, T + 0.90 * K), (hipL + 54, F - 74), (hipL + 80, F - 56), (hipL + 190, F - 50), (hipL + 292, F - 58), (hipL + 312, F - 78), (hipL + 318, T + 0.88 * K), (hipL + 338, T + 0.66 * K), (hipL + 352, T + 0.50 * K), (cx - 16, T + 0.34 * K), (cx + 4, crotch - 40)],
            [(hipR - 60, T + 0.04 * K), (hipR + 6, T + 0.16 * K), (hipR + 6, T + 0.34 * K), (hipR + 2, T + 0.52 * K), (hipR + 14, T + 0.72 * K), (hipR + 34, T + 0.90 * K), (hipR + 38, F - 70), (hipR + 16, F - 50), (hipR - 100, F - 44), (hipR - 206, F - 50), (hipR - 232, F - 70), (hipR - 244, T + 0.88 * K), (hipR - 286, T + 0.66 * K), (hipR - 322, T + 0.50 * K), (cx + 30, T + 0.34 * K), (cx - 4, crotch - 40)]): d.polygon(curve(pts), fill=255)
for fx, wl, wr in ((hipL + 182, 104, 100), (hipR - 88, 96, 124)): d.polygon(curve([(fx - wl, F - 34), (fx - wl - 6, F - 12), (fx - wl + 18, F - 1), (fx, F), (fx + wr - 18, F - 1), (fx + wr + 6, F - 12), (fx + wr, F - 34), (fx + 76, F - 100), (fx - 76, F - 100)]), fill=255)
hx = edgeR - 64; d.polygon(curve([(edgeR - 2, T - 90), (edgeR + 1, T + 0.08 * K), (edgeR - 8, T + 0.16 * K), (edgeR - 10, T + 0.22 * K), (edgeR - 30, T + 0.268 * K), (edgeR - 92, T + 0.276 * K), (edgeR - 134, T + 0.23 * K), (edgeR - 142, T + 0.14 * K), (edgeR - 190, T - 60)]), fill=255) # the arm that hangs
draw = nd.gaussian_filter(np.array(im.resize((full.shape[1], full.shape[0]), Image.LANCZOS)).astype(float) / 255, 1.6); full = np.maximum(full, draw)
yl = np.clip((np.arange(full.shape[0])[:, None] - (T - 150)) / 90, 0, 1); full = full * (1 - yl) + np.clip((nd.gaussian_filter(full, 13) - 0.42) / 0.16, 0, 1) * yl # soft cloth: no sharp corners below the hem
# light from the hall: it comes from in front of him and above, so it only gets round the edge, uneven, most in the curls
g1 = nd.gaussian_filter(full, 2.2); band = full * (1 - nd.gaussian_filter(full, 5)) * 2; gy, gx = np.gradient(nd.gaussian_filter(full, 6)); gl = np.hypot(gx, gy) + 1e-5; up = np.clip(gy / gl, -0.3, 1); up = np.clip(0.25 + 0.9 * up, 0.06, 1)
rs = np.random.default_rng(7); nz = nd.gaussian_filter(rs.standard_normal(full.shape), 26); nz /= nz.std(); nf = nd.gaussian_filter(rs.standard_normal(full.shape), 5); nf /= nf.std()
yy = np.arange(full.shape[0])[:, None] - 20; hairy = np.clip((112 * S - yy) / (14 * S), 0, 1); lum = np.zeros_like(full); lum[20:20 + h, 60:60 + w] = np.clip((nd.gaussian_filter(L, 1.2) - nd.gaussian_filter(L, 12)) / 26, 0, 1.4)
deep = nd.distance_transform_edt(full > 0.5); curls = hairy * np.exp(-deep / (6.5 * S)) * (0.10 + 1.0 * lum) * (full > 0.05)
rim = band * up * (1 - hairy) * np.clip(0.55 + 0.42 * nz, 0.05, 1.2) * (yy < T) + band * hairy * np.clip(0.5 + 0.35 * nz + 0.3 * nf, 0.05, 1.3) * 0.8 + curls * 0.9 * np.clip(0.7 + 0.4 * nz, 0, 1.3) + band * 0.07 * (yy >= T)
sc = 0.5; o = np.dstack([full, np.clip(rim, 0, 1), np.zeros_like(full)]) * 255; o = Image.fromarray(o.clip(0, 255).astype('uint8')).resize((int(full.shape[1] * sc), int(full.shape[0] * sc)), Image.LANCZOS); o.save(OUT + 'him.webp', quality=92, method=6); print('him', o.size, os.path.getsize(OUT + 'him.webp'), 'feet at', F / full.shape[0], 'm per px', 0.56 / 418 / S / sc)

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
