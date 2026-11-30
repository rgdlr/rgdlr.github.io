(function () {
  'use strict';

  const { SUIT_MAP, COLOR_MAP, createGame } = window.GameEngine;

  const CATEGORY_LABELS = {
    extremos: 'Menor / Mayor',
    letras: 'Letras',
    palos: 'Figuras',
    colores: 'Colores',
    aritmetica: 'Aritmética',
    distribucion: 'Distribución'
  };

  const INK_MAP = {
    rojo: '#e02424',
    azul: '#007aff',
    verde: '#16a34a',
    dorado: '#d97706'
  };

  const state = {
    game: null,
    started: false,
    won: false,
    difficulty: 'normal',
    selected: new Set(),
    discarded: new Set(),
    checkedClues: new Set(),
    revealedClues: [],
    extraHintsUsed: 0,
    attempts: [],
    streak: 0,
    clickMode: 'select',
    splitPct: 34,
    userDraggedSplit: false,
    menuOpen: false,
    elapsedSeconds: 0,
    timerId: null,
    challenge: null
  };

  const els = {
    splitContainer: document.getElementById('split-container'),
    splitResizer: document.getElementById('split-resizer'),
    startOverlay: document.getElementById('start-overlay'),
    challengeBanner: document.getElementById('challenge-banner'),
    btnStartGame: document.getElementById('btn-start-game'),
    btnStartHelp: document.getElementById('btn-start-help'),
    startSeedLabel: document.getElementById('start-seed-label'),
    btnReseed: document.getElementById('btn-reseed'),
    btnStartShare: document.getElementById('btn-start-share'),
    timerPill: document.querySelector('.timer-pill'),
    timerDisplay: document.getElementById('timer-display'),
    streakCount: document.getElementById('streak-count'),
    gameSeedLabel: document.getElementById('game-seed-label'),
    difficultySelect: document.getElementById('difficulty-select'),
    btnShareGame: document.getElementById('btn-share-game'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnHelp: document.getElementById('btn-help'),
    btnMenuToggle: document.getElementById('btn-menu-toggle'),
    menuPopover: document.getElementById('menu-popover'),
    cluesScroll: document.querySelector('.clues-scroll'),
    cluesList: document.getElementById('clues-list'),
    btnExtraHint: document.getElementById('btn-extra-hint'),
    extraHintsLeft: document.getElementById('extra-hints-left'),
    attemptsSection: document.getElementById('attempts-section'),
    attemptsList: document.getElementById('attempts-list'),
    cardsGrid: document.getElementById('cards-grid'),
    selectedCount: document.getElementById('selected-count'),
    btnClearDiscards: document.getElementById('btn-clear-discards'),
    btnClearSelection: document.getElementById('btn-clear-selection'),
    btnSubmit: document.getElementById('btn-submit'),
    feedbackBanner: document.getElementById('feedback-banner'),
    helpModal: document.getElementById('help-modal'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    btnOkHelp: document.getElementById('btn-ok-help'),
    shareModal: document.getElementById('share-modal'),
    btnCloseShare: document.getElementById('btn-close-share'),
    qrContainer: document.getElementById('qr-container'),
    shareCodePill: document.getElementById('share-code-pill'),
    shareSubtitle: document.getElementById('share-subtitle'),
    btnCopyLink: document.getElementById('btn-copy-link'),
    btnNativeShare: document.getElementById('btn-native-share')
  };

  function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    els.timerPill.classList.remove('running');
  }

  function resetTimer() {
    stopTimer();
    state.elapsedSeconds = 0;
    els.timerDisplay.textContent = '00:00';
  }

  function startTimer() {
    stopTimer();
    els.timerPill.classList.add('running');
    state.timerId = setInterval(() => {
      state.elapsedSeconds++;
      els.timerDisplay.textContent = formatTime(state.elapsedSeconds);
    }, 1000);
  }

  function setMenuOpen(open) {
    state.menuOpen = open;
    els.menuPopover.classList.toggle('hidden', !open);
    els.btnMenuToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      const rect = els.btnMenuToggle.getBoundingClientRect();
      els.menuPopover.style.top = `${Math.round(rect.bottom + 6)}px`;
      els.menuPopover.style.right = `${Math.max(10, Math.round(window.innerWidth - rect.right))}px`;
    }
  }

  function applySplitPct(pct) {
    const clamped = Math.max(18, Math.min(78, pct));
    state.splitPct = clamped;
    document.documentElement.style.setProperty('--split-clues', `${clamped}%`);
  }

  function computeInitialCluesPct() {
    if (window.innerWidth >= 900) return 36;
    const containerH = els.splitContainer.clientHeight;
    const gridH = els.cardsGrid.scrollHeight;
    const resizerH = els.splitResizer.offsetHeight || 20;
    if (!containerH || !gridH) return 34;
    const remainingH = containerH - gridH - resizerH - 8;
    const pct = (remainingH / containerH) * 100;
    return Math.max(20, Math.min(55, pct));
  }

  function syncDifficultyUI(diff) {
    state.difficulty = diff;
    els.difficultySelect.value = diff;
    document.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-diff') === diff);
    });
  }

  function buildShareUrl(includeResult = false) {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('seed', state.game.seed);
    url.searchParams.set('d', state.difficulty);
    if (includeResult && state.won) {
      url.searchParams.set('t', String(state.elapsedSeconds));
      url.searchParams.set('a', String(state.attempts.length));
    }
    return url.toString();
  }

  function openShareModal() {
    setMenuOpen(false);
    const shareUrl = buildShareUrl(state.won);
    els.qrContainer.innerHTML = window.QRCode.toSVG(shareUrl, 210);
    els.shareCodePill.textContent = state.won
      ? `#${state.game.seed} · ${formatTime(state.elapsedSeconds)} (${state.attempts.length} ${state.attempts.length === 1 ? 'jugada' : 'jugadas'})`
      : `#${state.game.seed}`;
    els.shareSubtitle.textContent = state.won
      ? 'Escanea el QR para que otra persona intente batir tu marca en esta misma partida.'
      : 'Escanea este código QR para jugar exactamente las mismas cartas y pistas.';
    els.btnNativeShare.classList.toggle('hidden', !navigator.share);
    els.btnCopyLink.textContent = 'Copiar enlace';
    els.shareModal.classList.remove('hidden');
  }

  async function copyShareLink() {
    const shareUrl = buildShareUrl(state.won);
    try {
      await navigator.clipboard.writeText(shareUrl);
      els.btnCopyLink.textContent = '¡Enlace copiado!';
      setTimeout(() => {
        els.btnCopyLink.textContent = 'Copiar enlace';
      }, 1800);
    } catch (_) {
      window.prompt('Copia este enlace para compartir la partida:', shareUrl);
    }
  }

  async function nativeShareLink() {
    if (!navigator.share) return;
    const shareUrl = buildShareUrl(state.won);
    const title = '26 Cartas Ocultas';
    const text = state.won
      ? `¿Puedes superar mi marca? ${state.attempts.length} ${state.attempts.length === 1 ? 'jugada' : 'jugadas'} en ${formatTime(state.elapsedSeconds)} (Partida #${state.game.seed}):`
      : `Juega conmigo esta misma partida de 26 Cartas Ocultas (#${state.game.seed}):`;
    try {
      await navigator.share({ title, text, url: shareUrl });
    } catch (err) {
      if (err && err.name !== 'AbortError') copyShareLink();
    }
  }

  function updateChallengeBanner() {
    if (!state.challenge || state.challenge.refTime === null || state.challenge.refAttempts === null) {
      els.challengeBanner.classList.add('hidden');
      els.challengeBanner.textContent = '';
      return;
    }
    els.challengeBanner.classList.remove('hidden');
    els.challengeBanner.textContent = `Meta a batir: ${formatTime(state.challenge.refTime)} (${state.challenge.refAttempts} ${state.challenge.refAttempts === 1 ? 'jugada' : 'jugadas'})`;
  }

  function prepareNewGame(customSeed = null, challengeInfo = null) {
    state.game = createGame(state.difficulty, customSeed);
    state.started = false;
    state.won = false;
    state.challenge = challengeInfo;
    state.selected.clear();
    state.discarded.clear();
    state.checkedClues.clear();
    state.revealedClues = state.game.clues.slice();
    state.extraHintsUsed = 0;
    state.attempts = [];

    resetTimer();
    setMenuOpen(false);
    state.userDraggedSplit = false;
    updateChallengeBanner();

    if (!challengeInfo && window.history && window.history.replaceState) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.search = '';
      cleanUrl.searchParams.set('seed', state.game.seed);
      cleanUrl.searchParams.set('d', state.difficulty);
      window.history.replaceState(null, '', cleanUrl.toString());
    }

    els.gameSeedLabel.textContent = `#${state.game.seed}`;
    els.startSeedLabel.textContent = `#${state.game.seed}`;
    els.splitContainer.classList.add('locked');
    els.startOverlay.classList.remove('hidden');
    els.feedbackBanner.className = 'feedback-banner hidden';
    els.feedbackBanner.innerHTML = '';

    renderAll();
    requestAnimationFrame(() => {
      if (!state.userDraggedSplit) applySplitPct(computeInitialCluesPct());
    });
  }

  function beginGame() {
    if (state.started) return;
    state.started = true;
    els.splitContainer.classList.remove('locked');
    els.startOverlay.classList.add('hidden');
    startTimer();
    renderAll();
    requestAnimationFrame(() => {
      if (!state.userDraggedSplit) applySplitPct(computeInitialCluesPct());
    });
  }

  function renderAll() {
    renderClues();
    renderAttempts();
    renderCards();
    renderSelectionDock();
    els.streakCount.textContent = String(state.streak);
    els.btnClearDiscards.disabled = !state.started || state.won;
  }

  function renderClues() {
    els.cluesList.innerHTML = '';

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
    els.btnExtraHint.disabled = !state.started || state.won || left === 0;
  }

  function renderAttempts() {
    els.attemptsSection.classList.remove('hidden');
    els.attemptsList.innerHTML = '';

    if (state.attempts.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'attempt-empty';
      emptyLi.textContent = 'Aún no has realizado ninguna jugada.';
      els.attemptsList.appendChild(emptyLi);
      return;
    }

    state.attempts
      .slice()
      .reverse()
      .forEach((att, idx) => {
        const li = document.createElement('li');
        li.className = 'attempt-row';
        const cardsLabel = att.indices
          .map((i) => {
            const c = state.game.deck[i];
            return `${c.num}${c.letter}${SUIT_MAP[c.suit].symbol}`;
          })
          .join(' · ');
        li.innerHTML = `<span>#${state.attempts.length - idx}: ${cardsLabel}</span><span class="attempt-hits">${att.hits}/4 aciertos</span>`;
        els.attemptsList.appendChild(li);
      });
  }

  function renderCards() {
    els.cardsGrid.innerHTML = '';
    const secretSet = new Set(state.game.secretIndices);

    state.game.deck.forEach((card) => {
      const suitInfo = SUIT_MAP[card.suit];
      const colorInfo = COLOR_MAP[card.color];

      const el = document.createElement('div');
      el.className = `game-card color-${card.color}`;
      if (state.selected.has(card.index) && !state.won) el.classList.add('selected');
      if (state.discarded.has(card.index) && !state.won) el.classList.add('discarded');
      if (state.won && secretSet.has(card.index)) el.classList.add('revealed-win');

      el.innerHTML = `
        <span class="card-cell card-num">${card.num}</span>
        <span class="card-cell card-suit" aria-hidden="true">${suitInfo.symbol}</span>
        <span class="card-cell card-letter">${card.letter}</span>
      `;

      el.setAttribute(
        'aria-label',
        `Carta ${card.num}, letra ${card.letter}, ${suitInfo.name}, color ${colorInfo.name}`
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
    if (!state.started || state.won) return;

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
    if (!state.started || state.won) return;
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
    const count = state.selected.size;
    els.selectedCount.textContent = String(count);
    els.btnSubmit.disabled = !state.started || state.won || count !== 4;
    els.btnClearSelection.disabled = !state.started || state.won || count === 0;
  }

  function submitGuess() {
    if (!state.started || state.won || state.selected.size !== 4) return;

    const picked = Array.from(state.selected).sort((a, b) => a - b);
    const secretSet = new Set(state.game.secretIndices);
    const hits = picked.filter((idx) => secretSet.has(idx)).length;

    state.attempts.push({ indices: picked, hits });

    if (hits === 4) {
      state.won = true;
      stopTimer();
      state.streak++;
      els.streakCount.textContent = String(state.streak);
      els.feedbackBanner.className = 'feedback-banner success';
      const elapsedStr = formatTime(state.elapsedSeconds);
      let duelText = '';
      if (state.challenge && state.challenge.refTime !== null) {
        const diff = state.elapsedSeconds - state.challenge.refTime;
        if (diff < 0) duelText = ` · ¡Superaste el reto por ${Math.abs(diff)}s!`;
        else if (diff === 0) duelText = ' · ¡Empate exacto en tiempo!';
        else duelText = ` · El reto era ${formatTime(state.challenge.refTime)}`;
      }
      els.feedbackBanner.innerHTML = `
        <span>¡Correcto! ${state.attempts.length} ${state.attempts.length === 1 ? 'jugada' : 'jugadas'} · ${elapsedStr}${duelText}</span>
        <div class="victory-actions">
          <button id="btn-share-win" class="btn-soft" type="button">Compartir reto</button>
          <button id="btn-play-again" class="btn-pill-primary" type="button">Jugar otra</button>
        </div>
      `;
      document.getElementById('btn-share-win').addEventListener('click', openShareModal);
      document.getElementById('btn-play-again').addEventListener('click', () => {
        prepareNewGame();
        beginGame();
      });
      renderCards();
      renderSelectionDock();
      renderClues();
      renderAttempts();
    } else {
      els.feedbackBanner.className = 'feedback-banner info';
      els.feedbackBanner.textContent = `Has acertado ${hits} de las 4 cartas ocultas. ¡Sigue deduciendo!`;
      renderAttempts();
    }

    if (els.cluesScroll) {
      els.cluesScroll.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function giveExtraHint() {
    if (!state.started || state.won) return;
    const idx = state.extraHintsUsed;
    if (idx >= state.game.extraHints.length || idx >= 3) return;
    state.revealedClues.push(state.game.extraHints[idx]);
    state.extraHintsUsed++;
    renderClues();
  }

  // Split View Dragging (Pointer Events para móvil y escritorio)
  function initSplitResizer() {
    let dragging = false;

    els.splitResizer.addEventListener('pointerdown', (e) => {
      if (!state.started) return;
      dragging = true;
      els.splitResizer.classList.add('dragging');
      els.splitResizer.setPointerCapture(e.pointerId);
    });

    els.splitResizer.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      state.userDraggedSplit = true;
      const rect = els.splitContainer.getBoundingClientRect();
      const isHorizontal = window.innerWidth >= 900;

      let pct;
      if (isHorizontal) {
        // En desktop: Pistas a la izquierda, Cartas a la derecha
        const fromLeft = e.clientX - rect.left;
        pct = (fromLeft / rect.width) * 100;
      } else {
        // En móvil: Pistas arriba, Cartas abajo
        const fromTop = e.clientY - rect.top;
        pct = (fromTop / rect.height) * 100;
      }
      applySplitPct(pct);
    });

    const stopDrag = () => {
      if (!dragging) return;
      dragging = false;
      els.splitResizer.classList.remove('dragging');
    };

    els.splitResizer.addEventListener('pointerup', stopDrag);
    els.splitResizer.addEventListener('pointercancel', stopDrag);

    // Doble toque / doble clic en el divisor restaura el espacio restante inicial
    els.splitResizer.addEventListener('dblclick', () => {
      state.userDraggedSplit = false;
      applySplitPct(computeInitialCluesPct());
    });

    // Accesibilidad teclado
    els.splitResizer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        applySplitPct(state.splitPct - 5);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        applySplitPct(state.splitPct + 5);
      }
    });
  }

  // Event listeners
  els.btnStartGame.addEventListener('click', beginGame);
  els.btnReseed.addEventListener('click', () => prepareNewGame());
  els.btnStartShare.addEventListener('click', openShareModal);

  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const diff = btn.getAttribute('data-diff');
      syncDifficultyUI(diff);
      prepareNewGame();
    });
  });

  els.difficultySelect.addEventListener('change', () => {
    syncDifficultyUI(els.difficultySelect.value);
    prepareNewGame();
  });

  els.btnShareGame.addEventListener('click', openShareModal);
  els.btnNewGame.addEventListener('click', () => prepareNewGame());
  els.btnSubmit.addEventListener('click', submitGuess);
  els.btnExtraHint.addEventListener('click', giveExtraHint);

  els.btnMenuToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenuOpen(!state.menuOpen);
  });

  document.addEventListener('click', (e) => {
    if (state.menuOpen && !els.menuPopover.contains(e.target) && e.target !== els.btnMenuToggle) {
      setMenuOpen(false);
    }
  });

  els.btnClearSelection.addEventListener('click', () => {
    if (!state.started || state.won) return;
    state.selected.clear();
    setMenuOpen(false);
    renderCards();
    renderSelectionDock();
  });

  els.btnClearDiscards.addEventListener('click', () => {
    if (!state.started || state.won) return;
    state.discarded.clear();
    setMenuOpen(false);
    renderCards();
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.clickMode = btn.getAttribute('data-mode');
    });
  });

  const closeShare = () => els.shareModal.classList.add('hidden');
  els.btnCloseShare.addEventListener('click', closeShare);
  els.shareModal.addEventListener('click', (e) => {
    if (e.target === els.shareModal) closeShare();
  });
  els.btnCopyLink.addEventListener('click', copyShareLink);
  els.btnNativeShare.addEventListener('click', nativeShareLink);

  const closeHelp = () => els.helpModal.classList.add('hidden');
  els.btnHelp.addEventListener('click', () => {
    setMenuOpen(false);
    els.helpModal.classList.remove('hidden');
  });
  els.btnStartHelp.addEventListener('click', () => {
    els.helpModal.classList.remove('hidden');
  });
  els.btnCloseHelp.addEventListener('click', closeHelp);
  els.btnOkHelp.addEventListener('click', closeHelp);
  els.helpModal.addEventListener('click', (e) => {
    if (e.target === els.helpModal) closeHelp();
  });

  window.addEventListener('resize', () => {
    if (!state.userDraggedSplit) applySplitPct(computeInitialCluesPct());
  });

  function initFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get('seed');
    const diffParam = params.get('d');
    const validDiff = ['facil', 'normal', 'dificil'].includes(diffParam) ? diffParam : 'normal';
    syncDifficultyUI(validDiff);

    if (seedParam && seedParam.trim().length > 0) {
      const refT = params.has('t') ? Number(params.get('t')) : null;
      const refA = params.has('a') ? Number(params.get('a')) : null;
      const challenge = {
        refTime: Number.isFinite(refT) ? refT : null,
        refAttempts: Number.isFinite(refA) ? refA : null
      };
      prepareNewGame(seedParam.trim().toUpperCase(), challenge);
    } else {
      prepareNewGame();
    }
  }

  initSplitResizer();
  initFromUrl();
})();
