"use client";

import React, { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { EdaSection } from "@/components/EdaSection";
import {
  IconFeatures,
  IconIngestion,
  IconSentiment,
  IconTopics,
} from "@/components/PipelineIcons";
import { PipelineLoader, type StageState, type VisualTelemetry } from "@/components/PipelineLoader";
import { ReviewsExplorer } from "@/components/ReviewsExplorer";
import { SearchForm } from "@/components/SearchForm";
import { SentimentSection } from "@/components/SentimentSection";
import { TopicsSection } from "@/components/TopicsSection";
import { analyzeAppStream } from "@/lib/api";
import type { AnalyzeResponse } from "@/types/analysis";

const PIPELINE_STAGES = [
  {
    num: "001",
    Icon: IconIngestion,
    title: "Exploratory Analysis",
    desc: "We clean raw reviews, detect languages, and surface rating and n-gram distributions.",
  },
  {
    num: "002",
    Icon: IconFeatures,
    title: "Feature Extraction",
    desc: "We compare Bag of Words counts against L2-normalized TF-IDF representations.",
  },
  {
    num: "003",
    Icon: IconSentiment,
    title: "Sentiment Classification",
    desc: "A reusable multi-category model trained across MNB, LogReg, and LinearSVC.",
  },
  {
    num: "004",
    Icon: IconTopics,
    title: "Topic Discovery",
    desc: "Dynamic latent themes extracted per app via LSA (TruncatedSVD) and LDA.",
  },
];

const INITIAL_STAGES: StageState[] = [
  { id: "html", num: "01", title: "Fetch & Parse Play Store HTML", status: "pending", detail: "Waiting..." },
  { id: "scrape", num: "02", title: "Extract Paginated Reviews", status: "pending", detail: "Waiting..." },
  { id: "eda", num: "03", title: "Preprocess & Exploratory Analysis", status: "pending", detail: "Waiting..." },
  { id: "features", num: "04", title: "BoW & TF-IDF Vectorization", status: "pending", detail: "Waiting..." },
  { id: "sentiment", num: "05", title: "Sentiment Model Inference", status: "pending", detail: "Waiting..." },
  { id: "topics", num: "06", title: "LSA & LDA Topic Modelling", status: "pending", detail: "Waiting..." },
];

export default function HomePage() {
  const [query, setQuery] = useState("Spotify");
  const [reviewCount, setReviewCount] = useState(200);
  const [nTopics, setNTopics] = useState(5);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stages, setStages] = useState<StageState[]>(INITIAL_STAGES);
  const [telemetry, setTelemetry] = useState<VisualTelemetry>({ activeStage: "html" });
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const handleAnalyze = async (overrideQuery?: string) => {
    const activeQuery = (overrideQuery ?? query).trim();
    if (!activeQuery) return;
    setLoading(true);
    setError(null);
    setProgress(4);
    setTelemetry({ activeStage: "html" });
    setStages(INITIAL_STAGES.map((s) => ({ ...s, status: "pending", detail: "Queued..." })));

    try {
      const eventQueue: Array<{
        stage: string;
        status: string;
        detail: string;
        progress: number;
        visual?: Record<string, unknown>;
      }> = [];
      let streamDone = false;

      const drainPromise = (async () => {
        while (!streamDone || eventQueue.length > 0) {
          const ev = eventQueue.shift();
          if (!ev) {
            await new Promise((r) => setTimeout(r, 80));
            continue;
          }
          setProgress(ev.progress);
          setStages((prev) =>
            prev.map((s) =>
              s.id === ev.stage
                ? { ...s, status: ev.status === "done" ? "done" : "active", detail: ev.detail }
                : s
            )
          );
          if (ev.visual) {
            setTelemetry((prev) => ({
              ...prev,
              activeStage: ev.stage,
              [ev.stage]: ev.visual,
            }));
          } else {
            setTelemetry((prev) => ({ ...prev, activeStage: ev.stage }));
          }
          // Give each visual stage enough dwell time to be smoothly read
          const dwellMs = ev.status === "done" ? 1450 : 350;
          await new Promise((r) => setTimeout(r, dwellMs));
        }
      })();

      const data = await analyzeAppStream(
        {
          query: activeQuery,
          review_count: reviewCount,
          n_topics: nTopics,
        },
        (ev) => {
          if (ev.stage === "complete" || ev.stage === "error") return;
          eventQueue.push(ev);
        }
      );
      streamDone = true;
      await drainPromise;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze reviews.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-[#141413]">
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8">
        {/* Top Bar (Editorial Composition) */}
        <header className="flex items-center justify-between pb-10 text-[10px] font-medium uppercase tracking-[0.18em] text-[#52524e]">
          <span className="border-b border-[#141413] pb-0.5 text-[#141413]">
            ↳ Analyze Any App
          </span>
          <span className="font-sans text-sm font-bold tracking-[0.16em] text-[#141413]">
            PLAYSCOPE
          </span>
          <span className="font-mono text-[#8c8c86]">NLP · 2026</span>
        </header>

        {/* Asymmetric Editorial Hero */}
        <section className="grid gap-10 pb-12 pt-4 md:grid-cols-12 md:items-start">
          <div className="md:col-span-7">
            <h1 className="text-4xl font-normal leading-[1.06] tracking-[-0.03em] text-[#141413] sm:text-5xl lg:text-[54px]">
              Reviews that deliver
              <br />
              uncommonly clear
              <br />
              signals.
            </h1>
          </div>

          <div className="space-y-6 md:col-span-5 md:pt-2">
            <p className="max-w-sm text-xs leading-relaxed text-[#52524e]">
              We don&apos;t just count stars. Enter any Google Play app or URL to run a full
              academic NLP pipeline—EDA, BoW vs. TF-IDF, sentiment, and topic discovery.
            </p>
            <SearchForm
              query={query}
              setQuery={setQuery}
              reviewCount={reviewCount}
              setReviewCount={setReviewCount}
              nTopics={nTopics}
              setNTopics={setNTopics}
              loading={loading}
              onSubmit={handleAnalyze}
            />
          </div>
        </section>

        {/* Divider Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5e1] py-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
            {result ? `/RESULTS · ${result.app.app_id}` : "/PIPELINE"}
          </span>

          {result ? (
            <nav className="flex items-center gap-1 rounded-full bg-[#141413] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white">
              {[
                { href: "#eda", label: "EDA" },
                { href: "#sentiment", label: "Sentiment" },
                { href: "#topics", label: "Topics" },
                { href: "#reviews", label: "Reviews" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-2.5 py-0.5 text-white/80 transition hover:text-white"
                >
                  {item.label}
                </a>
              ))}
              <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-white" />
            </nav>
          ) : (
            <span className="inline-flex items-center gap-2.5 rounded-full bg-[#141413] px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white">
              <span>Ready</span>
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
          )}
        </div>

        {error && (
          <div className="mb-8 rounded-3xl border border-rose-200 bg-rose-50 p-5 text-xs text-rose-900">
            <strong className="font-semibold">Pipeline Error:</strong> {error}
          </div>
        )}

        {loading && (
          <div className="my-6">
            <PipelineLoader stages={stages} progress={progress} telemetry={telemetry} />
          </div>
        )}

        {/* 4-Column Line-Art Grid (Idle State) */}
        {!loading && !result && (
          <section className="grid divide-y divide-[#e5e5e1] pt-4 md:grid-cols-4 md:divide-x md:divide-y-0">
            {PIPELINE_STAGES.map(({ num, Icon, title, desc }) => (
              <div key={num} className="flex flex-col justify-between py-6 md:px-6 md:first:pl-0 md:last:pr-0">
                <span className="font-mono text-[10px] text-[#8c8c86]">{num}</span>
                <div className="my-10">
                  <Icon />
                </div>
                <div className="space-y-2">
                  <h2 className="text-base font-medium tracking-tight text-[#141413]">{title}</h2>
                  <p className="text-xs leading-relaxed text-[#71717a]">{desc}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Analysis Results */}
        {!loading && result && (
          <div className="animate-blur-soft space-y-14 pb-16 pt-4">
            <AppHeader app={result.app} />
            <EdaSection eda={result.eda} />
            <SentimentSection
              sentiment={result.sentiment}
              features={result.features}
              trainingReport={result.training_report}
            />
            <TopicsSection topics={result.topics} />
            <ReviewsExplorer data={result} />
          </div>
        )}
      </div>
    </div>
  );
}
