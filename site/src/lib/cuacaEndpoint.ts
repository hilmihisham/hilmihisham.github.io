// Logic for /api/cuaca/forecast. It lives apart from the route file so unit tests
// can call it with a fake fetch and a fake cache.
import { buildForecastUrl, MESSAGES } from "./cuaca";

// Limits input size. Real city names are much shorter.
export const MAX_CITY_LENGTH = 100;
// How long a forecast stays cached. Browsers can also reuse the response for this long.
export const CACHE_MAX_AGE_SECONDS = 30 * 60;

// Injected so tests can replace fetch and the cache. Passing cache: null turns caching off.
export type EndpointDeps = {
  fetchImpl: typeof fetch;
  cache: Pick<Cache, "match" | "put"> | null;
};

function json(body: unknown, status: number, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export async function handleForecastRequest(
  url: URL,
  deps: EndpointDeps,
): Promise<Response> {
  const city = url.searchParams.get("city")?.trim() ?? "";
  if (!city || city.length > MAX_CITY_LENGTH) {
    return json({ error: "Invalid city." }, 400);
  }

  // Cache key: the endpoint URL with a lowercased city, so "Seri Kembangan" and "seri kembangan" share one entry.
  const cacheKey = new Request(
    `${url.origin}${url.pathname}?city=${encodeURIComponent(city.toLowerCase())}`,
  );
  // On a cache miss (or with no cache), match() returns undefined and we ask the upstream API.
  const cached = await deps.cache?.match(cacheKey);
  if (cached) return cached;

  let upstream: Response;
  try {
    // A failed request (for example, no network) throws. The page then shows the "unavailable" message.
    upstream = await deps.fetchImpl(buildForecastUrl(city));
  } catch {
    return json({ error: MESSAGES.unavailable }, 502);
  }
  // Pass the rate limit through as 429, so the page shows its rate-limit message.
  if (upstream.status === 429)
    return json({ error: MESSAGES.rateLimited }, 429);
  if (!upstream.ok) return json({ error: MESSAGES.unavailable }, 502);

  let data: unknown;
  try {
    data = await upstream.json();
  } catch {
    return json({ error: MESSAGES.unavailable }, 502);
  }
  // The API should always send a list. Anything else counts as a failure.
  if (!Array.isArray(data)) return json({ error: MESSAGES.unavailable }, 502);

  const response = json(data, 200, {
    "Cache-Control": `public, max-age=${CACHE_MAX_AGE_SECONDS}`,
  });
  // Only cache real results. An empty list or an error is not cached.
  if (data.length > 0 && deps.cache) {
    // cache.put reads the response body, so store a copy and return the original.
    await deps.cache.put(cacheKey, response.clone());
  }
  return response;
}
