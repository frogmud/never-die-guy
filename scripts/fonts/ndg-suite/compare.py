"""
Book against the 300 trial: each letter's width and bearings, and the white between each pair in three words.

    python3 scripts/fonts/ndg-suite/compare.py out.json

For a round of the reading test (docs/typography/ndg-suite-plan.md). Edit the two stems to compare other cuts.
"""
import sys, json; sys.path.insert(0, '.')
import build, sans
NAMES = {c: c for c in 'filngcareH'}
out = {}
for label, wx, weight in (('book', 75, 350), ('light', 65, 300)):
    P = build.params(sans, dict(style='x', weight=weight, wx=wx))
    d = build.draw_all(sans, P); build.space(sans, P, d); k = build.kern(sans, P, d)
    g = {c: dict(ink=round(d[c].right - d[c].left), lsb=round(d[c].lsb), rsb=round(d[c].rsb), adv=d[c].adv) for c in NAMES}
    words = {}
    for w in ('filing', 'carrier', 'Hell'):
        adv = sum(d[c].adv for c in w) + sum(k.get((a, b), 0) for a, b in zip(w, w[1:]))
        pairs = []
        for a, b in zip(w, w[1:]):
            A, B = d[a], d[b]; kk = k.get((a, b), 0)
            # the white between the two letters, line by line through the lowercase height: its least and its mean
            rows = [(A.pr[i] + B.pl[i] + kk) for i in range(len(A.ys)) if 0 < A.ys[i] < P.xh and A.pr[i] is not None and B.pl[i] is not None]
            pairs.append((a + b, kk, round(min(rows)), round(sum(rows) / len(rows))))
        words[w] = dict(adv=adv, pairs=pairs)
    out[label] = dict(glyphs=g, words=words, sb=round(P.sb_lc, 1), wd=round(P.wd, 3), space=round(P.space))
json.dump(out, open(sys.argv[1], 'w'))
b, l = out['book'], out['light']
print('face numbers: bearing', b['sb'], '->', l['sb'], '| width scale', b['wd'], '->', l['wd'], '| word space', b['space'], '->', l['space'])
print('glyph   ink B/L    lsb B/L   rsb B/L   adv B/L   (d adv)')
for c in NAMES:
    x, y = b['glyphs'][c], l['glyphs'][c]
    print(f"  {c}    {x['ink']:>4}/{y['ink']:<4}  {x['lsb']:>3}/{y['lsb']:<3}   {x['rsb']:>3}/{y['rsb']:<3}   {x['adv']:>4}/{y['adv']:<4}  {y['adv']-x['adv']:+d}")
for w in b['words']:
    x, y = b['words'][w], l['words'][w]
    print(f"{w}: advance {x['adv']} -> {y['adv']} ({y['adv']-x['adv']:+d} units, {(y['adv']-x['adv'])*16/1000:+.2f}px at 16)")
    print('   pair kern/least/mean white  Book:', ' '.join(f"{p[0]}:{p[1]}/{p[2]}/{p[3]}" for p in x['pairs']))
    print('                               Light:', ' '.join(f"{p[0]}:{p[1]}/{p[2]}/{p[3]}" for p in y['pairs']))
