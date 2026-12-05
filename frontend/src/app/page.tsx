"use client";

import React, { useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { EdaSection } from "@/components/EdaSection";
import { PixelBotIcon, PixelPlayIcon, PixelStarIcon } from "@/components/PixelIcons";
import { PipelineLoader, type StageState, type VisualTelemetry } from "@/components/PipelineLoader";
import { ReviewsExplorer } from "@/components/ReviewsExplorer";
import { ReviewTester } from "@/components/ReviewTester";
import { SearchForm } from "@/components/SearchForm";
import { SentimentSection } from "@/components/SentimentSection";
import { TopicsSection } from "@/components/TopicsSection";
import { analyzeAppStream } from "@/lib/api";
import { DEMO_ANALYSIS } from "@/lib/demoData";
import type { AnalyzeResponse } from "@/types/analysis";

const INITIAL_STAGES: StageState[] = [
  { id: "html", num: "01", title: "fetch & parse html", status: "pending", detail: "waiting..." },
  { id: "scrape", num: "02", title: "extract reviews", status: "pending", detail: "waiting..." },
  { id: "eda", num: "03", title: "clean & tokenize", status: "pending", detail: "waiting..." },
  { id: "features", num: "04", title: "bow & tf-idf", status: "pending", detail: "waiting..." },
  { id: "sentiment", num: "05", title: "sentiment model", status: "pending", detail: "waiting..." },
  { id: "topics", num: "06", title: "lsa & lda topics", status: "pending", detail: "waiting..." },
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
  const [isDemo, setIsDemo] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const flowAnchorRef = useRef<HTMLDivElement | null>(null);

  const handleDemo = async () => {
    setQuery("Spotify (Demo)");
    setLoading(true);
    setError(null);
    setIsDemo(true);
    setProgress(8);
    setStages(INITIAL_STAGES.map((s) => ({ ...s, status: "pending", detail: "queued..." })));
    requestAnimationFrame(() => {
      flowAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    const demoSteps: Array<{
      stage: string;
      progress: number;
      detail: string;
      visual: Record<string, unknown>;
    }> = [
      {
        stage: "html",
        progress: 22,
        detail: "parsed demo dom → spotify",
        visual: {
          query: "Spotify",
          url: DEMO_ANALYSIS.app.url,
          title: DEMO_ANALYSIS.app.title,
          app_id: DEMO_ANALYSIS.app.app_id,
          score: DEMO_ANALYSIS.app.score,
          installs: DEMO_ANALYSIS.app.installs,
          genre: DEMO_ANALYSIS.app.genre,
        },
      },
      {
        stage: "scrape",
        progress: 54,
        detail: "loaded 200 demo reviews",
        visual: {
          collected: 200,
          total: 200,
          snippets: DEMO_ANALYSIS.reviews.slice(0, 3).map((r) => r.content),
        },
      },
      {
        stage: "eda",
        progress: 70,
        detail: "193 unique reviews",
        visual: {
          raw_sample: DEMO_ANALYSIS.reviews[0].content,
          cleaned_sample: DEMO_ANALYSIS.reviews[0].cleaned_content,
          unique: DEMO_ANALYSIS.eda.unique_non_empty_count,
          duplicates: DEMO_ANALYSIS.eda.duplicate_count,
        },
      },
      {
        stage: "features",
        progress: 82,
        detail: "extracted unigram + bigram vectors",
        visual: {
          tfidf: DEMO_ANALYSIS.features.samples[0].tfidf_top_terms,
          vocab_size: DEMO_ANALYSIS.features.samples[0].bow_vocab_size,
        },
      },
      {
        stage: "sentiment",
        progress: 92,
        detail: "classified 114 pos · 15 neu · 64 neg",
        visual: {
          positive: DEMO_ANALYSIS.sentiment.positive,
          neutral: DEMO_ANALYSIS.sentiment.neutral,
          negative: DEMO_ANALYSIS.sentiment.negative,
        },
      },
      {
        stage: "topics",
        progress: 99,
        detail: "discovered 3 topic clusters",
        visual: {
          labels: DEMO_ANALYSIS.topics.lda_topics.map((t) => t.suggested_label),
        },
      },
    ];

    for (const step of demoSteps) {
      setProgress(step.progress);
      setStages((prev) =>
        prev.map((s) => (s.id === step.stage ? { ...s, status: "done", detail: step.detail } : s))
      );
      setTelemetry((prev) => ({ ...prev, activeStage: step.stage, [step.stage]: step.visual }));
      await new Promise((r) => setTimeout(r, 900));
    }

    setResult(DEMO_ANALYSIS);
    setLoading(false);
  };

  const handleAnalyze = async (overrideQuery?: string) => {
    const activeQuery = (overrideQuery ?? query).trim();
    if (!activeQuery) return;
    setLoading(true);
    setError(null);
    setIsDemo(false);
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
    <div className="min-h-screen bg-[#f7f7f5] text-[#141413] lowercase">
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8">
        {/* Centered First-Screen Landing: Top Bar + Split Hero Aligned on Both Ends */}
        <div className="flex min-h-[calc(100vh-3rem)] flex-col justify-between">
          <header className="flex items-center justify-between text-xs text-[#52524e]">
            <span className="border-b border-[#141413] pb-0.5 text-[11px] font-medium lowercase text-[#141413]">
              ↳ analyze any app
            </span>
            <span className="text-xl font-extrabold lowercase tracking-[-0.04em] text-[#141413]">
              playscope
            </span>
            <span className="text-[11px] lowercase text-[#8c8c86]">google play</span>
          </header>

          {/* Main Headline (Left) & Search Panel (Right), Vertically Centered */}
          <section className="my-auto grid gap-10 py-12 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7">
              <h1 className="text-4xl font-normal lowercase leading-[1.12] tracking-[-0.03em] text-[#141413] sm:text-5xl lg:text-[56px]">
                reviews that <PixelPlayIcon /> deliver
                <br />
                uncommonly <PixelBotIcon /> clear
                <br />
                signals <PixelStarIcon />.
              </h1>
            </div>

            <div className="space-y-5 md:col-span-5">
              <p className="max-w-sm text-xs lowercase leading-relaxed text-[#52524e]">
                enter any google play app name or url to inspect reviews, sentiment, and
                discovered topics.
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
                onDemo={handleDemo}
              />
            </div>
          </section>

          {/* Clean Hairline Anchor */}
          <div
            ref={flowAnchorRef}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5e1] py-5"
          >
            <span className="font-mono text-[11px] lowercase text-[#8c8c86]">
              {result && !loading ? result.app.app_id : "scroll or search to begin"}
            </span>

            {result && !loading && (
              <nav className="flex items-center gap-1 rounded-full bg-[#141413] px-3 py-1.5 text-[11px] font-medium lowercase text-white">
                {[
                  { href: "#eda", label: "eda" },
                  { href: "#sentiment", label: "sentiment" },
                  { href: "#topics", label: "topics" },
                  { href: "#reviews", label: "reviews" },
                ].map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="rounded-full px-2.5 py-0.5 text-white/80 transition hover:text-white"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            )}
          </div>
        </div>

        {/* Below-the-fold Live Pipeline & Final Analysis */}
        <div className="pt-8">
          <ReviewTester />
        </div>

        {error && (
          <div className="my-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-rose-200 bg-rose-50 p-5 text-xs text-rose-900">
            <div>
              <strong className="font-semibold">pipeline error:</strong> {error}
            </div>
            <button
              type="button"
              onClick={handleDemo}
              className="rounded-full bg-[#141413] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272a]"
            >
              load offline demo →
            </button>
          </div>
        )}

        {loading && (
          <div className="py-8">
            <PipelineLoader stages={stages} progress={progress} telemetry={telemetry} />
          </div>
        )}

        {!loading && result && (
          <div className="animate-blur-soft space-y-14 pb-16 pt-6">
            {isDemo && (
              <div className="rounded-2xl border border-violet-200 bg-violet-50/70 px-5 py-3 text-xs text-violet-950">
                offline demo mode · showing cached sample analysis for spotify (start or wake the backend for live play store queries).
              </div>
            )}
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
