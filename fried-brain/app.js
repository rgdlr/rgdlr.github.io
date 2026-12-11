const CONFIG = {
  INITIAL_TIME_MS: 3000,
  MIN_TIME_MS: 800,
  TIME_STEP_MS: 100,
  SWIPE_THRESHOLD_PX: 44,
  SWIPE_MAX_DURATION_MS: 500,
  BEST_SCORE_KEY: "fried-brain-best-score",
};

const OPPOSITE_DIRECTION = {
  UP: "DOWN",
  DOWN: "UP",
  LEFT: "RIGHT",
  RIGHT: "LEFT",
};

const KEY_TO_DIRECTION = {
  ArrowUp: "UP",
  ArrowDown: "DOWN",
  ArrowLeft: "LEFT",
  ArrowRight: "RIGHT",
  w: "UP",
  W: "UP",
  s: "DOWN",
  S: "DOWN",
  a: "LEFT",
  A: "LEFT",
  d: "RIGHT",
  D: "RIGHT",
};

const DIRECTION_LABEL = {
  UP: "Arriba",
  DOWN: "Abajo",
  LEFT: "Izquierda",
  RIGHT: "Derecha",
};

const DIRECTION_PATH = {
  UP: "M12 19V5M5 12l7-7 7 7",
  DOWN: "M12 5v14M19 12l-7 7-7-7",
  LEFT: "M19 12H5M12 19l-7-7 7-7",
  RIGHT: "M5 12h14M12 5l7 7-7 7",
};

function loadBestScore() {
  try {
    const raw = localStorage.getItem(CONFIG.BEST_SCORE_KEY);
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch (_) {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    localStorage.setItem(CONFIG.BEST_SCORE_KEY, String(score));
  } catch (_) {}
}

const state = {
  screen: "MENU",
  bestScore: loadBestScore(),
  score: 0,
  challenge: null,
  failReason: "",
  timerFrameId: null,
  roundStartTime: 0,
  roundDuration: CONFIG.INITIAL_TIME_MS,
  touchStartX: 0,
  touchStartY: 0,
  touchStartTime: 0,
};

const app = document.getElementById("app");
const liveStatus = document.getElementById("live-status");

function announce(message) {
  liveStatus.textContent = message;
}

function triggerVibration(pattern) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch (_) {}
  }
}

function createArrowSvg(direction, size) {
  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS(svgNs, "path");
  path.setAttribute("d", DIRECTION_PATH[direction]);
  svg.appendChild(path);
  return svg;
}

function createElement(tag, className, textContent) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (textContent !== undefined) {
    element.textContent = textContent;
  }
  return element;
}

function stopTimer() {
  if (state.timerFrameId !== null) {
    cancelAnimationFrame(state.timerFrameId);
    state.timerFrameId = null;
  }
}

function generateChallenge() {
  const directions = ["UP", "DOWN", "LEFT", "RIGHT"];
  const direction = directions[Math.floor(Math.random() * directions.length)];
  let invertedChance = 0;
  if (state.score > 5) invertedChance = 0.3;
  if (state.score > 15) invertedChance = 0.5;
  const isInverted = Math.random() < invertedChance;
  return {
    direction,
    type: isInverted ? "INVERTED" : "NORMAL",
  };
}

function startTimerLoop() {
  stopTimer();
  state.roundStartTime = performance.now();

  function tick(now) {
    if (state.screen !== "GAME") return;
    const elapsed = now - state.roundStartTime;
    const remaining = Math.max(0, state.roundDuration - elapsed);
    const bar = document.getElementById("timer-bar");
    if (bar) {
      bar.style.transform = `scaleX(${remaining / state.roundDuration})`;
    }
    if (remaining <= 0) {
      handleFail("Tiempo agotado");
      return;
    }
    state.timerFrameId = requestAnimationFrame(tick);
  }

  state.timerFrameId = requestAnimationFrame(tick);
}

function startGame() {
  state.score = 0;
  state.failReason = "";
  state.screen = "GAME";
  nextRound();
}

function nextRound() {
  state.challenge = generateChallenge();
  state.roundDuration = Math.max(
    CONFIG.MIN_TIME_MS,
    CONFIG.INITIAL_TIME_MS - state.score * CONFIG.TIME_STEP_MS
  );
  render();
  startTimerLoop();
  const modeText = state.challenge.type === "INVERTED" ? "Al revés" : "Sigue";
  announce(`${DIRECTION_LABEL[state.challenge.direction]}, ${modeText}`);
}

