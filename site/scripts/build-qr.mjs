#!/usr/bin/env node
/**
 * THE PRINTED QR PIECES — counter card, window decal, table tent.
 *
 * One design (the sheet's direction 3, "CONO", the one the client picked),
 * three physical sizes. Not three designs: three different-looking codes on one
 * counter read as three different shops.
 *
 * ===========================================================================
 * THE ONE NUMBER THAT DECIDES EVERYTHING: HOW BIG THE CODE IS.
 * ===========================================================================
 * A QR code is readable from roughly TEN TIMES its own width. So the piece's
 * scanning distance sets the code's size, and the code's size sets the paper:
 *
 *     code width >= scanning distance / 10
 *
 * Each piece below states the distance it is designed for and derives the code
 * from it, rather than carrying a size somebody liked the look of. The check at
 * the bottom fails the build if any piece drops under its own minimum.
 *
 * WHY ERROR CORRECTION Q AND NOT H. H recovers 30% and would be the obvious
 * choice for something that will be touched, splashed and sun-faded — but it
 * also pushes this URL from 33 modules to 41, and at a fixed physical size more
 * modules means each one is SMALLER, which is the thing that actually breaks a
 * scan. Q recovers 25%, which covers the centre glyph (a 7x7 hole in a 33x33
 * grid is 4.5% of the modules) with a wide margin left over for wear.
 *
 * WHY THE CODE SITS ON ITS OWN WHITE PANEL. The card is hot pink, which is the
 * point — it is what carries across a shop. But a scanner reads light and dark,
 * not colour, and pink against purple is a weak step. The panel means the thing
 * the phone looks at is always maximum contrast, whatever the card around it is
 * doing.
 *
 * Run: node scripts/build-qr.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QR from 'qrcode';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..');
const REPO = path.resolve(SITE, '..');
const OUT = path.join(SITE, 'public/_print');

/* Brand values are READ, never typed — same rule as the website. */
const brand = JSON.parse(fs.readFileSync(path.join(REPO, 'brand/brand.json'), 'utf8'));
const biz = JSON.parse(fs.readFileSync(path.join(REPO, 'brand/business.json'), 'utf8'));
const P = brand.color.palette;

/* The address the code opens. Built from brand/business.json, so the printed
   piece and the website's own canonical tag cannot disagree — if the domain
   ever changes, both follow. No trailing slash: it is going on a printed card,
   where a stray slash is a thing a person has to read. */
const ORIGIN = (process.env.SITE_ORIGIN || biz.presence.website).replace(/\/+$/, '');
const TARGET = `${ORIGIN}/menu`;

/* ------------------------------------------------------------------ the code */

const QUIET = 4;                       // modules of clear space; below 4, scanners miss it
const ECC = 'Q';

function matrix(text) {
  const q = QR.create(text, { errorCorrectionLevel: ECC });
  return { n: q.modules.size, at: (r, c) => !!q.modules.data[r * q.modules.size + c] };
}

const isFinder = (r, c, n) =>
  (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

/**
 * The code as SVG, in its own 0..span user space so the caller can scale it to
 * any physical size by setting width/height in millimetres.
 */
function qrSvg({ text = TARGET, hole = 7, fg = P.deepPurple.hex, eye = P.hotPink.hex } = {}) {
  const { n, at } = matrix(text);
  const span = n + QUIET * 2;
  const gap = 0.08;                    // breathing room between modules, in module units
  const h0 = (n - hole) / 2;
  const h1 = h0 + hole;

  let body = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!at(r, c) || isFinder(r, c, n)) continue;
      if (hole > 0 && r >= h0 - 0.5 && r < h1 + 0.5 && c >= h0 - 0.5 && c < h1 + 0.5) continue;
      const x = (QUIET + c + gap / 2).toFixed(3);
      const y = (QUIET + r + gap / 2).toFixed(3);
      const s = (1 - gap).toFixed(3);
      body += `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(0.3 * (1 - gap)).toFixed(3)}"/>`;
    }
  }

  let eyes = '';
  for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const x = QUIET + c;
    const y = QUIET + r;
    eyes += `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="${eye}" stroke-width="1"/>`;
    eyes += `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="${eye}"/>`;
  }

  return {
    span,
    svg: (mm) => `<svg xmlns="http://www.w3.org/2000/svg" width="${mm}mm" height="${mm}mm" ` +
      `viewBox="0 0 ${span} ${span}" shape-rendering="geometricPrecision">` +
      `<rect width="${span}" height="${span}" fill="#FFFFFF"/>` +
      `<g fill="${fg}">${body}</g>${eyes}</svg>`,
    modules: n,
  };
}

