"""Exploratory Data Analysis (EDA) for collected Google Play Store reviews."""

from __future__ import annotations

from collections import Counter
from datetime import datetime
from typing import Any

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer

from app.schemas.models import CountBin, EdaSummary, TermCount, TimeBucket
from app.services.preprocessing import clean_text, detect_language, normalize_for_dedup


def _top_ngrams(texts: list[str], ngram_range: tuple[int, int], top_k: int = 12) -> list[TermCount]:
    non_empty = [t for t in texts if t.strip()]
    if not non_empty:
        return []
    vectorizer = CountVectorizer(ngram_range=ngram_range, max_features=2000, min_df=1)
    try:
        matrix = vectorizer.fit_transform(non_empty)
    except ValueError:
        return []
    counts = np.asarray(matrix.sum(axis=0)).ravel()
    vocab = vectorizer.get_feature_names_out()
    top_indices = np.argsort(counts)[::-1][:top_k]
    return [TermCount(term=str(vocab[i]), count=int(counts[i])) for i in top_indices if counts[i] > 0]


def compute_eda(raw_reviews: list[dict[str, Any]]) -> tuple[EdaSummary, list[dict[str, Any]]]:
    """Compute EDA metrics and return normalized review records with cleaned text & language."""
    total_collected = len(raw_reviews)
    missing_content_count = 0
    seen_dedup_keys: set[str] = set()
    duplicate_count = 0

    records: list[dict[str, Any]] = []
    word_lengths: list[int] = []
    ratings: list[int] = []
    languages: Counter[str] = Counter()
    dates_with_rating: list[tuple[datetime, int]] = []

    for idx, item in enumerate(raw_reviews):
        raw_content = item.get("content")
        if raw_content is None or not str(raw_content).strip():
            missing_content_count += 1
            continue

        content_str = str(raw_content).strip()
        dedup_key = normalize_for_dedup(content_str)
        if dedup_key in seen_dedup_keys:
            duplicate_count += 1
            continue
        seen_dedup_keys.add(dedup_key)

        cleaned = clean_text(content_str, remove_stopwords=True)
        rating = int(item.get("score") or 3)
        rating = max(1, min(5, rating))
        ratings.append(rating)

        word_count = len(content_str.split())
        word_lengths.append(word_count)

        lang = detect_language(content_str)
        languages[lang] += 1

        at_val = item.get("at")
        at_iso: str | None = None
        if isinstance(at_val, datetime):
            at_iso = at_val.isoformat()
            dates_with_rating.append((at_val, rating))
        elif isinstance(at_val, str) and at_val:
            try:
                parsed_dt = datetime.fromisoformat(at_val.replace("Z", "+00:00"))
                at_iso = parsed_dt.isoformat()
                dates_with_rating.append((parsed_dt, rating))
            except ValueError:
                at_iso = at_val

        records.append(
            {
                "review_id": str(item.get("reviewId") or f"rev_{idx}"),
                "user_name": item.get("userName"),
                "content": content_str,
                "cleaned_content": cleaned,
                "rating": rating,
                "thumbs_up": int(item.get("thumbsUpCount") or 0),
                "at": at_iso,
                "app_version": item.get("reviewCreatedVersion"),
                "language": lang,
            }
        )

    rating_counts = Counter(ratings)
    rating_distribution = [
        CountBin(label=f"{star} ★", count=int(rating_counts.get(star, 0)))
        for star in range(1, 6)
    ]

    length_bins = [
        ("1-5 words", 1, 5),
        ("6-15 words", 6, 15),
        ("16-30 words", 16, 30),
        ("31-60 words", 31, 60),
        ("61+ words", 61, 10**6),
    ]
    length_distribution = [
        CountBin(label=label, count=sum(1 for w in word_lengths if low <= w <= high))
        for label, low, high in length_bins
    ]

    avg_word_length = float(round(np.mean(word_lengths), 2)) if word_lengths else 0.0
    median_word_length = float(round(np.median(word_lengths), 2)) if word_lengths else 0.0

    # Reviews over time
    reviews_over_time: list[TimeBucket] = []
    if dates_with_rating:
        df_dates = pd.DataFrame(dates_with_rating, columns=["dt", "rating"])
        span_days = (df_dates["dt"].max() - df_dates["dt"].min()).days
        fmt = "%Y-%m" if span_days > 60 else "%Y-%m-%d"
        df_dates["bucket"] = df_dates["dt"].dt.strftime(fmt)
        grouped = (
            df_dates.groupby("bucket", as_index=False)
            .agg(count=("rating", "count"), avg_rating=("rating", "mean"))
            .sort_values("bucket")
        )
        reviews_over_time = [
            TimeBucket(
                date=str(row["bucket"]),
                count=int(row["count"]),
                avg_rating=round(float(row["avg_rating"]), 2),
            )
            for _, row in grouped.iterrows()
        ]

    cleaned_texts = [r["cleaned_content"] for r in records]
    top_unigrams = _top_ngrams(cleaned_texts, (1, 1), top_k=12)
    top_bigrams = _top_ngrams(cleaned_texts, (2, 2), top_k=12)

    language_distribution = [
        CountBin(label=lang, count=count)
        for lang, count in languages.most_common(8)
    ]

    summary = EdaSummary(
        total_collected=total_collected,
        missing_content_count=missing_content_count,
        duplicate_count=duplicate_count,
        unique_non_empty_count=len(records),
        avg_word_length=avg_word_length,
        median_word_length=median_word_length,
        rating_distribution=rating_distribution,
        length_distribution=length_distribution,
        reviews_over_time=reviews_over_time,
        top_unigrams=top_unigrams,
        top_bigrams=top_bigrams,
        language_distribution=language_distribution,
    )
    return summary, records
