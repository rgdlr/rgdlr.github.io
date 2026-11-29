(function () {
  'use strict';

  const { SUITS, COLORS, SUIT_MAP, COLOR_MAP, createGame } = window.GameEngine;

  const CATEGORY_LABELS = {
    extremos: 'Menor / Mayor',
    palos: 'Palos',
    colores: 'Colores',
    aritmetica: 'Aritmética',
    distribucion: 'Distribución'
  };

  const state = {
    game: null,
    selected: new Set(),
    discarded: new Set(),
    checkedClues: new Set(),
    revealedClues: [],
    extraHintsUsed: 0,
    attempts: [],
    won: false,
    streak: 0,
    sortBy: 'num',
    clickMode: 'select'
  };

  // DOM refs
  const els = {
    streakCount: document.getElementById('streak-count'),
    difficultySelect: document.getElementById('difficulty-select'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnHelp: document.getElementById('btn-help'),
    suitStats: document.getElementById('suit-stats'),
    colorStats: document.getElementById('color-stats'),
    cluesCountBadge: document.getElementById('clues-count-badge'),
    cluesList: document.getElementById('clues-list'),
    btnExtraHint: document.getElementById('btn-extra-hint'),
    extraHintsLeft: document.getElementById('extra-hints-left'),
    attemptsSection: document.getElementById('attempts-section'),
    attemptsList: document.getElementById('attempts-list'),
    cardsGrid: document.getElementById('cards-grid'),
    selectedCount: document.getElementById('selected-count'),
    selectedSlots: document.getElementById('selected-slots'),
    btnClearDiscards: document.getElementById('btn-clear-discards'),
    btnClearSelection: document.getElementById('btn-clear-selection'),
    btnSubmit: document.getElementById('btn-submit'),
    feedbackBanner: document.getElementById('feedback-banner'),
    helpModal: document.getElementById('help-modal'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    btnOkHelp: document.getElementById('btn-ok-help'),
    btnToggleClues: document.getElementById('btn-toggle-clues'),
    cluesBody: document.getElementById('clues-body')
  };

  function startNewGame() {
    const diff = els.difficultySelect.value;
    state.game = createGame(diff);
    state.selected.clear();
    state.discarded.clear();
    state.checkedClues.clear();
    state.revealedClues = state.game.clues.slice();
    state.extraHintsUsed = 0;
    state.attempts = [];
    state.won = false;

    els.feedbackBanner.className = 'feedback-banner hidden';
    els.feedbackBanner.innerHTML = '';

    renderAll();
  }

  function renderAll() {
    renderBoardStats();
    renderClues();
    renderAttempts();
    renderCards();
    renderSelectionDock();
    els.streakCount.textContent = String(state.streak);
  }

  function renderBoardStats() {
    const { suitCounts, colorCounts, topSuit, topColor } = state.game.boardStats;

    els.suitStats.innerHTML = '';
    for (const s of SUITS) {
      const chip = document.createElement('span');
      chip.className = 'stat-chip' + (topSuit === s.id ? ' is-top' : '');
      chip.innerHTML = `<span>${s.symbol}</span><span>${s.name}: <strong>${suitCounts[s.id]}</strong></span>`;
      if (topSuit === s.id) {
        const tag = document.createElement('span');
        tag.className = 'top-tag';
        tag.textContent = 'Más';
        chip.appendChild(tag);
      }
      els.suitStats.appendChild(chip);
    }

    els.colorStats.innerHTML = '';
    for (const c of COLORS) {
      const chip = document.createElement('span');
      chip.className = 'stat-chip' + (topColor === c.id ? ' is-top' : '');
      chip.innerHTML = `<span class="color-dot dot-${c.id}"></span><span>${c.name}: <strong>${colorCounts[c.id]}</strong></span>`;
      if (topColor === c.id) {
        const tag = document.createElement('span');
        tag.className = 'top-tag';
        tag.textContent = 'Más';
        chip.appendChild(tag);
      }
      els.colorStats.appendChild(chip);
    }
  }

  function renderClues() {
    els.cluesList.innerHTML = '';
    els.cluesCountBadge.textContent = `${state.revealedClues.length} pistas`;

    state.revealedClues.forEach((clue) => {
      const li = document.createElement('li');
      li.className = 'clue-item' + (state.checkedClues.has(clue.id) ? ' checked' : '');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.checkedClues.has(clue.id);
      cb.addEventListener('change', () => {
        if (cb.checked) state.checkedClues.add(clue.id);
        else state.checkedClues.delete(clue.id);
        li.classList.toggle('checked', cb.checked);
      });

      const content = document.createElement('div');
      content.className = 'clue-content';

      const cat = document.createElement('span');
      cat.className = `clue-cat cat-${clue.category}`;
      cat.textContent = CATEGORY_LABELS[clue.category] || clue.category;

      const txt = document.createElement('span');
      txt.className = 'clue-text';
      txt.textContent = clue.text;

      content.appendChild(cat);
      content.appendChild(txt);
      li.appendChild(cb);
      li.appendChild(content);

      li.addEventListener('click', (e) => {
        if (e.target !== cb) {
          cb.checked = !cb.checked;
          cb.dispatchEvent(new Event('change'));
        }
      });

      els.cluesList.appendChild(li);
    });

    const maxExtra = Math.min(3, state.game.extraHints.length);
    const left = Math.max(0, maxExtra - state.extraHintsUsed);
    els.extraHintsLeft.textContent = String(left);
    els.btnExtraHint.disabled = state.won || left === 0;
  }

  function renderAttempts() {
    if (state.attempts.length === 0) {
      els.attemptsSection.classList.add('hidden');
      return;
    }
    els.attemptsSection.classList.remove('hidden');
    els.attemptsList.innerHTML = '';

    state.attempts
      .slice()
      .reverse()
      .forEach((att, idx) => {
        const li = document.createElement('li');
        li.className = 'attempt-row';
        const cardsLabel = att.indices
          .map((i) => {
            const c = state.game.deck[i];
            return `${c.num}${SUIT_MAP[c.suit].symbol}`;
          })
          .join(' · ');
        li.innerHTML = `<span>#${state.attempts.length - idx}: ${cardsLabel}</span><span class="attempt-hits">${att.hits}/4 aciertos</span>`;
        els.attemptsList.appendChild(li);
      });
  }

  function getSortedDeck() {
    const copy = state.game.deck.slice();
    if (state.sortBy === 'suit') {
      const suitOrder = { picas: 0, corazones: 1, treboles: 2, diamantes: 3 };
      copy.sort((a, b) => suitOrder[a.suit] - suitOrder[b.suit] || a.num - b.num);
    } else if (state.sortBy === 'color') {
      const colorOrder = { rojo: 0, azul: 1, verde: 2, dorado: 3 };
      copy.sort((a, b) => colorOrder[a.color] - colorOrder[b.color] || a.num - b.num);
    } else {
      copy.sort((a, b) => a.num - b.num);
    }
    return copy;
  }

  function renderCards() {
    els.cardsGrid.innerHTML = '';
    const sorted = getSortedDeck();
    const secretSet = new Set(state.game.secretIndices);

    sorted.forEach((card) => {
      const suitInfo = SUIT_MAP[card.suit];
      const colorInfo = COLOR_MAP[card.color];

      const el = document.createElement('div');
      el.className = `game-card color-${card.color}`;
      if (state.selected.has(card.index) && !state.won) el.classList.add('selected');
      if (state.discarded.has(card.index) && !state.won) el.classList.add('discarded');
      if (state.won && secretSet.has(card.index)) el.classList.add('revealed-win');

      el.innerHTML = `
        <div class="card-top">
          <span class="card-num">${card.num}</span>
          <span class="card-color-tag">${colorInfo.name}</span>
        </div>
        <div class="card-suit-center" aria-hidden="true">${suitInfo.symbol}</div>
        <div class="card-bottom">
          <span>${suitInfo.name}</span>
          <span>#${card.num}</span>
        </div>
      `;

      el.setAttribute(
        'aria-label',
        `Carta ${card.num} de ${suitInfo.name}, color ${colorInfo.name}`
      );

      el.addEventListener('click', () => handleCardClick(card.index));
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        toggleDiscard(card.index);
      });

      els.cardsGrid.appendChild(el);
    });
  }

  function handleCardClick(index) {
    if (state.won) return;

    if (state.clickMode === 'discard') {
      toggleDiscard(index);
      return;
    }

    if (state.selected.has(index)) {
      state.selected.delete(index);
    } else {
      if (state.selected.size >= 4) return;
      state.discarded.delete(index);
      state.selected.add(index);
    }
    renderCards();
    renderSelectionDock();
  }

  function toggleDiscard(index) {
    if (state.won) return;
    if (state.discarded.has(index)) {
      state.discarded.delete(index);
    } else {
      state.selected.delete(index);
      state.discarded.add(index);
    }
    renderCards();
    renderSelectionDock();
  }

  function renderSelectionDock() {
    const picked = Array.from(state.selected).sort((a, b) => a - b);
    els.selectedCount.textContent = String(picked.length);
    els.selectedSlots.innerHTML = '';

    for (let i = 0; i < 4; i++) {
      const slot = document.createElement('span');
      if (i < picked.length) {
        const card = state.game.deck[picked[i]];
        const inkMap = {
          rojo: '#c81e2b',
          azul: '#1d4ed8',
          verde: '#047857',
          dorado: '#b45309'
        };
        slot.className = 'slot-pill filled';
        slot.textContent = `${card.num} ${SUIT_MAP[card.suit].symbol}`;
        slot.style.borderColor = inkMap[card.color] || COLOR_MAP[card.color].hex;
        slot.style.color = inkMap[card.color] || '#111827';
      } else {
        slot.className = 'slot-pill';
        slot.textContent = '—';
      }
      els.selectedSlots.appendChild(slot);
    }

    els.btnSubmit.disabled = state.won || picked.length !== 4;
    els.btnClearSelection.disabled = state.won || picked.length === 0;
  }

  function submitGuess() {
    if (state.won || state.selected.size !== 4) return;

    const picked = Array.from(state.selected).sort((a, b) => a - b);
    const secretSet = new Set(state.game.secretIndices);
    const hits = picked.filter((idx) => secretSet.has(idx)).length;

    state.attempts.push({ indices: picked, hits });

    if (hits === 4) {
      state.won = true;
      state.streak++;
      els.streakCount.textContent = String(state.streak);
      els.feedbackBanner.className = 'feedback-banner success';
      els.feedbackBanner.innerHTML = `
        <span>¡Mesa resuelta! Has encontrado las 4 cartas ocultas en ${state.attempts.length} ${state.attempts.length === 1 ? 'jugada' : 'jugadas'}.</span>
        <button id="btn-play-again" class="btn btn-gold" type="button">Jugar otra</button>
      `;
      document.getElementById('btn-play-again').addEventListener('click', startNewGame);
      renderCards();
      renderSelectionDock();
      renderClues();
      renderAttempts();
    } else {
      els.feedbackBanner.className = 'feedback-banner info';
      els.feedbackBanner.textContent = `Has acertado ${hits} de las 4 cartas ocultas. ¡Sigue deduciendo!`;
      renderAttempts();
    }
  }

  function giveExtraHint() {
    if (state.won) return;
    const idx = state.extraHintsUsed;
    if (idx >= state.game.extraHints.length || idx >= 3) return;
    state.revealedClues.push(state.game.extraHints[idx]);
    state.extraHintsUsed++;
    renderClues();
  }

  // Event listeners
  els.btnNewGame.addEventListener('click', startNewGame);
  els.difficultySelect.addEventListener('change', startNewGame);
  els.btnSubmit.addEventListener('click', submitGuess);
  els.btnExtraHint.addEventListener('click', giveExtraHint);

  els.btnClearSelection.addEventListener('click', () => {
    state.selected.clear();
    renderCards();
    renderSelectionDock();
  });

  els.btnClearDiscards.addEventListener('click', () => {
    state.discarded.clear();
    renderCards();
  });

  document.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sort]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.sortBy = btn.getAttribute('data-sort');
      renderCards();
    });
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.clickMode = btn.getAttribute('data-mode');
    });
  });

  // Colapsar pistas en móvil
  els.btnToggleClues.addEventListener('click', () => {
    const collapsed = els.cluesBody.classList.toggle('collapsed');
    els.btnToggleClues.textContent = collapsed ? 'Mostrar' : 'Ocultar';
    els.btnToggleClues.setAttribute('aria-expanded', String(!collapsed));
  });

  // Modal Cómo Jugar
  const closeHelp = () => els.helpModal.classList.add('hidden');
  els.btnHelp.addEventListener('click', () => els.helpModal.classList.remove('hidden'));
  els.btnCloseHelp.addEventListener('click', closeHelp);
  els.btnOkHelp.addEventListener('click', closeHelp);
  els.helpModal.addEventListener('click', (e) => {
    if (e.target === els.helpModal) closeHelp();
  });

  // Iniciar primera partida
  startNewGame();
})();
