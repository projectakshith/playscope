import type { AnalyzeResponse } from "@/types/analysis";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export interface PipelineProgressEvent {
  stage: "html" | "scrape" | "eda" | "features" | "sentiment" | "topics" | "complete" | "error";
  status: "active" | "done" | "error";
  detail: string;
  progress: number;
  visual?: Record<string, unknown>;
  payload?: AnalyzeResponse;
}

export async function analyzeAppStream(
  params: {
    query: string;
    review_count: number;
    n_topics: number;
  },
  onEvent: (ev: PipelineProgressEvent) => void
): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/analyze/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: params.query,
      review_count: params.review_count,
      n_topics: params.n_topics,
      lang: "en",
      country: "us",
    }),
  });

  if (!res.ok || !res.body) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `Request failed with status ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalPayload: AnalyzeResponse | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const ev = JSON.parse(trimmed) as PipelineProgressEvent;
      onEvent(ev);
      if (ev.stage === "error") {
        throw new Error(ev.detail || "Analysis pipeline failed");
      }
      if (ev.stage === "complete" && ev.payload) {
        finalPayload = ev.payload;
      }
    }
  }

  if (!finalPayload) {
    throw new Error("Stream ended without an analysis payload.");
  }
  return finalPayload;
}

export interface PredictReviewResult {
  raw_text: string;
  cleaned_text: string;
  predicted_sentiment: "Positive" | "Neutral" | "Negative";
  top_terms: Array<{ term: string; tfidf: number; weight: number }>;
  note: string;
}

export async function predictCustomReview(text: string): Promise<PredictReviewResult> {
  const res = await fetch(`${API_BASE}/api/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `Prediction failed with status ${res.status}`);
  }
  return res.json();
}
