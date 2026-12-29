const STORAGE_KEY = "game-futoshiki-state-v1";
const BEST_KEY = "game-futoshiki-best-v1";
const MAX_UNDO = 60;

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getLevelConfig(level) {
  if (level <= 2) return { size: 4, difficulty: "Fácil", clues: 4, inequalities: 6 };
  if (level <= 5) return { size: 5, difficulty: "Normal", clues: 6, inequalities: 9 };
  return { size: 6, difficulty: "Difícil", clues: 8, inequalities: 12 };
}

export function generateLatinSquare(size) {
  const base = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => ((r + c) % size) + 1),
  );
  const rowOrder = shuffle(Array.from({ length: size }, (_, i) => i));
  const colOrder = shuffle(Array.from({ length: size }, (_, i) => i));
  const symMap = shuffle(Array.from({ length: size }, (_, i) => i + 1));

  return rowOrder.map((r) => colOrder.map((c) => symMap[base[r][c] - 1]));
}

export function createEmptyGrid(size) {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0),
  );
}

export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

function generateInequalities(solution, count) {
  const size = solution.length;
  const pairs = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (c + 1 < size) {
        pairs.push({
          type: "h",
          r1: r,
          c1: c,
          r2: r,
          c2: c + 1,
          op: solution[r][c] < solution[r][c + 1] ? "<" : ">",
        });
      }
      if (r + 1 < size) {
        pairs.push({
          type: "v",
          r1: r,
          c1: c,
          r2: r + 1,
          c2: c,
          op: solution[r][c] < solution[r + 1][c] ? "^" : "v",
        });
      }
    }
  }
  return shuffle(pairs).slice(0, Math.min(count, pairs.length));
}

export function isInequalitySatisfied(ineq, grid) {
  const a = grid[ineq.r1][ineq.c1];
  const b = grid[ineq.r2][ineq.c2];
  if (a === 0 || b === 0) return null;
  if (ineq.op === "<" || ineq.op === "^") return a < b;
  return a > b;
}

export function getConflicts(state) {
  const { size, grid, inequalities } = state;
  const cells = new Set();
  const brokenInequalities = new Set();

  for (let r = 0; r < size; r += 1) {
    const seen = new Map();
    for (let c = 0; c < size; c += 1) {
      const v = grid[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        cells.add(`${r},${c}`);
        cells.add(`${r},${seen.get(v)}`);
      } else {
        seen.set(v, c);
      }
    }
  }

  for (let c = 0; c < size; c += 1) {
    const seen = new Map();
    for (let r = 0; r < size; r += 1) {
      const v = grid[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        cells.add(`${r},${c}`);
        cells.add(`${seen.get(v)},${c}`);
      } else {
        seen.set(v, r);
      }
    }
  }

  inequalities.forEach((ineq, idx) => {
    const ok = isInequalitySatisfied(ineq, grid);
    if (ok === false) {
      brokenInequalities.add(idx);
      cells.add(`${ineq.r1},${ineq.c1}`);
      cells.add(`${ineq.r2},${ineq.c2}`);
    }
  });

  return { cells, brokenInequalities };
}

export function checkSolved(state) {
  const { size, grid, inequalities } = state;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === 0) return false;
    }
  }
  const { cells, brokenInequalities } = getConflicts(state);
  if (cells.size > 0 || brokenInequalities.size > 0) return false;
  return inequalities.every((ineq) => isInequalitySatisfied(ineq, grid) === true);
}

export function createLevelState(level = 1, score = 0, bestScore = 0) {
  const config = getLevelConfig(level);
  const { size, difficulty, clues, inequalities: ineqCount } = config;
  const solution = generateLatinSquare(size);
  const allCoords = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      allCoords.push([r, c]);
    }
  }

  const fixed = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );
  const grid = createEmptyGrid(size);
  for (const [r, c] of shuffle(allCoords).slice(0, clues)) {
    fixed[r][c] = true;
    grid[r][c] = solution[r][c];
  }

  const inequalities = generateInequalities(solution, ineqCount);

  return {
    level,
    size,
    difficulty,
    solution,
    fixed,
    inequalities,
    grid,
    score,
    bestScore: Math.max(bestScore, score),
    won: false,
    history: [],
  };
}

export function setCellValue(state, row, col, value) {
  if (state.won) return { state, changed: false };
  if (row < 0 || row >= state.size || col < 0 || col >= state.size) {
    return { state, changed: false };
  }
  if (state.fixed[row][col]) {
    return { state, changed: false };
  }
  if (state.grid[row][col] === value) {
    return { state, changed: false };
  }

  const nextGrid = cloneGrid(state.grid);
  nextGrid[row][col] = value;

  const nextBase = {
    ...state,
    grid: nextGrid,
    history: [...state.history, cloneGrid(state.grid)].slice(-MAX_UNDO),
  };

  const won = checkSolved(nextBase);
  const nextScore = won ? state.score + state.size * 35 : state.score;

  return {
    state: {
      ...nextBase,
      won,
      score: nextScore,
      bestScore: Math.max(state.bestScore, nextScore),
    },
    changed: true,
    won,
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    grid: cloneGrid(previous),
    won: false,
    history: state.history.slice(0, -1),
  };
}

export function restartLevelState(state) {
  const grid = createEmptyGrid(state.size);
  for (let r = 0; r < state.size; r += 1) {
    for (let c = 0; c < state.size; c += 1) {
      if (state.fixed[r][c]) {
        grid[r][c] = state.solution[r][c];
      }
    }
  }
  return {
    ...state,
    grid,
    won: false,
    history: [],
  };
}

export function loadBestScore() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const parsed = Number.parseInt(raw ?? "0", 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(bestScore) {
  try {
    window.localStorage.setItem(BEST_KEY, String(bestScore));
  } catch {
    return;
  }
}

export function saveGameState(state) {
  saveBestScore(state.bestScore);
  try {
    const payload = {
      level: state.level,
      size: state.size,
      difficulty: state.difficulty,
      solution: state.solution,
      fixed: state.fixed,
      inequalities: state.inequalities,
      grid: state.grid,
      score: state.score,
      won: state.won,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    return;
  }
}

export function loadGameState() {
  const bestScore = loadBestScore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createLevelState(1, 0, bestScore);
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Number.isInteger(parsed.size) ||
      !Array.isArray(parsed.grid) ||
      !Array.isArray(parsed.fixed) ||
      !Array.isArray(parsed.inequalities) ||
      parsed.grid.length !== parsed.size
    ) {
      return createLevelState(1, 0, bestScore);
    }
    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;
    return {
      level: Number.isInteger(parsed.level) && parsed.level >= 1 ? parsed.level : 1,
      size: parsed.size,
      difficulty: typeof parsed.difficulty === "string" ? parsed.difficulty : "Normal",
      solution: parsed.solution,
      fixed: parsed.fixed,
      inequalities: parsed.inequalities,
      grid: parsed.grid,
      score,
      bestScore: Math.max(bestScore, score),
      won: Boolean(parsed.won),
      history: [],
    };
  } catch {
    return createLevelState(1, 0, bestScore);
  }
}
