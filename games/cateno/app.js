import { initGameMenu } from "../menu.js";
import {
  BOARD_SIZE,
  applyPlacement,
  applyUndo,
  createSequenceState,
  loadGameState,
  saveGameState,
} from "./game.js";

const WAVE_DELAY_MS = 180;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const boardEl = document.getElementById("board");
const sequenceValueEl = document.getElementById("sequence-value");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
const currentTileEl = document.getElementById("current-tile");
const nextTileEl = document.getElementById("next-tile");
const undoDockBtn = document.getElementById("undo-dock-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const menuDialogEl = document.getElementById("game-menu");
const chainNoteEl = document.getElementById("chain-note");
const statusAnnouncerEl = document.getElementById("status-announcer");
const dialogEl = document.getElementById("game-dialog");
const dialogTitleEl = document.getElementById("dialog-title");
const dialogMessageEl = document.getElementById("dialog-message");
const dialogActionsEl = document.getElementById("dialog-actions");

const { closeMenu } = initGameMenu(menuBtn, menuDialogEl);

const cellButtons = [];
let state = loadGameState();
let isAnimating = false;
let waveTimers = [];

const ORTHOGONAL = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

function clearWaveTimers() {
  for (const timer of waveTimers) {
    window.clearTimeout(timer);
  }
  waveTimers = [];
}

function getTileTone(value) {
  if (value <= 0) return "0";
  if (value <= 8) return String(value);
  return "8";
}

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function clearPreviews() {
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      cellButtons[row][col].removeAttribute("data-preview");
    }
  }
}

function showNeighborPreview(row, col) {
  clearPreviews();
  if (isAnimating || state.won || state.gameOver || state.grid[row][col] !== 0) {
    return;
  }
  for (const offset of ORTHOGONAL) {
    const nr = row + offset.row;
    const nc = col + offset.col;
    if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) continue;
    if (state.grid[nr][nc] > 0) {
      cellButtons[nr][nc].dataset.preview =
        state.grid[nr][nc] === 1 ? "pop" : "reduce";
    }
  }
}

function buildBoard() {
  const fragment = document.createDocumentFragment();
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    const rowButtons = [];
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cell";
      btn.dataset.row = String(row);
      btn.dataset.col = String(col);
      btn.addEventListener("click", () => handleCellClick(row, col));
      btn.addEventListener("mouseenter", () => showNeighborPreview(row, col));
      btn.addEventListener("mouseleave", clearPreviews);
      btn.addEventListener("focus", () => showNeighborPreview(row, col));
      btn.addEventListener("blur", clearPreviews);
      rowButtons.push(btn);
      fragment.appendChild(btn);
    }
    cellButtons.push(rowButtons);
  }
  boardEl.appendChild(fragment);
}

function updateCellElement(btn, value, row, col) {
  btn.dataset.value = getTileTone(value);
  btn.textContent = value > 0 ? String(value) : "";
  btn.disabled = value > 0 || isAnimating || state.won || state.gameOver;
  if (value > 0) {
    btn.setAttribute(
      "aria-label",
      `Fila ${row + 1}, columna ${col + 1}: ficha ${value}`,
    );
  } else {
    btn.setAttribute(
      "aria-label",
      `Fila ${row + 1}, columna ${col + 1}: vacía, colocar ${state.currentValue}`,
    );
  }
}

function renderGrid(grid) {
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      updateCellElement(cellButtons[row][col], grid[row][col], row, col);
    }
  }
}

function updateHud() {
  sequenceValueEl.textContent = String(state.sequence);
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);

  currentTileEl.textContent = String(state.currentValue);
  currentTileEl.dataset.value = getTileTone(state.currentValue);
  nextTileEl.textContent = String(state.nextValue);
  nextTileEl.dataset.value = getTileTone(state.nextValue);

  undoDockBtn.disabled = isAnimating || state.history.length === 0;
  restartBtn.disabled = isAnimating;
}

function showChainNote(clearedCount, scoreDelta) {
  if (clearedCount <= 0) {
    chainNoteEl.textContent = "";
    return;
  }
  const label = clearedCount === 1 ? "ficha eliminada" : "fichas eliminadas";
  chainNoteEl.textContent = `${clearedCount} ${label} · +${scoreDelta}`;
}

