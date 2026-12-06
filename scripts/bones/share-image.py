#!/usr/bin/env python3
"""The link preview for neverdie.design: apps/bones/public/share.png, 1200 by 630.

Left, the site's own ground: the skull, BONES in the pixel face, the line under
it and the address. Right, one of the creator's drawings on its own white, as
the wiki serves it, cropped and never redrawn or recoloured.

The faces are the licensed kit, which the repository does not carry as desktop
files, so their folder is an argument:

    python3 scripts/bones/share-image.py --pixel <PPNeueBit-Bold.ttf> \
        --sans <PPNeueMontreal-Regular.otf> --mono <PPNeueMontrealMono-Regular.ttf>

Needs Pillow and rsvg-convert (for the skull). Re-run when the drawing, the
line or the brand red changes; the colours are read from packages/tokens.
"""

import argparse
import io
import re
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / 'apps/bones/public/share.png'
ART = REPO / 'apps/web/public/assets/wiki/characters/never-die-guy-wide.webp'
SKULL = REPO / 'apps/bones/public/logos/ndg-skull-dome.svg'
TOKENS = REPO / 'packages/tokens/src/index.ts'

W, H = 1200, 630
SPLIT = 560
PAD = 64


def token(name: str) -> str:
    """A hex colour of the tokens package, by its key."""
    found = re.search(rf"\b{name}: '(#[0-9a-fA-F]{{6}})'", TOKENS.read_text())
    if not found:
        raise SystemExit(f'no {name} in {TOKENS}')
    return found.group(1)


def main() -> None:
    args = argparse.ArgumentParser()
    for face in ('pixel', 'sans', 'mono'):
        args.add_argument(f'--{face}', required=True, type=Path)
    paths = args.parse_args()

    ground, red = token('default'), token('primary')
    image = Image.new('RGB', (W, H), ground)
    draw = ImageDraw.Draw(image)

    # The drawing covers the right panel at its own proportions, centred.
    art = Image.open(ART).convert('RGB')
    panel_w = W - SPLIT
    scale = max(panel_w / art.width, H / art.height)
    art = art.resize((round(art.width * scale), round(art.height * scale)), Image.LANCZOS)
    left = (art.width - panel_w) // 2
    top = (art.height - H) // 2
    image.paste(art.crop((left, top, left + panel_w, top + H)), (SPLIT, 0))

    skull_png = subprocess.run(['rsvg-convert', '-h', '72', str(SKULL)], check=True, capture_output=True).stdout
    skull = Image.open(io.BytesIO(skull_png)).convert('RGBA')
    image.paste(skull, (PAD, PAD), skull)

    # The name fills the column between the paddings, whatever the face's width.
    column = SPLIT - 2 * PAD
    size = 240
    while draw.textbbox((0, 0), 'BONES', font=ImageFont.truetype(str(paths.pixel), size))[2] > column:
        size -= 2
    pixel = ImageFont.truetype(str(paths.pixel), size)
    box = draw.textbbox((0, 0), 'BONES', font=pixel)
    draw.rectangle((PAD, 232, PAD + 72, 240), fill=red)
    draw.text((PAD - box[0], 264 - box[1]), 'BONES', font=pixel, fill='#ffffff')
    below = 264 + (box[3] - box[1])
    sans = ImageFont.truetype(str(paths.sans), 30)
    draw.text((PAD, below + 36), 'The NEVER DIE GUY', font=sans, fill=(255, 255, 255))
    draw.text((PAD, below + 74), 'design system', font=sans, fill=(179, 179, 179))
    draw.text((PAD, H - PAD - 22), 'neverdie.design', font=ImageFont.truetype(str(paths.mono), 20), fill=(128, 128, 128))

    image.save(OUT, optimize=True)
    print(f'{OUT.relative_to(REPO)}  {W}x{H}  {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
