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
    url?: string;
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

const STAGE_HEADLINES: Record<string, { title: string; muted: string; sub: string }> = {
  html: {
    title: "Reading the",
    muted: "Play Store DOM.",
    sub: "lxml parses <h1>, <meta>, and embedded ds:5 JSON from raw HTML.",
  },
  scrape: {
    title: "Streaming",
    muted: "live user voices.",
    sub: "Paginating newest reviews directly via Play Store batchexecute RPC.",
  },
  eda: {
    title: "Distilling",
    muted: "signal from noise.",
    sub: "Dissolving stopwords while preserving negations and deduplicating.",
  },
  features: {
    title: "Mapping words",
    muted: "into vector space.",
    sub: "Scoring n-grams with Bag-of-Words counts and L2-normalized TF-IDF.",
  },
  sentiment: {
    title: "Weighing",
    muted: "emotional polarity.",
    sub: "Logistic Regression projects each review vector onto Positive, Neutral, Negative.",
  },
  topics: {
    title: "Orbiting",
    muted: "latent themes.",
    sub: "TruncatedSVD (LSA) & Dirichlet Allocation (LDA) cluster recurring ideas.",
  },
};

function ArchitectureSignalRail({ stages }: { stages: StageState[] }) {
  const activeIdx = Math.max(
    0,
    stages.findIndex((s) => s.status === "active")
  );
  const doneCount = stages.filter((s) => s.status === "done").length;
  const fillPct = Math.min(
    100,
    Math.round((Math.max(doneCount, activeIdx) / (stages.length - 1)) * 100)
  );

  return (
    <div className="relative py-2">
      <div className="absolute left-4 right-4 top-6 h-[1px] bg-[#e5e5e1]" />
      <div
        className="absolute left-4 top-6 h-[1.5px] bg-[#141413] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ width: `calc(${fillPct}% - 2rem)` }}
      />

      <div className="relative grid grid-cols-6 gap-2">
        {stages.map((stage) => {
          const isActive = stage.status === "active";
          const isDone = stage.status === "done";
          return (
            <div key={stage.id} className="flex flex-col items-center text-center">
              <div
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[10px] transition-all duration-500 ${
                  isDone
                    ? "border-[#141413] bg-[#141413] text-white"
                    : isActive
                    ? "scale-110 border-[#141413] bg-white text-[#141413] shadow-sm"
                    : "border-[#e5e5e1] bg-white text-[#a1a1aa]"
                }`}
              >
                {isActive && (
                  <span className="absolute inset-0 animate-ping rounded-full border border-[#141413] opacity-25" />
                )}
                {isDone ? "✓" : stage.num}
              </div>
              <span
                className={`mt-2.5 hidden text-[11px] font-medium transition-colors duration-300 sm:block ${
                  isActive ? "text-[#141413]" : isDone ? "text-[#52524e]" : "text-[#a1a1aa]"
                }`}
              >
                {stage.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StageVisualBody({ telemetry }: { telemetry: VisualTelemetry }) {
  const stage = telemetry.activeStage;

  if (stage === "html") {
    const title = telemetry.html?.title ?? telemetry.html?.query ?? "Resolving...";
    const targetUrl = telemetry.html?.url ?? "https://play.google.com/store/...";
    const appId = telemetry.html?.app_id ?? "parsing package id...";
    const score = telemetry.html?.score ? `${telemetry.html.score} ★` : "—";
    const installs = telemetry.html?.installs ?? "—";
    const genre = telemetry.html?.genre ?? "App";

    return (
      <div key="html" className="animate-fade-slide grid h-full gap-6 md:grid-cols-12">
        {/* Indented HTML DOM Tree */}
        <div className="flex flex-col justify-center rounded-3xl border border-[#e5e5e1] bg-[#fafaf8] p-7 font-mono text-xs md:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            <span>Target URL</span>
            <span>lxml.html.fromstring()</span>
          </div>
          <div className="mb-4 truncate rounded-full border border-[#e5e5e1] bg-white px-3.5 py-1.5 text-[11px] text-[#52524e]">
            GET {targetUrl}
          </div>

          <div className="space-y-2 text-[#a1a1aa]">
            <div>&lt;html lang=&quot;en&quot;&gt;</div>
            <div className="space-y-2 border-l border-[#e5e5e1] pl-4">
              <div
                className="animate-fade-slide flex flex-wrap items-center gap-2"
                style={{ animationDelay: "90ms" }}
              >
                <span>&lt;meta property=&quot;app_id&quot;</span>
                <span className="max-w-[200px] truncate rounded-full border border-[#e5e5e1] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#141413]">
                  {appId}
                </span>
                <span>/&gt;</span>
              </div>
              <div>&lt;body&gt;</div>
              <div className="space-y-2.5 border-l border-[#e5e5e1] pl-4">
                <div
                  className="animate-fade-slide flex flex-wrap items-center gap-2"
                  style={{ animationDelay: "200ms" }}
                >
                  <span>&lt;h1 itemprop=&quot;name&quot;&gt;</span>
                  <span className="max-w-[210px] truncate rounded-full border border-[#141413] bg-white px-3 py-0.5 font-sans text-xs font-semibold text-[#141413]">
                    {title}
                  </span>
                  <span>&lt;/h1&gt;</span>
                </div>
                <div
                  className="animate-fade-slide flex flex-wrap items-center gap-2"
                  style={{ animationDelay: "310ms" }}
                >
                  <span>&lt;div itemprop=&quot;genre&quot;&gt;</span>
                  <span className="rounded-full border border-[#e5e5e1] bg-white px-2.5 py-0.5 font-sans text-[11px] font-medium text-[#141413]">
                    {genre}
                  </span>
                  <span>&lt;/div&gt;</span>
                </div>
                <div
                  className="animate-fade-slide flex flex-wrap items-center gap-2"
                  style={{ animationDelay: "420ms" }}
                >
                  <span>&lt;script key=&quot;ds:5&quot;&gt;</span>
                  <span className="rounded-full border border-[#e5e5e1] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#141413]">
                    {score} · {installs}
                  </span>
                  <span>&lt;/script&gt;</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Extracted Architectural Card */}
        <div className="animate-float-gentle flex flex-col justify-between rounded-3xl border border-[#141413] bg-white p-7 md:col-span-5">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            <span>Resolved Entity</span>
            <span>XPath → JSON</span>
          </div>
          <div className="my-4 space-y-1.5">
            <div className="line-clamp-2 text-2xl font-semibold leading-tight tracking-tight text-[#141413] sm:text-3xl">
              {title}
            </div>
            <div className="truncate font-mono text-xs text-[#8c8c86]">{appId}</div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-[#f0f0ec] pt-4">
            <div>
              <div className="font-mono text-[10px] uppercase text-[#a1a1aa]">Rating</div>
              <div className="mt-1 text-xl font-light text-[#141413]">{score}</div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-[#a1a1aa]">Installs</div>
              <div className="mt-1 truncate text-xl font-light text-[#141413]">{installs}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "scrape") {
    return (
      <div key="scrape" className="animate-fade-slide grid h-full gap-6 md:grid-cols-12 md:items-stretch">
        <div className="flex flex-col justify-between rounded-3xl border border-[#e5e5e1] bg-[#fafaf8] p-7 md:col-span-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Streamed Corpus
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-light tracking-tight tabular-nums text-[#141413]">
              {telemetry.scrape?.collected ?? 0}
            </span>
            <span className="font-mono text-xs text-[#8c8c86]">
              / {telemetry.scrape?.total ?? "—"}
            </span>
          </div>
          <p className="text-xs text-[#71717a]">Live reviews arriving via batchexecute.</p>
        </div>

        <div className="flex flex-col justify-center space-y-3 overflow-hidden md:col-span-8">
          {(telemetry.scrape?.snippets ?? ["Connecting to Play Store RPC..."])
            .slice(0, 3)
            .map((snip, idx) => (
              <div
                key={`${snip.slice(0, 14)}-${idx}`}
                style={{ animationDelay: `${idx * 110}ms` }}
                className="animate-fade-slide truncate rounded-2xl border border-[#e5e5e1] bg-white px-5 py-4 text-sm text-[#141413]"
              >
                <span className="mr-3 font-mono text-[10px] text-[#a1a1aa]">0{idx + 1}</span>
                &ldquo;{snip}&rdquo;
              </div>
            ))}
        </div>
      </div>
    );
  }

  if (stage === "eda") {
    const rawWords = (telemetry.eda?.raw_sample ?? "").split(/\s+/).filter(Boolean).slice(0, 24);
    const cleanSet = new Set((telemetry.eda?.cleaned_sample ?? "").split(/\s+/).filter(Boolean));

    return (
      <div
        key="eda"
        className="animate-fade-slide flex h-full flex-col justify-between rounded-3xl border border-[#e5e5e1] bg-[#fafaf8] p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
          <span>Token Alchemy · Stopwords Dissolve, Signal Remains</span>
          <span>
            {telemetry.eda?.unique ?? 0} unique · {telemetry.eda?.duplicates ?? 0} duplicates dropped
          </span>
        </div>

        <div className="my-auto flex flex-wrap gap-2.5 py-4">
          {rawWords.map((word, idx) => {
            const norm = word.toLowerCase().replace(/[^a-z]/g, "");
            const kept = cleanSet.has(norm);
            return (
              <span
                key={`${word}-${idx}`}
                style={{ animationDelay: `${idx * 40}ms` }}
                className={`animate-fade-slide rounded-full px-3.5 py-1.5 text-xs ${
                  kept
                    ? "border border-[#141413] bg-white font-medium text-[#141413]"
                    : "border border-transparent bg-transparent text-[#a1a1aa] line-through opacity-45"
                }`}
              >
                {word}
              </span>
            );
          })}
        </div>

        <div className="font-mono text-[10px] text-[#8c8c86]">
          Negations (not, no, never) preserved for polarity classification.
        </div>
      </div>
    );
  }

  if (stage === "features") {
    const entries = Object.entries(telemetry.features?.tfidf ?? {}).slice(0, 5);
    return (
      <div key="features" className="animate-fade-slide grid h-full gap-6 md:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-[#e5e5e1] bg-[#fafaf8] p-7 md:col-span-5">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Sparse TF-IDF Matrix
          </div>
          <div className="grid grid-cols-5 gap-2 py-2">
            {Array.from({ length: 20 }).map((_, idx) => {
              const weight = entries[idx % Math.max(1, entries.length)]?.[1] ?? 0.08;
              const active = idx % 3 === 0 || idx % 5 === 1;
              return (
                <div
                  key={idx}
                  style={{
                    animationDelay: `${idx * 30}ms`,
                    opacity: active ? Math.min(0.95, 0.25 + Number(weight) * 1.4) : 0.08,
                  }}
                  className="animate-fade-slide aspect-square rounded-lg bg-[#141413]"
                />
              );
            })}
          </div>
          <div className="font-mono text-[11px] text-[#71717a]">
            {telemetry.features?.vocab_size ?? "—"} active unigrams + bigrams
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-3xl border border-[#e5e5e1] bg-white p-7 space-y-3.5 md:col-span-7">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            Discriminative Feature Weights
          </div>
          {entries.map(([term, weight], idx) => (
            <div
              key={term}
              style={{ animationDelay: `${idx * 80}ms` }}
              className="animate-fade-slide flex items-center gap-4 text-xs"
            >
              <span className="w-28 truncate font-medium text-[#141413]">{term}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f0f0ec]">
                <div
                  className="animate-bar-grow h-full rounded-full bg-[#141413]"
                  style={{
                    width: `${Math.min(100, Math.round(Number(weight) * 180))}%`,
                    animationDelay: `${idx * 80}ms`,
                  }}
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
    const pos = telemetry.sentiment?.positive ?? 0;
    const neu = telemetry.sentiment?.neutral ?? 0;
    const neg = telemetry.sentiment?.negative ?? 0;
    const total = Math.max(1, pos + neu + neg);

    return (
      <div key="sentiment" className="animate-fade-slide flex h-full flex-col justify-center space-y-6">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#f0f0ec]">
          <div
            className="animate-bar-grow bg-emerald-500"
            style={{ width: `${(pos / total) * 100}%` }}
          />
          <div
            className="animate-bar-grow bg-amber-400"
            style={{ width: `${(neu / total) * 100}%`, animationDelay: "120ms" }}
          />
          <div
            className="animate-bar-grow bg-rose-500"
            style={{ width: `${(neg / total) * 100}%`, animationDelay: "240ms" }}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Positive", val: pos, dot: "bg-emerald-500" },
            { label: "Neutral", val: neu, dot: "bg-amber-400" },
            { label: "Negative", val: neg, dot: "bg-rose-500" },
          ].map((item, idx) => (
            <div
              key={item.label}
              style={{ animationDelay: `${idx * 100}ms` }}
              className="animate-fade-slide rounded-3xl border border-[#e5e5e1] bg-[#fafaf8] p-7"
            >
              <div className="flex items-center gap-2 text-xs text-[#71717a]">
                <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                <span>{item.label}</span>
              </div>
              <div className="mt-5 text-5xl font-light tracking-tight text-[#141413]">
                {item.val}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Stage 6: Topics Constellation
  const rawLabels = telemetry.topics?.labels;
  const labels =
    rawLabels && rawLabels.length > 0
      ? rawLabels
      : ["TruncatedSVD (LSA)", "Latent Dirichlet Allocation", "Extracting Top Terms"];
  return (
    <div
      key="topics"
      className="animate-fade-slide relative flex h-full flex-col items-center justify-center rounded-3xl border border-[#e5e5e1] bg-[#fafaf8] p-8 text-center"
    >
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#141413] bg-white font-mono text-[10px] font-semibold tracking-wider text-[#141413] shadow-sm">
        SVD·LDA
      </div>
      <div className="flex max-w-2xl flex-wrap justify-center gap-3">
        {labels.map((lbl, idx) => (
          <span
            key={idx}
            style={{ animationDelay: `${idx * 100}ms` }}
            className="animate-fade-slide animate-float-gentle rounded-full border border-[#e5e5e1] bg-white px-5 py-2.5 text-xs font-medium text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          >
            <span className="mr-2 font-mono text-[10px] text-[#a1a1aa]">0{idx + 1}</span>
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
    <section className="animate-blur-soft rounded-3xl border border-[#e5e5e1] bg-white p-7 sm:p-12 space-y-8">
      <div className="flex min-h-[108px] flex-wrap items-end justify-between gap-6">
        <div key={telemetry.activeStage} className="animate-fade-slide max-w-xl space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8c8c86]">
            Architecture Stream
          </p>
          <h2 className="text-3xl font-semibold leading-[1.08] tracking-tight text-[#141413] sm:text-5xl">
            {headline.title}{" "}
            <span className="font-normal text-[#a1a1aa]">{headline.muted}</span>
          </h2>
          <p className="pt-1 text-xs leading-relaxed text-[#71717a]">{headline.sub}</p>
        </div>

        <div className="text-5xl font-light tracking-tight tabular-nums text-[#141413] sm:text-7xl">
          {progress}%
        </div>
      </div>

      <ArchitectureSignalRail stages={stages} />

      {/* Fixed-height canvas so transitions never jump or resize */}
      <div className="min-h-[340px] md:h-[340px]">
        <StageVisualBody telemetry={telemetry} />
      </div>
    </section>
  );
}
