const STATE_URL = "https://jsonblob.com/api/jsonBlob/019ed802-6f7d-71fb-8720-ba272424c956";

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

async function readState() {
  const response = await fetch(STATE_URL, { cache: "no-store" });
  if (!response.ok) {
    return initialState();
  }
  return response.json();
}

async function writeState(state) {
  await fetch(STATE_URL, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state),
  });
}

function normalizeRound(index) {
  return (index + roundPoints.length) % roundPoints.length;
}

function isSpeedRound(state) {
  return Array.isArray(roundPoints[state.roundIndex][0]);
}

function speedKey(questionIndex, answerIndex) {
  return `${questionIndex}-${answerIndex}`;
}

function speedTotal(state) {
  if (!isSpeedRound(state)) {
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

function roundBank(state) {
  const points = roundPoints[state.roundIndex];
  if (isSpeedRound(state)) {
    return speedTotal(state);
  }
  return state.revealed.reduce((sum, index) => sum + (points[index] || 0), 0);
}

function publicState(state) {
  return {
    roundIndex: state.roundIndex,
    revealed: [...state.revealed],
    assigned: { ...state.assigned },
    speedSelections: { ...state.speedSelections },
    strikes: state.strikes,
    scores: { ...state.scores },
  };
}

function applyActionToState(state, action) {
  if (action.type === "resetGame") {
    return initialState();
  }

  if (action.type === "revealAnswer") {
    const index = Number(action.index);
    const answerExists = !isSpeedRound(state) && Number.isInteger(index) && index >= 0 && index < roundPoints[state.roundIndex].length;
    if (answerExists && !state.revealed.includes(index)) {
      state.revealed.push(index);
    }
  }

  if (action.type === "selectSpeedAnswer" && isSpeedRound(state)) {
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

  if (action.type === "revealAll" && !isSpeedRound(state)) {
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
    state.scores[action.team] += roundBank(state);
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

  return state;
}

async function getPublicState() {
  return publicState(await readState());
}

async function applyAction(action) {
  const state = applyActionToState(await readState(), action);
  await writeState(state);
  return publicState(state);
}

module.exports = {
  applyAction,
  getPublicState,
};
