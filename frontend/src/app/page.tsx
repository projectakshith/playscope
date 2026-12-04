"use client";

import React, { useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { EdaSection } from "@/components/EdaSection";
import { PipelineLoader, type StageState, type VisualTelemetry } from "@/components/PipelineLoader";
import { ReviewsExplorer } from "@/components/ReviewsExplorer";
import { SearchForm } from "@/components/SearchForm";
import { SentimentSection } from "@/components/SentimentSection";
import { TopicsSection } from "@/components/TopicsSection";
import { analyzeAppStream } from "@/lib/api";
import type { AnalyzeResponse } from "@/types/analysis";

const INITIAL_STAGES: StageState[] = [
  { id: "html", num: "01", title: "Fetch & Parse HTML", status: "pending", detail: "Waiting..." },
  { id: "scrape", num: "02", title: "Extract Reviews", status: "pending", detail: "Waiting..." },
  { id: "eda", num: "03", title: "Clean & Tokenize", status: "pending", detail: "Waiting..." },
  { id: "features", num: "04", title: "BoW & TF-IDF", status: "pending", detail: "Waiting..." },
  { id: "sentiment", num: "05", title: "Sentiment Model", status: "pending", detail: "Waiting..." },
  { id: "topics", num: "06", title: "LSA & LDA Topics", status: "pending", detail: "Waiting..." },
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

  const flowAnchorRef = useRef<HTMLDivElement | null>(null);

  const handleAnalyze = async (overrideQuery?: string) => {
    const activeQuery = (overrideQuery ?? query).trim();
    if (!activeQuery) return;
    setLoading(true);
    setError(null);
    setProgress(4);
    setTelemetry({ activeStage: "html", html: { query: activeQuery } });
    setStages(INITIAL_STAGES.map((s) => ({ ...s, status: "pending", detail: "Queued..." })));

    // Smoothly scroll down to the pipeline flow section
    requestAnimationFrame(() => {
      flowAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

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
        {/* Centered First-Screen Landing: Top Bar + Split Hero Aligned on Both Ends */}
        <div className="flex min-h-[calc(100vh-3rem)] flex-col justify-between">
          <header className="flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.18em] text-[#52524e]">
            <span className="border-b border-[#141413] pb-0.5 text-[#141413]">
              ↳ Analyze Any App
            </span>
            <span className="font-sans text-sm font-bold tracking-[0.16em] text-[#141413]">
              PLAYSCOPE
            </span>
            <span className="font-mono text-[#8c8c86]">NLP · 2026</span>
          </header>

          {/* Main Headline (Left) & Search Panel (Right), Vertically Centered */}
          <section className="my-auto grid gap-10 py-12 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7">
              <h1 className="text-4xl font-normal leading-[1.06] tracking-[-0.03em] text-[#141413] sm:text-5xl lg:text-[56px]">
                Reviews that deliver
                <br />
                uncommonly clear
                <br />
                signals.
              </h1>
            </div>

            <div className="space-y-5 md:col-span-5">
              <p className="max-w-sm text-xs leading-relaxed text-[#52524e]">
                Enter any Google Play app name or URL. Watch the live NLP pipeline extract HTML,
                stream reviews, and model sentiment &amp; topics.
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

          {/* Bottom Anchor Strip */}
          <div
            ref={flowAnchorRef}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5e1] py-5"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8c8c86]">
              {loading
                ? `/LIVE STREAM · ${query}`
                : result
                ? `/RESULTS · ${result.app.app_id}`
                : "/READY"}
            </span>

            {result && !loading ? (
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
                <span>{loading ? "Running" : "Idle"}</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    loading ? "animate-pulse bg-emerald-400" : "bg-white"
                  }`}
                />
              </span>
            )}
          </div>
        </div>

        {/* Below-the-fold Live Pipeline & Final Analysis */}
        {error && (
          <div className="my-8 rounded-3xl border border-rose-200 bg-rose-50 p-5 text-xs text-rose-900">
            <strong className="font-semibold">Pipeline Error:</strong> {error}
          </div>
        )}

        {loading && (
          <div className="py-8">
            <PipelineLoader stages={stages} progress={progress} telemetry={telemetry} />
          </div>
        )}

        {!loading && result && (
          <div className="animate-blur-soft space-y-14 pb-16 pt-6">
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
