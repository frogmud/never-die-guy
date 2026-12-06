#!/usr/bin/env python3
"""
The NDG outline faces: the build.

    python3 scripts/fonts/ndg-suite/build.py sans            # every cut of NDG Sans
    python3 scripts/fonts/ndg-suite/build.py sans Regular    # one cut
    python3 scripts/fonts/ndg-suite/build.py sans --check    # is what is committed what the drawings build?
    python3 scripts/fonts/ndg-suite/build.py sans --trial=70:325   # one extra cut at that stem and weight, into trial/, to try
    python3 scripts/fonts/ndg-suite/build.py sans --trial=65:300 --slant=10 --pivot=0.5   # its italic, leaning about half the lowercase height

A face is a module of drawings (sans.py) and a table of cuts. A drawing is a
function that lays strokes along centre lines; pen.py walks the nib. This file
gives each cut its numbers, spaces the letters by the white beside them, kerns
the pairs that spacing cannot settle, and writes the fonts.

The faces are drawn from nothing. No outline or table of another font is read
here or was read to write the drawings. The line (ascender, descender, gap) and
the capital and lowercase heights are the shares of the em the apps' type ramp
was set against; those are numbers about layout, not drawings.

Needs fontTools, brotli and skia-pathops (pip install fonttools brotli
skia-pathops). Nothing in the apps does: the built files are committed.

NEVER DIE GUY
"""

from __future__ import annotations

import hashlib
import importlib
import json
import math
import sys
from io import BytesIO
from pathlib import Path as FsPath
from types import SimpleNamespace

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.timeTools import timestampFromString
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable

HERE = FsPath(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(HERE))

from pathops import Path  # noqa: E402

from pen import Glyph, Nib, moved  # noqa: E402

OWNER = 'Kevin Grzejka Design LLC'
YEAR = 2026
DRAWN = 'Sat Nov 21 00:00:00 2026'
UPM = 1000


# ───────── outlines to numbers ─────────

def flatten(path, steps=10):
    """A pathops outline as closed polylines."""
    loops, cur, start = [], None, None
    for kind, pts in path.segments:
        if kind == 'moveTo':
            cur = [pts[0]]
            start = pts[0]
        elif kind == 'lineTo':
            cur.append(pts[0])
        elif kind == 'curveTo':
            p0 = cur[-1]
            for i in range(1, steps + 1):
                t = i / steps
                u = 1 - t
                cur.append(tuple(u ** 3 * p0[j] + 3 * u * u * t * pts[0][j] + 3 * u * t * t * pts[1][j] + t ** 3 * pts[2][j] for j in (0, 1)))
        elif kind == 'qCurveTo':
            p0 = cur[-1]
            for i in range(1, steps + 1):
                t = i / steps
                u = 1 - t
                cur.append(tuple(u * u * p0[j] + 2 * u * t * pts[0][j] + t * t * pts[1][j] for j in (0, 1)))
        elif kind in ('closePath', 'endPath'):
            if cur and len(cur) > 2:
                loops.append(cur)
            cur = None
    return loops


def profile(loops, y0, y1, step=5.0):
    """For each height in the band, the leftmost and rightmost ink (or None where there is none)."""
    ys, out = [], []
    y = y0 + step / 2
    while y < y1:
        xs = []
        for loop in loops:
            n = len(loop)
            for i in range(n):
                a, b = loop[i], loop[(i + 1) % n]
                if (a[1] <= y < b[1]) or (b[1] <= y < a[1]):
                    xs.append(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]))
        ys.append(y)
        out.append((min(xs), max(xs)) if xs else None)
        y += step
    return ys, out


def bounds(loops):
    xs = [p[0] for l in loops for p in l]
    ys = [p[1] for l in loops for p in l]
    return (min(xs), min(ys), max(xs), max(ys)) if xs else (0, 0, 0, 0)


def unshear(loops, sh):
    return [[(x - sh * y, y) for x, y in loop] for loop in loops] if sh else loops


# ───────── a cut ─────────

