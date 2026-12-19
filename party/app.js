import { CARDS, CATEGORIES, CATEGORY_ICONS, CATEGORY_MAP } from "./cards.js";
import { ICON_PATHS } from "./icons.js";

const STORAGE_KEY = "party:active-categories";
const SVG_NS = "http://www.w3.org/2000/svg";
const SHUFFLE_STEPS = 8;
const SHUFFLE_INTERVAL_MS = 65;

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const ui = {
  welcomeView: document.getElementById("welcome-view"),
  cardStage: document.getElementById("card-stage"),
  endView: document.getElementById("end-view"),
  endSubtitle: document.getElementById("end-subtitle"),
  promptCard: document.getElementById("prompt-card"),
  cardBadgeIcon: document.getElementById("card-badge-icon"),
  cardBadgeLabel: document.getElementById("card-badge-label"),
  cardBadgeIconBottom: document.getElementById("card-badge-icon-bottom"),
  cardBadgeLabelBottom: document.getElementById("card-badge-label-bottom"),
  cardNumberTop: document.getElementById("card-number-top"),
  cardNumberBottom: document.getElementById("card-number-bottom"),
  cardIcon: document.getElementById("card-icon"),
  cardText: document.getElementById("card-text"),
  cardMeta: document.getElementById("card-meta"),
  progressCounter: document.getElementById("progress-counter"),
  nextButton: document.getElementById("next-button"),
  nextButtonLabel: document.getElementById("next-button-label"),
  optionsButton: document.getElementById("options-button"),
  optionsDialog: document.getElementById("options-dialog"),
  closeOptionsButton: document.getElementById("close-options-button"),
  doneOptionsButton: document.getElementById("done-options-button"),
  resetDeckButton: document.getElementById("reset-deck-button"),
  categoryList: document.getElementById("category-list"),
  optionsHint: document.getElementById("options-hint"),
};

const state = {
  activeCategories: loadActiveCategories(),
  deck: [],
  playedCount: 0,
  totalInCycle: 0,
  hasStarted: false,
  hasFinished: false,
  isShuffling: false,
  shuffleTimer: null,
};

function loadActiveCategories() {
  const validIds = CATEGORIES.map((category) => category.id);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set(validIds);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set(validIds);
    const filtered = parsed.filter((id) => validIds.includes(id));
    return filtered.length > 0 ? new Set(filtered) : new Set(validIds);
  } catch {
    return new Set(validIds);
  }
}

function saveActiveCategories() {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Array.from(state.activeCategories)),
    );
  } catch {
    return;
  }
}

function getPool() {
  return CARDS.filter((card) => state.activeCategories.has(card.category));
}

function shuffleArray(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function rebuildDeck() {
  const pool = getPool();
  state.deck = shuffleArray(pool);
  state.playedCount = 0;
  state.totalInCycle = pool.length;
  updateProgress();
}

function updateProgress() {
  if (!state.hasStarted || state.totalInCycle === 0) {
    ui.progressCounter.textContent = "";
    ui.progressCounter.hidden = true;
    return;
  }
  ui.progressCounter.textContent = `${state.playedCount} / ${state.totalInCycle}`;
  ui.progressCounter.hidden = false;
}

function appendIconPaths(svgElement, iconName) {
  const paths = ICON_PATHS[iconName] ?? ICON_PATHS.zap;
  svgElement.replaceChildren();
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svgElement.appendChild(path);
  }
}

function createCategoryIcon(categoryId, color) {
  const iconName = CATEGORY_ICONS[categoryId] ?? "zap";
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "category-option-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.style.color = color;
  appendIconPaths(svg, iconName);
  return svg;
}

function setCardIcons(categoryId, cardIconName) {
  const categoryIconName = CATEGORY_ICONS[categoryId] ?? "zap";
  appendIconPaths(ui.cardBadgeIcon, categoryIconName);
  appendIconPaths(ui.cardBadgeIconBottom, categoryIconName);
  appendIconPaths(ui.cardIcon, cardIconName);
}

function showWelcomeView() {
  state.hasStarted = false;
  state.hasFinished = false;
  ui.welcomeView.hidden = false;
  ui.cardStage.hidden = true;
  ui.endView.hidden = true;
  ui.cardMeta.textContent = "";
  ui.nextButton.disabled = false;
  ui.nextButtonLabel.textContent = "Empezar";
  updateProgress();
}

function showEndView() {
  state.hasFinished = true;
  ui.welcomeView.hidden = true;
  ui.cardStage.hidden = true;
  ui.endView.hidden = false;
  ui.endSubtitle.textContent = `Habéis jugado las ${state.totalInCycle} cartas del mazo.`;
  ui.nextButton.disabled = false;
  ui.nextButtonLabel.textContent = "Empezar de nuevo";
  updateProgress();
  triggerHaptic([40, 30, 60]);
}

function renderCard(card, isPreview) {
  const category = CATEGORY_MAP[card.category] ?? CATEGORIES[0];
  const cardIndex = isPreview ? "••" : String(state.playedCount).padStart(2, "0");
  ui.promptCard.style.setProperty("--category-tint", category.color);
  ui.cardBadgeLabel.textContent = category.label;
  ui.cardBadgeLabelBottom.textContent = category.label;
  ui.cardNumberTop.textContent = cardIndex;
  ui.cardNumberBottom.textContent = cardIndex;
  setCardIcons(category.id, card.icon);
  ui.cardText.textContent = card.text;

  if (isPreview) {
    ui.cardMeta.textContent = "";
  } else {
    ui.cardMeta.textContent = state.deck.length === 0 ? "Última carta del mazo." : "";
  }
}

