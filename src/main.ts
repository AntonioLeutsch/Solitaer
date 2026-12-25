import { registerSW } from 'virtual:pwa-register';
import { Board } from './board';
import { DESIGNS, faceHTML, SPRITE, type DesignId } from './cards';
import {
  applyMove,
  autoStep,
  bestMove,
  canAutoComplete,
  canMove,
  canPickUp,
  deal,
  draw,
  findHint,
  isWon,
  newSeed,
  rankOf,
  type GameState,
  type Move,
  type PileRef,
} from './game';
import { configureSound, sfx, unlockSound } from './sound';
import { loadSession, loadSettings, loadStats, saveSession, saveSettings, saveStats, type Settings } from './storage';
import './styles.css';

registerSW({ immediate: true });

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

document.body.insertAdjacentHTML('afterbegin', SPRITE);

const settings = loadSettings();
let stats = loadStats();
const saved = loadSession();
let state: GameState = saved?.state ?? deal(newSeed(), settings.drawCount);
let history: GameState[] = saved?.history ?? [];
let seconds = saved?.seconds ?? 0;
let counted = saved?.counted ?? false;
let auto = false;
let autoTimer = 0;
let toastTimer = 0;

const board = new Board($('#board'));
const newDialog = $<HTMLDialogElement>('#new-dialog');
const settingsDialog = $<HTMLDialogElement>('#settings-dialog');
const winDialog = $<HTMLDialogElement>('#win-dialog');

// ---------- Anzeige ----------

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function updateStatus() {
  $('#time').textContent = formatTime(seconds);
  $('#score').textContent = String(state.score);
  $('#moves').textContent = String(state.moves);
  $<HTMLButtonElement>('#undo').disabled = !history.length || auto || isWon(state);
  $('#finish').hidden = auto || !canAutoComplete(state);
}

function render() {
  board.render(state);
  updateStatus();
}

const persist = () => saveSession({ state, history, seconds, counted });

function toast(text: string) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2000);
}

const vibrate = (ms: number | number[]) => {
  if (settings.vibration) navigator.vibrate?.(ms);
};

// ---------- Spielzüge ----------

function commit(next: GameState) {
  if (!counted) {
    counted = true;
    stats.played++;
    saveStats(stats);
  }
  history.push(state);
  if (history.length > 200) history.shift();
  state = next;
  render();
  persist();
  if (isWon(state)) return win();
  if (!auto && settings.autoFinish && canAutoComplete(state)) startAuto();
}

function playMove(move: Move): boolean {
  const next = applyMove(state, move);
  if (!next) return false;
  if (move.to.type === 'foundation') {
    const moved = next.foundations[move.to.index];
    sfx.foundation(rankOf(moved[moved.length - 1].id));
    vibrate(12);
  } else {
    sfx.place();
  }
  commit(next);
  return true;
}

function drawCards() {
  const next = draw(state);
  if (!next) return reject();
  if (state.stock.length) sfx.draw();
  else sfx.recycle();
  commit(next);
}

function reject(id?: number) {
  sfx.invalid();
  vibrate([10, 40, 10]);
  if (id === undefined) return;
  const inner = board.cards[id].querySelector('.inner')!;
  inner.classList.remove('shake');
  void (inner as HTMLElement).offsetWidth;
  inner.classList.add('shake');
}

function startAuto() {
  auto = true;
  updateStatus();
  const step = () => {
    const next = autoStep(state);
    if (!next || !auto) return stopAuto();
    const gained = next.foundations.findIndex((p, i) => p.length > state.foundations[i].length);
    if (gained >= 0) sfx.foundation(next.foundations[gained].length);
    else sfx.draw();
    commit(next);
    if (auto) autoTimer = window.setTimeout(step, 110);
  };
  autoTimer = window.setTimeout(step, 250);
}

function stopAuto() {
  auto = false;
  clearTimeout(autoTimer);
  updateStatus();
}

function undo() {
  const previous = history.pop();
  if (!previous) return;
  stopAuto();
  state = previous;
  sfx.draw();
  render();
  persist();
}

