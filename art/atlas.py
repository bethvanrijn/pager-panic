"""Original miniature sprites. Run with Python 3 and Pillow to rebuild the atlas."""

from pathlib import Path
from PIL import Image, ImageDraw
import json, math

root = Path(__file__).resolve().parents[1]
out = root / "public/art"
ink = "#171626"
shade = "#323144"
steel = "#596177"
rim = "#a2b5ab"
cream = "#fff0cc"
amber = "#ffc45b"
orange = "#ed8246"
tan = "#b66f55"
teal = "#259b9c"
mint = "#68dfc3"
blue = "#427397"
dark = "#214d62"
red = "#d64c63"
light = "#fc796c"
ruby = "#883953"
plum = "#58324e"


def surface(n):
    im = Image.new("RGBA", (n, n))
    d = ImageDraw.Draw(im)
    return im, d


def rect(d, box, color, edge=None):
    d.rectangle(box, fill=color, outline=edge)


def poly(d, points, color, edge=ink):
    d.polygon(points, fill=color, outline=edge)


def line(d, points, color, w=1):
    d.line(points, fill=color, width=w)


def human(kind, f):
    im, d = surface(40)
    friendly = kind in ["nell", "dev", "guard"]
    # Raised tool on shoulder, boots, belt, gloved arms, backpack and layered head.
    step = [0, 2, 0, -2][f]
    body, shine = (teal, mint) if friendly else (ruby, light)
    for x, offset in [(12, step), (22, -step)]:
        rect(d, (x, 27, x + 5, 34 + offset), ink)
        rect(d, (x + 1, 28, x + 4, 32 + offset), dark if friendly else plum)
        rect(d, (x - 1, 33 + offset, x + 5, 35 + offset), ink)
        rect(d, (x, 33 + offset, x + 3, 33 + offset), steel)
    poly(d, [(11, 16), (24, 16), (29, 21), (28, 29), (24, 31), (11, 30), (8, 25)], body)
    rect(d, (10, 20, 13, 26), shine)
    rect(d, (21, 19, 27, 26), dark if friendly else plum)
    rect(d, (9, 28, 26, 29), ink)
    rect(d, (17, 28, 20, 29), amber)
    if friendly:
        rect(d, (14, 19, 23, 28), dark, ink)
        rect(d, (15, 20, 22, 22), blue)
        rect(d, (16, 24, 20, 25), mint)
        rect(d, (27, 11, 31, 24), steel, ink)
        rect(d, (28, 9, 31, 14), shade, ink)
        rect(d, (29, 9, 30, 10), mint)
        rect(d, (25, 23, 30, 26), cream, ink)
    else:
        rect(d, (7, 21, 12, 27), red, ink)
        rect(d, (23, 23, 29, 28), plum, ink)
        rect(d, (16, 21, 23, 25), ink)
        line(d, [(17, 22), (18, 23), (20, 21)], light)
    if kind == "kid":
        poly(
            d,
            [
                (9, 16),
                (11, 9),
                (16, 5),
                (22, 5),
                (27, 10),
                (29, 18),
                (24, 21),
                (14, 20),
            ],
            red,
        )
        poly(d, [(12, 16), (15, 11), (22, 10), (26, 14), (25, 18), (15, 18)], ink)
        rect(d, (16, 14, 18, 15), light)
        rect(d, (22, 13, 24, 14), cream)
    elif kind == "hacker":
        poly(
            d, [(8, 13), (12, 6), (23, 4), (27, 8), (27, 17), (24, 20), (12, 18)], plum
        )
        rect(d, (12, 10, 26, 16), ink)
        rect(d, (13, 11, 25, 13), red)
        rect(d, (14, 11, 18, 11), cream)
        rect(d, (24, 7, 30, 11), steel, ink)
    else:
        cap, hi = (
            (orange, amber)
            if kind == "nell"
            else (blue, mint)
            if kind == "dev"
            else (steel, cream)
        )
        rect(d, (11, 8, 25, 18), ink)
        rect(d, (12, 11, 24, 17), tan)
        rect(d, (12, 13, 23, 16), shade)
        poly(
            d,
            [(9, 13), (11, 7), (15, 4), (22, 4), (26, 7), (28, 14), (24, 16), (10, 15)],
            cap,
        )
        line(d, [(12, 9), (14, 6), (21, 6)], hi, 2)
        rect(d, (10, 12, 27, 14), hi)
        if kind == "guard":
            rect(d, (12, 10, 25, 13), ink)
            rect(d, (14, 11, 23, 11), mint)
        if kind == "nell":
            rect(d, (23, 7, 24, 11), tan)
    return im


