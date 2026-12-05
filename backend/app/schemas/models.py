"""Pydantic request and response schemas for PlayScope."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field


class AppInfo(BaseModel):
    app_id: str
    title: str
    developer: str | None = None
    score: float | None = None
    ratings: int | None = None
    reviews_count: int | None = None
    installs: str | None = None
    genre: str | None = None
    icon: str | None = None
    url: str | None = None
    description_summary: str | None = None


class SearchAppResult(BaseModel):
    app_id: str
    title: str
    developer: str | None = None
    score: float | None = None
    icon: str | None = None
    genre: str | None = None


class AnalyzeRequest(BaseModel):
    query: str = Field(..., min_length=1, description="App name, package ID, or Google Play Store URL")
    review_count: int = Field(default=250, ge=50, le=1000, description="Number of reviews to retrieve")
    n_topics: int = Field(default=5, ge=2, le=12, description="Number of topics for LSA and LDA")
    lang: str = Field(default="en", description="Language code for Play Store reviews")
    country: str = Field(default="us", description="Country code for Play Store reviews")


class CountBin(BaseModel):
    label: str
    count: int


class TermCount(BaseModel):
    term: str
    count: int


class TimeBucket(BaseModel):
    date: str
    count: int
    avg_rating: float | None = None


class EdaSummary(BaseModel):
    total_collected: int
    missing_content_count: int
    duplicate_count: int
    unique_non_empty_count: int
    avg_word_length: float
    median_word_length: float
    rating_distribution: list[CountBin]
    length_distribution: list[CountBin]
    reviews_over_time: list[TimeBucket]
    top_unigrams: list[TermCount]
    top_bigrams: list[TermCount]
    language_distribution: list[CountBin]


class VectorizerSample(BaseModel):
    sample_text: str
    cleaned_text: str
    bow_non_zero_terms: dict[str, int]
    tfidf_top_terms: dict[str, float]
    bow_vocab_size: int
    tfidf_vocab_size: int


class FeatureComparison(BaseModel):
    bow_math_summary: str
    tfidf_math_summary: str
    comparison_notes: list[str]
    samples: list[VectorizerSample]


class SentimentBreakdown(BaseModel):
    positive: int
    neutral: int
    negative: int
    positive_pct: float
    neutral_pct: float
    negative_pct: float
    weak_label_agreement_pct: float | None = None
    score_note: str


class ModelComparisonItem(BaseModel):
    model_name: str
    vectorizer: str
    accuracy: float
    precision_macro: float
    recall_macro: float
    macro_f1: float
    confusion_matrix: list[list[int]]
    labels: list[str]
    is_selected: bool = False


class TrainingReport(BaseModel):
    dataset_size: int
    train_size: int
    test_size: int
    apps_used: list[str]
    weak_label_note: str
    manual_eval_note: str
    manual_eval_subset_size: int | None = None
    manual_eval_macro_f1: float | None = None
    selected_model: str
    selected_vectorizer: str
    comparisons: list[ModelComparisonItem]


class TopicTerm(BaseModel):
    term: str
    weight: float


class RepresentativeReview(BaseModel):
    review_id: str
    text: str
    rating: int
    predicted_sentiment: str
    topic_score: float


class TopicItem(BaseModel):
    topic_id: int
    suggested_label: str
    top_terms: list[TopicTerm]
    representative_reviews: list[RepresentativeReview]
    sentiment_prevalence: dict[str, int]
    coherence_note: str


class TopicModellingResult(BaseModel):
    n_topics: int
    lsa_explanation: str
    lda_explanation: str
    lsa_topics: list[TopicItem]
    lda_topics: list[TopicItem]
    comparison_notes: list[str]


class AnalyzedReview(BaseModel):
    review_id: str
    user_name: str | None = None
    content: str
    cleaned_content: str
    rating: int
    thumbs_up: int = 0
    at: str | None = None
    app_version: str | None = None
    language: str | None = None
    predicted_sentiment: Literal["Positive", "Neutral", "Negative"]
    weak_star_label: Literal["Positive", "Neutral", "Negative"]
    lsa_topic_id: int | None = None
    lda_topic_id: int | None = None


class AnalyzeResponse(BaseModel):
    app: AppInfo
    eda: EdaSummary
    features: FeatureComparison
    sentiment: SentimentBreakdown
    training_report: TrainingReport | None = None
    topics: TopicModellingResult
    reviews: list[AnalyzedReview]
    metadata: dict[str, Any] = Field(default_factory=dict)


class PredictReviewRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Custom review text to classify")


class TermContribution(BaseModel):
    term: str
    tfidf: float
    weight: float


class PredictReviewResponse(BaseModel):
    raw_text: str
    cleaned_text: str
    predicted_sentiment: Literal["Positive", "Neutral", "Negative"]
    top_terms: list[TermContribution]
    note: str
