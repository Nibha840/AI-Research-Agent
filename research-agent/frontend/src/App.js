import React, { useState } from "react";
import Dashboard from "./pages/Dashboard";
import ReportDetail from "./pages/ReportDetail";
import "./App.css";

function App() {
  const [view, setView] = useState("dashboard");
  const [selectedReportId, setSelectedReportId] = useState(null);

  const openReport = (id) => {
    setSelectedReportId(id);
    setView("detail");
  };

  const goBack = () => {
    setView("dashboard");
    setSelectedReportId(null);
  };

  return (
    <div className="app">
      {view === "dashboard" && <Dashboard onOpenReport={openReport} />}
      {view === "detail" && <ReportDetail reportId={selectedReportId} onBack={goBack} />}
    </div>
  );
}

export default App;
