const mongoose = require("mongoose");

const researchSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: [true, "Topic is required"],
      trim: true,
      maxlength: [200, "Topic cannot exceed 200 characters"],
    },
    status: {
      type: String,
      enum: ["pending", "scraping", "analyzing", "generating_pdf", "completed", "failed"],
      default: "pending",
    },
    sources: [
      {
        url: String,
        title: String,
        contentLength: Number,
      },
    ],
    analysis: {
      executiveSummary: String,
      keyFindings: [String],
      industryTrends: [String],
      majorCompanies: [String],
      risks: [String],
      opportunities: [String],
      futureOutlook: String,
      conclusion: String,
    },
    pdfPath: {
      type: String,
      default: null,
    },
    pdfFilename: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    processingTimeMs: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
researchSchema.index({ createdAt: -1 });
researchSchema.index({ topic: "text" });

module.exports = mongoose.model("Research", researchSchema);