/* The cone from the logo, drawn rather than cropped: at 7 modules across it is
   a few millimetres on the table tent, and the mascot's line work turns to mush
   at that size while three flat shapes stay legible. */
const cone = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <path d="M38 56 L62 56 L50 92 Z" fill="${P.sunnyYellow.hex}" stroke="${P.deepPurple.hex}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="42" cy="44" r="15" fill="${P.electricBlue.hex}" stroke="${P.deepPurple.hex}" stroke-width="4"/>
  <circle cx="59" cy="42" r="15" fill="${P.hotPink.hex}" stroke="${P.deepPurple.hex}" stroke-width="4"/>
</svg>`;

const ribbon = `<svg viewBox="0 0 330 64" preserveAspectRatio="none" aria-hidden="true">
  <path fill="${P.electricBlue.hex}" stroke="#FFFFFF" stroke-width="5"
        d="M18 6 h294 l-16 26 l16 26 H18 l16-26 Z"/></svg>`;

/* ------------------------------------------------------------------- pieces */

const PIECES = [
  {
    id: 'window-decal',
    title: 'Window decal',
    paper: [215.9, 279.4],            // US Letter, so it can be printed on any printer
    distance: 1500,                   // read from outside the glass, about 1.5 m away
    code: 150,
    logo: 86,
  },
  {
    id: 'counter-card',
    title: 'Counter card',
    paper: [127, 177.8],              // 5 x 7 in
    distance: 500,                    // across the counter
    code: 60,
    logo: 42,
  },
  {
    id: 'table-tent',
    title: 'Table tent',
    paper: [101.6, 152.4],            // 4 x 6 in, folds to a tent
    distance: 300,                    // arm's length, sitting down
    code: 40,
    logo: 30,
  },
];

/* TWO WORDS, NOT A SENTENCE. This is the line from the approved design, and the
   first attempt replaced it with the full bilingual "ESCANEA EL MENÚ · SCAN THE
   MENU" — which wrapped to three lines inside a ribbon sized for one, pushed
   the stack past the bottom of the page, and printed the decal with its words
   cut off. A ribbon is a fixed shape; the words that go in it are part of the
   shape. */
const SAY = 'ESCANEA · SCAN';

/* ---------------------------------------------------------------- the stack */
/* Every piece is one vertical stack — logo, panel, ribbon, address — and the
   paper is a fixed height. So the stack is MEASURED here rather than trusted,
   and the logo is shrunk until it fits. Laying it out in CSS and hoping is how
   the first decal ran off the page. */
const MARGIN = 10;                    // mm of paper left clear top and bottom
const LOGO_FLOOR = 24;                // below this the mark stops being legible

function layout(p) {
  const panelPad = p.code * 0.055;
  const gap = p.code * 0.05;
  const ribbon = p.code * 0.15;
  const url = p.code * 0.05;
  const fixed = (p.code + panelPad * 2) + ribbon + url + gap * 3;
  const room = p.paper[1] - MARGIN * 2 - fixed;

  if (room < LOGO_FLOOR) {
    throw new Error(
      `${p.id}: a ${p.code}mm code needs ${(fixed + LOGO_FLOOR + MARGIN * 2).toFixed(0)}mm of ` +
      `${p.paper[1]}mm paper once the mark, the ribbon and the address are on it. ` +
      `Use taller paper or a shorter scanning distance.`);
  }
  const logo = Math.min(p.logo, room);
  return { panelPad, gap, ribbon, url, logo, used: fixed + logo + MARGIN * 2 };
}

const logoData = (() => {
  const file = path.join(SITE, 'public/brand/logo.png');
  if (!fs.existsSync(file)) {
    throw new Error('public/brand/logo.png is missing — run scripts/build-site.mjs first');
  }
  return `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
})();

const code = qrSvg();

fs.mkdirSync(OUT, { recursive: true });

