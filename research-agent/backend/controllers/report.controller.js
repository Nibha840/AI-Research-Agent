const path = require("path");
const fs = require("fs");
const Research = require("../models/Research.model");
const { createError } = require("../utils/errorHandler");

/**
 * GET /api/reports
 * Returns paginated list of all research reports.
 */
const getAllReports = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      Research.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("topic status createdAt processingTimeMs sources pdfFilename analysis.executiveSummary"),
      Research.countDocuments(),
    ]);

    res.json({
      success: true,
      data: {
        reports,
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reports/:id
 * Returns full report details including analysis.
 */
const getReportById = async (req, res, next) => {
  try {
    const report = await Research.findById(req.params.id);
    if (!report) return next(createError("Report not found.", 404));
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reports/:id/download
 * Streams the PDF file for download.
 */
const downloadReport = async (req, res, next) => {
  try {
    const report = await Research.findById(req.params.id).select("pdfPath pdfFilename topic status");
    if (!report) return next(createError("Report not found.", 404));
    if (report.status !== "completed") return next(createError("Report is not yet ready for download.", 400));
    if (!report.pdfPath) return next(createError("PDF file not available.", 404));

    const absPath = path.resolve(report.pdfPath);
    if (!fs.existsSync(absPath)) {
      return next(createError("PDF file not found on server. It may have been deleted.", 404));
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${report.pdfFilename || "report.pdf"}"`);
    fs.createReadStream(absPath).pipe(res);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/reports/:id
 * Deletes a report and its associated PDF.
 */
const deleteReport = async (req, res, next) => {
  try {
    const report = await Research.findById(req.params.id);
    if (!report) return next(createError("Report not found.", 404));

    // Delete PDF file
    if (report.pdfPath) {
      const absPath = path.resolve(report.pdfPath);
      if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
    }

    await Research.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Report deleted successfully." });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllReports, getReportById, downloadReport, deleteReport };
