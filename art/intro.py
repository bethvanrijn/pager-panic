"""Render the opening short from the cabinet's own backgrounds, sprites and type.

Install Pillow, fonttools[woff], and numpy. Requires ffmpeg with libx264.
The default Ticket Tyrant scene uses the archived fal render from the cabinet cover.
"""

import argparse
import io
import json
import math
import random
import subprocess
import tempfile
import wave
from functools import cache
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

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


@cache
def scaled_font(font, scale):
    return font if scale == 1 else font.font_variant(size=font.size * scale)


class Stage:
    """Keep shot coordinates in the storyboard grid and draw at delivery resolution."""

    def __init__(self, image, scale):
        self.image = image
        self.draw = ImageDraw.Draw(image)
        self.scale = scale

    def coords(self, *values):
        return tuple(round(v * self.scale) for v in values)

    def sprite(self, name, frame, x, feet, size):
        side = int(size * self.scale)
        pose = frames[name][int(frame) % 4].resize((side, side), NEAREST)
        self.image.paste(pose, self.coords(x - size / 2, feet - size), pose)

    def text(self, xy, msg, font, fill):
        self.draw.text(
            self.coords(*xy), msg, font=scaled_font(font, self.scale), fill=fill
        )

    def letters(self, xy, msg, font, fill=CREAM, shadow=2):
        x, y = xy
        self.text((x + shadow, y + shadow), msg, font, INK)
        self.text(xy, msg, font, fill)


def camera(source, cx, cy, width, scale):
    height = width * H / W
    x = min(max(0, cx - width / 2), source.width - width)
    y = min(max(0, cy - height / 2), source.height - height)
    return source.resize(
        (W * scale, H * scale),
        Image.Resampling.BICUBIC if scale > 1 else NEAREST,
        box=(x, y, x + width, y + height),
    )


def scraps_in_wind(stage, t, density):
    for i, (sx, sy, phase, speed) in enumerate(scraps[:density]):
        x = int((sx - speed * t * 2) % 700 - 30)
        y = int((sy + t * speed + 7 * math.sin(t * 3 + phase)) % 412 - 26)
        w = int(3 + 3 * abs(math.sin(t * 4 + phase)))
        stage.draw.polygon(
            stage.coords(x, y, x + w, y - 2, x + w + 2, y, x + 2, y + 3),
            fill=("#ffd995", "#f3aea0", "#ca877b")[i % 3],
        )


def tall(im, center):
    left = round(center) - 120
    return Stage(im.crop((left, 0, left + 240, 360)).resize((320, 480), NEAREST), 1)


def opening(t, portrait=False):
    scale = 1 if portrait else 3
    im = camera(roof, 585 + t * 10, 214, 710 - 15 * t, scale)
    stage = Stage(im, scale)
    # Nell crosses the light from the windows and stops at the first page.
    x = 201 + min(1.65, t) * 38
    stage.sprite("nell", min(1.65, t) * 7, x, 295, 82)
    stage.sprite("agent", t * 5, x - 54, 278 + 4 * math.sin(t * 4), 41)
    if portrait:
        stage = tall(im, x)
    stage.letters((32, 27), "05:59", pixel[21], MINT)
    stage.letters((33, 56), "MUNICIPAL CLOCK EXCHANGE", mono[15])
    if t >= 1.5:
        slide = int(28 * max(0, 1 - (t - 1.5) * 5))
        left, top = (16, 113) if portrait else (318, 219)
        top += slide
        stage.draw.rounded_rectangle(
            stage.coords(left, top, left + 287, top + 75),
            radius=4 * scale,
            fill=INK,
            outline=GOLD,
            width=2 * scale,
        )
        stage.letters((left + 15, top + 11), "INCOMING PAGE", pixel[9], GOLD)
        stage.letters((left + 15, top + 32), "Nell, check tomorrow.", mono[15], CREAM)
    return stage.image


def tyrant(t, generated=None, portrait=False):
    scale = 1 if portrait else 3
    if generated is None:
        im = camera(
            cover, 1340 + 36 * math.sin(t * 0.72), 257 + 12 * t, 1015 - 36 * t, scale
        )
    else:
        im = Image.open(generated).convert("RGB")
    stage = Stage(im, scale)
    scraps_in_wind(stage, t, 25)
    if portrait:
        stage = tall(im, 343 + 18 * math.sin(t * 0.8))
    if t > 0.62:
        y = int((355 if portrait else 235) + 60 * max(0, 1 - (t - 0.62) * 4))
        stage.draw.polygon(
            stage.coords(22, y + 4, 304, y, 310, y + 82, 26, y + 88),
            fill="#efe0ba",
            outline=INK,
            width=3 * scale,
        )
        stage.text(
            (37, y + 12), "CITY SCHEDULER / 000001", font=mono[13], fill="#703851"
        )
        stage.text((35, y + 37), "CANCELED", font=pixel[21], fill="#a7344d")
        stage.text((37, y + 64), "APPLIES TO: TOMORROW", font=mono[13], fill="#63304a")
    return stage.image


