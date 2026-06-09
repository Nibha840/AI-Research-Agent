# 🤖 AI Research Agent

A full-stack AI Research Agent that autonomously searches the web, extracts content with Playwright, analyzes it with Google Gemini AI, and generates downloadable PDF reports — all stored in MongoDB.

---

## 🏗️ Tech Stack

| Layer     | Technology                            |
|-----------|---------------------------------------|
| Frontend  | React.js                              |
| Backend   | Node.js + Express.js                  |
| Scraping  | Playwright (Chromium)                 |
| AI        | Google Gemini 1.5 Flash               |
| Database  | MongoDB + Mongoose                    |
| PDF       | PDFKit                                |

---

## 📁 Project Structure

```
research-agent/
├── backend/
│   ├── controllers/
│   │   ├── research.controller.js   # Orchestrates scrape → analyze → PDF
│   │   └── report.controller.js     # CRUD for reports + PDF download
│   ├── routes/
│   │   ├── research.routes.js
│   │   └── report.routes.js
│   ├── services/
│   │   ├── scraper.service.js       # Playwright web scraping
│   │   ├── gemini.service.js        # Gemini AI analysis
│   │   └── pdf.service.js           # PDFKit report generation
│   ├── models/
│   │   └── Research.model.js        # MongoDB schema
│   ├── utils/
│   │   ├── db.js                    # MongoDB connection
│   │   ├── errorHandler.js          # Global error handler
│   │   └── textCleaner.js           # Content cleaning utils
│   ├── storage/pdfs/                # Auto-created PDF storage
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── public/index.html
    ├── src/
    │   ├── pages/
    │   │   ├── Dashboard.js          # Main view: search + report list
    │   │   └── ReportDetail.js       # Full report with tabs
    │   ├── components/
    │   │   ├── StatusBadge.js        # Animated status pills
    │   │   └── ProgressIndicator.js  # Step-by-step progress
    │   ├── hooks/
    │   │   └── useResearch.js        # Polling hook for job status
    │   ├── utils/
    │   │   └── api.js                # Axios API client
    │   ├── App.js
    │   ├── App.css
    │   └── index.js
    └── package.json
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- Google Gemini API Key ([get one here](https://aistudio.google.com/app/apikey))

### 1. Clone & Setup Backend

```bash
cd backend
npm install
npx playwright install chromium

cp .env.example .env
# Edit .env and add your GEMINI_API_KEY and MONGODB_URI
```

### 2. Configure `.env`

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/research-agent
GEMINI_API_KEY=your_actual_key_here
PDF_STORAGE_PATH=./storage/pdfs
NODE_ENV=development
```

### 3. Start Backend

```bash
npm run dev   # or: node server.js
```

### 4. Setup & Start Frontend

```bash
cd ../frontend
npm install
npm start
```

Open **http://localhost:3000** in your browser.

---

## 🔄 How It Works

1. **User enters a topic** (e.g. "Quantum Computing 2024")
2. **Playwright launches headless Chromium**, searches Bing, visits top 6 URLs
3. **Content is extracted & cleaned** — boilerplate removed, article text preserved
4. **Gemini 1.5 Flash analyzes** the combined content and returns structured JSON:
   - Executive Summary, Key Findings, Industry Trends
   - Major Companies, Risks, Opportunities, Future Outlook, Conclusion
5. **PDFKit generates** a professional multi-page PDF report
6. **MongoDB stores** the topic, analysis, sources, and PDF path
7. **Dashboard displays** all reports — view details or download PDF

---

## 📡 API Endpoints

| Method | Endpoint                    | Description                      |
|--------|-----------------------------|----------------------------------|
| POST   | `/api/research/start`       | Start a new research job         |
| GET    | `/api/research/status/:id`  | Poll job status                  |
| GET    | `/api/reports`              | List all reports (paginated)     |
| GET    | `/api/reports/:id`          | Get full report with analysis    |
| GET    | `/api/reports/:id/download` | Download PDF                     |
| DELETE | `/api/reports/:id`          | Delete report + PDF file         |
| GET    | `/api/health`               | Health check                     |

---

## 🔧 Configuration Notes

- **Playwright blocks** images, fonts, CSS for faster scraping
- **Content is truncated** at 28,000 chars before sending to Gemini (token limit safety)
- **Background jobs**: `/research/start` responds immediately with job ID; frontend polls every 3s
- **PDF files** are stored in `backend/storage/pdfs/` — served statically at `/pdfs/`
- **Error recovery**: failed jobs are marked in DB with `errorMessage` field

---

## 🐛 Troubleshooting

**Playwright fails to launch:**
```bash
npx playwright install chromium
# On Linux: sudo apt-get install -y libgbm-dev
```

**Gemini API errors:**
- Ensure your API key is valid and has Gemini 1.5 Flash access
- Check quota limits at https://aistudio.google.com

**MongoDB connection issues:**
- Ensure MongoDB is running: `mongod --dbpath /data/db`
- Or use MongoDB Atlas and set `MONGODB_URI` to your Atlas connection string
