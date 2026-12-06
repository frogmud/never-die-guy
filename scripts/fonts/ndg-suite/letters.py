"""
The letters of the NDG outline faces: the drawings.

Each letter is a function that lays strokes along centre lines; pen.py walks
the nib and build.py spaces, kerns and writes the fonts. Every number is a
share of a few a cut sets (the stem, the heights, the squareness of a round,
the nib), so one drawing is every weight, the italic, the rounded lettering
face and the mono. A face is a small file of those numbers (sans.py).

The idea: a grotesque with square shoulders. A round is not a circle: its
handles run long (k), so an o has the pixel face's flat flanks. Under a flat
nib strokes end cut straight across; under a round one they end round.

Drawn from nothing: no outline of another font was read to write this.

NEVER DIE GUY
"""

from __future__ import annotations

import math

from pen import CIRCLE, Glyph, taper

GLYPHS: list[dict] = []
KERN_SET: list[str] = []


def _space(g):
    g.W = 0


def glyph(name, *cps, nib='lc', zone='x', zonef=None, sb=None, sbf=None, adv=None, kern=False, only=None):
    """sb sets a side's bearing by hand, as a share of the face's; sbf does so for the flat-nibbed faces alone."""
    def deco(fn):
        GLYPHS.append(dict(name=name, cps=list(cps), fn=fn, nib=nib, zone=zone, zonef=zonef, sb=sb, sbf=sbf, adv=adv, only=only))
        if kern:
            KERN_SET.append(name)
        return fn
    return deco


GLYPHS.append(dict(name='space', cps=[0x20], fn=_space, nib='lc', zone='x', sb=None, adv=lambda P: round(P.space)))


def cap(name, cp, **kw):
    return glyph(name, cp, nib='cap', zone='cap', kern=True, **kw)


def low(name, cp, **kw):
    return glyph(name, cp, nib='lc', zone=kw.pop('zone', 'x'), kern=True, **kw)


def w(g, base, stems=2):
    """A width at this weight: a letter widens by about half of what its stems gain."""
    P = g.P
    if getattr(P, 'mono', False):
        # every letter is drawn for one cell: a wide one is pulled in and a narrow one let out
        capital = g.nib is P.nibs['cap']
        if stems == 3:
            return P.mono_w * 1.10
        if stems == 1:
            return P.mono_w * 0.84
        ref = 640 if capital else 490
        return P.mono_w * (1.04 if capital else 1.0) + (base - ref) * 0.10
    return base * P.wd + (P.wx - P.wx0) * 0.28 * stems


def mono(g):
    return getattr(g.P, 'mono', False)


def slab(g, cx, top, base=True, flag=True, half=None):
    """The mono's narrow letters: a stem with a flag to the left at the top and a bar under it, so an i fills its cell."""
    half = half or g.P.mono_w * 0.36
    g.W = 2 * half
    g.line((half, 0), (half, top))
    if flag:
        g.line((half * 0.12, top - g.hy), (half, top - g.hy))
    if base:
        g.line((0, g.hy), (2 * half, g.hy))


def narrow(g):
    """Three stems in one cell want a thinner nib."""
    if mono(g):
        g.nib = g.nib.scaled(0.88)


def pick(g, flat, round_):
    """A number the flat-nibbed faces (the sans, the mono) and the round-nibbed lettering face each have their own of."""
    return round_ if g.nib.round else flat


def sub(g, nib=None):
    s = Glyph(g.P, nib or g.nib)
    s.lookup = g.lookup
    return s


# ───────── parts ─────────

def ring(g, x0, x1, y0, y1, ov=None):
    """A closed round in the box, passing the flat heights by the overshoot."""
    ov = g.P.ov if ov is None else ov
    L, R, B, T = x0 + g.hx, x1 - g.hx, y0 - ov + g.hy, y1 + ov - g.hy
    cx, my = (L + R) / 2, (B + T) / 2
    g.stroke((R, my), ('v', cx, T), ('h', L, my), ('v', cx, B), ('h', R, my), closed=True)


def arc_c(g, x0, x1, y0, y1, t0=0.42, t1=0.58, hi=0.665, lo=0.335):
    """A round open to the right: a c, a C. Under a flat nib its ends are cut level at hi and lo of its height."""
    ov = g.P.ov
    L, R, B, T = x0 + g.hx, x1 - g.hx, y0 - ov + g.hy, y1 + ov - g.hy
    cx, my = (L + R) / 2, (B + T) / 2
    h = y1 - y0
    g.stroke((R, my), ('v', cx, T), ('h', L, my), ('v', cx, B), ('h', R, my), cut=(t0, t1), hcut=(y0 + hi * h, y0 + lo * h))


def arch(g, xl, xr, top, foot=0.0, m0=None):
    """The shoulder of an n: it leaves the stem thinner, rounds over and comes down straight."""
    T = top + g.P.ov - g.hy
    cx = xl + (xr - xl) * 0.5
    g.stroke((xl, top * pick(g, 0.50, 0.54)), ('v', cx, T), ('h', xr, top * 0.60), ('l', xr, foot), wfn=taper(g.P.join if m0 is None else m0, 0.27))


def bowl(g, xs, xo, y0, y1, j=0.11, m=None):
    """The round of a b, d, p or q: off the stem at xs, out to xo and back."""
    ov = g.P.ov
    m = g.P.join if m is None else m
    h = y1 - y0
    B, T, my = y0 - ov + g.hy, y1 + ov - g.hy, (y0 + y1) / 2
    cx = xs + (xo - xs) * 0.5
    g.stroke((xs, my + j * h), ('v', cx, T), ('h', xo, my), ('v', cx, B), ('h', xs, my - j * h), wfn=taper(m, 0.2, m, 0.2))


def vee(g, x0, x1, top, bottom, tip=None, flat=0.14, stem=None):
    """
    Two strokes from the top corners to a foot, cut level at both heights.
    stem, under a flat nib, is half the width of a stem the two stand on (a Y):
    their outer edges then run into its sides, with no ledge either side.
    """
    cx = (x0 + x1) / 2 if tip is None else tip
    hw = g.nib.slice_half(cx - x0, top - bottom)
    e = hw * flat
    if stem is not None and not g.nib.round:
        e = stem - hw
        lo, hi = min(top, bottom), max(top, bottom)
        g.diag((x0 + hw, top), (cx - e, bottom), clip=(None, lo, cx + stem, hi))
        g.diag((x1 - hw, top), (cx + e, bottom), clip=(cx - stem, lo, None, hi))
        return hw
    g.diag((x0 + hw, top), (cx - e, bottom))
    g.diag((x1 - hw, top), (cx + e, bottom))
    return hw


# ───────── lowercase ─────────

@low('a', 0x61)
def _a(g):
    P = g.P
    W = g.W = w(g, pick(g, 462, 478))
    L, R = g.hx, W - g.hx
    T, B = P.xh + P.ov - g.hy, -P.ov + g.hy
    if g.nib.round:
        g.stroke((L + 6, P.xh * 0.60), ('v', (L + R) / 2 + 4, T), ('h', R, P.xh * 0.62), ('l', R, 0), cut=(0.46, None))
        yu = P.xh * 0.565
        cb = L + (R - L) * 0.50
        g.stroke((R, yu), ('l', cb, yu), ('h', L, (yu + B) / 2), ('v', cb, B), ('h', R, P.xh * 0.24), wfn=taper(m1=0.5, len1=0.2))
        return
    heavy = g.hy - 85 * P.contrast * P.lc / 2      # how much thicker than the Regular's the bar is
    # the hook: over the top from a level cut at the left, down the stem
    g.stroke((L + W * 0.035, P.xh * 0.60), ('v', (L + R) / 2 + W * 0.01, T), ('h', R, P.xh * 0.60), ('l', R, 0), hcut=(P.xh * 0.715 + heavy * 0.3, None))
    # the bowl: out of the stem, round, and back into it thinner
    yu = P.xh * 0.56 - heavy
    cb = L + (R - L) * 0.50
    g.stroke((R, yu), ('l', cb, yu), ('h', L, (yu + B) / 2), ('v', cb, B), ('h', R, P.xh * 0.26), wfn=taper(m1=P.join, len1=0.2), k=P.a_k)


@low('b', 0x62)
def _b(g):
    P = g.P
    W = g.W = w(g, pick(g, 486, 522))
    g.line((g.hx, 0), (g.hx, P.asc))
    bowl(g, g.hx, W - g.hx, 0, P.xh)


@low('c', 0x63)
def _c(g):
    g.W = w(g, pick(g, 470, 476))
    arc_c(g, 0, g.W + pick(g, 0, 4), 0, g.P.xh)


@low('d', 0x64)
def _d(g):
    P = g.P
    W = g.W = w(g, pick(g, 486, 522))
    g.line((W - g.hx, 0), (W - g.hx, P.asc))
    bowl(g, W - g.hx, g.hx, 0, P.xh)


