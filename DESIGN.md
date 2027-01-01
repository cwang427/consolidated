# ConsoliDated: how it looks, and why

A private journal for two people on two iPhones. It should feel like home: a kitchen wall with a
calendar on it, and the prints you've stuck up. Warm, relaxed, and sincere, never businesslike.

## The rules

1. **Three shapes say what a thing does.** A dark outline is a button, and solid red is the main one.
   A row with an arrow opens something. Anything else is only text or a picture, and does nothing.
   A pill is only ever a label.
2. **The page never gets longer with the years.** Dates show one year at a time, in months, and one
   button reaches any other month. Nothing scrolls sideways.
3. **You find a day by when it was, what it looked like, and what you did.** So every date shows its
   day, its photo, and its title together, everywhere it appears.
4. **One strong color.** Tomato red marks the main action, where you are, and calendar bands. The
   wall is robin's egg blue, and the photos supply all the rest.
5. **Every word and mark earns its place.** It stays only if someone would lose something without
   it. A name that needs explaining gets a better name, never a subtitle. `tests/words.json`
   lists every word that passed, and why each line of explanation did.
6. **A sheet of paper is there to hold words.** A list, a note, a month. Photos and maps are paper
   already, so they lie straight on the wall, and small facts share one sheet instead of having one
   each.
7. **What stands out means something.** An unusual shape is used only where its meaning applies, and
   means the same thing every time. A ticket is for going out on an idea, so it is never just a nicer
   button.

Also fixed: no hearts or couples-app imagery, no emoji in the app's own words (yours are left
alone), no small labels above titles, no heading built as a count, no serifs or handwriting, and
the calendar mark says **JUL 19**.

## Values

All of these are variables in `:root` at the top of `index.html`. Change them there, and here.

| Color | Value | Used for |
|---|---|---|
| `--wall` | `#a3d0d1` | the page behind everything |
| `--paper` | `#ffffff` | sheets of paper, forms, the bottom bar, and the face of a button |
| `--ink`, `--soft` | `#17333b`, `#38565d` | text and the outline of a button, and secondary text |
| `--red`, `--red-deep` | `#c03a22`, `#8f2410` | the main action, where you are, calendar bands; the deeper one for words and small marks straight on the wall |
| `--edge`, `--line` | `#5c9094`, `#d8e6e7` | the line round a field, and the line between rows |
| `--fill`, `--blank` | `#dcedee`, `#e4eff0` | a patch behind a small mark on paper, and where a photo isn't |
| `--kraft` | `#c9a06f` | the corners holding a page's first photo |

| Type | Size | Role |
|---|---|---|
| `--fs-hero` | 78px | the day of the next date |
| `--fs-day` | 41px | the day on a date's page |
| `--fs-xl` | 29px | a page's own name |
| `--fs-l` | 21.5px | headings, day numbers under photos |
| `--fs-m` | 17.5px | everything you read |
| `--fs-s` | 14.5px | names of collections, facts, counts |

One family, `--font`: **Fredoka** (Google Fonts), in 400 and 600. It is round and even, with no
thin strokes or curled ends. Buttons are 16 to 17.5px.

| Shape and rhythm | Value | |
|---|---|---|
| `--gutter` | 14px | page margin |
| `--round`, `--corner` | 5px, 8px | corners of a sheet of paper, and of a button or a field, so the two line up |
| `--tap` | 44px | smallest tap target, and the height of a button |
| `--bar` | 66px | bottom bar |
| `--wide` | 560px | widest the column gets |

## Things from the wall

| Thing | Means |
|---|---|
| Ticket, with two bites and a tear line | going out on an idea: picking one, or having done it. Nothing else |
| Calendar page with a red band | a month of dates, the next dated idea, or JUL 19 |
| Nail and string | what hangs from it is the one thing to look at: the next date, or the idea just picked |
| White print | a photo on its own (Album, or an open page), or a map. A date in a list has no white edge: on a month's paper it only cost the photo room |
| Print with kraft corners | the photo that leads a page |
| Small pile of prints | a collection |
| Ring, filling in red, then a red tick | how far along a goal is, or this year's goals together |
| Kraft envelope | your partner has written; share yours to open it |
| Soccer ball, chair | the two of you, by your notes and on your homes |

## Screens

| Where | What it holds |
|---|---|
| **Ideas** | this year's goals as one row, the next dated idea on its calendar page, other dated ones, Someday in groups by kind, with "Pick one for us" beside its name, then Done |
| **Journal: Dates** | one year of months, newest first; the month button names where you are and goes anywhere else |
| **Journal: Album** | photos that aren't from a date: collections, then Gallery, which holds the ones in no collection |
| **Journal: Map** | your places and ideas, and both homes |
| **Goals** | one year's goals, ten at most, with the other years below |
| **A date, an idea, a goal, a collection** | full-screen pages with Back and Edit at the top |
| **Settings** | homes, trash, backup, account, version. A number on the gear is how many deletions wait for your yes |

Search is always at the top and covers every year. The middle button adds whatever the screen holds:
an idea, a date, or photos.

On a page, photos are never cropped (`rowsOf()`): each row is cut to the photos' own shapes. Small
ones are square, as are map pins and arrange mode. Dates stand two across wherever they're listed
(a month, a search, a place on the map), so you can find one by what it looked like. Collections
stand three across.

## On the map

| Mark | Means |
|---|---|
| Small print, standing on its spot | a place you've been; a tag says how many dates, if more than one |
| White circle with a bulb | an idea |
| Numbered red dot | a stop, in order; no number when there is only one |
| Dark label with a ball or a chair | a home; a small house when the two names would collide or a pin would cover one, and one house for both when they're closer still |
| Dashed red line | the route between stops |

Tiles are free OpenStreetMap ones, with their color turned down so the pins stand out. Styled tiles need a paid provider.

## Motion

Pages rise 18px as they open, and overlays fade. A pressed button darkens. All of it is instant when the phone asks for reduced motion.

## Limits

- Fields are at least 16px, or iOS zooms the page.
- Fonts must be on Google Fonts, and nothing may need a paid service.
- Text is 4.5:1 or better on every ground, a button's outline or face 3:1, and nothing but the map's credit is under 14px.
- There is no dark mode.
- Design at 390×844; check 360 wide, sideways, and a desktop window.
- Always check the awkward cases: no photos, an 80-character name, 20 photos, a long
  reflection, three years of dates, nothing found, a photo that won't load.
