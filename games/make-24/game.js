const BEST_KEY = "game-make-24-best-v1";
const TARGET = 24;
const EPS = 1e-6;
const OPS = ["+", "-", "*", "/"];

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function makeRational(num, den = 1) {
  if (den === 0) return null;
  const sign = den < 0 ? -1 : 1;
  const n = num * sign;
  const d = Math.abs(den);
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export function formatRational(r) {
  return r.d === 1 ? String(r.n) : `${r.n}/${r.d}`;
}

export function formatOperator(op) {
  if (op === "*") return "×";
  if (op === "/") return "÷";
  if (op === "-") return "−";
  return "+";
}

export function evalRational(a, b, op) {
  if (op === "+") return makeRational(a.n * b.d + b.n * a.d, a.d * b.d);
  if (op === "-") return makeRational(a.n * b.d - b.n * a.d, a.d * b.d);
  if (op === "*") return makeRational(a.n * b.n, a.d * b.d);
  if (op === "/") {
    if (b.n === 0) return null;
    return makeRational(a.n * b.d, a.d * b.n);
  }
  return null;
}

export function solve24(numbers) {
  const items = numbers.map((v) => ({
    val: makeRational(v, 1),
    expr: String(v),
    step: null,
  }));

  function search(list) {
    if (list.length === 1) {
      const { n, d } = list[0].val;
      if (Math.abs(n / d - TARGET) < EPS) {
        return { expr: list[0].expr, firstStep: null };
      }
      return null;
    }

    for (let i = 0; i < list.length; i += 1) {
      for (let j = 0; j < list.length; j += 1) {
        if (i === j) continue;
        const a = list[i];
        const b = list[j];
        const rest = list.filter((_, idx) => idx !== i && idx !== j);

        for (const op of OPS) {
          const val = evalRational(a.val, b.val, op);
          if (!val) continue;
          const expr = `(${a.expr} ${formatOperator(op)} ${b.expr})`;
          const stepText = `${formatRational(a.val)} ${formatOperator(op)} ${formatRational(b.val)} = ${formatRational(val)}`;
          const found = search([...rest, { val, expr, step: stepText }]);
          if (found) {
            return {
              expr: found.expr,
              firstStep: found.firstStep ?? stepText,
            };
          }
        }
      }
    }
    return null;
  }

  return search(items);
}

let nextTokenId = 1;
const recentHands = new Set();

function makeToken(val) {
  const id = nextTokenId;
  nextTokenId += 1;
  return { id, val };
}

function handKey(nums) {
  return [...nums].sort((a, b) => a - b).join(",");
}

export function createRound(round = 1, score = 0, bestScore = 0) {
  const maxNum = round <= 3 ? 9 : 13;
  let numbers = [4, 6, 1, 1];
  let solution = { expr: "((6 × 4) × (1 / 1))", firstStep: "6 × 4 = 24" };

  for (let attempt = 0; attempt < 160; attempt += 1) {
    const candidate = Array.from(
      { length: 4 },
      () => Math.floor(Math.random() * maxNum) + 1,
    );
    const key = handKey(candidate);
    if (recentHands.has(key)) continue;
    const solved = solve24(candidate);
    if (solved) {
      numbers = candidate;
      solution = solved;
      recentHands.add(key);
      if (recentHands.size > 40) {
        recentHands.delete(recentHands.values().next().value);
      }
      break;
    }
  }

  return {
    round,
    target: TARGET,
    tokens: numbers.map((v) => makeToken(makeRational(v, 1))),
    steps: [],
    history: [],
    solution,
    hintUsed: false,
    won: false,
    score,
    bestScore: Math.max(bestScore, score),
  };
}

export function applyOperation(state, idA, idB, op) {
  if (state.won || idA === idB) {
    return { state, applied: false };
  }
  const a = state.tokens.find((t) => t.id === idA);
  const b = state.tokens.find((t) => t.id === idB);
  if (!a || !b) return { state, applied: false };

  const result = evalRational(a.val, b.val, op);
  if (!result) {
    return { state, applied: false, error: "No se puede dividir entre cero." };
  }

  const snapshot = {
    tokens: state.tokens.map((t) => ({ id: t.id, val: { ...t.val } })),
    steps: [...state.steps],
  };

  const nextTokens = state.tokens.filter((t) => t.id !== idA && t.id !== idB);
  nextTokens.push(makeToken(result));

  const stepText = `${formatRational(a.val)} ${formatOperator(op)} ${formatRational(b.val)} = ${formatRational(result)}`;
  const won =
    nextTokens.length === 1 &&
    Math.abs(result.n / result.d - TARGET) < EPS;

  let nextScore = state.score;
  if (won) {
    nextScore += state.hintUsed ? 50 : 100;
  }

  return {
    state: {
      ...state,
      tokens: nextTokens,
      steps: [...state.steps, stepText],
      history: [...state.history, snapshot],
      won,
      score: nextScore,
      bestScore: Math.max(state.bestScore, nextScore),
    },
    applied: true,
    won,
  };
}

export function applyUndo(state) {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    tokens: previous.tokens.map((t) => ({ id: t.id, val: { ...t.val } })),
    steps: [...previous.steps],
    history: state.history.slice(0, -1),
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