@low('e', 0x65)
def _e(g):
    P = g.P
    W = g.W = w(g, pick(g, 496, 500))
    ov = P.ov
    L, R, B, T = g.hx, W - g.hx, -ov + g.hy, P.xh + ov - g.hy
    cx, my = W / 2, P.xh * pick(g, 0.515, 0.5)
    if g.nib.round:
        g.stroke((R, my), ('v', cx, T), ('h', L, my), ('v', cx, B), ('h', R + 6, my), cut=(0, 0.55))
    else:
        g.stroke((R, my - g.hy), ('l', R, my), ('v', cx, T), ('h', L, my), ('v', cx, B), ('h', R, my), hcut=(None, P.xh * 0.265))
    g.line((L, my), (R, my))


@low('f', 0x66, sb=(0.45, 0.2), sbf=(0.5, 0.36))
def _f(g):
    P = g.P
    W = g.W = w(g, 300, 1)
    xs = W * 0.36
    r = W - xs
    if g.nib.round:
        g.stroke((xs, 0), ('l', xs, P.asc - r), ('v', xs + r, P.asc + P.ov * 0.5 - g.hy), cut=(0, 0.92))
    else:
        g.stroke((xs, 0), ('l', xs, P.asc - r * 0.86), ('v', xs + r * 0.95, P.asc + P.ov * 0.5 - g.hy))
    g.line((0, P.xh - g.hy), (W * 0.95, P.xh - g.hy))


@low('g', 0x67)
def _g(g):
    P = g.P
    W = g.W = w(g, pick(g, 486, 522))
    R, L = W - g.hx, g.hx
    bowl(g, R, L, 0, P.xh)
    r = (R - L) * 0.5
    g.stroke((R, P.xh), ('l', R, P.desc + r * 0.92), ('v', R - r, P.desc + g.hy - P.ov * 0.5), ('h', L + pick(g, 2, 8), P.desc + r * 0.95), cut=(0, 0.5), hcut=(None, P.desc * 0.47))


@low('h', 0x68)
def _h(g):
    P = g.P
    W = g.W = w(g, pick(g, 452, 494))
    g.line((g.hx, 0), (g.hx, P.asc))
    arch(g, g.hx, W - g.hx, P.xh)


@low('dotlessi', 0x131)
def _dotlessi(g):
    if mono(g):
        return slab(g, 0, g.P.xh)
    g.W = 2 * g.hx
    g.line((g.hx, 0), (g.hx, g.P.xh))


@low('i', 0x69)
def _i(g):
    P = g.P
    if mono(g):
        slab(g, 0, P.xh)
        g.dot(g.W / 2, P.xh + 152)
        return
    g.W = 2 * g.hx
    g.line((g.hx, 0), (g.hx, P.xh))
    g.dot(g.hx, P.xh + 152)


@low('j', 0x6A, sb=(0.25, None))
def _j(g):
    P = g.P
    W = g.W = w(g, 200, 1)
    xs = W - g.hx
    r = xs - 2
    if g.nib.round:
        g.stroke((xs, P.xh), ('l', xs, P.desc + r), ('v', xs - r, P.desc + g.hy), cut=(0, 0.88))
    else:
        g.stroke((xs, P.xh), ('l', xs, P.desc + r * 0.9), ('v', xs - r * 0.93, P.desc + g.hy))
    g.dot(xs, P.xh + 152)


@low('k', 0x6B)
def _k(g):
    P = g.P
    W = g.W = w(g, 470)
    L = g.hx
    g.line((L, 0), (L, P.asc))
    hw = g.nib.slice_half(W - L, P.xh * 0.7)
    top = (W - hw - 6, P.xh)
    low_ = (L, P.xh * 0.30)
    g.diag(low_, top, clip=(L, None, None, P.xh))
    t = 0.40
    j = (low_[0] + (top[0] - low_[0]) * t, low_[1] + (top[1] - low_[1]) * t)
    g.diag(j, (W - hw, 0))


@low('l', 0x6C, sbf=(None, 0.36))
def _l(g):
    if mono(g):
        return slab(g, 0, g.P.asc)
    if not g.nib.round and g.P.l_foot:
        # a stem that turns right on the line and stops plumb: enough of a foot to tell it from a capital I at text sizes
        P = g.P
        reach = g.hx * P.l_foot
        g.W = g.hx + reach
        g.stroke((g.hx, P.asc), ('l', g.hx, P.xh * 0.21), ('v', g.hx + reach, g.hy - P.ov * 0.5))
        return
    g.W = 2 * g.hx
    g.line((g.hx, 0), (g.hx, g.P.asc))


@low('m', 0x6D)
def _m(g):
    P = g.P
    narrow(g)
    W = g.W = w(g, pick(g, 728, 782), 3)
    L, R = g.hx, W - g.hx
    g.line((L, 0), (L, P.xh))
    arch(g, L, W / 2, P.xh)
    arch(g, W / 2, R, P.xh)


@low('n', 0x6E)
def _n(g):
    P = g.P
    W = g.W = w(g, pick(g, 452, 494))
    g.line((g.hx, 0), (g.hx, P.xh))
    arch(g, g.hx, W - g.hx, P.xh)


@low('o', 0x6F)
def _o(g):
    g.W = w(g, 532)
    ring(g, 0, g.W, 0, g.P.xh)


@low('p', 0x70)
def _p(g):
    P = g.P
    W = g.W = w(g, pick(g, 486, 522))
    g.line((g.hx, P.desc), (g.hx, P.xh))
    bowl(g, g.hx, W - g.hx, 0, P.xh)


@low('q', 0x71)
def _q(g):
    P = g.P
    W = g.W = w(g, pick(g, 486, 522))
    g.line((W - g.hx, P.desc), (W - g.hx, P.xh))
    bowl(g, W - g.hx, g.hx, 0, P.xh)


@low('r', 0x72, sb=(None, 0.22), sbf=(None, 0.34))
def _r(g):
    P = g.P
    W = g.W = w(g, pick(g, 286, 318), 1)
    g.line((g.hx, 0), (g.hx, P.xh))
    g.stroke((g.hx, P.xh * pick(g, 0.46, 0.50)), ('v', W, P.xh + P.ov * 0.4 - g.hy), wfn=taper(g.P.join, 0.45))


def ess(g, W, top, x0=0.0, y0=0.0, t0=0.44, t1=0.56):
    """The S, in a box: two rounds and the spine between them, which swells a little as it crosses."""
    ov = g.P.ov
    L, R, B, T = x0 + g.hx, x0 + W - g.hx, y0 - ov + g.hy, y0 + top + ov - g.hy
    cx = x0 + W / 2
    yt, yb, d = y0 + top * 0.74, y0 + top * 0.264, top * 0.235
    e = W * 0.012
    g.stroke(
        (R - e, y0 + top * 0.68), ('v', cx, T), ('h', L + e, yt),
        ('c', L + e, yt - d, R, yb + d, R, yb),
        ('v', cx, B), ('h', L - e * 0.4, y0 + top * 0.315),
        cut=(t0, t1), hcut=(y0 + top * 0.70, y0 + top * 0.30), wfn=taper(bump=0.10),
    )


@low('s', 0x73)
def _s(g):
    g.W = w(g, pick(g, 452, 446))
    ess(g, g.W, g.P.xh)


@low('t', 0x74, sb=(0.45, 0.3), sbf=(0.5, 0.46))
def _t(g):
    P = g.P
    W = g.W = w(g, 300, 1)
    xs = W * 0.38
    r = W - xs
    if g.nib.round:
        g.stroke((xs, P.xh + 132), ('l', xs, r * 0.96), ('v', xs + r, g.hy - P.ov * 0.5), cut=(0, 0.9))
    else:
        g.stroke((xs, P.xh + 132), ('l', xs, r * 0.84), ('v', xs + r * 0.95, g.hy - P.ov * 0.5))
    g.line((0, P.xh - g.hy), (W * 0.97, P.xh - g.hy))


@low('u', 0x75)
def _u(g):
    P = g.P
    W = g.W = w(g, pick(g, 452, 494))
    L, R = g.hx, W - g.hx
    g.line((R, 0), (R, P.xh))
    g.stroke((L, P.xh), ('l', L, P.xh * 0.40), ('v', (L + R) / 2, -P.ov + g.hy), ('h', R, P.xh * pick(g, 0.50, 0.46)), wfn=taper(m1=g.P.join, len1=0.27))


@low('v', 0x76)
def _v(g):
    g.W = w(g, 470)
    vee(g, 0, g.W, g.P.xh, 0)


@low('w', 0x77)
def _w(g):
    P = g.P
    narrow(g)
    W = g.W = w(g, 716, 3)
    hw = g.nib.slice_half(W * 0.25, P.xh)
    e = hw * 0.12
    a, b, c = W * 0.265, W * 0.5, W * 0.735
    g.diag((hw, P.xh), (a - e, 0))
    g.diag((b - e, P.xh), (a + e, 0))
    g.diag((b + e, P.xh), (c - e, 0))
    g.diag((W - hw, P.xh), (c + e, 0))


@low('x', 0x78)
def _x(g):
    P = g.P
    W = g.W = w(g, 462)
    hw = g.nib.slice_half(W, P.xh)
    g.diag((hw, 0), (W - hw, P.xh))
    g.diag((hw, P.xh), (W - hw, 0))


