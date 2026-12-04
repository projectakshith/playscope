"use client";

import React, { useMemo, useState } from "react";
import { PixelListIcon } from "@/components/PixelIcons";
import type { AnalyzeResponse } from "@/types/analysis";

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReviewsExplorer({ data }: { data: AnalyzeResponse }) {
  const [sentimentFilter, setSentimentFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const filteredReviews = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return data.reviews.filter((r) => {
      if (sentimentFilter !== "ALL" && r.predicted_sentiment !== sentimentFilter) return false;
      if (q && !r.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.reviews, sentimentFilter, searchTerm]);

  const handleExportJson = () => {
    downloadBlob(
      JSON.stringify(data, null, 2),
      `${data.app.app_id}_playscope_analysis.json`,
      "application/json"
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "review_id",
      "rating",
      "predicted_sentiment",
      "weak_star_label",
      "language",
      "lda_topic_id",
      "lsa_topic_id",
      "at",
      "content",
      "cleaned_content",
    ];
    const escapeCsv = (val: unknown) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const rows = [
      headers.join(","),
      ...data.reviews.map((r) =>
        [
          r.review_id,
          r.rating,
          r.predicted_sentiment,
          r.weak_star_label,
          r.language,
          r.lda_topic_id,
          r.lsa_topic_id,
          r.at,
          r.content,
          r.cleaned_content,
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    downloadBlob(rows.join("\n"), `${data.app.app_id}_reviews.csv`, "text/csv;charset=utf-8;");
  };

  return (
    <section id="reviews" className="space-y-6 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] lowercase tracking-widest text-[#a1a1aa]">004</span>
          <h3 className="text-2xl font-semibold lowercase tracking-tight text-[#111111]">
            analyzed <PixelListIcon /> <span className="text-[#a1a1aa]">reviews &amp; export</span>
          </h3>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-full border border-[#e4e4e0] bg-white px-4 py-2 text-xs font-medium text-[#111111] transition hover:border-[#111111]"
          >
            Export CSV ↓
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="rounded-full bg-[#111111] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272a]"
          >
            Export JSON ↓
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#e4e4e0] bg-white p-4">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search review text..."
          className="min-w-[220px] flex-1 rounded-full border border-[#e4e4e0] bg-[#fafaf9] px-4 py-2 text-xs text-[#111111] placeholder-[#a1a1aa] focus:border-[#111111] focus:bg-white focus:outline-none"
        />
        <div className="flex flex-wrap gap-1.5 text-xs">
          {["ALL", "Positive", "Neutral", "Negative"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSentimentFilter(s)}
              className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                sentimentFilter === s
                  ? "bg-[#111111] text-white"
                  : "border border-[#e4e4e0] bg-white text-[#52525b] hover:border-[#111111]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[480px] overflow-y-auto rounded-3xl border border-[#e4e4e0] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 border-b border-[#e4e4e0] bg-[#fafaf9] font-mono text-[11px] lowercase text-[#a1a1aa]">
            <tr>
              <th className="p-4 font-medium">Rating</th>
              <th className="p-4 font-medium">Sentiment</th>
              <th className="p-4 font-medium">Topics</th>
              <th className="p-4 font-medium">Review ({filteredReviews.length})</th>
            </tr>
          </thead>
          <tbody>
            {filteredReviews.slice(0, 100).map((rev) => (
              <tr key={rev.review_id} className="border-b border-[#f0f0ec] align-top">
                <td className="p-4 font-mono font-medium text-[#111111] whitespace-nowrap">
                  {rev.rating} ★
                </td>
                <td className="p-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      rev.predicted_sentiment === "Positive"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : rev.predicted_sentiment === "Negative"
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        rev.predicted_sentiment === "Positive"
                          ? "bg-emerald-500"
                          : rev.predicted_sentiment === "Negative"
                          ? "bg-rose-500"
                          : "bg-amber-400"
                      }`}
                    />
                    {rev.predicted_sentiment}
                  </span>
                </td>
                <td className="p-4 whitespace-nowrap font-mono text-[11px] text-[#71717a]">
                  {rev.lda_topic_id ? `LDA #${rev.lda_topic_id}` : "—"} ·{" "}
                  {rev.lsa_topic_id ? `LSA #${rev.lsa_topic_id}` : "—"}
                </td>
                <td className="normal-case p-4 leading-relaxed text-[#111111]">{rev.content}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
