const THEME_KEY = "cv-theme";
const root = document.documentElement;
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const finePointer = window.matchMedia(
  "(hover: hover) and (pointer: fine)",
).matches;

const themeToggle = document.querySelector("[data-theme-toggle]");
const themeLabel = document.querySelector("[data-theme-label]");
const gridToggle = document.querySelector("[data-grid-toggle]");
const gridLabel = document.querySelector("[data-grid-label]");
const shutterEl = document.querySelector("[data-shutter]");
const sceneLabelEl = document.querySelector("[data-scene-label]");
const batteryEl = document.querySelector("[data-battery]");
const batteryFillEl = document.querySelector("[data-battery-fill]");
const batteryLevelEl = document.querySelector("[data-battery-level]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const navMenu = document.querySelector("[data-nav-menu]");
const menuIcon = menuToggle?.querySelector(".icon-menu");
const closeIcon = menuToggle?.querySelector(".icon-close");
const heroSection = document.querySelector("[data-hero]");
const stageEl = document.querySelector("[data-stage]");
const stageDepth = document.querySelector("[data-stage-depth]");
const timecodeEl = document.querySelector("[data-timecode]");
const manifestoSection = document.querySelector("[data-manifesto]");
const localClock = document.querySelector("[data-local-clock]");
const expTriggers = Array.from(document.querySelectorAll(".exp-trigger"));
const caseTemplates = Array.from(
  document.querySelectorAll("[data-case-template]"),
);
const skillFilters = document.querySelector("[data-skill-filters]");
const skillsGrid = document.querySelector("[data-skills-grid]");
const copyEmailButton = document.querySelector("[data-copy-email]");
const copyStatus = document.querySelector("[data-copy-status]");
const contactForm = document.querySelector("[data-contact-form]");

const cmdDialog = document.querySelector("[data-cmd-dialog]");
const cmdOpenButton = document.querySelector("[data-cmd-open]");
const cmdCloseButton = document.querySelector("[data-cmd-close]");
const cmdInput = document.querySelector("[data-cmd-input]");
const cmdList = document.querySelector("[data-cmd-list]");

const caseDrawer = document.querySelector("[data-case-drawer]");
const caseCloseButton = document.querySelector("[data-case-close]");
const casePrevButton = document.querySelector("[data-case-prev]");
const caseNextButton = document.querySelector("[data-case-next]");
const caseIndexEl = document.querySelector("[data-case-index]");
const caseTitleEl = document.querySelector("[data-case-title]");
const caseRoleEl = document.querySelector("[data-case-role]");
const casePeriodEl = document.querySelector("[data-case-period]");
const caseBodyEl = document.querySelector("[data-case-body]");
const caseContentEl = document.querySelector("[data-case-content]");
const themeColorMeta = document.querySelector("[data-theme-color]");

if (!prefersReducedMotion) {
  root.classList.add("has-motion");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getStoredTheme() {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function storeTheme(mode) {
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    return;
  }
}

function getInitialTheme() {
  const stored = getStoredTheme();
  if (stored) {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(mode) {
  const isDark = mode === "dark";
  root.setAttribute("data-theme", mode);
  if (themeToggle) {
    themeToggle.setAttribute(
      "aria-label",
      isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro",
    );
    themeToggle.setAttribute("aria-pressed", String(isDark));
  }
  if (themeLabel) {
    themeLabel.textContent = isDark ? "Oscuro" : "Claro";
  }
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", isDark ? "#090908" : "#f5f2eb");
  }
}

let activeTheme = getInitialTheme();
applyTheme(activeTheme);

let shutterTimer = null;

function fireShutter() {
  if (prefersReducedMotion || !shutterEl) {
    return;
  }
  shutterEl.classList.remove("is-firing");
  void shutterEl.offsetWidth;
  shutterEl.classList.add("is-firing");
}

shutterEl?.addEventListener("animationend", () => {
  shutterEl.classList.remove("is-firing");
});

function toggleTheme() {
  const nextTheme = activeTheme === "dark" ? "light" : "dark";
  if (shutterTimer !== null) {
    window.clearTimeout(shutterTimer);
    shutterTimer = null;
  }
  fireShutter();
  const swap = () => {
    shutterTimer = null;
    activeTheme = nextTheme;
    storeTheme(activeTheme);
    applyTheme(activeTheme);
  };
  if (prefersReducedMotion || !shutterEl) {
    swap();
  } else {
    shutterTimer = window.setTimeout(swap, 195);
  }
}

themeToggle?.addEventListener("click", toggleTheme);

function toggleGrid() {
  const isActive = root.classList.toggle("show-grid");
  gridToggle?.setAttribute("aria-pressed", String(isActive));
  if (gridLabel) {
    gridLabel.textContent = isActive ? "On" : "Off";
  }
}

gridToggle?.addEventListener("click", toggleGrid);

function setMenuOpen(isOpen, restoreFocus = false) {
  if (!menuToggle || !navMenu) {
    return;
  }
  navMenu.classList.toggle("is-open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  if (menuIcon && closeIcon) {
    menuIcon.hidden = isOpen;
    closeIcon.hidden = !isOpen;
  }
  if (!isOpen && restoreFocus) {
    menuToggle.focus();
  }
}

menuToggle?.addEventListener("click", () => {
  const isOpen = navMenu?.classList.contains("is-open") ?? false;
  setMenuOpen(!isOpen);
});

navMenu?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    const href = event.target.getAttribute("href");
    if (href && href.startsWith("#")) {
      event.preventDefault();
      setMenuOpen(false);
      scrollToSection(href);
      return;
    }
    setMenuOpen(false);
  }
});

