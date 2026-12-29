const STORAGE_KEY = "game-flow-free-state-v1";
const BEST_KEY = "game-flow-free-best-v1";
const MAX_UNDO = 30;

export const FLOW_COLORS = [
  { id: 1, name: "azul", symbol: "●", color: "#0071e3", ink: "#ffffff" },
  { id: 2, name: "naranja", symbol: "▲", color: "#f28c38", ink: "#1d1d1f" },
  { id: 3, name: "rojo", symbol: "■", color: "#c93b2b", ink: "#ffffff" },
  { id: 4, name: "dorado", symbol: "◆", color: "#e5c158", ink: "#1d1d1f" },
  { id: 5, name: "verde", symbol: "✚", color: "#2e8b57", ink: "#ffffff" },
  { id: 6, name: "morado", symbol: "★", color: "#7a52cc", ink: "#ffffff" },
  { id: 7, name: "turquesa", symbol: "✦", color: "#1a8f9a", ink: "#ffffff" },
];

export function getFlowMeta(colorId) {
  return FLOW_COLORS.find((item) => item.id === colorId) ?? FLOW_COLORS[0];
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getLevelConfig(level) {
  if (level <= 3) return { size: 5, difficulty: "Fácil", flows: 4 + (level % 2) };
  if (level <= 7) return { size: 6, difficulty: "Normal", flows: 5 + (level % 2) };
  return { size: 7, difficulty: "Difícil", flows: 6 + (level % 2) };
}

function generateHamiltonianPath(size, rand) {
  const path = [];
  for (let r = 0; r < size; r += 1) {
    if (r % 2 === 0) {
      for (let c = 0; c < size; c += 1) path.push({ row: r, col: c });
    } else {
      for (let c = size - 1; c >= 0; c -= 1) path.push({ row: r, col: c });
    }
  }

  const indexOf = (r, c) =>
    path.findIndex((p) => p.row === r && p.col === c);

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  const iterations = size * size * 12;
  for (let i = 0; i < iterations; i += 1) {
    const flipStart = rand() < 0.5;
    const end = flipStart ? path[0] : path[path.length - 1];
    const neighbors = [];
    for (const [dr, dc] of dirs) {
      const nr = end.row + dr;
      const nc = end.col + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        const idx = indexOf(nr, nc);
        if (flipStart && idx >= 2) neighbors.push(idx);
        if (!flipStart && idx <= path.length - 3) neighbors.push(idx);
      }
    }
    if (neighbors.length === 0) continue;
    const pickIdx = neighbors[Math.floor(rand() * neighbors.length)];
    if (flipStart) {
      const sub = path.slice(0, pickIdx).reverse();
      path.splice(0, pickIdx, ...sub);
    } else {
      const sub = path.slice(pickIdx + 1).reverse();
      path.splice(pickIdx + 1, sub.length, ...sub);
    }
  }

  return path;
}

function splitPathIntoFlows(path, flowCount, rand) {
  const total = path.length;
  const minLen = 3;
  const lengths = Array.from({ length: flowCount }, () => minLen);
  let remaining = total - flowCount * minLen;

  while (remaining > 0) {
    const idx = Math.floor(rand() * flowCount);
    lengths[idx] += 1;
    remaining -= 1;
  }

  const endpoints = {};
  let cursor = 0;
  for (let i = 0; i < flowCount; i += 1) {
    const len = lengths[i];
    const start = path[cursor];
    const end = path[cursor + len - 1];
    endpoints[i + 1] = [start, end];
    cursor += len;
  }
  return endpoints;
}

const levelCache = new Map();

export function hasNextLevel() {
  return true;
}

export function getLevelData(level) {
  const safeLevel = Math.max(1, Math.floor(level));
  if (levelCache.has(safeLevel)) {
    return levelCache.get(safeLevel);
  }
  const { size, difficulty, flows } = getLevelConfig(safeLevel);
  const rand = mulberry32(safeLevel * 2654435761 + size * 97 + flows * 31);
  const hamPath = generateHamiltonianPath(size, rand);
  const endpoints = splitPathIntoFlows(hamPath, flows, rand);
  const colorIds = Object.keys(endpoints).map(Number).sort((a, b) => a - b);

  const data = {
    size,
    difficulty,
    endpoints,
    colorIds,
    totalCells: size * size,
  };
  if (levelCache.size > 50) {
    levelCache.delete(levelCache.keys().next().value);
  }
  levelCache.set(safeLevel, data);
  return data;
}

export function cellKey(row, col) {
  return `${row},${col}`;
}

