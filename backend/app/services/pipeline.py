"""End-to-end NLP analysis pipeline orchestrator for PlayScope."""

from __future__ import annotations

from datetime import datetime, timezone

from app.schemas.models import AnalyzeRequest, AnalyzeResponse, AnalyzedReview
from app.services.eda import compute_eda
from app.services.features import inspect_feature_representations
from app.services.scraper import fetch_reviews, resolve_app
from app.services.sentiment import predict_sentiment, rating_to_weak_sentiment
from app.services.topics import run_topic_modelling


def run_analysis_pipeline(request: AnalyzeRequest) -> AnalyzeResponse:
    """Execute the full review intelligence pipeline for an app name or Play Store URL."""
    app_info = resolve_app(request.query, lang=request.lang, country=request.country)
    raw_reviews = fetch_reviews(
        app_id=app_info.app_id,
        count=request.review_count,
        lang=request.lang,
        country=request.country,
    )

    if not raw_reviews:
        raise ValueError(
            f"No accessible reviews were returned for '{app_info.title}' ({app_info.app_id}) "
            f"in lang={request.lang}, country={request.country}."
        )

    eda_summary, records = compute_eda(raw_reviews)
    feature_comparison = inspect_feature_representations(records)
    sentiments, sentiment_breakdown, training_report = predict_sentiment(records)
    topics_result, lsa_map, lda_map = run_topic_modelling(
        records=records,
        sentiments=sentiments,
        n_topics=request.n_topics,
    )

    analyzed_reviews: list[AnalyzedReview] = []
    for rec, pred_sent in zip(records, sentiments):
        rid = rec["review_id"]
        analyzed_reviews.append(
            AnalyzedReview(
                review_id=rid,
                user_name=rec["user_name"],
                content=rec["content"],
                cleaned_content=rec["cleaned_content"],
                rating=rec["rating"],
                thumbs_up=rec["thumbs_up"],
                at=rec["at"],
                app_version=rec["app_version"],
                language=rec["language"],
                predicted_sentiment=pred_sent,  # type: ignore[arg-type]
                weak_star_label=rating_to_weak_sentiment(rec["rating"]),  # type: ignore[arg-type]
                lsa_topic_id=(lsa_map[rid] + 1) if rid in lsa_map else None,
                lda_topic_id=(lda_map[rid] + 1) if rid in lda_map else None,
            )
        )

    return AnalyzeResponse(
        app=app_info,
        eda=eda_summary,
        features=feature_comparison,
        sentiment=sentiment_breakdown,
        training_report=training_report,
        topics=topics_result,
        reviews=analyzed_reviews,
        metadata={
            "analyzed_at_utc": datetime.now(timezone.utc).isoformat(),
            "requested_review_count": request.review_count,
            "lang": request.lang,
            "country": request.country,
        },
    )