@low('y', 0x79)
def _y(g):
    P = g.P
    W = g.W = w(g, 470)
    cx = W / 2
    hw = g.nib.slice_half(cx, P.xh)
    if g.nib.round:
        g.diag((hw, P.xh), (cx - hw * 0.1, 0))
        tail_x = cx + hw * 0.1 + (cx - (W - hw)) * (-P.desc) / P.xh
        g.diag((W - hw, P.xh), (tail_x, P.desc))
        return
    # the left arm stops on the right one; the right one runs on under the line and turns to end plumb
    g.diag((hw, P.xh), (cx, 0))
    dx, dy = cx - (W - hw), -P.xh
    d = math.hypot(dx, dy)
    ux, uy = dx / d, dy / d
    bottom = P.desc + g.hy
    qy = P.desc * 0.34
    q = (cx + ux * (qy / uy), qy)
    reach = (qy - bottom) / -uy
    end = (W * 0.10, bottom)
    g.stroke(
        (W - hw - ux * 60, P.xh - uy * 60), ('l', *q),
        ('c', q[0] + ux * reach * 0.72, q[1] + uy * reach * 0.72, end[0] + (q[0] - end[0]) * 0.50, bottom, *end),
        clip=(None, None, None, P.xh),
    )


@low('z', 0x7A)
def _z(g):
    P = g.P
    W = g.W = w(g, 436)
    hw = g.nib.slice_half(W, P.xh)
    g.line((0, P.xh - g.hy), (W, P.xh - g.hy))
    g.line((0, g.hy), (W, g.hy))
    e = pick(g, 2 * g.hy, 0)
    g.diag((hw, e), (W - hw, P.xh - e), clip=(0, 0, W, P.xh))


# ───────── capitals ─────────

@cap('A', 0x41)
def _A(g):
    P = g.P
    W = g.W = w(g, 664)
    hw = vee(g, 0, W, 0, P.cap, flat=0.2)
    y = P.cap * 0.27
    inset = (W / 2 - hw) * y / P.cap
    g.line((hw + inset, y), (W - hw - inset, y))


@cap('B', 0x42)
def _B(g):
    P = g.P
    W = g.W = w(g, 592)
    L, T, B = g.hx, P.cap - g.hy, g.hy
    ym = P.cap * 0.525
    g.line((L, 0), (L, P.cap))
    r1, r2 = W * 0.93 - g.hx, W - g.hx
    g.stroke((L, T), ('l', r1 - (T - ym) / 2, T), ('h', r1, (T + ym) / 2), ('v', r1 - (T - ym) / 2, ym), ('l', L, ym))
    g.stroke((L, ym), ('l', r2 - (ym - B) / 2, ym), ('h', r2, (ym + B) / 2), ('v', r2 - (ym - B) / 2, B), ('l', L, B))


@cap('C', 0x43)
def _C(g):
    g.W = w(g, pick(g, 668, 660))
    arc_c(g, 0, g.W + pick(g, 0, 6), 0, g.P.cap, 0.40, 0.60, hi=0.70, lo=0.30)


@cap('D', 0x44)
def _D(g):
    P = g.P
    W = g.W = w(g, 656)
    L, R, T, B = g.hx, W - g.hx, P.cap - g.hy, g.hy
    g.line((L, 0), (L, P.cap))
    xk = L + (R - L) * 0.36
    g.stroke((L, T), ('l', xk, T), ('h', R, P.cap / 2), ('v', xk, B), ('l', L, B))


@cap('E', 0x45)
def _E(g):
    P = g.P
    W = g.W = w(g, 536, 1)
    L, T, B = g.hx, P.cap - g.hy, g.hy
    g.line((L, 0), (L, P.cap))
    g.line((L, T), (W, T))
    g.line((L, P.cap * 0.515), (W * 0.93, P.cap * 0.515))
    g.line((L, B), (W, B))


@cap('F', 0x46)
def _F(g):
    P = g.P
    W = g.W = w(g, 512, 1)
    L, T = g.hx, P.cap - g.hy
    g.line((L, 0), (L, P.cap))
    g.line((L, T), (W, T))
    g.line((L, P.cap * 0.50), (W * 0.92, P.cap * 0.50))


@cap('G', 0x47)
def _G(g):
    P = g.P
    W = g.W = w(g, 694)
    ov = P.ov
    L, R, B, T = g.hx, W - g.hx, -ov + g.hy, P.cap + ov - g.hy
    cx, my = W / 2, P.cap / 2
    yb = P.cap * 0.46
    g.stroke((R, my), ('v', cx, T), ('h', L, my), ('v', cx, B), ('h', R, P.cap * 0.30), ('l', R, yb), cut=(0.40, None), hcut=(P.cap * 0.705, None), caps='bs')
    g.line((W * 0.54, yb), (R, yb))


@cap('H', 0x48)
def _H(g):
    P = g.P
    W = g.W = w(g, 648)
    g.line((g.hx, 0), (g.hx, P.cap))
    g.line((W - g.hx, 0), (W - g.hx, P.cap))
    g.line((g.hx, P.cap * 0.515), (W - g.hx, P.cap * 0.515))


@cap('I', 0x49)
def _I(g):
    if mono(g):
        half = g.P.mono_w * 0.36
        slab(g, 0, g.P.cap, flag=False)
        g.line((0, g.P.cap - g.hy), (2 * half, g.P.cap - g.hy))
        return
    g.W = 2 * g.hx
    g.line((g.hx, 0), (g.hx, g.P.cap))


@cap('J', 0x4A)
def _J(g):
    P = g.P
    W = g.W = w(g, 456)
    L, R = g.hx, W - g.hx
    r = (R - L) / 2
    g.stroke((R, P.cap), ('l', R, r * 1.05), ('v', R - r, -P.ov + g.hy), ('h', L, r * 1.1), cut=(0, 0.52), hcut=(None, P.cap * 0.25))


@cap('K', 0x4B)
def _K(g):
    P = g.P
    W = g.W = w(g, 624)
    L = g.hx
    g.line((L, 0), (L, P.cap))
    hw = g.nib.slice_half(W - L, P.cap * 0.7)
    top = (W - hw - 14, P.cap)
    low_ = (L, P.cap * 0.27)
    g.diag(low_, top, clip=(L, None, None, P.cap))
    t = 0.37
    j = (low_[0] + (top[0] - low_[0]) * t, low_[1] + (top[1] - low_[1]) * t)
    g.diag(j, (W - hw, 0))


@cap('L', 0x4C)
def _L(g):
    P = g.P
    W = g.W = w(g, 500, 1)
    g.line((g.hx, 0), (g.hx, P.cap))
    g.line((g.hx, g.hy), (W, g.hy))


@cap('M', 0x4D)
def _M(g):
    P = g.P
    narrow(g)
    W = g.W = w(g, 806, 3)
    L, R = g.hx, W - g.hx
    g.line((L, 0), (L, P.cap))
    g.line((R, 0), (R, P.cap))
    hw = g.nib.slice_half(W / 2 - L, P.cap)
    e = hw * 0.1
    g.diag((L - g.hx + hw, P.cap), (W / 2 - e, 0), clip=(0, 0, W, P.cap))
    g.diag((R + g.hx - hw, P.cap), (W / 2 + e, 0), clip=(0, 0, W, P.cap))


@cap('N', 0x4E)
def _N(g):
    P = g.P
    W = g.W = w(g, 664)
    L, R = g.hx, W - g.hx
    g.line((L, 0), (L, P.cap))
    g.line((R, 0), (R, P.cap))
    hw = g.nib.slice_half(W, P.cap)
    g.diag((hw, P.cap), (W - hw, 0), clip=(0, 0, W, P.cap))


@cap('O', 0x4F)
def _O(g):
    g.W = w(g, 728)
    ring(g, 0, g.W, 0, g.P.cap)


@cap('P', 0x50)
def _P(g):
    P = g.P
    W = g.W = w(g, 572)
    L, R, T = g.hx, W - g.hx, P.cap - g.hy
    ym = P.cap * 0.44
    g.line((L, 0), (L, P.cap))
    g.stroke((L, T), ('l', R - (T - ym) / 2, T), ('h', R, (T + ym) / 2), ('v', R - (T - ym) / 2, ym), ('l', L, ym))


@cap('Q', 0x51)
def _Q(g):
    P = g.P
    W = g.W = w(g, 728)
    ring(g, 0, W, 0, P.cap)
    if g.nib.round:
        g.diag((W * 0.56, P.cap * 0.20), (W * 0.82, -P.cap * 0.045), clip=(None, -P.cap * 0.045, None, P.cap * 0.22))
    else:   # the tail is cut square to itself at both ends
        g.line((W * 0.56, P.cap * 0.21), (W * 0.84, -P.cap * 0.05))


