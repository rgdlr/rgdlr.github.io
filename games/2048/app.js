import { initGameMenu } from "../menu.js";
import {
  BOARD_SIZE,
  applyMove,
  applyUndo,
  createInitialState,
  loadGameState,
  saveGameState,
} from "./game.js";

const SWIPE_THRESHOLD = 28;
const CLEANUP_DELAY_MS = 160;

const boardEl = document.getElementById("board");
const gridLayerEl = boardEl.querySelector(".grid-layer");
const tileLayerEl = document.getElementById("tile-layer");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
const scoreDeltaEl = document.getElementById("score-delta");
const undoDockBtn = document.getElementById("undo-dock-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const menuDialogEl = document.getElementById("game-menu");
const statusAnnouncerEl = document.getElementById("status-announcer");
const dialogEl = document.getElementById("game-dialog");
const dialogTitleEl = document.getElementById("dialog-title");
const dialogMessageEl = document.getElementById("dialog-message");
const dialogActionsEl = document.getElementById("dialog-actions");

const { closeMenu } = initGameMenu(menuBtn, menuDialogEl);

const tileElements = new Map();
let departingElements = [];
let cleanupTimer = null;
let pointerStart = null;
let dialogMode = null;
let state = loadGameState();

const KEY_TO_DIRECTION = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  W: "up",
  s: "down",
  S: "down",
  a: "left",
  A: "left",
  d: "right",
  D: "right",
};

function buildBackgroundGrid() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i += 1) {
    const cell = document.createElement("div");
    cell.className = "grid-cell";
    fragment.appendChild(cell);
  }
  gridLayerEl.appendChild(fragment);
}

function getTileDataValue(value) {
  return value <= 2048 ? String(value) : "super";
}

function createTileElement(tile) {
  const wrapper = document.createElement("div");
  wrapper.className = "tile";
  wrapper.dataset.value = getTileDataValue(tile.value);
  wrapper.dataset.digits = String(String(tile.value).length);
  wrapper.style.setProperty("--row", String(tile.row));
  wrapper.style.setProperty("--col", String(tile.col));

  const inner = document.createElement("div");
  inner.className = "tile-inner";
  inner.textContent = String(tile.value);
  wrapper.appendChild(inner);

  return wrapper;
}

function clearDeparting() {
  if (cleanupTimer !== null) {
    window.clearTimeout(cleanupTimer);
    cleanupTimer = null;
  }
  for (const el of departingElements) {
    el.remove();
  }
  departingElements = [];
}

function updateScores(scoreDelta = 0) {
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  undoDockBtn.disabled = state.history.length === 0;

  if (scoreDelta > 0) {
    scoreDeltaEl.textContent = `+${scoreDelta}`;
    scoreDeltaEl.classList.remove("is-visible");
    void scoreDeltaEl.offsetWidth;
    scoreDeltaEl.classList.add("is-visible");
  }
}

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function renderGrid(departing = []) {
  clearDeparting();

  const departingIds = new Set(departing.map((item) => item.id));
  const activeIds = new Set();

  for (const item of departing) {
    const existing = tileElements.get(item.id);
    if (!existing) continue;
    existing.classList.remove("is-new", "is-merged");
    existing.classList.add("is-departing");
    existing.style.setProperty("--row", String(item.row));
    existing.style.setProperty("--col", String(item.col));
    departingElements.push(existing);
    tileElements.delete(item.id);
  }

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const tile = state.grid[row][col];
      if (!tile) continue;

      activeIds.add(tile.id);
      const existing = tileElements.get(tile.id);

      if (existing) {
        existing.style.setProperty("--row", String(row));
        existing.style.setProperty("--col", String(col));
        existing.classList.remove("is-new", "is-merged");
      } else {
        const el = createTileElement({ ...tile, row, col });
        if (tile.isMerged) {
          el.classList.add("is-merged");
        } else if (tile.isNew) {
          el.classList.add("is-new");
        }
        tileLayerEl.appendChild(el);
        tileElements.set(tile.id, el);
      }
    }
  }

  for (const [id, el] of tileElements.entries()) {
    if (!activeIds.has(id) && !departingIds.has(id)) {
      el.remove();
      tileElements.delete(id);
    }
  }

  if (departingElements.length > 0) {
    cleanupTimer = window.setTimeout(clearDeparting, CLEANUP_DELAY_MS);
  }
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
  dialogMode = null;
}

