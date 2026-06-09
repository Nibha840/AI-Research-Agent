const Research = require("../models/Research.model");
const { scrapeResearchContent } = require("../services/scraper.service");
const { analyzeWithGemini } = require("../services/gemini.service");
const { generatePDF } = require("../services/pdf.service");
const { createError } = require("../utils/errorHandler");

/**
 * POST /api/research/start
 * Initiates a new research job: scrape → analyze → PDF → save
 */
const startResearch = async (req, res, next) => {
  const { topic } = req.body;

  if (!topic || typeof topic !== "string" || topic.trim().length < 3) {
    return next(createError("Please provide a valid research topic (minimum 3 characters).", 400));
  }

  const startTime = Date.now();

  // Create initial record
  let research = await Research.create({ topic: topic.trim(), status: "pending" });

  // Respond immediately with the record ID so frontend can poll
  res.status(202).json({
    success: true,
    message: "Research job started",
    data: { id: research._id, status: research.status },
  });

  // ─── Background processing (fire-and-forget) ──────────────────────────────
  (async () => {
    try {
      // Step 1: Scraping
      await Research.findByIdAndUpdate(research._id, { status: "scraping" });
      const sources = await scrapeResearchContent(topic.trim());

      // Step 2: AI Analysis
      await Research.findByIdAndUpdate(research._id, {
        status: "analyzing",
        sources: sources.map(({ url, title, contentLength }) => ({ url, title, contentLength })),
      });
      const analysis = await analyzeWithGemini(topic.trim(), sources);

      // Step 3: PDF Generation
      await Research.findByIdAndUpdate(research._id, { status: "generating_pdf" });
      const { filePath, filename } = await generatePDF({
        topic: topic.trim(),
        analysis,
        sources,
        createdAt: research.createdAt,
      });

      // Step 4: Save final result
      const processingTimeMs = Date.now() - startTime;
      await Research.findByIdAndUpdate(research._id, {
        status: "completed",
        analysis,
        pdfPath: filePath,
        pdfFilename: filename,
        processingTimeMs,
      });

      console.log(`✅ Research completed: "${topic}" (${(processingTimeMs / 1000).toFixed(1)}s)`);
    } catch (err) {
      console.error(`❌ Research failed for "${topic}": ${err.message}`);
      await Research.findByIdAndUpdate(research._id, {
        status: "failed",
        errorMessage: err.message,
      }).catch(() => {});
    }
  })();
};

/**
 * GET /api/research/status/:id
 * Polls the status of a research job.
 */
const getResearchStatus = async (req, res, next) => {
  try {
    const research = await Research.findById(req.params.id).select(
      "status errorMessage processingTimeMs topic createdAt"
    );
    if (!research) return next(createError("Research job not found.", 404));
    res.json({ success: true, data: research });
  } catch (err) {
    next(err);
  }
};

module.exports = { startResearch, getResearchStatus };
