const QUESTIONS = [
  {
    id: 1,
    axis: "Vivienda",
    text: "El Estado debe intervenir el mercado del alquiler (topes de precios, límites a pisos turísticos y penalización a viviendas vacías) por encima de medidas centradas en liberalizar suelo y dar incentivos a propietarios."
  },
  {
    id: 2,
    axis: "Impuestos y gasto público",
    text: "Es preferible subir impuestos a grandes empresas, fortunas y beneficios bancarios/energéticos para financiar servicios públicos antes que aplicar rebajas fiscales generalizadas (como deflactar el IRPF o bajar el IVA)."
  },
  {
    id: 3,
    axis: "Mercado laboral",
    text: "Debe reducirse por ley la jornada laboral máxima (por ejemplo, hacia las 37,5 o 32 horas semanales) sin recorte salarial, manteniendo o reforzando la subida del SMI."
  },
  {
    id: 4,
    axis: "Sanidad y educación",
    text: "La gestión de sanidad y educación debe ser exclusivamente pública y directa, evitando conciertos o colaboraciones privadas."
  },
  {
    id: 5,
    axis: "Inmigración",
    text: "España debería ampliar las vías legales de entrada y facilitar la integración/regularización frente a políticas de cupos estrictos vinculados al empleo o expulsiones/repatriaciones más severas."
  },
  {
    id: 6,
    axis: "Seguridad y justicia",
    text: "Deberían endurecerse las penas para delitos graves y reincidentes (por ejemplo, ampliando la prisión permanente revisable o rebajando la edad penal en delitos violentos)."
  },
  {
    id: 7,
    axis: "Modelo territorial",
    text: "Las comunidades autónomas deberían tener más competencias y autonomía fiscal, frente a una recentralización de competencias básicas (como sanidad o educación) en el Estado."
  },
  {
    id: 8,
    axis: "Transición ecológica",
    text: "La lucha contra el cambio climático y la transición verde deben priorizarse incluso si implican restricciones o costes regulatorios para ciertos sectores económicos tradicionales."
  },
  {
    id: 9,
    axis: "Derechos sociales e igualdad",
    text: "Deben ampliarse y blindarse políticas específicas de igualdad de género, permisos retribuidos de cuidados y derechos como el aborto en la Constitución."
  },
  {
    id: 10,
    axis: "Regeneración institucional",
    text: "Es prioritario reformar el sistema político actual desde fuera de los partidos tradicionales (por ejemplo, reduciendo subvenciones públicas a partidos y sindicatos o auditando a fondo la Administración)."
  },
  {
    id: 11,
    axis: "Bienestar animal",
    text: "Debe prohibirse por ley la tauromaquia y restringirse severamente la caza en todo el territorio nacional."
  },
  {
    id: 12,
    axis: "Independencia judicial",
    text: "Los vocales judiciales del Consejo General del Poder Judicial (CGPJ) deben ser elegidos directamente por los propios jueces y no por el Parlamento."
  },
  {
    id: 13,
    axis: "Modelo energético",
    text: "Debe mantenerse el cierre progresivo de las centrales nucleares apostando por energías renovables, frente a alargar su vida útil para abaratar la factura."
  },
  {
    id: 14,
    axis: "Defensa y Unión Europea",
    text: "España debería aumentar el gasto en defensa y reforzar la integración política y militar en la Unión Europea y la OTAN."
  },
  {
    id: 15,
    axis: "Pensiones y familia",
    text: "El apoyo a familias y pensionistas debe basarse en prestaciones universales y blindaje público con el IPC, frente a deducciones fiscales en el IRPF o planes privados."
  },
  {
    id: 16,
    axis: "Mundo rural y agua",
    text: "La gestión del agua y del sector primario debe priorizar la sostenibilidad ecológica y la reducción de emisiones, aunque implique más restricciones para agricultura y ganadería."
  }
];

const BASE_COUNT = 12;

const SCALE_OPTIONS = [
  { value: 1, label: "Muy en desacuerdo" },
  { value: 2, label: "En desacuerdo" },
  { value: 3, label: "Neutral / Indiferente" },
  { value: 4, label: "De acuerdo" },
  { value: 5, label: "Muy de acuerdo" }
];

