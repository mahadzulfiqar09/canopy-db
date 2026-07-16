const ApiError = require("../utils/ApiError");

/**
 * Simple API-key gate for mutating requests (POST / PUT / DELETE).
 * GET requests stay open. If no API_KEY is configured on the server,
 * write endpoints stay open too — convenient for local development,
 * not recommended beyond that.
 */
function requireApiKey(req, res, next) {
  const expected = process.env.API_KEY;
  const provided = req.header("x-api-key");

  if (!expected) return next();

  if (!provided || provided !== expected) {
    return next(ApiError.unauthorized("Missing or invalid x-api-key header."));
  }

  next();
}

module.exports = requireApiKey;