@cap('R', 0x52)
def _R(g):
    P = g.P
    W = g.W = w(g, 604)
    L, R, T = g.hx, W * 0.96 - g.hx, P.cap - g.hy
    ym = P.cap * 0.46
    g.line((L, 0), (L, P.cap))
    g.stroke((L, T), ('l', R - (T - ym) / 2, T), ('h', R, (T + ym) / 2), ('v', R - (T - ym) / 2, ym), ('l', L, ym))
    hw = g.nib.slice_half(W * 0.3, ym)
    g.diag((W * 0.52, ym), (W - hw, 0), clip=(None, 0, None, ym))


@cap('S', 0x53)
def _S(g):
    g.W = w(g, 596)
    ess(g, g.W, g.P.cap, t0=0.42, t1=0.58)


@cap('T', 0x54)
def _T(g):
    P = g.P
    W = g.W = w(g, 580, 1)
    g.line((W / 2, 0), (W / 2, P.cap))
    g.line((0, P.cap - g.hy), (W, P.cap - g.hy))


@cap('U', 0x55)
def _U(g):
    P = g.P
    W = g.W = w(g, 644)
    L, R = g.hx, W - g.hx
    g.stroke((L, P.cap), ('l', L, P.cap * 0.36), ('v', W / 2, -P.ov + g.hy), ('h', R, P.cap * 0.36), ('l', R, P.cap))


@cap('V', 0x56)
def _V(g):
    g.W = w(g, 640)
    vee(g, 0, g.W, g.P.cap, 0, flat=0.2)


@cap('W', 0x57)
def _W(g):
    P = g.P
    narrow(g)
    W = g.W = w(g, 936, 3)
    hw = g.nib.slice_half(W * 0.25, P.cap)
    e = hw * 0.16
    a, b, c = W * 0.27, W * 0.5, W * 0.73
    g.diag((hw, P.cap), (a - e, 0))
    g.diag((b - e, P.cap), (a + e, 0))
    g.diag((b + e, P.cap), (c - e, 0))
    g.diag((W - hw, P.cap), (c + e, 0))


@cap('X', 0x58)
def _X(g):
    P = g.P
    W = g.W = w(g, 630)
    hw = g.nib.slice_half(W, P.cap)
    g.diag((hw + 6, 0), (W - hw - 6, P.cap))
    g.diag((hw + 6, P.cap), (W - hw - 6, 0))


@cap('Y', 0x59)
def _Y(g):
    P = g.P
    W = g.W = w(g, 620)
    ym = P.cap * 0.40
    vee(g, 0, W, P.cap, ym, flat=0.0, stem=g.hx)
    g.line((W / 2, 0), (W / 2, ym + 20))


@cap('Z', 0x5A)
def _Z(g):
    P = g.P
    W = g.W = w(g, 590)
    hw = g.nib.slice_half(W, P.cap)
    g.line((W * 0.03, P.cap - g.hy), (W * 0.985, P.cap - g.hy))
    g.line((0, g.hy), (W, g.hy))
    e = pick(g, 2 * g.hy, 0)
    g.diag((hw, e), (W * 0.985 - hw, P.cap - e), clip=(0, 0, W, P.cap))


# ───────── figures, one width ─────────

def fig_adv(P):
    return round(P.figw * P.wd + (P.wx - P.wx0) * 0.5)


def fig(name, cp):
    return glyph(name, cp, nib='fig', zone='cap', adv=fig_adv)


def fw(g):
    return (g.P.figw - 90) * g.P.wd + (g.P.wx - g.P.wx0) * 0.5


@fig('zero', 0x30)
def _zero(g):
    g.W = fw(g)
    ring(g, 0, g.W, 0, g.P.cap)
    if mono(g):   # a zero that is never an O: the pixel face's pip
        g.oval(g.W / 2, g.P.cap / 2, g.P.dot * 0.5, g.P.dot * 0.72)


@glyph('one', 0x31, nib='fig', zone='cap', sb=(0.55, 0.95))
def _one(g):
    P = g.P
    W = g.W = fw(g) * 0.62
    xs = W - g.hx
    g.line((xs, 0), (xs, P.cap))
    f = W - 2 * g.hx
    if mono(g):
        g.line((xs - f * 0.9, g.hy), (xs + f * 0.75, g.hy))
    if g.nib.round:
        g.line((xs - f, P.cap - 0.62 * f - g.hy), (xs, P.cap - g.hy), caps='bs')
    else:
        g.stroke((xs - f, P.cap - 0.62 * f - 16), ('l', xs + 60, P.cap + 0.62 * 60 - 16), clip=(None, None, xs + g.hx, P.cap))


@glyph('one.tf', nib='fig', zone='cap', adv=fig_adv, only=('ndg-sans',))
def _one_tf(g):
    _one(g)


@fig('two', 0x32)
def _two(g):
    P = g.P
    W = g.W = fw(g)
    L, R, T, B = g.hx, W - g.hx, P.cap + P.ov - g.hy, g.hy
    g.stroke(
        (L + 4, P.cap * 0.70), ('v', W / 2, T), ('h', R - 4, P.cap * 0.715),
        ('c', R - 4, P.cap * 0.50, W * 0.36, P.cap * 0.30, *((L, B) if g.nib.round else (g.hx * 0.7, -10))),
        cut=(0.42, None), hcut=(P.cap * 0.71, None), clip=(0, 0, None, None), caps='bs',
    )
    g.line((0, B), (W, B))


@fig('three', 0x33)
def _three(g):
    P = g.P
    W = g.W = fw(g)
    ov = P.ov
    L, R, T, B = g.hx, W - g.hx, P.cap + ov - g.hy, -ov + g.hy
    ym, xm = P.cap * 0.53, W * 0.44
    r1 = R - W * 0.04
    g.stroke((L + 6, P.cap * 0.72), ('v', W / 2, T), ('h', r1, (T + ym) / 2), ('v', xm, ym), cut=(0.42, None), hcut=(P.cap * 0.735, None))
    g.stroke((xm, ym), ('h', R, (ym + B) / 2), ('v', W / 2, B), ('h', L, P.cap * 0.28), cut=(0, 0.58), hcut=(None, P.cap * 0.27))


@fig('four', 0x34)
def _four(g):
    P = g.P
    W = g.W = fw(g) * 1.04
    xs = W * 0.74
    yb = P.cap * 0.235
    g.line((xs, 0), (xs, P.cap))
    g.line((0, yb), (W, yb))
    hw = g.nib.slice_half(xs, P.cap - yb)
    g.diag((hw, yb + pick(g, g.hy, 0)), (xs + g.hx - hw, P.cap), clip=(0, yb, xs + g.hx, P.cap))


@fig('five', 0x35)
def _five(g):
    P = g.P
    W = g.W = fw(g)
    ov = P.ov
    L, R, T, B = g.hx, W - g.hx, P.cap - g.hy, -ov + g.hy
    xt = W * 0.13 + g.hx
    g.line((xt, T), (W * 0.93, T))
    g.line((xt, P.cap), (xt - W * 0.045, P.cap * 0.47))
    tb = P.cap * 0.625 - g.hy
    g.stroke((xt - W * 0.045, P.cap * pick(g, 0.49, 0.44)), ('v', W * 0.5, tb), ('h', R, (tb + B) / 2), ('v', W / 2, B), ('h', L, P.cap * 0.27), cut=(0, 0.56), hcut=(None, P.cap * 0.26), wfn=taper(0.6, 0.12))


@fig('six', 0x36)
def _six(g):
    P = g.P
    W = g.W = fw(g)
    _six_into(g, W)


def _six_into(g, W):
    P = g.P
    ov = P.ov
    L, R, T = g.hx, W - g.hx, P.cap + ov - g.hy
    top = P.cap * 0.63
    ring(g, 0, W, 0, top)
    g.stroke((R - 4, P.cap * 0.66), ('v', W / 2 + 6, T), ('h', L, P.cap * 0.50), ('l', L, top * 0.5), cut=(0.50, None), hcut=(P.cap * 0.725, None))


@fig('seven', 0x37)
def _seven(g):
    P = g.P
    W = g.W = fw(g)
    g.line((0, P.cap - g.hy), (W, P.cap - g.hy))
    hw = g.nib.slice_half(W * 0.6, P.cap)
    g.diag((W * 0.30, 0), (W - hw, P.cap - pick(g, 2 * g.hy, 0)), clip=(None, 0, W, P.cap))


@fig('eight', 0x38)
def _eight(g):
    P = g.P
    W = g.W = fw(g)
    ym = P.cap * 0.535
    ring(g, W * 0.045, W * 0.955, ym - g.hy, P.cap)
    ring(g, 0, W, 0, ym + g.hy)


@fig('nine', 0x39)
def _nine(g):
    P = g.P
    W = g.W = fw(g)
    s = sub(g)
    _six_into(s, W)
    g.place(s, dx=W, dy=P.cap, scale=-1)


# ───────── punctuation ─────────

def mark(name, *cps, sb=(0.7, 0.7), sbf=None, nib='lc', zone='x', zonef=None, adv=None, kern=False):
    return glyph(name, *cps, nib=nib, zone=zone, zonef=zonef, sb=sb, sbf=sbf, adv=adv, kern=kern)


