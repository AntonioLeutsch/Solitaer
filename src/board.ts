// Layout und Darstellung: 52 dauerhafte Kartenelemente, bewegt per transform.
import { cardName, faceHTML, type DesignId } from './cards';
import { isRed, suitOf, type GameState, type PileRef } from './game';

interface Place {
  x: number;
  y: number;
  z: number;
  pile: PileRef;
  index: number;
}

const RATIO = 1.45;
const key = (p: PileRef) => `${p.type}${p.index}`;

export class Board {
  readonly cards: HTMLElement[] = [];
  private slots = new Map<string, HTMLElement>();
  private places: Place[] = [];
  private cw = 0;
  private ch = 0;
  private design: DesignId = 'klassik';
  private leftHanded = false;

  constructor(readonly el: HTMLElement) {
    const piles: PileRef[] = [
      { type: 'stock', index: 0 },
      { type: 'waste', index: 0 },
      ...[0, 1, 2, 3].map((index): PileRef => ({ type: 'foundation', index })),
      ...[0, 1, 2, 3, 4, 5, 6].map((index): PileRef => ({ type: 'tableau', index })),
    ];
    for (const pile of piles) {
      const slot = document.createElement('div');
      slot.className = `slot slot-${pile.type}`;
      slot.dataset.pile = pile.type;
      slot.dataset.index = String(pile.index);
      if (pile.type === 'foundation') slot.textContent = 'A';
      if (pile.type === 'tableau') slot.textContent = 'K';
      if (pile.type === 'stock') slot.textContent = '↻';
      this.slots.set(key(pile), slot);
      el.append(slot);
    }
    for (let id = 0; id < 52; id++) {
      const card = document.createElement('div');
      card.className = `card suit-${suitOf(id)} ${isRed(id) ? 'red' : 'black'}`;
      card.dataset.id = String(id);
      card.innerHTML = '<div class="inner"><div class="face"></div><div class="back"></div></div>';
      this.cards.push(card);
      el.append(card);
    }
  }

  setLook(design: DesignId, leftHanded: boolean) {
    this.leftHanded = leftHanded;
    this.design = design;
    this.cards.forEach((card, id) => {
      card.querySelector('.face')!.innerHTML = faceHTML(id, design);
    });
  }

  placeOf(id: number) {
    return this.places[id];
  }

  get size() {
    return { w: this.cw, h: this.ch };
  }

