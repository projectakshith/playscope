"""Dynamic topic modelling: LSA (TruncatedSVD on TF-IDF) and LDA (on BoW counts)."""

from __future__ import annotations

from collections import Counter
from typing import Any

import numpy as np
from sklearn.decomposition import LatentDirichletAllocation, TruncatedSVD
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer

from app.schemas.models import RepresentativeReview, TopicItem, TopicModellingResult, TopicTerm


def _infer_tentative_label(terms: list[str]) -> str:
    """Suggest a tentative human-readable label based on the top discovered terms."""
    if not terms:
        return "Unassigned Topic"
    return " / ".join(terms[:3]).title()


def _build_topic_items(
    doc_topic_matrix: np.ndarray,
    components: np.ndarray,
    vocab: np.ndarray,
    valid_records: list[dict[str, Any]],
    sentiments: list[str],
    top_n_terms: int = 8,
    top_n_reviews: int = 3,
    is_lsa: bool = False,
) -> tuple[list[TopicItem], dict[str, int]]:
    n_topics = components.shape[0]
    dominant_topics = np.argmax(np.abs(doc_topic_matrix) if is_lsa else doc_topic_matrix, axis=1)
    review_topic_map: dict[str, int] = {
        valid_records[i]["review_id"]: int(dominant_topics[i])
        for i in range(len(valid_records))
    }

    items: list[TopicItem] = []
    for t_idx in range(n_topics):
        weights = components[t_idx]
        # For LSA components, sort by absolute magnitude or positive weights; use positive-dominant orientation
        if is_lsa and np.abs(weights.min()) > weights.max():
            weights = -weights
            doc_scores = -doc_topic_matrix[:, t_idx]
        else:
            doc_scores = doc_topic_matrix[:, t_idx]

        top_term_indices = np.argsort(weights)[::-1][:top_n_terms]
        top_terms = [
            TopicTerm(term=str(vocab[j]), weight=round(float(weights[j]), 4))
            for j in top_term_indices
            if weights[j] > 0
        ]

        assigned_indices = [i for i in range(len(valid_records)) if dominant_topics[i] == t_idx]
        sentiment_counts = Counter(sentiments[i] for i in assigned_indices)
        sentiment_prevalence = {
            "Positive": int(sentiment_counts.get("Positive", 0)),
            "Neutral": int(sentiment_counts.get("Neutral", 0)),
            "Negative": int(sentiment_counts.get("Negative", 0)),
        }

        ranked_docs = sorted(
            range(len(valid_records)),
            key=lambda i: doc_scores[i],
            reverse=True,
        )[:top_n_reviews]

        rep_reviews: list[RepresentativeReview] = []
        for doc_i in ranked_docs:
            score = float(doc_scores[doc_i])
            if score <= 0:
                continue
            rec = valid_records[doc_i]
            preview = rec["content"]
            if len(preview) > 220:
                preview = preview[:217].rstrip() + "..."
            rep_reviews.append(
                RepresentativeReview(
                    review_id=rec["review_id"],
                    text=preview,
                    rating=rec["rating"],
                    predicted_sentiment=sentiments[doc_i],
                    topic_score=round(score, 4),
                )
            )

        term_names = [t.term for t in top_terms]
        coherence_note = (
            f"Assigned to {len(assigned_indices)} reviews. "
            "Inspect top terms and representative reviews before treating this cluster as a coherent theme."
        )
        items.append(
            TopicItem(
                topic_id=t_idx + 1,
                suggested_label=_infer_tentative_label(term_names),
                top_terms=top_terms,
                representative_reviews=rep_reviews,
                sentiment_prevalence=sentiment_prevalence,
                coherence_note=coherence_note,
            )
        )

    return items, review_topic_map


