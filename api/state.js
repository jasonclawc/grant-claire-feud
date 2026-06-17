const { publicState } = require("./_state");

module.exports = function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.status(200).json(publicState());
};
