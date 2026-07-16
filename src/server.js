require("dotenv").config();

// Migrate must run — and be *called* — before anything else is required.
// Repository modules prepare their SQL statements as soon as they're
// require()'d, so requiring seed.js (which pulls in the beds repository)
// before the tables exist would fail with "no such table".
const migrate = require("./db/migrate");
migrate();

const seed = require("./db/seed");
seed();

const createApp = require("./app");

const PORT = process.env.PORT || 4000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Canopy DB listening on http://localhost:${PORT}`);
  console.log(`Health check:        http://localhost:${PORT}/api/health`);
  console.log(`Beds endpoint:       http://localhost:${PORT}/api/beds`);
  console.log(`Tasks endpoint:      http://localhost:${PORT}/api/tasks`);
});
