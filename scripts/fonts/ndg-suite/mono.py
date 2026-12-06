"""
NDG Mono: the cuts.

The face for numbers: the sans's drawings in one cell. Every glyph has the
same advance; a wide letter is pulled in, an i and an l take a flag and a bar
to fill the cell, and the zero carries a pip so it is never an O.

NEVER DIE GUY
"""

from __future__ import annotations

from letters import GLYPHS, KERN_SET, PICTURES  # noqa: F401

FAMILY = 'NDG Mono'
PSNAME = 'NDGMono'
FOLDER = 'ndg-mono'
VERSION = '0.400'
DESCRIPTION = 'The number face of NEVER DIE GUY: the sans in one cell.'

LINE = {'ascender': 958, 'descender': -242, 'lineGap': 0}

BASE = dict(
    cap=715, xh=510, asc=742, desc=-198,
    ov=10, k=0.61, contrast=0.88,
    lc=0.96, fig=0.98, thin=0.66,
    round=False, dotsize=1.2,
    wd=1.0, wx0=85, figw=592,
    l_foot=0, a_k=0.555,
    join=0.74,        # how thin a round leaves a stem, as a share of the nib
    depth=0.16, tuck=0.92, sb_floor=0.2,
    kerning=False,
    mono=True, mono_adv=600, mono_w=452, mono_pad=34,
)

CUTS = [
    dict(style='Regular', weight=400, wx=80),
    dict(style='Medium', weight=500, wx=96),
]


def derive(P):
    P.sb_cap = P.sb_lc = 60
    P.mid = P.xh * 0.5
    P.space = P.mono_adv
    P.figw = P.mono_w + 90
