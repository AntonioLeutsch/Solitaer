// Kartenvorderseiten als HTML + eigene SVG-Symbole. Die Optik kommt aus styles.css.
import { DOG_SYMBOLS, DOGS } from './dogs';
import { rankOf, suitOf } from './game';

export const DESIGNS = [
  { id: 'klassik', name: 'Klassik' },
  { id: 'klar', name: 'Klar' },
  { id: 'nacht', name: 'Nacht' },
  { id: 'botanik', name: 'Botanik' },
  { id: 'hunde', name: 'Hunde' },
] as const;

export type DesignId = (typeof DESIGNS)[number]['id'];

const SUITS = ['spade', 'heart', 'diamond', 'club'];
const LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'];
const NAMES = ['Pik', 'Herz', 'Karo', 'Kreuz'];

export const cardName = (id: number) => `${NAMES[suitOf(id)]} ${LABELS[rankOf(id) - 1]}`;

export const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0">
<symbol id="s-spade" viewBox="0 0 100 100"><path d="M50 4C38 24 8 40 8 62c0 13 10 22 21 22 7 0 13-3 17-9-1 10-4 16-10 21h28c-6-5-9-11-10-21 4 6 10 9 17 9 11 0 21-9 21-22C92 40 62 24 50 4z"/></symbol>
<symbol id="s-heart" viewBox="0 0 100 100"><path d="M50 92C36 76 6 58 6 33 6 18 17 8 30 8c9 0 16 5 20 13C54 13 61 8 70 8c13 0 24 10 24 25 0 25-30 43-44 59z"/></symbol>
<symbol id="s-diamond" viewBox="0 0 100 100"><path d="M50 3C62 21 74 36 89 50 74 64 62 79 50 97 38 79 26 64 11 50 26 36 38 21 50 3z"/></symbol>
<symbol id="s-club" viewBox="0 0 100 100"><path d="M50 5c-12 0-21 9-21 21 0 6 2 10 5 14-2-1-5-2-8-2-12 0-21 9-21 21s9 21 21 21c8 0 15-4 19-11-1 13-4 21-10 27h30c-6-6-9-14-10-27 4 7 11 11 19 11 12 0 21-9 21-21s-9-21-21-21c-3 0-6 1-8 2 3-4 5-8 5-14 0-12-9-21-21-21z"/></symbol>
<symbol id="e-11" viewBox="0 0 100 100"><path d="M78 8C50 14 30 36 26 66l-10 24 6 3 10-21c26-2 46-24 46-64zM36 62c6-18 18-32 32-42C56 34 46 48 36 62z"/></symbol>
<symbol id="h-cap" viewBox="0 0 100 100"><path d="M10 74c0-28 18-40 40-40s36 12 38 34l8 6v10H10zM62 36C66 18 78 8 94 6 92 22 82 34 68 40z"/></symbol>
<symbol id="e-12" viewBox="0 0 100 100"><path d="M10 74l6-40 20 20 14-36 14 36 20-20 6 40zM12 80h76v10H12z"/><circle cx="16" cy="27" r="7"/><circle cx="50" cy="11" r="7"/><circle cx="84" cy="27" r="7"/></symbol>
<symbol id="e-13" viewBox="0 0 100 100"><path d="M46 2h8v9h9v8h-9v8c8-9 36-10 38 12 1 14-12 24-20 34H28C20 63 7 53 8 39c2-22 30-21 38-12v-8h-9v-8h9zM26 79h48v7H26zm0 11h48v7H26z"/></symbol>
${DOG_SYMBOLS}
</svg>`;

const use = (ref: string, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${ref}"/></svg>`;

// Pip-Positionen in Prozent [x, y]
const L = 27;
const C = 50;
const R = 73;
const PIPS: Record<number, [number, number][]> = {
  2: [[C, 14], [C, 86]],
  3: [[C, 14], [C, 50], [C, 86]],
  4: [[L, 14], [R, 14], [L, 86], [R, 86]],
  5: [[L, 14], [R, 14], [C, 50], [L, 86], [R, 86]],
  6: [[L, 14], [R, 14], [L, 50], [R, 50], [L, 86], [R, 86]],
  7: [[L, 14], [R, 14], [C, 32], [L, 50], [R, 50], [L, 86], [R, 86]],
  8: [[L, 14], [R, 14], [C, 32], [L, 50], [R, 50], [C, 68], [L, 86], [R, 86]],
  9: [[L, 12], [R, 12], [L, 37], [R, 37], [C, 50], [L, 63], [R, 63], [L, 88], [R, 88]],
  10: [[L, 12], [R, 12], [C, 25], [L, 37], [R, 37], [L, 63], [R, 63], [C, 75], [L, 88], [R, 88]],
};

export function faceHTML(id: number, design: DesignId): string {
  const rank = rankOf(id);
  const suit = `s-${SUITS[suitOf(id)]}`;
  const corner = `<div class="corner"><b>${LABELS[rank - 1]}</b>${use(suit)}</div>`;
  let body: string;

  if (design === 'hunde') {
    const dog = use(`d-${DOGS[suitOf(id)]}`, 'dog');
    // Bildkarten tragen Kappe (B), Diadem (D) oder Krone (K)
    body = rank > 10 ? `<div class="court">${use(rank === 11 ? 'h-cap' : `e-${rank}`, 'hat')}${dog}</div>` : `<div class="big">${dog}</div>`;
  } else if (design === 'klar') {
    body = `<div class="big">${use(rank > 10 ? `e-${rank}` : suit)}</div>`;
  } else if (rank > 10) {
    body = `<div class="court">${use(`e-${rank}`, 'emblem')}${use(suit, 'mini')}</div>`;
  } else if (rank === 1 || design === 'nacht') {
    body = `<div class="big">${use(suit)}</div>`;
  } else {
    body = `<div class="pips">${PIPS[rank]
      .map(([x, y]) => `<i style="left:${x}%;top:${y}%"${y > 50 ? ' class="flip"' : ''}>${use(suit)}</i>`)
      .join('')}</div>`;
  }
  return corner + body;
}
