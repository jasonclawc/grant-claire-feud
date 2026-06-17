const { getPublicState } = require("./_state");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.status(200).json(await getPublicState());
};
