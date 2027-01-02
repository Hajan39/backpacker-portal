# Design system

Colours and logo. Components, sizes and layout are in [ui-rules.md](ui-rules.md).

One set of colours with a meaning, defined in `src/theme.css` for light and dark
mode. Components use the names, never a shade such as `green-700`, so the two
modes cannot drift apart. `tests/unit/theme.test.ts` fails when a shade appears
or a pair below gets too little contrast.

## Colours

| Name | Use |
| --- | --- |
| `background`, `card`, `muted`, `muted-strong` | page, boxes, quiet areas, hover of quiet buttons |
| `foreground`, `muted-foreground` | text, secondary text |
| `border`, `input`, `ring` | decorative lines, edges of fields, focus |
| `primary` | evergreen: links, main buttons, what is selected |
| `accent` | clay: a highlight, not a second main colour |
| `gold` | paid adverts, and nothing else |
| `success`, `warning`, `danger`, `info` | states |

A coloured name has the same variants everywhere: `bg-X` with
`text-X-foreground` and `hover:bg-X-hover` for a filled button, `text-X` for
text on a page or box, `bg-X-soft` with `border-X-line` for a notice.
A state is never told by colour alone; an icon or words go with it.

## Measured contrast

WCAG 2.2 AA asks for 4.5 for text and 3 for edges of controls and focus.

| Front | Back | Light | Dark |
| --- | --- | --- | --- |
| foreground | background | 15.9 | 16.4 |
| foreground | card | 16.7 | 15.1 |
| muted-foreground | background | 6.1 | 8.5 |
| muted-foreground | card | 6.4 | 7.8 |
| muted-foreground | muted-strong | 5.2 | 5.8 |
| primary-text | background | 7.2 | 11.1 |
| primary-text | card | 7.6 | 10.3 |
| primary-text | primary-soft | 6.5 | 8.0 |
| primary-foreground | primary | 5.5 | 5.5 |
| primary-foreground | primary-hover | 7.6 | 7.6 |
| accent-text | card | 7.3 | 9.9 |
| accent-text | accent-soft | 6.4 | 8.3 |
| accent-foreground | accent | 5.2 | 5.7 |
| success-text | success-soft | 6.3 | 8.8 |
| warning-text | warning-soft | 6.8 | 9.7 |
| danger-text | danger-soft | 6.6 | 8.5 |
| info-text | info-soft | 7.4 | 8.4 |
| night-muted | night | 9.1 | 9.1 |
| night-primary | night | 9.9 | 9.9 |
| night-accent | night-soft | 8.1 | 8.1 |
| input | card | 3.5 | 4.2 |
| input | background | 3.3 | 4.5 |
| ring | card | 5.5 | 9.6 |
| ring | background | 5.2 | 10.4 |

`border` is decoration only and has no required contrast.

## Look

- Calm paper and stone surfaces, thin `border` lines, quiet shadows. The colour
  comes from photos, the main button and what is selected.
- One font, Inter, for headings too. It comes with the site; Thai, Chinese,
  Japanese and Korean letters come from the device. Headings are semibold
  with tight letters. A second colour in a heading is `text-primary`.
- The home page opens with a photo by the owner. `home-hero.tsx` and
  `scripts/build/boot-screen.ts` draw the same thing and change together.
  `index.html` asks for the photo first; the other pages do not load it.

## Fixed colours

These do not follow the mode, on purpose:

- `night*`: the footer and heroes with a photo are dark in both modes.
- White text and black veils over photos.
- Map tiles, flags, company logos, such as the "G" of Google, and photos of
  members.
- Print is always light.
- E-mails: mail clients do not share the mode; colours come from the light set.

## Modes

Light, dark or the system's choice, in settings and in the header menu. The
choice is kept in `localStorage.theme`; without it the site follows the system,
also when that changes. `THEME_SCRIPT` in `api/_site.ts` sets the class before
the first paint, on server-rendered pages too.

## Checks

- `tests/unit/theme.test.ts`: contrast, no shades, same colours on server pages.
- `tests/e2e/smoke-looks.spec.ts`: main pages in light, dark and system mode, on
  desktop and phone. `SCREENSHOTS=folder` keeps the pictures.
- `tests/e2e/smoke-a11y.spec.ts`: accessibility rules in both modes.

## Logo

- `public/icons/icon.svg`: the main symbol, white B on teal. Used in the header,
  as the app icon and as a profile picture.
- `public/icons/icon-small.svg`: the same with a plain pin and one road, for the
  browser tab. Use it below 40 px where there is no room for more.
- `public/brand/mark.svg`: without a background, for light surfaces;
  `mark-dark.svg` for dark ones; `mark-black.svg` and `mark-white.svg` in one
  colour, for stamps, engraving and one-colour print.
- Teal `#0f766e`, dark green `#04343b`, orange `#fda12b` for the pin only.
- After a change run `node scripts/marketing/render-icons.mjs` (icon files),
  `node scripts/marketing/render-images.mjs` (share card and posts),
  `node scripts/marketing/render-app-icons.mjs` and
  `node scripts/marketing/render-store-banner.mjs` (the apps).
