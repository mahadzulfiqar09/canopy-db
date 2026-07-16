const express = require("express");
const db = require("../db/connection");

const router = express.Router();

/**
 * GET /api/health
 * Confirms both the process and the database connection are alive.
 */
router.get("/", (req, res) => {
  let dbStatus = "ok";
  try {
    db.prepare("SELECT 1").get();
  } catch (err) {
    dbStatus = "unreachable";
  }

  res.status(200).json({
    status: "ok",
    service: "canopy-db",
    database: dbStatus,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