const PARTIES = [
  {
    name: "Frente Amplio",
    color: "#e51c55",
    summary: "Coalición de izquierdas (Sumar, IU, Más Madrid, etc., con Ada Colau al frente). Enfoque en vivienda pública, reducción de jornada, fiscalidad progresiva y ampliación de servicios públicos.",
    positions: [5, 5, 5, 5, 4, 1, 4, 5, 5, 2, 4, 2, 5, 2, 5, 5]
  },
  {
    name: "PACMA",
    color: "#a3c614",
    summary: "Partido Animalista con el Medio Ambiente (candidato: Asier Esparza). Eje central en protección animal, fin de la tauromaquia, restricción de la caza y transición ecológica.",
    positions: [3, 3, 3, 3, 3, 3, 3, 5, 4, 4, 5, 3, 5, 2, 3, 5]
  },
  {
    name: "PP",
    color: "#0055a4",
    summary: "Partido Popular (candidato: Alberto Núñez Feijóo). Propone derogar la Ley de Vivienda y liberalizar suelo, rebajas fiscales, cupos migratorios, auditoría pública y elección judicial del CGPJ.",
    positions: [1, 1, 2, 2, 2, 4, 2, 2, 3, 3, 1, 5, 1, 5, 2, 2]
  },
  {
    name: "PSOE",
    color: "#ef1c27",
    summary: "Partido Socialista Obrero Español (candidato: Pedro Sánchez). Enfoque en consolidar el SMI, vivienda pública protegida, prestación de crianza, blindaje de pensiones e integración laboral ordenada.",
    positions: [4, 4, 4, 4, 4, 2, 4, 4, 4, 2, 3, 2, 5, 4, 5, 4]
  },
  {
    name: "Podemos",
    color: "#6b2d8b",
    summary: "Plantea intervención estricta del alquiler y pisos turísticos, impuestos permanentes a banca y energéticas, ampliación de vías legales migratorias y cierre de CIE.",
    positions: [5, 5, 5, 5, 5, 1, 4, 5, 5, 3, 4, 2, 5, 1, 5, 5]
  },
  {
    name: "SALF",
    color: "#555555",
    summary: "Se Acabó La Fiesta (liderado por Alvise Pérez). Discurso centrado en la crítica antisistema, voto de castigo contra partidos tradicionales, rebaja del gasto político y control migratorio.",
    positions: [3, 2, 3, 3, 1, 4, 2, 2, 2, 5, 2, 4, 2, 2, 2, 1]
  },
  {
    name: "Vox",
    color: "#63be21",
    summary: "Candidato: Santiago Abascal. Propone rebaja fiscal drástica, desregulación del suelo, medidas migratorias restrictivas, endurecimiento penal y recentralización de competencias.",
    positions: [1, 1, 2, 2, 1, 5, 1, 1, 1, 4, 1, 4, 1, 2, 2, 1]
  }
];

const state = {
  currentStep: 0,
  inExtraBlock: false,
  showingCheckpoint: false,
  showingResults: false,
  isTransitioning: false,
  answers: Array(QUESTIONS.length).fill(null),
  priorities: Array(QUESTIONS.length).fill(false),
  selectedParty: null
};

