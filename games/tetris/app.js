import { initGameMenu } from "../menu.js";
import {
  COLS,
  PIECE_SHAPES,
  ROWS,
  createInitialState,
  getDropIntervalMs,
  getGhostRow,
  hardDrop,
  loadBestScore,
  movePiece,
  rotatePiece,
  saveBestScore,
  stepGravity,
  togglePause,
} from "./game.js";

const boardEl = document.getElementById("board");
const nextPreviewEl = document.getElementById("next-preview");
const levelValueEl = document.getElementById("level-value");
const linesValueEl = document.getElementById("lines-value");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
const pauseBtn = document.getElementById("pause-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const menuDialogEl = document.getElementById("game-menu");
const statusAnnouncerEl = document.getElementById("status-announcer");
const dialogEl = document.getElementById("game-dialog");
const dialogTitleEl = document.getElementById("dialog-title");
const dialogMessageEl = document.getElementById("dialog-message");
const dialogActionsEl = document.getElementById("dialog-actions");
const pauseOverlayEl = document.getElementById("pause-overlay");

const leftBtn = document.getElementById("btn-left");
const rotateBtn = document.getElementById("btn-rotate");
const rightBtn = document.getElementById("btn-right");
const downBtn = document.getElementById("btn-down");
const dropBtn = document.getElementById("btn-drop");

const { closeMenu } = initGameMenu(menuBtn, menuDialogEl);

const cellElements = [];
const previewCells = [];

let state = createInitialState(loadBestScore());
let wasPausedBeforeMenu = false;
let lastFrameTime = 0;
let dropElapsed = 0;
let rafId = null;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function buildBoard() {
  const fragment = document.createDocumentFragment();
  for (let r = 0; r < ROWS; r += 1) {
    const rowCells = [];
    for (let c = 0; c < COLS; c += 1) {
      const cell = document.createElement("span");
      cell.className = "t-cell";
      cell.setAttribute("aria-hidden", "true");
      rowCells.push(cell);
      fragment.appendChild(cell);
    }
    cellElements.push(rowCells);
  }
  boardEl.appendChild(fragment);
}

function buildPreview() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 8; i += 1) {
    const cell = document.createElement("span");
    cell.className = "mini-cell";
    previewCells.push(cell);
    fragment.appendChild(cell);
  }
  nextPreviewEl.appendChild(fragment);
}

function renderPreview() {
  const shape = PIECE_SHAPES[state.nextType];
  const grid = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const offsetCol = state.nextType === "O" ? 1 : state.nextType === "I" ? 0 : 0;
  for (let r = 0; r < Math.min(2, shape.length); r += 1) {
    const srcRow = state.nextType === "I" ? r + 1 : r;
    if (srcRow >= shape.length) continue;
    for (let c = 0; c < shape[srcRow].length; c += 1) {
      if (shape[srcRow][c] && c + offsetCol < 4) {
        grid[r][c + offsetCol] = 1;
      }
    }
  }
  let idx = 0;
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const el = previewCells[idx];
      if (grid[r][c]) {
        el.dataset.piece = state.nextType;
      } else {
        el.removeAttribute("data-piece");
      }
      idx += 1;
    }
  }
}

function renderBoard() {
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const el = cellElements[r][c];
      const val = state.board[r][c];
      if (val) {
        el.dataset.piece = val;
        el.classList.remove("is-ghost");
      } else {
        el.removeAttribute("data-piece");
        el.classList.remove("is-ghost");
      }
    }
  }

  if (state.piece) {
    const ghostRow = getGhostRow(state.board, state.piece);
    const { matrix, row, col, type } = state.piece;

    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) continue;
        const gr = ghostRow + r;
        const gc = col + c;
        if (gr >= 0 && gr < ROWS && gc >= 0 && gc < COLS && !state.board[gr][gc]) {
          cellElements[gr][gc].classList.add("is-ghost");
          cellElements[gr][gc].dataset.piece = type;
        }
      }
    }

    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) continue;
        const pr = row + r;
        const pc = col + c;
        if (pr >= 0 && pr < ROWS && pc >= 0 && pc < COLS) {
          cellElements[pr][pc].classList.remove("is-ghost");
          cellElements[pr][pc].dataset.piece = type;
        }
      }
    }
  }

  pauseOverlayEl.hidden = !state.paused || state.gameOver;
}

