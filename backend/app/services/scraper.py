"""Custom Google Play Store scraper built with httpx, lxml, and Play Store RPC."""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import parse_qs, quote_plus, urlparse

import httpx
from lxml import html

from app.schemas.models import AppInfo, SearchAppResult

PACKAGE_ID_RE = re.compile(r"^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$")
APP_HREF_ID_RE = re.compile(r"/store/apps/details\?id=([a-zA-Z0-9_.]+)")
DS5_DATA_RE = re.compile(r"data:(\[.*\]),\s*sideChannel:", re.DOTALL)

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}


def extract_app_id_from_input(query: str) -> str | None:
    """Extract a Google Play package ID from a URL or direct package ID string."""
    cleaned = query.strip()
    if not cleaned:
        return None

    if cleaned.startswith("http://") or cleaned.startswith("https://") or "play.google.com" in cleaned:
        parsed = urlparse(cleaned if cleaned.startswith("http") else f"https://{cleaned}")
        qs = parse_qs(parsed.query)
        if "id" in qs and qs["id"]:
            return qs["id"][0].strip()

    if PACKAGE_ID_RE.match(cleaned):
        return cleaned

    return None


def search_apps(query: str, lang: str = "en", country: str = "us", n_hits: int = 6) -> list[SearchAppResult]:
    """Search Google Play Store HTML directly using httpx and lxml XPath."""
    url = f"https://play.google.com/store/search?q={quote_plus(query)}&c=apps&hl={lang}&gl={country}"
    resp = httpx.get(url, headers=DEFAULT_HEADERS, follow_redirects=True, timeout=15)
    resp.raise_for_status()

    tree = html.fromstring(resp.text)
    anchors = tree.xpath("//a[contains(@href, '/store/apps/details?id=')]")

    results: list[SearchAppResult] = []
    seen_ids: set[str] = set()

    for anchor in anchors:
        href = anchor.get("href") or ""
        match = APP_HREF_ID_RE.search(href)
        if not match:
            continue
        app_id = match.group(1)
        if app_id in seen_ids:
            continue
        seen_ids.add(app_id)

        texts = [t.strip() for t in anchor.xpath(".//text()") if t.strip()]
        title = texts[0] if texts else app_id
        developer = texts[1] if len(texts) > 1 else None
        icon = (anchor.xpath(".//img/@src") or [None])[0]

        results.append(
            SearchAppResult(
                app_id=app_id,
                title=title,
                developer=developer,
                score=None,
                icon=icon,
                genre=None,
            )
        )
        if len(results) >= n_hits:
            break

    return results


def _safe_get(obj: Any, *indices: int) -> Any:
    cur = obj
    for idx in indices:
        if not isinstance(cur, list) or idx >= len(cur):
            return None
        cur = cur[idx]
    return cur


def resolve_app(query: str, lang: str = "en", country: str = "us") -> AppInfo:
    """Resolve an app name, package ID, or Play Store URL into AppInfo via lxml."""
    app_id = extract_app_id_from_input(query)
    if app_id is None:
        hits = search_apps(query, lang=lang, country=country, n_hits=5)
        if not hits:
            raise ValueError(f"No Google Play Store app found for query: '{query}'")
        # Prefer primary mobile app over TV/Wear variants when searching by name
        non_tv = [h for h in hits if ".tv." not in h.app_id and not h.app_id.endswith(".tv")]
        app_id = (non_tv[0] if non_tv else hits[0]).app_id

    url = f"https://play.google.com/store/apps/details?id={app_id}&hl={lang}&gl={country}"
    resp = httpx.get(url, headers=DEFAULT_HEADERS, follow_redirects=True, timeout=15)
    if resp.status_code == 404:
        raise ValueError(f"Google Play Store app '{app_id}' was not found (404).")
    resp.raise_for_status()

    tree = html.fromstring(resp.text)

    title = "".join(tree.xpath("//h1[@itemprop='name']//text() | //h1//text()")).strip() or app_id
    developer = "".join(tree.xpath("//a[contains(@href, '/store/apps/dev')]//text()")).strip() or None
    icon = (tree.xpath("//meta[@property='og:image']/@content") or [None])[0]
    description = (tree.xpath("//meta[@name='description']/@content") or [None])[0]
    genre = (
        "".join(
            tree.xpath(
                "//div[@itemprop='genre']//span//text() | //a[contains(@href, '/store/apps/category/')]//span//text()"
            )[:1]
        ).strip()
        or None
    )

    score: float | None = None
    installs: str | None = None
    ratings: int | None = None

    ds5_script = "".join(tree.xpath("//script[contains(text(), \"key: 'ds:5'\")]/text()"))
    m = DS5_DATA_RE.search(ds5_script)
    if m:
        try:
            ds5 = json.loads(m.group(1))
            app_data = _safe_get(ds5, 1, 2)
            raw_score = _safe_get(app_data, 51, 0, 1)
            if isinstance(raw_score, (int, float)):
                score = round(float(raw_score), 2)
            raw_ratings = _safe_get(app_data, 51, 2, 1)
            if isinstance(raw_ratings, int):
                ratings = raw_ratings
            raw_installs = _safe_get(app_data, 13, 0)
            if isinstance(raw_installs, str):
                installs = raw_installs
        except json.JSONDecodeError:
            pass

    if description and len(description) > 260:
        description = description[:257].rstrip() + "..."

    return AppInfo(
        app_id=app_id,
        title=title,
        developer=developer,
        score=score,
        ratings=ratings,
        reviews_count=None,
        installs=installs,
        genre=genre,
        icon=icon,
        url=url,
        description_summary=description,
    )