def params(face, cut):
    """The numbers one cut is drawn with."""
    c = {**face.BASE, **cut}
    P = SimpleNamespace(**c)
    P.shear = math.tan(math.radians(c.get('slant', 0)))
    P.wy = P.wx * P.contrast
    P.nibs = {
        'cap': Nib(P.wx / 2, P.wy / 2, P.round),
        'lc': Nib(P.wx * P.lc / 2, P.wy * P.lc / 2, P.round),
        'fig': Nib(P.wx * P.fig / 2, P.wy * P.fig / 2, P.round),
        'thin': Nib(P.wx * P.thin / 2, P.wy * P.thin / 2, P.round),
    }
    P.dot = P.wx * P.lc * P.dotsize
    if hasattr(face, 'derive'):
        face.derive(P)
    return P


def draw_all(face, P):
    """Every glyph of the face under these numbers: name -> record."""
    out = {}
    for spec in face.GLYPHS:
        if spec.get('only') and face.FOLDER not in spec['only']:
            continue
        g = Glyph(P, P.nibs[spec['nib']])
        g.name = spec['name']
        g.lookup = out
        spec['fn'](g)
        path = g.outline()
        if not P.round:
            path = tidy(path)
        loops = flatten(path)
        if getattr(P, 'mono', False) and loops:
            # a cell is one width: what is drawn wider is shrunk to fit it, a picture whole and a line sideways only
            x0, y0, x1, y1 = bounds(unshear(loops, P.shear))
            room = P.mono_adv - 2 * P.mono_pad
            if x1 - x0 > room:
                f = room / (x1 - x0)
                cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
                whole = spec['name'] in face.PICTURES
                path = moved(path, lambda p: ((p[0] - cx) * f + cx, (p[1] - cy) * f + cy if whole else p[1]))
                loops = flatten(path)
        out[spec['name']] = SimpleNamespace(spec=spec, glyph=g, path=path, loops=loops)
    return out


ZONES = {
    'x': lambda P: (0, P.xh),
    'cap': lambda P: (0, P.cap),
    'asc': lambda P: (0, P.asc),
    'desc': lambda P: (P.desc, P.xh),
    'full': lambda P: (P.desc, P.asc),
}


def space(face, P, drawn):
    """
    Side bearings from the white beside each letter. A straight side gets the
    face's bearing whole; a round or open side gets it less the average depth
    of its white, counted no deeper than `depth`. So an H, an O and a V sit
    apart by about the same white, which is what even spacing is.
    """
    for rec in drawn.values():
        spec = rec.spec
        loops = unshear(rec.loops, P.shear)
        y0, y1 = ZONES[spec['zonef'] if (spec.get('zonef') and not P.round) else spec['zone']](P)
        ys, prof = profile(loops, y0, y1)
        ink = [p for p in prof if p]
        base = P.sb_cap if spec['nib'] in ('cap', 'fig') else P.sb_lc
        if not ink:
            b = bounds(loops)
            rec.left, rec.right = b[0], b[2]
            rec.lsb = rec.rsb = base
        else:
            left = min(p[0] for p in ink)
            right = max(p[1] for p in ink)
            depth = P.depth * (y1 - y0)
            ml = sum(min((p[0] - left) if p else depth, depth) for p in prof) / len(prof)
            mr = sum(min((right - p[1]) if p else depth, depth) for p in prof) / len(prof)
            rec.left, rec.right = left, right
            rec.lsb = max(base - ml * P.tuck, base * P.sb_floor)
            rec.rsb = max(base - mr * P.tuck, base * P.sb_floor)
        by_hand = spec.get('sbf') if (spec.get('sbf') and not P.round) else spec.get('sb')
        if by_hand:
            l, r = by_hand
            if l is not None:
                rec.lsb = l * base
            if r is not None:
                rec.rsb = r * base
        if getattr(P, 'mono', False):
            b = bounds(loops)
            rec.left, rec.right = (b[0], b[2]) if loops else (0, 0)
            rec.lsb = rec.rsb = (P.mono_adv - (rec.right - rec.left)) / 2
        elif spec.get('adv'):   # a fixed advance: centre the drawing in it
            adv = spec['adv'](P) if callable(spec['adv']) else spec['adv']
            slack = adv - (rec.right - rec.left)
            rec.lsb = rec.rsb = slack / 2
        # An italic leans about a height (pivot, a share of the lowercase's): at 0 its feet stand where an upright's would
        # and its heads run on to the right; at a half it sits evenly in its space.
        rec.dx = rec.lsb - rec.left - P.shear * getattr(P, 'pivot', 0.0) * P.xh
        rec.adv = round(rec.lsb + (rec.right - rec.left) + rec.rsb)
        # the full-height profiles the kerner reads, in the glyph's own advance box
        ys, full = profile(loops, P.desc, P.asc + 40, step=10.0)
        rec.ys = ys
        rec.pl = [(p[0] + rec.dx) if p else None for p in full]
        rec.pr = [(rec.adv - (p[1] + rec.dx)) if p else None for p in full]


