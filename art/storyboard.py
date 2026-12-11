"""Draw the original design-stage thumbnail board. Requires Pillow."""

from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import random, math

root = Path(__file__).resolve().parents[1]
titles = [
    "PAGED",
    "FIRST RESPONSE",
    "ALL HANDS",
    "MACHINE HELP",
    "RUSH HOUR",
    "ESCALATED",
    "FULLY BOOKED",
    "SHIFT RECEIPT",
]
ink, cream, mint, pink, gold = "#141626", "#fff1ce", "#63e3bd", "#ff5578", "#ffc659"
board = Image.new("RGB", (1008, 424), ink)
D = ImageDraw.Draw(board)
font = ImageFont.load_default(size=14)
for i, title in enumerate(titles):
    random.seed(i + 1)
    im = Image.new(
        "RGB",
        (118, 78),
        [
            "#282340",
            "#282340",
            "#282340",
            "#17363e",
            "#17363e",
            "#17363e",
            "#513047",
            "#1c2634",
        ][i],
    )
    d = ImageDraw.Draw(im)
    d.polygon([(40, 6), (77, 6), (117, 77), (0, 77)], fill="#343349")
    for k in range(7):
        y = 9 + k * k * 2
        d.line([(38 - y // 2, y), (79 + y // 2, y)], fill="#535069")
    for side in [0, 1]:
        for k in range(4):
            x = 10 + k * 6 if side == 0 else 107 - k * 6
            y = 50 - k * 12
            d.rectangle((x - 4, y - 10, x + 3, y + 7), fill="#1a1d32")
            d.line((x - 3, y - 7, x + 1, y - 7), fill="#6f8090")
            d.point((x, y - 4), fill=mint)
    for k in range([2, 4, 6, 8, 30, 6, 18, 0][i]):
        x = random.randint(34, 83)
        y = random.randint(14, 40)
        d.rectangle((x - 2, y - 2, x + 2, y + 2), fill=pink)
        d.line((x - 1, y, x + 1, y), fill=ink)
    if i in [0, 2, 3]:
        d.rectangle((38, 34, 51, 46), fill=gold, outline=ink)
        d.text((40, 34), str(3 + i), fill=ink)
    if i in [5, 6]:
        d.rectangle((43, 11, 74, 31), fill="#c74668", outline=ink)
        d.rectangle((47, 14, 70, 25), fill=cream)
        d.line((49, 17, 54, 20), fill=ink, width=2)
        d.line((68, 17, 63, 20), fill=ink, width=2)
        if i == 6:
            d.ellipse((38, 0, 79, 12), outline=gold, width=2)
        d.polygon([(45, 35), (53, 35), (46, 75), (25, 75)], fill="#a1475b")
    count = [1, 3, 8, 12, 18, 25, 52, 1][i]
    for k in range(count):
        row = k // 9
        x = 59 + (k % 9 - (min(9, count - row * 9) - 1) / 2) * 6
        y = 57 + row * 3
        d.rectangle((x - 2, y - 3, x + 1, y - 1), fill=gold if k == 0 else cream)
        d.rectangle((x - 2, y, x + 2, y + 3), fill=mint)
        if k % 2 == 0 and i < 7:
            d.line((x, y - 6, x, y - 11 - random.randint(0, 4)), fill=mint)
    if i == 7:
        d.rectangle((28, 15, 88, 54), fill=cream, outline=ink)
        d.text((39, 18), "06:00", fill=ink)
        d.line((35, 34, 82, 34), fill=ink)
        d.text((40, 38), "AGAIN?", fill=ink)
    x = 9 + (i % 4) * 250
    y = 12 + i // 4 * 204
    board.paste(im.resize((236, 156), Image.Resampling.NEAREST), (x, y))
    D.text(
        (x, y + 165), f"{i + 1:02}  {title}", font=font, fill=mint if i < 7 else gold
    )
board.save(root / "docs/art/storyboard.png")