const els = {
  progressFill: document.getElementById("progress-fill"),
  stepCounter: document.getElementById("step-counter"),
  btnMenu: document.getElementById("btn-menu"),
  menuPopup: document.getElementById("menu-popup"),
  introDialog: document.getElementById("intro-dialog"),
  btnCloseIntro: document.getElementById("btn-close-intro"),
  btnStartIntro: document.getElementById("btn-start-intro"),
  btnCloseMenu: document.getElementById("btn-close-menu"),
  menuJumpResults: document.getElementById("menu-jump-results"),
  menuBackSteps: document.getElementById("menu-back-steps"),
  menuReset: document.getElementById("menu-reset"),
  stepView: document.getElementById("step-view"),
  checkpointView: document.getElementById("checkpoint-view"),
  stepContent: document.getElementById("step-content"),
  stepNumber: document.getElementById("step-number"),
  questionText: document.getElementById("question-text"),
  optionsGrid: document.getElementById("options-grid"),
  bottomStepControls: document.getElementById("bottom-step-controls"),
  bottomResultsControls: document.getElementById("bottom-results-controls"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  resultsView: document.getElementById("results-view"),
  answeredBadge: document.getElementById("answered-badge"),
  emptyNotice: document.getElementById("empty-notice"),
  resultsBody: document.getElementById("results-body"),
  heroPartyName: document.getElementById("results-title"),
  heroPartyPct: document.getElementById("hero-party-pct"),
  heroPartyDesc: document.getElementById("hero-party-desc"),
  divergencesPartyLabel: document.getElementById("divergences-party-label"),
  divergencesList: document.getElementById("divergences-list"),
  axisAccordion: document.getElementById("axis-details-accordion"),
  barsList: document.getElementById("bars-list"),
  partySelect: document.getElementById("party-select"),
  partySummary: document.getElementById("party-summary"),
  axisComparison: document.getElementById("axis-comparison"),
  btnDownloadSvg: document.getElementById("btn-download-svg")
};

function answeredCount() {
  return state.answers.filter((a) => a !== null).length;
}

function computeAffinity(partyPositions) {
  let weightedDiffSum = 0;
  let totalWeight = 0;
  for (let i = 0; i < QUESTIONS.length; i++) {
    if (state.answers[i] === null) continue;
    const w = state.priorities[i] ? 2 : 1;
    weightedDiffSum += w * Math.abs(state.answers[i] - partyPositions[i]);
    totalWeight += w;
  }
  if (totalWeight === 0) return null;
  const meanDiff = weightedDiffSum / totalWeight;
  return Math.max(0, Math.min(100, (1 - meanDiff / 4) * 100));
}

function openMenu() {
  els.menuPopup.classList.remove("hidden");
  els.btnMenu.setAttribute("aria-expanded", "true");
  els.menuJumpResults.classList.toggle("hidden", state.showingResults);
  els.menuBackSteps.classList.toggle("hidden", !state.showingResults);
}

function closeMenu() {
  els.menuPopup.classList.add("hidden");
  els.btnMenu.setAttribute("aria-expanded", "false");
}

function updateProgress() {
  const totalVisible = state.inExtraBlock ? QUESTIONS.length : BASE_COUNT;
  if (state.showingResults) {
    els.progressFill.style.width = "100%";
    els.stepCounter.textContent = "FIN";
  } else if (state.showingCheckpoint) {
    els.progressFill.style.width = "100%";
    els.stepCounter.textContent = `${BASE_COUNT}/${BASE_COUNT}`;
  } else {
    const pct = ((state.currentStep + 1) / totalVisible) * 100;
    els.progressFill.style.width = `${pct}%`;
    const padded = String(state.currentStep + 1).padStart(2, "0");
    els.stepCounter.textContent = `${padded}/${totalVisible}`;
  }
}

function renderStep(animateDirection = null) {
  const q = QUESTIONS[state.currentStep];
  const padded = String(q.id).padStart(2, "0");
  const totalVisible = state.inExtraBlock ? QUESTIONS.length : BASE_COUNT;

  els.stepNumber.textContent = `EJE ${padded}/${totalVisible} · ${q.axis.toUpperCase()}`;
  els.questionText.textContent = q.text;

  els.btnPrev.disabled = state.currentStep === 0;
  els.btnNext.innerHTML =
    state.currentStep === QUESTIONS.length - 1
      ? 'Ver resultados <span>→</span>'
      : 'Siguiente <span>→</span>';

  els.optionsGrid.innerHTML = "";
  SCALE_OPTIONS.forEach((opt) => {
    const isSelected = state.answers[state.currentStep] === opt.value;
    const isPriority = isSelected && state.priorities[state.currentStep];

    const row = document.createElement("div");
    row.className = `option-split${isSelected ? " selected" : ""}`;

    const mainBtn = document.createElement("button");
    mainBtn.type = "button";
    mainBtn.className = "option-main";
    mainBtn.setAttribute("role", "radio");
    mainBtn.setAttribute("aria-checked", String(isSelected));
    mainBtn.innerHTML = `
      <span class="option-left">
        <span class="option-key">${opt.value}</span>
        <span>${opt.label}</span>
      </span>
      <span class="option-check">✓</span>
    `;
    mainBtn.addEventListener("click", () => selectOption(opt.value, false));

    const prioBtn = document.createElement("button");
    prioBtn.type = "button";
    prioBtn.className = `option-priority${isPriority ? " active" : ""}`;
    prioBtn.setAttribute("aria-label", `${opt.label} con prioridad ×2`);
    prioBtn.setAttribute("aria-pressed", String(isPriority));
    prioBtn.textContent = "×2";
    prioBtn.addEventListener("click", () => selectOption(opt.value, true));

    row.appendChild(mainBtn);
    row.appendChild(prioBtn);
    els.optionsGrid.appendChild(row);
  });

  if (animateDirection) {
    els.stepContent.classList.remove("leaving-next", "leaving-prev", "entering");
    void els.stepContent.offsetWidth;
    els.stepContent.classList.add("entering");
  }

  updateProgress();
}

function selectOption(value, isPriority = false) {
  if (state.isTransitioning) return;
  state.answers[state.currentStep] = value;
  state.priorities[state.currentStep] = isPriority;
  renderStep(null);

  state.isTransitioning = true;
  setTimeout(() => {
    state.isTransitioning = false;
    goNext();
  }, 200);
}

function transitionToStep(targetIndex, direction) {
  if (state.isTransitioning) return;
  state.isTransitioning = true;

  const leaveClass = direction === "next" ? "leaving-next" : "leaving-prev";
  els.stepContent.classList.remove("entering");
  els.stepContent.classList.add(leaveClass);

  setTimeout(() => {
    state.currentStep = targetIndex;
    els.stepContent.classList.remove(leaveClass);
    renderStep(direction);
    state.isTransitioning = false;
  }, 190);
}

function showCheckpoint() {
  state.showingCheckpoint = true;
  state.showingResults = false;
  els.stepView.classList.add("hidden");
  els.resultsView.classList.add("hidden");
  els.checkpointView.classList.remove("hidden");
  els.btnPrev.disabled = false;
  els.btnNext.innerHTML = 'Ver resultados <span>→</span>';
  updateProgress();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goNext() {
  if (state.showingCheckpoint) {
    state.selectedParty = null;
    showResults();
    return;
  }
  if (state.currentStep === BASE_COUNT - 1 && !state.inExtraBlock) {
    showCheckpoint();
    return;
  }
  if (state.currentStep < QUESTIONS.length - 1) {
    transitionToStep(state.currentStep + 1, "next");
  } else {
    state.selectedParty = null;
    showResults();
  }
}

function goPrev() {
  if (state.showingCheckpoint) {
    showSteps(BASE_COUNT - 1);
    return;
  }
  if (state.currentStep > 0) {
    if (state.currentStep === BASE_COUNT) {
      showCheckpoint();
      return;
    }
    transitionToStep(state.currentStep - 1, "prev");
  }
}

function showResults() {
  state.showingCheckpoint = false;
  state.showingResults = true;
  els.stepView.classList.add("hidden");
  els.checkpointView.classList.add("hidden");
  els.resultsView.classList.remove("hidden");
  els.bottomStepControls.classList.add("hidden");
  els.bottomResultsControls.classList.remove("hidden");
  updateProgress();
  renderResults();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showSteps(stepIndex = state.currentStep) {
  state.showingCheckpoint = false;
  state.showingResults = false;
  state.currentStep = stepIndex;
  if (stepIndex >= BASE_COUNT) state.inExtraBlock = true;
  els.resultsView.classList.add("hidden");
  els.checkpointView.classList.add("hidden");
  els.stepView.classList.remove("hidden");
  els.bottomResultsControls.classList.add("hidden");
  els.bottomStepControls.classList.remove("hidden");
  renderStep("prev");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderResults() {
  const count = answeredCount();
  const totalPossible = state.inExtraBlock ? QUESTIONS.length : BASE_COUNT;
  els.answeredBadge.textContent = `RESULTADO // ${count} DE ${Math.max(count, totalPossible)} EJES`;

  if (count === 0) {
    els.emptyNotice.classList.remove("hidden");
    els.resultsBody.classList.add("hidden");
    els.btnDownloadSvg.disabled = true;
    return;
  }

  els.emptyNotice.classList.add("hidden");
  els.resultsBody.classList.remove("hidden");
  els.btnDownloadSvg.disabled = false;

  const scored = PARTIES.map((p) => ({
    ...p,
    affinity: computeAffinity(p.positions)
  }));

  const maxAffinity = Math.max(...scored.map((p) => p.affinity));
  const topParties = scored.filter((p) => Math.abs(p.affinity - maxAffinity) < 0.05);

  if (topParties.length === 1) {
    els.heroPartyName.textContent = topParties[0].name;
    els.heroPartyName.style.setProperty("--hero-underline", topParties[0].color);
    els.heroPartyPct.textContent = `${topParties[0].affinity.toFixed(1)}%`;
    els.heroPartyDesc.textContent = topParties[0].summary;
  } else {
    els.heroPartyName.textContent = topParties.map((p) => p.name).join(" / ");
    els.heroPartyName.style.setProperty("--hero-underline", "var(--acid)");
    els.heroPartyPct.textContent = `${maxAffinity.toFixed(1)}%`;
    els.heroPartyDesc.textContent = "Empate matemático en el mayor porcentaje de coincidencia con tus respuestas.";
  }

  if (!state.selectedParty) {
    state.selectedParty = topParties[0].name;
    els.partySelect.value = state.selectedParty;
  }

  renderDivergences(topParties[0]);

  const sortedParties = [...scored].sort((a, b) => a.name.localeCompare(b.name, "es"));
  els.barsList.innerHTML = "";

  sortedParties.forEach((party, idx) => {
    const item = document.createElement("div");
    item.className = `bar-item${party.name === state.selectedParty ? " active-party" : ""}`;
    item.title = `Ver detalle de ${party.name}`;
    item.addEventListener("click", () => {
      state.selectedParty = party.name;
      els.partySelect.value = party.name;
      els.axisAccordion.open = true;
      renderResults();
    });

    item.innerHTML = `
      <div class="bar-meta">
        <span class="bar-name">${party.name}</span>
        <span class="bar-pct">${party.affinity.toFixed(1)}%</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="background: ${party.color}; transition-delay: ${idx * 45}ms;"></div>
      </div>
    `;
    els.barsList.appendChild(item);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const fill = item.querySelector(".bar-fill");
        if (fill) fill.style.width = `${party.affinity.toFixed(1)}%`;
      });
    });
  });

  renderComparison();
}

