"""Render the opening short from the cabinet's own backgrounds, sprites and type.

Install Pillow, fonttools[woff], and numpy. Requires ffmpeg with libx264.
The default Ticket Tyrant scene uses the archived fal render from the cabinet cover.
"""

from pathlib import Path
import argparse
import io
import json
import math
import random
import subprocess
import tempfile
import wave

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/art"
MEDIA = ROOT / "public/media"
W, H, FPS, SECONDS = 640, 360, 24, 14
INK, CREAM, GOLD, RED, MINT = "#151424", "#fff1cb", "#ffbf59", "#ff4978", "#77f7d4"
NEAREST = Image.Resampling.NEAREST


def fonts(family, sizes):
    font = TTFont(ROOT / ("public/fonts/" + family + ".woff2"))
    font.flavor = None
    buffer = io.BytesIO()
    font.save(buffer)
    return {
        size: ImageFont.truetype(io.BytesIO(buffer.getvalue()), size) for size in sizes
    }


pixel = fonts("arcade", [9, 11, 16, 21, 34, 49])
mono = fonts("mono", [13, 15])
atlas = Image.open(ART / "atlas.png").convert("RGBA")
coords = json.loads((ART / "atlas.json").read_text())
frames = {}
for name, (left, top, w, h) in coords.items():
    frames[name] = [
        atlas.crop((left + i * w, top, left + (i + 1) * w, top + h)) for i in range(4)
    ]
cover = Image.open(ART / "cover.webp").convert("RGB")
roof, hall = [Image.open(ART / f"shift-{i}.webp").convert("RGB") for i in range(2)]
rng = random.Random(902)
scraps = [
    (rng.randrange(720), rng.randrange(400), rng.uniform(0, 6), rng.randrange(15, 35))
    for _ in range(30)
]


def camera(source, cx, cy, width):
    height = width * H / W
    x = min(max(0, cx - width / 2), source.width - width)
    y = min(max(0, cy - height / 2), source.height - height)
    return source.crop((int(x), int(y), int(x + width), int(y + height))).resize(
        (W, H), NEAREST
    )


def sprite(im, name, frame, x, feet, size):
    pose = frames[name][int(frame) % 4].resize((int(size), int(size)), NEAREST)
    im.paste(pose, (int(x - size / 2), int(feet - size)), pose)


def letters(draw, xy, msg, font, fill=CREAM, shadow=2):
    x, y = xy
    draw.text((x + shadow, y + shadow), msg, font=font, fill=INK)
    draw.text((x, y), msg, font=font, fill=fill)


def scraps_in_wind(im, t, density):
    draw = ImageDraw.Draw(im)
    for i, (sx, sy, phase, speed) in enumerate(scraps[:density]):
        x = int((sx - speed * t * 2) % 700 - 30)
        y = int((sy + t * speed + 7 * math.sin(t * 3 + phase)) % 412 - 26)
        w = int(3 + 3 * abs(math.sin(t * 4 + phase)))
        draw.polygon(
            [(x, y), (x + w, y - 2), (x + w + 2, y), (x + 2, y + 3)],
            fill=("#ffd995", "#f3aea0", "#ca877b")[i % 3],
        )


def tall(im, center):
    left = round(center) - 120
    return im.crop((left, 0, left + 240, 360)).resize((320, 480), NEAREST)


def opening(t, portrait=False):
    im = camera(roof, 585 + t * 10, 214, 710 - 15 * t)
    d = ImageDraw.Draw(im)
    # Nell crosses the light from the windows and stops at the first page.
    x = 201 + min(1.65, t) * 38
    sprite(im, "nell", min(1.65, t) * 7, x, 295, 82)
    sprite(im, "agent", t * 5, x - 54, 278 + 4 * math.sin(t * 4), 41)
    if portrait:
        im = tall(im, x)
        d = ImageDraw.Draw(im)
    letters(d, (32, 27), "05:59", pixel[21], MINT)
    letters(d, (33, 56), "MUNICIPAL CLOCK EXCHANGE", mono[15])
    if t >= 1.5:
        slide = int(28 * max(0, 1 - (t - 1.5) * 5))
        left, top = (16, 113) if portrait else (318, 219)
        top += slide
        d.rounded_rectangle(
            (left, top, left + 287, top + 75),
            radius=4,
            fill=INK,
            outline=GOLD,
            width=2,
        )
        letters(d, (left + 15, top + 11), "INCOMING PAGE", pixel[9], GOLD)
        letters(d, (left + 15, top + 32), "Nell, check tomorrow.", mono[15], CREAM)
    return im


