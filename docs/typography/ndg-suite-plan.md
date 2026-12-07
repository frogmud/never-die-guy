# The NDG type suite: record and plan

**The goal, in the creator's words (November 21, 2026):** "I would like to not
have the pp font suite in my app anymore. I want to own the whole shebang."
Every face the apps and the book use is to be one the company owns, and the
licensed kit leaves the repository.

**Where it stands.** Every face exists as fonts he can install. **The web
app sets the NDG faces and loads nothing of the PP kit** on the type branch
(`claude/gallant-brahmagupta-ksedm4`), on its preview until he approves it;
BONES and HERO CORP still load the kit, and the kit's files are still in the
tree. The section "The swap in the web app" below is the record.

| Face | Stands in for | Cuts built | Draft |
|---|---|---|---|
| NDG Pixel | PP NeueBit Bold | Bold | 0.100, `ndg-pixel/` |
| NDG Sans | PP Neue Montreal | Light, Book, Regular, Medium, Semibold, and italics of Light, Book and Regular | 0.600, `ndg-sans/` |
| NDG Comic | PP Pangram Sans Rounded | Bold, Bold Italic, Extrabold, Extrabold Italic | 0.100, `ndg-comic/` |
| NDG Comic Compact | the same, Compact | Bold, Bold Italic | 0.100, `ndg-comic/` |
| NDG Mono | PP Neue Montreal Mono | Regular, Medium | 0.400, `ndg-mono/` |
| NDG Editorial | PP Migra Italic | none | The role is retired with the kit: nothing loads it |

Each folder under `docs/typography/` holds the TTFs (to install, for Figma and
Procreate), the WOFF2s (what an app would load) and a record of the build.
The specimen pages, which set each face beside the one it replaced, left with
the licensed kit on November 21, 2026, and the proofs shot from them on
December 5, 2026.

## His first review (November 21, 2026)

"Comic and pixel are pretty fricken solid." They are as they were: the
lettering face's fonts are byte for byte the first draft's, and every change
since is made so they stay that way (`build.py comic --check`). He likes the
dice and the skull.

"Sans needs work. Like quite a bit." With the suite sitting on the grid, he
asked for a round on the sans to get it more geometric and to tighten the
characters, with Helvetica, Inter and Akzidenz as references beside Neue
Montreal. Draft 0.200 is that round:

- **Level terminals.** The a, c, e, g and s, the C, G, S and J, the 2, 3, 5,
  6 and 9, the question mark and the pound end on a horizontal cut, as a
  grotesque's do. The first draft cut them square to the stroke, which read
  as a softer, more humanist face. `hcut` on a stroke in `pen.py` is the cut.
