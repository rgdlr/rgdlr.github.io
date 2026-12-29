const defaultGlow = "#0071e3";
const root = document.documentElement;
const cards = document.querySelectorAll(".game-card[data-glow]");

function setGlow(color) {
  root.style.setProperty("--glow-color", color || defaultGlow);
}

function readBestScore(slug) {
  if (!slug) return 0;
  try {
    const raw = window.localStorage.getItem(`game-${slug}-best-v1`);
    const parsed = Number.parseInt(raw ?? "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

cards.forEach((card) => {
  const glow = card.dataset.glow;
  const slug = card.dataset.game;
  if (glow) {
    card.style.setProperty("--card-glow", glow);
  }

  const best = readBestScore(slug);
  if (best > 0) {
    const badge = document.createElement("span");
    badge.className = "card-best";
    badge.textContent = String(best);
    badge.setAttribute("aria-label", `Mejor puntuación: ${best}`);
    card.appendChild(badge);
  }

  card.addEventListener("pointerenter", () => setGlow(glow));
  card.addEventListener("focus", () => setGlow(glow));
  card.addEventListener("pointerleave", () => setGlow(defaultGlow));
  card.addEventListener("blur", () => setGlow(defaultGlow));
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    card.style.setProperty("--mx", `${x}px`);
    card.style.setProperty("--my", `${y}px`);
  });
});
