export interface AppInfo {
  app_id: string;
  title: string;
  developer: string | null;
  score: number | null;
  ratings: number | null;
  reviews_count: number | null;
  installs: string | null;
  genre: string | null;
  icon: string | null;
  url: string | null;
  description_summary: string | null;
}

export interface CountBin {
  label: string;
  count: number;
}

export interface TermCount {
  term: string;
  count: number;
}

export interface TimeBucket {
  date: string;
  count: number;
  avg_rating: number | null;
}

export interface EdaSummary {
  total_collected: number;
  missing_content_count: number;
  duplicate_count: number;
  unique_non_empty_count: number;
  avg_word_length: number;
  median_word_length: number;
  rating_distribution: CountBin[];
  length_distribution: CountBin[];
  reviews_over_time: TimeBucket[];
  top_unigrams: TermCount[];
  top_bigrams: TermCount[];
  language_distribution: CountBin[];
}

export interface VectorizerSample {
  sample_text: string;
  cleaned_text: string;
  bow_non_zero_terms: Record<string, number>;
  tfidf_top_terms: Record<string, number>;
  bow_vocab_size: number;
  tfidf_vocab_size: number;
}

export interface FeatureComparison {
  bow_math_summary: string;
  tfidf_math_summary: string;
  comparison_notes: string[];
  samples: VectorizerSample[];
}

export interface SentimentBreakdown {
  positive: number;
  neutral: number;
  negative: number;
  positive_pct: number;
  neutral_pct: number;
  negative_pct: number;
  weak_label_agreement_pct: number | null;
  score_note: string;
}

export interface ModelComparisonItem {
  model_name: string;
  vectorizer: string;
  accuracy: number;
  precision_macro: number;
  recall_macro: number;
  macro_f1: number;
  confusion_matrix: number[][];
  labels: string[];
  is_selected: boolean;
}

export interface TrainingReport {
  dataset_size: number;
  train_size: number;
  test_size: number;
  apps_used: string[];
  weak_label_note: string;
  manual_eval_note: string;
  manual_eval_subset_size: number | null;
  manual_eval_macro_f1: number | null;
  selected_model: string;
  selected_vectorizer: string;
  comparisons: ModelComparisonItem[];
}

export interface TopicTerm {
  term: string;
  weight: number;
}

export interface RepresentativeReview {
  review_id: string;
  text: string;
  rating: number;
  predicted_sentiment: string;
  topic_score: number;
}

export interface TopicItem {
  topic_id: number;
  suggested_label: string;
  top_terms: TopicTerm[];
  representative_reviews: RepresentativeReview[];
  sentiment_prevalence: Record<string, number>;
  coherence_note: string;
}

export interface TopicModellingResult {
  n_topics: number;
  lsa_explanation: string;
  lda_explanation: string;
  lsa_topics: TopicItem[];
  lda_topics: TopicItem[];
  comparison_notes: string[];
}

export interface AnalyzedReview {
  review_id: string;
  user_name: string | null;
  content: string;
  cleaned_content: string;
  rating: number;
  thumbs_up: number;
  at: string | null;
  app_version: string | null;
  language: string | null;
  predicted_sentiment: "Positive" | "Neutral" | "Negative";
  weak_star_label: "Positive" | "Neutral" | "Negative";
  lsa_topic_id: number | null;
  lda_topic_id: number | null;
}

export interface AnalyzeResponse {
  app: AppInfo;
  eda: EdaSummary;
  features: FeatureComparison;
  sentiment: SentimentBreakdown;
  training_report: TrainingReport | null;
  topics: TopicModellingResult;
  reviews: AnalyzedReview[];
  metadata: Record<string, unknown>;
}