def comma_into(g, x=0.0, y=0.0):
    r = g.P.dot / 2
    if g.nib.round:
        # one stroke: it starts as the dot and thins away down and to the left
        nib = g.nib.scaled(r / g.nib.a)
        g.stroke((x + r, y + r), ('c', x + 2.0 * r, y + 0.1 * r, x + 1.6 * r, y - 1.2 * r, x + 0.45 * r, y - 1.85 * r), nib=nib, caps='ss', wfn=taper(m1=0.3, len1=0.85))
        return
    g.dot(x + r, y + r)
    g.fill([(x + 2 * r, y + r), (x + 2 * r, y - 0.15 * r), (x + 0.95 * r, y - 1.75 * r), (x + 0.2 * r, y - 1.75 * r), (x + 1.05 * r, y + 0.1 * r), (x + r, y + r)])


@mark('period', 0x2E, kern=True)
def _period(g):
    g.W = g.P.dot
    g.dot(g.W / 2, g.W / 2)


@mark('comma', 0x2C, kern=True)
def _comma(g):
    g.W = g.P.dot
    comma_into(g)


@mark('colon', 0x3A, kern=True)
def _colon(g):
    g.W = g.P.dot
    g.dot(g.W / 2, g.W / 2)
    g.dot(g.W / 2, g.P.xh - g.W / 2)


@mark('semicolon', 0x3B, kern=True)
def _semicolon(g):
    g.W = g.P.dot
    comma_into(g)
    g.dot(g.W / 2, g.P.xh - g.W / 2)


@mark('exclam', 0x21, sb=(0.9, 0.9))
def _exclam(g):
    P = g.P
    g.W = P.dot
    g.line((g.W / 2, P.cap * 0.27), (g.W / 2, P.cap), wfn=taper(m0=0.72, len0=0.9) if g.nib.round else None)
    g.dot(g.W / 2, g.W / 2)


@mark('exclamdown', 0xA1, sb=(0.9, 0.9))
def _exclamdown(g):
    P = g.P
    g.W = P.dot
    g.line((g.W / 2, P.xh - P.cap), (g.W / 2, P.xh - P.cap * 0.27))
    g.dot(g.W / 2, P.xh - g.W / 2)


def question_into(g, W):
    P = g.P
    L, R, T = g.hx, W - g.hx, P.cap + P.ov - g.hy
    cx = W * 0.5
    ya = P.cap * 0.735
    g.stroke((L, P.cap * 0.70), ('v', cx, T), ('h', R, ya), ('c', R, ya - P.cap * 0.19, cx, P.cap * 0.53, cx, P.cap * 0.38), ('l', cx, P.cap * 0.27), cut=(0.42, None), hcut=(P.cap * 0.715, None))
    g.dot(cx, P.dot / 2)


@mark('question', 0x3F, sb=(0.6, 0.6), zonef='cap', sbf=(0.55, 0.55))
def _question(g):
    g.W = w(g, 420)
    question_into(g, g.W)


@mark('questiondown', 0xBF, sb=(0.6, 0.6), zonef='desc', sbf=(0.55, 0.55))
def _questiondown(g):
    g.W = w(g, 420)
    s = sub(g)
    question_into(s, g.W)
    g.place(s, dx=g.W, dy=g.P.xh, scale=-1)


@mark('quotesingle', 0x27, zone='cap', sb=(0.6, 0.6))
def _quotesingle(g):
    P = g.P
    g.W = 2 * g.hx
    g.line((g.hx, P.cap * 0.66), (g.hx, P.cap), wfn=taper(0.8, 0.9))


@mark('quotedbl', 0x22, zone='cap', sb=(0.6, 0.6))
def _quotedbl(g):
    P = g.P
    gap = P.dot * 1.55
    g.W = 2 * g.hx + gap
    for x in (g.hx, g.hx + gap):
        g.line((x, P.cap * 0.66), (x, P.cap), wfn=taper(0.8, 0.9))


def raised(g, count, turned):
    """Commas hung at the capitals' height: the typographic quotes."""
    P = g.P
    r = P.dot / 2
    step = P.dot * 1.5
    g.W = P.dot + step * (count - 1)
    for i in range(count):
        s = sub(g)
        comma_into(s)
        if turned:
            g.place(s, dx=P.dot + i * step, dy=P.cap - 1.75 * r, scale=-1)
        else:
            g.place(s, dx=i * step, dy=P.cap - 2 * r)


@mark('quoteleft', 0x2018, zone='cap', sb=(0.5, 0.5), kern=True)
def _quoteleft(g):
    raised(g, 1, True)


@mark('quoteright', 0x2019, zone='cap', sb=(0.5, 0.5), kern=True)
def _quoteright(g):
    raised(g, 1, False)


@mark('quotedblleft', 0x201C, zone='cap', sb=(0.5, 0.5), kern=True)
def _quotedblleft(g):
    raised(g, 2, True)


@mark('quotedblright', 0x201D, zone='cap', sb=(0.5, 0.5), kern=True)
def _quotedblright(g):
    raised(g, 2, False)


@mark('quotesinglbase', 0x201A)
def _quotesinglbase(g):
    g.W = g.P.dot
    comma_into(g)


@mark('quotedblbase', 0x201E)
def _quotedblbase(g):
    g.W = g.P.dot * 2.5
    comma_into(g)
    comma_into(g, x=g.P.dot * 1.5)


@mark('minute', 0x2032, zone='cap', sb=(0.5, 0.5))
def _minute(g):
    P = g.P
    g.W = 110
    g.diag((g.hx, P.cap * 0.66), (g.W - g.hx, P.cap))


@mark('second', 0x2033, zone='cap', sb=(0.5, 0.5))
def _second(g):
    P = g.P
    g.W = 110 + P.dot * 1.5
    for dx in (0, P.dot * 1.5):
        g.diag((dx + g.hx, P.cap * 0.66), (dx + 110 - g.hx, P.cap))


def dash(name, cps, length, sb=(0.55, 0.55), kern=False):
    @mark(name, *cps, sb=sb, kern=kern)
    def _d(g):
        g.W = length * g.P.wd
        g.line((0, g.P.mid), (g.W, g.P.mid))
    return _d


dash('hyphen', (0x2D, 0x2010), 268, kern=True)
dash('endash', (0x2013,), 480, kern=True)
dash('emdash', (0x2014,), 880, kern=True)


@mark('minus', 0x2212, zone='cap', adv=lambda P: fig_adv(P))
def _minus(g):
    g.W = 430
    g.line((0, g.P.cap * 0.5), (g.W, g.P.cap * 0.5))


@mark('underscore', 0x5F, sb=(0, 0))
def _underscore(g):
    g.W = 520
    g.line((0, -110), (g.W, -110))


@mark('ellipsis', 0x2026)
def _ellipsis(g):
    d = g.P.dot
    step = d + 150
    g.W = d + 2 * step
    for i in range(3):
        g.dot(d / 2 + i * step, d / 2)


@mark('periodcentered', 0xB7, sb=(1.0, 1.0))
def _periodcentered(g):
    g.W = g.P.dot
    g.dot(g.W / 2, g.P.mid)


@mark('bullet', 0x2022, sb=(0.8, 0.8))
def _bullet(g):
    r = g.P.dot * 0.95
    g.W = 2 * r
    g.oval(r, g.P.mid, r, r)


@mark('slash', 0x2F, zone='cap', sb=(0.15, 0.15))
def _slash(g):
    P = g.P
    g.W = 340
    hw = g.nib.slice_half(g.W, P.asc - P.desc * 0.6)
    g.diag((hw, P.desc * 0.6), (g.W - hw, P.asc))


@mark('backslash', 0x5C, zone='cap', sb=(0.15, 0.15))
def _backslash(g):
    P = g.P
    g.W = 340
    hw = g.nib.slice_half(g.W, P.asc - P.desc * 0.6)
    g.diag((hw, P.asc), (g.W - hw, P.desc * 0.6))


@mark('bar', 0x7C, zone='cap', sb=(1.1, 1.1))
def _bar(g):
    g.W = 2 * g.hx
    g.line((g.hx, g.P.desc), (g.hx, g.P.asc + 20))


def paren_into(g, W):
    P = g.P
    top, bot = P.asc + 24, P.desc - 4
    h = top - bot
    g.stroke((W - g.hx, top), ('c', g.hx - W * 0.28, top - h * 0.30, g.hx - W * 0.28, bot + h * 0.30, W - g.hx, bot))


@mark('parenleft', 0x28, zone='cap', sb=(0.75, 0.3))
def _parenleft(g):
    g.W = 232
    paren_into(g, g.W)


@mark('parenright', 0x29, zone='cap', sb=(0.3, 0.75))
def _parenright(g):
    g.W = 232
    s = sub(g)
    paren_into(s, g.W)
    g.place(s, dx=g.W, dy=g.P.asc + 24 + g.P.desc - 4, scale=-1)


