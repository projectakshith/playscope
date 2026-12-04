"use client";

import React, { useState } from "react";
import { PixelTagIcon } from "@/components/PixelIcons";
import type { TopicItem, TopicModellingResult } from "@/types/analysis";

const TOPIC_COLORS = [
  "bg-[#141413]",
  "bg-blue-600",
  "bg-violet-600",
  "bg-emerald-600",
  "bg-amber-500",
];

function TopicCard({ topic }: { topic: TopicItem }) {
  const pos = topic.sentiment_prevalence.Positive ?? 0;
  const neu = topic.sentiment_prevalence.Neutral ?? 0;
  const neg = topic.sentiment_prevalence.Negative ?? 0;
  const totalReviews = pos + neu + neg;
  const barTotal = Math.max(1, totalReviews);
  const leadReview = topic.representative_reviews[0];

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-[#e5e5e1] bg-white p-6 sm:p-7 space-y-5">
      {/* Top Row: Circular Index + Topic Label */}
      <div className="flex items-center justify-between gap-3">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs font-medium text-white ${
            TOPIC_COLORS[(topic.topic_id - 1) % TOPIC_COLORS.length]
          }`}
        >
          {String(topic.topic_id).padStart(2, "0")}
        </div>
        <span className="rounded-full border border-[#e5e5e1] bg-[#fafaf8] px-3.5 py-1 text-[11px] font-medium text-[#141413]">
          {topic.suggested_label}
        </span>
      </div>

      {/* Representative Review Quote (with its own label clearly attached) */}
      {leadReview ? (
        <div className="rounded-2xl border border-[#f0f0ec] bg-[#fafaf8] p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px] lowercase tracking-wider text-[#8c8c86]">
            <span>Sample Review</span>
            <span>
              {leadReview.rating}★ · {leadReview.predicted_sentiment}
            </span>
          </div>
          <p className="normal-case text-sm font-medium leading-snug text-[#141413]">
            &ldquo;{leadReview.text}&rdquo;
          </p>
        </div>
      ) : (
        <p className="text-xs text-[#8c8c86]">No representative review extracted.</p>
      )}

      {/* Weighted Terms */}
      <div className="flex flex-wrap gap-1.5">
        {topic.top_terms.slice(0, 6).map((t) => (
          <span
            key={t.term}
            className="rounded-full border border-[#e5e5e1] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#52524e]"
          >
            {t.term}{" "}
            <span className="font-mono text-[10px] text-[#8c8c86]">{t.weight.toFixed(2)}</span>
          </span>
        ))}
      </div>

      {/* Topic-Wide Sentiment Breakdown */}
      <div className="space-y-2 border-t border-[#f0f0ec] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-[#52524e]">
            Topic Split <span className="font-mono text-[#8c8c86]">({totalReviews} reviews)</span>
          </span>
          <div className="flex items-center gap-2.5 font-mono text-[10px] text-[#52524e]">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {pos} Pos
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              {neu} Neu
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              {neg} Neg
            </span>
          </div>
        </div>
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0ec]">
          <div className="bg-emerald-500" style={{ width: `${(pos / barTotal) * 100}%` }} />
          <div className="bg-amber-400" style={{ width: `${(neu / barTotal) * 100}%` }} />
          <div className="bg-rose-500" style={{ width: `${(neg / barTotal) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

export function TopicsSection({ topics }: { topics: TopicModellingResult }) {
  const [activeTab, setActiveTab] = useState<"lda" | "lsa">("lda");
  const activeTopics = activeTab === "lda" ? topics.lda_topics : topics.lsa_topics;

  return (
    <section id="topics" className="space-y-6 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 font-mono text-[10px] lowercase tracking-[0.2em] text-[#8c8c86]">
            003 · DISCOVERED THEMES
          </p>
          <h3 className="text-3xl font-semibold lowercase tracking-tight text-[#141413]">
            what users <PixelTagIcon /> <span className="font-normal text-[#8c8c86]">actually</span> say
          </h3>
        </div>

        <div className="inline-flex rounded-full border border-[#e5e5e1] bg-white p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("lda")}
            className={`rounded-full px-4 py-1.5 transition ${
              activeTab === "lda" ? "bg-[#141413] text-white" : "text-[#52524e] hover:text-[#141413]"
            }`}
          >
            LDA (BoW)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lsa")}
            className={`rounded-full px-4 py-1.5 transition ${
              activeTab === "lsa" ? "bg-[#141413] text-white" : "text-[#52524e] hover:text-[#141413]"
            }`}
          >
            LSA (TruncatedSVD)
          </button>
        </div>
      </div>

      {activeTopics.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeTopics.map((topic) => (
            <TopicCard key={`${activeTab}-${topic.topic_id}`} topic={topic} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-[#e5e5e1] bg-white p-8 text-center text-sm text-[#8c8c86]">
          Not enough non-empty reviews to extract reliable topics.
        </div>
      )}

      <div className="rounded-3xl border border-[#e5e5e1] bg-white p-5 text-xs leading-relaxed text-[#52524e]">
        <strong className="text-[#141413]">{activeTab === "lda" ? "LDA Note:" : "LSA Note:"}</strong>{" "}
        {activeTab === "lda" ? topics.lda_explanation : topics.lsa_explanation}
      </div>
    </section>
  );
}
