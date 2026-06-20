const { applyAction } = require("./_state");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    response.status(200).json(await applyAction(request.body || {}));
  } catch (error) {
    console.error(error);
    response.status(503).json({ error: "The game could not sync. Please try again." });
  }
};
