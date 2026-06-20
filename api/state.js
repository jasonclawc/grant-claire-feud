const { getPublicState } = require("./_state");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  try {
    response.status(200).json(await getPublicState());
  } catch (error) {
    console.error(error);
    response.status(503).json({ error: "The game state is temporarily unavailable." });
  }
};
