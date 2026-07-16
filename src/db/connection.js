const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const { DB_PATH } = require("./paths");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// WAL mode: readers don't block writers, better for a server process.
db.pragma("journal_mode = WAL");

// SQLite ships with foreign keys OFF by default for backwards compatibility.
// Without this line, the FOREIGN KEY constraint in schema.sql would be
// silently ignored — turn it on explicitly, every connection.
db.pragma("foreign_keys = ON");

module.exports = db;
