const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.env.PORT || 4173);
const root = __dirname;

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

const state = {
  roundIndex: 0,
  revealed: [],
  assigned: {},
  speedSelections: {},
  strikes: 0,
  scores: {
    teamA: 0,
    teamB: 0,
  },
};

function normalizeRound(index) {
  return (index + roundPoints.length) % roundPoints.length;
}

function roundBank() {
  const points = roundPoints[state.roundIndex];
  if (isSpeedRound()) {
    return speedTotal();
  }
  return state.revealed.reduce((sum, index) => sum + (points[index] || 0), 0);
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

function applyAction(action) {
  if (action.type === "resetGame") {
    state.roundIndex = 0;
    state.revealed = [];
    state.assigned = {};
    state.speedSelections = {};
    state.strikes = 0;
    state.scores = {
      teamA: 0,
      teamB: 0,
    };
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

  if (action.type === "revealAll") {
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

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

function serveFile(request, response) {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);
  const pathname = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
  const filePath = path.normalize(path.join(root, pathname));

  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    const ext = path.extname(filePath);
    const contentType = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
    }[ext] || "application/octet-stream";

    response.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    response.end(data);
  });
}

const server = http.createServer((request, response) => {
  if (request.url.startsWith("/api/state")) {
    sendJson(response, 200, publicState());
    return;
  }

  if (request.url.startsWith("/api/action") && request.method === "POST") {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10000) {
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        applyAction(JSON.parse(body || "{}"));
        sendJson(response, 200, publicState());
      } catch {
        sendJson(response, 400, { error: "Invalid action" });
      }
    });
    return;
  }

  serveFile(request, response);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Grant & Claire Feud running at http://127.0.0.1:${port}/`);
});
