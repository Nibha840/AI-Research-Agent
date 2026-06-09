import React, { useState, useEffect } from "react";
import { getReportById, downloadReportPDF } from "../utils/api";
import { format } from "date-fns";

const Section = ({ title, icon, children, accent = "#4f46e5" }) => (
  <div className="report-section">
    <div className="section-header" style={{ borderLeftColor: accent }}>
      <span className="section-icon">{icon}</span>
      <h3>{title}</h3>
    </div>
    <div className="section-body">{children}</div>
  </div>
);

const ListItems = ({ items, accent = "#4f46e5" }) => (
  <ul className="finding-list">
    {(items || []).map((item, i) => (
      <li key={i} className="finding-item">
        <span className="finding-num" style={{ color: accent }}>{String(i + 1).padStart(2, "0")}</span>
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export default function ReportDetail({ reportId, onBack }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await getReportById(reportId);
        setReport(data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [reportId]);

  if (loading) {
    return (
      <div className="detail-loading">
        <div className="spinner large" />
        <p>Loading report...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="detail-error">
        <h3>Failed to load report</h3>
        <p>{error}</p>
        <button className="btn-primary" onClick={onBack}>← Back</button>
      </div>
    );
  }

  const { topic, analysis, sources, createdAt, processingTimeMs } = report;
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await downloadReportPDF(reportId, report.pdfFilename || "report.pdf");
    } catch (err) {
      alert("Failed to download PDF: " + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "findings", label: "Findings" },
    { id: "market", label: "Market" },
    { id: "sources", label: `Sources (${sources?.length || 0})` },
  ];

  return (
    <div className="detail-page">
      {/* ── Header ── */}
      <div className="detail-header">
        <div className="detail-header-inner">
          <button className="btn-back" onClick={onBack}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            Back to Dashboard
          </button>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleDownload();
            }}
            className="btn-primary"
            style={{ pointerEvents: downloading ? "none" : "auto", opacity: downloading ? 0.6 : 1 }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
            </svg>
            {downloading ? "Downloading..." : "Download PDF"}
          </a>
        </div>
      </div>

      <div className="detail-content">
        {/* ── Title block ── */}
        <div className="detail-title-block">
          <div className="detail-eyebrow">Research Report</div>
          <h1 className="detail-title">{topic}</h1>
          <div className="detail-meta-row">
            <span>📅 {format(new Date(createdAt), "MMMM d, yyyy · h:mm a")}</span>
            <span>🌐 {sources?.length || 0} sources analyzed</span>
            {processingTimeMs && <span>⚡ {(processingTimeMs / 1000).toFixed(1)}s processing time</span>}
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Tab Content ── */}
        <div className="tab-content">
          {activeTab === "overview" && (
            <>
              <Section title="Executive Summary" icon="📋" accent="#1a1a2e">
                <p className="prose">{analysis?.executiveSummary}</p>
              </Section>
              <Section title="Future Outlook" icon="🔭" accent="#0891b2">
                <p className="prose">{analysis?.futureOutlook}</p>
              </Section>
              <Section title="Conclusion" icon="✅" accent="#059669">
                <p className="prose">{analysis?.conclusion}</p>
              </Section>
            </>
          )}

          {activeTab === "findings" && (
            <>
              <Section title="Key Findings" icon="🎯" accent="#4f46e5">
                <ListItems items={analysis?.keyFindings} accent="#4f46e5" />
              </Section>
              <Section title="Risks & Challenges" icon="⚠️" accent="#dc2626">
                <ListItems items={analysis?.risks} accent="#dc2626" />
              </Section>
              <Section title="Opportunities" icon="🚀" accent="#059669">
                <ListItems items={analysis?.opportunities} accent="#059669" />
              </Section>
            </>
          )}

          {activeTab === "market" && (
            <>
              <Section title="Industry Trends" icon="📈" accent="#0891b2">
                <ListItems items={analysis?.industryTrends} accent="#0891b2" />
              </Section>
              <Section title="Major Companies & Players" icon="🏢" accent="#7c3aed">
                <ListItems items={analysis?.majorCompanies} accent="#7c3aed" />
              </Section>
            </>
          )}

          {activeTab === "sources" && (
            <Section title="Sources Analyzed" icon="🔗" accent="#64748b">
              <div className="sources-list">
                {(sources || []).map((s, i) => (
                  <div key={i} className="source-item">
                    <div className="source-num">{i + 1}</div>
                    <div className="source-details">
                      <a href={s.url} target="_blank" rel="noopener noreferrer" className="source-title">
                        {s.title || s.url}
                      </a>
                      <span className="source-url">{s.url}</span>
                      {s.contentLength && (
                        <span className="source-meta">{(s.contentLength / 1000).toFixed(1)}k chars extracted</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
