# PlayScope — Google Play Store Review Intelligence

PlayScope is a general-purpose academic NLP system and interactive web application that analyzes reviews for **any app or game** on the Google Play Store using a **Next.js** frontend and a **Python (FastAPI + scikit-learn)** backend.

## Project Structure

```text
playscope/
├── backend/
│   ├── app/
│   │   ├── api/routes.py          # FastAPI REST endpoints
│   │   ├── schemas/models.py      # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── scraper.py         # Play Store search, URL parsing, review fetching
│   │   │   ├── preprocessing.py   # Text cleaning, negation preservation, dedup, langdetect
│   │   │   ├── eda.py             # Exploratory Data Analysis metrics
│   │   │   ├── features.py        # BoW vs TF-IDF comparison & vector inspection
│   │   │   ├── sentiment.py       # Reusable sentiment training, eval, and inference
│   │   │   ├── topics.py          # Dynamic LSA (TruncatedSVD) & LDA topic modelling
│   │   │   └── pipeline.py        # End-to-end analysis orchestrator
│   │   └── main.py                # FastAPI app & CORS config
│   ├── scripts/train_sentiment.py # Multi-category sentiment model training script
│   ├── artifacts/                 # Saved model, vectorizer, and training_report.json
│   ├── tests/test_pipeline.py     # Unit & API tests
│   └── requirements.txt
├── frontend/                      # Next.js (App Router, TypeScript, Tailwind CSS)
│   └── src/
│       ├── app/page.tsx
│       ├── components/            # SearchForm, AppHeader, EdaSection, SentimentSection, TopicsSection, ReviewsExplorer
│       ├── lib/api.ts
│       └── types/analysis.ts
└── docs/NLP_METHODOLOGY.md
```

## Quick Start

### 1. Backend (Python / FastAPI)
```bash
cd backend
.\.venv\Scripts\activate
# Optional: re-train the reusable sentiment model across 6 Play Store categories
python scripts/train_sentiment.py
# Start API server
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js)
```bash
cd frontend
npm run dev
```
Open `http://localhost:3000`, enter any app name (e.g., `Minecraft`, `Instagram`, `Spotify`, `WhatsApp`, `PUBG Mobile`, `Google Maps`) or Google Play Store URL, and run the pipeline.

### 3. Run Tests
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
