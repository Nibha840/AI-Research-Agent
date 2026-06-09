const express = require("express");
const router = express.Router();
const { startResearch, getResearchStatus } = require("../controllers/research.controller");

router.post("/start", startResearch);
router.get("/status/:id", getResearchStatus);

module.exports = router;