document.addEventListener("click", (event) => {
  if (
    !navMenu?.classList.contains("is-open") ||
    !(event.target instanceof Node)
  ) {
    return;
  }
  if (!navMenu.contains(event.target) && !menuToggle?.contains(event.target)) {
    setMenuOpen(false);
  }
});

function updateClock() {
  if (!localClock) {
    return;
  }
  try {
    const now = new Date();
    const dateFormatter = new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid",
      day: "2-digit",
      month: "short",
    });
    const timeFormatter = new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const datePart = dateFormatter.format(now).replace(".", "");
    localClock.textContent = `${datePart} · ${timeFormatter.format(now)}`;
  } catch {
    localClock.textContent = "CET";
  }
}

updateClock();
window.setInterval(updateClock, 60000);

const yearsExpEl = document.querySelector("[data-years-exp]");
if (yearsExpEl) {
  const startDate = yearsExpEl.getAttribute("data-years-exp") || "2019-01-01";
  const [startYear, startMonth, startDay] = startDate.split("-").map(Number);
  const now = new Date();
  let years = now.getFullYear() - startYear;
  const beforeAnniversary =
    now.getMonth() + 1 < startMonth ||
    (now.getMonth() + 1 === startMonth && now.getDate() < startDay);
  if (beforeAnniversary) {
    years -= 1;
  }
  yearsExpEl.textContent = String(Math.max(0, years));
}

const currentYearEl = document.querySelector("[data-current-year]");
if (currentYearEl) {
  currentYearEl.textContent = String(new Date().getFullYear());
}

function updateBattery(battery) {
  if (!batteryEl || !batteryFillEl || !batteryLevelEl) {
    return;
  }
  const pct = Math.round(battery.level * 100);
  const fillWidth = Math.max(1.2, 11.8 * battery.level);
  batteryFillEl.setAttribute("width", fillWidth.toFixed(1));
  batteryLevelEl.textContent = `${pct}%`;
  batteryEl.classList.toggle("is-low", pct <= 20 && !battery.charging);
  batteryEl.hidden = false;
}

if ("getBattery" in navigator && typeof navigator.getBattery === "function") {
  navigator
    .getBattery()
    .then((battery) => {
      updateBattery(battery);
      battery.addEventListener("levelchange", () => updateBattery(battery));
      battery.addEventListener("chargingchange", () => updateBattery(battery));
    })
    .catch(() => {
      return;
    });
}

