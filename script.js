const rounds = [
  {
    group: "Grant",
    question: "Name something Grant is obsessed with.",
    answers: [
      ["Chipper", 30],
      ["Random facts / trivia", 24],
      ["Claire", 18],
      ["RuneScape", 14],
      ["Word puzzles", 9],
      ["Podcasts", 5],
    ],
  },
  {
    group: "Grant",
    question: "What would Grant be doing at a medieval fair?",
    answers: [
      ["Explaining historical inaccuracies", 30],
      ["Watching jousting", 24],
      ["Buying a handmade knife", 18],
      ["Giving directions", 14],
      ["Eating turkey legs", 9],
      ["Wenches", 5],
    ],
  },
  {
    group: "Grant",
    question: "What's something Grant will definitely do as a dad?",
    answers: [
      ["Teach smoker use before bike riding", 30],
      ["Give directions nobody asked for", 24],
      ["Have back pain", 18],
      ["Play trumpet in a community band", 14],
      ["RuneScape", 9],
    ],
  },
  {
    group: "Claire",
    question: "Name something Claire would bring to her castle.",
    answers: [
      ["Diet Coke", 30],
      ["Grant", 24],
      ["Snoopy", 18],
      ["A deck of cards", 14],
      ["Goldfish", 9],
      ["Peanut M&Ms", 5],
    ],
  },
  {
    group: "Claire",
    question: "Name a reason Claire is running late.",
    answers: [
      ["Working on a craft", 30],
      ["Lost track of time", 24],
      ["Hyperfixating", 18],
      ["Looking for something", 14],
      ["Petting Chipper", 9],
      ["Making coffee", 5],
    ],
  },
  {
    group: "Claire",
    question: "What would Claire spend her gold on?",
    answers: [
      ["Books", 30],
      ["Craft supplies", 24],
      ["Yarn", 18],
      ["Gifts for other people", 14],
      ["Hot dogs, somehow", 9],
      ["Science", 5],
    ],
  },
  {
    type: "speed",
    group: "Speed Round",
    question: "Speed Round: combined score of 100 wins.",
    target: 100,
    questions: [
      {
        prompt: "Name something Claire would trade a dragon for.",
        answers: [
          ["More books", 11],
          ["Unlimited yarn", 11],
          ["A craft room", 11],
          ["Chipper", 11],
          ["Absolutely nothing; dragons seem dangerous", 11],
        ],
      },
      {
        prompt: "Finish the sentence: Claire is basically a...",
        answers: [
          ["Pinterest board", 11],
          ["Golden retriever in human form", 11],
          ["Craft store ambassador", 11],
          ["Hallmark movie character", 11],
          ["Professional gift giver", 11],
          ["Book club president", 11],
          ["Human sunshine", 11],
        ],
      },
      {
        prompt: "Finish the sentence: Grant is basically a...",
        answers: [
          ["GPS", 11],
          ["Encyclopedia", 11],
          ["Anatomy textbook", 11],
          ["Park ranger", 11],
          ["Dad", 11],
          ["Blackstone salesman", 11],
          ["Wikipedia", 11],
        ],
      },
      {
        prompt: "Favorite TV show to have on during sex?",
        answers: [
          ["Breaking Bad", 11],
          ["Jeopardy", 11],
          ["Braves game", 11],
          ["Ohio State football game", 11],
          ["Survivor", 11],
        ],
      },
      {
        prompt: "In the back of Grant's car, what would be in the way?",
        answers: [
          ["Dog food", 11],
          ["Cardboard", 11],
          ["Fast food", 11],
          ["Clothes", 11],
          ["Water bottle", 11],
        ],
      },
    ],
  },
];

const state = {
  roundIndex: 0,
  revealed: new Set(),
  assigned: {},
  speedSelections: {},
  strikes: 0,
  scores: {
    teamA: 0,
    teamB: 0,
  },
};

const board = document.querySelector("#answerBoard");
const roundLabel = document.querySelector("#roundLabel");
const questionText = document.querySelector("#questionText");
const roundBank = document.querySelector("#roundBank");
const answerCount = document.querySelector("#answerCount");
const teamAScore = document.querySelector("#teamAScore");
const teamBScore = document.querySelector("#teamBScore");
const roundList = document.querySelector("#roundList");
const strikeOverlay = document.querySelector("#strikeOverlay");
const celebrationOverlay = document.querySelector("#celebrationOverlay");
const answerKey = document.querySelector("#answerKey");
const answerKeyList = document.querySelector("#answerKeyList");
const params = new URLSearchParams(window.location.search);
const screenMode = document.body.dataset.host === "true" ? "host" : params.get("screen");
const hostMode = screenMode === "host" || params.get("host") === "1";
const playerMode = screenMode === "player";
const chooserMode = !hostMode && !playerMode;
const modeSelect = document.querySelector("#modeSelect");
const gameShell = document.querySelector(".game-shell");
let applyingRemoteState = false;

