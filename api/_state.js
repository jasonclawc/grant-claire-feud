const roundPoints = [
  [30, 24, 18, 14, 9, 5],
  [30, 24, 18, 14, 9, 5],
  [30, 24, 18, 14, 9],
  [30, 24, 18, 14, 9, 5],
  [30, 24, 18, 14, 9, 5],
  [30, 24, 18, 14, 9, 5],
  [
    [11, 11, 11, 11, 11],
    [11, 11, 11, 11, 11, 11, 11],
    [11, 11, 11, 11, 11, 11, 11],
    [11, 11, 11, 11, 11],
    [11, 11, 11, 11, 11],
  ],
];

const initialState = () => ({
  roundIndex: 0,
  revealed: [],
  assigned: {},
  speedSelections: {},
  strikes: 0,
  scores: {
    teamA: 0,
    teamB: 0,
  },
});

const state = globalThis.__grantClaireFeudState || initialState();
globalThis.__grantClaireFeudState = state;

function normalizeRound(index) {
  return (index + roundPoints.length) % roundPoints.length;
}

function isSpeedRound() {
  return Array.isArray(roundPoints[state.roundIndex][0]);
}

function speedKey(questionIndex, answerIndex) {
  return `${questionIndex}-${answerIndex}`;
}

function speedTotal() {
  if (!isSpeedRound()) {
    return 0;
  }

  return roundPoints[state.roundIndex].reduce((sum, questionPoints, questionIndex) => {
    return (
      sum +
      questionPoints.reduce((answerSum, points, answerIndex) => {
        return state.speedSelections[speedKey(questionIndex, answerIndex)] ? answerSum + points : answerSum;
      }, 0)
    );
  }, 0);
}

function roundBank() {
  const points = roundPoints[state.roundIndex];
  if (isSpeedRound()) {
    return speedTotal();
  }
  return state.revealed.reduce((sum, index) => sum + (points[index] || 0), 0);
}

function publicState() {
  return {
    roundIndex: state.roundIndex,
    revealed: [...state.revealed],
    assigned: { ...state.assigned },
    speedSelections: { ...state.speedSelections },
    strikes: state.strikes,
    scores: { ...state.scores },
  };
}

function resetGame() {
  const fresh = initialState();
  Object.assign(state, fresh);
}

function applyAction(action) {
  if (action.type === "resetGame") {
    resetGame();
  }

  if (action.type === "revealAnswer") {
    const index = Number(action.index);
    const answerExists = !isSpeedRound() && Number.isInteger(index) && index >= 0 && index < roundPoints[state.roundIndex].length;
    if (answerExists && !state.revealed.includes(index)) {
      state.revealed.push(index);
    }
  }

  if (action.type === "selectSpeedAnswer" && isSpeedRound()) {
    const questionIndex = Number(action.questionIndex);
    const answerIndex = Number(action.answerIndex);
    const answerExists =
      Number.isInteger(questionIndex) &&
      Number.isInteger(answerIndex) &&
      roundPoints[state.roundIndex][questionIndex] &&
      roundPoints[state.roundIndex][questionIndex][answerIndex] !== undefined;
    if (answerExists) {
      state.speedSelections[speedKey(questionIndex, answerIndex)] = true;
    }
  }

  if (action.type === "revealAll" && !isSpeedRound()) {
    state.revealed = roundPoints[state.roundIndex].map((_, index) => index);
    state.assigned = {};
    state.speedSelections = {};
  }

  if (action.type === "hideAll") {
    state.revealed = [];
    state.assigned = {};
    state.speedSelections = {};
  }

  if (action.type === "goToRound") {
    state.roundIndex = normalizeRound(Number(action.index));
    state.revealed = [];
    state.assigned = {};
    state.speedSelections = {};
    state.strikes = 0;
  }

  if (action.type === "addStrike") {
    state.strikes = state.strikes >= 3 ? 0 : state.strikes + 1;
  }

  if (action.type === "awardBank" && ["teamA", "teamB"].includes(action.team)) {
    state.scores[action.team] += roundBank();
    state.revealed = [];
    state.assigned = {};
    state.speedSelections = {};
    state.strikes = 0;
  }

  if (action.type === "nudgeScore" && ["teamA", "teamB"].includes(action.team)) {
    const amount = Number(action.amount);
    if (Number.isFinite(amount)) {
      state.scores[action.team] = Math.max(0, state.scores[action.team] + amount);
    }
  }
}

module.exports = {
  applyAction,
  publicState,
};