@mark('bracketleft', 0x5B, zone='cap', sb=(1.0, 0.3))
def _bracketleft(g):
    P = g.P
    g.W = 216
    top, bot = P.asc + 20, P.desc
    g.line((g.hx, bot), (g.hx, top))
    g.line((g.hx, top - g.hy), (g.W, top - g.hy))
    g.line((g.hx, bot + g.hy), (g.W, bot + g.hy))


@mark('bracketright', 0x5D, zone='cap', sb=(0.3, 1.0))
def _bracketright(g):
    P = g.P
    g.W = 216
    top, bot = P.asc + 20, P.desc
    g.line((g.W - g.hx, bot), (g.W - g.hx, top))
    g.line((0, top - g.hy), (g.W - g.hx, top - g.hy))
    g.line((0, bot + g.hy), (g.W - g.hx, bot + g.hy))


def brace_into(g, W):
    P = g.P
    top, bot = P.asc + 20 - g.hy, P.desc + g.hy
    my = (top + bot) / 2
    cx = W * 0.56
    r = W - g.hx - cx
    g.stroke((W, top), ('l', cx + r, top), ('h', cx, top - r), ('l', cx, my + r), ('v', g.hx, my))
    g.stroke((g.hx, my), ('h', cx, my - r), ('l', cx, bot + r), ('v', cx + r, bot), ('l', W, bot))


@mark('braceleft', 0x7B, zone='cap', sb=(0.5, 0.3))
def _braceleft(g):
    g.W = 280
    brace_into(g, g.W)


@mark('braceright', 0x7D, zone='cap', sb=(0.3, 0.5))
def _braceright(g):
    g.W = 280
    s = sub(g)
    brace_into(s, g.W)
    g.place(s, dx=g.W, dy=g.P.asc + 20 + g.P.desc, scale=-1)


def chevron(g, x0, x1, my, half, left):
    a, b = (x1, x0) if left else (x0, x1)
    g.line((a, my + half), (b, my), caps='bs')
    g.line((a, my - half), (b, my), caps='bs')


def sign(name, cp, **kw):
    """A sign of arithmetic: as wide as a figure, on the middle of the capitals."""
    return glyph(name, cp, nib='lc', zone='cap', adv=kw.pop('adv', fig_adv), sb=None, **kw)


@sign('less', 0x3C)
def _less(g):
    g.W = 420
    chevron(g, g.hx, g.W - g.hx, g.P.cap * 0.5, 190, True)


@sign('greater', 0x3E)
def _greater(g):
    g.W = 420
    chevron(g, g.hx, g.W - g.hx, g.P.cap * 0.5, 190, False)


@mark('guilsinglleft', 0x2039, sb=(0.7, 0.7))
def _guilsinglleft(g):
    g.W = 200
    chevron(g, g.hx, g.W - g.hx, g.P.mid, 160, True)


@mark('guilsinglright', 0x203A, sb=(0.7, 0.7))
def _guilsinglright(g):
    g.W = 200
    chevron(g, g.hx, g.W - g.hx, g.P.mid, 160, False)


@mark('guillemotleft', 0xAB, sb=(0.7, 0.7))
def _guillemotleft(g):
    g.W = 400
    for dx in (0, 200):
        chevron(g, dx + g.hx, dx + 200 - g.hx, g.P.mid, 160, True)


@mark('guillemotright', 0xBB, sb=(0.7, 0.7))
def _guillemotright(g):
    g.W = 400
    for dx in (0, 200):
        chevron(g, dx + g.hx, dx + 200 - g.hx, g.P.mid, 160, False)


@sign('equal', 0x3D)
def _equal(g):
    g.W = 430
    my = g.P.cap * 0.5
    g.line((0, my + 85), (g.W, my + 85))
    g.line((0, my - 85), (g.W, my - 85))


@sign('plus', 0x2B)
def _plus(g):
    g.W = 430
    my = g.P.cap * 0.5
    g.line((0, my), (g.W, my))
    g.line((g.W / 2, my - 215), (g.W / 2, my + 215))


@sign('multiply', 0xD7)
def _multiply(g):
    g.W = 360
    my = g.P.cap * 0.5
    g.line((g.hx, my - 180 + g.hx), (g.W - g.hx, my + 180 - g.hx), caps='ss')
    g.line((g.hx, my + 180 - g.hx), (g.W - g.hx, my - 180 + g.hx), caps='ss')


@sign('divide', 0xF7)
def _divide(g):
    g.W = 430
    my = g.P.cap * 0.5
    g.line((0, my), (g.W, my))
    g.dot(g.W / 2, my + 165, g.P.dot * 0.46)
    g.dot(g.W / 2, my - 165, g.P.dot * 0.46)


@sign('plusminus', 0xB1)
def _plusminus(g):
    g.W = 430
    my = g.P.cap * 0.56
    g.line((0, my), (g.W, my))
    g.line((g.W / 2, my - 190), (g.W / 2, my + 190))
    g.line((0, g.hy), (g.W, g.hy))


@sign('notequal', 0x2260)
def _notequal(g):
    g.W = 430
    my = g.P.cap * 0.5
    g.line((0, my + 85), (g.W, my + 85))
    g.line((0, my - 85), (g.W, my - 85))
    g.diag((g.W * 0.30, my - 230), (g.W * 0.70, my + 230))


@sign('lessequal', 0x2264)
def _lessequal(g):
    g.W = 420
    chevron(g, g.hx, g.W - g.hx, g.P.cap * 0.58, 170, True)
    g.line((0, g.P.cap * 0.14), (g.W, g.P.cap * 0.14))


@sign('greaterequal', 0x2265)
def _greaterequal(g):
    g.W = 420
    chevron(g, g.hx, g.W - g.hx, g.P.cap * 0.58, 170, False)
    g.line((0, g.P.cap * 0.14), (g.W, g.P.cap * 0.14))


def wave(g, x0, x1, my, a):
    wd = x1 - x0
    cx = (x0 + x1) / 2
    g.stroke((x0, my - a * 0.55), ('c', x0 + wd * 0.13, my + a * 1.7, cx - wd * 0.13, my + a * 1.25, cx, my), ('c', cx + wd * 0.13, my - a * 1.25, x1 - wd * 0.13, my - a * 1.7, x1, my + a * 0.55))


@sign('asciitilde', 0x7E)
def _asciitilde(g):
    g.W = 440
    wave(g, g.hx, g.W - g.hx, g.P.cap * 0.5, 62)


@sign('approxequal', 0x2248)
def _approxequal(g):
    g.W = 440
    wave(g, g.hx, g.W - g.hx, g.P.cap * 0.5 + 95, 55)
    wave(g, g.hx, g.W - g.hx, g.P.cap * 0.5 - 95, 55)


@mark('infinity', 0x221E, zone='cap', sb=(0.6, 0.6))
def _infinity(g):
    g.W = 760
    my = g.P.cap * 0.5
    mid = g.W / 2
    ring(g, 0, mid + g.hx, my - 185, my + 185, ov=0)
    ring(g, mid - g.hx, g.W, my - 185, my + 185, ov=0)


@mark('asterisk', 0x2A, zone='cap', sb=(0.5, 0.5))
def _asterisk(g):
    P = g.P
    r = 142
    g.W = 2 * r * 0.87
    cx, cy = g.W / 2, P.cap - r
    nib = P.nibs['thin'].scaled(1.2)
    for a in (90, 30, 150):
        dx, dy = r * math.cos(math.radians(a)), r * math.sin(math.radians(a))
        g.line((cx - dx, cy - dy), (cx + dx, cy + dy), nib=nib)


@mark('percent', 0x25, zone='cap', sb=(0.5, 0.5))
def _percent(g):
    P = g.P
    W = g.W = 770
    small = sub(g, P.nibs['thin'].scaled(1.18))
    ring(small, 0, 300, P.cap * 0.47, P.cap, ov=0)
    ring(small, W - 300, W, 0, P.cap * 0.53, ov=0)
    g.place(small)
    g.diag((W * 0.24, 0), (W * 0.76, P.cap), nib=P.nibs['thin'].scaled(1.18))


@mark('numbersign', 0x23, zone='cap', adv=lambda P: fig_adv(P) + 40)
def _numbersign(g):
    P = g.P
    g.W = 560
    for x in (g.W * 0.30, g.W * 0.66):
        g.diag((x, 0), (x + 70, P.cap))
    for y in (P.cap * 0.30, P.cap * 0.68):
        g.line((0, y), (g.W, y))


@mark('asciicircum', 0x5E, zone='cap', sb=(0.5, 0.5))
def _asciicircum(g):
    g.W = 400
    vee(g, 0, g.W, g.P.cap * 0.50, g.P.cap, flat=0.2)


@mark('ampersand', 0x26, zone='cap', sb=(0.55, 0.3), kern=True)
def _ampersand(g):
    P = g.P
    W = g.W = w(g, 650)
    cp = P.cap
    L, T, B = g.hx, cp + P.ov - g.hy, -P.ov + g.hy
    p1 = (W * 0.30, cp * 0.60)
    d = math.hypot(-0.63 * W, 0.60 * cp)
    ux, uy = -0.63 * W / d, 0.60 * cp / d
    g.stroke(
        (W * 0.96, -cp * 0.03), ('l', *p1),
        ('c', p1[0] + ux * cp * 0.12, p1[1] + uy * cp * 0.12, W * 0.27, T, W * 0.44, T),
        ('h', W * 0.61, cp * 0.80),
        ('c', W * 0.61, cp * 0.60, L, cp * 0.50, L, cp * 0.235),
        ('v', W * 0.40, B),
        ('c', W * 0.64, B, W * 0.86, cp * 0.14, W * 0.89, cp * 0.42),
        clip=(None, 0, None, None),
    )


