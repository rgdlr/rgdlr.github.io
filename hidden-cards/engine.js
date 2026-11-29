/**
 * Motor lógico del juego de deducción "24 Cartas Ocultas".
 * Funciona tanto en navegador (window.GameEngine) como en Node.js (module.exports).
 */
(function (root) {
  'use strict';

  const SUITS = [
    { id: 'picas', name: 'Picas', symbol: '♠' },
    { id: 'corazones', name: 'Corazones', symbol: '♥' },
    { id: 'treboles', name: 'Tréboles', symbol: '♣' },
    { id: 'diamantes', name: 'Diamantes', symbol: '♦' }
  ];

  const COLORS = [
    { id: 'rojo', name: 'Rojo', plural: 'Rojas', hex: '#ef4444' },
    { id: 'azul', name: 'Azul', plural: 'Azules', hex: '#3b82f6' },
    { id: 'verde', name: 'Verde', plural: 'Verdes', hex: '#10b981' },
    { id: 'dorado', name: 'Dorado', plural: 'Doradas', hex: '#f59e0b' }
  ];

  const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23]);

  const SUIT_MAP = Object.fromEntries(SUITS.map((s) => [s.id, s]));
  const COLOR_MAP = Object.fromEntries(COLORS.map((c) => [c.id, c]));

  // Precalcular las 10,626 combinaciones de 4 cartas sobre 24 (índices 0..23)
  const ALL_COMBOS = [];
  for (let a = 0; a < 21; a++) {
    for (let b = a + 1; b < 22; b++) {
      for (let c = b + 1; c < 23; c++) {
        for (let d = c + 1; d < 24; d++) {
          ALL_COMBOS.push([a, b, c, d]);
        }
      }
    }
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Genera una partición aleatoria de 24 en 4 categorías,
   * garantizando mínimo 2 cartas por categoría y evitando que todas sean 6.
   */
  function generateDynamicCounts() {
    let counts;
    do {
      counts = [2, 2, 2, 2];
      let remaining = 16;
      // Pesos aleatorios para que la distribución varíe bastante cada partida
      const weights = [
        Math.random() + 0.25,
        Math.random() + 0.25,
        Math.random() + 0.25,
        Math.random() + 0.25
      ];
      const totalW = weights.reduce((s, w) => s + w, 0);
      while (remaining > 0) {
        let r = Math.random() * totalW;
        let idx = 0;
        for (let i = 0; i < 4; i++) {
          r -= weights[i];
          if (r <= 0) {
            idx = i;
            break;
          }
        }
        counts[idx]++;
        remaining--;
      }
    } while (counts.every((c) => c === 6));
    return counts;
  }

  /**
   * Genera la mesa dinámica de 24 cartas numeradas del 1 al 24.
   */
  function generateDeck() {
    const suitCounts = generateDynamicCounts();
    const colorCounts = generateDynamicCounts();

    const suitPool = [];
    SUITS.forEach((s, i) => {
      for (let k = 0; k < suitCounts[i]; k++) suitPool.push(s.id);
    });

    const colorPool = [];
    COLORS.forEach((c, i) => {
      for (let k = 0; k < colorCounts[i]; k++) colorPool.push(c.id);
    });

    const shuffledSuits = shuffle(suitPool);
    const shuffledColors = shuffle(colorPool);

    const deck = [];
    for (let i = 0; i < 24; i++) {
      deck.push({
        index: i,
        num: i + 1,
        suit: shuffledSuits[i],
        color: shuffledColors[i]
      });
    }
    return deck;
  }

  function getBoardStats(deck) {
    const suitCounts = { picas: 0, corazones: 0, treboles: 0, diamantes: 0 };
    const colorCounts = { rojo: 0, azul: 0, verde: 0, dorado: 0 };
    const pairCounts = {};

    for (const card of deck) {
      suitCounts[card.suit]++;
      colorCounts[card.color]++;
      const key = `${card.suit}:${card.color}`;
      pairCounts[key] = (pairCounts[key] || 0) + 1;
    }

    const topSuit = getUniqueMode(suitCounts);
    const topColor = getUniqueMode(colorCounts);

    return { suitCounts, colorCounts, pairCounts, topSuit, topColor };
  }

  function getUniqueMode(countsObj) {
    let bestKey = null;
    let bestVal = -1;
    let tie = false;
    for (const [k, v] of Object.entries(countsObj)) {
      if (v > bestVal) {
        bestVal = v;
        bestKey = k;
        tie = false;
      } else if (v === bestVal) {
        tie = true;
      }
    }
    return tie ? null : bestKey;
  }

  function countStatsForCombo(cards) {
    const suitCounts = { picas: 0, corazones: 0, treboles: 0, diamantes: 0 };
    const colorCounts = { rojo: 0, azul: 0, verde: 0, dorado: 0 };
    let sum = 0;
    let evenCount = 0;
    let mult3Count = 0;
    let primeCount = 0;
    let lowCount = 0;
    let hasConsecutive = false;

    for (let i = 0; i < 4; i++) {
      const c = cards[i];
      suitCounts[c.suit]++;
      colorCounts[c.color]++;
      sum += c.num;
      if (c.num % 2 === 0) evenCount++;
      if (c.num % 3 === 0) mult3Count++;
      if (PRIMES.has(c.num)) primeCount++;
      if (c.num <= 12) lowCount++;
      if (i > 0 && c.num === cards[i - 1].num + 1) hasConsecutive = true;
    }

    const distinctSuits = Object.values(suitCounts).filter((v) => v > 0).length;
    const distinctColors = Object.values(colorCounts).filter((v) => v > 0).length;
    const modeSuit = getUniqueMode(suitCounts);
    const modeColor = getUniqueMode(colorCounts);

    return {
      min: cards[0],
      max: cards[3],
      span: cards[3].num - cards[0].num,
      sum,
      evenCount,
      mult3Count,
      primeCount,
      lowCount,
      hasConsecutive,
      suitCounts,
      colorCounts,
      distinctSuits,
      distinctColors,
      modeSuit,
      modeColor
    };
  }

  function pluralizeCarta(n) {
    return n === 1 ? 'carta' : 'cartas';
  }

  /**
   * Construye todas las pistas verdaderas candidatas para las 4 cartas secretas.
   */
  function buildCandidateClues(deck, secretIndices, boardStats) {
    const secretCards = secretIndices.map((idx) => deck[idx]);
    const st = countStatsForCombo(secretCards);
    const clues = [];

    // Helper para extraer cartas de una combinación de índices
    const mapCards = (combo) => [
      deck[combo[0]],
      deck[combo[1]],
      deck[combo[2]],
      deck[combo[3]]
    ];

    // --- 1. EXTREMOS (Menor / Mayor) ---
    clues.push({
      id: 'min_exact',
      category: 'extremos',
      difficultyWeight: 1,
      text: `La carta menor de las 4 ocultas es el ${st.min.num}.`,
      test: (combo) => deck[combo[0]].num === st.min.num
    });

    clues.push({
      id: 'max_exact',
      category: 'extremos',
      difficultyWeight: 1,
      text: `La carta mayor de las 4 ocultas es el ${st.max.num}.`,
      test: (combo) => deck[combo[3]].num === st.max.num
    });

    const minParity = st.min.num % 2 === 0 ? 'par' : 'impar';
    const minBand =
      st.min.num <= 6 ? 'entre 1 y 6' : st.min.num <= 12 ? 'entre 7 y 12' : 'mayor que 12';
    clues.push({
      id: 'min_band_parity',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La carta menor es un número ${minParity} y está ${minBand}.`,
      test: (combo) => {
        const n = deck[combo[0]].num;
        const pOk = (n % 2 === 0) === (st.min.num % 2 === 0);
        const bOk =
          st.min.num <= 6 ? n <= 6 : st.min.num <= 12 ? n >= 7 && n <= 12 : n > 12;
        return pOk && bOk;
      }
    });

    const maxParity = st.max.num % 2 === 0 ? 'par' : 'impar';
    const maxBand =
      st.max.num >= 19 ? 'entre 19 y 24' : st.max.num >= 13 ? 'entre 13 y 18' : 'menor o igual a 12';
    clues.push({
      id: 'max_band_parity',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La carta mayor es un número ${maxParity} y está ${maxBand}.`,
      test: (combo) => {
        const n = deck[combo[3]].num;
        const pOk = (n % 2 === 0) === (st.max.num % 2 === 0);
        const bOk =
          st.max.num >= 19 ? n >= 19 : st.max.num >= 13 ? n >= 13 && n <= 18 : n <= 12;
        return pOk && bOk;
      }
    });

    clues.push({
      id: 'min_suit',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La carta menor de las ocultas es de ${SUIT_MAP[st.min.suit].name} (${SUIT_MAP[st.min.suit].symbol}).`,
      test: (combo) => deck[combo[0]].suit === st.min.suit
    });

    clues.push({
      id: 'min_color',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La carta menor de las ocultas es de color ${COLOR_MAP[st.min.color].name}.`,
      test: (combo) => deck[combo[0]].color === st.min.color
    });

    clues.push({
      id: 'max_suit',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La carta mayor de las ocultas es de ${SUIT_MAP[st.max.suit].name} (${SUIT_MAP[st.max.suit].symbol}).`,
      test: (combo) => deck[combo[3]].suit === st.max.suit
    });

    clues.push({
      id: 'max_color',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La carta mayor de las ocultas es de color ${COLOR_MAP[st.max.color].name}.`,
      test: (combo) => deck[combo[3]].color === st.max.color
    });

    clues.push({
      id: 'span',
      category: 'extremos',
      difficultyWeight: 2,
      text: `La diferencia entre la carta mayor y la menor es exactamente ${st.span}.`,
      test: (combo) => deck[combo[3]].num - deck[combo[0]].num === st.span
    });

    // --- 2. PALOS ---
    if (st.modeSuit) {
      const ms = SUIT_MAP[st.modeSuit];
      clues.push({
        id: 'mode_suit',
        category: 'palos',
        priority: true,
        difficultyWeight: 2,
        text: `El palo más repetido entre las 4 ocultas es ${ms.name} (${ms.symbol}).`,
        test: (combo) => {
          const sc = { picas: 0, corazones: 0, treboles: 0, diamantes: 0 };
          for (const idx of combo) sc[deck[idx].suit]++;
          return getUniqueMode(sc) === st.modeSuit;
        }
      });
    }

    for (const s of SUITS) {
      const cnt = st.suitCounts[s.id];
      clues.push({
        id: `suit_count_${s.id}`,
        category: 'palos',
        difficultyWeight: cnt === 0 ? 1.5 : 2,
        text:
          cnt === 0
            ? `No hay ninguna carta de ${s.name} (${s.symbol}) entre las ocultas.`
            : `Hay exactamente ${cnt} ${pluralizeCarta(cnt)} de ${s.name} (${s.symbol}) entre las ocultas.`,
        test: (combo) => {
          let c = 0;
          for (const idx of combo) if (deck[idx].suit === s.id) c++;
          return c === cnt;
        }
      });
    }

    clues.push({
      id: 'distinct_suits',
      category: 'palos',
      difficultyWeight: 2,
      text: `Las 4 cartas ocultas tienen exactamente ${st.distinctSuits} ${st.distinctSuits === 1 ? 'palo distinto' : 'palos distintos'}.`,
      test: (combo) => {
        const seen = new Set();
        for (const idx of combo) seen.add(deck[idx].suit);
        return seen.size === st.distinctSuits;
      }
    });

    if (boardStats.topSuit) {
      const ts = SUIT_MAP[boardStats.topSuit];
      const cnt = st.suitCounts[boardStats.topSuit];
      clues.push({
        id: 'board_top_suit',
        category: 'palos',
        priority: true,
        difficultyWeight: 2,
        text: `Del palo más abundante de la mesa (${ts.name} ${ts.symbol}), hay exactamente ${cnt} ${pluralizeCarta(cnt)} entre las ocultas.`,
        test: (combo) => {
          let c = 0;
          for (const idx of combo) if (deck[idx].suit === boardStats.topSuit) c++;
          return c === cnt;
        }
      });
    }

    // --- 3. COLORES ---
    if (st.modeColor) {
      const mc = COLOR_MAP[st.modeColor];
      clues.push({
        id: 'mode_color',
        category: 'colores',
        priority: true,
        difficultyWeight: 2,
        text: `El color más repetido entre las 4 ocultas es el ${mc.name}.`,
        test: (combo) => {
          const cc = { rojo: 0, azul: 0, verde: 0, dorado: 0 };
          for (const idx of combo) cc[deck[idx].color]++;
          return getUniqueMode(cc) === st.modeColor;
        }
      });
    }

    for (const col of COLORS) {
      const cnt = st.colorCounts[col.id];
      clues.push({
        id: `color_count_${col.id}`,
        category: 'colores',
        difficultyWeight: cnt === 0 ? 1.5 : 2,
        text:
          cnt === 0
            ? `Ninguna de las 4 cartas ocultas es de color ${col.name}.`
            : `Hay exactamente ${cnt} ${pluralizeCarta(cnt)} de color ${col.name} entre las ocultas.`,
        test: (combo) => {
          let c = 0;
          for (const idx of combo) if (deck[idx].color === col.id) c++;
          return c === cnt;
        }
      });
    }

    clues.push({
      id: 'distinct_colors',
      category: 'colores',
      difficultyWeight: 2,
      text: `Entre las 4 cartas ocultas hay exactamente ${st.distinctColors} ${st.distinctColors === 1 ? 'color distinto' : 'colores distintos'}.`,
      test: (combo) => {
        const seen = new Set();
        for (const idx of combo) seen.add(deck[idx].color);
        return seen.size === st.distinctColors;
      }
    });

    if (boardStats.topColor) {
      const tc = COLOR_MAP[boardStats.topColor];
      const cnt = st.colorCounts[boardStats.topColor];
      clues.push({
        id: 'board_top_color',
        category: 'colores',
        priority: true,
        difficultyWeight: 2,
        text: `Del color más abundante de la mesa (${tc.name}), hay exactamente ${cnt} ${pluralizeCarta(cnt)} entre las ocultas.`,
        test: (combo) => {
          let c = 0;
          for (const idx of combo) if (deck[idx].color === boardStats.topColor) c++;
          return c === cnt;
        }
      });
    }

    // --- 4. ARITMÉTICA Y PROPIEDADES ---
    clues.push({
      id: 'sum_exact',
      category: 'aritmetica',
      difficultyWeight: 1.2,
      text: `La suma de los 4 números ocultos es exactamente ${st.sum}.`,
      test: (combo) =>
        deck[combo[0]].num + deck[combo[1]].num + deck[combo[2]].num + deck[combo[3]].num === st.sum
    });

    clues.push({
      id: 'minmax_sum',
      category: 'aritmetica',
      difficultyWeight: 2,
      text: `La carta menor y la carta mayor suman ${st.min.num + st.max.num}.`,
      test: (combo) => deck[combo[0]].num + deck[combo[3]].num === st.min.num + st.max.num
    });

    clues.push({
      id: 'parity_count',
      category: 'aritmetica',
      difficultyWeight: 1.8,
      text: `Entre las 4 ocultas hay ${st.evenCount} ${st.evenCount === 1 ? 'número par' : 'números pares'} y ${4 - st.evenCount} ${4 - st.evenCount === 1 ? 'impar' : 'impares'}.`,
      test: (combo) => {
        let ev = 0;
        for (const idx of combo) if (deck[idx].num % 2 === 0) ev++;
        return ev === st.evenCount;
      }
    });

    clues.push({
      id: 'mult3_count',
      category: 'aritmetica',
      difficultyWeight: 2,
      text:
        st.mult3Count === 0
          ? `Ninguna de las 4 cartas ocultas es múltiplo de 3.`
          : `Hay exactamente ${st.mult3Count} ${st.mult3Count === 1 ? 'múltiplo' : 'múltiplos'} de 3 entre las ocultas.`,
      test: (combo) => {
        let m = 0;
        for (const idx of combo) if (deck[idx].num % 3 === 0) m++;
        return m === st.mult3Count;
      }
    });

    clues.push({
      id: 'prime_count',
      category: 'aritmetica',
      difficultyWeight: 2,
      text:
        st.primeCount === 0
          ? `No hay ningún número primo entre las 4 ocultas.`
          : `Hay exactamente ${st.primeCount} ${st.primeCount === 1 ? 'número primo' : 'números primos'} entre las ocultas.`,
      test: (combo) => {
        let p = 0;
        for (const idx of combo) if (PRIMES.has(deck[idx].num)) p++;
        return p === st.primeCount;
      }
    });

    // --- 5. DISTRIBUCIÓN / COMBINACIÓN ---
    clues.push({
      id: 'low_high_split',
      category: 'distribucion',
      difficultyWeight: 1.8,
      text: `Hay ${st.lowCount} ${pluralizeCarta(st.lowCount)} entre el 1 y el 12, y ${4 - st.lowCount} entre el 13 y el 24.`,
      test: (combo) => {
        let l = 0;
        for (const idx of combo) if (deck[idx].num <= 12) l++;
        return l === st.lowCount;
      }
    });

    clues.push({
      id: 'consecutive',
      category: 'distribucion',
      difficultyWeight: 2,
      text: st.hasConsecutive
        ? `Al menos dos de las cartas ocultas tienen números consecutivos.`
        : `No hay ningún par de números consecutivos entre las ocultas.`,
      test: (combo) => {
        let has = false;
        for (let i = 1; i < 4; i++) {
          if (deck[combo[i]].num === deck[combo[i - 1]].num + 1) {
            has = true;
            break;
          }
        }
        return has === st.hasConsecutive;
      }
    });

    // Pista de intersección Palo + Color para combinaciones presentes en las ocultas
    const secretPairs = {};
    for (const c of secretCards) {
      const k = `${c.suit}:${c.color}`;
      secretPairs[k] = (secretPairs[k] || 0) + 1;
    }
    for (const [k, cnt] of Object.entries(secretPairs)) {
      if ((boardStats.pairCounts[k] || 0) >= 2) {
        const [sId, cId] = k.split(':');
        clues.push({
          id: `pair_${sId}_${cId}`,
          category: 'distribucion',
          difficultyWeight: 2.1,
          text: `Hay exactamente ${cnt} ${pluralizeCarta(cnt)} de ${SUIT_MAP[sId].name} (${SUIT_MAP[sId].symbol}) de color ${COLOR_MAP[cId].name} entre las ocultas.`,
          test: (combo) => {
            let p = 0;
            for (const idx of combo) {
              if (deck[idx].suit === sId && deck[idx].color === cId) p++;
            }
            return p === cnt;
          }
        });
      }
    }

    // Posición de la segunda o tercera carta (útil como desempate si hace falta)
    clues.push({
      id: 'second_exact',
      category: 'extremos',
      difficultyWeight: 0.7,
      fallbackOnly: true,
      text: `La segunda carta más pequeña de las ocultas es el ${secretCards[1].num}.`,
      test: (combo) => deck[combo[1]].num === secretCards[1].num
    });

    clues.push({
      id: 'third_exact',
      category: 'extremos',
      difficultyWeight: 0.7,
      fallbackOnly: true,
      text: `La tercera carta más pequeña de las ocultas es el ${secretCards[2].num}.`,
      test: (combo) => deck[combo[2]].num === secretCards[2].num
    });

    return clues;
  }

  /**
   * Selecciona un conjunto diverso de pistas que garantizan una ÚNICA solución.
   */
  function selectUniqueClues(deck, secretIndices, boardStats, difficulty = 'normal') {
    const allClues = buildCandidateClues(deck, secretIndices, boardStats);
    const chosen = [];
    const usedCategories = new Set();
    let remaining = ALL_COMBOS.slice();

    // En modo difícil penalizamos pistas directas de valor exacto al inicio
    const pool = shuffle(allClues);

    let safety = 0;
    while (remaining.length > 1 && safety < 25) {
      safety++;
      let bestClue = null;
      let bestScore = -Infinity;
      let bestNext = null;

      for (const clue of pool) {
        if (chosen.some((c) => c.id === clue.id)) continue;
        // Evitar fallbacks salvo que no quede otra opción
        if (clue.fallbackOnly && remaining.length > 6) continue;

        const next = remaining.filter(clue.test);
        const eliminated = remaining.length - next.length;
        if (eliminated === 0) continue; // No aporta información nueva

        // Puntuación equilibrada: información + diversidad + prioridad temática
        const infoRatio = eliminated / remaining.length;
        let score = infoRatio * 10;

        if (!usedCategories.has(clue.category)) score += 3.5;
        if (clue.priority) score += 2.0;

        if (difficulty === 'dificil') {
          score += clue.difficultyWeight * 1.4;
          // Evitar resolver demasiado rápido con pistas exactas
          if (next.length === 1 && chosen.length < 4) score -= 2.5;
        } else if (difficulty === 'facil') {
          if (clue.id === 'min_exact' || clue.id === 'max_exact' || clue.id === 'sum_exact') {
            score += 1.5;
          }
        }

        // Pequeño ruido para variar el estilo de pistas entre partidas
        score += Math.random() * 0.8;

        if (score > bestScore) {
          bestScore = score;
          bestClue = clue;
          bestNext = next;
        }
      }

      if (!bestClue) {
        // Usar cualquier fallback restante si es necesario
        const fb = pool.find(
          (c) => !chosen.some((ch) => ch.id === c.id) && remaining.filter(c.test).length < remaining.length
        );
        if (!fb) break;
        bestClue = fb;
        bestNext = remaining.filter(fb.test);
      }

      chosen.push(bestClue);
      usedCategories.add(bestClue.category);
      remaining = bestNext;
    }

    // Poda de redundancia: eliminar pistas que no sean necesarias para mantener solución única
    // (En modo fácil dejamos hasta 1 pista extra de confirmación si hay >= 5)
    const minKeep = difficulty === 'facil' ? 5 : 4;
    for (let i = chosen.length - 1; i >= 0; i--) {
      if (chosen.length <= minKeep) break;
      const candidateSet = chosen.filter((_, idx) => idx !== i);
      const sols = countSolutions(candidateSet);
      if (sols === 1) {
        chosen.splice(i, 1);
      }
    }

    // Pistas extra disponibles para el botón "Pedir pista"
    const extraHints = pool.filter(
      (c) => !chosen.some((ch) => ch.id === c.id) && !c.fallbackOnly
    );

    return {
      clues: chosen,
      extraHints,
      remainingCount: remaining.length
    };
  }

  function countSolutions(clues) {
    let matches = 0;
    for (let i = 0; i < ALL_COMBOS.length; i++) {
      const combo = ALL_COMBOS[i];
      let ok = true;
      for (let j = 0; j < clues.length; j++) {
        if (!clues[j].test(combo)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        matches++;
        if (matches > 1) return matches;
      }
    }
    return matches;
  }

  function getMatchingCombos(clues) {
    return ALL_COMBOS.filter((combo) => clues.every((c) => c.test(combo)));
  }

  /**
   * Crea una nueva partida completa.
   */
  function createGame(difficulty = 'normal') {
    const deck = generateDeck();
    const boardStats = getBoardStats(deck);

    // Elegir 4 cartas secretas aleatorias (ordenadas de menor a mayor índice)
    const allIndices = Array.from({ length: 24 }, (_, i) => i);
    const secretIndices = shuffle(allIndices)
      .slice(0, 4)
      .sort((a, b) => a - b);

    const { clues, extraHints, remainingCount } = selectUniqueClues(
      deck,
      secretIndices,
      boardStats,
      difficulty
    );

    return {
      difficulty,
      deck,
      boardStats,
      secretIndices,
      clues,
      extraHints,
      uniqueVerified: remainingCount === 1
    };
  }

  const api = {
    SUITS,
    COLORS,
    SUIT_MAP,
    COLOR_MAP,
    ALL_COMBOS,
    createGame,
    countSolutions,
    getMatchingCombos
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.GameEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
