export const TUBE_CAPACITY = 4;

const STORAGE_KEY = "game-sort-state-v1";
const BEST_KEY = "game-sort-best-v1";
const MAX_UNDO = 60;

export const LIQUID_COLORS = [
  { id: 1, name: "azul", symbol: "●", bg: "#0071e3", fg: "#ffffff" },
  { id: 2, name: "naranja", symbol: "▲", bg: "#f28c38", fg: "#1d1d1f" },
  { id: 3, name: "rojo", symbol: "■", bg: "#c93b2b", fg: "#ffffff" },
  { id: 4, name: "dorado", symbol: "◆", bg: "#e5c158", fg: "#1d1d1f" },
  { id: 5, name: "verde", symbol: "✚", bg: "#2e8b57", fg: "#ffffff" },
  { id: 6, name: "morado", symbol: "★", bg: "#7a52cc", fg: "#ffffff" },
  { id: 7, name: "turquesa", symbol: "✦", bg: "#1a8f9a", fg: "#ffffff" },
];

export function getColorMeta(colorId) {
  return LIQUID_COLORS.find((item) => item.id === colorId) ?? LIQUID_COLORS[0];
}

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLevelConfig(level) {
  if (level <= 2) {
    return { colors: 4, emptyTubes: 2, difficulty: "Fácil", mixSteps: 28 };
  }
  if (level <= 5) {
    return { colors: 6, emptyTubes: 2, difficulty: "Normal", mixSteps: 44 };
  }
  return { colors: 7, emptyTubes: 2, difficulty: "Difícil", mixSteps: 60 };
}

export function cloneTubes(tubes) {
  return tubes.map((tube) => [...tube]);
}

export function isTubeComplete(tube) {
  if (tube.length !== TUBE_CAPACITY) return false;
  return tube.every((segment) => segment === tube[0]);
}

export function isSolved(tubes) {
  return tubes.every((tube) => tube.length === 0 || isTubeComplete(tube));
}

export function getTopRunLength(tube) {
  if (tube.length === 0) return 0;
  const top = tube[tube.length - 1];
  let count = 0;
  for (let i = tube.length - 1; i >= 0 && tube[i] === top; i -= 1) {
    count += 1;
  }
  return count;
}

export function canPour(tubes, fromIndex, toIndex) {
  if (fromIndex === toIndex) return false;
  const source = tubes[fromIndex];
  const target = tubes[toIndex];
  if (!source || !target) return false;
  if (source.length === 0) return false;
  if (target.length >= TUBE_CAPACITY) return false;
  if (target.length === 0) return true;
  return target[target.length - 1] === source[source.length - 1];
}

function generateLevelTubes(level, seed) {
  const { colors, emptyTubes, mixSteps } = getLevelConfig(level);
  const rand = createSeededRandom(seed);
  const solved = [];
  for (let c = 1; c <= colors; c += 1) {
    solved.push(Array.from({ length: TUBE_CAPACITY }, () => c));
  }
  for (let e = 0; e < emptyTubes; e += 1) {
    solved.push([]);
  }

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const tubes = cloneTubes(solved);
    let lastFrom = -1;
    let lastTo = -1;

    for (let step = 0; step < mixSteps; step += 1) {
      const candidates = [];
      for (let from = 0; from < tubes.length; from += 1) {
        if (tubes[from].length === 0) continue;
        for (let to = 0; to < tubes.length; to += 1) {
          if (from === to) continue;
          if (tubes[to].length >= TUBE_CAPACITY) continue;
          if (from === lastTo && to === lastFrom) continue;
          candidates.push({ from, to });
        }
      }
      if (candidates.length === 0) break;
      const pick = candidates[Math.floor(rand() * candidates.length)];
      tubes[pick.to].push(tubes[pick.from].pop());
      lastFrom = pick.from;
      lastTo = pick.to;
    }

    const completeCount = tubes.filter(isTubeComplete).length;
    if (!isSolved(tubes) && completeCount === 0) {
      return tubes;
    }
  }

  return solved;
}

export function createSeedForLevel(level) {
  return (Math.floor(Math.random() * 900000) + 100000 + level * 7919) >>> 0;
}

