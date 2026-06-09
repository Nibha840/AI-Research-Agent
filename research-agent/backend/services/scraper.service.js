const { chromium } = require("playwright");
const { cleanText } = require("../utils/textCleaner");

const SEARCH_ENGINES = [
  (topic) => `https://www.bing.com/search?q=${encodeURIComponent(topic + " research analysis 2024")}`,
];

const BLOCKED_DOMAINS = [
  "youtube.com", "twitter.com", "facebook.com", "instagram.com",
  "reddit.com", "pinterest.com", "tiktok.com", "linkedin.com",
  "amazon.com", "ebay.com", "etsy.com",
];

const isBlockedDomain = (url) => {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return BLOCKED_DOMAINS.some((d) => hostname.includes(d));
  } catch {
    return true;
  }
};

/**
 * Extracts top search result URLs from a Bing SERP page.
 */
const extractSearchLinks = async (page, maxLinks = 6) => {
  return await page.evaluate((max) => {
    const anchors = Array.from(document.querySelectorAll("li.b_algo h2 a, .b_algo a[href]"));
    return anchors
      .map((a) => a.href)
      .filter((href) => href.startsWith("http"))
      .slice(0, max);
  }, maxLinks);
};

/**
 * Extracts readable text content from an article page.
 */
const extractPageContent = async (page) => {
  return await page.evaluate(() => {
    // Prefer article/main content areas
    const selectors = ["article", "main", ".content", ".article-body", ".post-content", "#content", "body"];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText && el.innerText.length > 500) {
        return { title: document.title || "", text: el.innerText };
      }
    }
    return { title: document.title || "", text: document.body?.innerText || "" };
  });
};

/**
 * Main scraping function: searches topic and extracts content from top pages.
 */
const scrapeResearchContent = async (topic, onProgress = null) => {
  let browser = null;
  const results = [];

  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });

    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 800 },
    });

    const page = await context.newPage();

    // Block images, fonts, and media for faster loading
    await page.route("**/*", (route) => {
      const resourceType = route.request().resourceType();
      if (["image", "font", "media", "stylesheet"].includes(resourceType)) {
        route.abort();
      } else {
        route.continue();
      }
    });

    if (onProgress) onProgress("Searching the web...");

    // Navigate to search engine
    const searchUrl = SEARCH_ENGINES[0](topic);
    await page.goto(searchUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2000);

    // Extract search result links
    let links = await extractSearchLinks(page, 8);
    links = links.filter((url) => !isBlockedDomain(url)).slice(0, 6);

    if (links.length === 0) {
      throw new Error("No search results found. Please try a different topic.");
    }

    if (onProgress) onProgress(`Found ${links.length} sources. Extracting content...`);

    // Visit each link and extract content
    for (let i = 0; i < links.length; i++) {
      const url = links[i];
      try {
        if (onProgress) onProgress(`Reading source ${i + 1}/${links.length}...`);

        const articlePage = await context.newPage();

        // Block ads and trackers
        await articlePage.route("**/*", (route) => {
          const resourceType = route.request().resourceType();
          if (["image", "font", "media", "stylesheet"].includes(resourceType)) {
            route.abort();
          } else {
            route.continue();
          }
        });

        await articlePage.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
        await articlePage.waitForTimeout(1500);

        const { title, text } = await extractPageContent(articlePage);
        await articlePage.close();

        const cleaned = cleanText(text);

        if (cleaned.length > 300) {
          results.push({
            url,
            title: title.substring(0, 120),
            content: cleaned,
            contentLength: cleaned.length,
          });
        }
      } catch (pageErr) {
        console.warn(`[Scraper] Failed to scrape ${url}: ${pageErr.message}`);
      }
    }

    if (results.length === 0) {
      throw new Error("Could not extract content from any sources. Please try a more specific topic.");
    }

    return results;
  } finally {
    if (browser) await browser.close();
  }
};

module.exports = { scrapeResearchContent };
