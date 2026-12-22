# Him against the light: bakes the outline of the from-behind photo (alpha) and a thin rim. No photo colours, nothing invented: only what the photo shows.
# Run: uv run --no-project --with numpy --with pillow --with scipy python tools/bake.py
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SH = os.path.join(H, '../_shared/photos/'); OUT = os.path.join(H, 'img/')
S = 3; X0, Y0, X1, Y1 = 540, 150, 992, 713 # his part of back.webp, worked on at 3 x
src = np.array(Image.open(SH + 'back.webp').convert('RGB').crop((X0, Y0, X1, Y1)).resize(((X1 - X0) * S, (Y1 - Y0) * S), Image.LANCZOS)).astype(float); L = src @ [0.3, 0.59, 0.11]; h, w = L.shape
# the cut-out lies on the photo at half size, 551 from the left and 185 from the top (found by matching)
m = Image.new('L', (1102, 713)); m.paste(Image.open(SH + 'back-cut.webp').convert('RGBA').split()[3].resize((425, 528), Image.LANCZOS), (551, 185))
hard = np.array(m.crop((X0, Y0, X1, Y1)).resize((w, h), Image.LANCZOS)).astype(float) / 255 > 0.5
y, x = np.mgrid[:h, :w]; pad = lambda a, n: np.pad(a, ((0, n), (0, 0)), mode='edge')
smooth = nd.gaussian_filter(pad(hard.astype(float), 60), 9)[:h]; body = np.clip((smooth - 0.44) / 0.12, 0, 1) # sweater: a soft, steady line
# hair: dark on a bright room, so every strand and gap comes from the photo's own light and dark
wide = nd.binary_dilation(hard, iterations=7 * S); core = nd.binary_erosion(hard, iterations=12, border_value=1); ok = ~wide
bg = nd.gaussian_filter(np.where(ok, L, 0), 14 * S) / (nd.gaussian_filter(ok.astype(float), 14 * S) + 1e-6); a = np.clip((bg - L - 0.10 * bg) / (0.60 * bg + 1e-6), 0, 1); a = np.where(core, 1, np.where(wide, a, 0))
chin = 138 * S; hair = np.clip((chin - y) / (10.0 * S), 0, 1) * np.where((x > 214 * S) & (y > 114 * S), 0, 1); a = np.maximum(a * hair + body * (1 - hair), core * hair)
lab, n = nd.label(a > 0.25); big = nd.sum(a > 0.25, lab, range(1, n + 1)); a = a * nd.gaussian_filter(nd.binary_dilation(np.isin(lab, 1 + np.nonzero(big > 60)[0]), iterations=3).astype(float), 1)
# the hall's light comes from in front of him and above: it only gets round the edge, uneven, most in the curls
A = pad(a, 60); band = (A * (1 - nd.gaussian_filter(A, 6)) * 2)[:h]; gy, gx = np.gradient(nd.gaussian_filter(A, 8)); gy, gx = gy[:h], gx[:h]; up = np.clip(gy / (np.hypot(gx, gy) + 1e-5), -0.3, 1); up = np.clip(0.18 + 0.95 * up, 0.04, 1)
rs = np.random.default_rng(7); nz = nd.gaussian_filter(rs.standard_normal(a.shape), 30); nz /= nz.std(); nf = nd.gaussian_filter(rs.standard_normal(a.shape), 5); nf /= nf.std()
hairy = np.clip((122 * S - y) / (14 * S), 0, 1); lum = np.clip((nd.gaussian_filter(L, 1.2) - nd.gaussian_filter(L, 12)) / 26, 0, 1.4); deep = nd.distance_transform_edt(a > 0.5)
rim = band * up * (1 - hairy) * np.clip(0.5 + 0.45 * nz, 0.03, 1.2) + band * hairy * np.clip(0.5 + 0.35 * nz + 0.3 * nf, 0.05, 1.3) * 0.7 + hairy * np.exp(-deep / (8 * S)) * (0.06 + lum) * (a > 0.05) * 0.85 * np.clip(0.7 + 0.4 * nz, 0, 1.3)
o = np.pad(np.dstack([a, np.clip(rim, 0, 1), np.zeros_like(a)]) * 255, ((24, 0), (24, 24), (0, 0))); im = Image.fromarray(o.clip(0, 255).astype('uint8')); k = 0.8; im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS); im.save(OUT + 'him.webp', quality=93, method=6)
rows = np.nonzero((a > 0.5).any(1))[0]; print('him', im.size, os.path.getsize(OUT + 'him.webp'), 'head top at', (rows[0] + 24) / o.shape[0], 'shoulders', 418 * S / o.shape[1], 'of the width')
