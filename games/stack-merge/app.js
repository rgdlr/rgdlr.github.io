import { initGameMenu } from "../menu.js";
import {
  COLS,
  ROWS,
  applyDrop,
  applyUndo,
  canDropInColumn,
  createInitialState,
  findDropRow,
  loadGameState,
  saveGameState,
} from "./game.js";

const WAVE_DELAY_MS = 175;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const boardEl = document.getElementById("board");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
const maxValueEl = document.getElementById("max-value");
const currentTileEl = document.getElementById("current-tile");
const nextTileEl = document.getElementById("next-tile");
const undoDockBtn = document.getElementById("undo-dock-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const menuDialogEl = document.getElementById("game-menu");
const comboNoteEl = document.getElementById("combo-note");
const statusAnnouncerEl = document.getElementById("status-announcer");
const dialogEl = document.getElementById("game-dialog");
const dialogTitleEl = document.getElementById("dialog-title");
const dialogMessageEl = document.getElementById("dialog-message");
const dialogActionsEl = document.getElementById("dialog-actions");

const { closeMenu } = initGameMenu(menuBtn, menuDialogEl);

const columnButtons = [];
const cellElements = Array.from({ length: ROWS }, () =>
  Array.from({ length: COLS }, () => null),
);

let state = loadGameState();
let isAnimating = false;
let waveTimers = [];
let hoveredCol = -1;

function clearWaveTimers() {
  for (const timer of waveTimers) {
    window.clearTimeout(timer);
  }
  waveTimers = [];
}

function getTileTone(value) {
  if (value <= 0) return "0";
  return value <= 2048 ? String(value) : "super";
}

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function buildBoard() {
  const fragment = document.createDocumentFragment();
  for (let col = 0; col < COLS; col += 1) {
    const colBtn = document.createElement("button");
    colBtn.type = "button";
    colBtn.className = "column";
    colBtn.dataset.col = String(col);
    colBtn.setAttribute("aria-label", `Soltar en columna ${col + 1}`);

    for (let row = 0; row < ROWS; row += 1) {
      const cell = document.createElement("span");
      cell.className = "cell";
      cell.dataset.value = "0";
      cell.setAttribute("aria-hidden", "true");
      cellElements[row][col] = cell;
      colBtn.appendChild(cell);
    }

    colBtn.addEventListener("click", () => handleColumnClick(col));
    colBtn.addEventListener("mouseenter", () => setHoveredColumn(col));
    colBtn.addEventListener("mouseleave", () => setHoveredColumn(-1));
    colBtn.addEventListener("focus", () => setHoveredColumn(col));
    colBtn.addEventListener("blur", () => setHoveredColumn(-1));

    columnButtons.push(colBtn);
    fragment.appendChild(colBtn);
  }
  boardEl.appendChild(fragment);
}

function clearTargetHighlights() {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      cellElements[row][col].removeAttribute("data-target");
    }
  }
}

function setHoveredColumn(col) {
  hoveredCol = col;
  clearTargetHighlights();
  if (
    col < 0 ||
    isAnimating ||
    state.gameOver ||
    !canDropInColumn(state.grid, col, state.currentValue)
  ) {
    return;
  }
  const dropRow = findDropRow(state.grid, col);
  if (dropRow === -1) {
    cellElements[0][col].dataset.target = "merge";
  } else {
    cellElements[dropRow][col].dataset.target = "drop";
  }
}

function renderGrid(grid) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const value = grid[row][col];
      const cell = cellElements[row][col];
      cell.dataset.value = getTileTone(value);
      cell.dataset.digits = value > 0 ? String(String(value).length) : "1";
      cell.textContent = value > 0 ? String(value) : "";
    }
  }
  for (let col = 0; col < COLS; col += 1) {
    const allowed =
      !isAnimating &&
      !state.gameOver &&
      canDropInColumn(state.grid, col, state.currentValue);
    columnButtons[col].disabled = !allowed;
    columnButtons[col].setAttribute(
      "aria-label",
      allowed
        ? `Columna ${col + 1}: soltar bloque ${state.currentValue}`
        : `Columna ${col + 1}: llena`,
    );
  }
  setHoveredColumn(hoveredCol);
}

function updateHud() {
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  maxValueEl.textContent = String(state.maxTile);

  currentTileEl.textContent = String(state.currentValue);
  currentTileEl.dataset.value = getTileTone(state.currentValue);
  currentTileEl.dataset.digits = String(String(state.currentValue).length);

  nextTileEl.textContent = String(state.nextValue);
  nextTileEl.dataset.value = getTileTone(state.nextValue);
  nextTileEl.dataset.digits = String(String(state.nextValue).length);

  undoDockBtn.disabled = isAnimating || state.history.length === 0;
  restartBtn.disabled = isAnimating;
}

