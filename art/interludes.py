"""Render the seven-second campaign handoffs from the cabinet artwork."""

import math
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
from intro import (
    ART,
    CREAM,
    GOLD,
    INK,
    MEDIA,
    MINT,
    NEAREST,
    hall,
    letters,
    mono,
    pixel,
    roof,
    sprite,
)
from PIL import Image, ImageDraw, ImageOps

FPS, SECONDS = 12, 7
orbit = Image.open(ART / "shift-2.webp").convert("RGB")
vault, summit = [Image.open(ART / f"shift-{i}.webp").convert("RGB") for i in (3, 4)]
stories = {
    "restore": [
        ("ORBITAL BRIDGE", "Morning is free.", "Then the backup restores yesterday."),
        (
            "PELAGIC VAULT",
            "Found the master reel.",
            "Nell follows the fibre to the seabed.",
        ),
    ],
    "airtime": [
        ("PELAGIC VAULT", "One original morning.", "Nell reels it in."),
        (
            "DAWN TRANSMITTER",
            "The city is still asleep.",
            "Someone put the summit on snooze.",
        ),
    ],
    "forwarding": [
        ("GRAVEYARD SHIFT", "One last ticket.", "The printer spits out an address."),
        ("COOLING HALL 7", "Same ticket. Warm ink.", "Nell follows the paper trail."),
    ],
    "reservation": [
        ("COOLING HALL 7", "Nell pulls the plug.", "One dish keeps transmitting."),
        ("ORBITAL BRIDGE", "Tomorrow is booked.", "Nell takes it up with the host."),
    ],
}


def ticket(draw, x, y, length):
    draw.rectangle((x, y, x + 20, y + length), fill="#ffb3c2", outline=INK)
    for dy in range(4, int(length) - 1, 5):
        draw.line((x + 4, y + dy, x + 14 - dy % 3, y + dy), fill="#92344f")


def frame(story, t, size):
    w, h = size
    cut = int(t >= 3.5)
    beat = t - cut * 3.5
    first = story == "forwarding"
    source = {
        "forwarding": (roof, hall),
        "reservation": (hall, orbit),
        "restore": (orbit, vault),
        "airtime": (vault, summit),
    }[story][cut]
    panel = 76
    scene_h = h - panel
    center = (0.53 + 0.06 * math.sin(beat * 0.5), 0.42)
    im = Image.new("RGB", size, INK)
    im.paste(ImageOps.fit(source, (w, scene_h), method=NEAREST, centering=center))
    d = ImageDraw.Draw(im)
    feet = scene_h - 7
    scale = min(w / 330, scene_h / 175)
    x, y = int(w * 0.63), feet - int(42 * scale)
    nell = int(w * 0.28 + min(2.8, beat) * 6)
    if story == "restore":
        if not cut:
            sprite(im, "calendar", 0, x, feet, 113 * scale)
            for i in range(4):
                px = int(x - (i * 21 + beat * 34) % max(60, (x - nell)))
                d.polygon([(px, y), (px + 8, y - 5), (px + 8, y + 5)], fill=GOLD)
        else:
            sprite(im, "worm", beat * 5, x, feet, 125 * scale)
            for i in range(12):
                px = int(w * (0.07 + ((i * 0.213) % 0.86)))
                py = int((scene_h - beat * (14 + i % 3) - i * 23) % scene_h)
                d.ellipse((px, py, px + 3, py + 3), outline=MINT)
    elif story == "airtime":
        if not cut:
            cx = int(x - min(1, beat / 2.6) * (x - nell - 10))
            cy = int(y - 14 * math.sin(beat))
            d.line((x + 22, feet - 9, cx, cy), fill=GOLD, width=2)
            d.ellipse(
                (cx - 13, cy - 13, cx + 13, cy + 13), fill=INK, outline=CREAM, width=2
            )
            for i in range(3):
                a = beat * 4 + i * math.tau / 3
                px, py = cx + int(7 * math.cos(a)), cy + int(7 * math.sin(a))
                d.ellipse((px - 2, py - 2, px + 2, py + 2), fill=GOLD)
        else:
            sprite(im, "director", beat * 4, x, feet, 136 * scale)
            for i in range(3):
                r = int(12 + (beat * 23 + i * 11) % 35)
                d.arc(
                    (x - r * 2, y - r, x + r * 2, y + r), 155, 205, fill=GOLD, width=2
                )
    elif first:
        if not cut:
            sprite(im, "tyrant", 0, x, feet, 126 * scale)
            # A single slip leaves the printer and flutters into Nell's hands.
            drift = min(1, max(0, (beat - 0.5) / 2))
            ticket(
                d,
                int(x - (x - nell - 11) * drift),
                int(y - 16 * math.sin(drift * math.pi)),
                12 + min(15, beat * 13),
            )
        else:
            sprite(im, "relay", beat * 4, x, feet, 88 * scale)
            ticket(d, x + 8, y + 5, 7 + int(beat * 9))
            for i in range(3):
                d.rectangle(
                    (x - 20 + 8 * i, y - 12, x - 16 + 8 * i, y - 10),
                    fill=MINT if (int(beat * 4) + i) % 3 else INK,
                )
    elif not cut:
        sprite(im, "bearer", 0, int(w * 0.49), feet, 112 * scale)
        sprite(im, "relay", beat * 4, x + 24, feet - 12, 75 * scale)
        for k in range(3):
            r = int(5 + (beat * 22 + k * 12) % 37)
            d.arc(
                (x + 24 - r, y - 14 - r, x + 24 + r, y - 14 + r),
                218,
                313,
                fill=MINT,
                width=2,
            )
    else:
        sprite(
            im, "calendar", beat * 3, x, feet - 7 + math.sin(beat * 3) * 3, 134 * scale
        )
        for k in range(5):
            packet = (beat * 0.46 + k / 5) % 1
            px = int(nell + (x - nell) * packet)
            py = int(feet - 22 - packet * 51 - 19 * math.sin(packet * math.pi))
            d.rectangle((px, py, px + 4, py + 2), fill=GOLD)
    sprite(im, "nell", beat * 5, nell, feet + 2, 57 * scale)
    label, line, sub = stories[story][cut]
    d.rectangle((0, scene_h, w, scene_h + 1), fill=GOLD if first else MINT)
    letters(d, (14, scene_h + 9), label, pixel[9], GOLD if first else MINT)
    letters(d, (14, scene_h + 25), line, mono[15], CREAM)
    letters(d, (14, scene_h + 48), sub, mono[13], "#cac6d4")
    return im


