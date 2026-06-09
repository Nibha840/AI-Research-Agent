import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message = error.response?.data?.message || error.message || "An unexpected error occurred.";
    return Promise.reject(new Error(message));
  }
);

export const startResearch = (topic) => api.post("/research/start", { topic });
export const getResearchStatus = (id) => api.get(`/research/status/${id}`);
export const getAllReports = (page = 1) => api.get(`/reports?page=${page}&limit=10`);
export const getReportById = (id) => api.get(`/reports/${id}`);
export const deleteReport = (id) => api.delete(`/reports/${id}`);
export const getDownloadUrl = (id) => `/api/reports/${id}/download`;
export const downloadReportPDF = async (id, filename = "report.pdf") => {
  const response = await api.get(`/reports/${id}/download`, { responseType: "blob" });
  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};
