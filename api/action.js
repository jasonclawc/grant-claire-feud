const { applyAction } = require("./_state");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  response.status(200).json(await applyAction(request.body || {}));
};
