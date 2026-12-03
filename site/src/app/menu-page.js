/**
 * THE IN-SHOP MENU BOARD'S WIRING — /menu and /en/menu only.
 *
 * The home page's grid.js builds chapter sections with their own heads, counts
 * and saturated fields, because that is what the approved home page asks for.
 * This page asks for something else: a plain cream list under coloured headings,
 * which is the design the client picked. So the layout is built here instead of
 * being fought out of grid.js with overrides.
 *
 * WHAT IS NOT REBUILT HERE, AND THAT IS THE POINT:
 *   - the product card            src/app/card.js, untouched
 *   - opening a product           src/app/detail.js, untouched
 *   - the reveal                  src/app/motion.js, untouched
 *   - search, accents folded      `matches` in src/app/data.js
 *   - the URL's memory            src/app/url-state.js
 *
 * It also dispatches the same `grid:render` event the home page's grid does,
 * with the same shape, because detail.js listens for it to learn what order to
 * walk when someone taps "next" — see the comment in detail.js. A second event
 * name here would have been a second answer to a question that already has one.
 */
import { card } from './card.js';
import { detail } from './detail.js';
import { reveal } from './motion.js';
import { categories, categoryLabel, items, matches, t } from './data.js';
import { readState, writeState } from './url-state.js';

const root = document;
const host = root.querySelector('[data-grid]');
const tabsEl = root.querySelector('[data-filters]');
const countEl = root.querySelector('[data-count]');
const emptyEl = root.querySelector('[data-empty]');
const resetEl = root.querySelector('[data-reset]');
const searchEl = root.querySelector('[data-search]');

/* menu.json names each category's accent; tokens.css owns the value behind the
   name. Nothing in this file is a colour — these are token names, looked up by
   data, exactly as card.js does it. */
const ACCENT = {
  hotPink: '--c-hot-pink-rgb',
  electricBlue: '--c-electric-blue-rgb',
  deepPurple: '--c-deep-purple-rgb',
  sunnyYellow: '--c-sunny-yellow-rgb',
};
const accentOf = (cat) => ACCENT[cat.accent];

/* Sunny yellow is the one accent that cannot carry white text: measured against
   cream it is a 23% luminance step, and against white it is worse. A pill in
   that colour takes the dark ink instead. This is the same rule the QR
   generator applies to module colour — stated once per surface, because the two
   surfaces are printed and screen and share no code. */
const DARK_INK_ON = new Set(['sunnyYellow']);

let category = 'all';
let query = '';
let restored = false;

const visible = () => items.filter(
  (i) => (category === 'all' || i.category === category) && matches(i, query),
);

function buildTabs() {
  const mk = (id, label, accent) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'board__tab';
    b.dataset.cat = id;
    b.textContent = label;
    if (accent) {
      b.style.setProperty('--tab', `var(${accent})`);
      if (DARK_INK_ON.has(id === 'all' ? '' : accent)) b.classList.add('is-dark');
    }
    b.setAttribute('aria-pressed', String(id === category));
    b.addEventListener('click', () => setCategory(id));
    return b;
  };
  tabsEl.append(mk('all', t('filterAll'), null));
  for (const c of categories) {
    const b = mk(c.id, categoryLabel(c), accentOf(c));
    if (DARK_INK_ON.has(c.accent)) b.classList.add('is-dark');
    tabsEl.append(b);
  }
}

function render() {
  const shown = visible();
  host.textContent = '';

  /* One section per category that still has something in it. A heading for an
     empty category is a promise the page cannot keep. */
  let n = 0;
  for (const c of categories) {
    const mine = shown.filter((i) => i.category === c.id);
    if (!mine.length) continue;

    const sec = document.createElement('section');
    sec.className = 'board__cat';
    sec.dataset.cat = c.id;
    sec.style.setProperty('--accent', `var(${accentOf(c)})`);

    const h = document.createElement('h2');
    h.className = 'board__cat-t';
    h.id = c.id;
    h.textContent = categoryLabel(c);

    const count = document.createElement('span');
    count.className = 'board__cat-n';
    count.textContent = t('itemsCount', { n: mine.length });
    h.append(' ', count);

    const g = document.createElement('div');
    g.className = 'board__grid';
    for (const item of mine) {
      const el = card(item, n++);
      el.querySelector('.card__hit').addEventListener('click', () => view.open(item.id));
      g.append(el);
    }
    sec.append(h, g);
    host.append(sec);
  }

  const filtering = category !== 'all' || query !== '';
  emptyEl.hidden = shown.length > 0;
  countEl.textContent = t('resultsCount', { n: shown.length, total: items.length });
  /* Shown on the page only while something is filtering; always announced. */
  countEl.classList.toggle('is-on', filtering);

  for (const b of tabsEl.children) {
    b.setAttribute('aria-pressed', String(b.dataset.cat === category));
  }

  /* Same event, same shape, as the home page's grid — detail.js reads it to
     learn which products "next" and "previous" should walk. */
  root.dispatchEvent(new CustomEvent('grid:render', { detail: { shown } }));
  reveal(root);
  if (restored) writeState({ cat: category, q: query });
}

function setCategory(id) {
  category = id;
  render();
}

const view = detail(root);
buildTabs();

if (searchEl) {
  searchEl.addEventListener('input', () => { query = searchEl.value.trim(); render(); });
  /* Escape empties the field, which is what puts all 45 back. `type=search`
     does this on its own in some browsers and not others, so it is done here
     for all of them — the same reason main.js does it. */
  searchEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !searchEl.value) return;
    searchEl.value = '';
    query = '';
    render();
  });
}

if (resetEl) {
  resetEl.addEventListener('click', () => {
    category = 'all';
    query = '';
    if (searchEl) searchEl.value = '';
    render();
    if (searchEl) searchEl.focus();
  });
}

// Restore whatever the URL carries, then keep it up to date — this is what
// carries a customer's place across the language switch.
const start = readState();
if (start.q && searchEl) { searchEl.value = start.q; query = start.q; }
if (start.cat && start.cat !== 'all') category = start.cat;
render();
restored = true;
writeState({ cat: category, q: query });