export function getEndpointColorAt(endpoints, row, col) {
  for (const [colorKey, pair] of Object.entries(endpoints)) {
    if (
      (pair[0].row === row && pair[0].col === col) ||
      (pair[1].row === row && pair[1].col === col)
    ) {
      return Number(colorKey);
    }
  }
  return 0;
}

export function getPathColorAt(paths, row, col) {
  for (const [colorKey, list] of Object.entries(paths)) {
    if (list.some((pt) => pt.row === row && pt.col === col)) {
      return Number(colorKey);
    }
  }
  return 0;
}

export function clonePaths(paths) {
  const copy = {};
  for (const [colorKey, list] of Object.entries(paths)) {
    copy[colorKey] = list.map((pt) => ({ row: pt.row, col: pt.col }));
  }
  return copy;
}

export function isFlowComplete(endpoints, paths, colorId) {
  const list = paths[colorId] ?? [];
  if (list.length < 2) return false;
  const pair = endpoints[colorId];
  if (!pair) return false;
  const first = list[0];
  const last = list[list.length - 1];
  const matchesA =
    first.row === pair[0].row &&
    first.col === pair[0].col &&
    last.row === pair[1].row &&
    last.col === pair[1].col;
  const matchesB =
    first.row === pair[1].row &&
    first.col === pair[1].col &&
    last.row === pair[0].row &&
    last.col === pair[0].col;
  return matchesA || matchesB;
}

export function getStats(levelData, paths) {
  let completed = 0;
  const covered = new Set();
  for (const colorId of levelData.colorIds) {
    if (isFlowComplete(levelData.endpoints, paths, colorId)) {
      completed += 1;
    }
    const list = paths[colorId] ?? [];
    for (const pt of list) {
      covered.add(cellKey(pt.row, pt.col));
    }
  }
  const coverage = Math.round((covered.size / levelData.totalCells) * 100);
  const won =
    completed === levelData.colorIds.length &&
    covered.size === levelData.totalCells;
  return {
    completed,
    totalFlows: levelData.colorIds.length,
    coveredCells: covered.size,
    coverage,
    won,
  };
}

export function isAdjacent(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function createLevelState(level = 1, score = 0, bestScore = 0) {
  const levelData = getLevelData(level);
  const paths = {};
  for (const colorId of levelData.colorIds) {
    paths[colorId] = [];
  }
  return {
    level,
    size: levelData.size,
    paths,
    moves: 0,
    score,
    bestScore: Math.max(bestScore, score),
    won: false,
    history: [],
  };
}

export function pushHistory(state) {
  const snapshot = {
    paths: clonePaths(state.paths),
    moves: state.moves,
  };
  return {
    ...state,
    history: [...state.history, snapshot].slice(-MAX_UNDO),
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    paths: clonePaths(previous.paths),
    moves: previous.moves,
    won: false,
    history: state.history.slice(0, -1),
  };
}

export function applyVictoryScore(state) {
  const bonus = Math.max(50, state.size * 25 - Math.max(0, state.moves - state.size * 2) * 3);
  const nextScore = state.score + bonus;
  return {
    ...state,
    score: nextScore,
    bestScore: Math.max(state.bestScore, nextScore),
    won: true,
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
      paths: state.paths,
      moves: state.moves,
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
    const level =
      Number.isInteger(parsed.level) && parsed.level >= 1 ? parsed.level : 1;
    const base = createLevelState(level, 0, bestScore);
    const paths = base.paths;
    if (parsed.paths && typeof parsed.paths === "object") {
      const levelData = getLevelData(level);
      for (const colorId of levelData.colorIds) {
        const list = parsed.paths[colorId];
        if (
          Array.isArray(list) &&
          list.every(
            (pt) =>
              pt &&
              Number.isInteger(pt.row) &&
              Number.isInteger(pt.col) &&
              pt.row >= 0 &&
              pt.row < base.size &&
              pt.col >= 0 &&
              pt.col < base.size,
          )
        ) {
          paths[colorId] = list.map((pt) => ({ row: pt.row, col: pt.col }));
        }
      }
    }
    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;
    const moves =
      Number.isInteger(parsed.moves) && parsed.moves >= 0 ? parsed.moves : 0;
    const stats = getStats(getLevelData(level), paths);
    return {
      level,
      size: base.size,
      paths,
      moves,
      score,
      bestScore: Math.max(bestScore, score),
      won: Boolean(parsed.won) || stats.won,
      history: [],
    };
  } catch {
    return createLevelState(1, 0, bestScore);
  }
}