const page = (p, L) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>La Sabrosita — ${p.title}</title>
<link rel="stylesheet" href="/styles/fonts.css">
<style>
  @page { size: ${p.paper[0]}mm ${p.paper[1]}mm; margin: 0; }
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${p.paper[0]}mm;height:${p.paper[1]}mm}
  body{background:${P.hotPink.hex};display:flex;flex-direction:column;
       align-items:center;justify-content:center;gap:${L.gap}mm;
       padding:${MARGIN}mm ${MARGIN}mm;
       font-family:Fredoka,'Trebuchet MS',Verdana,sans-serif;
       /* Without this a browser drops the pink on the way to the printer and
          the shop gets a white card with a code on it. */
       -webkit-print-color-adjust:exact;print-color-adjust:exact}
  .logo{width:${L.logo}mm;height:auto;display:block;flex:none}
  .panel{background:#FFFFFF;border-radius:${p.code * 0.075}mm;padding:${L.panelPad}mm;
         box-shadow:0 ${p.code * 0.012}mm ${p.code * 0.05}mm rgba(0,0,0,.18);flex:none}
  .qrhold{position:relative;width:${p.code}mm;height:${p.code}mm}
  .qrhold > svg.code{position:absolute;inset:0;display:block}
  .cone{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
        width:${p.code * 0.15}mm;height:${p.code * 0.15}mm;
        background:#FFFFFF;border-radius:50%;padding:${p.code * 0.01}mm}
  .cone svg{width:100%;height:100%;display:block}
  /* The ribbon sizes to its words rather than the words being squeezed into a
     fixed ribbon — the shape stretches, the two words never wrap. */
  .ribbon{position:relative;display:inline-grid;place-items:center;flex:none;
          height:${L.ribbon}mm;padding:0 ${L.ribbon * 1.1}mm}
  .ribbon svg{position:absolute;inset:0;width:100%;height:100%}
  .ribbon span{position:relative;color:#FFFFFF;font-weight:600;white-space:nowrap;
               font-size:${L.ribbon * 0.42}mm;letter-spacing:.05em;line-height:1}
  .url{color:#FFFFFF;font-size:${L.url * 0.8}mm;letter-spacing:.02em;font-weight:400;
       white-space:nowrap;flex:none}
</style></head><body>
  <img class="logo" src="${logoData}" alt="La Sabrosita">
  <div class="panel"><div class="qrhold">
    ${code.svg(p.code).replace('<svg ', '<svg class="code" ')}
    <div class="cone">${cone}</div>
  </div></div>
  <div class="ribbon">${ribbon}<span>${SAY}</span></div>
  <p class="url">${TARGET.replace(/^https?:\/\//, '')}</p>
</body></html>`;

const report = [];
for (const p of PIECES) {
  const min = p.distance / 10;
  if (p.code < min) {
    throw new Error(
      `${p.id}: a ${p.code}mm code cannot be read from ${p.distance}mm. ` +
      `Needs at least ${min}mm, or a shorter scanning distance.`);
  }
  if (p.code + MARGIN * 2 > p.paper[0]) {
    throw new Error(`${p.id}: a ${p.code}mm code leaves no side margin on ${p.paper[0]}mm paper`);
  }
  const L = layout(p);
  fs.writeFileSync(path.join(OUT, `${p.id}.html`), page(p, L));
  /* The bare code on its own, vector, for a sign shop that wants to place it in
     their own artwork rather than print ours. */
  fs.writeFileSync(path.join(OUT, `${p.id}-code-only.svg`), code.svg(p.code));
  report.push({
    piece: p.id,
    paper: `${p.paper[0]} x ${p.paper[1]} mm`,
    code: `${p.code} mm`,
    readableFrom: `${(p.code * 10 / 1000).toFixed(1)} m`,
    designedFor: `${(p.distance / 1000).toFixed(1)} m`,
    moduleSize: `${(p.code / code.span).toFixed(2)} mm`,
    logo: `${L.logo.toFixed(0)} mm`,
    pageUsed: `${L.used.toFixed(0)} of ${p.paper[1]} mm`,
  });
}

fs.writeFileSync(path.join(OUT, 'qr.json'), JSON.stringify({
  _generated: 'scripts/build-qr.mjs — do not hand-edit',
  target: TARGET,
  errorCorrection: ECC,
  modules: code.modules,
  withQuietZone: code.span,
  quietZoneModules: QUIET,
  pieces: report,
}, null, 2) + '\n');

console.log(`QR -> ${TARGET}`);
console.log(`ECC ${ECC}, ${code.modules}x${code.modules} modules (${code.span} with the quiet zone)`);
console.table(report);
