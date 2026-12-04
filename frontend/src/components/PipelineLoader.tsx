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
  html: { title: "Fetching & parsing", muted: "Play Store HTML." },
  scrape: { title: "Extracting", muted: "reviews via RPC." },
  eda: { title: "Cleaning &", muted: "tokenizing text." },
  features: { title: "Building BoW &", muted: "TF-IDF vectors." },
  sentiment: { title: "Classifying", muted: "review sentiment." },
  topics: { title: "Discovering", muted: "latent topics." },
};

function StageVisualBody({ telemetry }: { telemetry: VisualTelemetry }) {
  const stage = telemetry.activeStage;

  if (stage === "html") {
    const title = telemetry.html?.title ?? telemetry.html?.query ?? "Resolving app...";
    const appId = telemetry.html?.app_id ?? "com.play.app";
    const score = telemetry.html?.score ? `${telemetry.html.score}★` : "—";
    const installs = telemetry.html?.installs ?? "—";

    return (
      <div key="html" className="animate-fade-slide grid gap-5 md:grid-cols-12">
        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 font-mono text-xs leading-loose md:col-span-8">
          <div className="mb-3 text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            lxml XPath Extraction
          </div>
          <div className="space-y-1.5 text-[#71717a]">
            <div className="animate-fade-slide">
              <span>&lt;h1 itemprop=&quot;name&quot;&gt;</span>
              <span className="mx-1 rounded bg-white px-2 py-0.5 font-sans font-semibold text-[#141413] ring-1 ring-[#e5e5e1]">
                {title}
              </span>
              <span>&lt;/h1&gt;</span>
            </div>
            <div className="animate-fade-slide" style={{ animationDelay: "120ms" }}>
              <span>&lt;meta name=&quot;app_id&quot; content=&quot;</span>
              <span className="rounded bg-white px-2 py-0.5 font-semibold text-[#141413] ring-1 ring-[#e5e5e1]">
                {appId}
              </span>
              <span>&quot; /&gt;</span>
            </div>
            <div className="animate-fade-slide" style={{ animationDelay: "240ms" }}>
              <span>&lt;script key=&quot;ds:5&quot;&gt;</span>
              <span className="mx-1 rounded bg-white px-2 py-0.5 font-semibold text-[#141413] ring-1 ring-[#e5e5e1]">
                {score} · {installs}
              </span>
              <span>&lt;/script&gt;</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#e5e5e1] bg-white p-6 md:col-span-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Extracted App
          </span>
          <div className="mt-4">
            <div className="text-lg font-semibold tracking-tight text-[#141413]">{title}</div>
            <div className="mt-1 font-mono text-[11px] text-[#8c8c86]">
              {telemetry.html?.genre ?? "Google Play"} · {score}
            </div>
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
            Reviews Picked Up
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

        <div className="space-y-2.5 md:col-span-8">
          {(telemetry.scrape?.snippets ?? ["Paginating Play Store reviews..."]).map((snip, idx) => (
            <div
              key={`${snip.slice(0, 14)}-${idx}`}
              style={{ animationDelay: `${idx * 90}ms` }}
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
    const tokens = (telemetry.eda?.cleaned_sample ?? "").split(/\s+/).filter(Boolean);
    return (
      <div key="eda" className="animate-fade-slide grid gap-5 md:grid-cols-12 md:items-stretch">
        <div className="rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 md:col-span-5">
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Raw Review Text
          </div>
          <p className="text-sm leading-relaxed text-[#52524e]">
            {telemetry.eda?.raw_sample || "Normalizing corpus..."}
          </p>
        </div>

        <div className="flex items-center justify-center font-mono text-xs text-[#8c8c86] md:col-span-1">
          →
        </div>

        <div className="rounded-2xl border border-[#141413] bg-white p-6 md:col-span-6">
          <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#141413]">
            <span>Cleaned Tokens</span>
            <span className="text-[#8c8c86]">
              {telemetry.eda?.unique ?? 0} unique · {telemetry.eda?.duplicates ?? 0} dups
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tokens.map((tok, idx) => (
              <span
                key={`${tok}-${idx}`}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="animate-fade-slide rounded-full border border-[#e5e5e1] bg-[#fafaf8] px-2.5 py-0.5 font-mono text-xs text-[#141413]"
              >
                {tok}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (stage === "features") {
    return (
      <div
        key="features"
        className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 space-y-4"
      >
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
          <span>TF-IDF Feature Weights</span>
          <span>{telemetry.features?.vocab_size ?? "—"} vocab terms</span>
        </div>
        <div className="space-y-3">
          {Object.entries(telemetry.features?.tfidf ?? {}).map(([term, weight], idx) => (
            <div
              key={term}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="animate-fade-slide flex items-center gap-4 text-xs"
            >
              <span className="w-32 truncate font-medium text-[#141413]">{term}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e5e5e1]">
                <div
                  className="h-full rounded-full bg-[#141413] transition-all duration-700"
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
        ].map((item, idx) => (
          <div
            key={item.label}
            style={{ animationDelay: `${idx * 90}ms` }}
            className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6"
          >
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
    <div
      key="topics"
      className="animate-fade-slide rounded-2xl border border-[#e5e5e1] bg-[#fafaf8] p-6 space-y-4"
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
        Discovered Topic Clusters (LDA &amp; LSA)
      </div>
      <div className="flex flex-wrap gap-2.5">
        {(telemetry.topics?.labels ?? ["Fitting topic distributions..."]).map((lbl, idx) => (
          <span
            key={idx}
            style={{ animationDelay: `${idx * 80}ms` }}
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
    <section className="animate-blur-soft rounded-3xl border border-[#e5e5e1] bg-white p-7 sm:p-12 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div key={telemetry.activeStage} className="animate-fade-slide space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8c8c86]">
            Pipeline in Progress
          </p>
          <h2 className="text-3xl font-semibold leading-[1.1] tracking-tight text-[#141413] sm:text-4xl">
            {headline.title}{" "}
            <span className="font-normal text-[#a1a1aa]">{headline.muted}</span>
          </h2>
        </div>

        <div className="text-5xl font-light tracking-tight text-[#141413] tabular-nums transition-all duration-500 sm:text-6xl">
          {progress}%
        </div>
      </div>

      <div className="h-[2px] w-full overflow-hidden bg-[#f0f0ec]">
        <div
          className="h-full bg-[#141413] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      <StageVisualBody telemetry={telemetry} />

      <div className="grid divide-y divide-[#e5e5e1] border-t border-[#e5e5e1] pt-6 md:grid-cols-6 md:divide-x md:divide-y-0">
        {stages.map((stage) => {
          const isActive = stage.status === "active";
          const isDone = stage.status === "done";
          return (
            <div
              key={stage.id}
              className={`py-3 transition-opacity duration-500 ease-out md:px-4 md:first:pl-0 md:last:pr-0 ${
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
