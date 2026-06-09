import React, { useState, useEffect, useCallback } from "react";
import { getAllReports, deleteReport, downloadReportPDF } from "../utils/api";
import { useResearch } from "../hooks/useResearch";
import StatusBadge from "../components/StatusBadge";
import ProgressIndicator from "../components/ProgressIndicator";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard({ onOpenReport }) {
  const [topic, setTopic] = useState("");
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [justCompletedId, setJustCompletedId] = useState(null);

  const fetchReports = useCallback(async () => {
    try {
      const { data } = await getAllReports();
      setReports(data.data.reports);
    } catch (err) {
      console.error("Failed to fetch reports:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleComplete = useCallback(
    (id) => {
      setJustCompletedId(id);
      fetchReports();
    },
    [fetchReports]
  );

  const { isLoading, status, statusMessage, error, startResearch, reset } = useResearch(handleComplete);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setJustCompletedId(null);
    await startResearch(topic.trim());
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this report? This cannot be undone.")) return;
    setDeleteId(id);
    try {
      await deleteReport(id);
      setReports((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      alert("Failed to delete report.");
    } finally {
      setDeleteId(null);
    }
  };

  const STEP_ORDER = ["pending", "scraping", "analyzing", "generating_pdf", "completed"];
  const currentStep = STEP_ORDER.indexOf(status);

  return (
    <div className="dashboard">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <h1 className="brand-name">Research Agent</h1>
              <p className="brand-sub">Powered by Gemini AI + Playwright</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat-chip">
              <span className="stat-num">{reports.length}</span>
              <span className="stat-label">Reports</span>
            </div>
            <div className="stat-chip">
              <span className="stat-num">{reports.filter((r) => r.status === "completed").length}</span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
        </div>
      </header>

      <main className="main">
        {/* ── Research Input ── */}
        <section className="search-section">
          <div className="search-card">
            <div className="search-card-header">
              <h2>New Research</h2>
              <p>Enter any topic — our agent will search the web, extract insights, and generate a full report.</p>
            </div>
            <form onSubmit={handleSubmit} className="search-form">
              <div className="input-row">
                <input
                  type="text"
                  className="topic-input"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Quantum Computing 2024, Electric Vehicle Market, AI in Healthcare..."
                  disabled={isLoading}
                  maxLength={200}
                />
                <button type="submit" className="btn-primary" disabled={isLoading || !topic.trim()}>
                  {isLoading ? (
                    <>
                      <span className="spinner" />
                      Researching...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                      </svg>
                      Start Research
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Progress */}
            {isLoading && (
              <ProgressIndicator status={status} message={statusMessage} currentStep={currentStep} />
            )}

            {/* Error */}
            {error && (
              <div className="error-banner">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                {error}
                <button className="error-dismiss" onClick={reset}>✕</button>
              </div>
            )}

            {/* Success */}
            {justCompletedId && !isLoading && (
              <div className="success-banner">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20,6 9,17 4,12"/>
                </svg>
                Research complete! Your report is ready.
                <button className="btn-link" onClick={() => onOpenReport(justCompletedId)}>
                  View Report →
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ── Pipeline Steps ── */}
        <section className="pipeline-section">
          <h3 className="section-title">How It Works</h3>
          <div className="pipeline-steps">
            {[
              { icon: "🔍", label: "Web Search", desc: "Playwright searches & crawls top sources" },
              { icon: "🧹", label: "Extract & Clean", desc: "Strips boilerplate, extracts real content" },
              { icon: "🤖", label: "Gemini Analysis", desc: "AI generates structured insights" },
              { icon: "📄", label: "PDF Report", desc: "Professional report saved to dashboard" },
            ].map((step, i) => (
              <div key={i} className="pipeline-step">
                <div className="step-icon">{step.icon}</div>
                <div className="step-label">{step.label}</div>
                <div className="step-desc">{step.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Reports List ── */}
        <section className="reports-section">
          <h3 className="section-title">Research History</h3>
          {loading ? (
            <div className="loading-state">
              <div className="spinner large" />
              <p>Loading reports...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h4>No reports yet</h4>
              <p>Start your first research above to see results here.</p>
            </div>
          ) : (
            <div className="reports-grid">
              {reports.map((report) => (
                <div
                  key={report._id}
                  className={`report-card ${report.status === "completed" ? "clickable" : ""}`}
                  onClick={() => report.status === "completed" && onOpenReport(report._id)}
                >
                  <div className="report-card-header">
                    <h4 className="report-topic">{report.topic}</h4>
                    <StatusBadge status={report.status} />
                  </div>
                  <p className="report-preview">
                    {report.analysis?.executiveSummary
                      ? report.analysis.executiveSummary.substring(0, 140) + "..."
                      : report.status === "failed"
                      ? "This research job encountered an error."
                      : "Processing..."}
                  </p>
                  <div className="report-card-footer">
                    <span className="report-meta">
                      {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}
                    </span>
                    {report.sources?.length > 0 && (
                      <span className="report-meta">{report.sources.length} sources</span>
                    )}
                    {report.processingTimeMs && (
                      <span className="report-meta">{(report.processingTimeMs / 1000).toFixed(0)}s</span>
                    )}
                    <div className="report-actions" onClick={(e) => e.stopPropagation()}>
                      {report.status === "completed" && (
                        <a
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            downloadReportPDF(report._id, report.pdfFilename || "report.pdf").catch(() => alert("Download failed."));
                          }}
                          className="btn-icon btn-download"
                          title="Download PDF"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                          </svg>
                        </a>
                      )}
                      <button
                        className="btn-icon btn-delete"
                        title="Delete"
                        onClick={(e) => handleDelete(report._id, e)}
                        disabled={deleteId === report._id}
                      >
                        {deleteId === report._id ? (
                          <span className="spinner tiny" />
                        ) : (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                            <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
