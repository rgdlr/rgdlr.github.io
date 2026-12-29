import { initGameMenu } from "../menu.js";
import {
  applyOperation,
  applyUndo,
  createRound,
  formatRational,
  loadBestScore,
  saveBestScore,
} from "./game.js";

const roundValueEl = document.getElementById("round-value");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
const undoDockBtn = document.getElementById("undo-dock-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const menuDialogEl = document.getElementById("game-menu");
const numGridEl = document.getElementById("number-grid");
const operatorRowEl = document.getElementById("operator-row");
const stepsListEl = document.getElementById("steps-list");
const feedbackEl = document.getElementById("feedback");
const hintBtn = document.getElementById("hint-btn");
const nextBtn = document.getElementById("next-btn");
const statusAnnouncerEl = document.getElementById("status-announcer");

const { closeMenu } = initGameMenu(menuBtn, menuDialogEl);

let state = createRound(1, 0, loadBestScore());
let selectedTokenId = null;
let selectedOp = null;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function render() {
  roundValueEl.textContent = String(state.round);
  scoreValueEl.textContent = String(state.score);
  bestValueEl.textContent = String(state.bestScore);
  undoDockBtn.disabled = state.history.length === 0;

  const frag = document.createDocumentFragment();
  for (const token of state.tokens) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tile-btn";
    if (token.id === selectedTokenId) {
      btn.classList.add("is-selected");
    }
    btn.textContent = formatRational(token.val);
    btn.disabled = state.won;
    btn.addEventListener("click", () => handleTokenClick(token.id));
    frag.appendChild(btn);
  }
  numGridEl.replaceChildren(frag);

  for (const opBtn of operatorRowEl.querySelectorAll(".op-btn")) {
    opBtn.classList.toggle("is-selected", opBtn.dataset.op === selectedOp);
    opBtn.disabled = state.won || selectedTokenId === null;
  }

  const stepsFrag = document.createDocumentFragment();
  for (const step of state.steps) {
    const li = document.createElement("li");
    li.textContent = step;
    stepsFrag.appendChild(li);
  }
  stepsListEl.replaceChildren(stepsFrag);

  hintBtn.disabled = state.won;
  nextBtn.textContent = state.won ? "Siguiente reto" : "Otro reto";
}

function handleTokenClick(tokenId) {
  if (state.won || menuDialogEl.open) return;
  feedbackEl.textContent = "";

  if (selectedTokenId === null) {
    selectedTokenId = tokenId;
    render();
    return;
  }
  if (selectedTokenId === tokenId) {
    selectedTokenId = null;
    selectedOp = null;
    render();
    return;
  }
  if (selectedOp === null) {
    selectedTokenId = tokenId;
    render();
    return;
  }

  const res = applyOperation(state, selectedTokenId, tokenId, selectedOp);
  if (!res.applied) {
    feedbackEl.textContent = res.error ?? "";
    selectedOp = null;
    render();
    return;
  }

  state = res.state;
  selectedTokenId = null;
  selectedOp = null;

  if (res.won) {
    saveBestScore(state.bestScore);
    const pts = state.hintUsed ? 50 : 100;
    feedbackEl.textContent = `¡Exacto! 24 · +${pts} puntos`;
    announce(`Correcto, has alcanzado 24.`);
  } else if (state.tokens.length === 1) {
    feedbackEl.textContent = `Obtuviste ${formatRational(state.tokens[0].val)}. Pulsa Deshacer.`;
  }

  render();
}

function handleUndo() {
  if (state.history.length === 0 || menuDialogEl.open) return;
  state = applyUndo(state);
  selectedTokenId = null;
  selectedOp = null;
  feedbackEl.textContent = "";
  render();
}

function handleNextRound() {
  const nextRound = state.won ? state.round + 1 : state.round;
  state = createRound(nextRound, state.score, state.bestScore);
  selectedTokenId = null;
  selectedOp = null;
  feedbackEl.textContent = "";
  render();
}

function restartGame() {
  closeMenu();
  state = createRound(1, 0, state.bestScore);
  selectedTokenId = null;
  selectedOp = null;
  feedbackEl.textContent = "";
  render();
  announce("Nueva partida iniciada.");
}

for (const opBtn of operatorRowEl.querySelectorAll(".op-btn")) {
  opBtn.addEventListener("click", () => {
    if (selectedTokenId === null || state.won) return;
    selectedOp = opBtn.dataset.op;
    feedbackEl.textContent = "";
    render();
  });
}

hintBtn.addEventListener("click", () => {
  if (state.won) return;
  state = { ...state, hintUsed: true };
  feedbackEl.textContent = `Pista: ${state.solution.firstStep}`;
});

nextBtn.addEventListener("click", handleNextRound);
undoDockBtn.addEventListener("click", handleUndo);
restartBtn.addEventListener("click", restartGame);
window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || menuDialogEl.open) return;
  if (event.key === "z" || event.key === "Z" || event.key === "u" || event.key === "U") {
    event.preventDefault();
    handleUndo();
  } else if (event.key === "r" || event.key === "R") {
    event.preventDefault();
    restartGame();
  }
});

render();
