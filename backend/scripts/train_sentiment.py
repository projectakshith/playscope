"""Train and evaluate the reusable general-purpose Google Play sentiment classifier."""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.scraper import fetch_reviews  # noqa: E402
from app.services.sentiment import train_and_evaluate_models  # noqa: E402

TRAINING_APPS: list[tuple[str, str]] = [
    ("Minecraft", "com.mojang.minecraftpe"),
    ("Instagram", "com.instagram.android"),
    ("Spotify", "com.spotify.music"),
    ("WhatsApp", "com.whatsapp"),
    ("Google Maps", "com.google.android.apps.maps"),
    ("Duolingo", "com.duolingo"),
    ("Geometry Dash Lite", "com.robtopx.geometryjumplite"),
    ("Discord", "com.discord"),
]

# Manually annotated evaluation subset covering nuanced cases across categories
MANUAL_EVAL_SUBSET: list[tuple[str, str]] = [
    ("Love the offline playlists and audio quality, works flawlessly every commute.", "Positive"),
    ("Great navigation and accurate traffic alerts, saved me so much time today.", "Positive"),
    ("Super fun building worlds with friends, controls feel smooth on my tablet.", "Positive"),
    ("Clean interface and reliable messaging, never misses a notification.", "Positive"),
    ("App crashes every single time I open my stories after the latest update.", "Negative"),
    ("Battery drain is insane and login keeps failing with a network error.", "Negative"),
    ("Too many intrusive ads now, completely ruined the user experience.", "Negative"),
    ("Audio keeps stuttering and downloads vanish randomly. Very frustrating.", "Negative"),
    ("Good concept and nice design, but the recent update made loading slower.", "Neutral"),
    ("Works fine for basic messaging, though video calls lag on average wifi.", "Neutral"),
    ("Decent maps overall, some rural street names are outdated.", "Neutral"),
    ("Fun game when it runs, however matchmaking takes a while sometimes.", "Neutral"),
    ("Five stars because I love the brand, though the app freezes on startup.", "Negative"),
    ("Not bad at all, does what I need without being anything extraordinary.", "Neutral"),
    ("Best update so far! Faster search and dark mode looks crisp.", "Positive"),
]


def main() -> None:
    raw_texts: list[str] = []
    ratings: list[int] = []
    apps_used: list[str] = []

    print("Fetching multi-category Google Play Store reviews for reusable sentiment training...")
    for name, app_id in TRAINING_APPS:
        try:
            revs = fetch_reviews(app_id=app_id, count=500, lang="en", country="us")
            valid = [r for r in revs if r.get("content") and r.get("score")]
            for r in valid:
                raw_texts.append(str(r["content"]))
                ratings.append(int(r["score"]))
            apps_used.append(f"{name} ({len(valid)})")
            print(f"  - {name} ({app_id}): {len(valid)} reviews")
        except Exception as exc:
            print(f"  ! Warning: failed to fetch {name} ({app_id}): {exc}")

    if len(raw_texts) < 100:
        raise RuntimeError(
            f"Insufficient reviews collected ({len(raw_texts)}). Check network connectivity to Google Play Store."
        )

    manual_texts = [t for t, _ in MANUAL_EVAL_SUBSET]
    manual_labels = [lbl for _, lbl in MANUAL_EVAL_SUBSET]

    _, _, report = train_and_evaluate_models(
        raw_texts=raw_texts,
        ratings=ratings,
        apps_used=apps_used,
        manual_eval_texts=manual_texts,
        manual_eval_labels=manual_labels,
        save_artifacts=True,
    )

    print("\n=== Sentiment Model Comparison (Sorted by Macro-F1) ===")
    print(f"Dataset size (deduplicated): {report.dataset_size} | Train: {report.train_size} | Test: {report.test_size}")
    for item in report.comparisons:
        mark = " [SELECTED]" if item.is_selected else ""
        print(
            f"  {item.model_name:24s} | {item.vectorizer:6s} | "
            f"Acc={item.accuracy:.4f} | Prec={item.precision_macro:.4f} | "
            f"Rec={item.recall_macro:.4f} | Macro-F1={item.macro_f1:.4f}{mark}"
        )
    print(f"\nManual Eval Subset ({report.manual_eval_subset_size} samples) Macro-F1: {report.manual_eval_macro_f1}")
    print("Artifacts saved to backend/artifacts/.")


if __name__ == "__main__":
    main()
