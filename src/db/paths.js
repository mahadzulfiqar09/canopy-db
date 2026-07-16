require("dotenv").config();
const path = require("path");

/**
 * Resolving the path is kept separate from opening the connection so that
 * `db:reset` can delete the file *before* anything touches it. Requiring
 * `connection.js` directly would create the file as a side effect.
 */
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : path.join(__dirname, "../../data/canopy.db");

module.exports = { DB_PATH };
