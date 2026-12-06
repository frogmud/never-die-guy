"""
The pen: how a skeleton becomes an outline.

A letter in the NDG outline faces is drawn as the centre lines of its strokes
(straight lines and cubic curves). This module walks a nib along each centre
line and returns the shape it leaves, then joins a letter's strokes into one
outline.

The nib is an ellipse that never turns: `a` is half its width and `b` half its
height. A vertical stem therefore comes out 2a thick and a horizontal bar 2b,
and a curve passes smoothly from one to the other, which is the contrast a
grotesque has. A round nib (a == b, round caps) is the comic face.

Nothing here reads a font. NEVER DIE GUY
"""

from __future__ import annotations

import math

from pathops import Path, PathOp, op

CIRCLE = 0.5523  # the handle length that makes a quarter arc a circle's
UPRIGHT = 0.94   # a stroke within about twenty degrees of plumb or of level is cut square to the page, not to itself


def lerp(p, q, t):
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)


def split_cubic(p0, p1, p2, p3, t):
    a, b, c = lerp(p0, p1, t), lerp(p1, p2, t), lerp(p2, p3, t)
    d, e = lerp(a, b, t), lerp(b, c, t)
    f = lerp(d, e, t)
    return (p0, a, d, f), (f, e, c, p3)


def sub_cubic(pts, t0, t1):
    if t0 > 0:
        pts = split_cubic(*pts, t0)[1]
        t1 = (t1 - t0) / (1 - t0)
    if t1 < 1:
        pts = split_cubic(*pts, t1)[0]
    return pts


def seg_point(seg, t):
    if seg[0] == 'L':
        return lerp(seg[1], seg[2], t)
    _, p0, p1, p2, p3 = seg
    u = 1 - t
    return (
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    )


def seg_tangent(seg, t):
    if seg[0] == 'L':
        dx, dy = seg[2][0] - seg[1][0], seg[2][1] - seg[1][1]
    else:
        _, p0, p1, p2, p3 = seg
        t = min(max(t, 1e-4), 1 - 1e-4)
        u = 1 - t
        dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
        dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
    d = math.hypot(dx, dy) or 1.0
    return (dx / d, dy / d)


def t_at_y(seg, y):
    """Where a segment that only rises or only falls crosses a height, or None if it does not."""
    y0, y1 = seg_point(seg, 0)[1], seg_point(seg, 1)[1]
    if not (min(y0, y1) <= y <= max(y0, y1)) or y0 == y1:
        return None
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if (seg_point(seg, mid)[1] < y) == (y0 < y1):
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def seg_length(seg, n=12):
    pts = [seg_point(seg, i / n) for i in range(n + 1)]
    return sum(math.dist(pts[i], pts[i + 1]) for i in range(n))


class Nib:
    def __init__(self, a: float, b: float, round_caps: bool = False):
        self.a, self.b, self.round = a, b, round_caps

    def support(self, nx, ny, m=1.0):
        """The nib's edge in the direction (nx, ny)."""
        d = math.hypot(self.a * nx, self.b * ny)
        if not d:
            return (0.0, 0.0)
        return (m * self.a * self.a * nx / d, m * self.b * self.b * ny / d)

    def scaled(self, f):
        return Nib(self.a * f, self.b * f, self.round)

    def slice_half(self, dx, dy):
        """Half the width of a horizontal cut through a stroke that runs along (dx, dy)."""
        d = math.hypot(dx, dy)
        nx, ny = -dy / d, dx / d
        return math.hypot(self.a * nx, self.b * ny) / abs(nx)


