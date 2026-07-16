const fs = require("fs");
const { DB_PATH } = require("./paths");

for (const suffix of ["", "-wal", "-shm"]) {
  const filePath = DB_PATH + suffix;
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}
console.log(`Removed existing database file(s) at ${DB_PATH}`);

// Only require these *after* deleting the old file — requiring
// `connection.js` opens (and thereby creates) the database file.
// migrate() must also be *called* before seed.js is required, since
// the beds repository prepares its statements at require-time.
const migrate = require("./migrate");
migrate();

const seed = require("./seed");
seed();
console.log("Database re-created and seeded from scratch.");