const AXIS_STANCE_HINTS = [
  {
    high: "Defiende regular precios del alquiler, limitar pisos turísticos o ampliar el parque público.",
    low: "Propone derogar o reducir la intervención de la Ley de Vivienda y liberalizar suelo.",
    mid: "No presenta medidas detalladas de intervención o liberalización de vivienda en las fuentes consultadas."
  },
  {
    high: "Apuesta por subir impuestos a grandes corporaciones, fortunas, banca o energéticas.",
    low: "Plantea rebajas fiscales generalizadas (IRPF, IVA o cuotas) frente a subidas impositivas.",
    mid: "Mantiene una postura intermedia o sin desglose fiscal detallado en las fuentes consultadas."
  },
  {
    high: "Impulsa reducir la jornada laboral legal (37,5 h o 32 h) y consolidar subidas del SMI.",
    low: "Prioriza la flexibilidad laboral y la reducción de cargas a empresas y autónomos.",
    mid: "No incluye una reforma de jornada laboral como eje central en las fuentes consultadas."
  },
  {
    high: "Defiende la gestión exclusivamente pública y directa, revisando privatizaciones y conciertos.",
    low: "Defiende mantener conciertos o colaboración público-privada en sanidad y educación.",
    mid: "No detalla cambios en el modelo de conciertos en las fuentes consultadas."
  },
  {
    high: "Propone ampliar vías legales de entrada, agilizar homologaciones o facilitar regularizaciones.",
    low: "Plantea cupos estrictos vinculados al empleo o medidas de expulsión/repatriación más severas.",
    mid: "No detalla política migratoria específica en las fuentes consultadas."
  },
  {
    high: "Propone endurecer penas, ampliar la prisión permanente revisable o rebajar la edad penal.",
    low: "Mantiene un enfoque penal garantista contrario al endurecimiento punitivo.",
    mid: "No plantea reformas penales generales como eje principal en las fuentes consultadas."
  },
  {
    high: "Defiende ampliar o consolidar el autogobierno y las competencias autonómicas.",
    low: "Propone recentralizar competencias o unificar criterios nacionales (sanidad, educación).",
    mid: "No plantea cambios en el reparto competencial autonómico en las fuentes consultadas."
  },
  {
    high: "Prioriza la transición ecológica y las restricciones climáticas aunque impliquen costes regulatorios.",
    low: "Cuestiona o rechaza restricciones climáticas que penalicen a sectores económicos tradicionales.",
    mid: "Mantiene una posición intermedia en transición ecológica."
  },
  {
    high: "Impulsa ampliar políticas de igualdad, cuidados y blindar derechos como el aborto.",
    low: "Se opone a las leyes de género y memoria histórica actuales o propone derogarlas.",
    mid: "Mantiene una postura moderada sin ampliaciones ni derogaciones destacadas."
  },
  {
    high: "Promueve reformas desde fuera de los partidos tradicionales o suprimir subvenciones a partidos/sindicatos.",
    low: "Forma parte del bloque institucional tradicional y defiende la continuidad del sistema de partidos.",
    mid: "Plantea auditorías o reformas puntuales dentro del marco institucional actual."
  },
  {
    high: "Defiende prohibir la tauromaquia y restringir severamente la caza.",
    low: "Defiende la tauromaquia y la actividad cinegética frente a prohibiciones.",
    mid: "Mantiene una posición intermedia sin prohibiciones generales."
  },
  {
    high: "Propone que los propios jueces elijan directamente a los vocales judiciales del CGPJ.",
    low: "Defiende mantener la elección parlamentaria de los vocales del CGPJ.",
    mid: "No detalla reforma del sistema de elección del CGPJ en las fuentes consultadas."
  },
  {
    high: "Defiende el cierre progresivo de las centrales nucleares y la transición hacia renovables.",
    low: "Propone alargar la vida útil de las centrales nucleares para garantizar el suministro.",
    mid: "Mantiene una postura intermedia sobre el mix energético."
  },
  {
    high: "Apoya reforzar el gasto en defensa y la integración en la Unión Europea y la OTAN.",
    low: "Cuestiona el aumento del gasto militar o mantiene una postura crítica con la UE/OTAN.",
    mid: "Mantiene una postura intermedia sobre política de defensa."
  },
  {
    high: "Prioriza prestaciones universales y blindar por ley las pensiones públicas con el IPC.",
    low: "Prioriza incentivos fiscales (como deducciones en IRPF) o el ahorro privado complementario.",
    mid: "No detalla reformas específicas en pensiones o prestaciones familiares en las fuentes consultadas."
  },
  {
    high: "Prioriza la sostenibilidad ecológica y restricciones ambientales en el sector primario y el agua.",
    low: "Defiende flexibilizar restricciones ambientales al campo y priorizar infraestructuras hídricas/trasvases.",
    mid: "Mantiene una postura intermedia sobre políticas agrarias e hídricas."
  }
];

