"use client";

import React from "react";

export interface StageState {
  id: string;
  num: string;
  title: string;
  status: "pending" | "active" | "done";
  detail: string;
}

export interface VisualTelemetry {
  activeStage: string;
  html?: {
    query?: string;
    phase?: string;
    title?: string;
    app_id?: string;
    score?: number | null;
    installs?: string | null;
    genre?: string | null;
  };
  scrape?: {
    collected?: number;
    total?: number;
    snippets?: string[];
  };
  eda?: {
    raw_sample?: string;
    cleaned_sample?: string;
    unique?: number;
    duplicates?: number;
  };
  features?: {
    bow?: Record<string, number>;
    tfidf?: Record<string, number>;
    vocab_size?: number;
  };
  sentiment?: {
    positive?: number;
    neutral?: number;
    negative?: number;
  };
  topics?: {
    labels?: string[];
  };
}

const STAGE_HEADLINES: Record<string, { title: string; muted: string }> = {
  html: { title: "Fetching & parsing", muted: "the store page." },
  scrape: { title: "Extracting", muted: "live user reviews." },
  eda: { title: "Cleaning &", muted: "structuring text." },
  features: { title: "Building BoW &", muted: "TF-IDF vectors." },
  sentiment: { title: "Predicting", muted: "review sentiment." },
  topics: { title: "Discovering", muted: "latent topics." },
};

