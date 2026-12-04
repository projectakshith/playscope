import type { AnalyzeResponse } from "@/types/analysis";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function analyzeApp(params: {
  query: string;
  review_count: number;
  n_topics: number;
}): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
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

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `Request failed with status ${res.status}`);
  }
  return res.json();
}
