"""Bake the racer's panoramic background as interleaved 8-bit RGB.

Development tool. Run with Python 3.12, Pillow 11.3 and NumPy 2.0.1.
The game reads the baked file and needs no Python packages.
"""

from pathlib import Path
from random import Random
from math import sin, exp, pi

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
W, H = 4096, 833
SX, SY, R = 2200, 480, 218
SEA = 740
rng = Random(7193)
noise = np.random.default_rng(7193)
Y, X = np.ogrid[:H, :W]


def ramp(t, stops):
    keys, colors = zip(*stops)
    return np.stack([np.interp(t, keys, a) for a in zip(*colors)], axis=-1).astype("f")


def mix(a, b, f):
    return a + (np.asarray(b, dtype="f") - a) * np.asarray(f, dtype="f")[..., None]


def sky():
    base = ramp(
        Y,
        [
            (0, (18, 14, 84)),
            (130, (61, 29, 132)),
            (300, (156, 44, 161)),
            (452, (247, 62, 136)),
            (570, (255, 123, 78)),
            (695, (255, 197, 101)),
        ],
    )
    d = np.hypot((X - SX) * 0.80, Y - SY)
    sky = mix(base, [255, 103, 99], 0.54 * np.exp(-((d / 520) ** 2)))
    sky = mix(sky, [43, 16, 100], np.clip((abs(X - SX) - 340) / 1630, 0, 0.6))
    return Image.fromarray(sky.astype("uint8"))


