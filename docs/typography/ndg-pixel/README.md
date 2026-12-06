# NDG Pixel

A display face drawn for NEVER DIE GUY, to stand where PP NeueBit Bold stands
today (`tokens.fonts.gaming`, the `NDG Pixel` alias). **Draft 0.100, November
21, 2026. No app loads it.** It is here for the creator to look at.

It is drawn from nothing: every glyph is a picture in `#` and `.` in
`scripts/fonts/ndg-pixel/glyphs.txt`, and no outline, bitmap or table of
another font was read to make it. It is the company's own, so it can go
wherever the licensed kit cannot: the public export, the download, the
`@neverdieguy` packages.

## The drawing

- **The grid.** 24 pixels to the em. Capitals 12 tall, lowercase 9, descenders
  3, every stroke 2. An outside corner of a round letter loses one pixel and an
  inside corner none, so the face is square-shouldered, like the chrome's
  corners and the Sharp icons.
- **Its own details.** The zero carries a pip, so it is never an O. The dots of
  i and j, the full stop and the colon are the same 2 by 2 pip. The figures are
  one width, a pixel narrower than a capital. The six dice faces (U+2680 to
  U+2685, which the current face lacks) are blocks with the pips cut out, and
  there is a skull at U+2620.
- **Coverage.** 220 glyphs. Every set the licensed kit was checked against is
  complete: printable ASCII, the product's own characters, the
  accents, punctuation, currency, symbols and the dice.

## How it sits beside the face it would replace

- The line is the same: the ascender, descender and line gap are the same
  shares of the em, so a baseline does not move. Capitals are half the em on
  both.
- Widths are within about 4 percent on the strings the game sets (measured in
  Chromium at 100px: `Never Die Guy` 433 against 437, `THURSDAY NIGHT FIGHT`
  762 against 758, the ten figures 375 against 369).
- It is heavier. A stroke is a sixth of the capital's height.
- **It is pixel-true at multiples of 24** (24, 48, 72, 96). Display 0 is 48, so
  the marquee is exact. Display 1 (36), Display 2 (28) and Display 3 (20) fall
  between, as they do for the current face, and at 20 the heavier stroke makes
  it denser than NeueBit is there. If the face is kept, a ramp of 24, 36 and 48
  would suit it better than 20 and 28; that is the creator's call.

## Files

| File | What |
|---|---|
| `scripts/fonts/ndg-pixel/glyphs.txt` | The drawings. Edit a glyph here. |
| `scripts/fonts/ndg-pixel/build.py` | Drawings to outlines to font. `--check` fails if the committed files are not what the drawings build. Needs `pip install fonttools brotli`; nothing in the apps does. |
| `NDGPixel-Bold.ttf` | To install on a computer, or to use in Figma. |
| `NDGPixel-Bold.woff2` | What an app would load (4.5 kB; the current face is 45.8 kB). |
| `ndg-pixel.json` | The build's record: grid, line, coverage, sizes and hashes. |
| `specimen.html` | The proof page, each piece beside the current face. Serve the repo root and open `/docs/typography/ndg-pixel/specimen.html`. |
| `proofs/` | Chromium screenshots of the specimen at double density. |

## Not done

- **Wired in** since November 21, 2026: `scripts/fonts/ndg-suite/app.py` copies the
  WOFF2 into the web app and BONES and writes their `NDG Pixel` declaration.
- **No kerning.** Every glyph has one pixel each side. Pairs such as `T` with
  a lowercase letter and `r` with a full stop sit a little open.
- **One cut.** Bold only, as the role asks.
- **Not looked at by the creator.** The pip in the zero, the open 4, the
  serifed I and the weight are all his to keep or change.