function renderDivergences(party) {
  els.divergencesPartyLabel.textContent = `CON ${party.name.toUpperCase()}`;
  els.divergencesList.innerHTML = "";

  const diffs = [];
  QUESTIONS.forEach((q, idx) => {
    const u = state.answers[idx];
    if (u === null) return;
    const p = party.positions[idx];
    const diff = Math.abs(u - p);
    if (diff >= 2) {
      const weight = state.priorities[idx] ? 2 : 1;
      diffs.push({ q, idx, u, p, diff, weightedDiff: diff * weight });
    }
  });

  diffs.sort((a, b) => b.weightedDiff - a.weightedDiff || b.diff - a.diff);

  if (diffs.length === 0) {
    const empty = document.createElement("p");
    empty.className = "divergence-note";
    empty.textContent =
      "No hay diferencias marcadas (todas tus respuestas están a 0 o 1 punto de distancia de su programa documentado).";
    els.divergencesList.appendChild(empty);
    return;
  }

  diffs.slice(0, 4).forEach((item, order) => {
    const hints = AXIS_STANCE_HINTS[item.idx];
    const partyStance = item.p >= 4 ? hints.high : item.p <= 2 ? hints.low : hints.mid;

    const div = document.createElement("div");
    div.className = "divergence-item";
    div.style.animationDelay = `${order * 35}ms`;
    div.innerHTML = `
      <div class="divergence-top">
        <span class="divergence-axis">${item.q.id}. ${item.q.axis}${state.priorities[item.idx] ? " ★" : ""}</span>
        <div class="axis-pills">
          <span class="pill pill-u">TÚ:${item.u}</span>
          <span class="pill pill-p">${party.name}:${item.p}</span>
        </div>
      </div>
      <p class="divergence-note">${partyStance}</p>
    `;
    els.divergencesList.appendChild(div);
  });
}