def tyrant(t, generated=None, portrait=False):
    if generated is None:
        im = camera(cover, 1340 + 36 * math.sin(t * 0.72), 257 + 12 * t, 1015 - 36 * t)
    else:
        im = (
            Image.open(generated)
            .convert("RGB")
            .resize((W, H), Image.Resampling.LANCZOS)
        )
    scraps_in_wind(im, t, 25)
    if portrait:
        im = tall(im, 343 + 18 * math.sin(t * 0.8))
    d = ImageDraw.Draw(im)
    if t > 0.62:
        y = int((355 if portrait else 235) + 60 * max(0, 1 - (t - 0.62) * 4))
        d.polygon(
            [(22, y + 4), (304, y), (310, y + 82), (26, y + 88)],
            fill="#efe0ba",
            outline=INK,
            width=3,
        )
        d.text((37, y + 12), "CITY SCHEDULER / 000001", font=mono[13], fill="#703851")
        d.text((35, y + 37), "CANCELED", font=pixel[21], fill="#a7344d")
        d.text((37, y + 64), "APPLIES TO: TOMORROW", font=mono[13], fill="#63304a")
    return im


def breach(t, portrait=False):
    im = camera(hall, 625 + 12 * math.sin(t), 228, 740 - 13 * t)
    d = ImageDraw.Draw(im)
    for row in range(7):
        # Stagger arrivals at the vanishing point. The near ranks overtake the camera.
        z = (t * 0.17 + row / 7) % 1
        depth = z**1.65
        for col in range(-3, 4):
            x = 323 + col * (9 + depth * 83) + math.sin(row + t * 1.9) * 7
            y = 161 + depth * 168
            sprite(
                im,
                "tank" if (col + row) % 5 == 0 else "swarm",
                t * 7 + col,
                x,
                y,
                10 + depth * 52,
            )
    crew_x = 295 + math.sin(t * 1.6) * 72
    for i in range(13):
        cx = crew_x + ((i % 7) - 3) * 23
        if t > 0.5 + i * 0.075:
            y = 345 - ((i * 37 + t * 235) % 175)
            d.line((cx, y, cx + (320 - cx) * 0.09, y - 13), fill=MINT, width=2)
            sprite(
                im,
                ("dev", "agent", "guard", "rover")[i % 4],
                t * 6 + i,
                cx,
                346 + (i // 7) * 10,
                39,
            )
    sprite(im, "nell", t * 6, crew_x, 353, 57)
    for i in range(8):
        y = 166 + ((t * 69 + i * 25) % 142)
        x = int(320 + (i - 3.5) * (y - 132) * 0.32)
        d.polygon(
            [(x, y - 6), (x + 4, y), (x, y + 6), (x - 4, y)], fill=RED, outline=CREAM
        )
    if portrait:
        im = tall(im, 308 + 30 * math.sin(t * 1.6))
        d = ImageDraw.Draw(im)
    letters(d, (30, 27), "ALL HANDS", pixel[16], MINT)
    letters(d, (30, 53), "Keep the first bus on time.", mono[15])
    return im


def title(t, portrait=False):
    im = camera(cover, 1010 - 9 * t, 410, 1430 - 10 * t)
    scraps_in_wind(im, t + 7, 14)
    d = ImageDraw.Draw(im)
    if portrait:
        im = tall(im, 420 - 8 * t)
        d = ImageDraw.Draw(im)
        d.rectangle((0, 263, 320, 480), fill=INK)
        letters(d, (24, 280), "NIGHTSHIFT ARCADE", pixel[9], MINT)
        letters(d, (20, 302), "PAGER", pixel[49], CREAM, 4)
        letters(d, (20, 364), "PANIC", pixel[49], GOLD, 4)
        letters(d, (24, 438), "The city needs a morning.", mono[15], CREAM)
        return im
    letters(d, (27, 81), "NIGHTSHIFT ARCADE", pixel[9], MINT)
    letters(d, (22, 108), "PAGER", pixel[49], CREAM, 4)
    letters(d, (22, 170), "PANIC", pixel[49], GOLD, 4)
    letters(d, (29, 254), "The city needs a morning.", mono[15], CREAM)
    return im


def score(path):
    rate = 44100
    mix = np.zeros(SECONDS * rate, dtype=float)

    def note(start, duration, pitch, amp, wave_type="sine", glide=0):
        count = min(int(duration * rate), len(mix) - int(start * rate))
        if count <= 0:
            return
        t = np.arange(count) / rate
        angle = 2 * np.pi * (pitch * t + glide * t * t / 2)
        tone = np.sin(angle)
        if wave_type == "pulse":
            tone = (tone + np.sin(angle * 3) / 3 + np.sin(angle * 5) / 5) * 0.8
        env = (
            np.minimum(t / 0.014, 1)
            * np.minimum((count / rate - t) / 0.09, 1)
            * np.exp(-t / (duration * 0.7))
        )
        mix[int(start * rate) : int(start * rate) + count] += amp * tone * env

    for k in range(26):
        t = k * 0.5
        n = [130.81, 155.56, 116.54, 103.83][(k // 4) % 4]
        note(t, 0.46, n, 0.13, "pulse")
        if k >= 6:
            note(t, 0.18, 85, 0.18, glide=-160)
        if 12 <= k <= 21:
            note(t + 0.25, 0.12, n * 3, 0.11, "pulse")
    for t in [1.5, 1.73, 2.07]:
        note(t, 0.15, 990, 0.18, "pulse")
    note(3.25, 0.9, 86, 0.24, "pulse", -42)
    for i, n in enumerate([261.63, 311.13, 392, 523.25]):
        note(10.5 + i * 0.22, 1.8, n, 0.13, "pulse")
    note(12.65, 1.25, 130.81, 0.15)
    mix *= np.minimum((SECONDS - np.arange(len(mix)) / rate) / 0.55, 1)
    with wave.open(str(path), "wb") as out:
        out.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        out.writeframes((np.tanh(mix * 1.8) * 25500).astype("<i2").tobytes())


def render(source):
    MEDIA.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as directory:
        tmp = Path(directory)
        if source:
            subprocess.run(
                [
                    "ffmpeg",
                    "-loglevel",
                    "error",
                    "-i",
                    source,
                    "-vf",
                    # Fit the whole four-second performance between the page and the server-hall cut.
                    "trim=duration=4,setpts=(PTS-STARTPTS)*0.8125,fps=24,"
                    "scale=640:360:force_original_aspect_ratio=increase,crop=640:360",
                    "-frames:v",
                    "78",
                    str(tmp / "shot-%03d.png"),
                ],
                check=True,
            )
        score(tmp / "score.wav")
        cmd = [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "640x360",
            "-r",
            str(FPS),
            "-i",
            "pipe:0",
            "-i",
            str(tmp / "score.wav"),
            "-vf",
            "scale=1280:720:flags=neighbor",
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "23",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "96k",
            "-movflags",
            "+faststart",
            str(MEDIA / "intro.mp4"),
        ]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
            for i in range(SECONDS * FPS):
                t = i / FPS
                if t < 3.25:
                    im = opening(t)
                elif t < 6.5:
                    frame = tmp / f"shot-{i - 77:03}.png" if source else None
                    im = tyrant(t - 3.25, frame)
                elif t < 10.5:
                    im = breach(t - 6.5)
                else:
                    im = title(t - 10.5)
                if i == 285:
                    im.save(MEDIA / "intro-poster.webp", quality=92)
                fade = min(1, t * 4, (SECONDS - t) * 2.8)
                if fade < 1:
                    im = ImageEnhance.Brightness(im).enhance(fade)
                proc.stdin.write(im.tobytes())
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError("film encoding failed")


def encode_inline():
    # The master doubles the 640x360 pixel-art frames. Ship native resolution
    # in the cabinet, and keep the full-size download for sharing.
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(MEDIA / "intro.mp4"),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-vf",
            "scale=640:360:flags=area,setsar=1",
            "-c:v",
            "libx264",
            "-profile:v",
            "baseline",
            "-level:v",
            "3.0",
            "-preset",
            "slow",
            "-crf",
            "22",
            "-maxrate",
            "1400k",
            "-bufsize",
            "2100k",
            "-pix_fmt",
            "yuv420p",
            "-g",
            "48",
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            str(MEDIA / "intro-inline.mp4"),
        ],
        check=True,
    )


def export_portrait(folder, source):
    """Reframe the same four shots and place the original lettering in the phone safe area."""
    folder.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as directory:
        tmp = Path(directory)
        subprocess.run(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-i",
                str(source),
                "-vf",
                "trim=duration=4,setpts=(PTS-STARTPTS)*0.8125,fps=12,scale=640:360",
                "-frames:v",
                "39",
                str(tmp / "boss-%02d.png"),
            ],
            check=True,
        )
        for second in range(SECONDS):
            sheet = Image.new("RGB", (320 * 4, 480 * 3))
            for local in range(12):
                i = second * 12 + local
                t = i / 12
                if t < 3.25:
                    im = opening(t, portrait=True)
                elif t < 6.5:
                    im = tyrant(t - 3.25, tmp / f"boss-{i - 38:02}.png", portrait=True)
                elif t < 10.5:
                    im = breach(t - 6.5, portrait=True)
                else:
                    im = title(t - 10.5, portrait=True)
                fade = min(1, t * 4, (SECONDS - t) * 2.8)
                if fade < 1:
                    im = ImageEnhance.Brightness(im).enhance(fade)
                sheet.paste(im, ((local % 4) * 320, (local // 4) * 480))
            sheet.save(folder / f"scene-{second:02}.webp", quality=68, method=4)


def export_cabinet_film(source):
    """Pack one second of film per sheet so playback can start on the first image."""
    folder = MEDIA / "frames"
    folder.mkdir(exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(MEDIA / "intro.mp4"),
            "-an",
            "-vf",
            "fps=12,scale=480:270:flags=area,tile=4x3",
            "-c:v",
            "libwebp",
            "-quality",
            "68",
            "-compression_level",
            "4",
            "-start_number",
            "0",
            str(folder / "scene-%02d.webp"),
        ],
        check=True,
    )
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(MEDIA / "intro.mp4"),
            "-vn",
            "-t",
            str(SECONDS),
            "-ar",
            "22050",
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(folder / "score.wav"),
        ],
        check=True,
    )
    export_portrait(folder / "portrait", source)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--tyrant-shot",
        default=ROOT / "art/tyrant-motion.mp4",
        help="Four-second landscape image-to-video shot.",
    )
    source = parser.parse_args().tyrant_shot
    render(source)
    encode_inline()
    export_cabinet_film(source)
