import { describe, expect, it } from 'vitest';
import { applyMove, autoStep, canAutoComplete, canMove, deal, draw, findHint, isWon, type GameState } from './game';

const id = (suit: number, rank: number) => suit * 13 + rank - 1;
const up = (...ids: number[]) => ids.map((i) => ({ id: i, up: true }));
const empty = (): GameState => ({
  stock: [],
  waste: [],
  foundations: [[], [], [], []],
  tableau: [[], [], [], [], [], [], []],
  moves: 0,
  score: 0,
  drawCount: 1,
  seed: 1,
});
const allIds = (s: GameState) =>
  [s.stock, s.waste, ...s.foundations, ...s.tableau].flat().map((c) => c.id);
const t = (index: number) => ({ type: 'tableau' as const, index });
const f = (index: number) => ({ type: 'foundation' as const, index });

describe('deal', () => {
  it('verteilt 52 verschiedene Karten', () => {
    const s = deal(42, 1);
    expect(new Set(allIds(s)).size).toBe(52);
    expect(s.tableau.map((p) => p.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s.stock).toHaveLength(24);
    expect(s.tableau.every((p) => p.filter((c) => c.up).length === 1)).toBe(true);
  });
  it('ist mit gleichem Seed reproduzierbar', () => {
    expect(deal(7, 3)).toEqual(deal(7, 3));
  });
});

describe('Züge', () => {
  it('erlaubt nur König auf leere Spalte', () => {
    const s = empty();
    s.tableau[0] = up(id(0, 13));
    s.tableau[1] = up(id(1, 12));
    expect(canMove(s, { from: t(1), index: 0, to: t(2) })).toBe(false);
    expect(canMove(s, { from: t(0), index: 0, to: t(2) })).toBe(true);
    expect(canMove(s, { from: t(1), index: 0, to: t(0) })).toBe(true);
  });
  it('deckt die freigelegte Karte auf und zählt Punkte', () => {
    const s = empty();
    s.tableau[0] = [{ id: id(0, 5), up: false }, { id: id(1, 1), up: true }];
    const next = applyMove(s, { from: t(0), index: 1, to: f(0) })!;
    expect(next.tableau[0][0].up).toBe(true);
    expect(next.score).toBe(15);
    expect(s.tableau[0]).toHaveLength(2);
  });
});

describe('Stapel', () => {
  it.each([1, 3] as const)('zieht %i und dreht danach in gleicher Reihenfolge um', (n) => {
    let s = deal(3, n);
    const order = s.stock.map((c) => c.id);
    while (s.stock.length) s = draw(s)!;
    s = draw(s)!;
    expect(s.stock.map((c) => c.id)).toEqual(order);
    expect(s.waste).toHaveLength(0);
  });
});

describe('Ende', () => {
  it('räumt automatisch ab', () => {
    let s = empty();
    for (let suit = 0; suit < 4; suit++) {
      s.tableau[suit] = up(...Array.from({ length: 13 }, (_, i) => id(suit, 13 - i)));
    }
    expect(canAutoComplete(s)).toBe(true);
    for (let i = 0; i < 52; i++) s = autoStep(s)!;
    expect(isWon(s)).toBe(true);
  });
  it('gibt keinen Tipp, wenn nichts geht', () => {
    const s = empty();
    s.tableau[0] = up(id(0, 13));
    expect(findHint(s)).toBeNull();
  });
});

describe('Zufallspartien', () => {
  it('verlieren nie eine Karte', () => {
    for (let seed = 0; seed < 200; seed++) {
      let s = deal(seed, seed % 2 ? 1 : 3);
      for (let i = 0; i < 300; i++) {
        const hint = findHint(s);
        if (!hint) break;
        s = (hint === 'draw' ? draw(s) : applyMove(s, hint)) ?? s;
      }
      expect(new Set(allIds(s)).size).toBe(52);
    }
  });
});