def bot(kind, f):
    im, d = surface(40)
    friend = kind in ["agent", "rover", "oracle"]
    sway = [0, 1, 0, -1][f]
    base, lit, deep = (teal, mint, dark) if friend else (red, light, ruby)
    if kind in ["drone", "agent", "wisp", "oracle"]:
        wings = [
            (4, 18 + sway),
            (10, 15),
            (14, 16),
            (13, 22),
            (7, 24 + sway),
            (3, 23 + sway),
        ]
        poly(d, wings, base)
        poly(d, [(40 - x, y) for x, y in wings], base)
        rect(d, (8, 24 + sway, 10, 26 + sway), amber)
        rect(d, (29, 24 + sway, 31, 26 + sway), amber)
    else:
        for x, move in [(5, sway), (27, -sway)]:
            rect(d, (x, 23 + move, x + 7, 32 + move), shade, ink)
            for y in [25, 28, 31]:
                rect(d, (x + 1, y + move, x + 5, y + move), steel)
    if kind in ["wisp", "oracle"]:
        poly(d, [(19, 3), (32, 16), (29, 24), (20, 34), (8, 24), (6, 17)], deep)
        poly(d, [(19, 5), (29, 17), (20, 26), (10, 17)], base)
        poly(d, [(20, 9), (26, 17), (20, 22), (14, 17)], ink)
        rect(d, (18, 15, 22, 18), cream)
        rect(d, (19, 26, 21, 30), lit)
    elif kind == "tank":
        poly(
            d,
            [
                (4, 19),
                (10, 12),
                (26, 12),
                (34, 19),
                (34, 28),
                (27, 32),
                (9, 31),
                (4, 27),
            ],
            deep,
        )
        rect(d, (8, 18, 30, 27), base, ink)
        rect(d, (12, 9, 26, 19), steel, ink)
        rect(d, (16, 18, 23, 31), shade, ink)
        rect(d, (17, 27, 22, 31), light, ink)
        rect(d, (11, 21, 14, 23), amber)
        rect(d, (26, 21, 29, 23), amber)
    elif kind == "fork":
        poly(
            d, [(5, 17), (10, 9), (27, 9), (34, 17), (32, 29), (22, 33), (8, 28)], deep
        )
        for x, h in [(9, 4), (21, 2)]:
            rect(d, (x, h + 5, x + 9, h + 19), red, ink)
            rect(d, (x + 2, h + 8, x + 7, h + 14), ink)
            rect(d, (x + 3, h + 10, x + 6, h + 11), cream)
        rect(d, (12, 25, 26, 27), light)
    else:
        poly(
            d,
            [
                (9, 13),
                (13, 9),
                (25, 9),
                (30, 14),
                (29, 25),
                (24, 29),
                (13, 28),
                (9, 24),
            ],
            cream if friend else base,
        )
        rect(d, (11, 14, 28, 24), ink)
        rect(d, (13, 16, 26, 22), dark if friend else plum)
        if friend:
            rect(d, (15, 17, 17, 19), mint)
            rect(d, (22, 17, 24, 19), mint)
            rect(d, (18, 21, 21, 21), mint)
            line(d, [(22, 9), (23, 6), (26, 5)], steel)
            rect(d, (25, 3, 27, 5), amber)
        else:
            line(d, [(13, 16), (17, 18)], cream, 2)
            line(d, [(25, 16), (21, 18)], amber, 2)
        rect(d, (14, 25, 20, 26), base)
        rect(d, (24, 25, 25, 26), orange)
    return im