  render(state: GameState) {
    const W = this.el.clientWidth;
    const H = this.el.clientHeight;
    if (!W || !H) return;
    const landscape = W / H > 1.2;
    const columns = landscape ? 9 : 7;
    const gap = Math.max(3, Math.min(14, W * 0.012));
    const pad = gap;
    // Im Querformat stapeln sich vier Ablagen übereinander, im Hochformat zählt die Spaltenhöhe.
    const maxByHeight = landscape ? (H - pad * 2 - gap * 3) / 4 / RATIO : H / 4.6 / RATIO;
    const cw = Math.floor(Math.min((W - pad * 2 - gap * (columns - 1)) / columns, maxByHeight, 140));
    const ch = Math.round(cw * RATIO);
    this.cw = cw;
    this.ch = ch;
    this.el.style.setProperty('--cw', `${cw}px`);
    this.el.style.setProperty('--ch', `${ch}px`);

    const spread = landscape ? gap * 2 : gap;
    const width = columns * cw + (columns - 1) * gap + (landscape ? (spread - gap) * 2 : 0);
    const x0 = Math.round((W - width) / 2);
    const col = (i: number) => x0 + i * (cw + gap);
    const mirror = (i: number, n: number) => (this.leftHanded ? n - 1 - i : i);

    const origin = new Map<string, { x: number; y: number }>();
    const set = (pile: PileRef, x: number, y: number) => {
      origin.set(key(pile), { x, y });
      const slot = this.slots.get(key(pile))!;
      slot.style.transform = `translate(${x}px, ${y}px)`;
    };

    if (landscape) {
      // Außen links Ablagen, außen rechts Stapel (Linkshänder: gespiegelt)
      const left = col(0);
      const right = col(8) + (spread - gap) * 2;
      const foundationX = this.leftHanded ? right : left;
      const stockX = this.leftHanded ? left : right;
      for (let i = 0; i < 4; i++) set({ type: 'foundation', index: i }, foundationX, pad + i * (ch + gap));
      set({ type: 'stock', index: 0 }, stockX, pad);
      set({ type: 'waste', index: 0 }, stockX, pad + ch + gap);
      for (let i = 0; i < 7; i++) set({ type: 'tableau', index: i }, col(i + 1) + spread - gap, pad);
    } else {
      for (let i = 0; i < 4; i++) set({ type: 'foundation', index: i }, col(mirror(i, 7)), pad);
      set({ type: 'waste', index: 0 }, col(mirror(5, 7)), pad);
      set({ type: 'stock', index: 0 }, col(mirror(6, 7)), pad);
      const top = pad + ch + Math.max(gap * 2, ch * 0.18);
      for (let i = 0; i < 7; i++) set({ type: 'tableau', index: i }, col(i), top);
    }

    const put = (id: number, up: boolean, x: number, y: number, z: number, pile: PileRef, index: number) => {
      const before = this.places[id];
      this.places[id] = { x, y, z, pile, index };
      const card = this.cards[id];
      const travels = before && key(before.pile) !== key(pile) && !this.el.classList.contains('instant');
      card.classList.toggle('up', up);
      card.style.transform = `translate(${x}px, ${y}px)`;
      card.style.zIndex = String(travels ? 100 + z : z);
      if (travels) {
        setTimeout(() => {
          if (!this.el.classList.contains('instant')) card.style.zIndex = String(this.places[id].z);
        }, 220);
      }
      card.setAttribute('aria-label', up ? cardName(id) : 'Verdeckte Karte');
    };

    const stockRef: PileRef = { type: 'stock', index: 0 };
    const stockAt = origin.get('stock0')!;
    state.stock.forEach((c, i) => {
      const lift = Math.floor(i / 8) * 1.5;
      put(c.id, false, stockAt.x - lift, stockAt.y - lift, i + 1, stockRef, i);
    });

    const wasteAt = origin.get('waste0')!;
    const visible = state.drawCount === 3 ? 3 : 1;
    state.waste.forEach((c, i) => {
      const shown = Math.min(visible, state.waste.length);
      const pos = Math.max(0, i - (state.waste.length - shown));
      let { x, y } = wasteAt;
      if (landscape) y += pos * ch * 0.3;
      else x += (this.leftHanded ? pos : pos - (shown - 1)) * cw * 0.34;
      put(c.id, true, x, y, i + 1, { type: 'waste', index: 0 }, i);
    });

    state.foundations.forEach((pile, f) => {
      const at = origin.get(`foundation${f}`)!;
      pile.forEach((c, i) => put(c.id, true, at.x, at.y, i + 1, { type: 'foundation', index: f }, i));
    });

    state.tableau.forEach((pile, t) => {
      const at = origin.get(`tableau${t}`)!;
      const downStep = ch * 0.13;
      const upStep = ch * 0.31;
      const needed = pile.slice(0, -1).reduce((sum, c) => sum + (c.up ? upStep : downStep), 0);
      const room = H - at.y - ch - pad;
      const squeeze = needed > room ? room / needed : 1;
      let y = at.y;
      pile.forEach((c, i) => {
        put(c.id, c.up, at.x, Math.round(y), i + 1, { type: 'tableau', index: t }, i);
        y += (c.up ? upStep : downStep) * squeeze;
      });
    });

    this.slots.get('stock0')!.classList.toggle('empty-all', !state.stock.length && !state.waste.length);
  }

  /** Rechteck eines Ablageziels in Board-Koordinaten (oberste Karte oder leerer Platz). */
  targetRect(state: GameState, pile: PileRef) {
    const cards = pile.type === 'tableau' ? state.tableau[pile.index] : state.foundations[pile.index];
    const top = cards[cards.length - 1];
    if (top) return { ...this.places[top.id], w: this.cw, h: this.ch };
    const match = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(this.slots.get(key(pile))!.style.transform)!;
    return { x: Number(match[1]), y: Number(match[2]), w: this.cw, h: this.ch };
  }

  get designId() {
    return this.design;
  }
}
