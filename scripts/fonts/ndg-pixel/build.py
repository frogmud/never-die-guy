#!/usr/bin/env python3
"""
NDG Pixel: the build.

Reads the drawings in glyphs.txt (every glyph is a picture in '#' and '.',
one character a pixel), turns each into outlines and writes the font:

    python3 scripts/fonts/ndg-pixel/build.py            # TTF, WOFF2, report
    python3 scripts/fonts/ndg-pixel/build.py --check    # is what is committed what the drawings build?

The face is drawn here from nothing. No outline, bitmap or table of another
font is read by this script or was read to make glyphs.txt. The vertical
metrics are set as proportions of the em so the face sits on the baseline the
display ramp was set against (tokens.type display0 to display3); those are
numbers about layout, not drawings.

The grid: 24 pixels to the em. Capitals are 12 pixels tall, lowercase 9,
descenders 3, every stroke 2. One pixel is 50 font units, so the em is 1200.
A size that is a multiple of 24 lands every pixel on the screen's own.

Needs fontTools and brotli (pip install fonttools brotli). Nothing in the apps
does: the built files are committed.

NEVER DIE GUY
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.misc.timeTools import timestampFromString
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
SOURCE = HERE / 'glyphs.txt'
OUT = REPO / 'docs' / 'typography' / 'ndg-pixel'

FAMILY = 'NDG Pixel'
STYLE = 'Bold'
VERSION = '0.100'
OWNER = 'Kevin Grzejka Design LLC'
YEAR = 2026
DRAWN = 'Sat Nov 21 00:00:00 2026'   # the date in the file; bump it with VERSION

PIXEL = 50                 # font units to a pixel
EM_PIXELS = 24
UPM = PIXEL * EM_PIXELS    # 1200
CAP = 12
XHEIGHT = 9
GAP = 2                    # pixels between two glyphs: one each side
WEIGHT = 700

# The line the display ramp was set against, as shares of the em: the face
# this one stands in for sat at 0.5356 over and 0.1428 under with 0.0356
# between lines. Keeping the three keeps every baseline in the apps where it is.
ASCENT = round(0.5356 * UPM)
DESCENT = round(0.1428 * UPM)
LINE_GAP = round(0.0356 * UPM)


class Glyph:
    def __init__(self, name: str, cps: list[int], rows: list[str], shift: int = 0, adv: int | None = None, lsb: int = 1):
        width = max((len(r) for r in rows), default=0)
        self.name = name
        self.cps = cps
        self.rows = [r.ljust(width, '.') for r in rows]
        self.shift = shift          # the y of the bottom row; 0 sits on the baseline
        self.width = width
        self.lsb = lsb
        self.adv = adv if adv is not None else width + GAP

    def cells(self) -> set[tuple[int, int]]:
        out = set()
        h = len(self.rows)
        for i, row in enumerate(self.rows):
            y = self.shift + (h - 1 - i)
            for x, ch in enumerate(row):
                if ch == '#':
                    out.add((x + self.lsb, y))
        return out


def parse(path: Path) -> tuple[dict[str, Glyph], list[dict]]:
    glyphs: dict[str, Glyph] = {}
    composes: list[dict] = []
    head = None
    rows: list[str] = []

    def close():
        nonlocal head, rows
        if head is None:
            return
        if head['name'] in glyphs:
            raise SystemExit(f'drawn twice: {head["name"]}')
        g = Glyph(head['name'], head['cps'], rows, head.get('shift', 0), head.get('adv'), head.get('lsb', 1))
        glyphs[g.name] = g
        head, rows = None, []

    for n, raw in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        line = raw.rstrip()
        if line.startswith('//'):
            continue
        if not line.strip():
            close()
            continue
        if line.startswith(('glyph ', 'mark ', 'compose ')):
            close()
            parts = line.split()
            kind, name = parts[0], parts[1]
            opts, cps, rest = {}, [], []
            for p in parts[2:]:
                if p.startswith('U+'):
                    cps += [int(c[2:], 16) for c in p.split(',')]
                elif '=' in p:
                    k, v = p.split('=')
                    opts[k] = int(v)
                else:
                    rest.append(p)
            if kind == 'compose':
                if len(rest) != 2:
                    raise SystemExit(f'line {n}: compose wants a base and a mark')
                composes.append({'name': name, 'cps': cps, 'base': rest[0], 'mark': rest[1], **opts})
            else:
                head = {'name': name, 'cps': cps, **opts}
            continue
        if head is None:
            raise SystemExit(f'line {n}: a row with no glyph over it: {line!r}')
        if set(line) - {'#', '.'}:
            raise SystemExit(f'line {n}: only # and . draw: {line!r}')
        rows.append(line)
    close()
    return glyphs, composes


def composed(c: dict, glyphs: dict[str, Glyph]) -> tuple[set[tuple[int, int]], int]:
    """A base with a mark over it (or under, for below=1), centred on the base."""
    base, mark = glyphs[c['base']], glyphs[c['mark']]
    cells = set(base.cells())
    bx = [x for x, _ in cells]
    by = [y for _, y in cells]
    mcells = {(x - mark.lsb, y - mark.shift) for x, y in mark.cells()}
    mh = len(mark.rows)
    left = min(bx) + ((max(bx) - min(bx) + 1) - mark.width) // 2 + c.get('dx', 0)
    if c.get('below'):
        bottom = -mh + c.get('dy', 0)
    else:
        bottom = max(by) + 2 + c.get('dy', 0)       # one clear pixel over the base
    for x, y in mcells:
        cells.add((left + x, bottom + y))
    # a mark wider than its letter (a circumflex on an i) moves the letter over and widens it
    low = min(x for x, _ in cells)
    if low < 1:
        cells = {(x + 1 - low, y) for x, y in cells}
    return cells, max(base.adv, max(x for x, _ in cells) + 2)


def contours(cells: set[tuple[int, int]]) -> list[list[tuple[int, int]]]:
    """
    The outline of a set of pixels: closed loops with the ink on the right
    (clockwise outside, the other way round a counter), corners only. Two
    pixels that meet at a corner stay two loops that touch.
    """
    nxt: dict[tuple[int, int], list[tuple[int, int]]] = {}

    def edge(a, b):
        nxt.setdefault(a, []).append(b)

    for x, y in cells:
        if (x, y + 1) not in cells:
            edge((x, y + 1), (x + 1, y + 1))
        if (x + 1, y) not in cells:
            edge((x + 1, y + 1), (x + 1, y))
        if (x, y - 1) not in cells:
            edge((x + 1, y), (x, y))
        if (x - 1, y) not in cells:
            edge((x, y), (x, y + 1))

    def right_of(d):
        return (d[1], -d[0])

    loops = []
    while nxt:
        start = min(nxt)
        a, b = start, nxt[start].pop(0)
        if not nxt[start]:
            del nxt[start]
        loop = [a]
        while b != start:
            loop.append(b)
            outs = nxt[b]
            d = (b[0] - a[0], b[1] - a[1])
            want = right_of(d)
            pick = next((o for o in outs if (o[0] - b[0], o[1] - b[1]) == want), outs[0])
            outs.remove(pick)
            if not outs:
                del nxt[b]
            a, b = b, pick
        # corners only
        pts = []
        m = len(loop)
        for i, p in enumerate(loop):
            q, r = loop[i - 1], loop[(i + 1) % m]
            if (p[0] - q[0], p[1] - q[1]) != (r[0] - p[0], r[1] - p[1]):
                pts.append(p)
        loops.append(pts)
    return loops


def draw(cells: set[tuple[int, int]]):
    pen = TTGlyphPen(None)
    for loop in contours(cells):
        pen.moveTo((loop[0][0] * PIXEL, loop[0][1] * PIXEL))
        for x, y in loop[1:]:
            pen.lineTo((x * PIXEL, y * PIXEL))
        pen.closePath()
    return pen.glyph()


def build() -> tuple[TTFont, dict]:
    glyphs, composes = parse(SOURCE)

    order = ['.notdef']
    cmap: dict[int, str] = {}
    shapes: dict[str, set] = {}
    advances: dict[str, int] = {}

    # .notdef: a box, drawn here so the source file holds letters only
    box = {(x, y) for x in range(1, 7) for y in range(0, CAP) if x in (1, 2, 5, 6) or y in (0, 1, CAP - 2, CAP - 1)}
    shapes['.notdef'], advances['.notdef'] = box, 8

    for g in glyphs.values():
        if not g.cps and g.name not in {c['mark'] for c in composes} and g.name not in {c['base'] for c in composes}:
            raise SystemExit(f'{g.name} has no code point and nothing is built from it')
        order.append(g.name)
        shapes[g.name], advances[g.name] = g.cells(), g.adv
        for cp in g.cps:
            if cp in cmap:
                raise SystemExit(f'U+{cp:04X} is both {cmap[cp]} and {g.name}')
            cmap[cp] = g.name
    for c in composes:
        for part in (c['base'], c['mark']):
            if part not in glyphs:
                raise SystemExit(f'{c["name"]} is built from {part}, which is not drawn')
        order.append(c['name'])
        shapes[c['name']], advances[c['name']] = composed(c, glyphs)
        for cp in c['cps']:
            if cp in cmap:
                raise SystemExit(f'U+{cp:04X} is both {cmap[cp]} and {c["name"]}')
            cmap[cp] = c['name']

    if 0x20 in cmap and 0xA0 not in cmap:
        cmap[0xA0] = cmap[0x20]

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    drawn = {name: draw(shapes[name]) for name in order}
    fb.setupGlyf(drawn)
    metrics = {}
    for name in order:
        xs = [x for x, _ in shapes[name]]
        metrics[name] = (advances[name] * PIXEL, (min(xs) * PIXEL) if xs else 0)
    fb.setupHorizontalMetrics(metrics)

    ys = [y for s in shapes.values() for _, y in s]
    top, bottom = max(ys) + 1, min(ys)
    fb.setupHorizontalHeader(ascent=ASCENT, descent=-DESCENT, lineGap=LINE_GAP)
    fb.setupNameTable({
        'copyright': f'Copyright {YEAR} {OWNER}. All rights reserved.',
        'familyName': FAMILY,
        'styleName': STYLE,
        'uniqueFontIdentifier': f'{VERSION};NDG;NDGPixel-{STYLE}',
        'fullName': f'{FAMILY} {STYLE}',
        'version': f'Version {VERSION}',
        'psName': f'NDGPixel-{STYLE}',
        'manufacturer': OWNER,
        'description': 'The display face of NEVER DIE GUY. Drawn on a grid of 24 pixels to the em: capitals 12 tall, lowercase 9, every stroke 2.',
        'vendorURL': 'https://neverdieguy.com',
    })
    fb.setupOS2(
        version=4,
        usWeightClass=WEIGHT,
        usWidthClass=5,
        fsType=0,
        fsSelection=(1 << 5) | (1 << 7),     # bold, and the typo metrics are the line
        achVendID='NDG ',
        sTypoAscender=ASCENT,
        sTypoDescender=-DESCENT,
        sTypoLineGap=LINE_GAP,
        usWinAscent=max(top * PIXEL, ASCENT),
        usWinDescent=max(-bottom * PIXEL, DESCENT),
        sxHeight=XHEIGHT * PIXEL,
        sCapHeight=CAP * PIXEL,
    )
    fb.setupPost(underlinePosition=-2 * PIXEL, underlineThickness=2 * PIXEL)
    fb.updateHead(macStyle=1, fontRevision=float(VERSION))
    fb.font['head'].created = fb.font['head'].modified = timestampFromString(DRAWN)  # the same bytes from the same drawings

    # No hinting, and none wanted: the outline is the pixels. Smooth at every size.
    gasp = newTable('gasp')
    gasp.gaspRange = {0xFFFF: 0x000A}
    fb.font['gasp'] = gasp

    report = {
        'family': FAMILY,
        'style': STYLE,
        'version': VERSION,
        'unitsPerEm': UPM,
        'pixel': PIXEL,
        'grid': {'em': EM_PIXELS, 'cap': CAP, 'xHeight': XHEIGHT, 'stroke': 2, 'gap': GAP},
        'line': {'ascender': ASCENT, 'descender': -DESCENT, 'lineGap': LINE_GAP},
        'ink': {'top': top, 'bottom': bottom},
        'glyphs': len(order),
        'codePoints': len(cmap),
        'crispAt': [EM_PIXELS * k for k in (1, 2, 3, 4)],
        'covers': ''.join(chr(c) for c in sorted(cmap) if c > 0x20),
    }
    return fb.font, report


def to_bytes(font: TTFont, flavor: str | None) -> bytes:
    from io import BytesIO
    font.flavor = flavor
    font.recalcTimestamp = False
    buf = BytesIO()
    font.save(buf)
    return buf.getvalue()


def main() -> None:
    check = '--check' in sys.argv
    font, report = build()
    files = {
        f'NDGPixel-{STYLE}.ttf': to_bytes(font, None),
        f'NDGPixel-{STYLE}.woff2': to_bytes(font, 'woff2'),
    }
    report['files'] = {name: {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()} for name, data in files.items()}
    files['ndg-pixel.json'] = (json.dumps(report, indent=2, ensure_ascii=False) + '\n').encode('utf-8')

    if check:
        stale = [n for n, data in files.items() if not (OUT / n).exists() or (OUT / n).read_bytes() != data]
        if stale:
            raise SystemExit('not what the drawings build: ' + ', '.join(stale))
        print(f'{FAMILY} {STYLE} {VERSION}: {report["glyphs"]} glyphs, the committed files are the drawings')
        return

    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in files.items():
        (OUT / name).write_bytes(data)
    print(f'{FAMILY} {STYLE} {VERSION}: {report["glyphs"]} glyphs, {report["codePoints"]} code points')
    for name in files:
        print(f'  {OUT.relative_to(REPO) / name}  {len(files[name])} bytes')


if __name__ == '__main__':
    main()
