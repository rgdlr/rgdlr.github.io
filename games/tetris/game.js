export const COLS = 10;
export const ROWS = 20;

const BEST_KEY = "game-tetris-best-v1";

export const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"];

export const PIECE_SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const LINE_SCORES = [0, 100, 300, 500, 800];
const WALL_KICKS = [0, -1, 1, -2, 2];

export function createEmptyBoard() {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ""),
  );
}

export function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function createBag() {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function drawFromBag(bag) {
  const working = bag.length > 0 ? [...bag] : createBag();
  const type = working.pop();
  return { type, bag: working.length > 0 ? working : createBag() };
}

export function spawnPiece(type) {
  const matrix = PIECE_SHAPES[type].map((row) => [...row]);
  const col = Math.floor((COLS - matrix[0].length) / 2);
  return { type, matrix, row: 0, col };
}

export function rotateMatrixClockwise(matrix) {
  const size = matrix.length;
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => matrix[size - 1 - c][r]),
  );
}

export function hasCollision(board, matrix, offsetRow, offsetCol) {
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (!matrix[r][c]) continue;
      const targetRow = offsetRow + r;
      const targetCol = offsetCol + c;
      if (targetCol < 0 || targetCol >= COLS || targetRow >= ROWS) {
        return true;
      }
      if (targetRow >= 0 && board[targetRow][targetCol]) {
        return true;
      }
    }
  }
  return false;
}

export function getDropIntervalMs(level) {
  return Math.max(95, 760 - (level - 1) * 65);
}

export function getGhostRow(board, piece) {
  if (!piece) return 0;
  let ghostRow = piece.row;
  while (!hasCollision(board, piece.matrix, ghostRow + 1, piece.col)) {
    ghostRow += 1;
  }
  return ghostRow;
}

export function createInitialState(bestScore = 0) {
  const first = drawFromBag(createBag());
  const second = drawFromBag(first.bag);
  return {
    board: createEmptyBoard(),
    piece: spawnPiece(first.type),
    nextType: second.type,
    bag: second.bag,
    score: 0,
    bestScore,
    lines: 0,
    level: 1,
    paused: false,
    gameOver: false,
  };
}

export function movePiece(state, dRow, dCol) {
  if (state.gameOver || state.paused || !state.piece) {
    return { state, moved: false };
  }
  const { piece } = state;
  if (hasCollision(state.board, piece.matrix, piece.row + dRow, piece.col + dCol)) {
    return { state, moved: false };
  }
  return {
    state: {
      ...state,
      piece: { ...piece, row: piece.row + dRow, col: piece.col + dCol },
    },
    moved: true,
  };
}

export function rotatePiece(state) {
  if (state.gameOver || state.paused || !state.piece) {
    return { state, rotated: false };
  }
  const { piece } = state;
  if (piece.type === "O") {
    return { state, rotated: false };
  }
  const rotated = rotateMatrixClockwise(piece.matrix);
  for (const kick of WALL_KICKS) {
    if (!hasCollision(state.board, rotated, piece.row, piece.col + kick)) {
      return {
        state: {
          ...state,
          piece: { ...piece, matrix: rotated, col: piece.col + kick },
        },
        rotated: true,
      };
    }
  }
  return { state, rotated: false };
}

function clearFullLines(board) {
  const remaining = board.filter((row) => row.some((cell) => !cell));
  const cleared = ROWS - remaining.length;
  const fresh = Array.from({ length: cleared }, () =>
    Array.from({ length: COLS }, () => ""),
  );
  return { board: [...fresh, ...remaining], cleared };
}

export function lockPiece(state, bonusPoints = 0) {
  if (!state.piece) {
    return { state, cleared: 0 };
  }
  const nextBoard = cloneBoard(state.board);
  const { matrix, row, col, type } = state.piece;
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (!matrix[r][c]) continue;
      const br = row + r;
      const bc = col + c;
      if (br >= 0 && br < ROWS && bc >= 0 && bc < COLS) {
        nextBoard[br][bc] = type;
      }
    }
  }

  const { board: clearedBoard, cleared } = clearFullLines(nextBoard);
  const nextLines = state.lines + cleared;
  const nextLevel = 1 + Math.floor(nextLines / 10);
  const lineBonus = (LINE_SCORES[cleared] ?? 0) * state.level;
  const nextScore = state.score + lineBonus + bonusPoints;
  const nextBest = Math.max(state.bestScore, nextScore);

  const upcoming = drawFromBag(state.bag);
  const nextPiece = spawnPiece(state.nextType);
  const gameOver = hasCollision(
    clearedBoard,
    nextPiece.matrix,
    nextPiece.row,
    nextPiece.col,
  );

  return {
    state: {
      board: clearedBoard,
      piece: gameOver ? null : nextPiece,
      nextType: upcoming.type,
      bag: upcoming.bag,
      score: nextScore,
      bestScore: nextBest,
      lines: nextLines,
      level: nextLevel,
      paused: false,
      gameOver,
    },
    cleared,
  };
}

export function stepGravity(state) {
  if (state.gameOver || state.paused || !state.piece) {
    return { state, locked: false, cleared: 0 };
  }
  const moved = movePiece(state, 1, 0);
  if (moved.moved) {
    return { state: moved.state, locked: false, cleared: 0 };
  }
  const locked = lockPiece(state, 0);
  return { state: locked.state, locked: true, cleared: locked.cleared };
}

export function hardDrop(state) {
  if (state.gameOver || state.paused || !state.piece) {
    return { state, droppedRows: 0, cleared: 0 };
  }
  const ghostRow = getGhostRow(state.board, state.piece);
  const droppedRows = ghostRow - state.piece.row;
  const droppedState = {
    ...state,
    piece: { ...state.piece, row: ghostRow },
  };
  const locked = lockPiece(droppedState, droppedRows * 2);
  return { state: locked.state, droppedRows, cleared: locked.cleared };
}

export function togglePause(state) {
  if (state.gameOver) return state;
  return { ...state, paused: !state.paused };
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
