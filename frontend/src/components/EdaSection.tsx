"use client";

import React from "react";
import { PixelChartIcon } from "@/components/PixelIcons";
import type { CountBin, EdaSummary } from "@/types/analysis";

function MinimalDistributionCard({
  title,
  items,
  accentColor,
}: {
  title: string;
  items: CountBin[];
  accentColor: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6">
      <h4 className="mb-4 font-mono text-[11px] uppercase tracking-wider text-[#71717a]">{title}</h4>
      <div className="space-y-3">
        {items.map((item) => {
          const pct = Math.round((item.count / max) * 100);
          return (
            <div key={item.label} className="flex items-center gap-3 text-xs">
              <span className="w-24 shrink-0 truncate font-medium text-[#52525b]">{item.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f0f0ec]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: accentColor }}
                />
              </div>
              <span className="w-10 text-right font-mono text-[11px] font-medium text-[#111111]">
                {item.count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function EdaSection({ eda }: { eda: EdaSummary }) {
  const maxTimeCount = Math.max(1, ...eda.reviews_over_time.map((b) => b.count));

  const kpis = [
    { label: "Collected reviews from Play Store", value: eda.total_collected },
    { label: "Unique non-empty reviews analyzed", value: eda.unique_non_empty_count },
    { label: "Exact & near-duplicates filtered", value: eda.duplicate_count },
    { label: "Missing or empty review bodies", value: eda.missing_content_count },
  ];

  return (
    <section id="eda" className="space-y-6 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#a1a1aa]">001</span>
          <h3 className="text-2xl font-semibold lowercase tracking-tight text-[#111111]">
            exploratory <PixelChartIcon /> <span className="text-[#a1a1aa]">data analysis</span>
          </h3>
        </div>
        <span className="font-mono text-xs text-[#71717a]">
          Avg {eda.avg_word_length} words · Median {eda.median_word_length} words
        </span>
      </div>

      {/* Architectural Split + 2x2 Hairline Grid */}
      <div className="grid overflow-hidden rounded-3xl border border-[#e4e4e0] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between border-b border-[#e4e4e0] p-7 lg:col-span-5 lg:border-b-0 lg:border-r">
          <h4 className="text-2xl font-semibold uppercase leading-[1.1] tracking-tight text-[#111111] sm:text-3xl">
            From raw reviews
            <br />
            to structured
            <br />
            signals.
          </h4>
          <p className="mt-8 max-w-sm text-xs leading-relaxed text-[#71717a]">
            Every review is stripped of HTML and URLs, normalized for negation-preserving stopword
            filtering, checked for language, and deduplicated before modeling.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:col-span-7">
          {kpis.map((kpi, idx) => (
            <div
              key={kpi.label}
              className={`flex min-h-[140px] flex-col justify-between p-6 ${
                idx % 2 === 0 ? "border-r border-[#e4e4e0]" : ""
              } ${idx < 2 ? "border-b border-[#e4e4e0]" : ""}`}
            >
              <span className="max-w-[170px] text-xs leading-snug text-[#71717a]">{kpi.label}</span>
              <span className="self-end text-4xl font-light tracking-tight text-[#111111]">
                {kpi.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MinimalDistributionCard
          title="Rating Distribution"
          items={eda.rating_distribution}
          accentColor="#f59e0b"
        />
        <MinimalDistributionCard
          title="Review Length (Words)"
          items={eda.length_distribution}
          accentColor="#2563eb"
        />
        <MinimalDistributionCard
          title="Detected Languages"
          items={eda.language_distribution}
          accentColor="#16a34a"
        />
      </div>

      {eda.reviews_over_time.length > 0 && (
        <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6">
          <h4 className="mb-4 font-mono text-[11px] uppercase tracking-wider text-[#71717a]">
            Review Volume Over Time
          </h4>
          <div className="flex h-36 items-end gap-2 overflow-x-auto pb-1">
            {eda.reviews_over_time.slice(-24).map((bucket) => {
              const heightPct = Math.max(8, Math.round((bucket.count / maxTimeCount) * 100));
              return (
                <div
                  key={bucket.date}
                  className="group flex min-w-[26px] flex-1 flex-col items-center gap-1.5"
                >
                  <span className="font-mono text-[10px] text-[#a1a1aa] group-hover:text-[#111111]">
                    {bucket.count}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[22px] rounded-t-md bg-[#111111] opacity-80 transition group-hover:bg-[#2563eb] group-hover:opacity-100"
                      style={{ height: `${heightPct}%` }}
                      title={`${bucket.date}: ${bucket.count} reviews (avg ${bucket.avg_rating ?? "N/A"} ★)`}
                    />
                  </div>
                  <span className="max-w-[44px] truncate font-mono text-[10px] text-[#a1a1aa]">
                    {bucket.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6">
          <h4 className="mb-4 font-mono text-[11px] uppercase tracking-wider text-[#71717a]">
            Frequent Unigrams
          </h4>
          <div className="flex flex-wrap gap-2">
            {eda.top_unigrams.map((t) => (
              <span
                key={t.term}
                className="rounded-full border border-[#e4e4e0] bg-[#fafaf9] px-3 py-1 text-xs font-medium text-[#111111]"
              >
                {t.term} <span className="font-mono text-[11px] text-[#a1a1aa]">{t.count}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#e4e4e0] bg-white p-6">
          <h4 className="mb-4 font-mono text-[11px] uppercase tracking-wider text-[#71717a]">
            Frequent Bigrams
          </h4>
          <div className="flex flex-wrap gap-2">
            {eda.top_bigrams.length > 0 ? (
              eda.top_bigrams.map((t) => (
                <span
                  key={t.term}
                  className="rounded-full border border-violet-200 bg-violet-50/70 px-3 py-1 text-xs font-medium text-violet-950"
                >
                  {t.term} <span className="font-mono text-[11px] text-violet-500">{t.count}</span>
                </span>
              ))
            ) : (
              <span className="text-xs text-[#a1a1aa]">No recurring bigrams found.</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
