import { initGameMenu } from "../menu.js";
import {
  applyUndo,
  createLevelState,
  loadBestScore,
  restartLevelState,
  saveBestScore,
  tryMove,
} from "./game.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const SWIPE_THRESHOLD = 24;

const svgEl = document.getElementById("maze");
const levelValueEl = document.getElementById("level-value");
const stepsValueEl = document.getElementById("steps-value");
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

let state = createLevelState(1, 0, loadBestScore());
let elapsedSeconds = 0;
let timerId = null;
let pointerStart = null;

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

function renderMaze() {
  const n = state.size;
  const pad = 4;
  const cell = (100 - pad * 2) / n;
  const fragment = document.createDocumentFragment();

  if (state.trail.length >= 2) {
    const pts = state.trail
      .map(
        (p) =>
          `${(pad + (p.col + 0.5) * cell).toFixed(2)},${(pad + (p.row + 0.5) * cell).toFixed(2)}`,
      )
      .join(" ");
    const trail = document.createElementNS(SVG_NS, "polyline");
    trail.setAttribute("points", pts);
    trail.setAttribute("class", "maze-trail");
    trail.setAttribute("stroke-width", String(Math.max(1.8, cell * 0.24)));
    fragment.appendChild(trail);
  }

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const x = pad + c * cell;
      const y = pad + r * cell;
      const w = state.grid[r][c];
      const addWall = (x1, y1, x2, y2) => {
        const line = document.createElementNS(SVG_NS, "line");
        line.setAttribute("x1", x1.toFixed(2));
        line.setAttribute("y1", y1.toFixed(2));
        line.setAttribute("x2", x2.toFixed(2));
        line.setAttribute("y2", y2.toFixed(2));
        line.setAttribute("class", "maze-wall");
        fragment.appendChild(line);
      };
      if (w.top) addWall(x, y, x + cell, y);
      if (w.left) addWall(x, y, x, y + cell);
      if (r === n - 1 && w.bottom) addWall(x, y + cell, x + cell, y + cell);
      if (c === n - 1 && w.right) addWall(x + cell, y, x + cell, y + cell);
    }
  }

  const goalEl = document.createElementNS(SVG_NS, "circle");
  goalEl.setAttribute("cx", String(pad + (state.goal.col + 0.5) * cell));
  goalEl.setAttribute("cy", String(pad + (state.goal.row + 0.5) * cell));
  goalEl.setAttribute("r", String(cell * 0.28));
  goalEl.setAttribute("class", "maze-goal");
  fragment.appendChild(goalEl);

  const playerEl = document.createElementNS(SVG_NS, "circle");
  playerEl.setAttribute("cx", String(pad + (state.player.col + 0.5) * cell));
  playerEl.setAttribute("cy", String(pad + (state.player.row + 0.5) * cell));
  playerEl.setAttribute("r", String(cell * 0.3));
  playerEl.setAttribute("class", "maze-player");
  fragment.appendChild(playerEl);

  svgEl.replaceChildren(fragment);
}

function updateHud() {
  levelValueEl.textContent = String(state.level);
  stepsValueEl.textContent = String(state.steps);
  timeValueEl.textContent = formatTime(elapsedSeconds);
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  undoDockBtn.disabled = state.trail.length <= 1;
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
  saveBestScore(state.bestScore);
  dialogTitleEl.textContent = `Nivel ${state.level} completado`;
  dialogMessageEl.textContent = `${state.difficulty} · ${state.steps} pasos (óptimo ${state.optimalSteps}) · ${formatTime(elapsedSeconds)}.`;
  dialogActionsEl.replaceChildren(
    createDialogButton("Siguiente nivel", "btn-primary", () => {
      closeDialog();
      elapsedSeconds = 0;
      state = createLevelState(state.level + 1, state.score, state.bestScore);
      renderMaze();
      updateHud();
      announce(`Nivel ${state.level} iniciado.`);
    }),
    createDialogButton("Repetir nivel", "btn-secondary", () => {
      restartLevel();
    }),
  );
  dialogEl.showModal();
  announce(`Laberinto completado en ${state.steps} pasos.`);
}

function handleMove(direction) {
  if (dialogEl.open || menuDialogEl.open || state.won) return;
  const res = tryMove(state, direction);
  if (!res.moved) return;
  state = res.state;
  renderMaze();
  updateHud();
  if (state.won) {
    openWinDialog();
  }
}

function undoMove() {
  if (state.trail.length <= 1) return;
  closeMenu();
  closeDialog();
  state = applyUndo(state);
  renderMaze();
  updateHud();
}

function restartLevel() {
  closeMenu();
  closeDialog();
  elapsedSeconds = 0;
  state = restartLevelState(state);
  renderMaze();
  updateHud();
  announce(`Nivel ${state.level} reiniciado.`);
}

const KEY_MAP = {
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

window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || menuDialogEl.open) return;
  const dir = KEY_MAP[event.key];
  if (dir) {
    event.preventDefault();
    handleMove(dir);
  } else if (event.key === "z" || event.key === "Z" || event.key === "u" || event.key === "U") {
    event.preventDefault();
    undoMove();
  } else if ((event.key === "r" || event.key === "R") && !dialogEl.open) {
    event.preventDefault();
    restartLevel();
  }
});

svgEl.addEventListener("pointerdown", (event) => {
  if (dialogEl.open || menuDialogEl.open) return;
  pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
});

window.addEventListener("pointerup", (event) => {
  if (!pointerStart || event.pointerId !== pointerStart.id) return;
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    handleMove(dx > 0 ? "right" : "left");
  } else {
    handleMove(dy > 0 ? "down" : "up");
  }
});

for (const btn of document.querySelectorAll("[data-dir]")) {
  btn.addEventListener("click", () => handleMove(btn.dataset.dir));
}

undoDockBtn.addEventListener("click", undoMove);
restartBtn.addEventListener("click", restartLevel);

renderMaze();
updateHud();
startTimer();
