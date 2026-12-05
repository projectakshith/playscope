# playscope 
playstore review intelligence system

playScope is a general purpose academic NLP system and interactive web application that analyzes reviews for **any app or game** on the Google Play Store using lxml + RPC to perform EDA, BoW vs. TF-IDF comparison, sentiment classification, and dynamic LDA/LSA topic discovery for any app.

<img width="1856" height="883" alt="image" src="https://github.com/user-attachments/assets/7cf659e0-00f1-45c2-903a-6da668e44649" />
<img width="1853" height="852" alt="image" src="https://github.com/user-attachments/assets/07c553ea-9911-4c94-8ba4-8cf9c816d81b" />
<img width="1854" height="867" alt="image" src="https://github.com/user-attachments/assets/404725ae-d58c-483c-a38f-8389a5df8bde" />
<img width="1866" height="888" alt="image" src="https://github.com/user-attachments/assets/f41255cd-eb65-4efa-83a8-9e9429198543" />
<img width="1865" height="309" alt="image" src="https://github.com/user-attachments/assets/1bf5a354-f8de-4a83-8aa3-d1eb81e31d86" />

---

## Core Capabilities

| Stage | Description | Implementation |
| --- | --- | --- |
| **01 · HTML & DOM Parsing** | Resolves app names, package IDs, or Play Store URLs via `httpx` + `lxml` XPath | `backend/app/services/scraper.py` |
| **02 · Review Extraction** | Paginates up to 1,000 newest reviews via Play Store `batchexecute` RPC | `backend/app/services/scraper.py` |
| **03 · Preprocessing & EDA** | Negation-preserving cleaning, `langdetect`, deduplication, n-grams & timeline | `backend/app/services/preprocessing.py`, `eda.py` |
| **04 · Feature Extraction** | Compares Bag of Words (`CountVectorizer`) vs. `TfidfVectorizer` vectors | `backend/app/services/features.py` |
| **05 · Sentiment Model** | Reusable `Logistic Regression + TF-IDF` classifier + live review playground | `backend/app/services/sentiment.py` |
| **06 · Topic Discovery** | Dynamic per-app **LDA** (BoW) & **LSA** (`TruncatedSVD` on TF-IDF) | `backend/app/services/topics.py` |

---

## Sentiment Model Benchmark

Trained offline across **8 diverse app categories** (`Minecraft`, `Instagram`, `Spotify`, `WhatsApp`, `Google Maps`, `Duolingo`, `Geometry Dash Lite`, `Discord` → **3,012** deduplicated reviews, stratified **2,409 train / 603 test**):

| Model | Features | Accuracy | Macro-F1 |
| --- | --- | --- | --- |
| **Logistic Regression (Selected)** | **TF-IDF** | **0.7811** | **0.5569** |
| Linear SVM | TF-IDF | 0.8010 | 0.5415 |
| Linear SVM | BoW | 0.7894 | 0.5405 |
| Logistic Regression | BoW | 0.7778 | 0.5269 |
| Multinomial Naive Bayes | BoW | 0.7496 | 0.4981 |
| Multinomial Naive Bayes | TF-IDF | 0.7562 | 0.4972 |

See [docs/NLP_METHODOLOGY.md](docs/NLP_METHODOLOGY.md) for mathematical details, weak-label proxy caveats, and manual evaluation notes.

---

## Project Structure

```text
playscope/
├── backend/
│   ├── app/
│   │   ├── api/routes.py          # REST & NDJSON streaming endpoints
│   │   ├── schemas/models.py      # Pydantic request/response models
│   │   ├── services/              # Scraper, EDA, features, sentiment, topics
│   │   └── main.py                # FastAPI entrypoint & CORS config
│   ├── scripts/train_sentiment.py # Multi-category model training script
│   ├── artifacts/                 # Saved model, vectorizer & report
│   ├── tests/test_pipeline.py     # Pytest suite
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── app/page.tsx           # Landing, live pipeline & results view
│       ├── components/            # Modular UI & visualization components
│       ├── lib/                   # Streaming API client & offline demo data
│       └── types/analysis.ts      # TypeScript interfaces
└── docs/NLP_METHODOLOGY.md
```

---

## API Endpoints

- `GET /api/health` — Backend liveness check
- `GET /api/model/report` — Saved multi-category training & evaluation report
- `POST /api/analyze` — Synchronous full NLP pipeline
- `POST /api/analyze/stream` — Real-time NDJSON stream of stage progress + final analysis
- `POST /api/predict` — Live sentiment prediction & term contributions for custom review text

---

## Local Development

### 1. Backend (FastAPI)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js)
```powershell
cd frontend
npm run dev
```
Open `http://localhost:3000`. An offline **demo** mode is also built into the UI if the backend is offline.

### 3. Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

---

## Deployment

- **Backend (Render)**: Root Directory `backend` · Build `pip install -r requirements.txt` · Start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Frontend (Vercel)**: Root Directory `frontend` · Env `NEXT_PUBLIC_API_URL=https://playscope.onrender.com`
