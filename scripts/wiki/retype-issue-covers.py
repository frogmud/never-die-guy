#!/usr/bin/env python3
"""Reset the type on the eight issue covers' served files.

The covers are flat pictures with their type in them: the wordmark, the issue
number and the title. This replaces the number and the title on each served
tier (the article's picture, the thumbnail, the lightbox's full tier): the
number in Gikit Title, the title in NDG Pixel. The drawing, the box and the
wordmark are not touched; only the white band under the wordmark is redrawn.

It is a stopgap for a cloud session, where the masters are out of reach. The
lasting change is the same two faces in ../volume-1/covers-2026-11-16/
build_covers.py, then a re-cut (content/wiki/character-art.md has the steps).

    python3 scripts/wiki/retype-issue-covers.py            # write the files
    python3 scripts/wiki/retype-issue-covers.py --proof p  # PNGs into p/ only

Run it once: a second run finds the new type where it expects the old and
only re-encodes.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SUBJECTS = ROOT / "apps/web/public/assets/wiki/subjects"
NUMBER_FACE = ROOT / "design-system/brand/fonts/Gikit-Title.otf"
TITLE_FACE = ROOT / "docs/typography/ndg-pixel/NDGPixel-Bold.ttf"

TITLES = [
    "SUPPLY DROP", "VACATION", "STITCH UP GIRL", "THROW BONES",
    "YOU ALL COME CHEAP", "SERVICE TIME", "PEOPLE LIVE EVERYWHERE", "OY",
]

# Measured on the 1707 by 2560 full tier, as fractions of the sheet's width:
# the band that holds the old type, the two baselines and the two cap heights.
W = 1707
BAND = (2030 / W, 2400 / W)
NUMBER_BASE, NUMBER_CAP = 2204 / W, 141 / W
TITLE_BASE, TITLE_CAP = 2316 / W, 63 / W
SIDE = 60 / W  # the least margin a long title keeps

# Tier suffix, WebP quality (the recipe's: 88 article, 86 thumbnail, 85 full).
TIERS = [("", 88), ("-thumb", 86), ("-full", 85)]
SS = 4  # the type is drawn at four times the size and brought down


def cap_font(path, cap_px, probe):
    """The face at the size whose `probe` glyph stands cap_px tall."""
    ref = ImageFont.truetype(str(path), 1000)
    top, bottom = ref.getbbox(probe, anchor="ls")[1::2]
    return ImageFont.truetype(str(path), max(1, round(1000 * cap_px / (bottom - top))))


def retype(im, number, title):
    w, h = im.size
    big = w * SS
    y0, y1 = round(BAND[0] * w), min(h, round(BAND[1] * w))
    layer = Image.new("L", (big, (y1 - y0) * SS), 255)
    draw = ImageDraw.Draw(layer)

    num = cap_font(NUMBER_FACE, NUMBER_CAP * big, "1")
    draw.text((big / 2, NUMBER_BASE * big - y0 * SS), number, font=num, fill=0, anchor="ms")

    cap = TITLE_CAP * big
    face = cap_font(TITLE_FACE, cap, "H")
    room = big * (1 - 2 * SIDE)
    width = face.getlength(title)
    if width > room:
        face = cap_font(TITLE_FACE, cap * room / width, "H")
    draw.text((big / 2, TITLE_BASE * big - y0 * SS), title, font=face, fill=0, anchor="ms")

    out = im.convert("RGB")
    band = layer.resize((w, y1 - y0), Image.LANCZOS).convert("RGB")
    out.paste(band, (0, y0))
    return out


def main():
    proof = Path(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[1] == "--proof" else None
    for n, title in enumerate(TITLES, 1):
        for suffix, quality in TIERS:
            path = SUBJECTS / f"issue-{n}{suffix}.webp"
            out = retype(Image.open(path), str(n), title)
            if proof:
                proof.mkdir(parents=True, exist_ok=True)
                out.save(proof / f"issue-{n}{suffix}.png")
            else:
                out.save(path, "WEBP", quality=quality, method=6)
            print(path.name, out.size)


if __name__ == "__main__":
    main()
