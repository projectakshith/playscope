"use client";

import React from "react";

const EXAMPLES = [
  "Minecraft",
  "Instagram",
  "Spotify",
  "WhatsApp",
  "PUBG Mobile",
  "Google Maps",
];

interface SearchFormProps {
  query: string;
  setQuery: (q: string) => void;
  reviewCount: number;
  setReviewCount: (n: number) => void;
  nTopics: number;
  setNTopics: (n: number) => void;
  loading: boolean;
  onSubmit: (overrideQuery?: string) => void;
  onDemo: () => void;
}

export function SearchForm({
  query,
  setQuery,
  reviewCount,
  setReviewCount,
  nTopics,
  setNTopics,
  loading,
  onSubmit,
  onDemo,
}: SearchFormProps) {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="app name or google play url..."
          className="flex-1 rounded-full border border-[#e0e0dc] bg-white px-5 py-3 text-sm text-[#141413] placeholder-[#a1a1aa] transition focus:border-[#141413] focus:outline-none"
          required
        />

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="group inline-flex items-center justify-between gap-4 rounded-full border border-[#e0e0dc] bg-white py-1.5 pl-5 pr-1.5 text-xs font-medium text-[#141413] transition hover:border-[#141413] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{loading ? "analyzing..." : "run pipeline"}</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#141413] text-[11px] text-white transition group-hover:translate-x-0.5">
            ›
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLES.map((app) => (
            <button
              key={app}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuery(app);
                onSubmit(app);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-medium lowercase transition ${
                query.toLowerCase() === app.toLowerCase()
                  ? "bg-[#141413] text-white"
                  : "border border-[#e5e5e1] bg-white text-[#52524e] hover:border-[#141413] hover:text-[#141413]"
              } disabled:opacity-40`}
            >
              {app}
            </button>
          ))}
          <button
            type="button"
            disabled={loading}
            onClick={onDemo}
            className="rounded-full border border-violet-200 bg-violet-50/70 px-3 py-1 text-[11px] font-medium lowercase text-violet-900 transition hover:border-violet-400 disabled:opacity-40"
          >
            demo
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Review count"
            value={reviewCount}
            onChange={(e) => setReviewCount(Number(e.target.value))}
            className="rounded-full border border-[#e5e5e1] bg-white px-3 py-1 text-[11px] font-medium text-[#141413] focus:border-[#141413] focus:outline-none"
          >
            <option value={100}>100 reviews</option>
            <option value={200}>200 reviews</option>
            <option value={300}>300 reviews</option>
            <option value={500}>500 reviews</option>
            <option value={1000}>1000 reviews</option>
          </select>

          <select
            aria-label="Topic count"
            value={nTopics}
            onChange={(e) => setNTopics(Number(e.target.value))}
            className="rounded-full border border-[#e5e5e1] bg-white px-3 py-1 text-[11px] font-medium text-[#141413] focus:border-[#141413] focus:outline-none"
          >
            {[3, 4, 5, 6, 7, 8].map((k) => (
              <option key={k} value={k}>
                {k} topics
              </option>
            ))}
          </select>
        </div>
      </div>
    </form>
  );
}