def nightfall(im):
    draw = ImageDraw.Draw(im, "RGBA")
    for _ in range(1770):
        x, y = rng.randrange(W), rng.randrange(330)
        alpha = int((1 - y / 350) * rng.randrange(50, 230))
        if rng.random() < 0.03:
            for t in range(5, 0, -1):
                draw.line((x - t, y, x + t, y), (140, 191, 255, alpha // 4))
                draw.line((x, y - t * 2, x, y + t * 2), (239, 152, 255, alpha // 6))
            draw.ellipse((x - 1, y - 1, x + 1, y + 1), (255, 245, 249, 220))
        draw.point((x, y), (233, 231, 255, alpha))


def clouds(im):
    """Ribbon-shaped bands of cirrus with ragged, sunlit lower edges."""
    draw = ImageDraw.Draw(im, "RGBA")
    for _ in range(390):
        x, y = rng.randrange(-180, W + 180), rng.randrange(100, 680)
        w = rng.randint(80, 620)
        left = x - w // 2
        thickness = rng.uniform(0.003, 0.08) * w
        phase = rng.random() * pi
        alpha = rng.randint(30, 127)
        sunset = np.clip((y - 140) / 360, 0, 1)
        lit = (255, int(49 + 100 * sunset), 113, alpha)
        dark = (int(53 + 146 * sunset), 25, 121, alpha)
        top, rim = [], []
        for i in range(0, w, 5):
            s = i / w
            u = left + i
            t = sin(pi * s) ** 1.5
            v = y + 0.000058 * ((x - SX) ** 2 - (u - SX) ** 2) + sin(6 * s + phase) * thickness * 0.42
            top.append(
                (u, v - thickness * t * (0.72 + 0.22 * sin(17 * s + phase) + rng.random() * 0.17))
            )
            rim.append((u, v + thickness * t * (0.24 * sin(10 * s + phase) + rng.random() * 0.13)))
        draw.polygon(top + rim[::-1], dark if rng.random() < 0.78 else lit)
        if rng.random() < 0.69:
            draw.line(rim, fill=lit, width=rng.choice([1, 2, 3]))


def sundisk(im):
    d = np.hypot(X - SX, Y - SY)
    atmosphere = np.asarray(im, dtype="f")
    glow = np.exp(-np.maximum(0, d - R) / 62)
    atmosphere += glow[..., None] * [105, 64, 22]
    disk = ramp(
        Y,
        [
            (SY - R, (255, 255, 226)),
            (390, (255, 251, 161)),
            (500, (255, 192, 78)),
            (602, (255, 91, 64)),
            (SY + R, (254, 43, 104)),
        ],
    )
    mask = (d < R).astype("f")
    for y, h in [(435, 2), (466, 4), (500, 6), (537, 8), (576, 10), (617, 14), (661, 18)]:
        mask[y : y + h] *= 0.12
    result = mix(atmosphere, disk, mask)
    result += np.exp(-abs(d - R) / 2)[..., None] * [70, 52, 35]
    return Image.fromarray(np.clip(result, 0, 255).astype("uint8"))


def ridges(im):
    draw = ImageDraw.Draw(im, "RGBA")
    for n, color in enumerate([(185, 57, 132), (127, 48, 133), (77, 32, 115), (42, 25, 90)]):
        points = np.arange(W)
        ridge = np.zeros(W)
        for step in (300, 131, 64, 25, 9, 3):
            sections = np.arange(0, W + step, step)
            ridge += np.interp(points, sections, noise.uniform(-1, 1, len(sections))) * step**0.75
        gap = 1 - np.exp(-(((points - SX) / 431) ** 2))
        heights = (674 + 18 * n) - (223 - n * 37 + ridge) * (0.10 + 0.9 * gap)
        edge = list(zip(range(W), heights.astype(int).tolist()))
        draw.polygon(edge + [(W, SEA), (0, SEA)], color)
        draw.line(edge, (*[236, 94, 132], 105), width=2)
        for i in range(0, W, 3):
            u, v = edge[i]
            length = rng.randrange(9, 65)
            side = 1 if i < SX else -1
            if 0 <= i + side * 6 < W and heights[i + side * 6] > v:
                draw.line((u, v, u + side * length, v + length * 1.3), (252, 122, 141, 23))
        for y in range(638 + 16 * n, SEA):
            draw.line((0, y, W, y), (229, 99, 153, int((y - 638 - n * 16) * 0.75)))


def tower(draw, neon, x, width, height, level, style):
    top = SEA - height
    face = [(116, 43, 131), (63, 31, 113), (29, 22, 83), (17, 15, 59)][level]
    side = [(184, 65, 139), (115, 45, 148), (56, 42, 117), (31, 37, 95)][level]
    colors = [(78, 236, 255), (255, 94, 166), (255, 179, 99), (112, 121, 255), (238, 87, 255)]
    accent = rng.choice(colors)
    edge = x + width if x < SX else x
    toward = 1 if x < SX else -1
    step = max(3, width // 7)
    draw.rectangle((x, top, x + width, SEA), face)
    draw.rectangle(
        (edge - step * toward, top, edge, SEA) if toward > 0 else (edge, top, edge + step, SEA), side
    )
    draw.line((edge, top, edge, SEA), (250, 101, 159, 90), width=2)
    if style == 1:
        # Stepped crown with navigational beacon.
        for i in range(1, 4):
            top -= max(5, height // 19)
            draw.rectangle((x + i * step, top, x + width - i * step, top + height // 19 + 6), face)
            neon.line((x + i * step, top, x + width - i * step, top), accent, width=2)
    if style == 2:
        peak = top - height // 8
        draw.polygon([(x, top), (x + width, top), (edge, peak)], face)
        neon.line((2 * x + width - edge, top, edge, peak, edge, top), accent, width=3)
    if style in (1, 3):
        pole = x + width // 2
        tip = top - height // 6
        draw.line((pole, top, pole, tip), side, width=2)
        draw.line((pole, top, pole, tip + height // 10), face, width=5)
        neon.ellipse((pole - 2, tip - 2, pole + 2, tip + 2), (255, 54, 115))
    if level == 0:
        return
    roof = SEA - height
    pane = rng.choice((5, 6, 7, 9))
    if style in (1, 2, 4):
        neon.line(
            (edge - toward * step, roof, edge - toward * step, roof + height * 0.48), accent, width=2
        )
    if style in (3, 5):
        for i in range(1, 4):
            neon.line((x + 2, top + 5 * i, x + width - 2, top + 5 * i), accent, width=2)
    for yy in range(roof + 19, SEA - 4, pane):
        if style == 4 and yy % 3 == 0:
            draw.line((x + 1, yy, x + width - 1, yy), (*accent, rng.randint(55, 190)), width=2)
            continue
        if rng.random() < 0.21:
            continue
        tint = rng.choice((accent, accent, (241, 159, 94), (117, 126, 255)))
        for xx in range(x + 3, x + width - 4, pane):
            if abs(edge - xx) < step * 1.3:
                continue
            if rng.random() < 0.52:
                draw.rectangle(
                    (xx, yy, xx + pane * 0.47, yy + pane * 0.34), (*tint, rng.randrange(25, 202))
                )
    if level >= 2:
        for _ in range(1 + width // 22):
            xx = x + rng.randint(2, width - 3)
            draw.line((xx, roof, xx, SEA), (*face, 165), width=rng.choice([1, 2, 3]))
        for i in range(width // 10):
            xx = x + rng.randint(2, width - 3)
            draw.rectangle((xx, top - rng.randint(1, 9), xx + 2, top), face)


def metropolis(im):
    lights = Image.new("RGB", im.size)
    draw = ImageDraw.Draw(im, "RGBA")
    neon = ImageDraw.Draw(lights)
    for layer in range(4):
        if layer == 2:
            # Irregularly spaced landmark towers, with a corridor of open sky at the center.
            for spec in [
                (498, 64, 248, 1),
                (653, 51, 277, 5),
                (994, 85, 347, 3),
                (1202, 73, 298, 2),
                (1299, 57, 259, 4),
                (1465, 76, 366, 1),
                (1552, 48, 328, 3),
                (1716, 66, 243, 2),
                (1791, 53, 268, 4),
                (1888, 38, 190, 3),
                (2528, 62, 219, 2),
                (2640, 49, 311, 3),
                (2704, 87, 358, 2),
                (2885, 62, 356, 1),
                (2963, 71, 304, 5),
                (3142, 77, 408, 3),
                (3372, 88, 332, 4),
                (3558, 71, 305, 2),
                (3811, 56, 289, 1),
            ]:
                x, w, h, kind = spec
                tower(draw, neon, x, w, h, 2, kind)
        x = -30
        while x < W:
            w = rng.randint(10 + layer * 7, 25 + layer * 14)
            gap = 1 - exp(-(((x - SX) / 450) ** 2))
            height = int(rng.uniform(0.34, 1) * (171 + layer * 12) * (0.18 + 0.82 * gap))
            if layer == 3:
                height = int(height * 0.61)
            kind = rng.randint(0, 5) if w >= 30 and height > 87 else 0
            tower(draw, neon, x, w, height, layer, kind)
            x += w + rng.randint(-3, 12)
    for y in range(695, SEA):
        draw.line((0, y, W, y), (208, 61, 192, int((y - 695) * 1.8)))
    for _ in range(1260):
        x, y = rng.randrange(W), rng.randrange(717, SEA)
        neon.line(
            (x, y, x + rng.randrange(1, 7), y),
            rng.choice([(255, 102, 62), (86, 198, 255), (248, 84, 193)]),
            width=1,
        )
    a = np.asarray(im, dtype="f")
    for blur, gain in [(0, 1), (3, 0.83), (17, 0.54)]:
        a += np.asarray(lights.filter(ImageFilter.GaussianBlur(blur)), dtype="f") * gain
    haze = np.exp(-(((X - SX) / 272) ** 2 + ((Y - 676) / 153) ** 2))
    return mix(a, [255, 152, 89], haze * 0.64)


def sea(pixels):
    for i in range(H - SEA):
        row = SEA + i
        shift = noise.normal(0, 2 + i * 0.10, W).astype(int)
        x = np.clip(np.arange(W) + shift, 0, W - 1)
        ref = pixels[SEA - 1 - i * 3, x, :]
        pixels[row] = mix(ref, [19, 28, 98], 0.46)
        pixels[row] += (rng.random() - 0.4) * 15
    result = Image.fromarray(np.clip(pixels, 0, 255).astype("uint8"))
    draw = ImageDraw.Draw(result, "RGBA")
    for _ in range(1920):
        x, y = rng.randrange(W), rng.randrange(SEA, H)
        color = (255, 183, 98) if abs(x - SX) < 230 else rng.choice([(144, 98, 255), (30, 165, 236)])
        draw.line((x, y, x + rng.randrange(2, 52), y), (*color, rng.randrange(20, 114)))
    return result


def main():
    image = sky()
    nightfall(image)
    clouds(image)
    image = sundisk(image)
    ridges(image)
    result = sea(metropolis(image)).crop((0, 0, W, H-1))
    target = ROOT / "office-interactive-html/assets/racer.rgb"
    target.write_bytes(result.tobytes())
    preview = ROOT / "output/racer-art/sky.png"
    preview.parent.mkdir(exist_ok=True, parents=True)
    result.save(preview)
    print(target.name, target.stat().st_size)


if __name__ == "__main__":
    main()