def path_from(start, steps, k):
    """
    Steps to segments. ('l', x, y) a line; ('v', x, y) a quarter turn that
    leaves vertically; ('h', x, y) one that leaves horizontally (either takes
    a squareness of its own as a fourth number); ('c', x1, y1, x2, y2, x, y).
    """
    segs, cur = [], start
    for st in steps:
        kind = st[0]
        if kind == 'l':
            p = (st[1], st[2])
            segs.append(('L', cur, p))
        elif kind in 'vh':
            p = (st[1], st[2])
            kk = st[3] if len(st) > 3 else k
            dx, dy = p[0] - cur[0], p[1] - cur[1]
            if kind == 'v':
                c1, c2 = (cur[0], cur[1] + kk * dy), (p[0] - kk * dx, p[1])
            else:
                c1, c2 = (cur[0] + kk * dx, cur[1]), (p[0], p[1] - kk * dy)
            segs.append(('C', cur, c1, c2, p))
        elif kind == 'c':
            p = (st[5], st[6])
            segs.append(('C', cur, (st[1], st[2]), (st[3], st[4]), p))
        else:
            raise ValueError(kind)
        cur = p
    return segs


def trim(segs, t0, t1):
    """Start the first curve at t0 and end the last at t1 (a terminal)."""
    segs = list(segs)
    if t0:
        s = segs[0]
        segs[0] = ('C', *sub_cubic(s[1:], t0, 1)) if s[0] == 'C' else ('L', lerp(s[1], s[2], t0), s[2])
    if t1 is not None and t1 < 1:
        s = segs[-1]
        segs[-1] = ('C', *sub_cubic(s[1:], 0, t1)) if s[0] == 'C' else ('L', s[1], lerp(s[1], s[2], t1))
    return segs


