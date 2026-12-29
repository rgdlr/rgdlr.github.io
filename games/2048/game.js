export const BOARD_SIZE = 4;
export const WIN_VALUE = 2048;

const STORAGE_KEY = "game-2048-state-v1";
const BEST_KEY = "game-2048-best-v1";
const MAX_UNDO = 20;

const DIRECTIONS = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

let nextTileId = 1;

function allocateId() {
  const id = nextTileId;
  nextTileId += 1;
  return id;
}

export function createEmptyGrid() {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null),
  );
}

export function cloneGrid(grid) {
  return grid.map((row) =>
    row.map((tile) => (tile ? { id: tile.id, value: tile.value } : null)),
  );
}

export function getEmptyCells(grid) {
  const cells = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (!grid[row][col]) {
        cells.push({ row, col });
      }
    }
  }
  return cells;
}

export function spawnRandomTile(grid) {
  const empty = getEmptyCells(grid);
  if (empty.length === 0) {
    return null;
  }
  const { row, col } = empty[Math.floor(Math.random() * empty.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  const tile = { id: allocateId(), value, row, col, isNew: true };
  grid[row][col] = tile;
  return tile;
}

export function createInitialState(bestScore = 0) {
  const grid = createEmptyGrid();
  spawnRandomTile(grid);
  spawnRandomTile(grid);
  return {
    grid,
    score: 0,
    bestScore,
    won: false,
    keepPlaying: false,
    gameOver: false,
    history: [],
  };
}

function buildTraversals(vector) {
  const rows = [0, 1, 2, 3];
  const cols = [0, 1, 2, 3];
  if (vector.row === 1) rows.reverse();
  if (vector.col === 1) cols.reverse();
  return { rows, cols };
}

function inBounds(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function findDestination(grid, row, col, vector) {
  let prevRow = row;
  let prevCol = col;
  let nextRow = row + vector.row;
  let nextCol = col + vector.col;

  while (inBounds(nextRow, nextCol) && !grid[nextRow][nextCol]) {
    prevRow = nextRow;
    prevCol = nextCol;
    nextRow += vector.row;
    nextCol += vector.col;
  }

  return {
    farthest: { row: prevRow, col: prevCol },
    next: inBounds(nextRow, nextCol) ? { row: nextRow, col: nextCol } : null,
  };
}

export function hasAvailableMoves(grid) {
  if (getEmptyCells(grid).length > 0) {
    return true;
  }
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const tile = grid[row][col];
      if (!tile) continue;
      if (col + 1 < BOARD_SIZE && grid[row][col + 1]?.value === tile.value) {
        return true;
      }
      if (row + 1 < BOARD_SIZE && grid[row + 1][col]?.value === tile.value) {
        return true;
      }
    }
  }
  return false;
}

export function applyMove(state, direction) {
  const vector = DIRECTIONS[direction];
  if (!vector || state.gameOver) {
    return { state, moved: false, scoreDelta: 0, departing: [] };
  }

  const snapshot = {
    grid: cloneGrid(state.grid),
    score: state.score,
    won: state.won,
    keepPlaying: state.keepPlaying,
  };

  const nextGrid = state.grid.map((row) =>
    row.map((tile) =>
      tile
        ? { id: tile.id, value: tile.value, merged: false }
        : null,
    ),
  );

  const { rows, cols } = buildTraversals(vector);
  const departing = [];
  let moved = false;
  let scoreDelta = 0;
  let reachedWin = state.won;

  for (const row of rows) {
    for (const col of cols) {
      const tile = nextGrid[row][col];
      if (!tile) continue;

      const { farthest, next } = findDestination(nextGrid, row, col, vector);
      const target = next ? nextGrid[next.row][next.col] : null;

      if (target && target.value === tile.value && !target.merged) {
        const mergedValue = tile.value * 2;
        const mergedTile = {
          id: allocateId(),
          value: mergedValue,
          row: next.row,
          col: next.col,
          merged: true,
          isMerged: true,
        };

        departing.push(
          { id: tile.id, value: tile.value, row: next.row, col: next.col },
          { id: target.id, value: target.value, row: next.row, col: next.col },
        );

        nextGrid[row][col] = null;
        nextGrid[next.row][next.col] = mergedTile;
        scoreDelta += mergedValue;
        if (mergedValue >= WIN_VALUE) {
          reachedWin = true;
        }
        moved = true;
      } else if (farthest.row !== row || farthest.col !== col) {
        nextGrid[row][col] = null;
        nextGrid[farthest.row][farthest.col] = {
          ...tile,
          row: farthest.row,
          col: farthest.col,
        };
        moved = true;
      }
    }
  }

  if (!moved) {
    return { state, moved: false, scoreDelta: 0, departing: [] };
  }

  const normalizedGrid = nextGrid.map((row, r) =>
    row.map((tile, c) =>
      tile
        ? {
            id: tile.id,
            value: tile.value,
            row: r,
            col: c,
            isMerged: Boolean(tile.isMerged),
          }
        : null,
    ),
  );

  spawnRandomTile(normalizedGrid);

  const nextScore = state.score + scoreDelta;
  const nextBest = Math.max(state.bestScore, nextScore);
  const nextHistory = [...state.history, snapshot].slice(-MAX_UNDO);
  const nextGameOver = !hasAvailableMoves(normalizedGrid);

  return {
    state: {
      grid: normalizedGrid,
      score: nextScore,
      bestScore: nextBest,
      won: reachedWin,
      keepPlaying: state.keepPlaying,
      gameOver: nextGameOver,
      history: nextHistory,
    },
    moved: true,
    scoreDelta,
    departing,
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  const nextGrid = previous.grid.map((row, r) =>
    row.map((tile, c) =>
      tile ? { id: tile.id, value: tile.value, row: r, col: c } : null,
    ),
  );
  return {
    grid: nextGrid,
    score: previous.score,
    bestScore: state.bestScore,
    won: previous.won,
    keepPlaying: previous.keepPlaying,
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

export function saveGameState(state) {
  try {
    window.localStorage.setItem(BEST_KEY, String(state.bestScore));
    const payload = {
      grid: state.grid.map((row) => row.map((tile) => (tile ? tile.value : 0))),
      score: state.score,
      won: state.won,
      keepPlaying: state.keepPlaying,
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
    if (
      !Array.isArray(parsed.grid) ||
      parsed.grid.length !== BOARD_SIZE ||
      !parsed.grid.every(
        (row) =>
          Array.isArray(row) &&
          row.length === BOARD_SIZE &&
          row.every((cell) => Number.isInteger(cell) && cell >= 0),
      )
    ) {
      return createInitialState(bestScore);
    }

    let tileCount = 0;
    const grid = parsed.grid.map((row, r) =>
      row.map((value, c) => {
        if (value === 0) return null;
        tileCount += 1;
        return { id: allocateId(), value, row: r, col: c };
      }),
    );

    if (tileCount === 0) {
      return createInitialState(bestScore);
    }

    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;

    return {
      grid,
      score,
      bestScore: Math.max(bestScore, score),
      won: Boolean(parsed.won),
      keepPlaying: Boolean(parsed.keepPlaying),
      gameOver: Boolean(parsed.gameOver) || !hasAvailableMoves(grid),
      history: [],
    };
  } catch {
    return createInitialState(bestScore);
  }
}