function hint() {
  if (auto || isWon(state)) return;
  const h = findHint(state);
  if (!h) {
    reject();
    return toast('Kein sinnvoller Zug mehr – versuch „Rückgängig“ oder ein neues Spiel.');
  }
  sfx.hint();
  let elements: Element[];
  if (h === 'draw') {
    const top = state.stock[state.stock.length - 1];
    elements = [top ? board.cards[top.id] : $('.slot-stock')];
  } else {
    const source = h.from.type === 'waste' ? state.waste : state.tableau[h.from.index];
    const target = h.to.type === 'foundation' ? state.foundations[h.to.index] : state.tableau[h.to.index];
    const top = target[target.length - 1];
    elements = [
      ...source.slice(h.index).map((c) => board.cards[c.id]),
      top ? board.cards[top.id] : $(`.slot-${h.to.type}[data-index="${h.to.index}"]`),
    ];
  }
  for (const el of elements) {
    el.classList.remove('hint');
    void (el as HTMLElement).offsetWidth;
    el.classList.add('hint');
    setTimeout(() => el.classList.remove('hint'), 1500);
  }
}

function startGame(seed: number) {
  stopAuto();
  stopCelebration();
  // Ein begonnenes, nicht gewonnenes Spiel beendet die Siegesserie.
  if (counted && !isWon(state)) {
    stats.streak = 0;
    saveStats(stats);
  }
  state = deal(seed, settings.drawCount);
  history = [];
  seconds = 0;
  counted = false;

  // Austeilen: erst alles auf den Stapel legen, dann gestaffelt verteilen
  const stacked: GameState = {
    ...state,
    stock: [...state.tableau.flat().map((c) => ({ id: c.id, up: false })), ...state.stock],
    tableau: state.tableau.map(() => []),
  };
  board.el.classList.add('instant');
  board.render(stacked);
  void board.el.offsetWidth;
  board.el.classList.remove('instant');
  state.tableau.forEach((pile, col) =>
    pile.forEach((c, row) => (board.cards[c.id].style.transitionDelay = `${(row * 7 + col) * 14}ms`)),
  );
  sfx.deal();
  render();
  setTimeout(() => board.cards.forEach((c) => (c.style.transitionDelay = '')), 1000);
  persist();
}

// ---------- Gewonnen ----------

let celebration = 0;

function stopCelebration() {
  cancelAnimationFrame(celebration);
  celebration = 0;
  board.el.classList.remove('instant');
}

function celebrate() {
  const { w, h } = board.size;
  const W = board.el.clientWidth;
  const H = board.el.clientHeight;
  const flying: { el: HTMLElement; x: number; y: number; vx: number; vy: number }[] = [];
  const queue: number[] = [];
  for (let i = 12; i >= 0; i--) for (const pile of state.foundations) queue.push(pile[i].id);
  board.el.classList.add('instant');
  let frame = 0;
  const tick = () => {
    if (frame++ % 5 === 0 && queue.length) {
      const id = queue.shift()!;
      const at = board.placeOf(id);
      const el = board.cards[id];
      el.style.zIndex = String(200 + frame);
      flying.push({ el, x: at.x, y: at.y, vx: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 4), vy: -Math.random() * 6 });
    }
    for (const card of flying) {
      card.vy += 0.5;
      card.x += card.vx;
      card.y += card.vy;
      if (card.y > H - h) {
        card.y = H - h;
        card.vy *= -0.78;
      }
      card.el.style.transform = `translate(${card.x}px, ${card.y}px)`;
    }
    const gone = flying.every((c) => c.x < -w || c.x > W);
    if (queue.length || !gone) celebration = requestAnimationFrame(tick);
  };
  celebration = requestAnimationFrame(tick);
}

function win() {
  stopAuto();
  history = [];
  stats.won++;
  stats.streak++;
  const record = stats.bestSeconds === null || seconds < stats.bestSeconds;
  if (record) stats.bestSeconds = seconds;
  stats.bestScore = Math.max(stats.bestScore, state.score);
  saveStats(stats);
  persist();
  updateStatus();
  sfx.win();
  vibrate([30, 60, 30, 60, 80]);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) celebrate();
  $('#win-text').textContent =
    `Zeit ${formatTime(seconds)} · ${state.score} Punkte · ${state.moves} Züge` + (record ? ' · neue Bestzeit!' : '');
  setTimeout(() => {
    if (isWon(state) && !winDialog.open) winDialog.showModal();
  }, 2200);
}

// ---------- Eingabe: Antippen und Ziehen ----------

interface Drag {
  pointer: number;
  from: PileRef;
  index: number;
  ids: number[];
  startX: number;
  startY: number;
  moved: boolean;
}

