"""Feature extraction comparison: Bag of Words (CountVectorizer) vs TF-IDF."""

from __future__ import annotations

from typing import Any

import numpy as np
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer

from app.schemas.models import FeatureComparison, VectorizerSample


def inspect_feature_representations(records: list[dict[str, Any]], max_samples: int = 3) -> FeatureComparison:
    """Fit BoW and TF-IDF on cleaned reviews and inspect example feature vectors."""
    cleaned_docs = [r["cleaned_content"] for r in records if r["cleaned_content"].strip()]
    raw_docs = [r["content"] for r in records if r["cleaned_content"].strip()]

    bow_math = (
        "Bag of Words (CountVectorizer) builds a sparse Document-Term Matrix X where X[i, j] "
        "equals the raw frequency of n-gram j in document i (unigrams + bigrams). "
        "It treats text as an unordered multiset of tokens, meaning frequent generic words can dominate."
    )
    tfidf_math = (
        "TF-IDF (TfidfVectorizer) scales term frequency by inverse document frequency: "
        "w(t, d) = tf(t, d) * (ln((1 + N) / (1 + df(t))) + 1), followed by L2 row normalization. "
        "Terms appearing across many reviews are downweighted while discriminative terms are amplified."
    )
    comparison_notes = [
        "BoW preserves raw occurrence counts, which is required by generative count models like LDA and Multinomial Naive Bayes.",
        "TF-IDF normalizes document length and penalizes ubiquitous corpus terms, improving linear margin models like LinearSVC and Logistic Regression.",
        "Including bigrams (1, 2) captures negation and local phrases (e.g., 'not working', 'battery drain') lost in pure unigram models.",
    ]

    if not cleaned_docs:
        return FeatureComparison(
            bow_math_summary=bow_math,
            tfidf_math_summary=tfidf_math,
            comparison_notes=comparison_notes,
            samples=[],
        )

    bow_vec = CountVectorizer(ngram_range=(1, 2), max_features=3000, min_df=1)
    tfidf_vec = TfidfVectorizer(ngram_range=(1, 2), max_features=3000, min_df=1, sublinear_tf=True)

    bow_mat = bow_vec.fit_transform(cleaned_docs)
    tfidf_mat = tfidf_vec.fit_transform(cleaned_docs)

    bow_vocab = bow_vec.get_feature_names_out()
    tfidf_vocab = tfidf_vec.get_feature_names_out()

    # Pick diverse-length samples (up to max_samples)
    candidate_indices = [i for i, doc in enumerate(cleaned_docs) if len(doc.split()) >= 4]
    if not candidate_indices:
        candidate_indices = list(range(len(cleaned_docs)))
    step = max(1, len(candidate_indices) // max_samples)
    chosen = candidate_indices[::step][:max_samples]

    samples: list[VectorizerSample] = []
    for idx in chosen:
        bow_row = bow_mat[idx].toarray().ravel()
        nz_bow = np.where(bow_row > 0)[0]
        nz_bow_sorted = sorted(nz_bow, key=lambda j: bow_row[j], reverse=True)[:10]
        bow_dict = {str(bow_vocab[j]): int(bow_row[j]) for j in nz_bow_sorted}

        tfidf_row = tfidf_mat[idx].toarray().ravel()
        nz_tfidf = np.where(tfidf_row > 0)[0]
        nz_tfidf_sorted = sorted(nz_tfidf, key=lambda j: tfidf_row[j], reverse=True)[:10]
        tfidf_dict = {str(tfidf_vocab[j]): round(float(tfidf_row[j]), 4) for j in nz_tfidf_sorted}

        raw_preview = raw_docs[idx]
        if len(raw_preview) > 220:
            raw_preview = raw_preview[:217].rstrip() + "..."

        samples.append(
            VectorizerSample(
                sample_text=raw_preview,
                cleaned_text=cleaned_docs[idx],
                bow_non_zero_terms=bow_dict,
                tfidf_top_terms=tfidf_dict,
                bow_vocab_size=len(bow_vocab),
                tfidf_vocab_size=len(tfidf_vocab),
            )
        )

    return FeatureComparison(
        bow_math_summary=bow_math,
        tfidf_math_summary=tfidf_math,
        comparison_notes=comparison_notes,
        samples=samples,
    )
