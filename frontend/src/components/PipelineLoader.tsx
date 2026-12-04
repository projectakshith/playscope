"use client";

import React from "react";

export interface StageState {
  id: string;
  num: string;
  title: string;
  status: "pending" | "active" | "done";
  detail: string;
}

export function PipelineLoader({
  stages,
  progress,
}: {
  stages: StageState[];
  progress: number;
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

      {/* 6 Real-Time Pipeline Stages */}
      <div className="grid gap-3 md:grid-cols-2">
        {stages.map((stage) => {
          const isActive = stage.status === "active";
          const isDone = stage.status === "done";
          return (
            <div
              key={stage.id}
              className={`flex items-start gap-4 rounded-2xl border p-4 transition-all duration-300 ${
                isActive
                  ? "border-[#141413] bg-[#fafaf8]"
                  : isDone
                  ? "border-[#e5e5e1] bg-white"
                  : "border-[#f0f0ec] bg-white opacity-55"
              }`}
            >
              <div className="pt-0.5">
                {isDone ? (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#141413] text-[11px] text-white">
                    ✓
                  </span>
                ) : isActive ? (
                  <span className="relative flex h-6 w-6 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#141413] opacity-20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#141413]" />
                  </span>
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#e5e5e1] font-mono text-[10px] text-[#8c8c86]">
                    {stage.num}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#141413]">{stage.title}</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c86]">
                    {stage.status}
                  </span>
                </div>
                <p className="truncate font-mono text-[11px] text-[#52524e]">{stage.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