- **Tighter apertures.** The rounds carry further round before they stop.
- **Sturdier joins.** Where a round leaves a stem it thins to about three
  quarters of the nib, not half (`join` in each face's numbers).
- **Narrower letters where the first draft ran wide:** the n, h, u and m, the
  b, d, p, q and g, the a and the r. The f, t and r sit a little further from
  what follows them.
- **Smaller repairs:** the 5's round springs from inside its stem, the
  question mark is spaced by its hook, the at sign is drawn with a sturdier
  line.

It still sets within 1 percent of Neue Montreal's width in every cut. The mono
is the sans in a cell, so it took the same letters and is 0.200 too. A face
drawn with a round nib takes none of this: `pick(g, flat, round)` in
`letters.py` is where the two part.

## His second review (the same day)

"This was a big improvement in this round." He confirmed that tightening
meant the letterforms and apertures, kept the R's straight leg, asked for a y
whose tail is not straight, and saw faults in the lowercase terminals. Draft
0.300 went through every lowercase letter at large size in all six cuts:

- **The y's tail turns.** The right arm runs on under the line, turns left and
  ends plumb, as Helvetica's and Akzidenz's do.
- **Every end is square to the page.** A flat nib used to end a stroke square
  to the nib, which left every stem in the two italics with a tilted foot and
  head (ten units across a stem) and every bar with an upright end. A stroke
  that runs nearly plumb now ends level, and one that runs nearly level ends
  plumb, or on the italic's slant (`UPRIGHT` in `pen.py`).
- **The hooks of the f, j and t end plumb.** They were cut part way round a
  curve, on a slant.
- **The e's right side comes down to the underside of its bar,** where it had
  stopped half way and left a step.
- **The a's bowl leaves its stem without a kink,** and the opening under its
  hook holds as the weight grows.
- **Diagonals meet what they join with no ledge:** the k's and K's arm at the
  stem, the z's, Z's and 7's diagonal at the ends of their bars, the 4's at
  its bar, the Y's and the yen's arms at their stem. The Q's tail is cut
  square to itself.
- **The outlines are cleaned** of what joining strokes leaves behind: a curve
  cut into a piece too short to see, an island too small to see (`tidy` in
  `build.py`). An audit of every glyph in every cut of the sans and mono
  finds none left.

Still within 1 percent of Neue Montreal's width in every cut. The lettering
and pixel faces are byte for byte what he approved.

## The third review (the same day)

A review of all fifteen fonts set in app copy, passed on by the creator: "I'd
use NDG Sans Regular for the app now." It put three things ahead of more
terminal work, and one drawing. Draft 0.400 does them, and
`ndg-sans/proofs/phone-0.400.png` (removed December 5, 2026) set the last draft and this one side by
side at a phone's width and density, in a Saved list and an article:

- **The l turns a short foot** (`l_foot` in `sans.py`; 0 is a plain stem).
  `Ill` at 16px was three strokes of nearly one height. The capital I stays
  plain. The mono's l already had its flag and bar.
- **The word space no longer closes as the weight grows.** It was 225, 222,
  217 and 212 units from Book to Semibold; Medium and Semibold now keep the
  Regular's 222 (`P.space` in `sans.py`), so the break between words in a
  small heavy label is as wide as in a light one.
- **A 1 as wide as the other figures, on request.** The sans's 1 is narrow
  (388 units against 548) so `Issue 11` reads naturally. For a number that
  changes in place, `font-variant-numeric: tabular-nums` now swaps in a 1 of
  the full width (`one.tf`, the `tnum` feature); `$11.11` and `$88.88` then
  measure the same. Balances, rolls and receipts are the mono's job, which
  the app's roles already give it.
- **The a's bowl is rounder** than the face's other rounds (`a_k` in
  `sans.py`; None puts it back), at the same width. The review found it a
  little squared off beside the c and e. It is a trial: whether it earns its
  keep is his call on a phone.
- **Kept, by the review and by him:** the flat-topped t, the turned y, the
  straight-legged R.

The review's cut for each surface, to try when the faces go into the apps
(the apps' type roles do not all agree with it today: an article's body is
Book, not Regular):

| Surface | Cut to start with |
|---|---|
| Diepedia article body | Sans Regular at 16 to 18px |
| Tabs, buttons, compact labels | Sans Medium at 14 to 16px |
| Section headings | Sans Semibold |
| Large issue titles, spacious editorial copy | Sans Book |
| Arcade ledger and receipts | Mono Regular, Medium for the settlement total |
| Dialogue and illustrated callouts | Comic Bold, Compact for tight balloons |
| Cabinet scores, short arcade prompts | Pixel Bold, proofed at its exact display size |

## The reading weight (open, his to settle on a phone)

The fourth review took 0.400 forward: the footed l ("Girl is what convinces
me the change belongs in the face"), the a, the word space and the tabular
figures are accepted. One question a round from here: reading weight, then
spacing through a paragraph, then italics in running text.

**The first reading test** set one excerpt in Book, Regular and a cut between
them at the app's phone Body 1 (17 on 27, 20px gutters). His read of it, on
his phone:

- "The weights are still a little too heavy, and the leading is a little too
  loose. But the sizes are all okay. 16 is where I was happiest."
- "Light mode is where I was like ohhh this works. I think dark mode
  highlights that things are still a bit too heavy." White letters on black
  spread; the same stroke reads heavier there. The app is dark only today
  (`mode: 'dark'` in `theme.ts`).
- "The sharp terminals are an unexpected nicety, matching the Material Symbol
  icons." Keep them: the apps' icons are the Sharp cut by his rule.

So the direction is lighter than Book, at 16px, on a tighter line. The cut
between Book and Regular went the wrong way and is gone.

**The second reading test** set the same excerpt at 16px in Book and two
lighter trial cuts (stems 70 and 65) on line heights of 25, 24 and 23.

**His pick: Lightest, the 300 trial, for Diepedia body text,** with its sharp
terminals. `ndg-sans/trial/NDGSans-Trial300`, made by `build.py sans
--trial=65:300`; the 325 trial stays beside it as the step not taken. He will
judge the rest of the weight range once the body setting is settled.

**The third reading test** is the page now: `ndg-sans/reading-test.html`
(serve the repo root and open it on a phone; `#gap12-line23-open-light` opens
it in that state). The 300 trial at 16px, the same 141 words, 362px column,
with switches for:

- **the gap between paragraphs:** 16px (the app's) or 12px, to read through
  "Hell Gate event." into "The K-Crew";
- **the line height:** 24 or 23;
- **the tracking, on the excerpt alone:** -0.01em, normal, +0.01em, one at a
  time in the same place, with "She tells Never Die Guy she is a fan" on one
  line above the article that never wraps (230, 236 and 241px wide);
- **dark or light.**

The Save icon keeps its Medium label under the excerpt, for reference.

**What changed in Lightest against Book** (font units; 1000 to the em):

| | Book | Lightest |
|---|---|---|
| A lowercase stem | 70.5 | 61.1 |
| The face's bearing for a straight side | 70.2 | 72.4 |
| How wide the letters are drawn | 0.914 | 0.903 |
| The word space | 225 | 228 |
| Advance of f, i, n, g, c, a, r, e | | 3 to 6 less |
| Advance of l | 223 | 209 (its foot reaches by the stem) |
| filing, carrier, Hell at 16px | 32.7, 43.5, 27.2px | 32.0, 43.0, 26.5px |

A letter's ink is 6 to 13 units narrower and each side keeps 2 or 3 more of
white, so the white between two letters grows by about 5 while the word gets
shorter. A line that holds the same words runs 3.5px shorter, about 1 percent.

- **Where it first breaks differently:** the second line. Book ends it at
  "key." (335.8px of 362); Lightest also takes "She" and measures 361.6px,
  with 0.4px to spare. A fit that close will go either way on another phone.
- **What tracking does to the breaks:** at +0.01em "She" goes back to the
  third line and the excerpt breaks as Book does; at -0.01em it is 17 lines,
  not 18, and first differs at the fourth.
- **The pairs with the most white, by measurement:** an r before an r or an
  i (carrier), and an f before an i (filing), each about 235 and 200 units of
  mean white where two stems leave about 145. They are kerned already (-18
  and -8), and it is how an r and an f sit in any grotesque. None was changed:
  a local fix waits on which pair, if any, catches his eye at all three
  trackings.

**The fourth reading test** is the page now, the last on spacing. The
front-runner is 16 on 24 with 12px between paragraphs and the face's own
tracking; the one thing left to try is -0.005em, half of the tighter setting,
since Lightest keeps about 5 units more white between letters than Book (0.08px
at 16px, which is what -0.005em takes out). The page opens on that setting and
has one switch, A or B, between the two trackings:

- **It is blind until asked.** Which of A and B is native is drawn once for a
  reader and kept; Show names says. `#native` and `#half` open it named.
- **Nothing moves between A and B.** Every line is held where native tracking
  breaks it, so both set the same words in the same place and only the
  letters shift. Left free (More settings), -0.005em pulls "responsible" up to
  the fourth line with under a pixel to spare and the excerpt is 17 lines.
  The one line that never wraps is 235.7px native and 232.8px at -0.005em.
- More settings also keeps the 23px line, the 16px gap and light mode.
- The kerning is as it was. He flags a pair if one catches his eye in running
  text at 16px.

**After it, the proof he approves the reading cut on:** the winning setting on
a second Diepedia article with a heading, an italic phrase and the app's
actual controls. That needs an italic at this weight, which does not exist
yet (`--trial` cuts uprights only), and either the real app with the faces
wired in or a faithful copy of its controls.

**In the app, on this branch's preview only (November 21, 2026).** He asked
for the real app: Lightest for Diepedia article body text at 16 on 24 with
12px between paragraphs and the face's own tracking (provisional while he
finishes the blind test), scoped to article prose, with a matching italic,
kept on the preview until he approves it.

- **The italic is cut:** `ndg-sans/trial/NDGSans-Trial300Italic`, made by
  `build.py sans --trial=65:300 --slant=10 --pivot=0.25`. `pivot` is new: the
  share of the lowercase height an italic leans about. At 0 (the family's two
  italics) a foot stands where an upright's would and the head runs on to the
  right, so a full stop after it is as near as after an upright (111 units
  from an n's stem) but the word starts with a wide gap and an upright
  bracket or quote after a tall letter is struck. At a half it sits evenly but
  the full stop stands off (156). A quarter was chosen: 133 units, 2.1px at
  16px against an upright's 1.8.
- **What the app loads:** `scripts/fonts/ndg-suite/app.py` copies three files
  into `apps/web/public/fonts/ndg/` and writes `apps/web/src/styles/
  prose-face.css`, which declares them as "NDG Text" (300, 300 italic, and the
  family's Semibold for strong text) and names `--type-prose` (1rem on 1.5 on
  a phone, 1.125rem on 1.5 on a desk) and `--type-prose-intro`. Each address
  carries its file's hash, since `/fonts/` is cached for a year.
- **What is set in it:** in `comic-wiki.css`, the article's reading column,
  its opening paragraph, and the two tables that were set in Body 1. A
  paragraph follows a paragraph by 12px. Strong text names 600, since from
  300 the browser's `bolder` is only 400. The article's title and headings,
  the infobox, the tabs and buttons and every other page are the licensed kit
  as before. `utils/prose-font.ts` waits for the new face.
- **The sizes are in rem,** so the reader's four text sizes scale them: 14.4
  on 21.6 at Compact, 19.2 on 28.8 at Large, measured.
- **A desk keeps 18px,** on 27 where it was 29. He named 16 on 24 from a
  phone; the desk's size is his to say.
- **The branch's preview reads the staging wiki** (`STAGING_REFS` in
  `scripts/wiki/content.mjs`), or there would be no article on it. Take the
  branch's name out when it merges.
- **The article is Never Die Guy** (`/wiki/travelers/never-die-guy`). The
  Diepedia has one italic phrase in all 49 articles, and it is there: "NDG
  does not appear in Issue 2, *Vacation*." It tests an italic meeting an
  upright full stop; nothing in the wiki yet runs from italic back into
  upright words.

**He approved it** ("I don't have any notes. This is better than the
reference fonts"), and named the cut: **NDG Sans Light, 300**, with Book kept
at 350 for now. Sans 0.500 has it and its italic as cuts of the family; their
outlines, widths and kerning are the trial's, table for table. Every italic of
the family now leans about a quarter of the lowercase height, as the Light
Italic does (`ITALIC` in `sans.py`). The face's own tracking stays.

## The interface weights (settled: the lighter view)

With the reading cut settled, the question was the rest of the page: its
title, headings, infobox, tabs and buttons. The preview kept three views of the
same page behind a switch, the prose in Light in all of them: the licensed
kit; NDG Sans as it was (stems 75, 85, 101 and 119 for Book to Semibold); and
the same with Regular, Medium and Semibold a step lighter (80, 92, 108).

**His pick: "I prefer lighter."** So in **0.600** the lighter cuts are the
family's:

| Cut | Weight | Stem | Before 0.600 |
|---|---|---|---|
| Light, Light Italic | 300 | 65 | 65 |
| Book, Book Italic | 350 | 75 | 75 |
| Regular, Italic | 400 | 80 | 85 |
| Medium | 500 | 92 | 101 |
| Semibold | 600 | 108 | 119 |

- The rebuilt Regular, Italic, Medium and Semibold are the trial cuts he
  chose, table for table (`glyf`, `hmtx`, `GPOS`, `GSUB`, `cmap`); only the
  names and the version differ. The trial folder is gone.
- The switch is deleted: `apps/web/src/trial/`, `__TYPE_VIEWS__` and the two
  view sheets.
- **Book is five units under Regular now.** He kept it at 350 "for now";
  whether it earns its slot is still his. The app asks for it in body copy,
  the introduction and the pull quote.
- The check at the largest text size on a 320px and a 360px phone was run on
  all three views before he chose: no view was wider than the screen and
  nothing was clipped. The same five headings took two lines in every view,
  the kit's included, so those breaks are the layout's.

## The swap in the web app, and the size ramp (November 21, 2026)

His words with the pick: "I think we need to adjust the size ramp. notch it
down, so default is now large. compact is default. idk if compact is useable
atm. I loveee this pixel font. lets get a cut of staging up."

**The web app's faces are the company's own.**

- `scripts/fonts/ndg-suite/app.py` copies the eleven cuts the app sets (eight
  of the sans, two of the mono, the pixel face) into
  `apps/web/public/fonts/ndg/`, writes `apps/web/src/styles/ndg-faces.css`
  (the declarations behind the aliases "NDG Sans", "NDG Mono" and "NDG
  Pixel") and writes the four preloads in `index.html`. Every address carries
  its file's hash, since `/fonts/` is cached for a year. `--check` fails if
  any of it is out of date. **Run it after any build of a face.**
- The Light is NDG Sans at 300, so the separate reading family ("NDG Text")
  and its sheet are gone. The prose roles (`--type-prose`,
  `--type-prose-intro`) are in `styles/type-tokens.css`.
- `bundle.test.ts` holds the preloads to the sheet, each address to its
  file's hash, and fails any built sheet, page or script that names a file of
  the licensed kit.
- **The download carries the faces too.** The offline build inlines the cuts
  the table sets from the same sheet (four of the sans, the mono, the pixel
  face; no Light and no italic) and the switch that could put the licensed
  kit in it is gone. That closes the queue's licence question for the
  download.
- **Not done:** the kit's files are still in the tree
  (`apps/web/public/fonts/pp/`, `apps/web/src/styles/fonts/`), loaded by
  nothing in the web app and still copied into its deployment with the rest
  of `public/`. They leave with the kit (step 4 below). BONES and HERO CORP
  load the kit as before: he has not seen either in the NDG faces.

**The size ramp: three presets, no Compact.** The text-size presets are
percentages of the browser's own size on the root
(`apps/web/src/utils/text-size.ts`). Two rounds the same day:

| Preset | Before the branch | First round, a notch down | Now | Article prose on a phone |
|---|---|---|---|---|
| Compact | 90 | 85 | gone | |
| Default | 100 | 90 | 100 | 16 on 24 |
| Large | 120 | 100 | 120 | 19.2 on 28.8 |
| Extra large | 140 | 120 | 140 | 22.4 on 33.6 |

- **The first round** made Compact's size the Default and the old Default
  Large, as he asked, with a new Compact at 85 for him to look at. Measured on
  a 402px phone, that Compact put the tab bar's labels at 9.5px and the
  citation marks at 7.7px, and the new Default drew the prose at 14.4 on 21.6.
- **His word on the preview:** "compact is no good, drop it. lets make default
  become large, large becomes xl, then xl becomes a bigger ramp." So Compact is
  gone and the three that remain each take the size above: Default is 100,
  Large 120, Extra large 140. That is the ramp from before the branch without
  its Compact, and **the article prose at Default is 16 on 24 again, the
  setting he approved in the reading test.** The type roles in `tokens.type`
  and `type-tokens.css` draw at Default as they are written.
- **Extra large could go further.** 140 is the top that was there before and
  the one checked for clipping and wraps at 320 and 360px. At 150 and at 160
  no page is wider than a 320px screen either (seven routes; wraps and
  clipping not looked at). One number in `TEXT_SCALE` and in each pre-paint
  script if he wants more.
- **A stored choice keeps the size it drew.** `ndg_settings` keeps
  `textScale`, the percentage itself, read as the nearest preset, so a ramp
  that moves needs no table of old names: the sizes the preview stored during
  the first round (85, 90, 100, 120) read as Default, Default, Default and
  Large. An earlier build's record (a name, or the first Large text switch)
  reads as the size it drew; its Compact reads as Default, the nearest there
  is. `text-size.test.ts` runs the pre-paint scripts of `index.html` and
  `offline.html` against the module for every kind of record.
- Measured at each size on a 402px phone across seven routes, and at Extra
  large on a 320px phone: no page is wider than the screen. At Default the
  smallest text is the tab bar's labels at 11.2px and the citation marks at
  9.1 and 9.8px, as before the branch.

The size, line height and paragraph gap are the apps' tokens
(`styles/type-tokens.css` and `comic-wiki.css`), not the font's.

## The rule

Every face is drawn fresh. No PP file is read, traced, converted, measured for
its outlines or modified, by a build or to make a drawing. The PP faces are a
reference for feel, and for the layout numbers a stand-in has to keep: the
line (ascender, descender, gap), the capital and lowercase heights as shares of
the em, and how wide the product's own strings set.

## How the outline faces are made

`scripts/fonts/ndg-suite/`:

- **`letters.py` is the drawings.** Each letter is a function that lays
  strokes along centre lines: straight lines and quarter turns. Every number
  in it is a share of a few a cut sets, so there is one drawing of each letter
  for all fourteen outline cuts.
- **`pen.py` walks a nib along them.** The nib is an ellipse that never turns,
  so a stem comes out as thick as the nib is wide and a bar as thick as it is
  tall. A flat nib cuts a stroke straight across (the sans, the mono); a round
  one ends it round (the lettering face). Strokes are joined into one outline.
- **`sans.py`, `comic.py`, `mono.py` are the cuts:** the stem, the heights, how
  square a round is, the slant, the nib, the spacing.
- **`build.py`** spaces every letter by the white beside it (a straight side
  gets the face's bearing whole, a round or open one less), kerns the pairs
  that leaves wrong (a T before an o, an A beside a V) from the same white,
  and writes the fonts. `build.py sans --check` fails if the committed files
  are not what the drawings build. It needs `pip install fonttools brotli
  skia-pathops`; nothing in the apps does.
- **The kinship is the shoulder.** A round's handles run long (`k`), so an o
  has flat flanks, as the pixel face's does.

The pixel face is its own thing, a grid drawing: `scripts/fonts/ndg-pixel/`.

## What the drafts measure

Measured in Chromium, each cut against the cut it replaces, on the product's
own strings:

- **NDG Sans:** within 1 percent in width in all six cuts. Same line, capital
  height and lowercase height. About 1,400 kerned pairs a cut.
- **NDG Comic:** in capitals, within about 3 percent (Bold, Extrabold Italic,
  Compact Bold Italic). Its lowercase sets about 5 to 10 percent narrower.
- **NDG Mono:** the same 600-unit cell, so every column holds.
- **NDG Pixel:** within about 4 percent; see `ndg-pixel/README.md`.

## What to expect of each, said plainly

| Face | Where it is | What is weak |
|---|---|---|
| NDG Pixel | Close to finished | No kerning. Dense at 20px |
| NDG Comic, Compact | Good. A round nib on a skeleton is what a rounded sans is | Clean and geometric, not hand-lettered. The comma's and quote's tails are plain |
| NDG Mono | Good for numbers | The at sign, the percent and the dice are shrunk to fit the cell and read small |
| NDG Sans, headings and chrome | Reads as a grotesque of the Helvetica kind since 0.200; terminals and junctions gone over in 0.300; the l, the a and the word space in 0.400 | The rounder a is a trial. The flat-topped t, the turned y and the straight-legged R are kept on purpose |
| NDG Sans, prose at 15 and 18px | It sets a credible paragraph | Unhinted, so softer than PP on a low-density Windows screen. Spacing is by rule, not by hand. This is the cut to look at hardest |

A drawing can be changed in one place and every cut follows, so his notes from
the review are cheap to apply.

## What is left, in order

Done since the first list: all three apps set the NDG faces, the licensed kit is deleted from the
repository, BONES v2's text styles and layers are re-pointed in Figma, and the download is re-cut
with the faces in it. The state is `docs/handoff/2026-11-21-ndg-type-suite.md`.

1. **The merge.** Done on November 21: #398 to `staging`, #399 and #400 to `main`, and
   `claude/gallant-brahmagupta-ksedm4` is out of `STAGING_REFS` in `scripts/wiki/content.mjs`.
2. **His in Figma:** publish the BONES library and accept the update in (v1) BATTLE and (v3)
   COMIC. The site's Figma pictures (`apps/bones/public/figma/`) were exported again on December
   5, 2026, in the NDG faces, and the link preview (`apps/bones/public/share.png`) was drawn again
   in them the same day: `docs/handoff/2026-12-05-bones-pictures-in-ndg.md`.
3. **Still his to settle:** whether Book keeps its slot, whether Extra large goes past 140, a
   prose role in `tokens.type` for the Light, and whether the fonts leave with the public export.
4. **The book, last:** he passes the Procreate files with live type back and the PP lettering is
   swapped for NDG Comic. **Not proven:** whether a `.procreate` file's live type can be re-pointed
   from outside Procreate has not been tried. Test it on one file before counting on it; the
   fallback is that he changes the font in Procreate with the TTFs installed.

## His decisions

1. **The comic face is built, not hand-lettered.** A sheet of his own
   lettering could still replace it through the vectorizer.
2. **The sans's shoulders are slightly squared**, as Helvetica's are. One
   number (`k` in `sans.py`) makes them round. Its terminals are level since
   0.200.
3. **The sans's figures are not all one width:** the 1 is narrow, so a number
   in a sentence does not gap, and `tabular-nums` asks for a full-width 1
   since 0.400. The mono's are one width, as are the pixel's.
4. **The lettering face sits its dashes on the middle of the capitals,** and
   has more cuts than the three in use, since each is only a line of numbers.
5. **The pixel draft's details** (the pip zero, the open 4, the serifed I, the
   weight). The mono carries the pip zero too.
6. **The character set** is the same 210 to 220 glyphs in every face. No wider
   Latin, Greek or Cyrillic.
