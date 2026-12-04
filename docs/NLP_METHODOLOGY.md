# PlayScope — NLP Methodology & Academic Reference

## 1. Text Preprocessing Pipeline
Raw Google Play Store reviews contain HTML entities, URLs, emojis, mixed casing, and contractions. PlayScope applies a deterministic preprocessing pipeline (`backend/app/services/preprocessing.py`):
1. **HTML & URL stripping**: Unescapes HTML entities and removes `http(s)` links and tags.
2. **Contraction expansion**: Normalizes negations (e.g., `can't` -> `can not`, `don't` -> `do not`) before punctuation removal.
3. **Negation-preserving stopword filtering**: Standard English stopwords are removed *except* negation tokens (`not`, `no`, `never`) because negations invert sentiment polarity.
4. **Canonical deduplication key**: Lowercased alphanumeric normalization detects exact and near-duplicate reviews (e.g., `"Great app!!"` vs `"great app"`).

## 2. Feature Extraction: Bag of Words vs. TF-IDF
Implemented in `backend/app/services/features.py`:
- **Bag of Words (`CountVectorizer`)**: Builds a sparse Document-Term Matrix $X$ where $X_{i,j} = \text{count}(t_j, d_i)$ over unigrams and bigrams `(1, 2)`. Preserves raw counts needed by probabilistic count models (Multinomial Naive Bayes, LDA).
- **TF-IDF (`TfidfVectorizer`)**: Weights term frequency by inverse document frequency:
  $$w(t, d) = \text{tf}(t, d) \cdot \left(\ln\frac{1 + N}{1 + \text{df}(t)} + 1\right)$$
  followed by $L_2$ row normalization. This downweights ubiquitous terms and emphasizes discriminative n-grams.

## 3. Sentiment Classification & Weak-Label Limitations
Implemented in `backend/app/services/sentiment.py` and trained via `backend/scripts/train_sentiment.py`:
- **Weak Proxy Labels**: Star ratings are mapped as `1–2 stars → Negative`, `3 stars → Neutral`, `4–5 stars → Positive`. Because star ratings can diverge from review text (e.g., 5-star reviews reporting a bug, or 3-star mixed feedback), a manually annotated subset is evaluated separately.
- **Leakage Prevention**: Near-duplicate reviews are removed *before* the stratified 80/20 train/test split, and vectorizers are fit on training data only.
- **Models Compared**: Multinomial Naive Bayes, Logistic Regression (`class_weight="balanced"`), and Linear Support Vector Machine (`LinearSVC`, `class_weight="balanced"`), each evaluated with both BoW and TF-IDF using Accuracy, Macro Precision, Macro Recall, Macro-F1, and Confusion Matrices.
- **No Uncalibrated Probabilities**: Discrete class predictions are returned; uncalibrated decision scores are intentionally not presented as confidence probabilities.

## 4. Dynamic Topic Modelling: LSA vs. LDA
Implemented in `backend/app/services/topics.py`:
- **LSA (`TruncatedSVD` on TF-IDF)**: Approximates the TF-IDF matrix via rank-$k$ SVD ($X \approx U_k \Sigma_k V_k^T$), capturing latent co-occurrence and reducing dimensionality.
- **LDA (`LatentDirichletAllocation` on BoW)**: Generative probabilistic model representing each review as a Dirichlet mixture over $K$ topics and each topic as a Dirichlet distribution over vocabulary words.
- **Interpretability Caveat**: Tentative labels are generated only from top terms; users should inspect top terms and representative reviews before assuming every cluster represents a coherent theme.
