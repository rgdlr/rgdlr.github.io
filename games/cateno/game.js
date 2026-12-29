export const BOARD_SIZE = 4;

const STORAGE_KEY = "game-cateno-state-v1";
const BEST_KEY = "game-cateno-best-v1";
const MAX_UNDO = 25;

const ORTHOGONAL = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

const SEQUENCE_CONFIGS = [
  { pool: [1, 2], startTiles: 5 },
  { pool: [1, 2, 3], startTiles: 6 },
  { pool: [1, 2, 3, 5], startTiles: 7 },
  { pool: [1, 2, 3, 5, 8], startTiles: 8 },
];

export function getSequenceConfig(sequence) {
  const index = Math.min(Math.max(sequence - 1, 0), SEQUENCE_CONFIGS.length - 1);
  return SEQUENCE_CONFIGS[index];
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function createEmptyGrid() {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => 0),
  );
}

export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

export function countTiles(grid) {
  let count = 0;
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (grid[row][col] > 0) count += 1;
    }
  }
  return count;
}

export function hasEmptyCell(grid) {
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (grid[row][col] === 0) return true;
    }
  }
  return false;
}

function inBounds(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function drawTileValue(sequence) {
  const { pool } = getSequenceConfig(sequence);
  const weights = pool.map((_, i) => Math.max(1, pool.length - i));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let pick = Math.random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    pick -= weights[i];
    if (pick <= 0) return pool[i];
  }
  return randomFrom(pool);
}

function seedGrid(sequence) {
  const grid = createEmptyGrid();
  const { startTiles } = getSequenceConfig(sequence);
  const positions = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      positions.push({ row, col });
    }
  }

  for (let i = positions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  for (let i = 0; i < startTiles; i += 1) {
    const { row, col } = positions[i];
    grid[row][col] = drawTileValue(sequence);
  }
  return grid;
}

export function createSequenceState(sequence = 1, score = 0, bestScore = 0) {
  const grid = seedGrid(sequence);
  return {
    grid,
    sequence,
    score,
    bestScore: Math.max(bestScore, score),
    currentValue: drawTileValue(sequence),
    nextValue: drawTileValue(sequence),
    lastChain: 0,
    won: false,
    gameOver: false,
    history: [],
  };
}

export function applyPlacement(state, row, col) {
  if (
    state.won ||
    state.gameOver ||
    !inBounds(row, col) ||
    state.grid[row][col] !== 0
  ) {
    return { state, placed: false, waves: [], clearedCount: 0, scoreDelta: 0 };
  }

  const snapshot = {
    grid: cloneGrid(state.grid),
    score: state.score,
    currentValue: state.currentValue,
    nextValue: state.nextValue,
    lastChain: state.lastChain,
  };

  const working = cloneGrid(state.grid);
  working[row][col] = state.currentValue;

  const waves = [];
  let sources = [{ row, col }];
  let clearedCount = 0;
  let scoreDelta = 0;
  let waveIndex = 0;

  while (sources.length > 0) {
    waveIndex += 1;
    const reduced = [];
    const popped = [];
    const queuedPop = new Set();

    for (const source of sources) {
      for (const offset of ORTHOGONAL) {
        const nr = source.row + offset.row;
        const nc = source.col + offset.col;
        if (!inBounds(nr, nc) || working[nr][nc] <= 0) continue;

        working[nr][nc] -= 1;
        reduced.push({ row: nr, col: nc, value: working[nr][nc] });

        if (working[nr][nc] === 0) {
          const key = `${nr},${nc}`;
          if (!queuedPop.has(key)) {
            queuedPop.add(key);
            popped.push({ row: nr, col: nc });
          }
        }
      }
    }

    if (reduced.length === 0 && popped.length === 0) {
      break;
    }

    clearedCount += popped.length;
    scoreDelta += popped.length * 10 * waveIndex;

    waves.push({
      grid: cloneGrid(working),
      reduced,
      popped,
      waveNumber: waveIndex,
    });

    sources = popped;
  }

  const remaining = countTiles(working);
  const won = remaining === 0;
  const gameOver = !won && !hasEmptyCell(working);
  const nextScore = state.score + scoreDelta;
  const nextBest = Math.max(state.bestScore, nextScore);
  const nextHistory = [...state.history, snapshot].slice(-MAX_UNDO);

  return {
    state: {
      grid: working,
      sequence: state.sequence,
      score: nextScore,
      bestScore: nextBest,
      currentValue: state.nextValue,
      nextValue: drawTileValue(state.sequence),
      lastChain: clearedCount,
      won,
      gameOver,
      history: nextHistory,
    },
    placed: true,
    waves,
    clearedCount,
    scoreDelta,
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  return {
    grid: cloneGrid(previous.grid),
    sequence: state.sequence,
    score: previous.score,
    bestScore: state.bestScore,
    currentValue: previous.currentValue,
    nextValue: previous.nextValue,
    lastChain: previous.lastChain,
    won: false,
    gameOver: false,
    history: state.history.slice(0, -1),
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
      grid: state.grid,
      sequence: state.sequence,
      score: state.score,
      currentValue: state.currentValue,
      nextValue: state.nextValue,
      lastChain: state.lastChain,
      won: state.won,
      gameOver: state.gameOver,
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
    if (!raw) {
      return createSequenceState(1, 0, bestScore);
    }
    const parsed = JSON.parse(raw);
    const validGrid =
      Array.isArray(parsed.grid) &&
      parsed.grid.length === BOARD_SIZE &&
      parsed.grid.every(
        (row) =>
          Array.isArray(row) &&
          row.length === BOARD_SIZE &&
          row.every((cell) => Number.isInteger(cell) && cell >= 0),
      );
    if (!validGrid) {
      return createSequenceState(1, 0, bestScore);
    }
    const sequence =
      Number.isInteger(parsed.sequence) && parsed.sequence >= 1
        ? parsed.sequence
        : 1;
    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;
    const currentValue =
      Number.isInteger(parsed.currentValue) && parsed.currentValue >= 1
        ? parsed.currentValue
        : drawTileValue(sequence);
    const nextValue =
      Number.isInteger(parsed.nextValue) && parsed.nextValue >= 1
        ? parsed.nextValue
        : drawTileValue(sequence);
    return {
      grid: parsed.grid,
      sequence,
      score,
      bestScore: Math.max(bestScore, score),
      currentValue,
      nextValue,
      lastChain: Number.isInteger(parsed.lastChain) ? parsed.lastChain : 0,
      won: Boolean(parsed.won),
      gameOver: Boolean(parsed.gameOver),
      history: [],
    };
  } catch {
    return createSequenceState(1, 0, bestScore);
  }
}
