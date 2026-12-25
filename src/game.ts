// Reine Klondike-Logik ohne DOM. Alle Züge liefern einen neuen Zustand.

export interface Card {
  id: number; // 0..51
  up: boolean;
}

export type PileType = 'stock' | 'waste' | 'foundation' | 'tableau';

export interface PileRef {
  type: PileType;
  index: number;
}

export type DrawCount = 1 | 3;

export interface GameState {
  stock: Card[];
  waste: Card[];
  foundations: Card[][];
  tableau: Card[][];
  moves: number;
  score: number;
  drawCount: DrawCount;
  seed: number;
}

export interface Move {
  from: PileRef;
  index: number;
  to: PileRef;
}

export type Hint = Move | 'draw' | null;

/** 0 Pik, 1 Herz, 2 Karo, 3 Kreuz */
export const suitOf = (id: number) => Math.floor(id / 13);
/** 1 (Ass) bis 13 (König) */
export const rankOf = (id: number) => (id % 13) + 1;
export const isRed = (id: number) => suitOf(id) === 1 || suitOf(id) === 2;

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = () => Math.floor(Math.random() * 0xffffffff);

export function deal(seed: number, drawCount: DrawCount): GameState {
  const next = random(seed);
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const tableau = Array.from({ length: 7 }, (_, col) =>
    deck.splice(0, col + 1).map((id, row) => ({ id, up: row === col })),
  );
  return {
    stock: deck.map((id) => ({ id, up: false })),
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    moves: 0,
    score: 0,
    drawCount,
    seed,
  };
}

export function pileOf(state: GameState, ref: PileRef): Card[] {
  if (ref.type === 'stock') return state.stock;
  if (ref.type === 'waste') return state.waste;
  if (ref.type === 'foundation') return state.foundations[ref.index];
  return state.tableau[ref.index];
}

function fitsFoundation(id: number, pile: Card[]) {
  const top = pile[pile.length - 1];
  if (!top) return rankOf(id) === 1;
  return suitOf(top.id) === suitOf(id) && rankOf(id) === rankOf(top.id) + 1;
}

function fitsTableau(id: number, pile: Card[]) {
  const top = pile[pile.length - 1];
  if (!top) return rankOf(id) === 13;
  return top.up && isRed(top.id) !== isRed(id) && rankOf(id) === rankOf(top.id) - 1;
}

export function canPickUp(state: GameState, from: PileRef, index: number): boolean {
  const pile = pileOf(state, from);
  if (from.type === 'stock' || index < 0 || index >= pile.length || !pile[index].up) return false;
  return from.type === 'tableau' || index === pile.length - 1;
}

export function canMove(state: GameState, { from, index, to }: Move): boolean {
  if (!canPickUp(state, from, index)) return false;
  if (from.type === to.type && from.index === to.index) return false;
  const source = pileOf(state, from);
  const id = source[index].id;
  if (to.type === 'foundation') {
    return index === source.length - 1 && fitsFoundation(id, state.foundations[to.index]);
  }
  if (to.type === 'tableau') return fitsTableau(id, state.tableau[to.index]);
  return false;
}

const copy = (state: GameState): GameState => ({
  ...state,
  stock: [...state.stock],
  waste: [...state.waste],
  foundations: state.foundations.map((p) => [...p]),
  tableau: state.tableau.map((p) => [...p]),
});

export function applyMove(state: GameState, move: Move): GameState | null {
  if (!canMove(state, move)) return null;
  const next = copy(state);
  const source = pileOf(next, move.from);
  const cards = source.splice(move.index);
  pileOf(next, move.to).push(...cards);

  let points = 0;
  if (move.to.type === 'foundation' && move.from.type !== 'foundation') points += 10;
  if (move.from.type === 'waste' && move.to.type === 'tableau') points += 5;
  if (move.from.type === 'foundation' && move.to.type === 'tableau') points -= 15;
  const exposed = source[source.length - 1];
  if (move.from.type === 'tableau' && exposed && !exposed.up) {
    source[source.length - 1] = { ...exposed, up: true };
    points += 5;
  }
  next.moves++;
  next.score = Math.max(0, next.score + points);
  return next;
}

