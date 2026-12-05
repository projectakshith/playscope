"""Unit and API tests for PlayScope backend NLP pipeline."""

from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.services.eda import compute_eda  # noqa: E402
from app.services.features import inspect_feature_representations  # noqa: E402
from app.services.preprocessing import clean_text, normalize_for_dedup  # noqa: E402
from app.services.scraper import extract_app_id_from_input  # noqa: E402
from app.services.sentiment import predict_sentiment  # noqa: E402
from app.services.topics import run_topic_modelling  # noqa: E402

client = TestClient(app)


def test_extract_app_id_from_url_and_package() -> None:
    url = "https://play.google.com/store/apps/details?id=com.mojang.minecraftpe&hl=en&gl=US"
    assert extract_app_id_from_input(url) == "com.mojang.minecraftpe"
    assert extract_app_id_from_input("com.spotify.music") == "com.spotify.music"
    assert extract_app_id_from_input("Minecraft") is None


def test_preprocessing_preserves_negation() -> None:
    cleaned = clean_text("This app is NOT working properly! https://example.com <br> Can't login.")
    assert "not" in cleaned.split()
    assert "working" in cleaned.split()
    assert "https" not in cleaned
    assert normalize_for_dedup("Great App!!") == normalize_for_dedup("great app")


def test_eda_features_sentiment_and_topics() -> None:
    now = datetime.now(timezone.utc)
    sample_reviews = [
        {"reviewId": "1", "content": "Love this game, smooth graphics and great controls!", "score": 5, "at": now},
        {"reviewId": "2", "content": "Crashes on startup after update, cannot open anything.", "score": 1, "at": now},
        {"reviewId": "3", "content": "Battery drain is high and login fails repeatedly.", "score": 1, "at": now},
        {"reviewId": "4", "content": "Good music streaming quality and offline playlists work well.", "score": 5, "at": now},
        {"reviewId": "5", "content": "Okay experience, navigation works fine but search is slow.", "score": 3, "at": now},
        {"reviewId": "6", "content": "Love this game, smooth graphics and great controls!", "score": 5, "at": now},  # dup
        {"reviewId": "7", "content": "   ", "score": 4, "at": now},  # missing/empty
        {"reviewId": "8", "content": "Audio stutters on bluetooth headphones during playback.", "score": 2, "at": now},
        {"reviewId": "9", "content": "Best app for daily commute and traffic alerts!", "score": 5, "at": now},
        {"reviewId": "10", "content": "Too many ads and slow loading screen on startup.", "score": 2, "at": now},
    ]

    eda_summary, records = compute_eda(sample_reviews)
    assert eda_summary.total_collected == 10
    assert eda_summary.missing_content_count == 1
    assert eda_summary.duplicate_count == 1
    assert eda_summary.unique_non_empty_count == 8

    features = inspect_feature_representations(records)
    assert len(features.samples) >= 1
    assert features.samples[0].bow_vocab_size > 0

    preds, breakdown, report = predict_sentiment(records)
    assert len(preds) == len(records)
    assert breakdown.positive + breakdown.neutral + breakdown.negative == len(records)
    assert report is not None

    topics_res, lsa_map, lda_map = run_topic_modelling(records, preds, n_topics=2)
    assert topics_res.n_topics == 2
    assert len(topics_res.lsa_topics) == 2
    assert len(topics_res.lda_topics) == 2
    assert len(lsa_map) > 0
    assert len(lda_map) > 0


def test_api_health_and_model_report() -> None:
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    report_res = client.get("/api/model/report")
    assert report_res.status_code == 200
    data = report_res.json()
    assert len(data["comparisons"]) == 6

    pred_res = client.post("/api/predict", json={"text": "love the offline mode, works great!"})
    assert pred_res.status_code == 200
    pred_data = pred_res.json()
    assert pred_data["predicted_sentiment"] == "Positive"
    assert len(pred_data["top_terms"]) > 0
