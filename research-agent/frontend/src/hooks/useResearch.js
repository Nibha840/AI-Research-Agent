import { useState, useRef, useCallback } from "react";
import { startResearch as apiStartResearch, getResearchStatus } from "../utils/api";

const STATUS_MESSAGES = {
  pending: "Initializing research job...",
  scraping: "Playwright is crawling the web and extracting content...",
  analyzing: "Gemini AI is analyzing the data and generating insights...",
  generating_pdf: "Compiling your professional PDF report...",
  completed: "Research complete!",
  failed: "Research failed.",
};

export const useResearch = (onComplete) => {
  const [state, setState] = useState({
    isLoading: false,
    jobId: null,
    status: null,
    statusMessage: "",
    error: null,
  });
  const pollRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const pollStatus = useCallback(
    (id) => {
      pollRef.current = setInterval(async () => {
        try {
          const { data } = await getResearchStatus(id);
          const job = data.data;

          setState((prev) => ({
            ...prev,
            status: job.status,
            statusMessage: STATUS_MESSAGES[job.status] || "Processing...",
          }));

          if (job.status === "completed") {
            stopPolling();
            setState((prev) => ({ ...prev, isLoading: false }));
            if (onComplete) onComplete(id);
          } else if (job.status === "failed") {
            stopPolling();
            setState((prev) => ({
              ...prev,
              isLoading: false,
              error: job.errorMessage || "Research failed. Please try again.",
            }));
          }
        } catch (err) {
          stopPolling();
          setState((prev) => ({ ...prev, isLoading: false, error: err.message }));
        }
      }, 3000);
    },
    [stopPolling, onComplete]
  );

  const startResearch = useCallback(
    async (topic) => {
      stopPolling();
      setState({ isLoading: true, jobId: null, status: "pending", statusMessage: STATUS_MESSAGES.pending, error: null });
      try {
        const { data } = await apiStartResearch(topic);
        const id = data.data.id;
        setState((prev) => ({ ...prev, jobId: id }));
        pollStatus(id);
      } catch (err) {
        setState({ isLoading: false, jobId: null, status: null, statusMessage: "", error: err.message });
      }
    },
    [stopPolling, pollStatus]
  );

  const reset = useCallback(() => {
    stopPolling();
    setState({ isLoading: false, jobId: null, status: null, statusMessage: "", error: null });
  }, [stopPolling]);

  return { ...state, startResearch, reset };
};