document.body.dataset.mode = chooserMode ? "choose" : screenMode;
modeSelect.hidden = !chooserMode;
gameShell.hidden = chooserMode;

function updateModeControls() {
  if (!playerMode) {
    return;
  }

  document.querySelectorAll(".host-panel button, .round-list button, .round-arrow, .answer-tile").forEach((button) => {
    button.disabled = true;
  });
}

function currentRound() {
  return rounds[state.roundIndex];
}

function isSpeedRound(round = currentRound()) {
  return round.type === "speed";
}

function answerDetails(answer) {
  if (Array.isArray(answer)) {
    return {
      prompt: "",
      response: answer[0],
      points: answer[1],
    };
  }

  return answer;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function bankTotal() {
  if (isSpeedRound()) {
    return speedTotal();
  }

  return currentRound().answers.reduce((sum, answer, index) => {
    return state.revealed.has(index) ? sum + answerDetails(answer).points : sum;
  }, 0);
}

function speedKey(questionIndex, answerIndex) {
  return `${questionIndex}-${answerIndex}`;
}

function speedTotal() {
  if (!isSpeedRound()) {
    return 0;
  }

  return currentRound().questions.reduce((sum, question, questionIndex) => {
    return (
      sum +
      question.answers.reduce((answerSum, answer, answerIndex) => {
        return state.speedSelections[speedKey(questionIndex, answerIndex)] ? answerSum + answer[1] : answerSum;
      }, 0)
    );
  }, 0);
}

function speedAnsweredCount() {
  return Object.keys(state.speedSelections).length;
}

function updateCelebration() {
  if (!celebrationOverlay) {
    return;
  }

  const showCelebration = isSpeedRound() && speedTotal() >= currentRound().target;
  celebrationOverlay.classList.toggle("show", showCelebration);
  celebrationOverlay.setAttribute("aria-hidden", showCelebration ? "false" : "true");
}

function snapshotState() {
  return {
    roundIndex: state.roundIndex,
    revealed: [...state.revealed],
    assigned: { ...state.assigned },
    speedSelections: { ...state.speedSelections },
    strikes: state.strikes,
    scores: { ...state.scores },
  };
}

function applyState(nextState) {
  applyingRemoteState = true;
  state.roundIndex = nextState.roundIndex;
  state.revealed = new Set(nextState.revealed);
  state.assigned = { ...(nextState.assigned || {}) };
  state.speedSelections = { ...(nextState.speedSelections || {}) };
  state.strikes = nextState.strikes;
  state.scores = { ...nextState.scores };
  renderScores();
  renderBoard();
  applyingRemoteState = false;
}

async function syncAction(type, payload = {}) {
  if (!hostMode) {
    return;
  }

  try {
    const response = await fetch("./api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, ...payload }),
    });
    if (response.ok) {
      applyState(await response.json());
    }
  } catch {
    localStorage.setItem("grantClaireFeudState", JSON.stringify(snapshotState()));
  }
}

async function pollState() {
  if (chooserMode) {
    return;
  }

  try {
    const response = await fetch("./api/state", { cache: "no-store" });
    if (response.ok) {
      applyState(await response.json());
      return;
    }
  } catch {
    const storedState = localStorage.getItem("grantClaireFeudState");
    if (storedState) {
      applyState(JSON.parse(storedState));
    }
  }
}

