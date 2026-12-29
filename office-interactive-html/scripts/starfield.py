"""Generate a synthetic 8 MiB spiral galaxy for the Office HTML demo.

There is no header or padding. Each little-endian <hhhBB record holds
x, y, z in units of 1/32767, an amber-to-blue color index and a luminosity.
The values are for illustration and do not represent astronomical observations.
"""
from __future__ import annotations

import argparse
import math
import random
import struct
from pathlib import Path

COUNT = 1 << 20
RECORD = struct.Struct("<hhhBB")


def _arm(radius: float, side: int) -> float:
    """A winding spiral with a slightly different pitch on each side."""
    return (3.53 * math.log(radius + 0.15) + side * math.pi
            + 0.12 * math.sin(12 * radius + side * 2) + 0.38)


def generate() -> bytes:
    """Return a deterministic star catalog. The two broad arms lie in the XY plane."""
    rng = random.Random(1575)
    rand, gauss = rng.random, rng.gauss
    data = bytearray(COUNT * RECORD.size)

    # Clouds follow the two main ridges. A few have bright, rosy cores.
    clouds = []
    for i in range(420):
        r = 0.14 + 0.74 * rand()
        a = _arm(r, i % 2) + gauss(0.12, 0.16)
        clouds.append((r, a, 0.002 + 0.018 * rand() ** 2, i % 4 == 0))

    for n in range(COUNT):
        pop = rand()
        light = 15 + 64 * rand() ** 2
        if pop < 0.135:  # Compact warm bulge with a diffuse outer envelope.
            width = 0.020 + 0.115 * rand() ** 2
            x, y, z = gauss(0, width), gauss(0, width * 0.81), gauss(0, width * 0.58)
            temp = gauss(41, 25)
            light *= 0.70
        elif pop < 0.155:  # Sparse, round halo.
            r = 0.16 + 0.82 * rand()
            a, h = math.tau * rand(), 2 * rand() - 1
            d = r * math.sqrt(1 - h * h)
            x, y, z = d * math.cos(a), d * math.sin(a), r * h
            temp = 50 + rand() * 180
        else:
            if pop < 0.37:  # Older stars between the arms.
                r = 0.93 * (1 - math.sqrt(rand())) ** 0.69
                a = math.tau * rand()
                temp = gauss(61 + 118 * r, 40)
                light *= 0.60
            elif pop < 0.88:
                side = int(rand() < 0.48)
                r = 0.067 + (0.87 - 0.047 * side) * (0.4 * rand() + 0.6 * rand())
                offset = gauss(0, 0.11 + 0.039 / r)
                if pop < 0.47:  # Shorter spurs peel away from each main arm.
                    offset += 0.76 + 0.35 * math.sin(8 * r + side)
                a = _arm(r, side) + offset
                temp = gauss(117 + 120 * r, 39) if rand() < 0.80 else gauss(65, 30)
                # Thin dust lanes absorb some light along the inside of a ridge.
                lane = offset + 0.059 + 0.032 * math.sin(33 * r + side)
                light *= 1 - 0.83 * math.exp(-((lane / 0.043) ** 2))
                light *= 0.87 + 0.13 * math.cos(r * 57 + side + offset * 4)
            else:
                center, angle, size, rosy = clouds[int(rand() * len(clouds))]
                r = center + gauss(0, size)
                a = angle + (r - center) * 3.53 / (center + 0.15) + gauss(0, size / center)
                temp = gauss(122, 7) if rosy else gauss(218, 24)
                light *= 1.22 if rosy else 1.05
            x, y = r * math.cos(a), r * math.sin(a)
            z = gauss(0, 0.009 + 0.055 * (1 - r) ** 4) + 0.035 * r * r * math.sin(2 * a)

        # A long bright tail gives the renderer isolated points for star glints.
        if rand() < 0.014:
            light += 65 + 148 * rand() ** 5
        RECORD.pack_into(data, n * RECORD.size,
                         round(x * 32767), round(y * 32767), round(z * 32767),
                         min(255, max(0, round(temp))), min(255, max(1, round(light))))
    return bytes(data)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New binary catalog path")
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Choose an unused output filename.")
    catalog = generate()
    with args.output.open("xb") as f:
        f.write(catalog)
    print(f"{args.output.name} | {COUNT:,} stars, {len(catalog):,} bytes")


if __name__ == "__main__":
    main()