def breach(t, portrait=False):
    scale = 1 if portrait else 3
    im = camera(hall, 625 + 12 * math.sin(t), 228, 740 - 13 * t, scale)
    stage = Stage(im, scale)
    for row in range(7):
        # Stagger arrivals at the vanishing point. The near ranks overtake the camera.
        z = (t * 0.17 + row / 7) % 1
        depth = z**1.65
        for col in range(-3, 4):
            x = 323 + col * (9 + depth * 83) + math.sin(row + t * 1.9) * 7
            y = 161 + depth * 168
            stage.sprite(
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
            stage.draw.line(
                stage.coords(cx, y, cx + (320 - cx) * 0.09, y - 13),
                fill=MINT,
                width=2 * scale,
            )
            stage.sprite(
                ("dev", "agent", "guard", "rover")[i % 4],
                t * 6 + i,
                cx,
                346 + (i // 7) * 10,
                39,
            )
    stage.sprite("nell", t * 6, crew_x, 353, 57)
    for i in range(8):
        y = 166 + ((t * 69 + i * 25) % 142)
        x = int(320 + (i - 3.5) * (y - 132) * 0.32)
        stage.draw.polygon(
            stage.coords(x, y - 6, x + 4, y, x, y + 6, x - 4, y),
            fill=RED,
            outline=CREAM,
            width=scale,
        )
    if portrait:
        stage = tall(im, 308 + 30 * math.sin(t * 1.6))
    stage.letters((30, 27), "ALL HANDS", pixel[16], MINT)
    stage.letters((30, 53), "Keep the first bus on time.", mono[15])
    return stage.image


def title(t, portrait=False):
    scale = 1 if portrait else 3
    im = camera(cover, 1010 - 9 * t, 410, 1430 - 10 * t, scale)
    stage = Stage(im, scale)
    scraps_in_wind(stage, t + 7, 14)
    if portrait:
        stage = tall(im, 420 - 8 * t)
        stage.draw.rectangle((0, 263, 320, 480), fill=INK)
        stage.letters((24, 280), "NIGHTSHIFT ARCADE", pixel[9], MINT)
        stage.letters((20, 302), "PAGER", pixel[49], CREAM, 4)
        stage.letters((20, 364), "PANIC", pixel[49], GOLD, 4)
        stage.letters((24, 438), "The city needs a morning.", mono[15], CREAM)
        return stage.image
    stage.letters((27, 81), "NIGHTSHIFT ARCADE", pixel[9], MINT)
    stage.letters((22, 108), "PAGER", pixel[49], CREAM, 4)
    stage.letters((22, 170), "PANIC", pixel[49], GOLD, 4)
    stage.letters((29, 254), "The city needs a morning.", mono[15], CREAM)
    return stage.image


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


def encode_hd(path, soundtrack, images):
    """Stream full-size RGB frames into one seekable, progressively loaded MP4."""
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
        "1920x1080",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-i",
        str(soundtrack),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-maxrate",
        "8M",
        "-bufsize",
        "12M",
        "-g",
        str(FPS * 2),
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "96k",
        "-movflags",
        "+faststart",
        str(path),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for im in images:
            if im.size != (1920, 1080) or im.mode != "RGB":
                raise ValueError("Expected a 1920 × 1080 RGB frame")
            proc.stdin.write(im.tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("film encoding failed")


def opening_frames(tmp, source):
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
            im.resize((640, 360), Image.Resampling.LANCZOS).save(
                MEDIA / "intro-poster.webp", quality=92
            )
        fade = min(1, t * 4, (SECONDS - t) * 2.8)
        if fade < 1:
            im = ImageEnhance.Brightness(im).enhance(fade)
        yield im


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
                    # Fit the four-second performance between the page and server-hall cut.
                    (
                        "trim=duration=4,setpts=(PTS-STARTPTS)*0.8125,fps=24,"
                        "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080"
                    ),
                    "-frames:v",
                    "78",
                    "-compression_level",
                    "1",
                    str(tmp / "shot-%03d.png"),
                ],
                check=True,
            )
        score(tmp / "score.wav")
        encode_hd(MEDIA / "intro.mp4", tmp / "score.wav", opening_frames(tmp, source))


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
    parser.add_argument(
        "--hd-only", action="store_true", help="Keep existing canvas sheets and score."
    )
    args = parser.parse_args()
    render(args.tyrant_shot)
    if not args.hd_only:
        export_cabinet_film(args.tyrant_shot)
