import { initGameMenu } from "../menu.js";
import {
  applyUndo,
  applyVictoryScore,
  createLevelState,
  getEndpointColorAt,
  getFlowMeta,
  getLevelData,
  getPathColorAt,
  getStats,
  isAdjacent,
  isFlowComplete,
  loadGameState,
  pushHistory,
  saveGameState,
} from "./game.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const boardEl = document.getElementById("board");
const gridEl = document.getElementById("grid-layer");
const svgEl = document.getElementById("pipe-layer");
const levelValueEl = document.getElementById("level-value");
const flowsValueEl = document.getElementById("flows-value");
const coverageValueEl = document.getElementById("coverage-value");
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
let levelData = getLevelData(state.level);
let cellElements = [];
let activeColor = 0;
let activePointerId = null;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function buildGrid() {
  levelData = getLevelData(state.level);
  gridEl.style.gridTemplateColumns = `repeat(${levelData.size}, 1fr)`;
  gridEl.style.gridTemplateRows = `repeat(${levelData.size}, 1fr)`;

  cellElements = [];
  const fragment = document.createDocumentFragment();
  for (let r = 0; r < levelData.size; r += 1) {
    for (let c = 0; c < levelData.size; c += 1) {
      const cell = document.createElement("div");
      cell.className = "f-cell";
      const epColor = getEndpointColorAt(levelData.endpoints, r, c);
      if (epColor > 0) {
        const meta = getFlowMeta(epColor);
        const dot = document.createElement("span");
        dot.className = "endpoint-dot";
        dot.style.backgroundColor = meta.color;
        dot.style.color = meta.ink;
        dot.textContent = meta.symbol;
        dot.setAttribute("aria-label", `Punto ${meta.name}`);
        cell.appendChild(dot);
      }
      cellElements.push(cell);
      fragment.appendChild(cell);
    }
  }
  gridEl.replaceChildren(fragment);
}

function renderPipes() {
  const gridRect = gridEl.getBoundingClientRect();
  if (gridRect.width === 0 || gridRect.height === 0) return;

  svgEl.setAttribute("viewBox", `0 0 ${gridRect.width} ${gridRect.height}`);

  const sampleCell = cellElements[0];
  const strokeWidth = sampleCell
    ? sampleCell.getBoundingClientRect().width * 0.38
    : (gridRect.width / levelData.size) * 0.38;

  const fragment = document.createDocumentFragment();
  for (const colorId of levelData.colorIds) {
    const list = state.paths[colorId];
    if (!list || list.length < 2) continue;
    const meta = getFlowMeta(colorId);
    const points = list
      .map((pt) => {
        const cell = cellElements[pt.row * levelData.size + pt.col];
        if (!cell) return null;
        const cellRect = cell.getBoundingClientRect();
        const cx = cellRect.left - gridRect.left + cellRect.width / 2;
        const cy = cellRect.top - gridRect.top + cellRect.height / 2;
        return `${cx},${cy}`;
      })
      .filter(Boolean)
      .join(" ");
    if (!points) continue;
    const polyline = document.createElementNS(SVG_NS, "polyline");
    polyline.setAttribute("points", points);
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", meta.color);
    polyline.setAttribute("stroke-width", String(strokeWidth));
    polyline.setAttribute("stroke-linecap", "round");
    polyline.setAttribute("stroke-linejoin", "round");
    polyline.setAttribute(
      "opacity",
      isFlowComplete(levelData.endpoints, state.paths, colorId) ? "0.92" : "0.78",
    );
    fragment.appendChild(polyline);
  }
  svgEl.replaceChildren(fragment);
}

function updateHud() {
  const stats = getStats(levelData, state.paths);
  levelValueEl.textContent = String(state.level);
  flowsValueEl.textContent = `${stats.completed}/${stats.totalFlows}`;
  coverageValueEl.textContent = `${stats.coverage}%`;
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  undoDockBtn.disabled = state.history.length === 0;
}

