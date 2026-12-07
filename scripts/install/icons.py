#!/usr/bin/env python3
"""The icons a browser needs to install the site, cut from the company skull.

No new drawing: each is the iPhone app's icon (apps/game-ios/scripts/art.py,
the white skull on the site's ground, from the one file the site draws)
brought down to the size asked for. The skull sits inside the safe zone a
maskable icon is cropped to, so one file serves a round mask and a square.

    python3 scripts/install/icons.py            # write the files
    python3 scripts/install/icons.py --check    # fail if the files are not what the skull draws

The sizes are apps/web/src/install/manifest.ts's (ICON_SIZES) and the touch
icon an iPhone's home screen asks for. The favicon is the one raster tab icon,
for Safari before 26, which draws no SVG in a tab, and for the /favicon.ico a
browser asks for on its own: the skull drawn larger on the same ground, so it
reads at 16 pixels and on a light tab bar. Needs Pillow.
"""
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "apps/game-ios/scripts"))
import art  # noqa: E402

ICONS = ROOT / "apps/web/public/icons"
SIZES = {"icon-192.png": 192, "icon-512.png": 512, "apple-touch-icon.png": 180}
FAVICON = ROOT / "apps/web/public/favicon.ico"
# The frames inside the favicon. Pillow cuts the smaller two from the largest.
FAVICON_SIZES = [(16, 16), (32, 32), (48, 48)]


def tab():
    """The skull filling most of a square of the site's ground, brought down to the favicon's largest frame."""
    coverage = art.mask(4)
    image = Image.new("RGB", (256, 256), art.GROUND)
    at = ((256 - coverage.width) // 2, (256 - coverage.height) // 2)
    image.paste(Image.new("RGB", coverage.size, art.WHITE), at, coverage)
    return image.resize(FAVICON_SIZES[-1], Image.LANCZOS)


def files():
    full = art.icon()
    for name, size in SIZES.items():
        yield ICONS / name, full.resize((size, size), Image.LANCZOS)
    yield FAVICON, tab()


def main():
    check = "--check" in sys.argv[1:]
    stale = []
    for path, image in files():
        if check:
            same = path.exists() and Image.open(path).mode == image.mode and Image.open(path).tobytes() == image.tobytes()
            if not same:
                stale.append(path.relative_to(ROOT))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            if path.suffix == ".ico":
                image.save(path, sizes=FAVICON_SIZES)
            else:
                image.save(path, optimize=True)
            print(f"wrote {path.relative_to(ROOT)} ({image.width} x {image.height}, {image.mode})")
    if stale:
        sys.exit("not what the skull draws; run scripts/install/icons.py:\n  " + "\n  ".join(map(str, stale)))


if __name__ == "__main__":
    main()
