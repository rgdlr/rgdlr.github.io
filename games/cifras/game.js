const BEST_KEY = "game-cifras-best-v1";
const SMALL_POOL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LARGE_POOL = [25, 50, 75, 100];

function randomPick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function computeOperation(a, b, op) {
  if (op === "+") return a + b;
  if (op === "-") {
    const res = a - b;
    return res > 0 ? res : null;
  }
  if (op === "*") return a * b;
  if (op === "/") {
    if (b === 0 || a % b !== 0) return null;
    const res = a / b;
    return res > 0 ? res : null;
  }
  return null;
}

export function formatOperator(op) {
  if (op === "*") return "×";
  if (op === "/") return "÷";
  if (op === "-") return "−";
  return "+";
}

function buildReachableTarget(numbers, minSteps, maxSteps, minTarget) {
  let pool = [...numbers];
  const ops = ["+", "-", "*", "/"];
  const steps = minSteps + Math.floor(Math.random() * (maxSteps - minSteps + 1));
  let lastResult = pool[0];

  for (let i = 0; i < steps && pool.length >= 2; i += 1) {
    const idxA = Math.floor(Math.random() * pool.length);
    const a = pool[idxA];
    const rest = pool.filter((_, idx) => idx !== idxA);
    const idxB = Math.floor(Math.random() * rest.length);
    const b = rest[idxB];
    let chosen = null;

    for (const op of shuffle(ops)) {
      const value = computeOperation(Math.max(a, b), Math.min(a, b), op);
      if (value !== null && value >= 2 && value <= 999) {
        chosen = value;
        break;
      }
    }

    if (chosen === null) break;
    pool = rest.filter((_, idx) => idx !== idxB);
    pool.push(chosen);
    lastResult = chosen;
  }

  return lastResult >= minTarget && lastResult <= 999 ? lastResult : null;
}

let nextTokenId = 1;
const recentTargets = new Set();

function createToken(value) {
  const token = { id: nextTokenId, value };
  nextTokenId += 1;
  return token;
}

export function getRoundConfig(roundNumber) {
  if (roundNumber <= 2) {
    return { difficulty: "Fácil", largeCount: 2, minSteps: 2, maxSteps: 3, minTarget: 101 };
  }
  if (roundNumber <= 5) {
    return { difficulty: "Normal", largeCount: 2, minSteps: 3, maxSteps: 4, minTarget: 150 };
  }
  return { difficulty: "Difícil", largeCount: 1, minSteps: 4, maxSteps: 5, minTarget: 200 };
}

export function createNumbersRound(roundNumber = 1) {
  const { difficulty, largeCount, minSteps, maxSteps, minTarget } = getRoundConfig(roundNumber);
  const smallCount = 6 - largeCount;
  let values = [];
  let target = 0;

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const large = shuffle(LARGE_POOL).slice(0, largeCount);
    const small = Array.from({ length: smallCount }, () => randomPick(SMALL_POOL));
    values = [...small, ...large];
    const maybe = buildReachableTarget(values, minSteps, maxSteps, minTarget);
    if (maybe !== null && !values.includes(maybe) && !recentTargets.has(maybe)) {
      target = maybe;
      recentTargets.add(target);
      if (recentTargets.size > 40) {
        recentTargets.delete(recentTargets.values().next().value);
      }
      break;
    }
  }

  if (target === 0) {
    values = [2, 3, 5, 8, 25, 50];
    target = 275;
  }

  return {
    difficulty,
    target,
    tokens: values.map((v) => createToken(v)),
    steps: [],
    history: [],
    completed: false,
  };
}

export function applyNumberOperation(round, idA, idB, op) {
  if (round.completed || idA === idB) {
    return { round, applied: false, error: "" };
  }
  const tokenA = round.tokens.find((t) => t.id === idA);
  const tokenB = round.tokens.find((t) => t.id === idB);
  if (!tokenA || !tokenB) {
    return { round, applied: false, error: "" };
  }

  const result = computeOperation(tokenA.value, tokenB.value, op);
  if (result === null) {
    return {
      round,
      applied: false,
      error: op === "/" ? "La división debe ser exacta." : "El resultado debe ser positivo.",
    };
  }

  const snapshot = {
    tokens: round.tokens.map((t) => ({ ...t })),
    steps: [...round.steps],
  };

  const nextTokens = round.tokens.filter((t) => t.id !== idA && t.id !== idB);
  nextTokens.push(createToken(result));

  const stepText = `${tokenA.value} ${formatOperator(op)} ${tokenB.value} = ${result}`;
  const exact = result === round.target;

  return {
    round: {
      ...round,
      tokens: nextTokens,
      steps: [...round.steps, stepText],
      history: [...round.history, snapshot],
      completed: exact,
    },
    applied: true,
    exact,
    result,
  };
}

export function undoNumbersRound(round) {
  if (round.history.length === 0) return round;
  const previous = round.history[round.history.length - 1];
  return {
    ...round,
    tokens: previous.tokens.map((t) => ({ ...t })),
    steps: [...previous.steps],
    history: round.history.slice(0, -1),
    completed: false,
  };
}

export function getClosestDistance(round) {
  return round.tokens.reduce(
    (best, token) => Math.min(best, Math.abs(token.value - round.target)),
    Infinity,
  );
}

export function scoreNumbersRound(round) {
  const distance = getClosestDistance(round);
  if (distance === 0) return 100;
  return Math.max(0, 80 - distance);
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
