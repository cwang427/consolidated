# ConsoliDated: how it looks, and why

A private journal for two people on two iPhones. Their photos are the design; the app stays
out of the way.

## The four rules

1. **Color comes only from the photos.** The app itself is black on white. A memory takes one
   color from its cover photo, and in Days the header and bottom bar take the color of the
   memory on screen.
2. **A frame means something is waiting** for you to do or write: the next dated idea, your
   reflection, a field, a page with no photos yet, today on the calendar.
3. **Bold is where you are; an underline is something to tap.** The main action on a screen is
   a solid block. Buttons that float over a photo are round.
4. **Photos, then the name, then the facts.** Words under a picture read as its caption, so all
   of a day's photos come before its name. No small labels above titles, and no headings built
   as a count.

Also fixed: no hearts or couples-app imagery, no emoji in the app's own words (yours are left
alone), and the calendar mark says **JUL 19**.

## Values

All of these are variables in `:root` at the top of `index.html`. Change them there, and here.

| Color | Value | Used for |
|---|---|---|
| `--paper`, `--ink` | `#fff`, `#111` | the app itself |
| `--g`, `--k` | paper and ink, unless a photo sets them | ground and text of whatever is being drawn |
| `--quiet` | `.74` opacity | secondary text, on any ground |
| `--rule` | `#0000002e` | hairline between rows on white |

| Type | Size | Role |
|---|---|---|
| `--fs-pick` | 58px | the answer in "Pick one for us"; the only size that steps down for long names |
| `--fs-page` | 40px | the name a page is about, the next idea, empty states |
| `--fs-name` | 26px | a name in a list: ideas, memories, months, settings |
| `--fs-say` | 22px | reflections, form headers |
| `--fs-l` | 17px | tabs, notes, idea details, buttons |
| `--fs-m` | 15px | facts, labels, links |
| `--fs-s` | 13px | the smallest anything goes |

One family, `--font`: **Radio Canada Big** (Google Fonts), in 400, 500, and 700.

| Shape and rhythm | Value | |
|---|---|---|
| `--gutter` | 16px | page margin |
| `--gap` | 2px | between photos |
| `--edge` | 2px | frames |
| `--tap` | 44px | smallest tap target |
| `--bar` | 56px | bottom bar |
| `--wide` | 560px | widest the column gets |

Corners are square, apart from round buttons over photos and the dots on maps.

## Color from a photo

`readTone()` finds the photo's strongest hue and how bright it is; `toneFor()` turns that into
a ground and a text color at one of three depths. It works in OKLCH, so every hue lands at a
similar lightness, and text stays at 4.5:1 or better. A nearly grey photo gets a nearly grey
page. Nothing is stored: it is worked out each time the app opens.

## Screens

| Where | What it holds |
|---|---|
| **Ideas** | categories, the next dated idea in the frame, other dated ideas, Someday (with "Pick one for us"), Done |
| **Journal: Days** | every memory, newest first, led by its photo |
| **Journal: Year** | month calendars back to the first memory, photos on the days you went out; a day with no photos is a bold, underlined number |
| **Journal: Photos** | collections, then every photo |
| **Journal: Map** | your places as photos, ideas as rings, both homes |
| **A memory, an idea, a collection** | full-screen pages with Edit and Close floating at the top |
| **Settings** | home bases, trash, backup, account, version; opened from the header. A number on the gear, and beside Trash, is how many deletions wait for your yes |

**+** adds whatever the screen holds: an idea, a date, or photos.

Photos are never cropped to fit a row (`rowsOf()`); each row is cut to the photos' own shapes.
The exceptions are small squares: calendar days, search results, map pins, collection covers,
and arrange mode.

## On the map

| Mark | Means |
|---|---|
| Photo, 46px, standing on its spot | a place you've been; a number means that many places close together |
| Black ring | an idea |
| Numbered black dot | a stop, in order |
| Black label with a house | a home base; only the house when the two names would collide |
| Dashed black line | the route between stops |

Tiles are free OpenStreetMap ones, shown in grey. Styled tiles need a paid provider.

## Motion

Pages rise 18px as they open, overlays fade, and color changes ease over 350ms. All of it is
off when the phone asks for reduced motion.

## Limits

- Fields are at least 16px, or iOS zooms the page.
- Fonts must be on Google Fonts, and nothing may need a paid service.
- There is no dark mode: it would need its own rules for color from photos.
- Design at 390×844; check 360 wide and sideways.
- Always check the awkward cases: no photos, an 80-character name, 20 photos, a long
  reflection, nothing found, a photo that won't load.