function openWinDialog() {
  dialogMode = "win";
  dialogTitleEl.textContent = "¡Llegaste a 2048!";
  dialogMessageEl.textContent =
    "Puedes seguir sumando puntos o empezar una partida nueva.";
  dialogActionsEl.replaceChildren(
    createDialogButton("Seguir jugando", "btn-primary", () => {
      state = { ...state, keepPlaying: true };
      saveGameState(state);
      closeDialog();
    }),
    createDialogButton("Nueva partida", "btn-secondary", () => {
      restartGame();
    }),
  );
  dialogEl.showModal();
  announce("Has llegado a la ficha 2048.");
}

function openGameOverDialog() {
  dialogMode = "gameover";
  dialogTitleEl.textContent = "Sin movimientos";
  dialogMessageEl.textContent = `Puntuación final: ${state.score}.`;
  const buttons = [
    createDialogButton("Nueva partida", "btn-primary", () => {
      restartGame();
    }),
  ];
  if (state.history.length > 0) {
    buttons.push(
      createDialogButton("Deshacer", "btn-secondary", () => {
        undoMove();
      }),
    );
  }
  dialogActionsEl.replaceChildren(...buttons);
  dialogEl.showModal();
  announce(`Sin movimientos. Puntuación final: ${state.score}.`);
}

function checkEndState(previousWon) {
  if (state.won && !previousWon && !state.keepPlaying) {
    openWinDialog();
  } else if (state.gameOver) {
    openGameOverDialog();
  }
}

function handleMove(direction) {
  if (dialogEl.open || menuDialogEl.open) return;

  const previousWon = state.won;
  const result = applyMove(state, direction);
  if (!result.moved) return;

  state = result.state;
  saveGameState(state);
  renderGrid(result.departing);
  updateScores(result.scoreDelta);

  if (result.scoreDelta > 0) {
    announce(`Puntuación: ${state.score}.`);
  }
  checkEndState(previousWon);
}

function undoMove() {
  if (state.history.length === 0) return;
  closeMenu();
  closeDialog();
  state = applyUndo(state);
  saveGameState(state);
  renderGrid();
  updateScores();
  announce("Movimiento deshecho.");
}

function restartGame() {
  closeMenu();
  closeDialog();
  clearDeparting();
  for (const el of tileElements.values()) {
    el.remove();
  }
  tileElements.clear();
  state = createInitialState(state.bestScore);
  saveGameState(state);
  renderGrid();
  updateScores();
  announce("Nueva partida iniciada.");
}

function handleKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (menuDialogEl.open) return;

  const direction = KEY_TO_DIRECTION[event.key];
  if (direction) {
    if (!dialogEl.open) {
      event.preventDefault();
      handleMove(direction);
    }
    return;
  }

  if (event.key === "z" || event.key === "Z" || event.key === "u" || event.key === "U") {
    event.preventDefault();
    undoMove();
    return;
  }

  if (event.key === "r" || event.key === "R") {
    if (!dialogEl.open) {
      event.preventDefault();
      restartGame();
    }
  }
}

function handlePointerDown(event) {
  if (dialogEl.open || menuDialogEl.open) return;
  if (event.button !== 0 && event.pointerType === "mouse") return;
  pointerStart = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
  };
}

function handlePointerUp(event) {
  if (!pointerStart || event.pointerId !== pointerStart.id) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;

  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (Math.max(absX, absY) < SWIPE_THRESHOLD) return;

  if (absX > absY) {
    handleMove(dx > 0 ? "right" : "left");
  } else {
    handleMove(dy > 0 ? "down" : "up");
  }
}

function handleDialogCancel() {
  if (dialogMode === "win") {
    state = { ...state, keepPlaying: true };
    saveGameState(state);
  }
  dialogMode = null;
}

function handleDialogClick(event) {
  if (event.target === dialogEl && dialogMode === "win") {
    state = { ...state, keepPlaying: true };
    saveGameState(state);
    closeDialog();
  }
}

buildBackgroundGrid();
renderGrid();
updateScores();

if (state.gameOver) {
  openGameOverDialog();
}

window.addEventListener("keydown", handleKeyDown);
boardEl.addEventListener("pointerdown", handlePointerDown);
window.addEventListener("pointerup", handlePointerUp);
window.addEventListener("pointercancel", () => {
  pointerStart = null;
});
undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartGame);
dialogEl.addEventListener("cancel", handleDialogCancel);
dialogEl.addEventListener("click", handleDialogClick);
