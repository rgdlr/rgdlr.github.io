const STORAGE_KEY = "game-connect-state-v1";
const BEST_KEY = "game-connect-best-v1";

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
  if (level <= 3) return { nodeCount: 5, targetEdges: 6 + (level % 2), difficulty: "Fácil", center: false };
  if (level <= 7) return { nodeCount: 6, targetEdges: 9 + (level % 3), difficulty: "Normal", center: true };
  return { nodeCount: 7 + (level % 2), targetEdges: 12 + (level % 4), difficulty: "Difícil", center: true };
}

function buildVertexLayout(nodeCount, useCenter, rand) {
  const ringCount = useCenter ? nodeCount - 1 : nodeCount;
  const startAngle = -Math.PI / 2 + rand() * (Math.PI / ringCount);
  const radius = 36;
  const nodes = [];
  for (let i = 0; i < ringCount; i += 1) {
    const angle = startAngle + (i * Math.PI * 2) / ringCount;
    nodes.push({
      x: Math.round(50 + Math.cos(angle) * radius),
      y: Math.round(50 + Math.sin(angle) * radius),
    });
  }
  if (useCenter) {
    nodes.push({ x: 50, y: 50 });
  }
  return nodes;
}

export function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function generateEulerianGraph(level) {
  const { nodeCount, targetEdges, difficulty, center } = getLevelConfig(level);
  const rand = mulberry32(level * 2246822519 + nodeCount * 3266489917);
  const nodes = buildVertexLayout(nodeCount, center, rand);

  const used = new Set();
  const edges = [];
  let current = Math.floor(rand() * nodeCount);

  for (let step = 0; step < targetEdges; step += 1) {
    const candidates = [];
    for (let next = 0; next < nodeCount; next += 1) {
      if (next === current) continue;
      if (!used.has(edgeKey(current, next))) {
        candidates.push(next);
      }
    }
    if (candidates.length === 0) break;
    const pick = candidates[Math.floor(rand() * candidates.length)];
    const key = edgeKey(current, pick);
    used.add(key);
    edges.push([current, pick]);
    current = pick;
  }

  return {
    difficulty,
    nodes,
    edges,
    edgeSet: used,
    totalEdges: edges.length,
  };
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
  const raw = generateEulerianGraph(safeLevel);
  if (levelCache.size > 50) {
    levelCache.delete(levelCache.keys().next().value);
  }
  levelCache.set(safeLevel, raw);
  return raw;
}

export function isEulerianValid(levelData) {
  const degrees = Array.from({ length: levelData.nodes.length }, () => 0);
  const adj = Array.from({ length: levelData.nodes.length }, () => []);
  for (const [a, b] of levelData.edges) {
    degrees[a] += 1;
    degrees[b] += 1;
    adj[a].push(b);
    adj[b].push(a);
  }
  const oddCount = degrees.filter((d) => d % 2 === 1).length;
  if (oddCount !== 0 && oddCount !== 2) return false;

  const start = degrees.findIndex((d) => d > 0);
  if (start === -1) return false;
  const visited = new Set([start]);
  const queue = [start];
  while (queue.length > 0) {
    const curr = queue.shift();
    for (const next of adj[curr]) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return degrees.every((d, i) => d === 0 || visited.has(i));
}

export function createLevelState(level = 1, score = 0, bestScore = 0) {
  return {
    level,
    path: [],
    usedEdges: [],
    score,
    bestScore: Math.max(bestScore, score),
    won: false,
  };
}

export function tryStep(state, nodeIndex) {
  if (state.won) {
    return { state, stepped: false };
  }
  const levelData = getLevelData(state.level);
  if (nodeIndex < 0 || nodeIndex >= levelData.nodes.length) {
    return { state, stepped: false };
  }

  if (state.path.length === 0) {
    return {
      state: {
        ...state,
        path: [nodeIndex],
      },
      stepped: true,
    };
  }

  const last = state.path[state.path.length - 1];
  if (last === nodeIndex) {
    return { state, stepped: false };
  }

  const key = edgeKey(last, nodeIndex);
  if (!levelData.edgeSet.has(key)) {
    return { state, stepped: false };
  }
  if (state.usedEdges.includes(key)) {
    return { state, stepped: false };
  }

  const nextPath = [...state.path, nodeIndex];
  const nextUsed = [...state.usedEdges, key];
  const won = nextUsed.length === levelData.totalEdges;
  let nextScore = state.score;
  if (won) {
    nextScore += levelData.totalEdges * 15;
  }

  return {
    state: {
      level: state.level,
      path: nextPath,
      usedEdges: nextUsed,
      score: nextScore,
      bestScore: Math.max(state.bestScore, nextScore),
      won,
    },
    stepped: true,
  };
}

export function applyUndo(state) {
  if (state.path.length === 0) return state;
  if (state.path.length === 1) {
    return { ...state, path: [], usedEdges: [], won: false };
  }
  return {
    ...state,
    path: state.path.slice(0, -1),
    usedEdges: state.usedEdges.slice(0, -1),
    won: false,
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
      path: state.path,
      usedEdges: state.usedEdges,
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
    const levelData = getLevelData(level);
    const path = Array.isArray(parsed.path)
      ? parsed.path.filter(
          (idx) => Number.isInteger(idx) && idx >= 0 && idx < levelData.nodes.length,
        )
      : [];
    const usedEdges = Array.isArray(parsed.usedEdges)
      ? parsed.usedEdges.filter((key) => levelData.edgeSet.has(key))
      : [];
    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;
    return {
      level,
      path,
      usedEdges,
      score,
      bestScore: Math.max(bestScore, score),
      won: Boolean(parsed.won) || usedEdges.length === levelData.totalEdges,
    };
  } catch {
    return createLevelState(1, 0, bestScore);
  }
}
