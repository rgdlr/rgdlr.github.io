import { initGameMenu } from "../menu.js";
import {
  applyNumberOperation,
  createNumbersRound,
  getClosestDistance,
  loadBestScore,
  saveBestScore,
  scoreNumbersRound,
  undoNumbersRound,
} from "./game.js";

const roundValueEl = document.getElementById("round-value");
const targetValueEl = document.getElementById("target-value");
const numberGridEl = document.getElementById("number-grid");
const operatorRowEl = document.getElementById("operator-row");
const stepsListEl = document.getElementById("steps-list");
const feedbackEl = document.getElementById("feedback");
const finishBtn = document.getElementById("finish-btn");
const scoreValueEl = document.getElementById("score-value");
const bestValueEl = document.getElementById("best-value");
const undoDockBtn = document.getElementById("undo-dock-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const menuDialogEl = document.getElementById("game-menu");
const statusAnnouncerEl = document.getElementById("status-announcer");

const { closeMenu } = initGameMenu(menuBtn, menuDialogEl);

let roundNumber = 1;
let score = 0;
let bestScore = loadBestScore();
let round = createNumbersRound(roundNumber);
let selectedTokenId = null;
let selectedOp = null;

function announce(message) {
  statusAnnouncerEl.textContent = "";
  window.requestAnimationFrame(() => {
    statusAnnouncerEl.textContent = message;
  });
}

function addScore(points) {
  score += points;
  bestScore = Math.max(bestScore, score);
  saveBestScore(bestScore);
}

function render() {
  roundValueEl.textContent = String(roundNumber);
  targetValueEl.textContent = String(round.target);
  scoreValueEl.textContent = String(score);
  bestValueEl.textContent = String(bestScore);
  undoDockBtn.disabled = round.history.length === 0;

  const frag = document.createDocumentFragment();
  for (const token of round.tokens) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tile-btn";
    if (token.id === selectedTokenId) {
      btn.classList.add("is-selected");
    }
    btn.textContent = String(token.value);
    btn.disabled = round.completed;
    btn.addEventListener("click", () => handleTokenClick(token.id));
    frag.appendChild(btn);
  }
  numberGridEl.replaceChildren(frag);

  for (const opBtn of operatorRowEl.querySelectorAll(".op-btn")) {
    opBtn.classList.toggle("is-selected", opBtn.dataset.op === selectedOp);
    opBtn.disabled = round.completed || selectedTokenId === null;
  }

  const stepsFrag = document.createDocumentFragment();
  for (const step of round.steps) {
    const li = document.createElement("li");
    li.textContent = step;
    stepsFrag.appendChild(li);
  }
  stepsListEl.replaceChildren(stepsFrag);

  finishBtn.textContent = round.completed ? "Siguiente ronda" : "Terminar ronda";
}

function handleTokenClick(tokenId) {
  if (round.completed || menuDialogEl.open) return;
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

  const result = applyNumberOperation(round, selectedTokenId, tokenId, selectedOp);
  if (!result.applied) {
    feedbackEl.textContent = result.error;
    selectedOp = null;
    render();
    return;
  }

  round = result.round;
  selectedTokenId = null;
  selectedOp = null;

  if (result.exact) {
    const pts = scoreNumbersRound(round);
    addScore(pts);
    feedbackEl.textContent = `Exacto · +${pts} puntos`;
    announce(`Objetivo alcanzado. Más ${pts} puntos.`);
  }
  render();
}

function handleFinish() {
  if (round.completed) {
    roundNumber += 1;
    round = createNumbersRound(roundNumber);
    selectedTokenId = null;
    selectedOp = null;
    feedbackEl.textContent = "";
    render();
    return;
  }
  const dist = getClosestDistance(round);
  const pts = scoreNumbersRound(round);
  round = { ...round, completed: true };
  addScore(pts);
  feedbackEl.textContent =
    dist === 0 ? `Exacto · +${pts} puntos` : `A ${dist} del objetivo · +${pts} puntos`;
  render();
}

function handleUndo() {
  if (round.history.length === 0 || menuDialogEl.open) return;
  round = undoNumbersRound(round);
  selectedTokenId = null;
  selectedOp = null;
  feedbackEl.textContent = "";
  render();
}

function restartGame() {
  closeMenu();
  roundNumber = 1;
  score = 0;
  selectedTokenId = null;
  selectedOp = null;
  round = createNumbersRound(roundNumber);
  feedbackEl.textContent = "";
  render();
  announce("Nueva partida iniciada.");
}

for (const opBtn of operatorRowEl.querySelectorAll(".op-btn")) {
  opBtn.addEventListener("click", () => {
    if (selectedTokenId === null || round.completed) return;
    selectedOp = opBtn.dataset.op;
    feedbackEl.textContent = "";
    render();
  });
}

finishBtn.addEventListener("click", handleFinish);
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
