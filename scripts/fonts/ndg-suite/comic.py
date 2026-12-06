"""
NDG Comic: the cuts.

The lettering face: the same drawings as the sans under a round nib, heavy,
upright and slanted, at two widths. It is set in capitals first: the bearings
are opened for a line of capitals, and a dash, a bullet and a guillemet sit on
the middle of the capitals, not of the lowercase. The lowercase is all there.

The lettering rule is the creator's (September 24, 2026): nothing lighter than
Bold. Dialogue is the compact width; captions and titles the normal one.

NEVER DIE GUY
"""

from __future__ import annotations

from letters import GLYPHS, KERN_SET  # noqa: F401

FAMILY = 'NDG Comic'
PSNAME = 'NDGComic'
# The drawn face goes to a folder of its own. The fonts of record in docs/typography/ndg-comic/ are
# NDG Comic 0.103 from the creator's final pack (November 21, 2026), revised outside this repo: this
# build cannot make them and must not write over them. `--check` still holds the drawings still.
FOLDER = 'ndg-comic/drawn'
VERSION = '0.100'
DESCRIPTION = 'The lettering face of NEVER DIE GUY: the sans under a round nib, made for capitals.'

# The line the lettering was set against, in a 1000 em.
LINE = {'ascender': 970, 'descender': -260, 'lineGap': 100}

BASE = dict(
    cap=710, xh=524, asc=742, desc=-200,
    ov=9,
    k=0.59,           # a little rounder than the sans
    contrast=0.95,    # near enough one thickness all round
    lc=0.95, fig=0.98, thin=0.56,
    round=True, dotsize=1.12,
    wd=1.0, wx0=85, figw=592,
    l_foot=0, a_k=None,
    join=0.5,        # how thin a round leaves a stem, as a share of the nib
    depth=0.16, tuck=0.92, sb_floor=0.5,
    kerning=True, kern_reach=1.9, kern_strength=0.5, kern_floor=0.55, kern_touch=0.10, kern_max=110, kern_least=8,
)

SLANT = 13

CUTS = [
    dict(style='Bold', weight=700, wx=132),
    dict(style='Bold Italic', weight=700, wx=132, slant=SLANT),
    dict(style='Extrabold', weight=800, wx=156),
    dict(style='Extrabold Italic', weight=800, wx=156, slant=SLANT),
    dict(style='Bold', weight=700, wx=128, compact=True, family='NDG Comic Compact', psname='NDGComicCompact'),
    dict(style='Bold Italic', weight=700, wx=128, slant=SLANT, compact=True, family='NDG Comic Compact', psname='NDGComicCompact'),
]


def derive(P):
    heavy = P.wx - 132
    P.wd = (0.835 if getattr(P, 'compact', False) else 0.94) + heavy * 0.0004
    P.sb_cap = 70 - heavy * 0.2
    P.sb_lc = 56 - heavy * 0.2
    if getattr(P, 'compact', False):
        P.sb_cap, P.sb_lc = P.sb_cap - 8, P.sb_lc - 7
    P.mid = P.cap * 0.5       # where a dash sits: the middle of the capitals
    P.space = 250 if not getattr(P, 'compact', False) else 214