def boss(kind, f):
    im, d = surface(96)
    s = [0, 1, 0, -1][f]
    # Common undercarriage, distinct bodies and articulated appendages.
    for x, o in [(20, s), (64, -s)]:
        poly(
            d,
            [
                (x, 59),
                (x + 13, 59),
                (x + 12, 75 + o),
                (x + 16, 79 + o),
                (x + 14, 85 + o),
                (x - 5, 85 + o),
                (x - 6, 78 + o),
                (x, 74 + o),
            ],
            shade,
        )
        rect(d, (x, 65, x + 9, 69), ruby)
        rect(d, (x - 3, 79 + o, x + 10, 81 + o), steel)
    if kind == "tyrant":
        for x, o in [(5, s), (75, -s)]:
            rect(d, (x + 3, 36 + o, x + 13, 55 + o), steel, ink)
            rect(d, (x, 48 + o, x + 15, 61 + o), ruby, ink)
            poly(
                d,
                [
                    (x, 57 + o),
                    (x + 14, 57 + o),
                    (x + 12, 69 + o),
                    (x + 8, 70 + o),
                    (x + 9, 63 + o),
                    (x + 5, 62 + o),
                    (x + 4, 68 + o),
                    (x, 65 + o),
                ],
                red,
            )
        poly(
            d,
            [
                (14, 32),
                (22, 19),
                (63, 16),
                (78, 25),
                (80, 52),
                (72, 65),
                (23, 67),
                (14, 57),
            ],
            red,
        )
        poly(d, [(15, 32), (25, 21), (62, 18), (75, 24), (65, 32)], light)
        rect(d, (30, 18, 59, 21), ink)
        poly(
            d,
            [
                (32, 18),
                (32, 8),
                (37, 10),
                (40, 7),
                (44, 9),
                (47, 6),
                (51, 9),
                (56, 6),
                (56, 18),
            ],
            cream,
        )
        rect(d, (20, 33, 67, 53), ruby, ink)
        rect(d, (23, 35, 64, 50), ink)
        line(d, [(26, 38), (38, 42), (38, 45), (30, 43)], amber, 3)
        line(d, [(60, 37), (48, 43), (48, 46), (56, 42)], amber, 3)
        rect(d, (27, 55, 66, 59), ink)
        poly(
            d,
            [
                (32, 57),
                (59, 57),
                (57, 66),
                (61, 71),
                (56, 73),
                (52, 71),
                (48, 74),
                (45, 72),
                (40, 74),
                (36, 70),
            ],
            cream,
        )
        for y in [61, 64, 67]:
            line(d, [(39, y), (51, y)], tan)
        for y in [34, 38, 42, 46]:
            rect(d, (71, y, 76, y + 1), plum)
    elif kind == "bearer":
        poly(
            d,
            [
                (12, 32),
                (27, 20),
                (70, 21),
                (82, 31),
                (78, 64),
                (68, 72),
                (23, 68),
                (12, 58),
            ],
            ruby,
        )
        for x, y in [(11, 15 + s), (51, 12 - s)]:
            rect(d, (x, y, x + 30, y + 43), steel, ink)
            poly(d, [(x, y), (x + 6, y - 6), (x + 33, y - 6), (x + 30, y)], rim)
            rect(d, (x + 3, y + 4, x + 27, y + 19), ink)
            line(d, [(x + 6, y + 8), (x + 12, y + 12)], light, 3)
            line(d, [(x + 24, y + 7), (x + 18, y + 12)], amber, 3)
            for j in [23, 29, 35]:
                rect(d, (x + 4, y + j, x + 26, y + j + 3), shade, ink)
                rect(d, (x + 6, y + j + 1, x + 8, y + j + 1), light)
        rect(d, (30, 57, 63, 68), ink)
        rect(d, (34, 60, 59, 62), orange)
        for x in [3, 81]:
            rect(d, (x, 38, x + 11, 57), red, ink)
            rect(d, (x + 2, 53, x + 9, 62), steel, ink)
    else:
        d.ellipse((12, 2, 83, 26), outline=ink, width=5)
        d.ellipse((12, 1, 83, 25), outline=amber, width=3)
        for x in [5, 75]:
            poly(
                d,
                [
                    (x, 27),
                    (x + 15, 36),
                    (x + 12, 59),
                    (x + 7, 70),
                    (x + 5, 48),
                    (x, 41),
                ],
                amber,
            )
        poly(
            d,
            [
                (18, 28),
                (27, 18),
                (70, 18),
                (80, 29),
                (74, 66),
                (65, 78),
                (30, 76),
                (17, 65),
            ],
            ruby,
        )
        poly(d, [(24, 31), (69, 29), (68, 62), (59, 69), (25, 64)], cream)
        rect(d, (23, 26, 72, 37), red, ink)
        for x in [29, 42, 55, 66]:
            rect(d, (x, 19, x + 3, 29), amber, ink)
        line(d, [(29, 42), (40, 47)], ink, 3)
        line(d, [(62, 40), (51, 47)], ink, 3)
        poly(d, [(36, 54), (46, 49), (57, 53), (53, 61), (42, 62)], ink)
        rect(d, (42, 55, 51, 57), light)
    for x in [19, 70]:
        rect(d, (x, 52, x + 2, 54), amber)
    return im


