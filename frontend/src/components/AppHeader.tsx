"use client";

import React, { useState } from "react";
import type { AppInfo } from "@/types/analysis";

export function AppHeader({ app }: { app: AppInfo }) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <section className="grid gap-4 md:grid-cols-12">
      {/* Left Clean Split Panel */}
      <div className="flex flex-col justify-between rounded-3xl bg-white p-7 sm:p-9 border border-[#e5e5e1] md:col-span-7">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {app.genre && (
              <span className="rounded-full border border-[#e5e5e1] px-3 py-0.5 text-[11px] font-medium text-[#52524e]">
                {app.genre}
              </span>
            )}
            <span className="font-mono text-[11px] text-[#8c8c86]">{app.app_id}</span>
          </div>
          <h2 className="normal-case text-3xl font-semibold leading-[1.1] tracking-tight text-[#141413] sm:text-4xl">
            {app.title}
          </h2>
          <p className="normal-case text-xs font-medium text-[#8c8c86]">{app.developer ?? "Unknown Developer"}</p>
          {app.description_summary && (
            <p className="normal-case max-w-xl pt-2 text-xs leading-relaxed text-[#52524e]">
              {app.description_summary}
            </p>
          )}
        </div>

        {app.url && (
          <div className="pt-6">
            <a
              href={app.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#141413] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#2a2a28]"
            >
              <span>Open on Play Store</span>
              <span>↗</span>
            </a>
          </div>
        )}
      </div>

      {/* Right Accent Metric Panel */}
      <div className="flex flex-col justify-between rounded-3xl bg-[#141413] p-7 sm:p-9 text-white md:col-span-5">
        <div className="flex items-center justify-between">
          {app.icon && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={app.icon}
              alt={app.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-14 w-14 rounded-2xl border border-white/15 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 text-base font-semibold">
              {app.title.slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="rounded-full border border-white/15 px-3 py-1 font-mono text-[10px] lowercase tracking-widest text-white/70">
            Store Snapshot
          </span>
        </div>

        <div className="grid grid-cols-2 gap-6 pt-10">
          <div>
            <div className="font-mono text-[10px] lowercase tracking-widest text-white/50">
              Rating
            </div>
            <div className="mt-1 text-3xl font-light tracking-tight">
              {app.score ? `${app.score.toFixed(2)}★` : "N/A"}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] lowercase tracking-widest text-white/50">
              Installs
            </div>
            <div className="mt-1 text-2xl font-light tracking-tight">
              {app.installs ?? "N/A"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
