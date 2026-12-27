"""Cuts the sitting corgi into parts that can move on their own.

    python scripts/rig-corgi.py

Every part is saved on the same 597x900 canvas, so the parts line up when
stacked. Order from back to front: tail, body, arm, front, lids.
The pivots are used by components/mascot/WavingCorgi.tsx.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

WEB = Path(__file__).resolve().parents[1] / "apps/web/public/mascot"
OUT = WEB / "rig/sitting"
OUT.mkdir(parents=True, exist_ok=True)
src = np.array(Image.open(WEB / "poses/sitting.webp").convert("RGBA"))
H, W = src.shape[:2]


def poly(*pts, soft=0.8):
    m = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32) * 4], 255)
    m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
    return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255


def cut(mask, img=src):
    out = img.copy()
    out[..., 3] = (out[..., 3] * mask).astype(np.uint8)
    return out


def save(name, img):
    Image.fromarray(img).save(OUT / f"{name}.webp", quality=90, method=6)


ARM = poly((8, 440), (18, 380), (78, 378), (114, 394), (137, 421), (159, 444), (172, 460), (181, 480), (188, 495), (194, 512), (195, 545), (190, 575), (181, 594), (168, 611), (146, 600), (124, 584), (97, 557), (78, 534), (50, 494), (22, 462))
TAIL = poly((0, 640), (40, 640), (52, 660), (72, 692), (92, 709), (119, 727), (117, 760), (117, 800), (124, 832), (0, 835))

# Tail: extend its root to the right so it stays attached behind the body.
tail = cut(TAIL)
for y in range(726, 822):
    row = np.where(tail[y, :, 3] > 200)[0]
    if len(row) and row.max() > 96:
        x = min(row.max() - 6, 108)
        tail[y, x : x + 48] = tail[y, x - 3]
        tail[y, x : x + 48, 3] = 255
save("tail", tail)

# Body: the picture without the arm and tail. The shoulder is painted in,
# because the arm uncovers a little of it when it lifts.
rgb = cv2.cvtColor(src[..., :3], cv2.COLOR_RGB2BGR)
hole = (ARM > 0.02).astype(np.uint8)
hole = cv2.dilate(hole, np.ones((5, 5), np.uint8))
body = src.copy()
body[..., 3] = (body[..., 3] * (1 - TAIL)).astype(np.uint8)
shoulder = poly((150, 470), (205, 480), (205, 600), (172, 612), (140, 585), (128, 540))
fill = np.zeros_like(rgb)
fill[:] = (52, 140, 226)  # the corgi's shaded orange, BGR
painted = np.where(shoulder[..., None] > 0.5, fill, rgb)
a = np.where(hole > 0, shoulder, 1.0)
body[..., :3] = np.where(hole[..., None] > 0, cv2.cvtColor(painted.astype(np.uint8), cv2.COLOR_BGR2RGB), body[..., :3])
body[..., 3] = np.where(hole > 0, (shoulder * 255).astype(np.uint8), body[..., 3])
# The top of the backpack, also hidden by the arm until it lifts.
pack = poly((86, 566), (98, 546), (118, 556), (150, 586), (176, 604), (172, 622), (128, 606)) * (hole > 0)
body[..., :3] = np.where(pack[..., None] > 0.3, np.array([92, 58, 104], np.uint8), body[..., :3])
body[..., 3] = np.maximum(body[..., 3], (pack * 255).astype(np.uint8))
save("body", body)

save("arm", cut(ARM))

# Front: whatever overlaps the arm (head, scarf, strap).
FRONT = poly((0, 0), (W, 0), (W, 520), (260, 520), (243, 560), (218, 622), (170, 640), (172, 610), (188, 598), (199, 575), (201, 545), (199, 512), (192, 494), (184, 479), (172, 461), (158, 446), (134, 420), (122, 396), (100, 380), (0, 372))
save("front", cut(np.where(ARM > 0.5, 0, FRONT)))

# Eyelids: cover each eye with the fur next to it, then draw a closed eye.
SS = 4
lids = np.zeros((H * SS, W * SS, 4), np.uint8)
lids[:, : 330 * SS, :3] = np.median(src[296:305, 214:223, :3].reshape(-1, 3), axis=0)
lids[:, 330 * SS :, :3] = np.median(src[281:290, 442:451, :3].reshape(-1, 3), axis=0)
for (cx, cy, rx, ry), sample, tilt in (((254, 309, 28, 29), (218, 300), -6), ((412, 287, 27, 29), (446, 285), -8)):
    c = tuple(int(v) for v in np.median(src[sample[1] - 4 : sample[1] + 5, sample[0] - 4 : sample[0] + 5, :3].reshape(-1, 3), axis=0))
    cv2.ellipse(lids, (cx * SS, cy * SS), (rx * SS, ry * SS), 0, 0, 360, (*c, 255), -1, cv2.LINE_AA)
    cv2.ellipse(lids, (cx * SS, (cy + 9) * SS), (20 * SS, 13 * SS), tilt, 195, 345, (58, 24, 38, 255), 6 * SS, cv2.LINE_AA)
lids = cv2.resize(lids, (W, H), interpolation=cv2.INTER_AREA)
lids[..., 3] = cv2.GaussianBlur(lids[..., 3], (0, 0), 1.2)
save("lids", lids)
print("saved", *(f"{p.name} {p.stat().st_size // 1024}KB" for p in sorted(OUT.glob("*.webp"))))