function createDialogButton(label, variant, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `btn ${variant}`;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function closeDialog() {
  if (dialogEl.open) {
    dialogEl.close();
  }
}

function openWinDialog() {
  dialogTitleEl.textContent = `Secuencia ${state.sequence} despejada`;
  dialogMessageEl.textContent = `Puntuación actual: ${state.score}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Siguiente secuencia", "btn-primary", () => {
      closeDialog();
      state = createSequenceState(state.sequence + 1, state.score, state.bestScore);
      saveGameState(state);
      chainNoteEl.textContent = "";
      renderGrid(state.grid);
      updateHud();
      announce(`Secuencia ${state.sequence} iniciada.`);
    }),
    createDialogButton("Reiniciar", "btn-secondary", () => {
      restartGame();
    }),
  );
  dialogEl.showModal();
  announce(`Secuencia ${state.sequence} despejada.`);
}

function openGameOverDialog() {
  dialogTitleEl.textContent = "Tablero lleno";
  dialogMessageEl.textContent = `Puntuación final: ${state.score}.`;
  const actions = [
    createDialogButton("Reiniciar", "btn-primary", () => {
      restartGame();
    }),
  ];
  if (state.history.length > 0) {
    actions.push(
      createDialogButton("Deshacer", "btn-secondary", () => {
        undoMove();
      }),
    );
  }
  dialogActionsEl.replaceChildren(...actions);
  dialogEl.showModal();
  announce(`Tablero lleno. Puntuación final: ${state.score}.`);
}

function finishTurn(clearedCount, scoreDelta) {
  isAnimating = false;
  saveGameState(state);
  renderGrid(state.grid);
  updateHud();
  showChainNote(clearedCount, scoreDelta);
  if (scoreDelta > 0) {
    announce(`Cadena de ${clearedCount}. Puntuación: ${state.score}.`);
  }
  if (state.won) {
    openWinDialog();
  } else if (state.gameOver) {
    openGameOverDialog();
  }
}

function pulseCell(btn, className) {
  btn.classList.remove("is-placed", "is-reduced", "is-popped");
  void btn.offsetWidth;
  btn.classList.add(className);
}

function handleCellClick(row, col) {
  if (isAnimating || dialogEl.open) return;

  const placedValue = state.currentValue;
  const result = applyPlacement(state, row, col);
  if (!result.placed) return;

  clearPreviews();
  clearWaveTimers();
  state = result.state;

  const placedBtn = cellButtons[row][col];
  updateCellElement(placedBtn, placedValue, row, col);
  pulseCell(placedBtn, "is-placed");

  if (result.waves.length === 0 || prefersReducedMotion.matches) {
    finishTurn(result.clearedCount, result.scoreDelta);
    return;
  }

  isAnimating = true;
  updateHud();
  for (let r = 0; r < BOARD_SIZE; r += 1) {
    for (let c = 0; c < BOARD_SIZE; c += 1) {
      cellButtons[r][c].disabled = true;
    }
  }

  result.waves.forEach((wave, index) => {
    const timer = window.setTimeout(() => {
      renderGrid(wave.grid);
      for (const item of wave.reduced) {
        if (item.value > 0) {
          pulseCell(cellButtons[item.row][item.col], "is-reduced");
        }
      }
      for (const item of wave.popped) {
        pulseCell(cellButtons[item.row][item.col], "is-popped");
      }
    }, (index + 1) * WAVE_DELAY_MS);
    waveTimers.push(timer);
  });

  const endTimer = window.setTimeout(() => {
    finishTurn(result.clearedCount, result.scoreDelta);
  }, (result.waves.length + 1) * WAVE_DELAY_MS);
  waveTimers.push(endTimer);
}

function undoMove() {
  if (isAnimating || state.history.length === 0) return;
  closeMenu();
  closeDialog();
  clearWaveTimers();
  clearPreviews();
  state = applyUndo(state);
  saveGameState(state);
  chainNoteEl.textContent = "";
  renderGrid(state.grid);
  updateHud();
  announce("Movimiento deshecho.");
}

function restartGame() {
  closeMenu();
  closeDialog();
  clearWaveTimers();
  clearPreviews();
  isAnimating = false;
  state = createSequenceState(1, 0, state.bestScore);
  saveGameState(state);
  chainNoteEl.textContent = "";
  renderGrid(state.grid);
  updateHud();
  announce("Nueva partida iniciada.");
}

function handleKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (menuDialogEl.open) return;
  if (event.key === "z" || event.key === "Z" || event.key === "u" || event.key === "U") {
    event.preventDefault();
    undoMove();
    return;
  }
  if ((event.key === "r" || event.key === "R") && !dialogEl.open) {
    event.preventDefault();
    restartGame();
  }
}

buildBoard();
renderGrid(state.grid);
updateHud();

if (state.won) {
  openWinDialog();
} else if (state.gameOver) {
  openGameOverDialog();
}

undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartGame);
window.addEventListener("keydown", handleKeyDown);