function renderPartySelect() {
  els.partySelect.innerHTML = "";
  const sortedParties = [...PARTIES].sort((a, b) => a.name.localeCompare(b.name, "es"));
  sortedParties.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.name;
    opt.textContent = p.name;
    if (p.name === state.selectedParty) opt.selected = true;
    els.partySelect.appendChild(opt);
  });
}

function renderComparison() {
  const party = PARTIES.find((p) => p.name === state.selectedParty) || PARTIES[0];
  const affinity = computeAffinity(party.positions);

  els.partySummary.innerHTML = `<strong>${party.name} (${affinity !== null ? affinity.toFixed(1) + "%" : "—"}):</strong> ${party.summary}`;
  els.axisComparison.innerHTML = "";

  const headerRow = document.createElement("div");
  headerRow.className = "axis-row axis-row-head";
  headerRow.innerHTML = `
    <div>EJE</div>
    <div class="axis-cell-center">TÚ</div>
    <div class="axis-cell-center">${party.name.toUpperCase()}</div>
    <div class="axis-cell-right">ESTADO</div>
  `;
  els.axisComparison.appendChild(headerRow);

  QUESTIONS.forEach((q, idx) => {
    const u = state.answers[idx];
    const p = party.positions[idx];

    let badgeClass = "diff-na";
    let badgeText = "SIN RESP.";
    if (u !== null) {
      const diff = Math.abs(u - p);
      if (diff === 0) {
        badgeClass = "diff-0";
        badgeText = "COINCIDE";
      } else if (diff === 1) {
        badgeClass = "diff-1";
        badgeText = "CERCANO";
      } else {
        badgeClass = "diff-2";
        badgeText = `DIF. ${diff}`;
      }
    }

    const row = document.createElement("div");
    row.className = "axis-row";
    row.style.animationDelay = `${idx * 22}ms`;
    row.innerHTML = `
      <div class="axis-name">${q.id}. ${q.axis}${state.priorities[idx] ? " ★" : ""}</div>
      <div class="axis-cell-center"><span class="pill pill-u">${u !== null ? u : "—"}</span></div>
      <div class="axis-cell-center"><span class="pill pill-p">${p}</span></div>
      <div class="axis-cell-right"><span class="diff-tag ${badgeClass}">${badgeText}</span></div>
    `;
    els.axisComparison.appendChild(row);
  });
}

