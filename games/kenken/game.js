const STORAGE_KEY = "game-kenken-state-v1";
const BEST_KEY = "game-kenken-best-v1";
const MAX_UNDO = 60;

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getLevelConfig(level) {
  if (level <= 2) return { size: 3, difficulty: "Fácil" };
  if (level <= 5) return { size: 4, difficulty: "Normal" };
  return { size: 5, difficulty: "Difícil" };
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

function buildCageMeta(cells, solution) {
  const values = cells.map((c) => solution[c.row][c.col]);
  if (cells.length === 1) {
    return { target: values[0], op: "", label: String(values[0]) };
  }

  if (cells.length === 2) {
    const a = Math.max(values[0], values[1]);
    const b = Math.min(values[0], values[1]);
    const options = [];
    if (a % b === 0) options.push({ target: a / b, op: "÷", label: `${a / b}÷` });
    options.push({ target: a - b, op: "−", label: `${a - b}−` });
    options.push({ target: a + b, op: "+", label: `${a + b}+` });
    options.push({ target: a * b, op: "×", label: `${a * b}×` });
    return options[Math.floor(Math.random() * options.length)];
  }

  const useMultiply = Math.random() < 0.45;
  if (useMultiply) {
    const prod = values.reduce((acc, v) => acc * v, 1);
    return { target: prod, op: "×", label: `${prod}×` };
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  return { target: sum, op: "+", label: `${sum}+` };
}

export function generateCages(solution) {
  const size = solution.length;
  const assigned = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => -1),
  );
  const cages = [];

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (assigned[r][c] !== -1) continue;
      const cageId = cages.length;
      const maxLen = Math.random() < 0.16 ? 1 : Math.random() < 0.65 ? 2 : 3;
      const cells = [{ row: r, col: c }];
      assigned[r][c] = cageId;

      while (cells.length < maxLen) {
        const candidates = [];
        for (const cell of cells) {
          for (const [dr, dc] of DIRS) {
            const nr = cell.row + dr;
            const nc = cell.col + dc;
            if (
              nr >= 0 &&
              nr < size &&
              nc >= 0 &&
              nc < size &&
              assigned[nr][nc] === -1
            ) {
              candidates.push({ row: nr, col: nc });
            }
          }
        }
        if (candidates.length === 0) break;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        assigned[pick.row][pick.col] = cageId;
        cells.push(pick);
      }

      cells.sort((a, b) => a.row - b.row || a.col - b.col);
      const meta = buildCageMeta(cells, solution);
      cages.push({
        id: cageId,
        cells,
        ...meta,
      });
    }
  }

  return { cages, cageMap: assigned };
}

export function createEmptyGrid(size) {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0),
  );
}

export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

export function isCageSatisfied(cage, grid) {
  const values = cage.cells.map((c) => grid[c.row][c.col]);
  if (values.some((v) => v === 0)) return null;
  if (cage.cells.length === 1) return values[0] === cage.target;
  if (cage.op === "+") {
    return values.reduce((acc, v) => acc + v, 0) === cage.target;
  }
  if (cage.op === "×") {
    return values.reduce((acc, v) => acc * v, 1) === cage.target;
  }
  if (cage.op === "−" && values.length === 2) {
    return Math.abs(values[0] - values[1]) === cage.target;
  }
  if (cage.op === "÷" && values.length === 2) {
    const a = Math.max(values[0], values[1]);
    const b = Math.min(values[0], values[1]);
    return b > 0 && a / b === cage.target;
  }
  return false;
}

export function getConflicts(state) {
  const { size, grid, cages } = state;
  const conflicts = new Set();

  for (let r = 0; r < size; r += 1) {
    const seen = new Map();
    for (let c = 0; c < size; c += 1) {
      const v = grid[r][c];
      if (!v) continue;
      if (seen.has(v)) {
        conflicts.add(`${r},${c}`);
        conflicts.add(`${r},${seen.get(v)}`);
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
        conflicts.add(`${r},${c}`);
        conflicts.add(`${seen.get(v)},${c}`);
      } else {
        seen.set(v, r);
      }
    }
  }

  for (const cage of cages) {
    const ok = isCageSatisfied(cage, grid);
    if (ok === false) {
      for (const cell of cage.cells) {
        conflicts.add(`${cell.row},${cell.col}`);
      }
    }
  }

  return conflicts;
}

export function checkSolved(state) {
  const { size, grid, cages } = state;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === 0) return false;
    }
  }
  if (getConflicts(state).size > 0) return false;
  return cages.every((cage) => isCageSatisfied(cage, grid) === true);
}

export function createLevelState(level = 1, score = 0, bestScore = 0) {
  const { size, difficulty } = getLevelConfig(level);
  const solution = generateLatinSquare(size);
  const { cages, cageMap } = generateCages(solution);
  const grid = createEmptyGrid(size);

  for (const cage of cages) {
    if (cage.cells.length === 1) {
      const cell = cage.cells[0];
      grid[cell.row][cell.col] = cage.target;
    }
  }

  return {
    level,
    size,
    difficulty,
    solution,
    cages,
    cageMap,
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
  const cage = state.cages[state.cageMap[row][col]];
  if (cage.cells.length === 1) {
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
  const nextScore = won ? state.score + state.size * 40 : state.score;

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
  for (const cage of state.cages) {
    if (cage.cells.length === 1) {
      grid[cage.cells[0].row][cage.cells[0].col] = cage.target;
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
      cages: state.cages,
      cageMap: state.cageMap,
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
      !Array.isArray(parsed.cages) ||
      !Array.isArray(parsed.cageMap) ||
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
      cages: parsed.cages,
      cageMap: parsed.cageMap,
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