function handleDirectionInput(direction) {
  if (state.screen !== "GAME" || !state.challenge) return;
  const expected =
    state.challenge.type === "INVERTED"
      ? OPPOSITE_DIRECTION[state.challenge.direction]
      : state.challenge.direction;

  if (direction === expected) {
    triggerVibration(25);
    state.score += 1;
    nextRound();
  } else {
    handleFail("Dirección incorrecta");
  }
}

function handleFail(reason) {
  stopTimer();
  triggerVibration([90, 40, 90, 40, 160]);
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    saveBestScore(state.bestScore);
  }
  state.failReason = reason;
  state.screen = "FAIL";
  render();
  announce(`${reason}. Puntuación final: ${state.score}`);
}

function exitToMenu() {
  stopTimer();
  state.screen = "MENU";
  render();
}

function createModeBadge(direction, isInverted, size = 34) {
  const badge = createElement(
    "div",
    `mode-badge ${isInverted ? "mode-badge-inverted" : "mode-badge-normal"}`
  );
  badge.appendChild(createArrowSvg(direction, size));
  return badge;
}

function createBadgeCaption(modeText, directionText) {
  const caption = createElement("div", "badge-caption");
  caption.appendChild(createElement("span", "badge-caption-mode", modeText));
  caption.appendChild(createElement("span", "badge-caption-direction", directionText));
  return caption;
}

function renderMenu() {
  const wrapper = createElement("section", "container menu-view view-enter");

  const header = createElement("header", "menu-header");
  header.appendChild(createElement("p", "eyebrow", "Desafío Stroop"));
  header.appendChild(createElement("h1", "brand-title", "Cerebro Frito"));
  header.appendChild(
    createElement(
      "p",
      "brand-subtitle",
      "Desliza o usa las flechas. En rojo, haz lo contrario."
    )
  );
  wrapper.appendChild(header);

  const showcase = createElement("div", "menu-showcase");
  showcase.setAttribute("aria-hidden", "true");
  const modes = [
    { direction: "UP", inverted: false, mode: "Sigue", target: "Arriba" },
    { direction: "DOWN", inverted: true, mode: "Al revés", target: "Arriba" },
  ];
  modes.forEach((itemData) => {
    const item = createElement("div", "showcase-item");
    item.appendChild(createModeBadge(itemData.direction, itemData.inverted));
    item.appendChild(createBadgeCaption(itemData.mode, itemData.target));
    showcase.appendChild(item);
  });
  wrapper.appendChild(showcase);

  const footer = createElement("footer", "menu-footer");
  if (state.bestScore > 0) {
    const recordRow = createElement("div", "record-row");
    recordRow.appendChild(createElement("span", "section-heading", "Mejor marca"));
    recordRow.appendChild(createElement("span", "record-value", `${state.bestScore} pts`));
    footer.appendChild(recordRow);
  }

  const playBtn = createElement("button", "btn btn-primary", "Jugar");
  playBtn.type = "button";
  playBtn.addEventListener("click", startGame);
  footer.appendChild(playBtn);

  wrapper.appendChild(footer);
  app.appendChild(wrapper);
}

function renderGame() {
  if (!state.challenge) return;
  const isInverted = state.challenge.type === "INVERTED";

  const gameView = createElement("section", "game-view");
  gameView.dataset.mode = isInverted ? "inverted" : "normal";
  gameView.setAttribute("aria-label", "Partida en curso");

  const timerTrack = createElement("div", "timer-track");
  const timerFill = createElement("div", "timer-fill");
  timerFill.id = "timer-bar";
  timerTrack.appendChild(timerFill);
  gameView.appendChild(timerTrack);

  const hud = createElement("header", "container game-hud");
  const exitBtn = createElement("button", "btn game-exit", "Salir");
  exitBtn.type = "button";
  exitBtn.addEventListener("click", exitToMenu);

  const scorePill = createElement("div", "score-pill", String(state.score));
  scorePill.setAttribute("aria-label", `Puntuación: ${state.score}`);
  hud.appendChild(exitBtn);
  hud.appendChild(scorePill);
  gameView.appendChild(hud);

  const stage = createElement("div", "container game-stage");
  const arrowBadge = createElement("div", "arrow-badge");
  arrowBadge.appendChild(createArrowSvg(state.challenge.direction, 76));
  stage.appendChild(arrowBadge);
  gameView.appendChild(stage);

  const controls = createElement("footer", "container game-controls");
  const instructionBlock = createElement("div", "instruction-block");
  instructionBlock.appendChild(createElement("p", "instruction-label", "Instrucción"));
  instructionBlock.appendChild(
    createElement("p", "instruction-pill", isInverted ? "¡AL REVÉS!" : "SIGUE")
  );
  controls.appendChild(instructionBlock);
  controls.appendChild(createElement("p", "game-hint", "Desliza o usa las flechas"));
  gameView.appendChild(controls);

  gameView.addEventListener("touchstart", handleTouchStart, { passive: true });
  gameView.addEventListener("touchend", handleTouchEnd, { passive: true });
  gameView.addEventListener(
    "touchmove",
    (event) => {
      event.preventDefault();
    },
    { passive: false }
  );

  app.appendChild(gameView);
}