def crate(f):
    im, d = surface(40)
    poly(d, [(3, 13), (10, 7), (31, 7), (37, 13), (37, 30), (30, 35), (3, 32)], orange)
    poly(d, [(3, 13), (10, 7), (31, 7), (36, 12), (30, 16)], cream)
    poly(d, [(30, 16), (37, 12), (37, 30), (30, 35)], tan)
    rect(d, (5, 15, 28, 31), amber, ink)
    rect(d, (8, 18, 25, 28), shade, ink)
    for x in [8, 24]:
        rect(d, (x, 10, x + 3, 14), tan)
    for x in [6, 26]:
        rect(d, (x, 29, x + 1, 30), cream)
    return im


def wing(f):
    """Swept wings, twin thrusters and a hot-pink targeting visor."""
    im, d = surface(40)
    for flip in [False, True]:
        points = [(3, 12), (12, 15), (17, 21), (16, 28), (7, 23), (2, 20)]
        poly(d, [(39 - x if flip else x, y) for x, y in points], ruby)
        x = 29 if flip else 8
        rect(d, (x, 10, x + 3, 20), steel, ink)
        rect(d, (x + 1, 8 - f % 2, x + 2, 11), light)
    poly(d, [(19, 5), (25, 14), (24, 26), (20, 34), (15, 26), (14, 16)], red)
    poly(d, [(19, 12), (23, 17), (20, 22), (16, 18)], ink)
    line(d, [(17, 16), (20, 18), (22, 16)], cream)
    rect(d, (18, 25, 21, 28), light)
    return im


