const express = require("express");
const controller = require("../controllers/beds.controller");

const router = express.Router();

router.get("/", controller.listBeds);
router.get("/:slug", controller.getBed);

module.exports = router;
