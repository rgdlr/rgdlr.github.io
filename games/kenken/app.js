import { initGameMenu } from "../menu.js";
import {
  applyUndo,
  createLevelState,
  getConflicts,
  loadGameState,
  restartLevelState,
  saveGameState,
  setCellValue,
} from "./game.js";

const boardEl = document.getElementById("board");
const keypadEl = document.getElementById("keypad");
const levelValueEl = document.getElementById("level-value");
const sizeValueEl = document.getElementById("size-value");
const timeValueEl = document.getElementById("time-value");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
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

let state = loadGameState();
let selected = { row: 0, col: 0 };
let elapsedSeconds = 0;
let timerId = null;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function startTimer() {
  if (timerId !== null) window.clearInterval(timerId);
  timerId = window.setInterval(() => {
    if (!state.won && !menuDialogEl.open && !dialogEl.open) {
      elapsedSeconds += 1;
      timeValueEl.textContent = formatTime(elapsedSeconds);
    }
  }, 1000);
}

function ensureSelectable() {
  const cage = state.cages[state.cageMap[selected.row]?.[selected.col]];
  if (!cage || cage.cells.length > 1) return;
  for (let r = 0; r < state.size; r += 1) {
    for (let c = 0; c < state.size; c += 1) {
      if (state.cages[state.cageMap[r][c]].cells.length > 1) {
        selected = { row: r, col: c };
        return;
      }
    }
  }
}

function renderBoard() {
  const { size, grid, cages, cageMap } = state;
  const conflicts = getConflicts(state);
  const gridEl = document.createElement("div");
  gridEl.className = "kenken-grid";
  gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  gridEl.style.gridTemplateRows = `repeat(${size}, 1fr)`;

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const cageId = cageMap[r][c];
      const cage = cages[cageId];
      const isAnchor = cage.cells[0].row === r && cage.cells[0].col === c;
      const isFixed = cage.cells.length === 1;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "k-cell";
      if (selected.row === r && selected.col === c && !isFixed) {
        btn.classList.add("is-selected");
      }
      if (isFixed) btn.classList.add("is-fixed");
      if (conflicts.has(`${r},${c}`)) btn.classList.add("is-conflict");

      if (r === 0) btn.classList.add("is-outer-top");
      else if (cageMap[r - 1][c] !== cageId) btn.classList.add("b-top");
      if (r === size - 1) btn.classList.add("is-outer-bottom");
      else if (cageMap[r + 1][c] !== cageId) btn.classList.add("b-bottom");
      if (c === 0) btn.classList.add("is-outer-left");
      else if (cageMap[r][c - 1] !== cageId) btn.classList.add("b-left");
      if (c === size - 1) btn.classList.add("is-outer-right");
      else if (cageMap[r][c + 1] !== cageId) btn.classList.add("b-right");

      if (isAnchor) {
        const clue = document.createElement("span");
        clue.className = "k-clue";
        clue.textContent = cage.label;
        btn.appendChild(clue);
      }

      const val = document.createElement("span");
      val.className = "k-value";
      val.textContent = grid[r][c] > 0 ? String(grid[r][c]) : "";
      btn.appendChild(val);

      btn.setAttribute(
        "aria-label",
        `Fila ${r + 1}, columna ${c + 1}, jaula ${cage.label}, valor ${grid[r][c] || "vacío"}`,
      );
      btn.addEventListener("click", () => {
        if (isFixed || state.won || menuDialogEl.open) return;
        selected = { row: r, col: c };
        renderBoard();
      });
      gridEl.appendChild(btn);
    }
  }
  boardEl.replaceChildren(gridEl);
}

function createBackspaceIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M21 6H9l-6 6 6 6h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1Z");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linejoin", "round");

  const cross = document.createElementNS(ns, "path");
  cross.setAttribute("d", "M16.5 9.5 11.5 14.5M11.5 9.5l5 5");
  cross.setAttribute("stroke", "currentColor");
  cross.setAttribute("stroke-width", "1.8");
  cross.setAttribute("stroke-linecap", "round");

  svg.append(path, cross);
  return svg;
}

function renderKeypad() {
  const frag = document.createDocumentFragment();
  for (let n = 1; n <= state.size; n += 1) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "key-btn";
    btn.textContent = String(n);
    btn.addEventListener("click", () => applyInput(n));
    frag.appendChild(btn);
  }
  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "key-btn";
  clearBtn.appendChild(createBackspaceIcon());
  clearBtn.setAttribute("aria-label", "Borrar casilla");
  clearBtn.addEventListener("click", () => applyInput(0));
  frag.appendChild(clearBtn);
  keypadEl.replaceChildren(frag);
}

function updateHud() {
  levelValueEl.textContent = String(state.level);
  sizeValueEl.textContent = `${state.size}×${state.size}`;
  timeValueEl.textContent = formatTime(elapsedSeconds);
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  undoDockBtn.disabled = state.history.length === 0;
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
  if (dialogEl.open) dialogEl.close();
}

function openWinDialog() {
  dialogTitleEl.textContent = `Nivel ${state.level} completado`;
  dialogMessageEl.textContent = `${state.difficulty} (${state.size}×${state.size}) · ${formatTime(elapsedSeconds)} · Puntuación: ${state.score}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Siguiente nivel", "btn-primary", () => {
      closeDialog();
      elapsedSeconds = 0;
      state = createLevelState(state.level + 1, state.score, state.bestScore);
      saveGameState(state);
      ensureSelectable();
      renderBoard();
      renderKeypad();
      updateHud();
      announce(`Nivel ${state.level} iniciado.`);
    }),
    createDialogButton("Repetir nivel", "btn-secondary", () => {
      restartLevel();
    }),
  );
  dialogEl.showModal();
  announce(`KenKen nivel ${state.level} completado.`);
}

function applyInput(value) {
  if (state.won || dialogEl.open || menuDialogEl.open) return;
  const res = setCellValue(state, selected.row, selected.col, value);
  if (!res.changed) return;
  state = res.state;
  saveGameState(state);
  renderBoard();
  updateHud();
  if (res.won) {
    openWinDialog();
  }
}

function undoMove() {
  if (state.history.length === 0 || menuDialogEl.open) return;
  closeDialog();
  state = applyUndo(state);
  saveGameState(state);
  renderBoard();
  updateHud();
}

function restartLevel() {
  closeMenu();
  closeDialog();
  elapsedSeconds = 0;
  state = restartLevelState(state);
  saveGameState(state);
  ensureSelectable();
  renderBoard();
  updateHud();
  announce(`Nivel ${state.level} reiniciado.`);
}

window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || menuDialogEl.open) return;
  if (event.key >= "1" && event.key <= String(state.size)) {
    event.preventDefault();
    applyInput(Number(event.key));
  } else if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
    event.preventDefault();
    applyInput(0);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    selected = { row: (selected.row + state.size - 1) % state.size, col: selected.col };
    renderBoard();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    selected = { row: (selected.row + 1) % state.size, col: selected.col };
    renderBoard();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    selected = { row: selected.row, col: (selected.col + state.size - 1) % state.size };
    renderBoard();
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    selected = { row: selected.row, col: (selected.col + 1) % state.size };
    renderBoard();
  } else if (event.key === "z" || event.key === "Z" || event.key === "u" || event.key === "U") {
    event.preventDefault();
    undoMove();
  } else if ((event.key === "r" || event.key === "R") && !dialogEl.open) {
    event.preventDefault();
    restartLevel();
  }
});

ensureSelectable();
renderBoard();
renderKeypad();
updateHud();
startTimer();

if (state.won) {
  openWinDialog();
}

undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartLevel);