export function createLevelState(
  level = 1,
  score = 0,
  bestScore = 0,
  seed = createSeedForLevel(level),
) {
  const tubes = generateLevelTubes(level, seed);
  return {
    tubes,
    initialTubes: cloneTubes(tubes),
    level,
    seed,
    moves: 0,
    score,
    bestScore: Math.max(bestScore, score),
    won: false,
    history: [],
  };
}

export function applyPour(state, fromIndex, toIndex) {
  if (state.won || !canPour(state.tubes, fromIndex, toIndex)) {
    return { state, poured: false, amount: 0, colorId: 0 };
  }

  const snapshot = {
    tubes: cloneTubes(state.tubes),
    moves: state.moves,
  };

  const nextTubes = cloneTubes(state.tubes);
  const source = nextTubes[fromIndex];
  const target = nextTubes[toIndex];
  const colorId = source[source.length - 1];
  const runLength = getTopRunLength(source);
  const available = TUBE_CAPACITY - target.length;
  const amount = Math.min(runLength, available);

  for (let i = 0; i < amount; i += 1) {
    target.push(source.pop());
  }

  const nextMoves = state.moves + 1;
  const won = isSolved(nextTubes);
  let nextScore = state.score;
  if (won) {
    const { colors } = getLevelConfig(state.level);
    const parMoves = colors * 4;
    const levelBonus = Math.max(40, colors * 30 - Math.max(0, nextMoves - parMoves) * 3);
    nextScore += levelBonus;
  }

  const nextBest = Math.max(state.bestScore, nextScore);
  const nextHistory = [...state.history, snapshot].slice(-MAX_UNDO);

  return {
    state: {
      tubes: nextTubes,
      initialTubes: state.initialTubes,
      level: state.level,
      seed: state.seed,
      moves: nextMoves,
      score: nextScore,
      bestScore: nextBest,
      won,
      history: nextHistory,
    },
    poured: true,
    amount,
    colorId,
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  return {
    tubes: cloneTubes(previous.tubes),
    initialTubes: state.initialTubes,
    level: state.level,
    seed: state.seed,
    moves: previous.moves,
    score: state.score,
    bestScore: state.bestScore,
    won: false,
    history: state.history.slice(0, -1),
  };
}

export function restartLevelState(state) {
  return {
    tubes: cloneTubes(state.initialTubes),
    initialTubes: state.initialTubes,
    level: state.level,
    seed: state.seed,
    moves: 0,
    score: state.score,
    bestScore: state.bestScore,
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

function isValidTubes(tubes) {
  return (
    Array.isArray(tubes) &&
    tubes.length >= 4 &&
    tubes.length <= 12 &&
    tubes.every(
      (tube) =>
        Array.isArray(tube) &&
        tube.length <= TUBE_CAPACITY &&
        tube.every((id) => Number.isInteger(id) && id >= 1 && id <= LIQUID_COLORS.length),
    )
  );
}

export function saveGameState(state) {
  saveBestScore(state.bestScore);
  try {
    const payload = {
      tubes: state.tubes,
      initialTubes: state.initialTubes,
      level: state.level,
      seed: state.seed,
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
    if (!raw) {
      return createLevelState(1, 0, bestScore);
    }
    const parsed = JSON.parse(raw);
    if (!isValidTubes(parsed.tubes) || !isValidTubes(parsed.initialTubes)) {
      return createLevelState(1, 0, bestScore);
    }
    const level =
      Number.isInteger(parsed.level) && parsed.level >= 1 ? parsed.level : 1;
    const seed =
      Number.isInteger(parsed.seed) && parsed.seed >= 0
        ? parsed.seed
        : createSeedForLevel(level);
    const moves =
      Number.isInteger(parsed.moves) && parsed.moves >= 0 ? parsed.moves : 0;
    const score =
      Number.isInteger(parsed.score) && parsed.score >= 0 ? parsed.score : 0;

    return {
      tubes: parsed.tubes,
      initialTubes: parsed.initialTubes,
      level,
      seed,
      moves,
      score,
      bestScore: Math.max(bestScore, score),
      won: Boolean(parsed.won) || isSolved(parsed.tubes),
      history: [],
    };
  } catch {
    return createLevelState(1, 0, bestScore);
  }
}
