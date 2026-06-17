const { applyAction, publicState } = require("./_state");

module.exports = function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  applyAction(request.body || {});
  response.status(200).json(publicState());
};
