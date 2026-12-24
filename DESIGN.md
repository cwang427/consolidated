# ConsoliDated: how it looks, and why

A private journal for two people on two iPhones. It should feel like home: a kitchen wall with a
calendar on it, and the prints you've stuck up. Warm, relaxed, and sincere, never businesslike.

## The rules

1. **Three shapes say what a thing does.** A filled pill with an edge under it is a button. A row
   with an arrow opens something. Anything else is only text or a picture, and does nothing. Round
   means you can tap it; paper has crisp corners.
2. **The page never gets longer with the years.** Dates show one year at a time, in months, and one
   button reaches any other month. Nothing scrolls sideways.
3. **You find a day by when it was, what it looked like, and what you did.** So every date shows its
   day, its photo, and its title together, everywhere it appears.
4. **One strong color.** Cranberry marks the main action, where you are, and calendar bands. The
   photos supply all the rest.
5. **Every word and mark earns its place.** It stays only if someone would lose something without
   it. A name that needs explaining gets a better name, never a subtitle. `tests/words.json`
   lists every word that passed, and why each line of explanation did.
6. **A sheet of paper is there to hold words.** A list, a note, a month. Photos and maps are paper
   already, so they lie straight on the wall, and small facts share one sheet instead of having one
   each.

Also fixed: no hearts or couples-app imagery, no emoji in the app's own words (yours are left
alone), no small labels above titles, no heading built as a count, no serifs or handwriting, and
the calendar mark says **JUL 19**.

## Values

All of these are variables in `:root` at the top of `index.html`. Change them there, and here.

| Color | Value | Used for |
|---|---|---|
| `--wall` | `#f8e2a6` | the page behind everything |
| `--paper` | `#fffaf0` | sheets of paper, forms, the bottom bar, and buttons on the wall |
| `--ink`, `--soft` | `#43302a`, `#735a4c` | text, and secondary text |
| `--red`, `--red-edge` | `#a3333d`, `#742029` | the main action and its edge, where you are, calendar bands |
| `--fill`, `--edge` | `#fbe9bd`, `#dcb865` | a button on paper, and the edge under every button |
| `--line` | `#ecdfc6` | the line between rows |
| `--kraft` | `#c08f63` | the corners holding a page's first photo |

`--btn` is a button's face: paper on the wall, `--fill` on paper. A container sets it, so the same
button is right in both places.

| Type | Size | Role |
|---|---|---|
| `--fs-hero` | 78px | the day of the next date |
| `--fs-day` | 41px | the day on a date's page |
| `--fs-xl` | 29px | a page's own name |
| `--fs-l` | 21.5px | headings, day numbers under photos |
| `--fs-m` | 17.5px | everything you read |
| `--fs-s` | 14.5px | names under small prints, facts, counts |

One family, `--font`: **Fredoka** (Google Fonts), in 400 and 600. It is round and even, with no
thin strokes or curled ends. Buttons are 16 to 17.5px.

| Shape and rhythm | Value | |
|---|---|---|
| `--gutter` | 14px | page margin |
| `--round` | 5px | corners of a sheet of paper |
| `--tap` | 44px | smallest tap target, and the height of a pill |
| `--bar` | 66px | bottom bar |
| `--wide` | 560px | widest the column gets |

## Things from the wall

| Thing | Means |
|---|---|
| Calendar page with a cranberry band | a month of dates, the next dated idea, or JUL 19 |
| Nail and string | what hangs from it is the one thing to look at: the next date, or the idea just picked |
| White print | a photo, or a map |
| Print with kraft corners | the photo that leads a page |
| Small pile of prints | a collection |
| Kraft envelope | your partner has written; share yours to open it |
| Soccer ball, chair | the two of you, by your notes and on your homes |

## Screens

| Where | What it holds |
|---|---|
| **Ideas** | the next dated idea on its calendar page, other dated ones, Someday (with filters and "Pick one for us"), Done |
| **Journal: Dates** | one year of months, newest first; the month button names where you are and goes anywhere else |
| **Journal: Album** | photos that aren't from a date: collections, then Gallery, which holds the ones in no collection |
| **Journal: Map** | your places and ideas, and both homes |
| **A date, an idea, a collection** | full-screen pages with Back and Edit at the top |
| **Settings** | homes, trash, backup, account, version. A number on the gear is how many deletions wait for your yes |

Search is always at the top and covers every year. The middle button adds whatever the screen holds:
an idea, a date, or photos.

On a page, photos are never cropped (`rowsOf()`): each row is cut to the photos' own shapes. Small
prints are square, as are map pins and arrange mode.

## On the map

| Mark | Means |
|---|---|
| Small print, standing on its spot | a place you've been; a tag says how many dates, if more than one |
| White circle with a bulb | an idea |
| Numbered cranberry dot | a stop, in order; no number when there is only one |
| Dark label with a ball or a chair | a home; a small house when the two names would collide, and one house for both when they're closer still |
| Dashed cranberry line | the route between stops |

Tiles are free OpenStreetMap ones, warmed by a filter. Styled tiles need a paid provider.

## Motion

Pages rise 18px as they open, overlays fade, and a pressed button sinks 2px onto its edge. All of it
is instant when the phone asks for reduced motion.

## Limits

- Fields are at least 16px, or iOS zooms the page.
- Fonts must be on Google Fonts, and nothing may need a paid service.
- Text is 4.5:1 or better on every ground, and nothing but the map's credit is under 14px.
- There is no dark mode.
- Design at 390×844; check 360 wide, sideways, and a desktop window.
- Always check the awkward cases: no photos, an 80-character name, 20 photos, a long
  reflection, three years of dates, nothing found, a photo that won't load.