function renderFail() {
  const wrapper = createElement("section", "container fail-view view-enter");

  const summary = createElement("header", "fail-summary");
  summary.appendChild(createElement("p", "fail-reason", state.failReason || "Fin de la partida"));
  summary.appendChild(createElement("h1", "fail-score", String(state.score)));
  summary.appendChild(createElement("p", "brand-subtitle", "Puntos obtenidos"));
  wrapper.appendChild(summary);

  if (state.challenge) {
    const isInverted = state.challenge.type === "INVERTED";
    const expectedDirection = isInverted
      ? OPPOSITE_DIRECTION[state.challenge.direction]
      : state.challenge.direction;
    const recap = createElement("div", "fail-recap");
    recap.appendChild(createModeBadge(state.challenge.direction, isInverted));
    recap.appendChild(
      createBadgeCaption(
        isInverted ? "Al revés" : "Sigue",
        `Era ${DIRECTION_LABEL[expectedDirection]}`
      )
    );
    wrapper.appendChild(recap);
  }

  const footer = createElement("footer", "fail-footer");
  const meta = createElement("div", "record-row");
  meta.appendChild(createElement("span", "section-heading", "Mejor marca"));
  meta.appendChild(createElement("span", "record-value", `${state.bestScore} pts`));
  footer.appendChild(meta);

  const actions = createElement("div", "fail-actions");
  const retryBtn = createElement("button", "btn btn-primary", "Reintentar");
  retryBtn.type = "button";
  retryBtn.addEventListener("click", startGame);

  const menuBtn = createElement("button", "btn btn-secondary", "Menú");
  menuBtn.type = "button";
  menuBtn.addEventListener("click", exitToMenu);

  actions.appendChild(retryBtn);
  actions.appendChild(menuBtn);
  footer.appendChild(actions);
  wrapper.appendChild(footer);

  app.appendChild(wrapper);
  retryBtn.focus();
}

function render() {
  app.replaceChildren();
  if (state.screen === "MENU") {
    renderMenu();
  } else if (state.screen === "GAME") {
    renderGame();
  } else if (state.screen === "FAIL") {
    renderFail();
  }
}

function handleTouchStart(event) {
  if (event.touches.length === 0) return;
  state.touchStartX = event.touches[0].clientX;
  state.touchStartY = event.touches[0].clientY;
  state.touchStartTime = Date.now();
}

function handleTouchEnd(event) {
  if (!state.touchStartTime || event.changedTouches.length === 0) return;
  const diffX = event.changedTouches[0].clientX - state.touchStartX;
  const diffY = event.changedTouches[0].clientY - state.touchStartY;
  const elapsed = Date.now() - state.touchStartTime;
  state.touchStartTime = 0;

  if (elapsed > CONFIG.SWIPE_MAX_DURATION_MS) return;
  if (
    Math.abs(diffX) < CONFIG.SWIPE_THRESHOLD_PX &&
    Math.abs(diffY) < CONFIG.SWIPE_THRESHOLD_PX
  ) {
    return;
  }

  if (Math.abs(diffX) > Math.abs(diffY)) {
    handleDirectionInput(diffX > 0 ? "RIGHT" : "LEFT");
  } else {
    handleDirectionInput(diffY > 0 ? "DOWN" : "UP");
  }
}

document.addEventListener("keydown", (event) => {
  if (state.screen !== "GAME") return;
  if (event.key === "Escape") {
    event.preventDefault();
    exitToMenu();
    return;
  }
  const direction = KEY_TO_DIRECTION[event.key];
  if (direction) {
    event.preventDefault();
    handleDirectionInput(direction);
  }
});

render();