def relay(f):
    """An uplink on caterpillar tracks with a satellite dish and exposed coil."""
    im, d = surface(40)
    rect(d, (4, 24, 13, 34), shade, ink)
    rect(d, (26, 24, 35, 34), shade, ink)
    for x in [5, 27]:
        for y in [26, 29, 32]:
            rect(d, (x, y, x + 6, y), steel)
    poly(d, [(7, 22), (12, 17), (29, 17), (34, 23), (30, 31), (11, 31)], ruby)
    rect(d, (12, 22, 28, 28), ink)
    for i in range(4):
        rect(d, (14 + i * 3, 24, 15 + i * 3, 26), light if i <= f else plum)
    rect(d, (17, 12, 22, 22), steel, ink)
    poly(d, [(6, 9), (10, 6), (26, 14), (29, 19), (23, 21), (16, 18), (8, 14)], red)
    line(d, [(9, 8), (25, 15)], cream, 2)
    line(d, [(17, 13), (22, 4)], rim, 2)
    rect(d, (21, 2, 24, 5), amber)
    return im


def reel(d, cx, cy, r, f):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=plum, outline=ink, width=2)
    d.ellipse((cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), fill=steel, outline=rim)
    for i in range(3):
        angle = i * math.tau / 3 + f * math.pi / 6
        xx, yy = (
            round(cx + 0.52 * r * math.cos(angle)),
            round(cy + 0.52 * r * math.sin(angle)),
        )
        n = max(1, r // 4)
        d.ellipse((xx - n, yy - n, xx + n, yy + n), fill=ink, outline=plum)
    d.ellipse((cx - 2, cy - 2, cx + 2, cy + 2), fill=amber, outline=ink)


def tape_worm(f):
    im, d = surface(96)
    bob = [0, 1, 0, -1][f]
    # A cable tail curls up behind the two playback heads.
    for i in range(9):
        x = 86 - 3 * i
        y = round(20 + 6 * i + 3 * math.sin(i * 0.7 + f * math.pi / 2))
        d.ellipse((x - 7, y - 5, x + 7, y + 6), fill=ruby, outline=ink, width=2)
        line(d, [(x - 4, y - 3), (x + 2, y - 4)], light, 2)
    poly(
        d,
        [(8, 31), (23, 18), (63, 15), (79, 27), (76, 59), (59, 70), (16, 66), (6, 53)],
        red,
    )
    poly(d, [(9, 31), (24, 18), (63, 16), (72, 23), (53, 26), (21, 35)], light)
    reel(d, 30, 36, 15, f)
    reel(d, 60, 32, 13, -f)
    line(d, [(16, 38), (17, 49), (34, 54), (59, 48), (72, 37)], cream, 2)
    poly(
        d, [(14, 49), (28, 52), (61, 48), (71, 52), (64, 67), (49, 74), (22, 69)], plum
    )
    poly(d, [(20, 54), (35, 58), (56, 53), (62, 54), (55, 66), (36, 67), (23, 62)], ink)
    for x, y in [(26, 56), (34, 58), (46, 57), (54, 55)]:
        poly(d, [(x, y), (x + 5, y), (x + 1, y + 6 + bob)], cream)
    for x in (13, 64):
        poly(
            d,
            [(x, 60), (x + 7, 62), (x + 4, 77 + bob), (x - 5, 82 + bob), (x, 73)],
            steel,
        )
    line(d, [(68, 17), (76, 7 + bob), (84, 9 + bob)], rim, 2)
    d.ellipse((81, 6 + bob, 88, 13 + bob), fill=amber, outline=ink)
    return im


def horn(d, x, y, side, k):
    # Flared brass mouth with a dark driver and stepped reflected light.
    poly(
        d,
        [
            (x, y - 3),
            (x + side * 10, y - 6),
            (x + side * 22, y - 14),
            (x + side * 22, y + 10),
            (x + side * 10, y + 4),
            (x, y + 3),
        ],
        k,
    )
    xx = x + side * 22
    d.ellipse((xx - 5, y - 14, xx + 5, y + 10), fill=plum, outline=amber, width=2)
    line(d, [(xx, y - 7), (xx, y + 4)], ink, 2)


def snooze_director(f):
    im, d = surface(96)
    bob = [0, 1, 0, -1][f]
    for x in (33, 61):
        poly(
            d,
            [
                (x, 61),
                (x + 6, 62),
                (x + 12, 83),
                (x + 10, 88),
                (x - 8, 88),
                (x - 7, 81),
                (x + 2, 80),
            ],
            steel,
        )
    for side in (-1, 1):
        horn(d, 48 + side * 19, 31 + bob, side, orange)
        horn(d, 48 + side * 14, 52 - bob, side, amber)
    poly(
        d,
        [
            (27, 28),
            (33, 19),
            (62, 19),
            (70, 29),
            (64, 65),
            (54, 74),
            (34, 69),
            (27, 55),
        ],
        ruby,
    )
    d.ellipse((28, 24, 66, 61), fill=cream, outline=ink, width=2)
    d.arc((31, 27, 63, 58), 185, 355, fill=tan, width=3)
    for x, y in [(48, 28), (61, 41), (47, 55), (34, 41)]:
        rect(d, (x - 1, y - 1, x + 1, y + 1), shade)
    line(d, [(37, 34), (46, 40), (54, 33 + bob)], ink, 3)
    d.ellipse((43, 37, 49, 43), fill=red, outline=ink)
    rect(d, (36, 62, 58, 66), ink)
    for x in range(38, 58, 4):
        rect(d, (x, 63, x + 1, 65), amber)
    poly(d, [(32, 20), (39, 10), (55, 10), (63, 20)], steel)
    rect(d, (35, 9 + bob, 59, 14 + bob), red, ink)
    rect(d, (38, 9 + bob, 56, 10 + bob), light)
    line(d, [(48, 9), (50, 4), (55, 3)], amber, 2)
    return im


def spool_diver(f):
    im, d = surface(40)
    for side in (-1, 1):
        poly(
            d,
            [
                (20 + side * 7, 17),
                (20 + side * 17, 12),
                (20 + side * 16, 23),
                (20 + side * 7, 28),
            ],
            steel,
        )
    poly(d, [(9, 14), (16, 7), (27, 9), (31, 17), (28, 30), (20, 35), (12, 29)], ruby)
    reel(d, 20, 18, 8, f)
    rect(d, (16, 28, 24, 30), light)
    return im


def bellhop(f):
    im, d = surface(40)
    bob = [0, 1, 0, -1][f]
    poly(
        d,
        [
            (6, 23),
            (12, 19),
            (13, 12),
            (18, 7),
            (23, 7),
            (28, 13),
            (29, 19),
            (35, 24),
            (32, 28),
            (9, 28),
        ],
        orange,
    )
    d.arc((13, 8, 27, 24), 184, 312, fill=cream, width=2)
    rect(d, (13, 18, 27, 21), ink)
    rect(d, (18 + bob, 19, 22 + bob, 20), red)
    rect(d, (10, 24, 32, 26), amber)
    d.ellipse((17 + bob, 28, 23 + bob, 34), fill=steel, outline=ink)
    return im


sprites = {}
for name in [
    "nell",
    "dev",
    "guard",
    "kid",
    "hacker",
    "agent",
    "rover",
    "oracle",
    "drone",
    "wisp",
    "tank",
    "fork",
    "swarm",
    "tyrant",
    "bearer",
    "calendar",
    "crate",
]:
    fn = (
        human
        if name in ["nell", "dev", "guard", "kid", "hacker"]
        else boss
        if name in ["tyrant", "bearer", "calendar"]
        else bot
    )
    sprites[name] = [crate(f) if name == "crate" else fn(name, f) for f in range(4)]
sprites["wing"] = [wing(f) for f in range(4)]
sprites["relay"] = [relay(f) for f in range(4)]
for name, draw_frame in [
    ("worm", tape_worm),
    ("director", snooze_director),
    ("spool", spool_diver),
    ("chime", bellhop),
]:
    sprites[name] = [draw_frame(f) for f in range(4)]
# A scrap of masking tape, torn across a drawing in blue pencil.
tag, d = surface(24)
poly(
    d,
    [(2, 5), (19, 2), (22, 4), (21, 18), (17, 18), (16, 20), (2, 21), (3, 17)],
    "#e8d7b1",
)
blue_pencil = "#405783"
d.ellipse((10, 9, 14, 14), fill=blue_pencil)
for points in [
    [(11, 11), (8, 9), (7, 6)],
    [(11, 12), (7, 11), (5, 12)],
    [(11, 13), (8, 15), (7, 18)],
    [(13, 10), (15, 7), (16, 6)],
    [(13, 11), (17, 9), (19, 9)],
    [(14, 12), (17, 12), (18, 15)],
    [(12, 14), (14, 15), (15, 17)],
]:
    line(d, points, blue_pencil)
sprites["pencil-tag"] = [tag] * 4
tag.save(out / "pencil-tag.png")
w = 384
h = sum(frames[0].height for frames in sprites.values())
atlas = Image.new("RGBA", (w, h))
index = {}
y = 0
for name, frames in sprites.items():
    n = frames[0].width
    for f, im in enumerate(frames):
        atlas.paste(im, (f * n, y))
    index[name] = [0, y, n, n]
    y += n
    if name in [
        "nell",
        "agent",
        "tyrant",
        "calendar",
        "bearer",
        "crate",
        "wisp",
        "tank",
        "rover",
        "relay",
        "wing",
        "worm",
        "director",
        "spool",
        "chime",
    ]:
        frames[0].save(out / (name + ".png"))
atlas.save(out / "atlas.png", optimize=True)
(out / "atlas.json").write_text(json.dumps(index, indent=2) + "\n")

# End-of-shift clock portraits. The failure face has a loose hand and a snapped bell.
digits = {
    "0": ("111", "101", "101", "101", "111"),
    "6": ("111", "100", "111", "101", "111"),
    ":": ("0", "1", "0", "1", "0"),
}
for success in [False, True]:
    im, d = surface(72)
    for x in [14, 47]:
        rect(d, (x, 50, x + 8, 59), shade, ink)
        rect(d, (x - 2, 57, x + 9, 60), steel, ink)
    poly(
        d,
        [(9, 26), (16, 18), (56, 18), (64, 26), (60, 49), (54, 54), (17, 54), (10, 47)],
        teal if success else steel,
    )
    poly(
        d, [(12, 27), (18, 20), (54, 20), (60, 25), (55, 28)], mint if success else rim
    )
    rect(d, (14, 28, 57, 46), shade, ink)
    rect(d, (17, 31, 54, 43), dark if success else ink)
    for x, o in [(10, 0), (48, 0 if success else 6)]:
        poly(
            d,
            [
                (x, 18 + o),
                (x + 3, 10 + o),
                (x + 11, 7 + o),
                (x + 17, 13 + o),
                (x + 14, 18 + o),
            ],
            amber if success else ruby,
        )
        line(d, [(x + 4, 13 + o), (x + 10, 10 + o)], cream if success else red)
    if success:
        x = 19
        for ch in "06:00":
            pat = digits[ch]
            for y, row in enumerate(pat):
                for j, v in enumerate(row):
                    if v == "1":
                        rect(
                            d, (x + j * 2, 32 + y * 2, x + j * 2 + 1, 33 + y * 2), mint
                        )
            x += len(pat[0]) * 2 + 1
        for xx, yy in [(6, 8), (63, 14), (34, 7)]:
            line(d, [(xx - 3, yy), (xx + 3, yy)], amber)
            line(d, [(xx, yy - 3), (xx, yy + 3)], cream)
    else:
        for x in [22, 43]:
            line(d, [(x, 33), (x + 5, 38)], light, 2)
            line(d, [(x + 5, 33), (x, 38)], light, 2)
        line(d, [(34, 20), (32, 24), (36, 26), (32, 29)], ink)
    im.save(out / ("dawn.png" if success else "offline.png"))