function triggerHaptic(pattern) {
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(pattern);
  }
}

function finalizeRound() {
  const nextCard = state.deck.pop();
  state.playedCount += 1;

  ui.promptCard.classList.remove("is-shuffling");
  renderCard(nextCard, false);
  updateProgress();

  void ui.promptCard.offsetWidth;
  ui.promptCard.classList.add("is-revealed");

  state.isShuffling = false;
  ui.nextButton.disabled = false;
  ui.nextButtonLabel.textContent = state.deck.length === 0 ? "Finalizar" : "Siguiente";
  triggerHaptic([35, 25, 35]);
}

function drawNextCard() {
  if (state.isShuffling) return;

  if (state.hasFinished) {
    rebuildDeck();
    state.hasFinished = false;
    state.hasStarted = true;
    ui.endView.hidden = true;
    ui.cardStage.hidden = false;
  } else if (!state.hasStarted) {
    state.hasStarted = true;
    ui.welcomeView.hidden = true;
    ui.cardStage.hidden = false;
    rebuildDeck();
  } else if (state.deck.length === 0) {
    showEndView();
    return;
  }

  state.isShuffling = true;
  ui.nextButton.disabled = true;
  ui.nextButtonLabel.textContent = "Barajando…";
  ui.promptCard.classList.remove("is-revealed");
  triggerHaptic(18);

  if (reducedMotionQuery.matches) {
    finalizeRound();
    return;
  }

  const pool = getPool();
  let step = 0;
  ui.promptCard.classList.add("is-shuffling");

  state.shuffleTimer = window.setInterval(() => {
    const previewCard = pool[Math.floor(Math.random() * pool.length)];
    renderCard(previewCard, true);
    step += 1;

    if (step >= SHUFFLE_STEPS) {
      window.clearInterval(state.shuffleTimer);
      state.shuffleTimer = null;
      finalizeRound();
    }
  }, SHUFFLE_INTERVAL_MS);
}

function renderCategoryOptions() {
  ui.categoryList.replaceChildren();

  for (const category of CATEGORIES) {
    const count = CARDS.filter((card) => card.category === category.id).length;

    const item = document.createElement("li");
    item.className = "category-item";

    const label = document.createElement("label");
    label.className = "category-row";

    const info = document.createElement("span");
    info.className = "category-info";

    const icon = createCategoryIcon(category.id, category.color);

    const name = document.createElement("span");
    name.textContent = category.label;

    info.append(icon, name);

    const control = document.createElement("span");
    control.className = "category-control";

    const countEl = document.createElement("span");
    countEl.className = "category-count";
    countEl.textContent = String(count);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "category-checkbox";
    checkbox.value = category.id;
    checkbox.checked = state.activeCategories.has(category.id);

    checkbox.addEventListener("change", () => {
      handleCategoryToggle(category.id, checkbox);
    });

    control.append(countEl, checkbox);
    label.append(info, control);
    item.appendChild(label);
    ui.categoryList.appendChild(item);
  }
}

function handleCategoryToggle(categoryId, checkbox) {
  if (!checkbox.checked && state.activeCategories.size <= 1) {
    checkbox.checked = true;
    ui.optionsHint.textContent = "Mantén al menos una categoría activa.";
    return;
  }

  if (checkbox.checked) {
    state.activeCategories.add(categoryId);
  } else {
    state.activeCategories.delete(categoryId);
  }

  saveActiveCategories();
  rebuildDeck();
  if (state.hasStarted && !state.hasFinished) {
    ui.nextButtonLabel.textContent = "Siguiente";
    ui.cardMeta.textContent = "";
  }
  ui.optionsHint.textContent = `${state.totalInCycle} cartas en el mazo.`;
}

function cancelShuffle() {
  if (state.shuffleTimer !== null) {
    window.clearInterval(state.shuffleTimer);
    state.shuffleTimer = null;
  }
  if (state.isShuffling) {
    state.isShuffling = false;
    ui.promptCard.classList.remove("is-shuffling");
    ui.nextButton.disabled = false;
    if (state.hasFinished) {
      ui.nextButtonLabel.textContent = "Empezar de nuevo";
    } else if (state.hasStarted) {
      ui.nextButtonLabel.textContent = state.deck.length === 0 ? "Finalizar" : "Siguiente";
    } else {
      ui.nextButtonLabel.textContent = "Empezar";
    }
  }
}

function openOptions() {
  cancelShuffle();
  ui.optionsHint.textContent = `${getPool().length} cartas en el mazo.`;
  ui.optionsButton.setAttribute("aria-expanded", "true");
  ui.optionsDialog.showModal();
}

function closeOptions() {
  if (ui.optionsDialog.open) {
    ui.optionsDialog.close();
  }
}

function handleResetDeck() {
  cancelShuffle();
  rebuildDeck();
  showWelcomeView();
  closeOptions();
}

ui.nextButton.addEventListener("click", drawNextCard);
ui.optionsButton.addEventListener("click", openOptions);
ui.closeOptionsButton.addEventListener("click", closeOptions);
ui.doneOptionsButton.addEventListener("click", closeOptions);
ui.resetDeckButton.addEventListener("click", handleResetDeck);

ui.optionsDialog.addEventListener("close", () => {
  ui.optionsButton.setAttribute("aria-expanded", "false");
});

ui.optionsDialog.addEventListener("click", (event) => {
  if (event.target === ui.optionsDialog) {
    closeOptions();
  }
});

document.addEventListener("keydown", (event) => {
  if (ui.optionsDialog.open) return;
  if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement) {
    return;
  }
  if (event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    drawNextCard();
  }
});

renderCategoryOptions();
rebuildDeck();
