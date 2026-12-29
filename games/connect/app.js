import { initGameMenu } from "../menu.js";
import {
  applyUndo,
  createLevelState,
  edgeKey,
  getLevelData,
  loadGameState,
  saveGameState,
  tryStep,
} from "./game.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const svgEl = document.getElementById("graph");
const levelValueEl = document.getElementById("level-value");
const edgesValueEl = document.getElementById("edges-value");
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
let isDragging = false;
let activePointerId = null;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function getNearestNode(event, maxDistance = 12) {
  const rect = svgEl.getBoundingClientRect();
  const px = ((event.clientX - rect.left) / rect.width) * 100;
  const py = ((event.clientY - rect.top) / rect.height) * 100;
  let bestIdx = -1;
  let bestDist = maxDistance;
  levelData.nodes.forEach((node, idx) => {
    const dist = Math.hypot(px - node.x, py - node.y);
    if (dist <= bestDist) {
      bestDist = dist;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

function renderGraph() {
  levelData = getLevelData(state.level);
  const usedSet = new Set(state.usedEdges);
  const currentNode =
    state.path.length > 0 ? state.path[state.path.length - 1] : -1;

  const fragment = document.createDocumentFragment();

  for (const [a, b] of levelData.edges) {
    const key = edgeKey(a, b);
    const nA = levelData.nodes[a];
    const nB = levelData.nodes[b];
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", String(nA.x));
    line.setAttribute("y1", String(nA.y));
    line.setAttribute("x2", String(nB.x));
    line.setAttribute("y2", String(nB.y));
    line.setAttribute(
      "class",
      usedSet.has(key) ? "edge edge-used" : "edge",
    );
    fragment.appendChild(line);
  }

  levelData.nodes.forEach((node, idx) => {
    const isCurrent = idx === currentNode;
    const isVisited = state.path.includes(idx);

    const group = document.createElementNS(SVG_NS, "g");
    const hit = document.createElementNS(SVG_NS, "circle");
    hit.setAttribute("cx", String(node.x));
    hit.setAttribute("cy", String(node.y));
    hit.setAttribute("r", "8.5");
    hit.setAttribute("fill", "transparent");
    hit.setAttribute("class", "node-hit");
    group.appendChild(hit);

    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", String(node.x));
    circle.setAttribute("cy", String(node.y));
    circle.setAttribute("r", isCurrent ? "4.6" : "3.6");
    circle.setAttribute(
      "class",
      isCurrent ? "node node-current" : isVisited ? "node node-visited" : "node",
    );
    group.appendChild(circle);

    fragment.appendChild(group);
  });

  svgEl.replaceChildren(fragment);
}

function updateHud() {
  levelValueEl.textContent = String(state.level);
  edgesValueEl.textContent = `${state.usedEdges.length}/${levelData.totalEdges}`;
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  undoDockBtn.disabled = state.path.length === 0;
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
  dialogMessageEl.textContent = `${levelData.difficulty} · ${levelData.totalEdges} líneas · Puntuación: ${state.score}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Siguiente nivel", "btn-primary", () => {
      closeDialog();
      state = createLevelState(state.level + 1, state.score, state.bestScore);
      saveGameState(state);
      renderGraph();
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

function attemptNode(nodeIdx) {
  if (nodeIdx < 0 || state.won) return;

  if (
    state.path.length >= 2 &&
    state.path[state.path.length - 2] === nodeIdx
  ) {
    state = applyUndo(state);
    saveGameState(state);
    renderGraph();
    updateHud();
    return;
  }

  const res = tryStep(state, nodeIdx);
  if (!res.stepped) return;
  state = res.state;
  saveGameState(state);
  renderGraph();
  updateHud();
  if (state.won) {
    isDragging = false;
    activePointerId = null;
    openWinDialog();
  }
}

function handlePointerDown(event) {
  if (dialogEl.open || menuDialogEl.open || state.won) return;
  if (event.button !== 0 && event.pointerType === "mouse") return;
  const nodeIdx = getNearestNode(event, 13);
  if (nodeIdx < 0) return;
  isDragging = true;
  activePointerId = event.pointerId;
  svgEl.setPointerCapture?.(event.pointerId);
  attemptNode(nodeIdx);
}

function handlePointerMove(event) {
  if (!isDragging || event.pointerId !== activePointerId) return;
  const nodeIdx = getNearestNode(event, 10);
  if (nodeIdx < 0) return;
  const last = state.path[state.path.length - 1];
  if (nodeIdx === last) return;
  attemptNode(nodeIdx);
}

function finishDrag(event) {
  if (!isDragging) return;
  if (event && activePointerId !== null && event.pointerId !== activePointerId) return;
  isDragging = false;
  activePointerId = null;
}

function undoMove() {
  if (state.path.length === 0) return;
  closeMenu();
  closeDialog();
  isDragging = false;
  activePointerId = null;
  state = applyUndo(state);
  saveGameState(state);
  renderGraph();
  updateHud();
  announce("Trazo deshecho.");
}

function restartLevel() {
  closeMenu();
  closeDialog();
  isDragging = false;
  activePointerId = null;
  state = createLevelState(state.level, state.score, state.bestScore);
  saveGameState(state);
  renderGraph();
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

renderGraph();
updateHud();

if (state.won) {
  openWinDialog();
}

svgEl.addEventListener("pointerdown", handlePointerDown);
svgEl.addEventListener("pointermove", handlePointerMove);
window.addEventListener("pointerup", finishDrag);
window.addEventListener("pointercancel", finishDrag);
undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartLevel);
window.addEventListener("keydown", handleKeyDown);
