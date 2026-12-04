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

function LiveStageCanvas({ telemetry }: { telemetry: VisualTelemetry }) {
  const stage = telemetry.activeStage;

  return (
    <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-2xl bg-[#141413] p-6 text-white">
      {/* Subtle top bar */}
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">
        <span>Stage Inspector · {stage}</span>
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Live
        </span>
      </div>

      {/* Stage 1: HTML DOM & lxml Extraction */}
      {stage === "html" && (
        <div key="html" className="animate-fade-slide relative my-4 space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-4 font-mono text-[11px] leading-relaxed text-white/75">
            <div className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-emerald-400/15 to-transparent" />
            <div>
              <span className="text-white/40">&lt;h1 itemprop=&quot;name&quot;&gt;</span>
              <span className="text-white">{telemetry.html?.title ?? "Resolving Play Store DOM..."}</span>
              <span className="text-white/40">&lt;/h1&gt;</span>
            </div>
            <div>
              <span className="text-white/40">&lt;meta name=&quot;app_id&quot; content=&quot;</span>
              <span className="text-emerald-300">{telemetry.html?.app_id ?? "..."}</span>
              <span className="text-white/40">&quot; /&gt;</span>
            </div>
            <div>
              <span className="text-white/40">&lt;script key=&quot;ds:5&quot;&gt;</span>{" "}
              <span className="text-amber-300">
                score={telemetry.html?.score ?? "..."} · installs={telemetry.html?.installs ?? "..."}
              </span>{" "}
              <span className="text-white/40">&lt;/script&gt;</span>
            </div>
          </div>
          {telemetry.html?.title && (
            <div className="animate-fade-slide flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-xs">
              <span className="font-medium text-white">{telemetry.html.title}</span>
              <span className="font-mono text-[11px] text-emerald-300">
                {telemetry.html.genre ?? "App"} · {telemetry.html.score ?? "—"}★
              </span>
            </div>
          )}
        </div>
      )}

      {/* Stage 2: Paginated Review Stream */}
      {stage === "scrape" && (
        <div key="scrape" className="animate-fade-slide my-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-[11px] text-white/60">batchexecute · UsvDTd</span>
            <span className="font-mono text-xl font-light text-white">
              {telemetry.scrape?.collected ?? 0}{" "}
              <span className="text-xs text-white/40">/ {telemetry.scrape?.total ?? "..."}</span>
            </span>
          </div>
          <div className="space-y-2">
            {(telemetry.scrape?.snippets ?? []).map((snip, idx) => (
              <div
                key={`${snip.slice(0, 12)}-${idx}`}
                className="animate-fade-slide truncate rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-white/80"
              >
                &ldquo;{snip}&rdquo;
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage 3: Text Cleaning & Deduplication */}
      {stage === "eda" && (
        <div key="eda" className="animate-fade-slide my-4 space-y-3 text-xs">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
            <div className="mb-1 font-mono text-[10px] uppercase text-white/40">Raw Input</div>
            <p className="text-white/70">{telemetry.eda?.raw_sample || "Cleaning text..."}</p>
          </div>
          <div className="text-center font-mono text-[10px] text-emerald-400">
            ↓ strip HTML/URLs · expand negations · remove stopwords
          </div>
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3.5">
            <div className="mb-1 font-mono text-[10px] uppercase text-emerald-300">Cleaned Tokens</div>
            <p className="font-mono text-[11px] text-white">
              {telemetry.eda?.cleaned_sample || "..."}
            </p>
          </div>
        </div>
      )}

      {/* Stage 4: BoW & TF-IDF Matrix */}
      {stage === "features" && (
        <div key="features" className="animate-fade-slide my-4 space-y-3">
          <div className="font-mono text-[11px] text-white/60">
            Vocabulary: {telemetry.features?.vocab_size ?? "..."} unigrams + bigrams
          </div>
          <div className="space-y-2">
            {Object.entries(telemetry.features?.tfidf ?? {}).map(([term, weight]) => (
              <div key={term} className="flex items-center gap-3 text-xs">
                <span className="w-28 truncate font-mono text-[11px] text-white/80">{term}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.round(Number(weight) * 180))}%` }}
                  />
                </div>
                <span className="w-12 text-right font-mono text-[11px] text-white/60">
                  {Number(weight).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage 5: Sentiment Classification */}
      {stage === "sentiment" && (
        <div key="sentiment" className="animate-fade-slide my-4 space-y-4">
          <div className="font-mono text-[11px] text-white/60">
            Logistic Regression + TF-IDF Inference
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3">
              <div className="text-[10px] text-emerald-300">Positive</div>
              <div className="mt-1 text-xl font-light">{telemetry.sentiment?.positive ?? "—"}</div>
            </div>
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3">
              <div className="text-[10px] text-amber-300">Neutral</div>
              <div className="mt-1 text-xl font-light">{telemetry.sentiment?.neutral ?? "—"}</div>
            </div>
            <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3">
              <div className="text-[10px] text-rose-300">Negative</div>
              <div className="mt-1 text-xl font-light">{telemetry.sentiment?.negative ?? "—"}</div>
            </div>
          </div>
        </div>
      )}

      {/* Stage 6: Topic Discovery */}
      {stage === "topics" && (
        <div key="topics" className="animate-fade-slide my-4 space-y-3">
          <div className="font-mono text-[11px] text-white/60">
            Converging LSA (SVD) &amp; LDA Clusters
          </div>
          <div className="flex flex-wrap gap-2">
            {(telemetry.topics?.labels ?? ["Fitting topic clusters..."]).map((lbl, idx) => (
              <span
                key={idx}
                className="animate-fade-slide rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white"
              >
                {lbl}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="font-mono text-[10px] text-white/35">
        PlayScope Real-Time NLP Stream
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
  return (
    <section className="rounded-3xl border border-[#e5e5e1] bg-white p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8c8c86]">
            LIVE PIPELINE EXECUTION
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
            Extracting &amp; <span className="font-normal text-[#8c8c86]">Modeling</span> Reviews
          </h2>
        </div>
        <span className="font-mono text-2xl font-light tracking-tight text-[#141413]">
          {progress}%
        </span>
      </div>

      {/* Smooth Progress Bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0ec]">
        <div
          className="h-full rounded-full bg-[#141413] transition-all duration-500 ease-out"
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 6-Step Timeline */}
        <div className="space-y-2.5 lg:col-span-5">
          {stages.map((stage) => {
            const isActive = stage.status === "active";
            const isDone = stage.status === "done";
            return (
              <div
                key={stage.id}
                className={`flex items-center gap-3.5 rounded-2xl border px-4 py-3 transition-all duration-300 ${
                  isActive
                    ? "border-[#141413] bg-[#fafaf8]"
                    : isDone
                    ? "border-[#e5e5e1] bg-white"
                    : "border-[#f0f0ec] bg-white opacity-50"
                }`}
              >
                {isDone ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#141413] text-[10px] text-white">
                    ✓
                  </span>
                ) : isActive ? (
                  <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#141413] opacity-25" />
                    <span className="h-2 w-2 rounded-full bg-[#141413]" />
                  </span>
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#e5e5e1] font-mono text-[9px] text-[#8c8c86]">
                    {stage.num}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#141413]">{stage.title}</div>
                  <div className="truncate font-mono text-[10px] text-[#71717a]">{stage.detail}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Live Visual Stage Canvas */}
        <div className="lg:col-span-7">
          <LiveStageCanvas telemetry={telemetry} />
        </div>
      </div>
    </section>
  );
}
