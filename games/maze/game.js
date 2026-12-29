const BEST_KEY = "game-maze-best-v1";

const DIRS = [
  { name: "up", dr: -1, dc: 0, wall: "top", opp: "bottom" },
  { name: "right", dr: 0, dc: 1, wall: "right", opp: "left" },
  { name: "down", dr: 1, dc: 0, wall: "bottom", opp: "top" },
  { name: "left", dr: 0, dc: -1, wall: "left", opp: "right" },
];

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
  if (level <= 2) return { size: 9, difficulty: "Fácil", braidChance: 0 };
  if (level <= 5) return { size: 13, difficulty: "Normal", braidChance: 0.08 };
  return { size: 17, difficulty: "Difícil", braidChance: 0.12 };
}

export function createSeedForLevel(level) {
  return (Math.floor(Math.random() * 900000) + 100000 + level * 9973) >>> 0;
}

export function generateMaze(size, seed, braidChance = 0) {
  const rand = createSeededRandom(seed);
  const grid = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({
      top: true,
      right: true,
      bottom: true,
      left: true,
      visited: false,
    })),
  );

  const active = [{ row: 0, col: 0 }];
  grid[0][0].visited = true;

  while (active.length > 0) {
    const pickIdx =
      rand() < 0.45 ? active.length - 1 : Math.floor(rand() * active.length);
    const curr = active[pickIdx];
    const neighbors = [];
    for (const dir of DIRS) {
      const nr = curr.row + dir.dr;
      const nc = curr.col + dir.dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !grid[nr][nc].visited) {
        neighbors.push({ row: nr, col: nc, dir });
      }
    }
    if (neighbors.length === 0) {
      active.splice(pickIdx, 1);
      continue;
    }
    const pick = neighbors[Math.floor(rand() * neighbors.length)];
    grid[curr.row][curr.col][pick.dir.wall] = false;
    grid[pick.row][pick.col][pick.dir.opp] = false;
    grid[pick.row][pick.col].visited = true;
    active.push({ row: pick.row, col: pick.col });
  }

  if (braidChance > 0) {
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const closed = DIRS.filter((d) => {
          const nr = r + d.dr;
          const nc = c + d.dc;
          return nr >= 0 && nr < size && nc >= 0 && nc < size && grid[r][c][d.wall];
        });
        const openCount = DIRS.length - closed.length;
        if (openCount === 1 && closed.length > 0 && rand() < braidChance) {
          const openDir = closed[Math.floor(rand() * closed.length)];
          const nr = r + openDir.dr;
          const nc = c + openDir.dc;
          grid[r][c][openDir.wall] = false;
          grid[nr][nc][openDir.opp] = false;
        }
      }
    }
  }

  return grid.map((row) =>
    row.map(({ top, right, bottom, left }) => ({ top, right, bottom, left })),
  );
}

export function getShortestPathLength(grid, start, goal) {
  const size = grid.length;
  const visited = new Set([`${start.row},${start.col}`]);
  const queue = [{ row: start.row, col: start.col, dist: 0 }];

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr.row === goal.row && curr.col === goal.col) {
      return curr.dist;
    }
    for (const dir of DIRS) {
      if (grid[curr.row][curr.col][dir.wall]) continue;
      const nr = curr.row + dir.dr;
      const nc = curr.col + dir.dc;
      const key = `${nr},${nc}`;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !visited.has(key)) {
        visited.add(key);
        queue.push({ row: nr, col: nc, dist: curr.dist + 1 });
      }
    }
  }
  return -1;
}

export function createLevelState(
  level = 1,
  score = 0,
  bestScore = 0,
  seed = createSeedForLevel(level),
) {
  const { size, difficulty, braidChance } = getLevelConfig(level);
  const start = { row: 0, col: 0 };
  const goal = { row: size - 1, col: size - 1 };
  let activeSeed = seed;
  let grid = generateMaze(size, activeSeed, braidChance);
  let optimalSteps = getShortestPathLength(grid, start, goal);

  for (let attempt = 1; attempt <= 6 && optimalSteps < Math.floor(size * 1.6); attempt += 1) {
    activeSeed = (seed + attempt * 7919) >>> 0;
    grid = generateMaze(size, activeSeed, braidChance);
    optimalSteps = getShortestPathLength(grid, start, goal);
  }

  return {
    level,
    size,
    difficulty,
    seed: activeSeed,
    grid,
    player: { ...start },
    goal,
    trail: [{ ...start }],
    steps: 0,
    optimalSteps,
    score,
    bestScore: Math.max(bestScore, score),
    won: false,
  };
}

export function tryMove(state, direction) {
  if (state.won) return { state, moved: false };
  const dir = DIRS.find((d) => d.name === direction);
  if (!dir) return { state, moved: false };

  const { row, col } = state.player;
  if (state.grid[row][col][dir.wall]) {
    return { state, moved: false };
  }

  const nr = row + dir.dr;
  const nc = col + dir.dc;
  if (nr < 0 || nr >= state.size || nc < 0 || nc >= state.size) {
    return { state, moved: false };
  }

  const nextPlayer = { row: nr, col: nc };
  const nextSteps = state.steps + 1;
  const won = nr === state.goal.row && nc === state.goal.col;
  let nextScore = state.score;
  if (won) {
    const extra = Math.max(0, nextSteps - state.optimalSteps);
    nextScore += Math.max(30, state.size * 15 - extra * 3);
  }

  return {
    state: {
      ...state,
      player: nextPlayer,
      trail: [...state.trail, nextPlayer],
      steps: nextSteps,
      score: nextScore,
      bestScore: Math.max(state.bestScore, nextScore),
      won,
    },
    moved: true,
  };
}

export function applyUndo(state) {
  if (state.trail.length <= 1) return state;
  const nextTrail = state.trail.slice(0, -1);
  return {
    ...state,
    player: { ...nextTrail[nextTrail.length - 1] },
    trail: nextTrail,
    steps: Math.max(0, state.steps - 1),
    won: false,
  };
}

export function restartLevelState(state) {
  return {
    ...state,
    player: { row: 0, col: 0 },
    trail: [{ row: 0, col: 0 }],
    steps: 0,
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