function renderBoard() {
  const round = currentRound();
  board.innerHTML = "";
  const footerLabels = document.querySelectorAll(".round-footer .bank span");

  if (isSpeedRound(round)) {
    footerLabels[0].textContent = "Speed Score";
    footerLabels[1].textContent = "Goal";
    board.classList.add("speed-board");
    round.questions.forEach((question, questionIndex) => {
      const selectedAnswers = question.answers
        .map(([answer, points], answerIndex) => ({ answer, points, selected: state.speedSelections[speedKey(questionIndex, answerIndex)] }))
        .filter((answer) => answer.selected);
      const questionTotal = selectedAnswers.reduce((sum, answer) => sum + answer.points, 0);
      const tile = document.createElement("section");
      tile.className = `speed-tile${selectedAnswers.length ? " revealed" : ""}`;
      tile.innerHTML = `
        <div class="speed-question">
          <b>${questionIndex + 1}</b>
          <span>${escapeHtml(question.prompt)}</span>
        </div>
        <div class="speed-result">
          ${
            selectedAnswers.length
              ? selectedAnswers.map(({ answer, points }) => `<span>${escapeHtml(answer)} <strong>${points}</strong></span>`).join("")
              : "<em>Waiting for answer...</em>"
          }
        </div>
        <strong class="speed-question-total">${questionTotal}</strong>
      `;
      board.append(tile);
    });

    roundLabel.textContent = `${round.group} · Target ${round.target}`;
    questionText.textContent = round.question;
    roundBank.textContent = speedTotal();
    answerCount.textContent = `${speedTotal()} / ${round.target}`;
    renderAnswerKey();
    updateStrikes();
    updateRoundButtons();
    updateModeControls();
    updateCelebration();
    return;
  }

  updateCelebration();
  footerLabels[0].textContent = "Round Bank";
  footerLabels[1].textContent = "Answers";
  board.classList.remove("speed-board");
  round.answers.forEach((answer, index) => {
    const { prompt, response, points } = answerDetails(answer);
    const label = prompt ? `${prompt} ${response}` : response;
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = `answer-tile${state.revealed.has(index) ? " revealed" : ""}`;
    tile.setAttribute("aria-label", state.revealed.has(index) ? `${label}, ${points} points` : `Reveal answer ${index + 1}`);
    tile.innerHTML = `
      <span class="answer-card">
        <span class="answer-face answer-front">
          <span class="answer-number">${index + 1}</span>
        </span>
        <span class="answer-face answer-back">
          <span class="answer-copy">
            ${prompt ? `<span class="answer-prompt">${escapeHtml(prompt)}</span>` : ""}
            <span class="answer-text">${escapeHtml(response)}</span>
          </span>
          <span class="answer-points">${points}</span>
        </span>
      </span>
    `;
    tile.addEventListener("click", () => revealAnswer(index));
    board.append(tile);
  });

  roundLabel.textContent = `${round.group} · Round ${state.roundIndex + 1}`;
  questionText.textContent = round.question;
  roundBank.textContent = bankTotal();
  answerCount.textContent = `${state.revealed.size} / ${round.answers.length}`;
  renderAnswerKey();
  updateStrikes();
  updateRoundButtons();
  updateModeControls();
}

function renderScores() {
  teamAScore.textContent = state.scores.teamA;
  teamBScore.textContent = state.scores.teamB;
}

function renderRoundList() {
  roundList.innerHTML = `<p class="panel-kicker">Rounds</p>`;
  rounds.forEach((round, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = index === state.roundIndex ? "active" : "";
    button.textContent = `${index + 1}. ${round.question}`;
    button.addEventListener("click", () => goToRound(index));
    roundList.append(button);
  });
}

function renderAnswerKey() {
  if (!answerKey || !answerKeyList || !hostMode) {
    return;
  }

  answerKey.hidden = false;
  answerKeyList.innerHTML = "";

  if (isSpeedRound()) {
    currentRound().questions.forEach((question, questionIndex) => {
      const item = document.createElement("li");
      item.className = "speed-key-question";
      item.innerHTML = `
        <div class="speed-key-title"><b>${questionIndex + 1}.</b><span>${escapeHtml(question.prompt)}</span></div>
        <div class="speed-answer-grid">
          ${question.answers
            .map(([answer, points], answerIndex) => {
              const selected = state.speedSelections[speedKey(questionIndex, answerIndex)];
              return `<button type="button" data-question="${questionIndex}" data-answer="${answerIndex}" ${selected ? "disabled" : ""}>
                <span>${escapeHtml(answer)}</span><strong>${selected ? "Added" : points}</strong>
              </button>`;
            })
            .join("")}
        </div>
      `;
      item.querySelectorAll(".speed-answer-grid button").forEach((button) => {
        button.addEventListener("click", () => selectSpeedAnswer(Number(button.dataset.question), Number(button.dataset.answer)));
      });
      answerKeyList.append(item);
    });
    return;
  }

  currentRound().answers.forEach((answer, index) => {
    const { prompt, response, points } = answerDetails(answer);
    const item = document.createElement("li");
    const isRevealed = state.revealed.has(index);
    item.className = isRevealed ? "revealed-key" : "";
    item.innerHTML = `
      <button class="answer-key-row" type="button" ${isRevealed ? "disabled" : ""}>
        <b>${index + 1}.</b>
        <span>${escapeHtml(prompt)}<em>${escapeHtml(response)}</em></span>
        <strong>${isRevealed ? "Shown" : points}</strong>
      </button>
    `;
    item.querySelector("button").addEventListener("click", () => revealAnswer(index));
    answerKeyList.append(item);
  });
}