def run_topic_modelling(
    records: list[dict[str, Any]],
    sentiments: list[str],
    n_topics: int = 5,
) -> tuple[TopicModellingResult, dict[str, int], dict[str, int]]:
    """Run LSA (TruncatedSVD on TF-IDF) and LDA (on BoW counts) dynamically on app reviews."""
    lsa_explanation = (
        "Latent Semantic Analysis (LSA) applies Truncated Singular Value Decomposition (SVD) to the TF-IDF matrix "
        "X ≈ U_k Σ_k V_k^T, projecting sparse term vectors into a k-dimensional latent semantic space that captures "
        "term co-occurrence and synonymy while reducing noise."
    )
    lda_explanation = (
        "Latent Dirichlet Allocation (LDA) is a generative probabilistic model over Bag-of-Words counts. "
        "Each review is modelled as a Dirichlet mixture of K topics, and each topic as a Dirichlet distribution over the vocabulary."
    )
    comparison_notes = [
        "LSA uses orthogonal linear projections (TruncatedSVD) on TF-IDF and can produce negative weights, whereas LDA yields non-negative probability distributions over words.",
        "LDA topics are often more interpretable for discrete themes, while LSA is fast and effective at grouping correlated terms.",
        "Not every discovered topic is guaranteed to be meaningful—short or noisy app reviews can produce mixed or catch-all clusters.",
    ]

    valid_pairs = [
        (rec, sent)
        for rec, sent in zip(records, sentiments)
        if len(rec["cleaned_content"].split()) >= 2
    ]

    if len(valid_pairs) < 5:
        empty = TopicModellingResult(
            n_topics=0,
            lsa_explanation=lsa_explanation,
            lda_explanation=lda_explanation,
            lsa_topics=[],
            lda_topics=[],
            comparison_notes=comparison_notes,
        )
        return empty, {}, {}

    valid_records = [p[0] for p in valid_pairs]
    valid_sentiments = [p[1] for p in valid_pairs]
    docs = [r["cleaned_content"] for r in valid_records]

    tfidf_vec = TfidfVectorizer(ngram_range=(1, 2), max_features=3000, min_df=2, max_df=0.85)
    bow_vec = CountVectorizer(ngram_range=(1, 2), max_features=3000, min_df=2, max_df=0.85)

    try:
        tfidf_mat = tfidf_vec.fit_transform(docs)
        bow_mat = bow_vec.fit_transform(docs)
    except ValueError:
        tfidf_vec = TfidfVectorizer(ngram_range=(1, 1), max_features=2000, min_df=1)
        bow_vec = CountVectorizer(ngram_range=(1, 1), max_features=2000, min_df=1)
        tfidf_mat = tfidf_vec.fit_transform(docs)
        bow_mat = bow_vec.fit_transform(docs)

    effective_k = max(2, min(n_topics, tfidf_mat.shape[0] - 1, tfidf_mat.shape[1] - 1))
    if effective_k < 2:
        empty = TopicModellingResult(
            n_topics=0,
            lsa_explanation=lsa_explanation,
            lda_explanation=lda_explanation,
            lsa_topics=[],
            lda_topics=[],
            comparison_notes=comparison_notes,
        )
        return empty, {}, {}

    svd = TruncatedSVD(n_components=effective_k, random_state=42)
    lsa_doc_topic = svd.fit_transform(tfidf_mat)
    lsa_topics, lsa_map = _build_topic_items(
        doc_topic_matrix=lsa_doc_topic,
        components=svd.components_,
        vocab=tfidf_vec.get_feature_names_out(),
        valid_records=valid_records,
        sentiments=valid_sentiments,
        is_lsa=True,
    )

    lda = LatentDirichletAllocation(
        n_components=effective_k,
        max_iter=20,
        learning_method="batch",
        random_state=42,
    )
    lda_doc_topic = lda.fit_transform(bow_mat)
    lda_topics, lda_map = _build_topic_items(
        doc_topic_matrix=lda_doc_topic,
        components=lda.components_,
        vocab=bow_vec.get_feature_names_out(),
        valid_records=valid_records,
        sentiments=valid_sentiments,
        is_lsa=False,
    )

    result = TopicModellingResult(
        n_topics=effective_k,
        lsa_explanation=lsa_explanation,
        lda_explanation=lda_explanation,
        lsa_topics=lsa_topics,
        lda_topics=lda_topics,
        comparison_notes=comparison_notes,
    )
    return result, lsa_map, lda_map