function formatTimecode(progress) {
  const totalFrames = Math.round(progress * 24 * 60);
  const seconds = Math.floor(totalFrames / 24);
  const frames = totalFrames % 24;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `TC ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
}

let scrollTicking = false;
let lastPageStr = "";
let lastHeroStr = "";
let lastManifestoStr = "";
let lastTimecode = "";
let lastDepth = "";

function updateScrollVariables() {
  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const pageProgress = clamp(window.scrollY / maxScroll, 0, 1);
  const pageStr = pageProgress.toFixed(4);
  if (pageStr !== lastPageStr) {
    lastPageStr = pageStr;
    root.style.setProperty("--scroll-page", pageStr);
  }

  if (timecodeEl) {
    const tc = formatTimecode(pageProgress);
    if (tc !== lastTimecode) {
      lastTimecode = tc;
      timecodeEl.textContent = tc;
    }
  }

  if (!prefersReducedMotion) {
    if (heroSection) {
      const heroRect = heroSection.getBoundingClientRect();
      const travel = Math.max(1, heroRect.height - window.innerHeight);
      const heroProgress = clamp(-heroRect.top / Math.max(320, travel), 0, 1);
      const heroStr = heroProgress.toFixed(4);
      if (heroStr !== lastHeroStr) {
        lastHeroStr = heroStr;
        root.style.setProperty("--scroll-hero", heroStr);
      }
      if (stageDepth) {
        const zValue = `Z:${String(Math.round(heroProgress * 134)).padStart(3, "0")}`;
        if (zValue !== lastDepth) {
          lastDepth = zValue;
          stageDepth.textContent = zValue;
        }
      }
    }

    if (manifestoSection) {
      const rect = manifestoSection.getBoundingClientRect();
      const start = window.innerHeight * 0.94;
      const end = window.innerHeight * 0.16;
      const manifestoProgress = clamp((start - rect.top) / (start - end), 0, 1);
      const manifestoStr = manifestoProgress.toFixed(4);
      if (manifestoStr !== lastManifestoStr) {
        lastManifestoStr = manifestoStr;
        root.style.setProperty("--scroll-manifesto", manifestoStr);
      }
    }
  }

  scrollTicking = false;
}

function requestScrollUpdate() {
  if (!scrollTicking) {
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollVariables);
  }
}

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate, { passive: true });
updateScrollVariables();

if (!prefersReducedMotion && finePointer) {
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let targetSpotX = 72;
  let targetSpotY = 30;
  let currentSpotX = 72;
  let currentSpotY = 30;
  let rafId = null;

  function stepStageLerp() {
    currentX += (targetX - currentX) * 0.085;
    currentY += (targetY - currentY) * 0.085;
    currentSpotX += (targetSpotX - currentSpotX) * 0.085;
    currentSpotY += (targetSpotY - currentSpotY) * 0.085;

    root.style.setProperty("--stage-px", currentX.toFixed(4));
    root.style.setProperty("--stage-py", currentY.toFixed(4));
    root.style.setProperty("--spot-x", `${currentSpotX.toFixed(2)}%`);
    root.style.setProperty("--spot-y", `${currentSpotY.toFixed(2)}%`);

    const settled =
      Math.abs(targetX - currentX) < 0.001 &&
      Math.abs(targetY - currentY) < 0.001 &&
      Math.abs(targetSpotX - currentSpotX) < 0.05 &&
      Math.abs(targetSpotY - currentSpotY) < 0.05;

    if (settled) {
      rafId = null;
    } else {
      rafId = window.requestAnimationFrame(stepStageLerp);
    }
  }

  function kickStageLerp() {
    if (rafId === null && stageEl) {
      rafId = window.requestAnimationFrame(stepStageLerp);
    }
  }

  heroSection?.addEventListener("pointermove", (event) => {
    const rect = heroSection.getBoundingClientRect();
    const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    targetX = nx * 2 - 1;
    targetY = ny * 2 - 1;
    targetSpotX = nx * 100;
    targetSpotY = ny * 100;
    kickStageLerp();
  });

  heroSection?.addEventListener("pointerleave", () => {
    targetX = 0;
    targetY = 0;
    kickStageLerp();
  });

  document.querySelectorAll("[data-magnetic]").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.22;
      element.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });

    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}

const countUpEls = Array.from(document.querySelectorAll("[data-count-up]"));

function animateCountUp(el) {
  const target = Number(el.textContent?.trim() ?? "");
  if (Number.isNaN(target) || target <= 0) {
    return;
  }
  const duration = 1900;
  const start = performance.now();
  el.textContent = "0";

  function frame(now) {
    const t = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - t, 2.4);
    el.textContent = String(Math.round(target * eased));
    if (t < 1) {
      window.requestAnimationFrame(frame);
    } else {
      el.textContent = String(target);
    }
  }

  window.requestAnimationFrame(frame);
}

if (!prefersReducedMotion && "IntersectionObserver" in window && countUpEls.length > 0) {
  const countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCountUp(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 },
  );
  countUpEls.forEach((el) => countObserver.observe(el));
}

const revealTargets = document.querySelectorAll(".reveal-on-scroll");

if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  revealTargets.forEach((el) => el.classList.add("is-visible"));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -36px 0px" },
  );
  revealTargets.forEach((el) => observer.observe(el));
}

let activeCaseIndex = 0;

function renderCaseDrawer(index, direction = 0) {
  const trigger = expTriggers[index];
  const template = caseTemplates[index];
  if (!trigger || !template || !caseDrawer || !caseBodyEl) {
    return;
  }
  activeCaseIndex = index;

  const total = String(expTriggers.length).padStart(2, "0");
  const current = String(index + 1).padStart(2, "0");
  const title = trigger.querySelector("h3")?.textContent?.trim() ?? "";
  const role = trigger.querySelector(".exp-role")?.textContent?.trim() ?? "";
  const period = trigger.querySelector(".exp-period")?.textContent?.trim() ?? "";

  if (caseIndexEl) {
    caseIndexEl.textContent = `${current} / ${total}`;
  }
  if (caseTitleEl) {
    caseTitleEl.textContent = title;
  }
  if (caseRoleEl) {
    caseRoleEl.textContent = role;
  }
  if (casePeriodEl) {
    casePeriodEl.textContent = period;
  }

  caseBodyEl.replaceChildren(template.content.cloneNode(true));
  if (caseContentEl) {
    caseContentEl.scrollTop = 0;
    if (!prefersReducedMotion && direction !== 0) {
      const cls = direction > 0 ? "is-next" : "is-prev";
      caseContentEl.classList.remove("is-next", "is-prev");
      void caseContentEl.offsetWidth;
      caseContentEl.classList.add(cls);
    }
  }

  if (casePrevButton) {
    casePrevButton.disabled = index <= 0;
  }
  if (caseNextButton) {
    caseNextButton.disabled = index >= expTriggers.length - 1;
  }
}

function openCase(index) {
  if (!caseDrawer) {
    return;
  }
  renderCaseDrawer(index);
  if (!caseDrawer.open) {
    root.classList.add("is-case-open");
    caseDrawer.showModal();
  }
}

caseDrawer?.addEventListener("close", () => {
  root.classList.remove("is-case-open");
});

expTriggers.forEach((button) => {
  button.addEventListener("click", () => {
    const index = Number(button.getAttribute("data-open-case"));
    if (!Number.isNaN(index)) {
      openCase(index);
    }
  });
});

caseCloseButton?.addEventListener("click", () => caseDrawer?.close());
casePrevButton?.addEventListener("click", () => {
  if (activeCaseIndex > 0) {
    renderCaseDrawer(activeCaseIndex - 1, -1);
  }
});
caseNextButton?.addEventListener("click", () => {
  if (activeCaseIndex < expTriggers.length - 1) {
    renderCaseDrawer(activeCaseIndex + 1, 1);
  }
});

caseDrawer?.addEventListener("click", (event) => {
  if (event.target === caseDrawer) {
    caseDrawer.close();
  }
});

caseDrawer?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" && activeCaseIndex > 0) {
    renderCaseDrawer(activeCaseIndex - 1, -1);
  } else if (
    event.key === "ArrowRight" &&
    activeCaseIndex < expTriggers.length - 1
  ) {
    renderCaseDrawer(activeCaseIndex + 1, 1);
  }
});

const certDetails = Array.from(document.querySelectorAll(".cert-details"));
let prePrintCertStates = [];

window.addEventListener("beforeprint", () => {
  caseTemplates.forEach((template, index) => {
    const slot = document.querySelector(`[data-print-slot="${index}"]`);
    if (slot) {
      slot.replaceChildren(template.content.cloneNode(true));
    }
  });
  prePrintCertStates = certDetails.map((item) => item.open);
  certDetails.forEach((item) => {
    item.open = true;
  });
});

window.addEventListener("afterprint", () => {
  document.querySelectorAll("[data-print-slot]").forEach((slot) => {
    slot.replaceChildren();
  });
  certDetails.forEach((item, index) => {
    if (typeof prePrintCertStates[index] === "boolean") {
      item.open = prePrintCertStates[index];
    }
  });
});

if (skillFilters && skillsGrid) {
  const tabs = Array.from(skillFilters.querySelectorAll("[data-filter]"));
  function activateFilterTab(button) {
    const filter = button.getAttribute("data-filter") || "core";
    skillsGrid.setAttribute("data-active-filter", filter);
    if (!prefersReducedMotion) {
      skillsGrid.classList.remove("is-switching");
      void skillsGrid.offsetWidth;
      skillsGrid.classList.add("is-switching");
    }
    tabs.forEach((tab) => {
      const isActive = tab === button;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });
    button.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }

  skillFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) {
      return;
    }
    activateFilterTab(button);
  });

  skillFilters.addEventListener("keydown", (event) => {
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex === -1) {
      return;
    }
    let nextIndex = -1;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    }
    if (nextIndex !== -1) {
      event.preventDefault();
      tabs[nextIndex].focus();
      activateFilterTab(tabs[nextIndex]);
    }
  });
}

async function copyEmail() {
  const email =
    copyEmailButton?.getAttribute("data-copy-email") || "rodrigrtic@gmail.com";
  try {
    await navigator.clipboard.writeText(email);
    if (copyEmailButton) {
      copyEmailButton.textContent = "Copiado";
      copyEmailButton.classList.add("is-copied");
    }
    if (copyStatus) {
      copyStatus.textContent = "Correo copiado al portapapeles.";
    }
    window.setTimeout(() => {
      if (copyEmailButton) {
        copyEmailButton.textContent = "Copiar";
        copyEmailButton.classList.remove("is-copied");
      }
      if (copyStatus) {
        copyStatus.textContent = "";
      }
    }, 2200);
  } catch {
    if (copyStatus) {
      copyStatus.textContent = `Copia manualmente: ${email}`;
    }
  }
}

copyEmailButton?.addEventListener("click", copyEmail);

function scrollToSection(id) {
  const target = document.querySelector(id);
  if (!target) {
    return;
  }
  const jump = () => {
    if (id === "#top") {
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      target.scrollIntoView({ behavior: "instant" });
    }
    if (history.replaceState) {
      history.replaceState(null, "", id);
    }
  };
  if (prefersReducedMotion || !shutterEl) {
    jump();
    return;
  }
  if (shutterTimer !== null) {
    window.clearTimeout(shutterTimer);
  }
  fireShutter();
  shutterTimer = window.setTimeout(() => {
    shutterTimer = null;
    jump();
  }, 195);
}

const sceneMap = [
  { selector: "#hero", label: "24FPS · SC.00" },
  { selector: "#profile", label: "24FPS · SC.01" },
  { selector: "#experience", label: "24FPS · SC.02" },
  { selector: "#skills", label: "24FPS · SC.03" },
  { selector: "#education", label: "24FPS · SC.04" },
  { selector: "#contact", label: "24FPS · SC.05" },
];

const navLinks = Array.from(document.querySelectorAll(".nav-panel a[href^='#']"));

function setActiveNavLink(selector) {
  const targetHref = selector === "#hero" ? "#top" : selector;
  navLinks.forEach((link) => {
    link.classList.toggle("is-current", link.getAttribute("href") === targetHref);
  });
}

setActiveNavLink("#hero");

if (sceneLabelEl && "IntersectionObserver" in window) {
  const sceneObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        const match = sceneMap.find(
          (scene) => `#${entry.target.id}` === scene.selector,
        );
        if (match && sceneLabelEl.textContent !== match.label) {
          sceneLabelEl.textContent = match.label;
          setActiveNavLink(match.selector);
        }
      });
    },
    { rootMargin: "-40% 0px -45% 0px", threshold: 0 },
  );

  sceneMap.forEach((scene) => {
    const el = document.querySelector(scene.selector);
    if (el) {
      sceneObserver.observe(el);
    }
  });
}

