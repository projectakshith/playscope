"use client";

import React, { useState } from "react";
import { PixelGridIcon } from "@/components/PixelIcons";
import type { FeatureComparison, SentimentBreakdown, TrainingReport } from "@/types/analysis";

export function SentimentSection({
  sentiment,
  features,
  trainingReport,
}: {
  sentiment: SentimentBreakdown;
  features: FeatureComparison;
  trainingReport: TrainingReport | null;
}) {
  const [sampleIdx, setSampleIdx] = useState(0);
  const currentSample = features.samples[sampleIdx];
  const selectedModelRow = trainingReport?.comparisons.find((c) => c.is_selected);

  return (
    <section id="sentiment" className="space-y-6 pt-2">
      <div>
        <span className="font-mono text-[11px] lowercase tracking-widest text-[#a1a1aa]">002</span>
        <h3 className="text-2xl font-semibold lowercase tracking-tight text-[#111111]">
          feature extraction &amp; <PixelGridIcon /> <span className="text-[#a1a1aa]">sentiment model</span>
        </h3>
      </div>

      {/* Sentiment Distribution */}
      <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-mono text-[11px] lowercase tracking-wider text-[#71717a]">
            Predicted Sentiment Breakdown
          </h4>
          {sentiment.weak_label_agreement_pct !== null && (
            <span className="rounded-full border border-[#e4e4e0] bg-[#fafaf9] px-3 py-1 text-xs font-medium text-[#52525b]">
              Star-Proxy Agreement: {sentiment.weak_label_agreement_pct}%
            </span>
          )}
        </div>

        <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#f0f0ec]">
          <div className="bg-emerald-500" style={{ width: `${sentiment.positive_pct}%` }} title="Positive" />
          <div className="bg-amber-400" style={{ width: `${sentiment.neutral_pct}%` }} title="Neutral" />
          <div className="bg-rose-500" style={{ width: `${sentiment.negative_pct}%` }} title="Negative" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4">
            <div className="flex items-center gap-2 text-xs text-[#71717a]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Positive</span>
            </div>
            <div className="mt-1.5 text-2xl font-light tracking-tight text-[#111111]">
              {sentiment.positive}{" "}
              <span className="font-mono text-xs text-[#a1a1aa]">({sentiment.positive_pct}%)</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4">
            <div className="flex items-center gap-2 text-xs text-[#71717a]">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>Neutral</span>
            </div>
            <div className="mt-1.5 text-2xl font-light tracking-tight text-[#111111]">
              {sentiment.neutral}{" "}
              <span className="font-mono text-xs text-[#a1a1aa]">({sentiment.neutral_pct}%)</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4">
            <div className="flex items-center gap-2 text-xs text-[#71717a]">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span>Negative</span>
            </div>
            <div className="mt-1.5 text-2xl font-light tracking-tight text-[#111111]">
              {sentiment.negative}{" "}
              <span className="font-mono text-xs text-[#a1a1aa]">({sentiment.negative_pct}%)</span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-[#71717a]">{sentiment.score_note}</p>
      </div>

      {/* Feature Extraction: BoW vs TF-IDF */}
      <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6 sm:p-7 space-y-5">
        <h4 className="font-mono text-[11px] lowercase tracking-wider text-[#71717a]">
          Representation Comparison · BoW vs. TF-IDF
        </h4>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4 text-xs leading-relaxed text-[#52525b]">
            <div className="mb-1.5 font-semibold text-[#111111]">Bag of Words (CountVectorizer)</div>
            {features.bow_math_summary}
          </div>
          <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4 text-xs leading-relaxed text-[#52525b]">
            <div className="mb-1.5 font-semibold text-[#111111]">TF-IDF (TfidfVectorizer)</div>
            {features.tfidf_math_summary}
          </div>
        </div>

        {features.samples.length > 0 && currentSample && (
          <div className="space-y-3 border-t border-[#f0f0ec] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#52525b]">
                Vector Inspection{" "}
                <span className="font-mono text-[11px] text-[#a1a1aa]">
                  (vocab {currentSample.bow_vocab_size})
                </span>
              </span>
              <div className="flex gap-1.5">
                {features.samples.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSampleIdx(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      idx === sampleIdx
                        ? "bg-[#111111] text-white"
                        : "border border-[#e4e4e0] bg-white text-[#52525b] hover:border-[#111111]"
                    }`}
                  >
                    Sample {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4 text-xs">
              <p className="normal-case text-[#111111]">
                <span className="lowercase font-mono text-[11px] text-[#a1a1aa]">raw · </span>
                {currentSample.sample_text}
              </p>
              <p className="mt-1.5 text-[#71717a]">
                <span className="font-mono text-[11px] lowercase text-[#a1a1aa]">Cleaned · </span>
                {currentSample.cleaned_text}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2 text-xs">
              <div className="rounded-2xl border border-[#e4e4e0] p-4">
                <div className="mb-2.5 font-mono text-[11px] lowercase tracking-wider text-[#71717a]">
                  BoW Non-Zero Counts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(currentSample.bow_non_zero_terms).map(([term, val]) => (
                    <span
                      key={term}
                      className="rounded-full border border-[#e4e4e0] bg-[#fafaf9] px-2.5 py-0.5 font-mono text-[11px] text-[#111111]"
                    >
                      {term}: {val}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-[#e4e4e0] p-4">
                <div className="mb-2.5 font-mono text-[11px] lowercase tracking-wider text-[#71717a]">
                  TF-IDF Top Weights
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(currentSample.tfidf_top_terms).map(([term, val]) => (
                    <span
                      key={term}
                      className="rounded-full border border-violet-200 bg-violet-50/70 px-2.5 py-0.5 font-mono text-[11px] text-violet-950"
                    >
                      {term}: {val}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reusable Model Comparison */}
      {trainingReport && (
        <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="font-mono text-[11px] lowercase tracking-wider text-[#71717a]">
              Cross-Category Classifier Benchmark ({trainingReport.dataset_size} Reviews)
            </h4>
            <p className="font-mono text-[11px] text-[#71717a]">
              Train {trainingReport.train_size} · Test {trainingReport.test_size}
              {trainingReport.manual_eval_macro_f1 !== null &&
                ` · Manual Eval Macro-F1 ${trainingReport.manual_eval_macro_f1}`}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e4e4e0] font-mono text-[11px] lowercase text-[#a1a1aa]">
                  <th className="py-2.5 pr-3 font-medium">Model</th>
                  <th className="py-2.5 pr-3 font-medium">Features</th>
                  <th className="py-2.5 pr-3 font-medium">Accuracy</th>
                  <th className="py-2.5 pr-3 font-medium">Macro Prec</th>
                  <th className="py-2.5 pr-3 font-medium">Macro Rec</th>
                  <th className="py-2.5 pr-3 font-medium">Macro F1</th>
                </tr>
              </thead>
              <tbody>
                {trainingReport.comparisons.map((row) => (
                  <tr
                    key={`${row.model_name}-${row.vectorizer}`}
                    className={`border-b border-[#f0f0ec] ${
                      row.is_selected ? "bg-[#fafaf9] font-semibold" : ""
                    }`}
                  >
                    <td className="py-2.5 pr-3 text-[#111111]">
                      {row.model_name}
                      {row.is_selected && (
                        <span className="ml-2 rounded-full bg-[#111111] px-2 py-0.5 font-mono text-[10px] font-medium text-white">
                          SELECTED
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-[#52525b]">{row.vectorizer}</td>
                    <td className="py-2.5 pr-3 font-mono">{row.accuracy.toFixed(4)}</td>
                    <td className="py-2.5 pr-3 font-mono">{row.precision_macro.toFixed(4)}</td>
                    <td className="py-2.5 pr-3 font-mono">{row.recall_macro.toFixed(4)}</td>
                    <td className="py-2.5 pr-3 font-mono text-[#111111]">{row.macro_f1.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedModelRow && (
            <div className="grid items-start gap-4 pt-2 md:grid-cols-2">
              <div className="rounded-2xl border border-[#e4e4e0] p-4 text-xs">
                <div className="mb-3 font-mono text-[11px] lowercase tracking-wider text-[#71717a]">
                  Confusion Matrix · {selectedModelRow.model_name} ({selectedModelRow.vectorizer})
                </div>
                <table className="w-full text-center">
                  <thead>
                    <tr className="font-mono text-[11px] text-[#a1a1aa]">
                      <th className="py-1 text-left font-normal">True \ Pred</th>
                      {selectedModelRow.labels.map((lbl) => (
                        <th key={lbl} className="py-1 font-normal">
                          {lbl}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedModelRow.confusion_matrix.map((rowVals, i) => (
                      <tr key={selectedModelRow.labels[i]} className="border-t border-[#f0f0ec]">
                        <td className="py-1.5 text-left font-medium text-[#52525b]">
                          {selectedModelRow.labels[i]}
                        </td>
                        {rowVals.map((val, j) => (
                          <td
                            key={j}
                            className={`py-1.5 font-mono ${
                              i === j ? "font-semibold text-[#111111]" : "text-[#a1a1aa]"
                            }`}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl border border-[#e4e4e0] bg-[#fafaf9] p-4 text-xs leading-relaxed text-[#52525b] space-y-2">
                <div className="font-mono text-[11px] lowercase tracking-wider text-[#111111]">
                  Methodological Caveats
                </div>
                <p>{trainingReport.weak_label_note}</p>
                <p>{trainingReport.manual_eval_note}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