def kern(face, P, drawn):
    """
    Pairs the bearings cannot settle. The white between two letters is read
    line by line where both have ink. Where it runs wider than two straight
    sides would leave (a T before an o, an A beside a V) the pair closes by a
    share of the excess, never so far that any part of them comes nearer than
    a floor. A pair that would touch is opened. Everything else is left to
    the bearings, so most pairs have no kern at all.
    """
    names = [n for n in face.KERN_SET if n in drawn]
    band = 3   # heights either side that count as near (30 units)

    def base(rec):
        return P.sb_cap if rec.spec['nib'] in ('cap', 'fig') else P.sb_lc

    pairs = {}
    for a in names:
        A = drawn[a]
        for b in names:
            B = drawn[b]
            target = base(A) + base(B)
            reach = target * P.kern_reach
            gaps, near = [], None
            for i in range(len(A.ys)):
                if A.pr[i] is not None and B.pl[i] is not None:
                    gaps.append(A.pr[i] + B.pl[i])
                lo, hi = max(0, i - band), min(len(A.ys), i + band + 1)
                rs = [A.pr[j] for j in range(lo, hi) if A.pr[j] is not None]
                ls = [B.pl[j] for j in range(lo, hi) if B.pl[j] is not None]
                if rs and ls:
                    d = min(rs) + min(ls)
                    near = d if near is None else min(near, d)
            if len(gaps) < 3 or near is None:
                continue
            mean = sum(min(g, reach) for g in gaps) / len(gaps)
            k = 0.0
            if mean > target:
                k = max(-(mean - target) * P.kern_strength, -P.kern_max)
                floor = P.kern_floor * target
                if near + k < floor:
                    k = min(0.0, floor - near)
            touch = P.kern_touch * target
            if near < touch:
                k = touch - near
            k = round(k / 2) * 2
            if abs(k) >= P.kern_least:
                pairs[(a, b)] = int(k)
    return pairs


def kern_feature(pairs):
    lines = ['languagesystem DFLT dflt;', 'languagesystem latn dflt;', 'feature kern {']
    for (a, b), k in sorted(pairs.items()):
        lines.append(f'  pos {a} {b} {k};')
    lines.append('} kern;')
    return '\n'.join(lines)


def tidy(path, least=3.0, speck=120.0):
    """
    What joining strokes leaves behind, taken out: a curve cut into a piece
    too short to see, and an island too small to see where two shapes just
    miss each other. Under a round nib nothing is touched.
    """
    out = Path()
    pen = out.getPen()
    contour, start, prev = [], None, None

    def flush():
        nonlocal start
        if not contour:
            return
        if len(contour) > 2 and math.dist(start, contour[0][1][-1]) < least:
            # the contour opens on a piece too short to keep: start where it ends
            closes = math.dist(contour[-1][1][-1], start) < 1e-6
            start = contour.pop(0)[1][-1]
            if closes:
                k0, p0 = contour[-1]
                contour[-1] = (k0, p0[:-1] + (start,))
        pts = [start] + [seg[1][-1] for seg in contour]
        area = abs(sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))) / 2
        if area < speck:
            return
        pen.moveTo(start)
        for kind, pts_ in contour:
            getattr(pen, kind)(*pts_)
        pen.closePath()

    for kind, pts in path.segments:
        if kind == 'moveTo':
            contour, start, prev = [], pts[0], pts[0]
        elif kind in ('lineTo', 'curveTo', 'qCurveTo'):
            if math.dist(prev, pts[-1]) < least and contour:
                # too short to keep: the piece before it reaches a little further and takes its place
                k0, p0 = contour[-1]
                contour[-1] = (k0, p0[:-1] + (pts[-1],))
            else:
                contour.append((kind, tuple(pts)))
            prev = pts[-1]
        elif kind in ('closePath', 'endPath'):
            flush()
            contour = []
    return out


