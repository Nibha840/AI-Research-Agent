require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const connectDB = require("./utils/db");
const researchRoutes = require("./routes/research.routes");
const reportRoutes = require("./routes/report.routes");
const { errorHandler } = require("./utils/errorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure storage directories exist
const pdfPath = process.env.PDF_STORAGE_PATH || "./storage/pdfs";
fs.mkdirSync(path.resolve(pdfPath), { recursive: true });

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve static PDFs
app.use("/pdfs", express.static(path.resolve(pdfPath)));

// Routes
app.use("/api/research", researchRoutes);
app.use("/api/reports", reportRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Global error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Research Agent API running on port ${PORT}`);
});

module.exports = app;
