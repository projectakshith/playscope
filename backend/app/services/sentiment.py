"""Reusable sentiment classification: training, evaluation, persistence, and inference."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC

from app.schemas.models import ModelComparisonItem, SentimentBreakdown, TrainingReport
from app.services.preprocessing import clean_text, normalize_for_dedup

LABELS = ["Negative", "Neutral", "Positive"]
ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "sentiment_model.joblib"
VECTORIZER_PATH = ARTIFACTS_DIR / "vectorizer.joblib"
REPORT_PATH = ARTIFACTS_DIR / "training_report.json"


def rating_to_weak_sentiment(rating: int) -> str:
    """Map 1-5 star rating to weak proxy sentiment label."""
    if rating <= 2:
        return "Negative"
    if rating == 3:
        return "Neutral"
    return "Positive"


def train_and_evaluate_models(
    raw_texts: list[str],
    ratings: list[int],
    apps_used: list[str],
    manual_eval_texts: list[str] | None = None,
    manual_eval_labels: list[str] | None = None,
    save_artifacts: bool = True,
) -> tuple[Any, Any, TrainingReport]:
    """Train MNB, LogisticRegression, and LinearSVC across BoW and TF-IDF, preventing leakage."""
    seen_keys: set[str] = set()
    cleaned_docs: list[str] = []
    labels: list[str] = []

    for text, rating in zip(raw_texts, ratings):
        key = normalize_for_dedup(text)
        if not key or key in seen_keys:
            continue
        cleaned = clean_text(text, remove_stopwords=True)
        if not cleaned:
            continue
        seen_keys.add(key)
        cleaned_docs.append(cleaned)
        labels.append(rating_to_weak_sentiment(int(rating)))

    X_train, X_test, y_train, y_test = train_test_split(
        cleaned_docs,
        labels,
        test_size=0.2,
        random_state=42,
        stratify=labels,
    )

    vectorizer_configs = {
        "BoW": lambda: CountVectorizer(ngram_range=(1, 2), max_features=20000, min_df=1),
        "TF-IDF": lambda: TfidfVectorizer(ngram_range=(1, 2), max_features=20000, min_df=1, sublinear_tf=True),
    }

    model_factories = {
        "Multinomial Naive Bayes": lambda: MultinomialNB(alpha=0.5, fit_prior=False),
        "Logistic Regression": lambda: LogisticRegression(C=1.5, max_iter=1000, class_weight="balanced", random_state=42),
        "Linear SVM": lambda: LinearSVC(C=0.5, class_weight="balanced", max_iter=3000, random_state=42),
    }

    comparisons: list[ModelComparisonItem] = []
    best_score = -1.0
    best_model = None
    best_vectorizer = None
    best_model_name = ""
    best_vec_name = ""

    for vec_name, vec_factory in vectorizer_configs.items():
        vectorizer = vec_factory()
        X_train_vec = vectorizer.fit_transform(X_train)
        X_test_vec = vectorizer.transform(X_test)

        for model_name, model_factory in model_factories.items():
            clf = model_factory()
            clf.fit(X_train_vec, y_train)
            y_pred = clf.predict(X_test_vec)

            acc = float(accuracy_score(y_test, y_pred))
            prec = float(precision_score(y_test, y_pred, labels=LABELS, average="macro", zero_division=0))
            rec = float(recall_score(y_test, y_pred, labels=LABELS, average="macro", zero_division=0))
            macro_f1 = float(f1_score(y_test, y_pred, labels=LABELS, average="macro", zero_division=0))
            cm = confusion_matrix(y_test, y_pred, labels=LABELS).tolist()

            item = ModelComparisonItem(
                model_name=model_name,
                vectorizer=vec_name,
                accuracy=round(acc, 4),
                precision_macro=round(prec, 4),
                recall_macro=round(rec, 4),
                macro_f1=round(macro_f1, 4),
                confusion_matrix=cm,
                labels=LABELS,
                is_selected=False,
            )
            comparisons.append(item)

            if macro_f1 > best_score:
                best_score = macro_f1
                best_model = clf
                best_vectorizer = vectorizer
                best_model_name = model_name
                best_vec_name = vec_name

    for item in comparisons:
        if item.model_name == best_model_name and item.vectorizer == best_vec_name:
            item.is_selected = True

    manual_f1: float | None = None
    manual_size: int | None = None
    if manual_eval_texts and manual_eval_labels and best_model is not None and best_vectorizer is not None:
        cleaned_manual = [clean_text(t, remove_stopwords=True) for t in manual_eval_texts]
        X_manual = best_vectorizer.transform(cleaned_manual)
        manual_preds = best_model.predict(X_manual)
        manual_f1 = round(float(f1_score(manual_eval_labels, manual_preds, labels=LABELS, average="macro", zero_division=0)), 4)
        manual_size = len(manual_eval_labels)

    report = TrainingReport(
        dataset_size=len(cleaned_docs),
        train_size=len(X_train),
        test_size=len(X_test),
        apps_used=apps_used,
        weak_label_note=(
            "Training labels are weak proxies derived from star ratings (1-2: Negative, 3: Neutral, 4-5: Positive). "
            "Star ratings can diverge from text sentiment (e.g., 5-star reviews reporting bugs or 3-star mixed feedback)."
        ),
        manual_eval_note=(
            "A manually annotated subset of real app reviews is evaluated separately to verify generalization beyond noisy star proxies."
        ),
        manual_eval_subset_size=manual_size,
        manual_eval_macro_f1=manual_f1,
        selected_model=best_model_name,
        selected_vectorizer=best_vec_name,
        comparisons=sorted(comparisons, key=lambda c: c.macro_f1, reverse=True),
    )

    if save_artifacts and best_model is not None and best_vectorizer is not None:
        ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
        joblib.dump(best_model, MODEL_PATH)
        joblib.dump(best_vectorizer, VECTORIZER_PATH)
        REPORT_PATH.write_text(report.model_dump_json(indent=2), encoding="utf-8")

    return best_model, best_vectorizer, report


_cached_bundle: tuple[Any, Any, TrainingReport | None] | None = None


def load_sentiment_bundle() -> tuple[Any, Any, TrainingReport | None]:
    """Load the persisted sentiment model, vectorizer, and training report."""
    global _cached_bundle
    if _cached_bundle is not None:
        return _cached_bundle

    if not MODEL_PATH.exists() or not VECTORIZER_PATH.exists():
        raise FileNotFoundError(
            "Trained sentiment artifacts not found. Run `python scripts/train_sentiment.py` first."
        )

    model = joblib.load(MODEL_PATH)
    vectorizer = joblib.load(VECTORIZER_PATH)
    report: TrainingReport | None = None
    if REPORT_PATH.exists():
        report = TrainingReport.model_validate(json.loads(REPORT_PATH.read_text(encoding="utf-8")))

    _cached_bundle = (model, vectorizer, report)
    return _cached_bundle


def predict_sentiment(records: list[dict[str, Any]]) -> tuple[list[str], SentimentBreakdown, TrainingReport | None]:
    """Predict discrete sentiment classes for cleaned review records without fabricating probabilities."""
    model, vectorizer, report = load_sentiment_bundle()
    cleaned_texts = [r["cleaned_content"] if r["cleaned_content"].strip() else "neutral" for r in records]

    if not cleaned_texts:
        breakdown = SentimentBreakdown(
            positive=0,
            neutral=0,
            negative=0,
            positive_pct=0.0,
            neutral_pct=0.0,
            negative_pct=0.0,
            weak_label_agreement_pct=None,
            score_note="No reviews available for sentiment classification.",
        )
        return [], breakdown, report

    X = vectorizer.transform(cleaned_texts)
    preds = [str(p) for p in model.predict(X)]

    pos = sum(1 for p in preds if p == "Positive")
    neu = sum(1 for p in preds if p == "Neutral")
    neg = sum(1 for p in preds if p == "Negative")
    total = len(preds)

    weak_labels = [rating_to_weak_sentiment(r["rating"]) for r in records]
    agreements = sum(1 for pred, weak in zip(preds, weak_labels) if pred == weak)
    agreement_pct = round(100.0 * agreements / total, 2) if total else None

    breakdown = SentimentBreakdown(
        positive=pos,
        neutral=neu,
        negative=neg,
        positive_pct=round(100.0 * pos / total, 2),
        neutral_pct=round(100.0 * neu / total, 2),
        negative_pct=round(100.0 * neg / total, 2),
        weak_label_agreement_pct=agreement_pct,
        score_note=(
            "Predictions are discrete class assignments from the saved classifier. "
            "Uncalibrated margin/decision scores are intentionally omitted rather than presented as probabilities."
        ),
    )
    return preds, breakdown, report


def predict_single_review(text: str) -> dict[str, Any]:
    """Classify a single custom review and return top contributing n-grams."""
    model, vectorizer, _ = load_sentiment_bundle()
    cleaned = clean_text(text, remove_stopwords=True)
    vec_input = cleaned if cleaned.strip() else "neutral"
    X = vectorizer.transform([vec_input])
    pred = str(model.predict(X)[0])

    top_terms: list[dict[str, Any]] = []
    if hasattr(model, "coef_") and hasattr(model, "classes_"):
        classes = list(model.classes_)
        if pred in classes:
            c_idx = classes.index(pred)
            vocab = vectorizer.get_feature_names_out()
            nz = X.nonzero()[1]
            contribs = []
            for j in nz:
                tfidf_val = float(X[0, j])
                contrib = tfidf_val * float(model.coef_[c_idx, j])
                contribs.append((str(vocab[j]), round(tfidf_val, 4), round(contrib, 4)))
            contribs.sort(key=lambda item: abs(item[2]), reverse=True)
            top_terms = [
                {"term": term, "tfidf": tfidf_val, "weight": weight}
                for term, tfidf_val, weight in contribs[:8]
            ]

    return {
        "raw_text": text,
        "cleaned_text": cleaned,
        "predicted_sentiment": pred,
        "top_terms": top_terms,
        "note": "Discrete prediction from the saved model; linear term contributions are shown without uncalibrated probability scores.",
    }