function showComboNote(wavesCount, scoreDelta) {
  if (scoreDelta <= 0) {
    comboNoteEl.textContent = "";
    return;
  }
  if (wavesCount > 1) {
    comboNoteEl.textContent = `Cadena ×${wavesCount} · +${scoreDelta}`;
  } else {
    comboNoteEl.textContent = `+${scoreDelta}`;
  }
}

function pulseCell(row, col, className) {
  const cell = cellElements[row][col];
  cell.classList.remove("is-dropped", "is-merged");
  void cell.offsetWidth;
  cell.classList.add(className);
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

function openGameOverDialog() {
  dialogTitleEl.textContent = "Columnas llenas";
  dialogMessageEl.textContent = `Puntuación final: ${state.score} · Bloque máximo: ${state.maxTile}.`;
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
  announce(`Columnas llenas. Puntuación final: ${state.score}.`);
}

function finishTurn(wavesCount, scoreDelta) {
  isAnimating = false;
  saveGameState(state);
  renderGrid(state.grid);
  updateHud();
  showComboNote(wavesCount, scoreDelta);
  if (scoreDelta > 0) {
    announce(`Puntuación: ${state.score}.`);
  }
  if (state.gameOver) {
    openGameOverDialog();
  }
}

function handleColumnClick(col) {
  if (isAnimating || dialogEl.open) return;

  const preGrid = state.grid.map((row) => [...row]);
  const droppedValue = state.currentValue;
  const result = applyDrop(state, col);
  if (!result.dropped) return;

  clearWaveTimers();
  clearTargetHighlights();
  state = result.state;

  if (result.waves.length === 0 || prefersReducedMotion.matches) {
    finishTurn(result.waves.length, result.scoreDelta);
    pulseCell(result.dropRow, col, "is-dropped");
    return;
  }

  isAnimating = true;
  updateHud();
  for (let c = 0; c < COLS; c += 1) {
    columnButtons[c].disabled = true;
  }

  preGrid[result.dropRow][col] = droppedValue;
  for (let row = 0; row < ROWS; row += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const value = preGrid[row][c];
      const cell = cellElements[row][c];
      cell.dataset.value = getTileTone(value);
      cell.dataset.digits = value > 0 ? String(String(value).length) : "1";
      cell.textContent = value > 0 ? String(value) : "";
    }
  }
  pulseCell(result.dropRow, col, "is-dropped");

  result.waves.forEach((wave, index) => {
    const timer = window.setTimeout(() => {
      for (let row = 0; row < ROWS; row += 1) {
        for (let c = 0; c < COLS; c += 1) {
          const value = wave.grid[row][c];
          const cell = cellElements[row][c];
          cell.dataset.value = getTileTone(value);
          cell.dataset.digits = value > 0 ? String(String(value).length) : "1";
          cell.textContent = value > 0 ? String(value) : "";
        }
      }
      for (const item of wave.merged) {
        pulseCell(item.row, item.col, "is-merged");
      }
    }, (index + 1) * WAVE_DELAY_MS);
    waveTimers.push(timer);
  });

  const endTimer = window.setTimeout(() => {
    finishTurn(result.waves.length, result.scoreDelta);
  }, (result.waves.length + 1) * WAVE_DELAY_MS);
  waveTimers.push(endTimer);
}

function undoMove() {
  if (isAnimating || state.history.length === 0) return;
  closeMenu();
  closeDialog();
  clearWaveTimers();
  state = applyUndo(state);
  saveGameState(state);
  comboNoteEl.textContent = "";
  renderGrid(state.grid);
  updateHud();
  announce("Movimiento deshecho.");
}

function restartGame() {
  closeMenu();
  closeDialog();
  clearWaveTimers();
  isAnimating = false;
  state = createInitialState(state.bestScore);
  saveGameState(state);
  comboNoteEl.textContent = "";
  renderGrid(state.grid);
  updateHud();
  announce("Nueva partida iniciada.");
}

function handleKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (menuDialogEl.open) return;
  if (event.key >= "1" && event.key <= "5" && !dialogEl.open) {
    event.preventDefault();
    handleColumnClick(Number(event.key) - 1);
    return;
  }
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

if (state.gameOver) {
  openGameOverDialog();
}

undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartGame);
window.addEventListener("keydown", handleKeyDown);
