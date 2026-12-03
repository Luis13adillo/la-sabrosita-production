# La Sabrosita — QR codes for printing · 2026-12-03

Design 3 (CONO), one design on all three pieces.
Every code opens **https://lasabrositaicecreamandsnacks.com/menu**

## Read this before you print

The `/menu` page **is not live yet**. The codes are correct and final — the
address they carry will not change — but the page they open has to be put on the
site before a customer scans one. Printing now is fine. Handing them out is not,
until the page is up.

## The files

| File | Paper | Code | Scan it from |
| --- | --- | --- | --- |
| `LS_QR_window-decal.pdf` | 8.5 × 11 in (US Letter) | 150 mm | 1.5 m, through glass |
| `LS_QR_counter-card.pdf` | 5 × 7 in | 60 mm | 0.6 m, across the counter |
| `LS_QR_table-tent.pdf` | 4 × 6 in | 40 mm | 0.4 m, sitting down |

Each also comes as a 300 dpi PNG (`*_300dpi.png`) for anyone who cannot take a
PDF, and `site/public/_print/*-code-only.svg` is the bare code as vector art for
a sign shop that wants to drop it into their own layout.

The window decal is on Letter on purpose: you can print it on an ordinary
printer today. A sign shop can scale the same PDF up — it is vector, so it does
not get blurry.

## Why the codes are these sizes

A QR code is readable from about **ten times its own width**. The scanning
distance for each piece set the code, and the code set the paper. `build-qr.mjs`
refuses to build a piece whose code is too small for its distance, so a size can
never quietly drift below what it needs.

## How we know they work

`node site/scripts/verify-qr.mjs` decodes the finished artwork — not the data
that went into it — and checks the text that comes out. 24 checks, all passing:
each piece is read from its printed panel at four resolutions, and from the whole
card at the four picture sizes a phone camera realistically gives you.

Run it again any time the artwork changes. It exits non-zero if any code does
not decode to the menu.

## Rebuilding

```
cd site
node scripts/build-qr.mjs          # writes public/_print/*.html
# then render with Chrome, see the commands in the session notes
node scripts/verify-qr.mjs         # must print "Every piece decodes to the menu"
```

Colours come from `brand/brand.json` and the address from
`brand/business.json`. Nothing is typed by hand, so if the palette or the domain
changes, the pieces follow.
