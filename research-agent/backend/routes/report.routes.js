const express = require("express");
const router = express.Router();
const { getAllReports, getReportById, downloadReport, deleteReport } = require("../controllers/report.controller");

router.get("/", getAllReports);
router.get("/:id", getReportById);
router.get("/:id/download", downloadReport);
router.delete("/:id", deleteReport);

module.exports = router;