def _fit(points, t0, t1):
    """One cubic through the samples, leaving along t0 and arriving along t1 (Schneider's step)."""
    p0, p3 = points[0], points[-1]
    chord = math.dist(p0, p3)
    if chord < 1e-6:
        return (p0, p0, p3, p3)
    d = [0.0]
    for i in range(1, len(points)):
        d.append(d[-1] + math.dist(points[i - 1], points[i]))
    total = d[-1] or 1.0
    c00 = c01 = c11 = x0 = x1 = 0.0
    for i, q in enumerate(points):
        u = d[i] / total
        b0, b1, b2, b3 = (1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3
        a0 = (t0[0] * b1, t0[1] * b1)
        a1 = (-t1[0] * b2, -t1[1] * b2)
        c00 += a0[0] * a0[0] + a0[1] * a0[1]
        c01 += a0[0] * a1[0] + a0[1] * a1[1]
        c11 += a1[0] * a1[0] + a1[1] * a1[1]
        tx = q[0] - (p0[0] * (b0 + b1) + p3[0] * (b2 + b3))
        ty = q[1] - (p0[1] * (b0 + b1) + p3[1] * (b2 + b3))
        x0 += a0[0] * tx + a0[1] * ty
        x1 += a1[0] * tx + a1[1] * ty
    det = c00 * c11 - c01 * c01
    al = be = chord / 3
    if abs(det) > 1e-9:
        a_ = (x0 * c11 - x1 * c01) / det
        b_ = (c00 * x1 - c01 * x0) / det
        if a_ > chord * 0.02 and b_ > chord * 0.02 and a_ < chord * 2 and b_ < chord * 2:
            al, be = a_, b_
    return (p0, (p0[0] + t0[0] * al, p0[1] + t0[1] * al), (p3[0] - t1[0] * be, p3[1] - t1[1] * be), p3)


def _unit(dx, dy):
    d = math.hypot(dx, dy) or 1.0
    return (dx / d, dy / d)


def _cap_arc(nib, centre, n_from, n_to, via, m):
    """The nib's own edge from one direction round to another, through `via` (a round cap), as cubics."""
    def ang(n):
        return math.atan2(nib.b * n[1], nib.a * n[0])

    a0, a1, av = ang(n_from), ang(n_to), ang(via)

    def sweep(x, y):  # the short way round from x to y
        d = (y - x + math.pi) % (2 * math.pi) - math.pi
        return d

    out = []
    for s, e in ((a0, a0 + sweep(a0, av)), (a0 + sweep(a0, av), a0 + sweep(a0, av) + sweep(av, a1))):
        phi = e - s
        h = 4 / 3 * math.tan(phi / 4)
        p0 = (math.cos(s), math.sin(s))
        p3 = (math.cos(e), math.sin(e))
        c1 = (p0[0] - h * p0[1], p0[1] + h * p0[0])
        c2 = (p3[0] + h * p3[1], p3[1] - h * p3[0])
        out.append(tuple((centre[0] + m * nib.a * q[0], centre[1] + m * nib.b * q[1]) for q in (c1, c2, p3)))
    return out


def stroke(segs, nib: Nib, closed=False, caps='bb', wfn=None, slant=0.0):
    """
    The outline a nib leaves along a smooth run of segments: a pathops Path.
    caps: two letters, b (cut where the nib's edges are), s (carried on by half
    a nib), r (round); a round nib rounds a b. wfn(u) scales the nib along the
    stroke, u running 0 to 1 by length.

    A flat nib's plain end (b) is squared to the page where the stroke runs
    nearly plumb or nearly level: a stem ends on a level line and a bar on a
    plumb one, or on the italic's slant, whatever the nib alone would leave.
    """
    # cut every curve in half so one cubic a side is a close fit
    fine = []
    for s in segs:
        if s[0] == 'C':
            a, b = split_cubic(*s[1:], 0.5)
            fine += [('C', *a), ('C', *b)]
        else:
            fine.append(s)
    lengths = [seg_length(s) for s in fine]
    total = sum(lengths) or 1.0
    starts = [sum(lengths[:i]) / total for i in range(len(fine))]

    def m_at(i, t):
        return wfn(starts[i] + lengths[i] / total * t) if wfn else 1.0

    def off(i, t, side):
        p = seg_point(fine[i], t)
        tx, ty = seg_tangent(fine[i], t)
        n = (-ty, tx) if side > 0 else (ty, -tx)
        s = nib.support(n[0], n[1], m_at(i, t))
        return (p[0] + s[0], p[1] + s[1])

    def side_curve(i, side):
        """One segment's edge on one side: ('L', p) or ('C', c1, c2, p), and its start."""
        seg = fine[i]
        steady = wfn is None or abs(m_at(i, 0) - m_at(i, 1)) < 1e-6 and abs(m_at(i, 0) - m_at(i, 0.5)) < 1e-6
        p0, p3 = off(i, 0, side), off(i, 1, side)
        if seg[0] == 'L' and steady:
            return p0, ('L', p3)
        n = 10
        pts = [off(i, j / n, side) for j in range(n + 1)]
        h = 1e-3
        t0 = _unit(off(i, h, side)[0] - p0[0], off(i, h, side)[1] - p0[1])
        t1 = _unit(p3[0] - off(i, 1 - h, side)[0], p3[1] - off(i, 1 - h, side)[1])
        _, c1, c2, _ = _fit(pts, t0, t1)
        return p0, ('C', c1, c2, p3)

    left = [side_curve(i, +1) for i in range(len(fine))]
    right = [side_curve(i, -1) for i in range(len(fine))]

    squared = {}
    if not closed and not nib.round:
        def square_up(i, t):
            p = seg_point(fine[i], t)
            tx, ty = seg_tangent(fine[i], t)
            out = []
            for side in (+1, -1):
                q = off(i, t, side)
                if abs(ty) >= UPRIGHT:        # a stem: end it level
                    f = (p[1] - q[1]) / ty
                    q = (q[0] + tx * f, q[1] + ty * f)
                elif abs(tx) >= UPRIGHT:      # a bar: end it plumb, or along the slant
                    f = -((q[0] - p[0]) - slant * (q[1] - p[1])) / (tx - slant * ty)
                    q = (q[0] + tx * f, q[1] + ty * f)
                out.append(q)
            return out

        def end_at(edge, new):
            start, step = edge
            if step[0] == 'L':
                return (start, ('L', new))
            d = (new[0] - step[3][0], new[1] - step[3][1])
            return (start, ('C', step[1], (step[2][0] + d[0], step[2][1] + d[1]), new))

        def start_at(edge, new):
            start, step = edge
            if step[0] == 'L':
                return (new, step)
            d = (new[0] - start[0], new[1] - start[1])
            return (new, ('C', (step[1][0] + d[0], step[1][1] + d[1]), step[2], step[3]))

        if caps[1] == 'b':
            le, re = square_up(len(fine) - 1, 1.0)
            left[-1], right[-1] = end_at(left[-1], le), end_at(right[-1], re)
            squared[+1] = re
        if caps[0] == 'b':
            ls, rs = square_up(0, 0.0)
            left[0], right[0] = start_at(left[0], ls), start_at(right[0], rs)
            squared[-1] = ls

    def reverse(edges):
        """The same run of edges, walked backwards: its start, then its steps."""
        out = []
        for i in range(len(edges) - 1, -1, -1):
            start, step = edges[i]
            out.append(('L', start) if step[0] == 'L' else ('C', step[2], step[1], start))
        return edges[-1][1][-1], out

    path = Path()
    pen = path.getPen()

    def emit(step):
        if step[0] == 'L':
            pen.lineTo(step[1])
        else:
            pen.curveTo(step[1], step[2], step[3])

    if closed:
        pen.moveTo(left[0][0])
        for _, step in left:
            emit(step)
        pen.closePath()
        start, steps = reverse(right)
        pen.moveTo(start)
        for step in steps:
            emit(step)
        pen.closePath()
        return path

    def cap(i, t, kind, sign):
        """From the left edge round the end to the right edge (sign +1) or back at the start (sign -1)."""
        p = seg_point(fine[i], t)
        tx, ty = seg_tangent(fine[i], t)
        m = m_at(i, t)
        fwd = (tx * sign, ty * sign)
        nl, nr = (-ty, tx), (ty, -tx)
        frm, to = (nl, nr) if sign > 0 else (nr, nl)
        target = off(i, t, -1 if sign > 0 else +1)
        if kind == 'r' or nib.round:
            for c1, c2, q in _cap_arc(nib, p, frm, to, fwd, m):
                pen.curveTo(c1, c2, q)
        elif kind == 's':
            e = nib.support(fwd[0], fwd[1], m)
            a = off(i, t, +1 if sign > 0 else -1)
            pen.lineTo((a[0] + e[0], a[1] + e[1]))
            pen.lineTo((target[0] + e[0], target[1] + e[1]))
            pen.lineTo(target)
        else:
            pen.lineTo(squared.get(sign, target))

    pen.moveTo(left[0][0])
    for _, step in left:
        emit(step)
    cap(len(fine) - 1, 1.0, caps[1], +1)
    _, steps = reverse(right)
    for step in steps:
        emit(step)
    cap(0, 0.0, caps[0], -1)
    pen.closePath()
    return path


def polygon(points):
    path = Path()
    pen = path.getPen()
    pen.moveTo(points[0])
    for p in points[1:]:
        pen.lineTo(p)
    pen.closePath()
    return path


def shape(segs):
    """A closed run of segments, filled."""
    path = Path()
    pen = path.getPen()
    pen.moveTo(segs[0][1])
    for s in segs:
        if s[0] == 'L':
            pen.lineTo(s[2])
        else:
            pen.curveTo(s[2], s[3], s[4])
    pen.closePath()
    return path


def shear_segs(segs, sh):
    if not sh:
        return segs
    f = lambda p: (p[0] + sh * p[1], p[1])
    return [(s[0], *[f(p) for p in s[1:]]) for s in segs]


def taper(m0=1.0, len0=0.0, m1=1.0, len1=0.0, bump=0.0):
    """A width that starts at m0, reaches 1 after len0 of the stroke, and ends at m1 over its last len1 (shares of its length). bump swells the middle."""
    def smooth(x):
        x = min(max(x, 0.0), 1.0)
        return x * x * (3 - 2 * x)

    def f(u):
        m = 1.0
        if len0 and u < len0:
            m = m0 + (1 - m0) * smooth(u / len0)
        if len1 and u > 1 - len1:
            m = min(m, m1 + (1 - m1) * smooth((1 - u) / len1))
        if bump:
            m *= 1 + bump * math.sin(math.pi * min(max(u, 0), 1)) ** 2
        return m
    return f


def moved(path, f):
    """An outline with every point put through f."""
    out = Path()
    pen = out.getPen()
    for kind, pts in path.segments:
        pts = [f(p) for p in pts]
        if kind == 'moveTo':
            pen.moveTo(pts[0])
        elif kind == 'lineTo':
            pen.lineTo(pts[0])
        elif kind == 'curveTo':
            pen.curveTo(*pts)
        elif kind == 'qCurveTo':
            pen.qCurveTo(*pts)
        elif kind == 'closePath':
            pen.closePath()
    return out


class Glyph:
    """One letter being drawn: strokes and shapes laid down, then joined."""

    def __init__(self, P, nib: Nib):
        self.P = P
        self.nib = nib
        self.parts: list[tuple[Path, bool]] = []
        self.W = 0.0           # the drawing's own width; spacing is added by the build
        self.marks = {}        # where a mark sits: 'top' and 'bottom' as (x, y)

    @property
    def hx(self):
        return self.nib.a

    @property
    def hy(self):
        return self.nib.b

    def _clip(self, path, clip):
        if clip is None:
            return path
        big = 4000
        x0, y0, x1, y1 = [(-big if i < 2 else big) if v is None else v for i, v in enumerate(clip)]
        sh = self.P.shear
        box = polygon([(x0 + sh * y0, y0), (x1 + sh * y0, y0), (x1 + sh * y1, y1), (x0 + sh * y1, y1)])
        return op(path, box, PathOp.INTERSECTION)

    def stroke(self, start, *steps, caps='bb', clip=None, wfn=None, cut=None, hcut=None, closed=False, nib=None, k=None):
        """
        cut ends the first curve and the last part way along (a terminal cut
        square to the stroke). hcut, under a flat nib, ends them instead on a
        level line at a height each: the grotesque's terminal. The stroke is
        carried just past the line and the overhang taken off.
        """
        segs = path_from(start, steps, self.P.k if k is None else k)
        pen_ = nib or self.nib
        notches = []
        if hcut and not pen_.round:
            ends = list(cut) if cut else [0, None]
            for end, y in ((0, hcut[0]), (-1, hcut[1])):
                if y is None:
                    continue
                seg = segs[end]
                t = t_at_y(seg, y)
                if t is None:
                    continue
                tx, ty = seg_tangent(seg, t)
                ty_ = max(abs(ty), 0.35)
                ext = pen_.a * abs(tx) / ty_ + 12
                dt = ext / (seg_length(seg) or 1.0)
                px = seg_point(seg, t)[0]
                depth = ext * ty_ + pen_.a * abs(tx) + 10
                if end == 0:
                    ends[0] = max(0.0, t - dt)
                    notches.append((px, y, -depth if ty > 0 else depth))
                else:
                    ends[1] = min(1.0, t + dt)
                    notches.append((px, y, depth if ty > 0 else -depth))
            cut = tuple(ends)
        if cut:
            segs = trim(segs, cut[0], cut[1])
        if pen_.round and not closed:
            # a round end reaches as far as the flat cut would have: pull the centre line back by the nib
            segs = list(segs)
            for end, which in ((0, caps[0]), (-1, caps[1])):
                if which != 'b':
                    continue
                seg = segs[end]
                t = 0.0 if end == 0 else 1.0
                tx, ty = seg_tangent(seg, t)
                m = wfn(t) if wfn else 1.0
                back = math.hypot(*pen_.support(tx, ty, m))
                length = seg_length(seg)
                f = min(back / length, 0.6) if length else 0
                if seg[0] == 'L':
                    segs[end] = ('L', lerp(seg[1], seg[2], f), seg[2]) if end == 0 else ('L', seg[1], lerp(seg[1], seg[2], 1 - f))
                else:
                    segs[end] = ('C', *sub_cubic(seg[1:], f, 1)) if end == 0 else ('C', *sub_cubic(seg[1:], 0, 1 - f))
            clip = None if self.P.round else clip
        segs = shear_segs(segs, self.P.shear)
        path = stroke(segs, nib or self.nib, closed=closed, caps=caps, wfn=wfn, slant=self.P.shear)
        sh = self.P.shear
        for x, y, d in notches:
            x0, x1 = x - 2.4 * pen_.a, x + 2.4 * pen_.a
            y0, y1 = sorted((y, y + d))
            path = op(path, polygon([(x0 + sh * y0, y0), (x1 + sh * y0, y0), (x1 + sh * y1, y1), (x0 + sh * y1, y1)]), PathOp.DIFFERENCE)
        self.parts.append((self._clip(path, clip), False))

    def line(self, p, q, caps='bb', clip=None, nib=None, wfn=None):
        self.stroke(p, ('l', q[0], q[1]), caps=caps, clip=clip, nib=nib, wfn=wfn)

    def diag(self, p, q, clip=None, nib=None, ext=None):
        """A straight stroke through p and q, carried past both and cut level at their heights (or at clip)."""
        ext = ext if ext is not None else 3 * max(self.nib.a, self.nib.b)
        d = math.dist(p, q)
        ux, uy = (q[0] - p[0]) / d, (q[1] - p[1]) / d
        pen_ = nib or self.nib
        if pen_.round:
            # no level cut under a round nib: the stroke stops a nib short of each height and ends round
            back = pen_.b / abs(uy) if abs(uy) > 0.2 else pen_.a
            back = min(back, d * 0.3)
            a = (p[0] + ux * back, p[1] + uy * back)
            b = (q[0] - ux * back, q[1] - uy * back)
            self.stroke(a, ('l', b[0], b[1]), nib=nib, caps='ss')
            return
        a = (p[0] - ux * ext, p[1] - uy * ext)
        b = (q[0] + ux * ext, q[1] + uy * ext)
        if clip is None:
            clip = (None, min(p[1], q[1]), None, max(p[1], q[1]))
        self.stroke(a, ('l', b[0], b[1]), clip=clip, nib=nib, caps='bb')

    def fill(self, points, cut=False):
        sh = self.P.shear
        self.parts.append((polygon([(x + sh * y, y) for x, y in points]), cut))

    def box(self, x0, y0, x1, y1, cut=False):
        self.fill([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cut)

    def blob(self, start, *steps, cut=False, k=None):
        segs = shear_segs(path_from(start, steps, self.P.k if k is None else k), self.P.shear)
        self.parts.append((shape(segs), cut))

    def oval(self, cx, cy, rx, ry, cut=False, k=CIRCLE):
        self.blob((cx + rx, cy), ('v', cx, cy + ry), ('h', cx - rx, cy), ('v', cx, cy - ry), ('h', cx + rx, cy), cut=cut, k=k)

    def dot(self, cx, cy, r=None):
        """The dot of an i, a full stop: square under a flat nib, round under a round one."""
        r = r if r is not None else self.P.dot / 2
        if self.nib.round:
            self.oval(cx, cy, r, r)
        else:
            self.box(cx - r, cy - r, cx + r, cy + r)

    def place(self, other: 'Glyph', dx=0.0, dy=0.0, scale=1.0, cut=False):
        """Another drawing, moved (a letter under its accent, the C inside a copyright sign)."""
        sh = self.P.shear
        self.parts.append((moved(other.outline(), lambda p: (p[0] * scale + dx + sh * dy, p[1] * scale + dy)), cut))

    def outline(self) -> Path:
        result = Path()
        for path, cut in self.parts:
            result = op(result, path, PathOp.DIFFERENCE if cut else PathOp.UNION)
        result.simplify()
        return result