const brandLink = document.querySelector(".brand");
brandLink?.addEventListener("click", (event) => {
  event.preventDefault();
  scrollToSection("#top");
});

const commands = [
  { label: "Ir a Inicio", meta: "00", run: () => scrollToSection("#top") },
  { label: "Ir a Perfil", meta: "01", run: () => scrollToSection("#profile") },
  { label: "Ir a Experiencia", meta: "02", run: () => scrollToSection("#experience") },
  { label: "Ir a Stack", meta: "03", run: () => scrollToSection("#skills") },
  { label: "Ir a Formación", meta: "04", run: () => scrollToSection("#education") },
  { label: "Ir a Contacto", meta: "05", run: () => scrollToSection("#contact") },
  { label: "Ver proyectos", meta: "/", run: () => { window.location.href = "/"; } },
  { label: "Caso: Yelato Agency", meta: "Play", run: () => openCase(0) },
  { label: "Caso: Clubin", meta: "Play", run: () => openCase(1) },
  { label: "Caso: PrimeIT", meta: "Play", run: () => openCase(2) },
  { label: "Caso: Inetum", meta: "Play", run: () => openCase(3) },
  { label: "Caso: Royal Tours", meta: "Play", run: () => openCase(4) },
  { label: "Cambiar tema (Claro / Oscuro)", meta: "UI", run: toggleTheme },
  { label: "Alternar rejilla de diseño", meta: "Shift+G", run: toggleGrid },
  { label: "Copiar correo electrónico", meta: "Email", run: copyEmail },
  { label: "Exportar CV a PDF", meta: "Print", run: () => window.print() },
];