function selectSpeedAnswer(questionIndex, answerIndex) {
  if (!hostMode || applyingRemoteState || !isSpeedRound()) {
    return;
  }

  const key = speedKey(questionIndex, answerIndex);
  if (state.speedSelections[key]) {
    return;
  }

  state.speedSelections[key] = true;
  renderBoard();
  syncAction("selectSpeedAnswer", { questionIndex, answerIndex });
}

function updateRoundButtons() {
  [...roundList.querySelectorAll("button")].forEach((button, index) => {
    button.classList.toggle("active", index === state.roundIndex);
  });
}

function revealAnswer(index) {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  if (state.revealed.has(index)) {
    return;
  }

  state.revealed.add(index);
  renderBoard();
  syncAction("revealAnswer", { index });
}

function revealNext() {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  const nextIndex = currentRound().answers.findIndex((_, index) => !state.revealed.has(index));
  if (nextIndex >= 0) {
    revealAnswer(nextIndex);
  }
}

function goToRound(index) {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  state.roundIndex = (index + rounds.length) % rounds.length;
  state.revealed = new Set();
  state.assigned = {};
  state.speedSelections = {};
  state.strikes = 0;
  renderBoard();
  syncAction("goToRound", { index });
}

function updateStrikes() {
  [1, 2, 3].forEach((strikeNumber) => {
    document.querySelector(`#strike${strikeNumber}`).classList.toggle("active", strikeNumber <= state.strikes);
  });
}

function addStrike() {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  state.strikes = state.strikes >= 3 ? 0 : state.strikes + 1;
  updateStrikes();

  if (state.strikes > 0) {
    strikeOverlay.classList.remove("show");
    window.requestAnimationFrame(() => {
      strikeOverlay.classList.add("show");
    });
    window.setTimeout(() => strikeOverlay.classList.remove("show"), 900);
  }
  syncAction("addStrike");
}

function awardBank(team) {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  state.scores[team] += bankTotal();
  renderScores();
  state.revealed = new Set();
  state.assigned = {};
  state.speedSelections = {};
  state.strikes = 0;
  renderBoard();
  syncAction("awardBank", { team });
}

function nudgeScore(team, amount) {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  state.scores[team] = Math.max(0, state.scores[team] + amount);
  renderScores();
  syncAction("nudgeScore", { team, amount });
}

function resetGame() {
  if (!hostMode || applyingRemoteState) {
    return;
  }

  state.roundIndex = 0;
  state.revealed = new Set();
  state.assigned = {};
  state.speedSelections = {};
  state.strikes = 0;
  state.scores = {
    teamA: 0,
    teamB: 0,
  };
  renderScores();
  renderBoard();
  syncAction("resetGame");
}

document.querySelector("#prevRound").addEventListener("click", () => goToRound(state.roundIndex - 1));
document.querySelector("#nextRound").addEventListener("click", () => goToRound(state.roundIndex + 1));
document.querySelector("#revealNext").addEventListener("click", revealNext);
document.querySelector("#revealAll").addEventListener("click", () => {
  if (!hostMode) {
    return;
  }
  if (isSpeedRound()) {
    return;
  }
  currentRound().answers.forEach((_, index) => state.revealed.add(index));
  state.assigned = {};
  renderBoard();
  syncAction("revealAll");
});
document.querySelector("#hideAll").addEventListener("click", () => {
  if (!hostMode) {
    return;
  }
  state.revealed = new Set();
  state.assigned = {};
  state.speedSelections = {};
  renderBoard();
  syncAction("hideAll");
});
document.querySelector("#toggleStrike").addEventListener("click", addStrike);
document.querySelector("#awardA").addEventListener("click", () => awardBank("teamA"));
document.querySelector("#awardB").addEventListener("click", () => awardBank("teamB"));
document.querySelector("#minusA").addEventListener("click", () => nudgeScore("teamA", -10));
document.querySelector("#plusA").addEventListener("click", () => nudgeScore("teamA", 10));
document.querySelector("#minusB").addEventListener("click", () => nudgeScore("teamB", -10));
document.querySelector("#plusB").addEventListener("click", () => nudgeScore("teamB", 10));
document.querySelector("#resetGame").addEventListener("click", resetGame);

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (!hostMode) {
    return;
  }
  if (key === " ") {
    event.preventDefault();
    revealNext();
  }
  if (key === "x") {
    addStrike();
  }
  if (key === "arrowright") {
    goToRound(state.roundIndex + 1);
  }
  if (key === "arrowleft") {
    goToRound(state.roundIndex - 1);
  }
  if (key === "a") {
    awardBank("teamA");
  }
  if (key === "b") {
    awardBank("teamB");
  }
});

renderRoundList();
renderScores();
renderBoard();
updateModeControls();

if (!chooserMode) {
  pollState();
  window.setInterval(pollState, hostMode ? 1400 : 500);
}