function getCellFromPointer(event) {
  const rect = gridEl.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) {
    return null;
  }
  const col = Math.floor((x / rect.width) * levelData.size);
  const row = Math.floor((y / rect.height) * levelData.size);
  if (row < 0 || row >= levelData.size || col < 0 || col >= levelData.size) {
    return null;
  }
  return { row, col };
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
  dialogTitleEl.textContent = `Nivel ${state.level} completado`;
  dialogMessageEl.textContent = `${levelData.difficulty} · ${state.moves} trazos · Puntuación: ${state.score}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Siguiente nivel", "btn-primary", () => {
      closeDialog();
      state = createLevelState(state.level + 1, state.score, state.bestScore);
      saveGameState(state);
      buildGrid();
      renderPipes();
      updateHud();
      announce(`Nivel ${state.level} iniciado.`);
    }),
    createDialogButton("Repetir nivel", "btn-secondary", () => {
      restartLevel();
    }),
  );
  dialogEl.showModal();
  announce(`Nivel ${state.level} completado.`);
}

function handlePointerDown(event) {
  if (dialogEl.open || menuDialogEl.open || state.won) return;
  if (event.button !== 0 && event.pointerType === "mouse") return;
  const cell = getCellFromPointer(event);
  if (!cell) return;

  const epColor = getEndpointColorAt(levelData.endpoints, cell.row, cell.col);
  const pathColor = getPathColorAt(state.paths, cell.row, cell.col);

  if (epColor > 0) {
    state = pushHistory(state);
    state.paths[epColor] = [cell];
    state.moves += 1;
    activeColor = epColor;
  } else if (pathColor > 0) {
    state = pushHistory(state);
    const list = state.paths[pathColor];
    const cutIdx = list.findIndex((pt) => pt.row === cell.row && pt.col === cell.col);
    if (cutIdx !== -1) {
      state.paths[pathColor] = list.slice(0, cutIdx + 1);
    }
    state.moves += 1;
    activeColor = pathColor;
  } else {
    return;
  }

  activePointerId = event.pointerId;
  boardEl.setPointerCapture?.(event.pointerId);
  renderPipes();
  updateHud();
}

function handlePointerMove(event) {
  if (activeColor === 0 || event.pointerId !== activePointerId) return;
  const cell = getCellFromPointer(event);
  if (!cell) return;

  const list = state.paths[activeColor];
  if (!list || list.length === 0) return;

  const last = list[list.length - 1];
  if (last.row === cell.row && last.col === cell.col) return;

  const existingIdx = list.findIndex((pt) => pt.row === cell.row && pt.col === cell.col);
  if (existingIdx !== -1) {
    state.paths[activeColor] = list.slice(0, existingIdx + 1);
    renderPipes();
    updateHud();
    return;
  }

  if (!isAdjacent(last, cell)) return;
  if (isFlowComplete(levelData.endpoints, state.paths, activeColor)) return;

  const epColor = getEndpointColorAt(levelData.endpoints, cell.row, cell.col);
  if (epColor > 0 && epColor !== activeColor) return;

  const otherPath = getPathColorAt(state.paths, cell.row, cell.col);
  if (otherPath > 0 && otherPath !== activeColor) return;

  list.push(cell);
  renderPipes();
  updateHud();
}

function finishDrag(event) {
  if (activeColor === 0) return;
  if (event && activePointerId !== null && event.pointerId !== activePointerId) return;

  activeColor = 0;
  activePointerId = null;

  const stats = getStats(levelData, state.paths);
  if (stats.won && !state.won) {
    state = applyVictoryScore(state);
    saveGameState(state);
    updateHud();
    openWinDialog();
  } else {
    saveGameState(state);
    updateHud();
  }
}

function undoMove() {
  if (state.history.length === 0) return;
  closeMenu();
  closeDialog();
  activeColor = 0;
  activePointerId = null;
  state = applyUndo(state);
  saveGameState(state);
  renderPipes();
  updateHud();
  announce("Trazo deshecho.");
}

function restartLevel() {
  closeMenu();
  closeDialog();
  activeColor = 0;
  activePointerId = null;
  state = createLevelState(state.level, state.score, state.bestScore);
  saveGameState(state);
  buildGrid();
  renderPipes();
  updateHud();
  announce(`Nivel ${state.level} reiniciado.`);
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
    restartLevel();
  }
}

buildGrid();
renderPipes();
updateHud();

if (state.won) {
  openWinDialog();
}

boardEl.addEventListener("pointerdown", handlePointerDown);
boardEl.addEventListener("pointermove", handlePointerMove);
window.addEventListener("pointerup", finishDrag);
window.addEventListener("pointercancel", finishDrag);
undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartLevel);
window.addEventListener("keydown", handleKeyDown);

if (typeof ResizeObserver === "function") {
  new ResizeObserver(renderPipes).observe(gridEl);
} else {
  window.addEventListener("resize", renderPipes);
}