let filteredCommands = commands.slice();
let selectedCommandIndex = 0;

function renderCommands(query = "") {
  if (!cmdList) {
    return;
  }
  const normalized = query.trim().toLowerCase();
  filteredCommands = commands.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(normalized) ||
      cmd.meta.toLowerCase().includes(normalized),
  );
  selectedCommandIndex = 0;
  cmdList.replaceChildren();

  if (filteredCommands.length === 0) {
    const empty = document.createElement("li");
    empty.className = "cmd-empty";
    empty.textContent = "No se encontraron comandos.";
    cmdList.appendChild(empty);
    return;
  }

  filteredCommands.forEach((cmd, index) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cmd-item";
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(index === selectedCommandIndex));

    const label = document.createElement("span");
    label.textContent = cmd.label;
    const meta = document.createElement("span");
    meta.className = "cmd-meta";
    meta.textContent = cmd.meta;

    button.append(label, meta);
    button.addEventListener("click", () => {
      cmdDialog?.close();
      cmd.run();
    });
    li.appendChild(button);
    cmdList.appendChild(li);
  });
}

function updateCommandSelection() {
  if (!cmdList) {
    return;
  }
  const items = cmdList.querySelectorAll(".cmd-item");
  items.forEach((item, index) => {
    const isSelected = index === selectedCommandIndex;
    item.setAttribute("aria-selected", String(isSelected));
    if (isSelected) {
      item.scrollIntoView({ block: "nearest" });
    }
  });
}

