#!/usr/bin/env python3
"""The iPhone app's icon and its launch mark, drawn from the company skull.

Both come from the one file the site draws, apps/web/src/assets/ndg-skull-dome.svg
(docs/release/artwork.md): the white skull on the site's ground. Nothing here
is drawn by hand, so a redrawn skull is one run away from the app.

    python3 apps/game-ios/scripts/art.py            # write the files
    python3 apps/game-ios/scripts/art.py --check    # fail if the files are not what the skull draws

The icon is 1024 by 1024 with no alpha, which the App Store requires, and the
skull sits at ten times its drawing (500 by 560) so iOS's rounded mask clears
it. The launch mark is the skull alone at one, two and three times its 50 by
56 drawing, on a transparent ground: the launch screen
(ios/App/App/Base.lproj/LaunchScreen.storyboard) centres it on the same
ground, at the size the site's own first paint draws it.

Needs Pillow. The skull's path is straight lines only (M, H, V, L, Z); a
curve in a redrawn skull stops the script rather than drawing it wrong.
"""
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
SKULL = ROOT / "apps/web/src/assets/ndg-skull-dome.svg"
ASSETS = ROOT / "apps/game-ios/ios/App/App/Assets.xcassets"
ICON = ASSETS / "AppIcon.appiconset/AppIcon-512@2x.png"
LAUNCH = ASSETS / "LaunchSkull.imageset"

# The site's ground (tokens.colors.background.default, and the pages' own first paint).
GROUND = (10, 10, 10)
WHITE = (255, 255, 255)
# Drawn at four times the size and brought down, so the two diagonals are smooth.
OVERSAMPLE = 4


def skull():
    """The drawing's size and its closed outlines, in the drawing's own units."""
    svg = SKULL.read_text()
    box = re.search(r'viewBox="0 0 (\d+) (\d+)"', svg)
    path = re.search(r'<path d="([^"]+)"', svg)
    if not box or not path or svg.count("<path") != 1:
        sys.exit(f"{SKULL.name}: expected one path and a viewBox from the origin")
    outlines, points, x, y = [], [], 0.0, 0.0
    for command, numbers in re.findall(r"([A-Za-z])([^A-Za-z]*)", path.group(1)):
        values = [float(n) for n in re.findall(r"-?\d*\.?\d+", numbers)]
        if command == "M":
            x, y = values
            points = [(x, y)]
        elif command == "H":
            (x,) = values
            points.append((x, y))
        elif command == "V":
            (y,) = values
            points.append((x, y))
        elif command == "L":
            x, y = values
            points.append((x, y))
        elif command == "Z":
            outlines.append(points)
            points = []
        else:
            sys.exit(f"{SKULL.name}: the path has a {command}, which this script does not draw")
    return int(box.group(1)), int(box.group(2)), outlines


def mask(scale):
    """The skull as coverage, at `scale` pixels to the unit. Even-odd: each outline inside another is a hole."""
    width, height, outlines = skull()
    big = scale * OVERSAMPLE
    image = Image.new("L", (width * big, height * big), 0)
    for outline in outlines:
        layer = Image.new("L", image.size, 0)
        ImageDraw.Draw(layer).polygon([(px * big, py * big) for px, py in outline], fill=255)
        image = ImageChops.difference(image, layer)
    return image.resize((width * scale, height * scale), Image.LANCZOS)


def icon():
    coverage = mask(10)
    image = Image.new("RGB", (1024, 1024), GROUND)
    at = ((1024 - coverage.width) // 2, (1024 - coverage.height) // 2)
    image.paste(Image.new("RGB", coverage.size, WHITE), at, coverage)
    return image


def launch(scale):
    coverage = mask(scale)
    image = Image.new("RGBA", coverage.size, WHITE + (0,))
    image.putalpha(coverage)
    return image


def files():
    yield ICON, icon()
    for scale, suffix in ((1, ""), (2, "@2x"), (3, "@3x")):
        yield LAUNCH / f"launch-skull{suffix}.png", launch(scale)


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
            image.save(path, optimize=True)
            print(f"wrote {path.relative_to(ROOT)} ({image.width} x {image.height}, {image.mode})")
    if stale:
        sys.exit("not what the skull draws; run apps/game-ios/scripts/art.py:\n  " + "\n  ".join(map(str, stale)))


if __name__ == "__main__":
    main()
