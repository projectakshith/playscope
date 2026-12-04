"""Text cleaning, normalization, deduplication, and language detection."""

from __future__ import annotations

import html
import re
from typing import Iterable

from langdetect import DetectorFactory, LangDetectException, detect

DetectorFactory.seed = 42

URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
HTML_TAG_RE = re.compile(r"<[^>]+>")
NON_ALPHA_RE = re.compile(r"[^a-z\s]")
MULTISPACE_RE = re.compile(r"\s+")

# Standard English stopwords minus negation words that flip sentiment polarity.
STOPWORDS: frozenset[str] = frozenset(
    {
        "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
        "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
        "between", "both", "but", "by", "could", "did", "do", "does", "doing", "down",
        "during", "each", "few", "for", "from", "further", "had", "has", "have",
        "having", "he", "her", "here", "hers", "herself", "him", "himself", "his",
        "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just", "me",
        "more", "most", "my", "myself", "of", "off", "on", "once", "only", "or",
        "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she",
        "should", "so", "some", "such", "than", "that", "the", "their", "theirs",
        "them", "themselves", "then", "there", "these", "they", "this", "those",
        "through", "to", "too", "under", "until", "up", "very", "was", "we", "were",
        "what", "when", "where", "which", "while", "who", "whom", "why", "will",
        "with", "would", "you", "your", "yours", "yourself", "yourselves",
        # App-review filler words that add noise to topic models
        "app", "apps", "please", "pls", "im", "ive", "dont", "cant", "wont",
    }
)

CONTRACTIONS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bcan't\b", re.IGNORECASE), "can not"),
    (re.compile(r"\bwon't\b", re.IGNORECASE), "will not"),
    (re.compile(r"\bn't\b", re.IGNORECASE), " not"),
    (re.compile(r"\bi'm\b", re.IGNORECASE), "i am"),
    (re.compile(r"\bit's\b", re.IGNORECASE), "it is"),
    (re.compile(r"\bthat's\b", re.IGNORECASE), "that is"),
    (re.compile(r"\bthere's\b", re.IGNORECASE), "there is"),
    (re.compile(r"\bwhat's\b", re.IGNORECASE), "what is"),
    (re.compile(r"\b're\b", re.IGNORECASE), " are"),
    (re.compile(r"\b've\b", re.IGNORECASE), " have"),
    (re.compile(r"\b'll\b", re.IGNORECASE), " will"),
)


def clean_text(text: str | None, remove_stopwords: bool = True) -> str:
    """Clean and normalize raw review text for NLP vectorization."""
    if not text:
        return ""

    value = html.unescape(str(text))
    value = HTML_TAG_RE.sub(" ", value)
    value = URL_RE.sub(" ", value)
    value = value.lower()

    for pattern, replacement in CONTRACTIONS:
        value = pattern.sub(replacement, value)

    value = NON_ALPHA_RE.sub(" ", value)
    value = MULTISPACE_RE.sub(" ", value).strip()

    if not value:
        return ""

    tokens = value.split()
    if remove_stopwords:
        tokens = [tok for tok in tokens if tok not in STOPWORDS and len(tok) > 1]
    else:
        tokens = [tok for tok in tokens if len(tok) > 1]

    return " ".join(tokens)


def normalize_for_dedup(text: str | None) -> str:
    """Create a canonical normalized key for exact and near-duplicate detection."""
    if not text:
        return ""
    value = NON_ALPHA_RE.sub(" ", str(text).lower())
    return MULTISPACE_RE.sub(" ", value).strip()


def detect_language(text: str | None) -> str:
    """Detect ISO-639-1 language code safely; return 'unknown' for short/noisy text."""
    if not text or len(text.strip()) < 12:
        return "unknown"
    try:
        return detect(text)
    except LangDetectException:
        return "unknown"


def preprocess_batch(texts: Iterable[str | None]) -> list[str]:
    """Clean a batch of review strings."""
    return [clean_text(t, remove_stopwords=True) for t in texts]