@mark('at', 0x40, zone='cap', sb=(0.5, 0.5), nib='thin')
def _at(g):
    P = g.P
    if not g.nib.round:
        g.nib = g.nib.scaled(1.2)
    W = g.W = pick(g, 850, 880)
    top, bot = P.cap * 0.99, -150
    L, R, T, B = g.hx, W - g.hx, top - g.hy, bot + g.hy
    cx, my = W / 2, (top + bot) / 2
    xs = W * 0.66
    il, it, ib = W * 0.27, my + 150, my - 170
    rr = (R - xs) * 0.55
    g.stroke(
        (cx + W * 0.24, B), ('l', cx, B), ('h', L, my), ('v', cx, T), ('h', R, my + 10),
        ('v', xs + rr, ib + g.hy), ('h', xs, ib + g.hy + rr * 0.9), ('l', xs, it),
    )
    ring(g, il, xs + g.hx, ib, it, ov=0)


# ───────── money and marks of the trade ─────────

@fig('dollar', 0x24)
def _dollar(g):
    P = g.P
    W = g.W = fw(g)
    ess(g, W, P.cap, t0=0.42, t1=0.58)
    g.line((W / 2, P.cap - 30), (W / 2, P.cap + 84))
    g.line((W / 2, -84), (W / 2, 30))


@fig('cent', 0xA2)
def _cent(g):
    P = g.P
    W = g.W = fw(g) * 0.92
    arc_c(g, 0, W + 4, 0, P.xh)
    g.line((W * 0.52, P.xh - 30), (W * 0.52, P.xh + 86))
    g.line((W * 0.52, -86), (W * 0.52, 30))


@fig('euro', 0x20AC)
def _euro(g):
    P = g.P
    W = g.W = fw(g) * 1.06
    arc_c(g, W * 0.12, W + 8, 0, P.cap, 0.44, 0.56)
    for y in (P.cap * 0.59, P.cap * 0.41):
        g.line((0, y), (W * 0.70, y), nib=g.nib.scaled(0.86))


@fig('sterling', 0xA3)
def _sterling(g):
    P = g.P
    W = g.W = fw(g) * 1.02
    xs = W * 0.36
    r = W * 0.60 - g.hx
    g.stroke((xs + r, P.cap * 0.74), ('v', xs + r * 0.46, P.cap + P.ov - g.hy), ('h', xs, P.cap * 0.72), ('l', xs, g.hy), cut=(0.35, None), hcut=(P.cap * 0.745, None))
    g.line((0, g.hy), (W, g.hy))
    g.line((W * 0.06, P.cap * 0.42), (W * 0.76, P.cap * 0.42), nib=g.nib.scaled(0.9))


@fig('yen', 0xA5)
def _yen(g):
    P = g.P
    W = g.W = fw(g) * 1.08
    ym = P.cap * 0.42
    vee(g, 0, W, P.cap, ym, flat=0.0, stem=g.hx)
    g.line((W / 2, 0), (W / 2, ym + 20))
    for y in (ym, ym - 130):
        g.line((W * 0.12, y), (W * 0.88, y), nib=g.nib.scaled(0.86))


def encircled(g, letter_fn, scale, nudge=0.0):
    P = g.P
    D = P.cap * 1.04
    g.W = D
    thin = P.nibs['thin']
    r = sub(g, thin)
    ring(r, 0, D, -P.cap * 0.02, P.cap * 1.02, ov=0)
    g.place(r)
    s = sub(g, P.nibs['cap'])
    letter_fn(s)
    g.place(s, scale=scale, dx=(D - s.W * scale) / 2 + nudge, dy=P.cap * (1 - scale) / 2)


@mark('copyright', 0xA9, zone='cap', sb=(0.5, 0.5))
def _copyright(g):
    encircled(g, _C, 0.52)


@mark('registered', 0xAE, zone='cap', sb=(0.5, 0.5))
def _registered(g):
    encircled(g, _R, 0.50, nudge=8)


@mark('trademark', 0x2122, zone='cap', sb=(0.4, 0.4))
def _trademark(g):
    P = g.P
    sc = 0.44
    t, m = sub(g, P.nibs['cap'].scaled(1.25)), sub(g, P.nibs['cap'].scaled(1.25))
    _T(t)
    _M(m)
    g.place(t, scale=sc, dy=P.cap * (1 - sc))
    g.place(m, scale=sc, dx=t.W * sc + 40, dy=P.cap * (1 - sc))
    g.W = t.W * sc + 40 + m.W * sc


@mark('degree', 0xB0, zone='cap', sb=(0.5, 0.5), nib='thin')
def _degree(g):
    g.W = 250
    ring(g, 0, g.W, g.P.cap - 250, g.P.cap, ov=0)


@mark('section', 0xA7, zone='cap')
def _section(g):
    P = g.P
    W = g.W = w(g, 430)
    h = (P.cap - P.desc * 0.5) * 0.60
    ess(g, W, h, y0=P.cap - h)
    ess(g, W, h, y0=P.desc * 0.5)


@mark('paragraph', 0xB6, zone='cap')
def _paragraph(g):
    P = g.P
    W = g.W = 500
    top = P.cap
    x1, x2 = W * 0.58, W - g.hx
    g.line((x1, P.desc * 0.6), (x1, top))
    g.line((x2, P.desc * 0.6), (x2, top))
    g.line((W * 0.30, top - g.hy), (W, top - g.hy))
    r = top * 0.24
    g.blob((x1, top), ('l', r * 1.1, top), ('h', 0, top - r), ('v', r * 1.1, top - 2 * r), ('l', x1, top - 2 * r), ('l', x1, top))


@mark('dagger', 0x2020, zone='cap')
def _dagger(g):
    P = g.P
    W = g.W = 380
    g.line((W / 2, P.desc * 0.6), (W / 2, P.cap))
    g.line((0, P.cap * 0.68), (W, P.cap * 0.68))


@mark('daggerdbl', 0x2021, zone='cap')
def _daggerdbl(g):
    P = g.P
    W = g.W = 380
    g.line((W / 2, P.desc * 0.6), (W / 2, P.cap))
    g.line((0, P.cap * 0.68), (W, P.cap * 0.68))
    g.line((0, P.cap * 0.20), (W, P.cap * 0.20))


# ───────── arrows and ticks ─────────

def arrow(name, cp, turn):
    """An arrow drawn pointing right, then turned by quarter turns (or 45 degrees for the north-east one)."""
    @mark(name, cp, zone='cap', sb=(0.5, 0.5))
    def _a(g):
        P = g.P
        L = 620
        g.W = L if turn in (0, 2) else (430 if turn in (1, 3) else 520)
        my = P.cap * 0.5
        cx = g.W / 2
        a = math.radians({0: 0, 1: 90, 2: 180, 3: 270, 0.5: 45}[turn])
        half = L / 2 if turn != 0.5 else 330

        def pt(x, y):
            return (cx + x * math.cos(a) - y * math.sin(a), my + x * math.sin(a) + y * math.cos(a))
        head = 190
        g.line(pt(-half, 0), pt(half, 0))
        g.line(pt(half - head, head), pt(half, 0), caps='bs')
        g.line(pt(half - head, -head), pt(half, 0), caps='bs')
    return _a


arrow('arrowright', 0x2192, 0)
arrow('arrowup', 0x2191, 1)
arrow('arrowleft', 0x2190, 2)
arrow('arrowdown', 0x2193, 3)
arrow('arrownortheast', 0x2197, 0.5)


@mark('check', 0x2713, zone='cap', sb=(0.5, 0.5))
def _check(g):
    P = g.P
    g.W = 560
    k = (g.W * 0.36, g.hy + 10)
    g.line((g.hx, P.cap * 0.36), k, caps='bs')
    g.line((g.W - g.hx, P.cap * 0.86), k, caps='bs')


@mark('cross', 0x2717, zone='cap', sb=(0.5, 0.5))
def _cross(g):
    P = g.P
    g.W = 480
    y0, y1 = P.cap * 0.5 - 240 + g.hx, P.cap * 0.5 + 240 - g.hx
    g.line((g.hx, y0), (g.W - g.hx, y1), caps='ss')
    g.line((g.hx, y1), (g.W - g.hx, y0), caps='ss')


# ───────── the table's own ─────────

