"""FastAPI endpoints for PlayScope review intelligence."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.schemas.models import (
    AnalyzeRequest,
    AnalyzeResponse,
    PredictReviewRequest,
    PredictReviewResponse,
    SearchAppResult,
    TrainingReport,
)
from app.services.pipeline import run_analysis_pipeline, run_analysis_pipeline_stream
from app.services.scraper import search_apps
from app.services.sentiment import load_sentiment_bundle, predict_single_review

router = APIRouter(prefix="/api", tags=["playscope"])


@router.get("/health")
def health_check() -> dict[str, str]:
    """Liveness check endpoint."""
    return {"status": "ok", "service": "playscope-backend"}


@router.get("/apps/search", response_model=list[SearchAppResult])
def search_play_apps(
    q: str = Query(..., min_length=1, description="App name or keyword"),
    lang: str = Query(default="en"),
    country: str = Query(default="us"),
) -> list[SearchAppResult]:
    """Search Google Play Store apps by name."""
    try:
        return search_apps(query=q, lang=lang, country=country, n_hits=6)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Play Store search failed: {exc}") from exc


@router.get("/model/report", response_model=TrainingReport)
def get_training_report() -> TrainingReport:
    """Return the saved sentiment model training & comparison report."""
    try:
        _, _, report = load_sentiment_bundle()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    if report is None:
        raise HTTPException(status_code=404, detail="Training report not found.")
    return report


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze_app_reviews(payload: AnalyzeRequest) -> AnalyzeResponse:
    """Run the full NLP pipeline on an app name, package ID, or Play Store URL."""
    try:
        return run_analysis_pipeline(payload)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis pipeline failed: {exc}") from exc


@router.post("/analyze/stream")
def analyze_app_reviews_stream(payload: AnalyzeRequest) -> StreamingResponse:
    """Stream real-time NDJSON pipeline stage progress followed by the full AnalyzeResponse."""
    return StreamingResponse(
        run_analysis_pipeline_stream(payload),
        media_type="application/x-ndjson",
    )


@router.post("/predict", response_model=PredictReviewResponse)
def predict_custom_review(payload: PredictReviewRequest) -> PredictReviewResponse:
    """Classify a single custom review text using the saved sentiment model."""
    try:
        return PredictReviewResponse(**predict_single_review(payload.text))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}") from exc