function updateHud() {
  levelValueEl.textContent = String(state.level);
  linesValueEl.textContent = String(state.lines);
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  pauseBtn.textContent = state.paused ? "Seguir" : "Pausa";
  pauseBtn.disabled = state.gameOver;
  renderPreview();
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
  saveBestScore(state.bestScore);
  dialogTitleEl.textContent = "Fin de partida";
  dialogMessageEl.textContent = `Puntuación: ${state.score} · ${state.lines} líneas · Nivel ${state.level}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Reiniciar", "btn-primary", () => {
      restartGame();
    }),
  );
  dialogEl.showModal();
  announce(`Fin de partida. Puntuación final: ${state.score}.`);
}

function syncAfterAction(lockedOrCleared = false) {
  if (lockedOrCleared) {
    saveBestScore(state.bestScore);
  }
  renderBoard();
  updateHud();
  if (state.gameOver) {
    openGameOverDialog();
  }
}

function handleTogglePause() {
  if (state.gameOver || menuDialogEl.open) return;
  state = togglePause(state);
  dropElapsed = 0;
  renderBoard();
  updateHud();
  announce(state.paused ? "Partida en pausa." : "Partida reanudada.");
}

function restartGame() {
  closeMenu();
  closeDialog();
  wasPausedBeforeMenu = false;
  dropElapsed = 0;
  state = createInitialState(state.bestScore);
  renderBoard();
  updateHud();
  announce("Nueva partida iniciada.");
}

function handleLeft() {
  if (menuDialogEl.open || dialogEl.open) return;
  const res = movePiece(state, 0, -1);
  if (res.moved) {
    state = res.state;
    renderBoard();
  }
}

function handleRight() {
  if (menuDialogEl.open || dialogEl.open) return;
  const res = movePiece(state, 0, 1);
  if (res.moved) {
    state = res.state;
    renderBoard();
  }
}

function handleRotate() {
  if (menuDialogEl.open || dialogEl.open) return;
  const res = rotatePiece(state);
  if (res.rotated) {
    state = res.state;
    renderBoard();
  }
}

function handleSoftDrop() {
  if (menuDialogEl.open || dialogEl.open || state.paused || state.gameOver) return;
  const moved = movePiece(state, 1, 0);
  if (moved.moved) {
    state = {
      ...moved.state,
      score: moved.state.score + 1,
      bestScore: Math.max(moved.state.bestScore, moved.state.score + 1),
    };
    dropElapsed = 0;
    syncAfterAction(false);
  } else {
    const res = stepGravity(state);
    state = res.state;
    dropElapsed = 0;
    syncAfterAction(res.locked);
  }
}

function handleHardDrop() {
  if (menuDialogEl.open || dialogEl.open || state.paused || state.gameOver) return;
  const res = hardDrop(state);
  state = res.state;
  dropElapsed = 0;
  syncAfterAction(true);
}

function handleKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (menuDialogEl.open) return;

  if (event.key === "p" || event.key === "P") {
    event.preventDefault();
    handleTogglePause();
    return;
  }

  if (event.key === "r" || event.key === "R") {
    if (!dialogEl.open) {
      event.preventDefault();
      restartGame();
    }
    return;
  }

  if (dialogEl.open || state.paused || state.gameOver) return;

  switch (event.key) {
    case "ArrowLeft":
    case "a":
    case "A":
      event.preventDefault();
      handleLeft();
      break;
    case "ArrowRight":
    case "d":
    case "D":
      event.preventDefault();
      handleRight();
      break;
    case "ArrowUp":
    case "w":
    case "W":
      event.preventDefault();
      handleRotate();
      break;
    case "ArrowDown":
    case "s":
    case "S":
      event.preventDefault();
      handleSoftDrop();
      break;
    case " ":
      event.preventDefault();
      handleHardDrop();
      break;
    default:
      break;
  }
}

function tick(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const delta = Math.min(timestamp - lastFrameTime, 120);
  lastFrameTime = timestamp;

  if (!state.paused && !state.gameOver && !menuDialogEl.open && !dialogEl.open) {
    dropElapsed += delta;
    const interval = getDropIntervalMs(state.level);
    if (dropElapsed >= interval) {
      dropElapsed -= interval;
      const res = stepGravity(state);
      state = res.state;
      syncAfterAction(res.locked);
    }
  }

  rafId = window.requestAnimationFrame(tick);
}

menuBtn.addEventListener("click", () => {
  if (menuDialogEl.open && !state.gameOver) {
    wasPausedBeforeMenu = state.paused;
    if (!state.paused) {
      state = togglePause(state);
      renderBoard();
      updateHud();
    }
  }
});

menuDialogEl.addEventListener("close", () => {
  if (!state.gameOver && !wasPausedBeforeMenu && state.paused) {
    state = togglePause(state);
    dropElapsed = 0;
    renderBoard();
    updateHud();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && !state.paused && !state.gameOver) {
    state = togglePause(state);
    renderBoard();
    updateHud();
  }
});

buildBoard();
buildPreview();
renderBoard();
updateHud();

pauseBtn.addEventListener("click", handleTogglePause);
restartBtn.addEventListener("click", restartGame);
leftBtn.addEventListener("click", handleLeft);
rotateBtn.addEventListener("click", handleRotate);
rightBtn.addEventListener("click", handleRight);
downBtn.addEventListener("click", handleSoftDrop);
dropBtn.addEventListener("click", handleHardDrop);
window.addEventListener("keydown", handleKeyDown);

rafId = window.requestAnimationFrame(tick);
window.addEventListener("beforeunload", () => {
  if (rafId !== null) window.cancelAnimationFrame(rafId);
});