function buildExportSvg() {
  const sortedParties = [...PARTIES].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const w = 720;
  const top = 60;
  const barH = 28;
  const gap = 14;
  const left = 145;
  const maxBarW = 460;
  const h = top + sortedParties.length * (barH + gap) + 36;

  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #ffffff;">`,
    `  <text x="${w / 2}" y="32" text-anchor="middle" font-size="17" font-weight="700" fill="#111111">Afinidad programática (29-N 2026) — Orden alfabético</text>`,
    `  <line x1="${left}" y1="${top - 8}" x2="${left}" y2="${top + sortedParties.length * (barH + gap)}" stroke="#111111" stroke-width="1"/>`
  ];

  [0, 25, 50, 75, 100].forEach((pct) => {
    const x = left + maxBarW * (pct / 100);
    lines.push(
      `  <line x1="${x}" y1="${top - 8}" x2="${x}" y2="${top + sortedParties.length * (barH + gap)}" stroke="#ebebf0" stroke-dasharray="4,4" stroke-width="1"/>`
    );
    lines.push(
      `  <text x="${x}" y="${top + sortedParties.length * (barH + gap) + 18}" text-anchor="middle" font-size="11" fill="#5a5a62">${pct}%</text>`
    );
  });

  sortedParties.forEach((party, idx) => {
    const affinity = computeAffinity(party.positions) || 0;
    const y = top + idx * (barH + gap);
    const bw = maxBarW * (affinity / 100);
    lines.push(
      `  <text x="${left - 12}" y="${y + barH / 2 + 5}" text-anchor="end" font-size="13" font-weight="600" fill="#111111">${party.name}</text>`
    );
    lines.push(
      `  <rect x="${left}" y="${y}" width="${bw.toFixed(1)}" height="${barH}" rx="6" fill="${party.color}"/>`
    );
    lines.push(
      `  <text x="${(left + bw + 10).toFixed(1)}" y="${y + barH / 2 + 5}" font-size="13" font-weight="700" fill="#111111">${affinity.toFixed(1)}%</text>`
    );
  });

  lines.push("</svg>");
  return lines.join("\n");
}