let drag: Drag | null = null;

board.el.addEventListener('pointerdown', (event) => {
  if (drag || auto || isWon(state) || !event.isPrimary || event.button > 0) return;
  // Der Stapel zählt nach Position: eine noch wegfliegende Karte darf schnelles Ziehen nicht abfangen.
  const stock = $('.slot-stock').getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  if (x >= stock.left && x <= stock.right && y >= stock.top && y <= stock.bottom) return drawCards();

  const target = (event.target as Element).closest<HTMLElement>('.card, .slot');
  if (!target) return;

  if (target.classList.contains('slot')) return;
  const place = board.placeOf(Number(target.dataset.id));
  if (place.pile.type === 'stock') return drawCards();
  if (!canPickUp(state, place.pile, place.index)) return;

  const pile =
    place.pile.type === 'waste'
      ? state.waste
      : place.pile.type === 'foundation'
        ? state.foundations[place.pile.index]
        : state.tableau[place.pile.index];
  drag = {
    pointer: event.pointerId,
    from: place.pile,
    index: place.index,
    ids: pile.slice(place.index).map((c) => c.id),
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
  };
  board.el.setPointerCapture(event.pointerId);
});

board.el.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.pointer) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  if (!drag.moved && Math.hypot(dx, dy) < 8) return;
  drag.moved = true;
  drag.ids.forEach((id, i) => {
    const at = board.placeOf(id);
    const card = board.cards[id];
    card.classList.add('dragging');
    card.style.zIndex = String(100 + i);
    card.style.transform = `translate(${at.x + dx}px, ${at.y + dy}px)`;
  });
});

function endDrag(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointer) return;
  const { from, index, ids, moved, startX, startY } = drag;
  drag = null;
  ids.forEach((id) => board.cards[id].classList.remove('dragging'));

  if (event.type === 'pointercancel') return render();

  if (!moved) {
    const move = bestMove(state, from, index);
    if (!move || !playMove(move)) reject(ids[0]);
    return;
  }

  // Ziel mit der größten Überlappung wählen
  const at = board.placeOf(ids[0]);
  const x = at.x + event.clientX - startX;
  const y = at.y + event.clientY - startY;
  const { w, h } = board.size;
  let best: { move: Move; area: number } | null = null;
  const targets: PileRef[] = [
    ...[0, 1, 2, 3].map((i): PileRef => ({ type: 'foundation', index: i })),
    ...[0, 1, 2, 3, 4, 5, 6].map((i): PileRef => ({ type: 'tableau', index: i })),
  ];
  for (const to of targets) {
    const move = { from, index, to };
    if (!canMove(state, move)) continue;
    const rect = board.targetRect(state, to);
    const area =
      Math.max(0, Math.min(x + w, rect.x + rect.w) - Math.max(x, rect.x)) *
      Math.max(0, Math.min(y + h, rect.y + rect.h) - Math.max(y, rect.y));
    if (area > 0 && (!best || area > best.area)) best = { move, area };
  }
  if (!best || !playMove(best.move)) {
    sfx.invalid();
    render();
  }
}

board.el.addEventListener('pointerup', endDrag);
board.el.addEventListener('pointercancel', endDrag);

// iOS gibt Audio erst nach einer abgeschlossenen Geste frei
for (const type of ['pointerdown', 'pointerup', 'keydown']) {
  document.addEventListener(type, unlockSound, { capture: true });
}
document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Werkzeugleiste und Dialoge ----------

function onButton(selector: string, action: () => void) {
  $(selector).addEventListener('click', () => {
    sfx.click();
    action();
  });
}

onButton('#new', () => {
  stopAuto();
  if (state.moves === 0 || isWon(state)) startGame(newSeed());
  else newDialog.showModal();
});
onButton('#undo', undo);
onButton('#hint', hint);
onButton('#finish', startAuto);
onButton('#open-settings', () => {
  stopAuto();
  renderStats();
  settingsDialog.showModal();
});

newDialog.addEventListener('close', () => {
  if (newDialog.returnValue === 'new') startGame(newSeed());
  if (newDialog.returnValue === 'replay') startGame(state.seed);
  newDialog.returnValue = '';
});
winDialog.addEventListener('close', () => {
  if (winDialog.returnValue === 'new') startGame(newSeed());
  winDialog.returnValue = '';
});