function openCommandPalette() {
  if (!cmdDialog) {
    return;
  }
  if (cmdInput) {
    cmdInput.value = "";
  }
  renderCommands("");
  if (!cmdDialog.open) {
    cmdDialog.showModal();
  }
  cmdInput?.focus();
}

cmdOpenButton?.addEventListener("click", openCommandPalette);
cmdCloseButton?.addEventListener("click", () => cmdDialog?.close());

cmdDialog?.addEventListener("click", (event) => {
  if (event.target === cmdDialog) {
    cmdDialog.close();
  }
});

cmdInput?.addEventListener("input", () => {
  renderCommands(cmdInput.value);
});

cmdInput?.addEventListener("keydown", (event) => {
  if (filteredCommands.length === 0) {
    return;
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    selectedCommandIndex = (selectedCommandIndex + 1) % filteredCommands.length;
    updateCommandSelection();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    selectedCommandIndex =
      (selectedCommandIndex - 1 + filteredCommands.length) %
      filteredCommands.length;
    updateCommandSelection();
  } else if (event.key === "Enter") {
    event.preventDefault();
    const chosen = filteredCommands[selectedCommandIndex];
    if (chosen) {
      cmdDialog?.close();
      chosen.run();
    }
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (cmdDialog?.open) {
      cmdDialog.close();
    } else {
      openCommandPalette();
    }
    return;
  }

  const target = event.target;
  const isTyping =
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target?.isContentEditable;

  if (!isTyping && event.shiftKey && event.key.toLowerCase() === "g") {
    event.preventDefault();
    toggleGrid();
    return;
  }

  if (event.key === "Escape" && navMenu?.classList.contains("is-open")) {
    setMenuOpen(false, true);
  }
});

