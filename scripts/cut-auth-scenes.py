"""Cuts the login and sign up scenes out of their green screens, in parts that can move.

    python scripts/cut-auth-scenes.py

Every part of a scene is the same 1100x1100 canvas, so the parts line up when stacked.
den:  base, eyes, lids            (login: the corgi at its desk)
door: left, right, base, eyes, lids   (sign up: two friends hide behind the door)
Used by features/auth/components/AuthScene.tsx.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "apps/web/public/mascot/auth"
OUT.mkdir(parents=True, exist_ok=True)
SIZE = 1100
K = 2048 / 900  # points below were read off a 900px preview


def region(pts, soft=0.0):
    m = np.zeros((2048, 2048), np.uint8)
    cv2.fillPoly(m, [np.int32(np.array(pts) * K)], 255)
    return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255 if soft else m.astype(np.float32) / 255


def cut_out(name, erase=(), keep=()):
    rgb = np.asarray(Image.open(ROOT / f"assets-src/gemini/auth-{name}.jpeg").convert("RGB")).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    other = np.maximum(r, b)
    green = g - other
    screen = (green > 110).astype(np.uint8)
    near = cv2.dilate(screen, np.ones((9, 9), np.uint8)) > 0  # leaves green parts of the art alone
    alpha = np.where(near, np.clip(1 - (green - 24) / 90, 0, 1), 1.0)
    for warm, pts in erase:  # light that fell on the green screen
        lit = ((region(pts) > 0.5) & (g > r - warm)).astype(np.uint8)
        lit = cv2.morphologyEx(lit, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        alpha = alpha * (1 - cv2.GaussianBlur(cv2.dilate(lit, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1))
    for pts in keep:
        alpha = np.maximum(alpha, region(pts, 1))
    g2 = np.where(near | (alpha < 1), np.minimum(g, other + 4), g)
    safe = np.maximum(alpha, 0.15)
    fix = lambda c: np.where(alpha < 1, np.clip(c / safe, 0, 255), c)
    return np.dstack([fix(r), g2, fix(b), alpha * 255]).clip(0, 255).astype(np.uint8)


def save(name, img):
    im = Image.fromarray(img).resize((SIZE, SIZE), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=88, method=6)
    print(name, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")


def ovals(eyes, grow, soft):
    m = np.zeros((2048, 2048), np.uint8)
    for x, y, rx, ry, tilt in eyes:
        cv2.ellipse(m, (int(x * K), int(y * K)), (int((rx + grow) * K), int((ry + grow) * K)), tilt, 0, 360, 255, -1, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255


def face(name, img, eyes):
    """Paints fur behind the eyes, and saves the eyes and closed lids as their own parts."""
    hole = (ovals(eyes, 2.2, 0.6) > 0.02).astype(np.uint8) * 255
    fur = cv2.inpaint(img[..., :3].copy(), hole, 9, cv2.INPAINT_TELEA)
    soft = cv2.GaussianBlur(hole, (0, 0), 3).astype(np.float32)[..., None] / 255
    fur = (fur * (1 - soft) + cv2.GaussianBlur(fur, (0, 0), 7) * soft).astype(np.uint8)
    e = img.copy()
    e[..., 3] = (ovals(eyes, 0.4, 1.2) * 255).astype(np.uint8)
    save(f"{name}-eyes", e)
    line = np.zeros((2048, 2048), np.uint8)
    for x, y, rx, ry, tilt in eyes:
        cv2.ellipse(line, (int(x * K), int((y - 3) * K)), (int((rx - 1) * K), int(ry * 0.55 * K)), tilt, 12, 168, 255, int(3.6 * K), cv2.LINE_AA)
    line = line[..., None].astype(np.float32) / 255
    lids = img.copy()
    lids[..., :3] = (fur * (1 - line) + np.array([58, 24, 38], np.float32) * line).astype(np.uint8)
    lids[..., 3] = (ovals(eyes, 6, 3) * 255).astype(np.uint8)
    save(f"{name}-lids", lids)
    out = img.copy()
    out[..., :3] = fur
    return out


den = cut_out(
    "den",
    erase=[
        (34, [(592, 312), (600, 337), (625, 353), (660, 363), (674, 373), (660, 378), (626, 380), (598, 364), (584, 330)]),
        (-1, [(590, 306), (597, 328), (618, 350), (645, 363), (671, 367), (668, 416), (640, 411), (600, 421), (577, 429), (580, 445), (560, 482), (508, 482), (498, 430), (512, 350)]),
    ],
    keep=[[(582, 433), (642, 418), (702, 430), (697, 452), (640, 458), (584, 448)]],
)
save("den-base", face("den", den, [(360, 311, 19, 21, -8), (466, 295, 18, 20, -8)]))

door = cut_out("door", erase=[(14, [(200, 742), (600, 742), (700, 850), (200, 850)])])
LEFT = region([(60, 200), (216, 200), (214, 240), (213, 495), (60, 500)], 0.6)
RIGHT = region([(638, 225), (820, 225), (820, 560), (690, 546), (637, 546)], 0.6)
for part, mask in (("left", LEFT), ("right", RIGHT)):
    p = door.copy()
    p[..., 3] = (p[..., 3] * mask).astype(np.uint8)
    save(f"door-{part}", p)
base = door.copy()
base[..., 3] = (base[..., 3] * (1 - np.maximum(LEFT, RIGHT))).astype(np.uint8)
save("door-base", face("door", base, [(407, 444, 14.5, 16, -4), (488, 441, 14.5, 16, 0)]))

# Loose props: a 3 by 3 sheet, each trimmed to its own size.
sheet = cut_out("props", erase=[(-3, [(610, 0), (900, 0), (900, 262), (610, 262)])])
NAMES = ["pencil", "plane", "bulb", "card", "clock", "books", "trophy", "bubble", "diploma"]
for i, name in enumerate(NAMES):
    x, y = i % 3 * 682, i // 3 * 682
    cell = sheet[y : y + 682, x : x + 682]
    solid = cell[..., 3] > 60
    cols, rows = np.where(solid.sum(0) > 2)[0], np.where(solid.sum(1) > 2)[0]
    im = Image.fromarray(cell[max(0, rows[0] - 6) : rows[-1] + 7, max(0, cols[0] - 6) : cols[-1] + 7])
    im.thumbnail((260, 260), Image.LANCZOS)
    im.save(OUT / f"prop-{name}.webp", quality=88, method=6)
    print(name, im.size)