def die(name, cp, pips):
    """A die is a block with its pips cut out, as the pixel face draws it."""
    @mark(name, cp, zone='cap', sb=(0.5, 0.5))
    def _d(g):
        P = g.P
        S = g.W = P.cap
        r = S * 0.13
        g.blob((r, 0), ('l', S - r, 0), ('h', S, r), ('l', S, S - r), ('v', S - r, S), ('l', r, S), ('h', 0, S - r), ('l', 0, r), ('v', r, 0), k=CIRCLE)
        a, b, c = S * 0.25, S * 0.5, S * 0.75
        spots = {1: [(b, b)], 2: [(c, c), (a, a)], 3: [(c, c), (b, b), (a, a)], 4: [(a, a), (a, c), (c, a), (c, c)],
                 5: [(a, a), (a, c), (c, a), (c, c), (b, b)], 6: [(a, a), (a, b), (a, c), (c, a), (c, b), (c, c)]}[pips]
        for x, y in spots:
            g.oval(x, y, S * 0.085, S * 0.085, cut=True)
    return _d


for _n in range(1, 7):
    die(f'die{_n}', 0x267F + _n, _n)


@mark('skull', 0x2620, zone='cap', sb=(0.5, 0.5))
def _skull(g):
    P = g.P
    S = g.W = P.cap
    jaw0, jaw1, jy = S * 0.20, S * 0.80, S * 0.30
    g.blob((S, S * 0.62), ('v', S / 2, S), ('h', 0, S * 0.62), ('l', 0, S * 0.48), ('v', jaw0, jy), ('l', jaw0, 0), ('l', jaw1, 0), ('l', jaw1, jy), ('h', S, S * 0.48), ('l', S, S * 0.62), k=0.62)
    for x in (S * 0.30, S * 0.70):
        g.oval(x, S * 0.54, S * 0.125, S * 0.135, cut=True)
    g.fill([(S * 0.5, S * 0.44), (S * 0.44, S * 0.31), (S * 0.56, S * 0.31)], cut=True)
    for x in (S * 0.40, S * 0.50, S * 0.60):
        g.box(x - S * 0.018, 0, x + S * 0.018, S * 0.17, cut=True)


def star_points(cx, cy, R, r):
    pts = []
    for i in range(10):
        a = math.radians(90 + i * 36)
        rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    return pts


@mark('starblack', 0x2605, zone='cap', sb=(0.4, 0.4))
def _starblack(g):
    S = g.W = g.P.cap * 1.04
    g.fill(star_points(S / 2, S * 0.47, S * 0.53, S * 0.215))


@mark('starwhite', 0x2606, zone='cap', sb=(0.4, 0.4))
def _starwhite(g):
    S = g.W = g.P.cap * 1.04
    g.fill(star_points(S / 2, S * 0.47, S * 0.53, S * 0.215))
    t = g.P.nibs['thin'].a * 2.2
    g.fill(star_points(S / 2, S * 0.47, S * 0.53 - t * 2.6, S * 0.215 - t), cut=True)


def heart_into(g, S, flip=False, y0=0.0, h=None):
    h = h or S

    def Y(v):
        return y0 + (h - v * h if flip else v * h)
    g.blob(
        (S / 2, Y(0.0)),
        ('c', S * 0.12, Y(0.32), 0, Y(0.52), 0, Y(0.72)),
        ('c', 0, Y(0.90), S * 0.12, Y(1.0), S * 0.26, Y(1.0)),
        ('c', S * 0.38, Y(1.0), S * 0.47, Y(0.93), S / 2, Y(0.82)),
        ('c', S * 0.53, Y(0.93), S * 0.62, Y(1.0), S * 0.74, Y(1.0)),
        ('c', S * 0.88, Y(1.0), S, Y(0.90), S, Y(0.72)),
        ('c', S, Y(0.52), S * 0.88, Y(0.32), S / 2, Y(0.0)),
    )


def suit(name, cp):
    return mark(name, cp, zone='cap', sb=(0.4, 0.4))


@suit('heart', 0x2665)
def _heart(g):
    S = g.W = g.P.cap * 0.96
    heart_into(g, S, h=g.P.cap * 0.94)


@suit('spade', 0x2660)
def _spade(g):
    S = g.W = g.P.cap * 0.92
    H = g.P.cap
    heart_into(g, S, flip=True, y0=H * 0.20, h=H * 0.80)
    g.fill([(S / 2, H * 0.45), (S * 0.66, 0), (S * 0.34, 0)])


@suit('diamond', 0x2666)
def _diamond(g):
    S = g.W = g.P.cap * 0.80
    H = g.P.cap
    g.fill([(S / 2, 0), (S, H / 2), (S / 2, H), (0, H / 2)])


@suit('club', 0x2663)
def _club(g):
    S = g.W = g.P.cap * 0.96
    H = g.P.cap
    r = S * 0.235
    g.oval(S / 2, H - r, r, r)
    g.oval(r, H * 0.46, r, r)
    g.oval(S - r, H * 0.46, r, r)
    g.fill([(S / 2, H * 0.62), (S * 0.66, 0), (S * 0.34, 0)])
    g.oval(S / 2, H * 0.50, r * 0.7, r * 0.7)


# ───────── marks, and the letters that wear them ─────────

def m_acute(g):
    g.diag((-38, 0), (52, 128))


def m_grave(g):
    g.diag((38, 0), (-52, 128))


def m_circumflex(g):
    vee(g, -112, 112, 0, 122, tip=0, flat=0.15)


def m_dieresis(g):
    r = g.P.dot * 0.46
    g.dot(-84, r, r)
    g.dot(84, r, r)


def m_tilde(g):
    wave(g, -128, 128, 52, 34)


def m_ring(g):
    ring(g, -84, 84, 0, 168, ov=0)


def m_cedilla(g):
    g.stroke((6, 8), ('l', -4, -52), ('c', 78, -52, 92, -196, -52, -168))


MARKS = {'acute': m_acute, 'grave': m_grave, 'circumflex': m_circumflex, 'dieresis': m_dieresis, 'tilde': m_tilde, 'ring': m_ring, 'cedilla': m_cedilla}


def compose(name, cp, base, mk):
    upper = base[0].isupper()

    def _c(g):
        P = g.P
        b = g.lookup[base].glyph
        g.W = b.W
        g.place(b)
        m = sub(g, P.nibs['lc'].scaled(0.88))
        MARKS[mk](m)
        if mk == 'cedilla':
            g.place(m, dx=g.W / 2 + 6, dy=0)
        else:
            top = P.cap if upper else P.xh
            g.place(m, dx=g.W / 2, dy=top + (58 if upper else 70))
    wide = base == 'dotlessi' and mk in ('circumflex', 'dieresis', 'tilde')
    GLYPHS.append(dict(name=name, cps=[cp], fn=_c, nib='cap' if upper else 'lc', zone='cap' if upper else 'x', sb=(1.9, 1.9) if wide else None, adv=None))


@mark('grave', 0x60, zone='cap', sb=(0.5, 0.5))
def _grave(g):
    g.W = 180
    m = sub(g, g.nib.scaled(0.88))
    m_grave(m)
    g.place(m, dx=90, dy=g.P.xh + 70)


COMPOSED = """
aacute E1 a acute|agrave E0 a grave|acircumflex E2 a circumflex|adieresis E4 a dieresis|atilde E3 a tilde|aring E5 a ring|ccedilla E7 c cedilla
eacute E9 e acute|egrave E8 e grave|ecircumflex EA e circumflex|edieresis EB e dieresis
iacute ED dotlessi acute|igrave EC dotlessi grave|icircumflex EE dotlessi circumflex|idieresis EF dotlessi dieresis
ntilde F1 n tilde|oacute F3 o acute|ograve F2 o grave|ocircumflex F4 o circumflex|odieresis F6 o dieresis|otilde F5 o tilde
uacute FA u acute|ugrave F9 u grave|ucircumflex FB u circumflex|udieresis FC u dieresis|yacute FD y acute|ydieresis FF y dieresis
Aacute C1 A acute|Agrave C0 A grave|Acircumflex C2 A circumflex|Adieresis C4 A dieresis|Atilde C3 A tilde|Aring C5 A ring|Ccedilla C7 C cedilla
Eacute C9 E acute|Egrave C8 E grave|Ecircumflex CA E circumflex|Edieresis CB E dieresis
Iacute CD I acute|Igrave CC I grave|Icircumflex CE I circumflex|Idieresis CF I dieresis
Ntilde D1 N tilde|Oacute D3 O acute|Ograve D2 O grave|Ocircumflex D4 O circumflex|Odieresis D6 O dieresis|Otilde D5 O tilde
Uacute DA U acute|Ugrave D9 U grave|Ucircumflex DB U circumflex|Udieresis DC U dieresis|Yacute DD Y acute
"""
for _line in COMPOSED.strip().replace('\n', '|').split('|'):
    _nm, _cp, _base, _mk = _line.split()
    compose(_nm, int(_cp, 16), _base, _mk)


# What a mono cut shrinks whole to fit its cell (a die must stay square); anything else too wide is narrowed only.
PICTURES = {f'die{n}' for n in range(1, 7)} | {'skull', 'starblack', 'starwhite', 'heart', 'spade', 'diamond', 'club', 'copyright', 'registered', 'at', 'percent', 'infinity', 'trademark', 'ampersand'}
