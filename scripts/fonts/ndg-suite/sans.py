"""
NDG Sans: the cuts.

The text face: a flat nib a little wider than it is tall, eight cuts. The
drawings are letters.py.

NEVER DIE GUY
"""

from __future__ import annotations

from letters import GLYPHS, KERN_SET  # noqa: F401

FAMILY = 'NDG Sans'
PSNAME = 'NDGSans'
FOLDER = 'ndg-sans'
VERSION = '0.600'
DESCRIPTION = 'The text face of NEVER DIE GUY: a grotesque with square shoulders, drawn as centre lines and a nib.'

# The line the apps' type ramp was set against, in a 1000 em.
LINE = {'ascender': 958, 'descender': -242, 'lineGap': 0}

BASE = dict(
    cap=715, xh=510, asc=742, desc=-198,
    ov=10,            # how far a round passes a flat height
    k=0.61,           # squareness of a round: 0.5523 is a circle
    contrast=0.87,    # a bar's thickness as a share of a stem's
    lc=0.94, fig=0.97, thin=0.62,   # the nib for lowercase, figures and small marks, as shares of the capital's
    round=False, dotsize=1.16,
    wd=1.0,           # every width, scaled
    l_foot=2.75,      # how far the l's foot reaches, in half stems; 0 is a plain stem
    a_k=0.555,        # how round the a's bowl is; None is as square as the other rounds
    join=0.74,        # how thin a round leaves a stem, as a share of the nib
    wx0=85,           # the stem the drawings' widths were written at
    figw=592,         # a figure's advance
    depth=0.16, tuck=0.92, sb_floor=0.3,   # spacing: how deep white counts, how much of it closes a side, and the least a side keeps
    kerning=True, kern_reach=1.9, kern_strength=0.5, kern_floor=0.55, kern_touch=0.10, kern_max=110, kern_least=8,
)

# An italic leans about a quarter of the lowercase height: a full stop after one stands about as near as after
# an upright, and the word does not open on a gap (settled on the Light Italic, November 21, 2026).
ITALIC = dict(slant=10, pivot=0.25)

CUTS = [
    dict(style='Light', weight=300, wx=65),          # the reading weight: Diepedia article prose
    dict(style='Book', weight=350, wx=75),
    dict(style='Regular', weight=400, wx=80),         # the interface weights are a step lighter since 0.600 (his pick of three views)
    dict(style='Medium', weight=500, wx=92),
    dict(style='Semibold', weight=600, wx=108),
    dict(style='Light Italic', weight=300, wx=65, **ITALIC),
    dict(style='Book Italic', weight=350, wx=75, **ITALIC),
    dict(style='Italic', weight=400, wx=80, **ITALIC),
]


def derive(P):
    """What follows from the stem: a heavier cut is a little wider and sits a little closer."""
    heavy = P.wx - 85
    P.wd = 0.925 + heavy * 0.0011
    P.sb_cap = 80 - heavy * 0.25
    P.sb_lc = 68 - heavy * 0.22
    P.ov = 10 + heavy * 0.04
    P.mid = P.xh * 0.5        # where a dash sits: the middle of the lowercase
    P.space = 222 - min(heavy, 0) * 0.3   # the word space does not close as the letters gain weight