// Tipp auf den Hintergrund schließt den Dialog
for (const dialog of [newDialog, settingsDialog]) {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}

// ---------- Einstellungen ----------

function applySettings() {
  document.documentElement.dataset.table = settings.table;
  board.el.dataset.design = settings.design;
  document.documentElement.classList.toggle('four-color', settings.fourColor);
  document.body.classList.toggle('left-handed', settings.leftHanded);
  document.body.classList.toggle('hide-stats', !settings.showStats);
  configureSound(settings.sound, settings.volume);
  const theme = getComputedStyle(document.documentElement).getPropertyValue('--table-dark').trim();
  $<HTMLMetaElement>('meta[name="theme-color"]').content = theme;
  if (board.designId !== settings.design) board.setLook(settings.design, settings.leftHanded);
}

function renderStats() {
  const rate = stats.played ? Math.round((stats.won / stats.played) * 100) : 0;
  const rows: [string, string | number][] = [
    ['Gespielt', stats.played],
    ['Gewonnen', `${stats.won} (${rate} %)`],
    ['Serie', stats.streak],
    ['Bestzeit', stats.bestSeconds === null ? '–' : formatTime(stats.bestSeconds)],
    ['Rekord', stats.bestScore],
  ];
  $('#stats').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
}

function bindSettings() {
  $('#designs').innerHTML = DESIGNS.map(
    (d) => `<label data-design="${d.id}">
      <input type="radio" name="design" value="${d.id}">
      <span class="preview">
        <span class="card red suit-1 up"><span class="inner"><span class="face">${faceHTML(25, d.id)}</span></span></span>
        <span class="card"><span class="inner"><span class="back"></span></span></span>
      </span>
      <span>${d.name}</span>
    </label>`,
  ).join('');

  const form = $<HTMLFormElement>('#settings-form');
  const fields = form.elements;
  const radio = (name: string) => fields.namedItem(name) as RadioNodeList;
  const input = (name: string) => fields.namedItem(name) as HTMLInputElement;
  const flags = ['leftHanded', 'fourColor', 'autoFinish', 'showStats', 'sound', 'vibration'] as const;

  radio('design').value = settings.design;
  radio('table').value = settings.table;
  radio('drawCount').value = String(settings.drawCount);
  for (const name of flags) input(name).checked = settings[name];
  input('volume').value = String(settings.volume);
  if (!('vibrate' in navigator)) $('#vibration-row').hidden = true;

  form.addEventListener('change', (event) => {
    const changed = (event.target as HTMLInputElement).name;
    settings.design = radio('design').value as DesignId;
    settings.table = radio('table').value as Settings['table'];
    settings.drawCount = radio('drawCount').value === '3' ? 3 : 1;
    for (const name of flags) settings[name] = input(name).checked;
    settings.volume = Number(input('volume').value);
    saveSettings(settings);
    applySettings();

    if (changed === 'leftHanded') board.setLook(settings.design, settings.leftHanded);
    if (changed === 'drawCount') {
      if (state.moves === 0) startGame(state.seed);
      else toast(`„${settings.drawCount} ziehen“ gilt ab dem nächsten Spiel.`);
    }
    if (changed === 'volume' || changed === 'sound') sfx.foundation(5);
    render();
  });
}

// ---------- Start ----------

bindSettings();
board.setLook(settings.design, settings.leftHanded);
applySettings();

board.el.classList.add('instant');
render();
requestAnimationFrame(() => board.el.classList.remove('instant'));

let size = `${board.el.clientWidth}x${board.el.clientHeight}`;
new ResizeObserver(() => {
  const next = `${board.el.clientWidth}x${board.el.clientHeight}`;
  if (next === size) return;
  size = next;
  if (celebration) stopCelebration();
  drag = null;
  board.el.classList.add('instant');
  render();
  requestAnimationFrame(() => board.el.classList.remove('instant'));
}).observe(board.el);

setInterval(() => {
  const dialogOpen = document.querySelector('dialog[open]');
  if (document.hidden || dialogOpen || state.moves === 0 || isWon(state)) return;
  seconds++;
  updateStatus();
}, 1000);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) persist();
});

if (!saved) startGame(state.seed);
else if (isWon(state)) startGame(newSeed());
else if (settings.autoFinish && canAutoComplete(state)) startAuto();
