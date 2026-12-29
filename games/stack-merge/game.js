export const COLS = 5;
export const ROWS = 6;

const STORAGE_KEY = "game-stack-merge-state-v1";
const BEST_KEY = "game-stack-merge-best-v1";
const MAX_UNDO = 25;

const NEIGHBORS = [
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
  { row: -1, col: 0 },
];

export function createEmptyGrid() {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 0),
  );
}

export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

function inBounds(row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

export function getMaxTile(grid) {
  let max = 2;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (grid[row][col] > max) {
        max = grid[row][col];
      }
    }
  }
  return max;
}

export function getSpawnPool(maxTile) {
  const pool = [2, 4, 8];
  if (maxTile >= 64) pool.push(16);
  if (maxTile >= 256) pool.push(32);
  if (maxTile >= 1024) pool.push(64);
  return pool;
}

function drawValue(maxTile) {
  const pool = getSpawnPool(maxTile);
  const weights = pool.map((_, i) => Math.max(1, pool.length - i + 1));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let pick = Math.random() * total;
  for (let i = 0; i < pool.length; i += 1) {
    pick -= weights[i];
    if (pick <= 0) return pool[i];
  }
  return pool[0];
}

export function findDropRow(grid, col) {
  if (col < 0 || col >= COLS) return -1;
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (grid[row][col] === 0) return row;
  }
  return -1;
}

export function canDropInColumn(grid, col, value) {
  if (col < 0 || col >= COLS) return false;
  if (findDropRow(grid, col) !== -1) return true;
  return grid[0][col] === value;
}

export function hasAnyValidDrop(grid, value) {
  for (let col = 0; col < COLS; col += 1) {
    if (canDropInColumn(grid, col, value)) return true;
  }
  return false;
}

function applyGravity(grid) {
  for (let col = 0; col < COLS; col += 1) {
    let writeRow = ROWS - 1;
    for (let row = ROWS - 1; row >= 0; row -= 1) {
      if (grid[row][col] > 0) {
        if (writeRow !== row) {
          grid[writeRow][col] = grid[row][col];
          grid[row][col] = 0;
        }
        writeRow -= 1;
      }
    }
  }
}

function findMergeAt(grid, row, col) {
  const value = grid[row][col];
  if (value <= 0) return [];
  const matches = [];
  for (const offset of NEIGHBORS) {
    const nr = row + offset.row;
    const nc = col + offset.col;
    if (inBounds(nr, nc) && grid[nr][nc] === value) {
      matches.push({ row: nr, col: nc });
    }
  }
  return matches;
}

function findAnyMergeCandidate(grid, preferred) {
  for (const cell of preferred) {
    if (!inBounds(cell.row, cell.col) || grid[cell.row][cell.col] <= 0) continue;
    const matches = findMergeAt(grid, cell.row, cell.col);
    if (matches.length > 0) {
      return { anchor: cell, matches };
    }
  }
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (grid[row][col] <= 0) continue;
      const matches = findMergeAt(grid, row, col);
      if (matches.length > 0) {
        return { anchor: { row, col }, matches };
      }
    }
  }
  return null;
}

export function createInitialState(bestScore = 0) {
  const grid = createEmptyGrid();
  const maxTile = 2;
  return {
    grid,
    score: 0,
    bestScore,
    maxTile,
    currentValue: drawValue(maxTile),
    nextValue: drawValue(maxTile),
    gameOver: false,
    history: [],
  };
}

