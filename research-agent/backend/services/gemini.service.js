const { GoogleGenerativeAI } = require("@google/generative-ai");
const { truncateContent } = require("../utils/textCleaner");

let genAI = null;

const getClient = () => {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      throw new Error("GEMINI_API_KEY is not configured. Please add it to your .env file.");
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
};

const ANALYSIS_PROMPT = (topic, content) => `
You are a senior research analyst. Analyze the following web-scraped content about "${topic}" and produce a comprehensive, structured research report.

SCRAPED CONTENT:
${content}

Generate a detailed analysis in the following EXACT JSON structure. Be specific, insightful, and data-driven. Each array should have 4-7 items minimum.

{
  "executiveSummary": "3-4 paragraph comprehensive overview of the topic, current state, and significance",
  "keyFindings": [
    "Specific finding with supporting detail",
    "..."
  ],
  "industryTrends": [
    "Specific trend with context and evidence",
    "..."
  ],
  "majorCompanies": [
    "Company name and their role/significance in this space",
    "..."
  ],
  "risks": [
    "Specific risk with explanation of impact",
    "..."
  ],
  "opportunities": [
    "Specific opportunity with potential impact",
    "..."
  ],
  "futureOutlook": "2-3 paragraph forward-looking analysis covering next 3-5 years",
  "conclusion": "1-2 paragraph synthesis and final assessment"
}

IMPORTANT: Return ONLY valid JSON. No markdown, no backticks, no preamble.
`;

/**
 * Sends combined scraped content to Gemini for structured analysis.
 */
const analyzeWithGemini = async (topic, scrapedSources) => {
  const client = getClient();
  const primaryModelName = process.env.GEMINI_MODEL || "gemini-3.5-flash";

  // A robust list of fallback models to try if the primary model fails
  const fallbackModels = [
    primaryModelName,
    "gemini-2.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-2.5-flash-lite"
  ].filter((value, index, self) => self.indexOf(value) === index); // unique array preserving order

  // Combine all source content
  const combinedContent = scrapedSources
    .map((s, i) => `--- SOURCE ${i + 1}: ${s.title} (${s.url}) ---\n${s.content}`)
    .join("\n\n");

  const truncated = truncateContent(combinedContent, 28000);
  const prompt = ANALYSIS_PROMPT(topic, truncated);

  let result;
  let lastError;

  for (const modelName of fallbackModels) {
    const model = client.getGenerativeModel({ model: modelName });
    const retries = 2; // Try each model up to 2 times
    let delay = 1500;
    
    console.log(`[Gemini Service] Attempting analysis with model: ${modelName}`);
    
    let modelSuccess = false;
    for (let i = 0; i < retries; i++) {
      try {
        result = await model.generateContent(prompt);
        modelSuccess = true;
        break;
      } catch (err) {
        lastError = err;
        const isTransient = err.message.includes("503") || err.message.includes("Service Unavailable") || err.message.includes("429") || err.message.includes("Too Many Requests");
        if (isTransient && i < retries - 1) {
          console.warn(`[Gemini Service] Model ${modelName} transient error: ${err.message}. Retrying in ${delay}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
        } else {
          console.warn(`[Gemini Service] Model ${modelName} failed: ${err.message}.`);
          break;
        }
      }
    }
    
    if (modelSuccess && result) {
      console.log(`[Gemini Service] Successfully generated analysis using model: ${modelName}`);
      break;
    }
  }

  if (!result) {
    throw new Error(`All Gemini models failed. Last error: ${lastError ? lastError.message : "Unknown error"}`);
  }

  const responseText = result.response.text();

  // Parse JSON response
  const cleaned = responseText
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  let analysis;
  try {
    analysis = JSON.parse(cleaned);
  } catch (parseErr) {
    // Try to extract JSON from response
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      analysis = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("Gemini returned an invalid response format. Please try again.");
    }
  }

  // Validate required fields
  const required = ["executiveSummary", "keyFindings", "industryTrends", "majorCompanies", "risks", "opportunities", "futureOutlook", "conclusion"];
  for (const field of required) {
    if (!analysis[field]) {
      analysis[field] = field.includes("Summary") || field.includes("Outlook") || field.includes("conclusion")
        ? "Analysis not available for this section."
        : ["Data not available"];
    }
  }

  return analysis;
};

module.exports = { analyzeWithGemini };