def _parse_review_entry(entry: list[Any]) -> dict[str, Any] | None:
    if not isinstance(entry, list) or len(entry) < 5:
        return None
    content = entry[4]
    if not content:
        return None

    user_name = _safe_get(entry, 1, 0)
    score = entry[2] if isinstance(entry[2], int) else 3
    thumbs = entry[6] if len(entry) > 6 and isinstance(entry[6], int) else 0
    app_version = entry[10] if len(entry) > 10 and isinstance(entry[10], str) else None

    at_dt: datetime | None = None
    ts_block = entry[5] if len(entry) > 5 else None
    if isinstance(ts_block, list) and ts_block and isinstance(ts_block[0], (int, float)):
        at_dt = datetime.fromtimestamp(float(ts_block[0]), tz=timezone.utc)

    return {
        "reviewId": str(entry[0]),
        "userName": user_name,
        "content": str(content),
        "score": score,
        "thumbsUpCount": thumbs,
        "at": at_dt,
        "reviewCreatedVersion": app_version,
    }


def fetch_reviews(
    app_id: str,
    count: int = 250,
    lang: str = "en",
    country: str = "us",
    on_batch: Any = None,
) -> list[dict[str, Any]]:
    """Fetch up to `count` paginated reviews directly from Play Store batchexecute RPC."""
    rpc_url = f"https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=UsvDTd&hl={lang}&gl={country}"
    headers = {
        **DEFAULT_HEADERS,
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
    }

    collected: list[dict[str, Any]] = []
    continuation_token: str | None = None
    batch_size = min(100, count)

    with httpx.Client(headers=headers, timeout=20, follow_redirects=True) as client:
        while len(collected) < count:
            req_batch = min(batch_size, count - len(collected))
            # Sort=2 (Newest)
            inner = json.dumps(
                [None, None, [2, 2, [req_batch, None, continuation_token], None, []], [app_id, 7]]
            )
            outer = json.dumps([[["UsvDTd", inner, None, "generic"]]])

            resp = client.post(rpc_url, data={"f.req": outer})
            resp.raise_for_status()

            json_lines = [ln for ln in resp.text.splitlines() if ln.strip().startswith("[[")]
            if not json_lines:
                break

            outer_data = json.loads(json_lines[0])
            inner_str = _safe_get(outer_data, 0, 2)
            if not inner_str:
                break

            payload = json.loads(inner_str)
            raw_entries = payload[0] if isinstance(payload, list) and payload else []
            if not raw_entries:
                break

            batch_snippets: list[str] = []
            for entry in raw_entries:
                parsed = _parse_review_entry(entry)
                if parsed is not None:
                    collected.append(parsed)
                    if len(batch_snippets) < 3:
                        txt = parsed["content"].strip()
                        batch_snippets.append(txt[:90] + ("..." if len(txt) > 90 else ""))
                    if len(collected) >= count:
                        break

            if on_batch is not None:
                on_batch(len(collected), count, batch_snippets)

            next_token = _safe_get(payload, 1, -1)
            if not isinstance(next_token, str) or not next_token or next_token == continuation_token:
                break
            continuation_token = next_token

    return collected[:count]
