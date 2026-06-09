import React from "react";

const STATUS_CONFIG = {
  pending:       { label: "Pending",        color: "#64748b", bg: "#f1f5f9", dot: "#64748b" },
  scraping:      { label: "Scraping",       color: "#d97706", bg: "#fffbeb", dot: "#d97706", pulse: true },
  analyzing:     { label: "Analyzing",      color: "#7c3aed", bg: "#f5f3ff", dot: "#7c3aed", pulse: true },
  generating_pdf:{ label: "Generating PDF", color: "#0891b2", bg: "#f0f9ff", dot: "#0891b2", pulse: true },
  completed:     { label: "Completed",      color: "#059669", bg: "#f0fdf4", dot: "#059669" },
  failed:        { label: "Failed",         color: "#dc2626", bg: "#fef2f2", dot: "#dc2626" },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span
      className={`status-badge ${cfg.pulse ? "pulsing" : ""}`}
      style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.color + "33" }}
    >
      <span className="status-dot" style={{ background: cfg.dot }} />
      {cfg.label}
    </span>
  );
}
