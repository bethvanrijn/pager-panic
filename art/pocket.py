"""Nell's two recovered pencil and paint studies. Rebuild with Python and Pillow."""

from math import cos, sin, radians
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "public/art"
rng = Random(83)
blue = "#4d6687"
im = Image.new("RGBA", (192, 82))
draw = ImageDraw.Draw(im)
# An open window corner. The pencilled rings stop halfway across the page.
draw.line([(2, 5), (75, 6), (139, 5)], fill="#969ca4")
draw.line([(9, 1), (10, 34), (9, 75)], fill="#8f989e", width=2)
hub = (61, 27)
ends = [
    (11, 6),
    (36, 5),
    (73, 6),
    (114, 5),
    (137, 28),
    (112, 65),
    (55, 71),
    (11, 61),
    (10, 30),
]
for i, (x, y) in enumerate(ends):
    if i != 4:
        draw.line([hub, ((x + hub[0]) // 2, (y + hub[1]) // 2 + 2), (x, y)], fill=blue)
for ring in range(1, 8):
    pts = []
    for i in range(5, 12 if ring < 5 else 10):
        x, y = ends[i % len(ends)]
        r = ring / 8.5
        pts.append((int(hub[0] + (x - hub[0]) * r), int(hub[1] + (y - hub[1]) * r)))
    for a, b in zip(pts, pts[1:]):
        draw.line([a, ((a[0] + b[0]) // 2, (a[1] + b[1]) // 2 + 1), b], fill="#7a8797")
draw.line([(91, 12), (91, 32)], fill=blue)
draw.ellipse((89, 32, 94, 39), fill=blue)
for k in range(3):
    draw.line([(90, 34 + k), (86, 32 + k * 3), (84, 33 + k * 3)], fill=blue)
    draw.line([(93, 34 + k), (97, 31 + k * 3), (99, 33 + k * 3)], fill=blue)
im.save(OUT / "pocket-web.png")

im = Image.new("RGBA", (192, 65))
draw = ImageDraw.Draw(im)
for x, y, w, h, col in [
    (48, 21, 42, 10, "#9ab3bd"),
    (70, 25, 53, 8, "#819eac"),
    (100, 28, 43, 9, "#6a88a1"),
    (119, 30, 28, 5, "#657b97"),
]:
    for _ in range(120):
        a, b = rng.uniform(0, 360), rng.random()
        px, py = int(x + w * b * cos(radians(a))), int(y + h * b * sin(radians(a)))
        draw.line(
            (px, py, px + rng.randrange(2, 10), py), fill=col, width=rng.choice((1, 2))
        )
for x, y in [(34, 44), (43, 41), (47, 44)]:
    draw.line([(x, y), (x + 2, y + 1), (x + 4, y - 1)], fill=blue)
im.save(OUT / "pocket-paint.png")