def to_tt(path, dx):
    """A pathops outline as a TrueType glyph: quadratic, whole numbers, the outside clockwise."""
    pen = TTGlyphPen(None)
    qpen = Cu2QuPen(pen, max_err=0.6, reverse_direction=True)
    open_ = False
    for kind, pts in path.segments:
        pts = [(round(p[0] + dx, 2), round(p[1], 2)) for p in pts]
        if kind == 'moveTo':
            qpen.moveTo(pts[0])
            open_ = True
        elif kind == 'lineTo':
            qpen.lineTo(pts[0])
        elif kind == 'curveTo':
            qpen.curveTo(*pts)
        elif kind == 'qCurveTo':
            qpen.qCurveTo(*pts)
        elif kind in ('closePath', 'endPath') and open_:
            qpen.closePath()
            open_ = False
    return pen.glyph(dropImpliedOnCurves=False)


def build_cut(face, cut):
    P = params(face, cut)
    drawn = draw_all(face, P)
    space(face, P, drawn)
    pairs = kern(face, P, drawn) if P.kerning else {}

    order = ['.notdef'] + list(drawn)
    cmap, glyphs, metrics = {}, {}, {}
    box = TTGlyphPen(None)
    for pts in ([(60, 0), (60, P.cap), (440, P.cap), (440, 0)], [(110, 50), (390, 50), (390, P.cap - 50), (110, P.cap - 50)]):
        box.moveTo(pts[0])
        for p in pts[1:]:
            box.lineTo(p)
        box.closePath()
    glyphs['.notdef'], metrics['.notdef'] = box.glyph(), (500, 60)
    top = bottom = 0
    for name, rec in drawn.items():
        glyphs[name] = to_tt(rec.path, rec.dx)
        b = bounds(rec.loops)
        metrics[name] = (rec.adv, round(b[0] + rec.dx) if rec.loops else 0)
        top, bottom = max(top, b[3]), min(bottom, b[1])
        for cp in rec.spec['cps']:
            if cp in cmap:
                raise SystemExit(f'U+{cp:04X} is both {cmap[cp]} and {name}')
            cmap[cp] = name
    if 0x20 in cmap:
        cmap.setdefault(0xA0, cmap[0x20])

    italic = bool(cut.get('slant'))
    style = cut['style']
    ribbi = style in ('Regular', 'Italic', 'Bold', 'Bold Italic')
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=face.LINE['ascender'], descent=face.LINE['descender'], lineGap=face.LINE['lineGap'])
    family = cut.get('family', face.FAMILY)
    ps = f'{cut.get("psname", face.PSNAME)}-{style.replace(" ", "")}'
    names = {
        'copyright': f'Copyright {YEAR} {OWNER}. All rights reserved.',
        'familyName': family if ribbi else f'{family} {style.replace(" Italic", "")}'.strip(),
        'styleName': style if ribbi else ('Italic' if italic else 'Regular'),
        'uniqueFontIdentifier': f'{face.VERSION};NDG;{ps}',
        'fullName': f'{family} {style}',
        'version': f'Version {face.VERSION}',
        'psName': ps,
        'manufacturer': OWNER,
        'description': face.DESCRIPTION,
        'vendorURL': 'https://neverdieguy.com',
    }
    if not ribbi:
        names['typographicFamily'] = family
        names['typographicSubfamily'] = style
    fb.setupNameTable(names)
    selection = (1 << 7) | (1 if italic else 0) | (0 if italic else (1 << 6 if style == 'Regular' else 0)) | (1 << 5 if style.startswith('Bold') else 0)
    fb.setupOS2(
        version=4, usWeightClass=cut['weight'], usWidthClass=5, fsType=0, fsSelection=selection, achVendID='NDG ',
        sTypoAscender=face.LINE['ascender'], sTypoDescender=face.LINE['descender'], sTypoLineGap=face.LINE['lineGap'],
        usWinAscent=max(round(top), face.LINE['ascender']), usWinDescent=max(round(-bottom), -face.LINE['descender']),
        sxHeight=round(P.xh), sCapHeight=round(P.cap),
    )
    fb.setupPost(italicAngle=-cut.get('slant', 0), underlinePosition=-100, underlineThickness=round(P.wy), isFixedPitch=1 if getattr(P, 'mono', False) else 0)
    fb.updateHead(macStyle=(2 if italic else 0) | (1 if style.startswith('Bold') else 0), fontRevision=float(face.VERSION))
    fb.font['head'].created = fb.font['head'].modified = timestampFromString(DRAWN)
    if italic:
        fb.font['hhea'].caretSlopeRise, fb.font['hhea'].caretSlopeRun = 1000, round(1000 * P.shear)
    gasp = newTable('gasp')
    gasp.gaspRange = {0xFFFF: 0x000A}
    fb.font['gasp'] = gasp
    fea = kern_feature(pairs) if pairs else 'languagesystem DFLT dflt;\nlanguagesystem latn dflt;'
    if 'one.tf' in drawn:
        # figures that keep one width: font-variant-numeric: tabular-nums
        fea += '\nfeature tnum {\n  sub one by one.tf;\n} tnum;'
    if pairs or 'one.tf' in drawn:
        addOpenTypeFeaturesFromString(fb.font, fea)

    widths = sorted(rec.adv for rec in drawn.values())
    report = {
        'family': family, 'style': style, 'weight': cut['weight'], 'italic': italic, 'psName': ps,
        'stem': round(P.wx, 1), 'bar': round(P.wy, 1),
        'glyphs': len(order), 'codePoints': len(cmap), 'kernPairs': len(pairs),
        'covers': ''.join(chr(c) for c in sorted(cmap) if c > 0x20 and c != 0xA0),
    }
    return fb.font, report, ps


