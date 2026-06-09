import React from "react";

const STEPS = [
  { key: "pending",        label: "Init",       icon: "⚙️" },
  { key: "scraping",       label: "Scraping",   icon: "🌐" },
  { key: "analyzing",      label: "AI Analysis",icon: "🤖" },
  { key: "generating_pdf", label: "PDF",        icon: "📄" },
  { key: "completed",      label: "Done",       icon: "✅" },
];

export default function ProgressIndicator({ status, message, currentStep }) {
  return (
    <div className="progress-container">
      <div className="progress-steps">
        {STEPS.map((step, i) => {
          const done = i < currentStep;
          const active = i === currentStep;
          return (
            <React.Fragment key={step.key}>
              <div className={`progress-step ${done ? "done" : ""} ${active ? "active" : ""}`}>
                <div className="progress-step-circle">
                  {active ? <span className="spinner tiny white" /> : step.icon}
                </div>
                <span className="progress-step-label">{step.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`progress-connector ${done ? "done" : ""}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
      <p className="progress-message">{message}</p>
    </div>
  );
}