export function applyDrop(state, col) {
  if (state.gameOver || !canDropInColumn(state.grid, col, state.currentValue)) {
    return {
      state,
      dropped: false,
      dropRow: -1,
      waves: [],
      scoreDelta: 0,
      mergeCount: 0,
    };
  }

  const snapshot = {
    grid: cloneGrid(state.grid),
    score: state.score,
    maxTile: state.maxTile,
    currentValue: state.currentValue,
    nextValue: state.nextValue,
  };

  const working = cloneGrid(state.grid);
  const value = state.currentValue;
  let dropRow = findDropRow(working, col);
  let scoreDelta = 0;
  let mergeCount = 0;
  let waveIndex = 0;
  const waves = [];

  if (dropRow === -1) {
    dropRow = 0;
    const mergedValue = value * 2;
    working[0][col] = mergedValue;
    scoreDelta += mergedValue;
    mergeCount += 1;
    waveIndex += 1;
    waves.push({
      grid: cloneGrid(working),
      merged: [{ row: 0, col }],
      consumed: [],
      waveNumber: waveIndex,
    });
  } else {
    working[dropRow][col] = value;
  }

  let preferred = [{ row: dropRow, col }];

  while (true) {
    const candidate = findAnyMergeCandidate(working, preferred);
    if (!candidate) break;

    const { anchor, matches } = candidate;
    const baseValue = working[anchor.row][anchor.col];
    const newValue = baseValue * 2 ** matches.length;

    for (const match of matches) {
      working[match.row][match.col] = 0;
    }
    working[anchor.row][anchor.col] = newValue;

    applyGravity(working);

    waveIndex += 1;
    mergeCount += matches.length;
    scoreDelta += newValue * waveIndex;

    let trackedRow = anchor.row;
    while (trackedRow + 1 < ROWS && working[trackedRow + 1][anchor.col] !== 0) {
      if (working[trackedRow][anchor.col] === newValue) break;
      trackedRow += 1;
    }

    preferred = [{ row: trackedRow, col: anchor.col }];

    waves.push({
      grid: cloneGrid(working),
      merged: [{ row: trackedRow, col: anchor.col }],
      consumed: matches,
      waveNumber: waveIndex,
    });
  }

  const nextMaxTile = Math.max(state.maxTile, getMaxTile(working));
  const nextCurrent = state.nextValue;
  const nextUpcoming = drawValue(nextMaxTile);
  const nextScore = state.score + scoreDelta;
  const nextBest = Math.max(state.bestScore, nextScore);
  const gameOver = !hasAnyValidDrop(working, nextCurrent);
  const nextHistory = [...state.history, snapshot].slice(-MAX_UNDO);

  return {
    state: {
      grid: working,
      score: nextScore,
      bestScore: nextBest,
      maxTile: nextMaxTile,
      currentValue: nextCurrent,
      nextValue: nextUpcoming,
      gameOver,
      history: nextHistory,
    },
    dropped: true,
    dropRow,
    waves,
    scoreDelta,
    mergeCount,
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  return {
    grid: cloneGrid(previous.grid),
    score: previous.score,
    bestScore: state.bestScore,
    maxTile: previous.maxTile,
    currentValue: previous.currentValue,
    nextValue: previous.nextValue,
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
      score: state.score,
      maxTile: state.maxTile,
      currentValue: state.currentValue,
      nextValue: state.nextValue,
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
      return createInitialState(bestScore);
    }
    const parsed = JSON.parse(raw);
    const validGrid =
      Array.isArray(parsed.grid) &&
      parsed.grid.length === ROWS &&
      parsed.grid.every(
        (row) =>
          Array.isArray(row) &&
          row.length === COLS &&
          row.every((cell) => Number.isInteger(cell) && cell >= 0),
      );
    if (!validGrid) {
      return createInitialState(bestScore);
    }
    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;
    const maxTile = Math.max(
      getMaxTile(parsed.grid),
      Number.isInteger(parsed.maxTile) && parsed.maxTile >= 2 ? parsed.maxTile : 2,
    );
    const currentValue =
      Number.isInteger(parsed.currentValue) && parsed.currentValue >= 2
        ? parsed.currentValue
        : drawValue(maxTile);
    const nextValue =
      Number.isInteger(parsed.nextValue) && parsed.nextValue >= 2
        ? parsed.nextValue
        : drawValue(maxTile);
    return {
      grid: parsed.grid,
      score,
      bestScore: Math.max(bestScore, score),
      maxTile,
      currentValue,
      nextValue,
      gameOver:
        Boolean(parsed.gameOver) || !hasAnyValidDrop(parsed.grid, currentValue),
      history: [],
    };
  } catch {
    return createInitialState(bestScore);
  }
}
