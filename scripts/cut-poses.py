"""Cuts corgi poses out of a green-screen sheet from assets-src/gemini.
Run: python scripts/cut-poses.py poses-1.jpeg running jumping peeking   (needs Pillow and numpy)"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sheet, names = sys.argv[1], sys.argv[2:]
rgb = np.asarray(Image.open(ROOT / "assets-src/gemini" / sheet).convert("RGB")).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
other = np.maximum(r, b)
green = g - other                                        # 255 on the screen, near 0 on the corgi
alpha = np.clip(1 - (green - 30) / 110, 0, 1)
g = np.minimum(g, other + 6)                             # no green fringe
safe = np.maximum(alpha, 0.05)
colour = np.stack([np.clip(r / safe, 0, 255) * (alpha < 1) + r * (alpha >= 1), g, np.clip(b / safe, 0, 255) * (alpha < 1) + b * (alpha >= 1)], -1)
im = Image.fromarray(np.dstack([np.clip(colour, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")

solid = (alpha > 0.5).sum(0) > 3                         # split at the empty columns
runs, start = [], None
for x, on in enumerate([*solid, False]):
    if on and start is None:
        start = x
    if not on and start is not None:
        if x - start > 60:
            runs.append((start, x))
        start = None
assert len(runs) == len(names), f"found {len(runs)} poses at {runs}, expected {len(names)}"
out = ROOT / "apps/web/public/mascot/poses"
out.mkdir(exist_ok=True)
for name, (x0, x1) in zip(names, runs):
    rows = np.where((alpha[:, x0:x1] > 0.3).sum(1) > 2)[0]
    pose = im.crop((max(0, x0 - 4), max(0, rows[0] - 4), x1 + 4, rows[-1] + 5))
    pose.thumbnail((900, 900), Image.LANCZOS)
    pose.save(out / f"{name}.webp", quality=88, method=6)
    print(name, pose.size, (out / f"{name}.webp").stat().st_size // 1024, "KB")
