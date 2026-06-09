/**
 * Cleans raw scraped text by removing noise, extra whitespace, and common boilerplate.
 */
const cleanText = (rawText) => {
  if (!rawText) return "";

  return rawText
    // Remove script/style content that may have leaked
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    // Remove HTML tags
    .replace(/<[^>]+>/g, " ")
    // Remove URLs
    .replace(/https?:\/\/[^\s]+/g, "")
    // Remove email addresses
    .replace(/[\w.-]+@[\w.-]+\.\w+/g, "")
    // Remove excessive whitespace and newlines
    .replace(/\s{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    // Remove common boilerplate phrases
    .replace(/cookie policy|privacy policy|terms of service|all rights reserved|copyright ©?[\d]*/gi, "")
    .replace(/subscribe to our newsletter|sign up for|click here|read more|learn more/gi, "")
    // Remove lines that are too short (likely navigation/UI elements)
    .split("\n")
    .filter((line) => line.trim().length > 40)
    .join("\n")
    .trim();
};

/**
 * Truncates combined content to stay within Gemini token limits (~30k chars safe).
 */
const truncateContent = (content, maxChars = 28000) => {
  if (content.length <= maxChars) return content;
  return content.substring(0, maxChars) + "\n\n[Content truncated for analysis...]";
};

module.exports = { cleanText, truncateContent };