// Event Listeners
els.btnPrev.addEventListener("click", goPrev);
els.btnNext.addEventListener("click", goNext);

els.btnMenu.addEventListener("click", openMenu);
els.btnCloseMenu.addEventListener("click", closeMenu);
els.menuPopup.addEventListener("click", (e) => {
  if (e.target === els.menuPopup) closeMenu();
});

els.menuJumpResults.addEventListener("click", () => {
  closeMenu();
  state.selectedParty = null;
  showResults();
});

els.menuBackSteps.addEventListener("click", () => {
  closeMenu();
  showSteps(state.currentStep);
});

document.getElementById("btn-go-results-now").addEventListener("click", () => {
  state.selectedParty = null;
  showResults();
});

document.getElementById("btn-refine-extra").addEventListener("click", () => {
  state.inExtraBlock = true;
  showSteps(BASE_COUNT);
});

els.menuReset.addEventListener("click", () => {
  closeMenu();
  state.inExtraBlock = false;
  state.answers = Array(QUESTIONS.length).fill(null);
  state.priorities = Array(QUESTIONS.length).fill(false);
  state.selectedParty = null;
  showSteps(0);
});

document.getElementById("btn-back-to-steps").addEventListener("click", () => showSteps(0));

els.partySelect.addEventListener("change", (e) => {
  state.selectedParty = e.target.value;
  renderResults();
});

els.btnDownloadSvg.addEventListener("click", () => {
  const svgContent = buildExportSvg();
  const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "grafico_afinidad_29n.svg";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

document.addEventListener("keydown", (e) => {
  if (!els.introDialog.classList.contains("hidden")) {
    if (e.key === "Escape" || e.key === "Enter") {
      e.preventDefault();
      closeIntro();
    }
    return;
  }
  if (e.key === "Escape" && !els.menuPopup.classList.contains("hidden")) {
    closeMenu();
    return;
  }
  if (state.showingResults) return;
  if (state.showingCheckpoint) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "Enter") {
      e.preventDefault();
      goNext();
    }
    return;
  }
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;

  if (["1", "2", "3", "4", "5"].includes(e.key)) {
    selectOption(Number(e.key), state.priorities[state.currentStep]);
  } else if (e.key.toLowerCase() === "p") {
    state.priorities[state.currentStep] = !state.priorities[state.currentStep];
    renderStep(null);
  } else if (e.key === "Enter" || e.key === "ArrowRight" || e.key === "ArrowDown") {
    e.preventDefault();
    goNext();
  } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    e.preventDefault();
    goPrev();
  }
});

const INTRO_STORAGE_KEY = "brujula29n_intro_seen";

function maybeShowIntro() {
  try {
    if (!sessionStorage.getItem(INTRO_STORAGE_KEY)) {
      els.introDialog.classList.remove("hidden");
    }
  } catch (_) {
    // sessionStorage unavailable
  }
}

function closeIntro() {
  els.introDialog.classList.add("hidden");
  try {
    sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch (_) {
    // sessionStorage unavailable
  }
}

els.btnCloseIntro.addEventListener("click", closeIntro);
els.btnStartIntro.addEventListener("click", closeIntro);
els.introDialog.addEventListener("click", (e) => {
  if (e.target === els.introDialog) closeIntro();
});

// Init
renderPartySelect();
renderStep(null);
maybeShowIntro();