def to_bytes(font: TTFont, flavor):
    font.flavor = flavor
    font.recalcTimestamp = False
    buf = BytesIO()
    font.save(buf)
    return buf.getvalue()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    if not args:
        raise SystemExit('which face? sans, mono or comic')
    face = importlib.import_module(args[0])
    only = args[1:]
    out = REPO / 'docs' / 'typography' / face.FOLDER
    trial = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--trial=')), None)
    if trial:
        # a cut to try, not one of the family's: it is not in the record and --check does not look at it
        stem, weight = trial.split(':')
        flag = lambda name: next((float(a.split('=', 1)[1]) for a in sys.argv[1:] if a.startswith(f'--{name}=')), 0.0)
        slant = flag('slant')
        cut = dict(style=f'Trial {weight}' + (' Italic' if slant else ''), weight=int(weight), wx=float(stem))
        if slant:
            cut.update(slant=slant, pivot=flag('pivot'))
        font, report, ps = build_cut(face, cut)
        (out / 'trial').mkdir(parents=True, exist_ok=True)
        for ext, flavor in (('ttf', None), ('woff2', 'woff2')):
            (out / 'trial' / f'{ps}.{ext}').write_bytes(to_bytes(font, flavor))
        print(f'{face.FAMILY} Trial {weight}: stem {report["stem"]}, {ps} in {(out / "trial").relative_to(REPO)}')
        return
    files, cuts = {}, []
    for cut in face.CUTS:
        if only and cut['style'] not in only and cut.get('psname', '') + cut['style'] not in only:
            continue
        font, report, ps = build_cut(face, cut)
        for ext, flavor in (('ttf', None), ('woff2', 'woff2')):
            data = to_bytes(font, flavor)
            files[f'{ps}.{ext}'] = data
            report.setdefault('files', {})[f'{ps}.{ext}'] = {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
        cuts.append(report)
        print(f'{report["family"]} {report["style"]}: stem {report["stem"]}, {report["glyphs"]} glyphs, {report["kernPairs"]} kerned pairs, woff2 {report["files"][ps + ".woff2"]["bytes"]} bytes')
    if not only:
        record = {'family': face.FAMILY, 'version': face.VERSION, 'unitsPerEm': UPM, 'line': face.LINE, 'heights': {'cap': face.BASE['cap'], 'xHeight': face.BASE['xh']}, 'cuts': cuts}
        files[f'{face.FOLDER.split("/")[-1]}.json'] = (json.dumps(record, indent=2, ensure_ascii=False) + '\n').encode('utf-8')
    if check:
        stale = [n for n, d in files.items() if not (out / n).exists() or (out / n).read_bytes() != d]
        if stale:
            raise SystemExit('not what the drawings build: ' + ', '.join(stale))
        print('the committed files are the drawings')
        return
    out.mkdir(parents=True, exist_ok=True)
    for n, d in files.items():
        (out / n).write_bytes(d)


if __name__ == '__main__':
    main()
