"use client";

import React, { useState } from "react";
import { PixelBotIcon } from "@/components/PixelIcons";
import { predictCustomReview, type PredictReviewResult } from "@/lib/api";

const SAMPLE_REVIEWS = [
  "love the offline playlists and smooth interface",
  "bring back old widget, full of unskippable ads",
  "it's ok but battery drain is noticeable",
];

export function ReviewTester() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<PredictReviewResult | null>(null);

  const runPredict = async (overrideText?: string) => {
    const target = (overrideText ?? text).trim();
    if (!target) return;
    setLoading(true);
    setError(null);
    try {
      const res = await predictCustomReview(target);
      setOutput(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-[#e5e5e1] bg-white p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] lowercase text-[#8c8c86]">live model playground</p>
          <h3 className="mt-1 text-2xl font-semibold lowercase tracking-tight text-[#141413]">
            test any <PixelBotIcon /> <span className="font-normal text-[#8c8c86]">review</span>
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_REVIEWS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setText(sample);
                runPredict(sample);
              }}
              className="rounded-full border border-[#e5e5e1] bg-[#fafaf8] px-3 py-1 text-[11px] lowercase text-[#52524e] transition hover:border-[#141413] hover:text-[#141413]"
            >
              sample {idx + 1}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runPredict();
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="type any review text to classify with logistic regression + tf-idf..."
          className="normal-case flex-1 rounded-full border border-[#e5e5e1] bg-[#fafaf8] px-5 py-3 text-sm text-[#141413] placeholder-[#a1a1aa] focus:border-[#141413] focus:bg-white focus:outline-none"
          required
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="inline-flex items-center justify-center gap-3 rounded-full bg-[#141413] px-6 py-3 text-xs font-medium lowercase text-white transition hover:bg-[#27272a] disabled:opacity-40"
        >
          <span>{loading ? "predicting..." : "predict sentiment"}</span>
          <span>→</span>
        </button>
      </form>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          {error}
        </div>
      )}

      {output && (
        <div className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[11px] lowercase text-[#8c8c86]">predicted:</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  output.predicted_sentiment === "Positive"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : output.predicted_sentiment === "Negative"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    output.predicted_sentiment === "Positive"
                      ? "bg-emerald-500"
                      : output.predicted_sentiment === "Negative"
                      ? "bg-rose-500"
                      : "bg-amber-400"
                  }`}
                />
                {output.predicted_sentiment}
              </span>
            </div>

            <span className="font-mono text-[11px] text-[#71717a]">
              cleaned: {output.cleaned_text || "(empty)"}
            </span>
          </div>

          {output.top_terms.length > 0 && (
            <div className="space-y-2 border-t border-[#e5e5e1] pt-3">
              <div className="font-mono text-[10px] lowercase text-[#8c8c86]">
                top contributing n-grams (tf-idf × learned weight)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {output.top_terms.map((item) => (
                  <span
                    key={item.term}
                    className="rounded-full border border-[#e5e5e1] bg-white px-3 py-1 font-mono text-[11px] text-[#141413]"
                  >
                    {item.term}{" "}
                    <span className={item.weight >= 0 ? "text-emerald-700" : "text-rose-700"}>
                      {item.weight >= 0 ? `+${item.weight.toFixed(3)}` : item.weight.toFixed(3)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
