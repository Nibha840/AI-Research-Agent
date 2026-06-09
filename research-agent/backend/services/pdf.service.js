const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const COLORS = {
  primary: "#1a1a2e",
  accent: "#4f46e5",
  accentLight: "#818cf8",
  text: "#1e293b",
  textMuted: "#64748b",
  border: "#e2e8f0",
  white: "#ffffff",
  bgLight: "#f8fafc",
  success: "#059669",
  warning: "#d97706",
};

const drawHorizontalLine = (doc, y, color = COLORS.border) => {
  doc.moveTo(50, y).lineTo(doc.page.width - 50, y).strokeColor(color).lineWidth(0.5).stroke();
};

const writeSection = (doc, title, content, options = {}) => {
  const { isArray = false, color = COLORS.accent } = options;

  doc.moveDown(0.5);

  // Section header bar
  doc
    .rect(50, doc.y, doc.page.width - 100, 24)
    .fill(color);

  doc
    .fillColor(COLORS.white)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(title.toUpperCase(), 60, doc.y - 18, {
      width: doc.page.width - 120,
    });

  doc.moveDown(1);

  if (isArray && Array.isArray(content)) {
    content.forEach((item, i) => {
      doc
        .fillColor(color)
        .font("Helvetica-Bold")
        .fontSize(9)
        .text(`${String(i + 1).padStart(2, "0")}`, 55, doc.y, { continued: false, width: 20 });

      doc
        .fillColor(COLORS.text)
        .font("Helvetica")
        .fontSize(10)
        .text(item, 80, doc.y - 12, {
          width: doc.page.width - 130,
          lineGap: 3,
        });
      doc.moveDown(0.4);
    });
  } else {
    doc
      .fillColor(COLORS.text)
      .font("Helvetica")
      .fontSize(10)
      .text(String(content), 55, doc.y, {
        width: doc.page.width - 110,
        lineGap: 5,
        align: "justify",
      });
  }

  doc.moveDown(0.5);
};

/**
 * Generates a formatted PDF research report.
 * @returns {Promise<{filePath: string, filename: string}>}
 */
const generatePDF = async (researchData) => {
  const { topic, analysis, sources, createdAt } = researchData;

  const pdfDir = path.resolve(process.env.PDF_STORAGE_PATH || "./storage/pdfs");
  fs.mkdirSync(pdfDir, { recursive: true });

  const filename = `research-${uuidv4().slice(0, 8)}.pdf`;
  const filePath = path.join(pdfDir, filename);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      bufferPages: true,
      margins: { top: 50, bottom: 60, left: 50, right: 50 },
      info: {
        Title: `Research Report: ${topic}`,
        Author: "AI Research Agent",
        Subject: topic,
        Creator: "Research Agent v1.0",
      },
    });

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // ─── COVER PAGE ───────────────────────────────────────────────────────────
    // Header bar
    doc.rect(0, 0, doc.page.width, 8).fill(COLORS.accent);

    doc.moveDown(2);

    // Logo/Brand area
    doc
      .fillColor(COLORS.primary)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("AI RESEARCH AGENT", 50, 60, { align: "center" });

    doc
      .fillColor(COLORS.accentLight)
      .font("Helvetica")
      .fontSize(9)
      .text("Powered by Gemini AI + Playwright", 50, 75, { align: "center" });

    // Decorative divider
    doc.moveDown(1.5);
    drawHorizontalLine(doc, doc.y, COLORS.accentLight);
    doc.moveDown(2);

    // Report title
    doc
      .fillColor(COLORS.primary)
      .font("Helvetica-Bold")
      .fontSize(26)
      .text("RESEARCH REPORT", 50, doc.y, { align: "center" });

    doc.moveDown(0.8);

    // Topic
    doc
      .fillColor(COLORS.accent)
      .font("Helvetica-Bold")
      .fontSize(18)
      .text(topic, 50, doc.y, { align: "center", width: doc.page.width - 100 });

    doc.moveDown(2);

    // Metadata box
    const metaY = doc.y;
    doc
      .roundedRect(100, metaY, doc.page.width - 200, 80, 8)
      .fillAndStroke(COLORS.bgLight, COLORS.border);

    const date = createdAt ? new Date(createdAt) : new Date();
    const formattedDate = date.toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric",
    });

    doc
      .fillColor(COLORS.textMuted)
      .font("Helvetica")
      .fontSize(9)
      .text("GENERATED ON", 115, metaY + 15)
      .text("SOURCES ANALYZED", doc.page.width / 2, metaY + 15)
      .fillColor(COLORS.text)
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(formattedDate, 115, metaY + 30)
      .text(`${sources?.length || 0} Websites`, doc.page.width / 2, metaY + 30)
      .fillColor(COLORS.textMuted)
      .font("Helvetica")
      .fontSize(9)
      .text("ANALYSIS TYPE", 115, metaY + 52)
      .fillColor(COLORS.text)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("Comprehensive AI Research", 115, metaY + 64);

    doc.moveDown(6);

    // Footer bar on cover
    doc.rect(0, doc.page.height - 8, doc.page.width, 8).fill(COLORS.accent);

    // ─── PAGE 2+: ANALYSIS CONTENT ────────────────────────────────────────────
    doc.addPage();
    doc.rect(0, 0, doc.page.width, 8).fill(COLORS.accent);
    doc.moveDown(0.5);

    // Page header
    doc
      .fillColor(COLORS.textMuted)
      .font("Helvetica")
      .fontSize(8)
      .text(`AI Research Report  ·  ${topic}  ·  ${formattedDate}`, 50, 20, {
        align: "right", width: doc.page.width - 100,
      });

    doc.moveDown(1);

    // Executive Summary
    writeSection(doc, "Executive Summary", analysis.executiveSummary, { color: COLORS.primary });

    // Key Findings
    writeSection(doc, "Key Findings", analysis.keyFindings, { isArray: true, color: COLORS.accent });

    // Industry Trends
    writeSection(doc, "Industry Trends", analysis.industryTrends, { isArray: true, color: "#0891b2" });

    // Major Companies
    writeSection(doc, "Major Companies & Players", analysis.majorCompanies, { isArray: true, color: "#7c3aed" });

    // Risks
    writeSection(doc, "Risks & Challenges", analysis.risks, { isArray: true, color: "#dc2626" });

    // Opportunities
    writeSection(doc, "Opportunities", analysis.opportunities, { isArray: true, color: COLORS.success });

    // Future Outlook
    writeSection(doc, "Future Outlook", analysis.futureOutlook, { color: "#0891b2" });

    // Conclusion
    writeSection(doc, "Conclusion", analysis.conclusion, { color: COLORS.primary });

    // Sources section
    doc.moveDown(0.5);
    writeSection(
      doc,
      "Sources & References",
      (sources || []).map((s) => `${s.title || "Untitled"} — ${s.url}`),
      { isArray: true, color: COLORS.textMuted }
    );

    // Footer on every page
    const pageCount = doc.bufferedPageRange().count;
    for (let i = 0; i < pageCount; i++) {
      doc.switchToPage(i);
      doc
        .rect(0, doc.page.height - 30, doc.page.width, 30)
        .fill(COLORS.primary);
      doc
        .fillColor(COLORS.white)
        .font("Helvetica")
        .fontSize(8)
        .text(
          `AI Research Agent  |  Confidential Research Report  |  Page ${i + 1} of ${pageCount}`,
          50, doc.page.height - 18,
          { align: "center", width: doc.page.width - 100 }
        );
    }

    doc.end();

    stream.on("finish", () => resolve({ filePath, filename }));
    stream.on("error", reject);
  });
};

module.exports = { generatePDF };
