import { initGameMenu } from "../menu.js";
import {
  TUBE_CAPACITY,
  applyPour,
  applyUndo,
  canPour,
  createLevelState,
  getColorMeta,
  getLevelConfig,
  isTubeComplete,
  loadGameState,
  restartLevelState,
  saveGameState,
} from "./game.js";

const boardEl = document.getElementById("board");
const levelValueEl = document.getElementById("level-value");
const movesValueEl = document.getElementById("moves-value");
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
let selectedIndex = null;
let lastTargetIndex = -1;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function buildTubeLabel(tube, index) {
  const num = index + 1;
  if (tube.length === 0) {
    return `Tubo ${num}: vacío`;
  }
  const topColor = getColorMeta(tube[tube.length - 1]);
  const base = `Tubo ${num}: ${tube.length} de ${TUBE_CAPACITY} segmentos, superior ${topColor.name}`;
  if (isTubeComplete(tube)) {
    return `${base}, completado`;
  }
  if (selectedIndex === index) {
    return `${base}, seleccionado`;
  }
  return base;
}

function renderBoard() {
  const count = state.tubes.length;
  boardEl.dataset.tubes = String(count);

  const fragment = document.createDocumentFragment();
  state.tubes.forEach((tube, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tube";
    btn.dataset.index = String(index);

    const isSelected = selectedIndex === index;
    const isComplete = isTubeComplete(tube);
    const isValidTarget =
      selectedIndex !== null &&
      selectedIndex !== index &&
      canPour(state.tubes, selectedIndex, index);

    if (isSelected) btn.classList.add("is-selected");
    if (isComplete) btn.classList.add("is-complete");
    if (isValidTarget) btn.classList.add("is-target");
    if (index === lastTargetIndex) btn.classList.add("is-poured");

    btn.setAttribute("aria-pressed", String(isSelected));
    btn.setAttribute("aria-label", buildTubeLabel(tube, index));

    for (let slot = 0; slot < TUBE_CAPACITY; slot += 1) {
      const segment = document.createElement("span");
      const colorId = tube[slot];
      if (colorId) {
        const meta = getColorMeta(colorId);
        segment.className = "segment";
        segment.style.backgroundColor = meta.bg;
        segment.style.color = meta.fg;
        segment.textContent = meta.symbol;
      } else {
        segment.className = "segment segment-empty";
      }
      segment.setAttribute("aria-hidden", "true");
      btn.appendChild(segment);
    }

    btn.addEventListener("click", () => handleTubeClick(index));
    fragment.appendChild(btn);
  });

  boardEl.replaceChildren(fragment);
  lastTargetIndex = -1;
}

function updateHud() {
  levelValueEl.textContent = String(state.level);
  movesValueEl.textContent = String(state.moves);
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
  if (dialogEl.open) {
    dialogEl.close();
  }
}

function openWinDialog() {
  const { difficulty } = getLevelConfig(state.level);
  dialogTitleEl.textContent = `Nivel ${state.level} completado`;
  dialogMessageEl.textContent = `${difficulty} · ${state.moves} movimientos · Puntuación: ${state.score}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Siguiente nivel", "btn-primary", () => {
      closeDialog();
      selectedIndex = null;
      state = createLevelState(state.level + 1, state.score, state.bestScore);
      saveGameState(state);
      renderBoard();
      updateHud();
      announce(`Nivel ${state.level} iniciado.`);
    }),
    createDialogButton("Repetir nivel", "btn-secondary", () => {
      restartLevel();
    }),
  );
  dialogEl.showModal();
  announce(`Nivel ${state.level} completado en ${state.moves} movimientos.`);
}

function handleTubeClick(index) {
  if (dialogEl.open || menuDialogEl.open || state.won) return;

  const tube = state.tubes[index];

  if (selectedIndex === null) {
    if (tube.length === 0 || isTubeComplete(tube)) return;
    selectedIndex = index;
    renderBoard();
    announce(`Tubo ${index + 1} seleccionado.`);
    return;
  }

  if (selectedIndex === index) {
    selectedIndex = null;
    renderBoard();
    return;
  }

  if (canPour(state.tubes, selectedIndex, index)) {
    const result = applyPour(state, selectedIndex, index);
    if (result.poured) {
      state = result.state;
      selectedIndex = null;
      lastTargetIndex = index;
      saveGameState(state);
      renderBoard();
      updateHud();
      if (state.won) {
        openWinDialog();
      }
    }
    return;
  }

  if (tube.length > 0 && !isTubeComplete(tube)) {
    selectedIndex = index;
    renderBoard();
    announce(`Tubo ${index + 1} seleccionado.`);
  } else {
    selectedIndex = null;
    renderBoard();
  }
}

function undoMove() {
  if (state.history.length === 0) return;
  closeMenu();
  closeDialog();
  selectedIndex = null;
  state = applyUndo(state);
  saveGameState(state);
  renderBoard();
  updateHud();
  announce("Movimiento deshecho.");
}

function restartLevel() {
  closeMenu();
  closeDialog();
  selectedIndex = null;
  state = restartLevelState(state);
  saveGameState(state);
  renderBoard();
  updateHud();
  announce(`Nivel ${state.level} reiniciado.`);
}

function handleKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (menuDialogEl.open) return;

  if (event.key >= "1" && event.key <= "9" && !dialogEl.open) {
    const index = Number(event.key) - 1;
    if (index < state.tubes.length) {
      event.preventDefault();
      handleTubeClick(index);
    }
    return;
  }

  if (event.key === "z" || event.key === "Z" || event.key === "u" || event.key === "U") {
    event.preventDefault();
    undoMove();
    return;
  }

  if ((event.key === "r" || event.key === "R") && !dialogEl.open) {
    event.preventDefault();
    restartLevel();
  }
}

renderBoard();
updateHud();

if (state.won) {
  openWinDialog();
}

undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartLevel);
window.addEventListener("keydown", handleKeyDown);