def score(path, first):
    rate = 22050
    signal = np.zeros(rate * SECONDS)
    notes = [
        (0.2, 146.83),
        (0.55, 220),
        (1.7, 293.66),
        (3.5, 164.81),
        (4.0, 246.94),
        (5.4, 329.63),
    ]
    for when, frequency in notes:
        t = np.arange(rate) / rate
        hz = frequency if first else frequency * 1.5
        envelope = np.minimum(1, t * 55) * np.exp(-t * 5)
        tone = (
            np.sin(2 * np.pi * hz * t) + 0.2 * np.sin(4 * np.pi * hz * t)
        ) * envelope
        offset = int(when * rate)
        signal[offset : offset + rate] += tone * 0.19
    with wave.open(str(path), "wb") as out:
        out.setparams((1, 2, rate, 0, "NONE", ""))
        out.writeframes((signal * 32767).astype("<i2").tobytes())


def render(story):
    folder = MEDIA / story
    folder.mkdir(exist_ok=True)
    (folder / "portrait").mkdir(exist_ok=True)
    score(folder / "score.wav", story == "forwarding")
    lines = stories[story]
    cues = ["WEBVTT", ""]
    for timing, (location, line, sub) in zip(
        ["00:00.000 --> 00:03.500", "00:03.500 --> 00:07.000"], lines
    ):
        cues.extend([timing, f"{location}. {line} {sub}", ""])
    (folder / "captions.vtt").write_text("\n".join(cues))
    with tempfile.TemporaryDirectory() as work:
        for size in [(480, 270), (320, 480)]:
            w, h = size
            wide = w > h
            for second in range(SECONDS):
                sheet = Image.new("RGB", (4 * w, 3 * h))
                for j in range(FPS):
                    i = second * FPS + j
                    im = frame(story, i / FPS, size)
                    sheet.paste(im, ((j % 4) * w, (j // 4) * h))
                    if wide:
                        im.save(Path(work) / f"{i:03d}.png")
                        if i == 6:
                            im.save(folder / "poster.webp", quality=82)
                dest = folder if wide else folder / "portrait"
                sheet.save(dest / f"scene-{second:02d}.webp", quality=69, method=4)
        subprocess.run(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-y",
                "-framerate",
                str(FPS),
                "-i",
                f"{work}/%03d.png",
                "-i",
                str(folder / "score.wav"),
                "-c:v",
                "libx264",
                "-profile:v",
                "baseline",
                "-pix_fmt",
                "yuv420p",
                "-crf",
                "19",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
                str(folder / "film.mp4"),
            ],
            check=True,
        )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "dispatches", nargs="*", help="Dispatch IDs to render (default: all)"
    )
    for key in parser.parse_args().dispatches or stories:
        render(key)