function validateField(input, message) {
  const errorEl = document.getElementById(`${input.id}-error`);
  const isValid = input.value.trim().length > 0;
  input.setAttribute("aria-invalid", isValid ? "false" : "true");
  if (errorEl) {
    errorEl.textContent = isValid ? "" : message;
    errorEl.hidden = isValid;
  }
  return isValid;
}

if (contactForm) {
  const subjectInput = contactForm.querySelector("#contact-subject");
  const bodyInput = contactForm.querySelector("#contact-body");
  const submitButton = contactForm.querySelector("[data-submit-button]");
  const statusEl = contactForm.querySelector("[data-form-status]");
  let isSubmitting = false;

  subjectInput?.addEventListener("blur", () => {
    validateField(subjectInput, "Introduce un asunto para el correo.");
  });

  bodyInput?.addEventListener("blur", () => {
    validateField(bodyInput, "Escribe un mensaje antes de enviar.");
  });

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isSubmitting || !subjectInput || !bodyInput) {
      return;
    }

    const isSubjectValid = validateField(
      subjectInput,
      "Introduce un asunto para el correo.",
    );
    const isBodyValid = validateField(
      bodyInput,
      "Escribe un mensaje antes de enviar.",
    );

    if (!isSubjectValid) {
      subjectInput.focus();
      return;
    }
    if (!isBodyValid) {
      bodyInput.focus();
      return;
    }

    isSubmitting = true;
    if (submitButton) {
      submitButton.disabled = true;
    }
    if (statusEl) {
      statusEl.textContent = "Abriendo tu cliente de correo…";
    }

    const subject = encodeURIComponent(subjectInput.value.trim());
    const body = encodeURIComponent(bodyInput.value.trim());
    window.location.href = `mailto:rodrigrtic@gmail.com?subject=${subject}&body=${body}`;

    window.setTimeout(() => {
      isSubmitting = false;
      if (submitButton) {
        submitButton.disabled = false;
      }
      if (statusEl) {
        statusEl.textContent =
          "Si no se abrió el cliente, escribe a rodrigrtic@gmail.com.";
      }
    }, 1200);
  });
}
