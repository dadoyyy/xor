"""Builds the seven subject covers that have no illustrated scene, from the corgi cut-outs.
The illustrated covers come from build-covers.mjs and are never touched here.
Run: npm run assets:covers:extra   (needs Pillow)"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / "apps/web/public/mascot"
OUT = ROOT / "covers"
W, H = 960, 480
LILAC, PALE = "#dcd0ff", "#efe9ff"
YELLOW, CREAM = "#ffcc33", "#fff1c2"

# id: (cut-out, background, shape colour, height of the corgi as a share of H, x centre)
COVERS = {
    "corgi-music": ("cheering", CREAM, YELLOW, 1.10, 0.66),
    "corgi-history": ("upload-pdf", CREAM, YELLOW, 1.24, 0.66),
    "corgi-nature": ("happy", PALE, LILAC, 1.10, 0.66),
    "corgi-night-study": ("proud", LILAC, PALE, 1.10, 0.66),
}


def cutout(name):
    im = Image.open(ROOT / f"{name}.webp").convert("RGBA")
    return im.crop(im.getbbox())


def save(im, cover_id):
    im = im.convert("RGB")
    im.save(OUT / f"{cover_id}.webp", quality=88, method=6)
    im.resize((320, 160), Image.LANCZOS).save(OUT / "thumbs" / f"{cover_id}.webp", quality=84, method=6)


def smooth(size, bg, paint):
    """Paints shapes at 3x and scales down, for clean edges."""
    im = Image.new("RGB", (size[0] * 3, size[1] * 3), bg)
    paint(ImageDraw.Draw(im), 3)
    return im.resize(size, Image.LANCZOS)


for cover_id, (name, bg, shape, share, cx) in COVERS.items():
    x, r = W * cx, H * 0.56
    base = smooth((W, H), bg, lambda d, k: d.ellipse([(x - r) * k, (H * 0.62 - r) * k, (x + r) * k, (H * 0.62 + r) * k], fill=shape))
    dog = cutout(name)
    h = int(H * share)
    dog = dog.resize((int(dog.width * h / dog.height), h), Image.LANCZOS)
    base.paste(dog, (int(x - dog.width / 2), int(H * 0.09)), dog)
    save(base, cover_id)


def tile(cover_id, bg, draw_one, step=120):
    def paint(d, k):
        for row, y in enumerate(range(-step, H + step, step)):
            for px in range(-step, W + step, step):
                draw_one(d, (px + (step // 2 if row % 2 else 0)) * k, y * k, k)
    save(smooth((W, H), bg, paint), cover_id)


def paw(d, x, y, k):
    d.ellipse([x - 20 * k, y - 4 * k, x + 20 * k, y + 28 * k], fill=LILAC)
    for dx, dy in ((-27, -10), (-10, -25), (10, -25), (27, -10)):
        d.ellipse([x + (dx - 8) * k, y + (dy - 9) * k, x + (dx + 8) * k, y + (dy + 9) * k], fill=LILAC)


def bone(d, x, y, k):
    d.rectangle([x - 24 * k, y - 7 * k, x + 24 * k, y + 7 * k], fill=YELLOW)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = x + sx * 27 * k, y + sy * 8 * k
            d.ellipse([cx - 11 * k, cy - 11 * k, cx + 11 * k, cy + 11 * k], fill=YELLOW)


tile("paw-pattern", PALE, paw)
tile("bone-pattern", CREAM, bone)

faces = Image.new("RGB", (W, H), YELLOW)
for i, name in enumerate(["happy", "winking", "proud", "excited", "cheering", "thinking", "sleepy", "confused", "happy", "winking"]):
    dog = cutout(name)
    dog.thumbnail((190, 190), Image.LANCZOS)
    faces.paste(dog, (i % 5 * 190 + 5 + (190 - dog.width) // 2, i // 5 * 232 + 32), dog)
save(faces, "corgi-faces")
print("Built", len(list(OUT.glob("*.webp"))), "covers")