/** Karten ziehen; bei leerem Stapel wird der Ablagestapel umgedreht. */
export function draw(state: GameState): GameState | null {
  if (!state.stock.length && !state.waste.length) return null;
  const next = copy(state);
  if (!next.stock.length) {
    next.stock = next.waste.reverse().map((c) => ({ id: c.id, up: false }));
    next.waste = [];
    if (next.drawCount === 1) next.score = Math.max(0, next.score - 100);
  } else {
    const drawn = next.stock.splice(-next.drawCount).reverse();
    next.waste.push(...drawn.map((c) => ({ id: c.id, up: true })));
  }
  next.moves++;
  return next;
}

const foundationRefs = [0, 1, 2, 3].map((index): PileRef => ({ type: 'foundation', index }));
const tableauRefs = [0, 1, 2, 3, 4, 5, 6].map((index): PileRef => ({ type: 'tableau', index }));

/** Ein König ganz unten in einer Spalte bringt in einer leeren Spalte nichts. */
const pointless = (state: GameState, { from, index, to }: Move) =>
  from.type === 'tableau' && to.type === 'tableau' && index === 0 && !state.tableau[to.index].length;

/** Bestes Ziel beim Antippen einer Karte. */
export function bestMove(state: GameState, from: PileRef, index: number): Move | null {
  const targets = [
    ...(from.type === 'foundation' ? [] : foundationRefs),
    ...tableauRefs.filter((t) => state.tableau[t.index].length),
    ...tableauRefs.filter((t) => !state.tableau[t.index].length),
  ];
  for (const to of targets) {
    const move = { from, index, to };
    if (canMove(state, move) && !pointless(state, move)) return move;
  }
  return null;
}

export function findHint(state: GameState): Hint {
  const sources: { from: PileRef; index: number }[] = [];
  if (state.waste.length) sources.push({ from: { type: 'waste', index: 0 }, index: state.waste.length - 1 });
  state.tableau.forEach((pile, col) => {
    pile.forEach((card, index) => {
      if (card.up) sources.push({ from: { type: 'tableau', index: col }, index });
    });
  });

  // 1. Auf die Ablage
  for (const { from, index } of sources) {
    for (const to of foundationRefs) {
      if (canMove(state, { from, index, to })) return { from, index, to };
    }
  }
  // 2. Verdeckte Karte aufdecken, Spalte leeren oder Karte für die Ablage freilegen
  for (const { from, index } of sources) {
    if (from.type !== 'tableau') continue;
    const below = state.tableau[from.index][index - 1];
    const frees = below?.up && foundationRefs.some((f) => fitsFoundation(below.id, state.foundations[f.index]));
    if (below?.up && !frees) continue;
    for (const to of tableauRefs) {
      const move = { from, index, to };
      if (canMove(state, move) && !pointless(state, move)) return move;
    }
  }
  // 3. Vom Ablagestapel ins Spielfeld
  for (const { from, index } of sources) {
    if (from.type !== 'waste') continue;
    for (const to of tableauRefs) {
      if (canMove(state, { from, index, to })) return { from, index, to };
    }
  }
  // 4. Ziehen, falls im Stapel noch eine passende Karte liegt
  const usable = [...state.stock, ...state.waste].some(
    (c) =>
      state.foundations.some((p) => fitsFoundation(c.id, p)) ||
      state.tableau.some((p) => fitsTableau(c.id, p)),
  );
  return usable ? 'draw' : null;
}

export const isWon = (state: GameState) => state.foundations.every((p) => p.length === 13);

export function canAutoComplete(state: GameState): boolean {
  if (isWon(state)) return false;
  if (state.tableau.some((p) => p.some((c) => !c.up))) return false;
  // Beim 3er-Ziehen sind nicht alle Stapelkarten sicher erreichbar.
  return state.drawCount === 1 || state.stock.length + state.waste.length === 0;
}

export function autoStep(state: GameState): GameState | null {
  const refs: PileRef[] = [{ type: 'waste', index: 0 }, ...tableauRefs];
  for (const from of refs) {
    const index = pileOf(state, from).length - 1;
    for (const to of foundationRefs) {
      const next = applyMove(state, { from, index, to });
      if (next) return next;
    }
  }
  return draw(state);
}