function StageVisualBody({ telemetry }: { telemetry: VisualTelemetry }) {
  const stage = telemetry.activeStage;

  if (stage === "html") {
    return (
      <div key="html" className="animate-fade-slide grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Target Query
          </div>
          <div className="mt-4 text-lg font-medium tracking-tight text-[#141413]">
            {telemetry.html?.title ?? telemetry.html?.query ?? "Resolving..."}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Package ID (lxml)
          </div>
          <div className="mt-4 truncate font-mono text-sm text-[#141413]">
            {telemetry.html?.app_id ?? "Parsing DOM..."}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Store Snapshot
          </div>
          <div className="mt-4 text-2xl font-light tracking-tight text-[#141413]">
            {telemetry.html?.score ? `${telemetry.html.score} ★` : "Reading ds:5..."}
          </div>
        </div>
      </div>
    );
  }

  if (stage === "scrape") {
    return (
      <div key="scrape" className="animate-fade-slide grid gap-6 md:grid-cols-12 md:items-center">
        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 md:col-span-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Reviews Extracted
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-5xl font-light tracking-tight text-[#141413]">
              {telemetry.scrape?.collected ?? 0}
            </span>
            <span className="font-mono text-xs text-[#8c8c86]">
              / {telemetry.scrape?.total ?? "—"}
            </span>
          </div>
        </div>

        <div className="space-y-3 md:col-span-8">
          {(telemetry.scrape?.snippets ?? ["Paginating Play Store reviews..."]).map((snip, idx) => (
            <div
              key={`${snip.slice(0, 14)}-${idx}`}
              className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-white px-5 py-3.5 text-sm text-[#141413]"
            >
              &ldquo;{snip}&rdquo;
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stage === "eda") {
    return (
      <div key="eda" className="animate-fade-slide grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6">
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Raw Review Text
          </div>
          <p className="text-sm leading-relaxed text-[#52524e]">
            {telemetry.eda?.raw_sample || "Normalizing corpus..."}
          </p>
        </div>

        <div className="rounded-2xl border border-[#141413] bg-white p-6">
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#141413]">
            Cleaned &amp; Negation-Preserved Tokens
          </div>
          <p className="font-mono text-xs leading-relaxed text-[#141413]">
            {telemetry.eda?.cleaned_sample || "Tokenizing..."}
          </p>
        </div>
      </div>
    );
  }

  if (stage === "features") {
    return (
      <div key="features" className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 space-y-4">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
          <span>Top TF-IDF Feature Weights</span>
          <span>{telemetry.features?.vocab_size ?? "—"} vocab terms</span>
        </div>
        <div className="space-y-3">
          {Object.entries(telemetry.features?.tfidf ?? {}).map(([term, weight]) => (
            <div key={term} className="flex items-center gap-4 text-xs">
              <span className="w-32 truncate font-medium text-[#141413]">{term}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e5e5e1]">
                <div
                  className="h-full rounded-full bg-[#141413] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round(Number(weight) * 180))}%` }}
                />
              </div>
              <span className="w-12 text-right font-mono text-[#52524e]">
                {Number(weight).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stage === "sentiment") {
    return (
      <div key="sentiment" className="animate-fade-slide grid grid-cols-3 gap-4">
        {[
          { label: "Positive", val: telemetry.sentiment?.positive, dot: "bg-emerald-500" },
          { label: "Neutral", val: telemetry.sentiment?.neutral, dot: "bg-amber-400" },
          { label: "Negative", val: telemetry.sentiment?.negative, dot: "bg-rose-500" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6">
            <div className="flex items-center gap-2 text-xs text-[#71717a]">
              <span className={`h-2 w-2 rounded-full ${item.dot}`} />
              <span>{item.label}</span>
            </div>
            <div className="mt-3 text-4xl font-light tracking-tight text-[#141413]">
              {item.val ?? "—"}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div key="topics" className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 space-y-4">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
        Discovered Topic Clusters (LDA &amp; LSA)
      </div>
      <div className="flex flex-wrap gap-2.5">
        {(telemetry.topics?.labels ?? ["Fitting topic distributions..."]).map((lbl, idx) => (
          <span
            key={idx}
            className="animate-fade-slide rounded-full border border-[#e5e5e1] bg-white px-4 py-2 text-xs font-medium text-[#141413]"
          >
            {lbl}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PipelineLoader({
  stages,
  progress,
  telemetry,
}: {
  stages: StageState[];
  progress: number;
  telemetry: VisualTelemetry;
}) {
  const headline = STAGE_HEADLINES[telemetry.activeStage] ?? STAGE_HEADLINES.html;

  return (
    <section className="rounded-3xl border border-[#e5e5e1] bg-white p-7 sm:p-12 space-y-10">
      {/* Spacious Editorial Header (Image 2 Style) */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8c8c86]">
            Pipeline in Progress
          </p>
          <h2 className="text-3xl font-semibold leading-[1.1] tracking-tight text-[#141413] sm:text-4xl">
            {headline.title}{" "}
            <span className="font-normal text-[#a1a1aa]">{headline.muted}</span>
          </h2>
        </div>

        <div className="text-5xl font-light tracking-tight text-[#141413] sm:text-6xl">
          {progress}%
        </div>
      </div>

      {/* Minimalist Hairline Progress */}
      <div className="h-[2px] w-full overflow-hidden bg-[#f0f0ec]">
        <div
          className="h-full bg-[#141413] transition-all duration-700 ease-out"
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      {/* Clean Light Stage Canvas */}
      <StageVisualBody telemetry={telemetry} />

      {/* 6-Column Hairline Step Strip (Image 1 Style) */}
      <div className="grid divide-y divide-[#e5e5e1] border-t border-[#e5e5e1] pt-6 md:grid-cols-6 md:divide-x md:divide-y-0">
        {stages.map((stage) => {
          const isActive = stage.status === "active";
          const isDone = stage.status === "done";
          return (
            <div
              key={stage.id}
              className={`py-3 transition-opacity duration-300 md:px-4 md:first:pl-0 md:last:pr-0 ${
                isActive ? "opacity-100" : isDone ? "opacity-80" : "opacity-35"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] text-[#8c8c86]">
                <span>{stage.num}</span>
                <span>{isDone ? "✓" : isActive ? "●" : ""}</span>
              </div>
              <div className="mt-2 text-xs font-medium text-[#141413]">{stage.title}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
