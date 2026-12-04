"""End-to-end NLP analysis pipeline orchestrator for PlayScope."""

from __future__ import annotations

import json
import queue
import threading
from datetime import datetime, timezone
from typing import Iterator

from app.schemas.models import AnalyzeRequest, AnalyzeResponse, AnalyzedReview
from app.services.eda import compute_eda
from app.services.features import inspect_feature_representations
from app.services.scraper import fetch_reviews, resolve_app
from app.services.sentiment import predict_sentiment, rating_to_weak_sentiment
from app.services.topics import run_topic_modelling


def _build_response(
    request: AnalyzeRequest,
    app_info: object,
    eda_summary: object,
    feature_comparison: object,
    sentiment_breakdown: object,
    training_report: object,
    topics_result: object,
    records: list[dict],
    sentiments: list[str],
    lsa_map: dict[str, int],
    lda_map: dict[str, int],
) -> AnalyzeResponse:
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
        app=app_info,  # type: ignore[arg-type]
        eda=eda_summary,  # type: ignore[arg-type]
        features=feature_comparison,  # type: ignore[arg-type]
        sentiment=sentiment_breakdown,  # type: ignore[arg-type]
        training_report=training_report,  # type: ignore[arg-type]
        topics=topics_result,  # type: ignore[arg-type]
        reviews=analyzed_reviews,
        metadata={
            "analyzed_at_utc": datetime.now(timezone.utc).isoformat(),
            "requested_review_count": request.review_count,
            "lang": request.lang,
            "country": request.country,
        },
    )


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

    return _build_response(
        request,
        app_info,
        eda_summary,
        feature_comparison,
        sentiment_breakdown,
        training_report,
        topics_result,
        records,
        sentiments,
        lsa_map,
        lda_map,
    )


def run_analysis_pipeline_stream(request: AnalyzeRequest) -> Iterator[str]:
    """Stream NDJSON progress events through each real NLP stage."""
    event_q: queue.Queue[str | None] = queue.Queue()

    def emit(stage: str, status: str, detail: str, progress: int, payload: dict | None = None) -> None:
        msg: dict = {
            "stage": stage,
            "status": status,
            "detail": detail,
            "progress": progress,
        }
        if payload is not None:
            msg["payload"] = payload
        event_q.put(json.dumps(msg) + "\n")

    def worker() -> None:
        try:
            emit("html", "active", f"Fetching Play Store HTML for '{request.query}'...", 10)
            app_info = resolve_app(request.query, lang=request.lang, country=request.country)
            emit(
                "html",
                "done",
                f"Parsed lxml DOM → {app_info.title} ({app_info.app_id}) · {app_info.score or 'N/A'}★",
                22,
            )

            emit("scrape", "active", f"Extracting up to {request.review_count} reviews via batchexecute...", 28)

            def on_batch(cur: int, total: int) -> None:
                pct = 28 + int(24 * (cur / max(1, total)))
                emit("scrape", "active", f"Extracted {cur} / {total} reviews from Play Store...", pct)

            raw_reviews = fetch_reviews(
                app_id=app_info.app_id,
                count=request.review_count,
                lang=request.lang,
                country=request.country,
                on_batch=on_batch,
            )
            if not raw_reviews:
                raise ValueError(
                    f"No accessible reviews were returned for '{app_info.title}' ({app_info.app_id})."
                )
            emit("scrape", "done", f"Extracted {len(raw_reviews)} raw reviews", 54)

            emit("eda", "active", "Cleaning text, preserving negations, detecting languages & deduplicating...", 62)
            eda_summary, records = compute_eda(raw_reviews)
            emit(
                "eda",
                "done",
                f"{eda_summary.unique_non_empty_count} unique reviews ({eda_summary.duplicate_count} duplicates filtered)",
                70,
            )

            emit("features", "active", "Building BoW (CountVectorizer) & L2-normalized TF-IDF matrices...", 76)
            feature_comparison = inspect_feature_representations(records)
            vocab_sz = feature_comparison.samples[0].bow_vocab_size if feature_comparison.samples else 0
            emit("features", "done", f"Extracted unigram + bigram vectors ({vocab_sz} terms)", 82)

            emit("sentiment", "active", "Running saved Logistic Regression + TF-IDF classifier...", 86)
            sentiments, sentiment_breakdown, training_report = predict_sentiment(records)
            emit(
                "sentiment",
                "done",
                f"Classified {sentiment_breakdown.positive} Pos · {sentiment_breakdown.neutral} Neu · {sentiment_breakdown.negative} Neg",
                92,
            )

            emit("topics", "active", f"Fitting LSA (TruncatedSVD) & LDA ({request.n_topics} topics)...", 95)
            topics_result, lsa_map, lda_map = run_topic_modelling(
                records=records,
                sentiments=sentiments,
                n_topics=request.n_topics,
            )
            emit("topics", "done", f"Discovered {topics_result.n_topics} LSA & LDA topic clusters", 99)

            result = _build_response(
                request,
                app_info,
                eda_summary,
                feature_comparison,
                sentiment_breakdown,
                training_report,
                topics_result,
                records,
                sentiments,
                lsa_map,
                lda_map,
            )
            emit("complete", "done", "Analysis complete", 100, payload=result.model_dump())
        except Exception as exc:
            emit("error", "error", str(exc), 100)
        finally:
            event_q.put(None)

    threading.Thread(target=worker, daemon=True).start()

    while True:
        chunk = event_q.get()
        if chunk is None:
            break
        yield chunk
