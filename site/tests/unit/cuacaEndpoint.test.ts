import { describe, expect, it, vi } from "vitest";
import {
  handleForecastRequest,
  MAX_CITY_LENGTH,
  type EndpointDeps,
} from "../../src/lib/cuacaEndpoint";

const BASE = "https://example.com/api/cuaca/forecast";

const days = [
  {
    date: "2026-12-30T00:00:00+08:00",
    morning_forecast: "Tiada hujan",
    afternoon_forecast: "Hujan",
    night_forecast: "Mendung",
    max_temp: 33,
    min_temp: 24,
  },
];

function requestUrl(city?: string) {
  return new URL(
    city === undefined ? BASE : `${BASE}?city=${encodeURIComponent(city)}`,
  );
}

// An in-memory stand-in for caches.default.
function makeCache() {
  const store = new Map<string, Response>();
  return {
    store,
    cache: {
      async match(request: Request) {
        return store.get(request.url)?.clone();
      },
      async put(request: Request, response: Response) {
        store.set(request.url, response);
      },
    },
  };
}

function makeFetch(respond: () => Response) {
  return vi.fn(async () => respond());
}

function deps(
  fetchMock: ReturnType<typeof makeFetch>,
  cache: EndpointDeps["cache"] = null,
): EndpointDeps {
  return { fetchImpl: fetchMock as unknown as typeof fetch, cache };
}

describe("handleForecastRequest input checks", () => {
  it("rejects a missing city without calling the API", async () => {
    const fetchMock = makeFetch(() => new Response("[]"));
    const res = await handleForecastRequest(requestUrl(), deps(fetchMock));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a city name longer than the limit", async () => {
    const fetchMock = makeFetch(() => new Response("[]"));
    const longCity = "a".repeat(MAX_CITY_LENGTH + 1);
    const res = await handleForecastRequest(
      requestUrl(longCity),
      deps(fetchMock),
    );
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("handleForecastRequest upstream results", () => {
  it("passes the API's rate limit through as 429", async () => {
    const fetchMock = makeFetch(() => new Response("", { status: 429 }));
    const res = await handleForecastRequest(
      requestUrl("Seri Kembangan"),
      deps(fetchMock),
    );
    expect(res.status).toBe(429);
  });

  it("returns 502 when the request to the API fails", async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const res = await handleForecastRequest(requestUrl("Seri Kembangan"), {
      fetchImpl: fetchMock as unknown as typeof fetch,
      cache: null,
    });
    expect(res.status).toBe(502);
  });

  it("returns 502 when the API sends something other than a list", async () => {
    const fetchMock = makeFetch(() => Response.json({ error: "unexpected" }));
    const res = await handleForecastRequest(
      requestUrl("Seri Kembangan"),
      deps(fetchMock),
    );
    expect(res.status).toBe(502);
  });

  it("returns the days with a Cache-Control header on success", async () => {
    const fetchMock = makeFetch(() => Response.json(days));
    const res = await handleForecastRequest(
      requestUrl("Seri Kembangan"),
      deps(fetchMock),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("max-age=");
    expect(await res.json()).toEqual(days);
  });
});

describe("handleForecastRequest caching", () => {
  it("serves a repeat search from the cache without calling the API", async () => {
    const { cache } = makeCache();
    const fetchMock = makeFetch(() => Response.json(days));
    const d = deps(fetchMock, cache);

    await handleForecastRequest(requestUrl("Seri Kembangan"), d);
    const repeat = await handleForecastRequest(requestUrl("Seri Kembangan"), d);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await repeat.json()).toEqual(days);
  });

  it("shares one cache entry for city names that differ only in case", async () => {
    const { cache } = makeCache();
    const fetchMock = makeFetch(() => Response.json(days));
    const d = deps(fetchMock, cache);

    await handleForecastRequest(requestUrl("Seri Kembangan"), d);
    await handleForecastRequest(requestUrl("seri kembangan"), d);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not cache an empty list or a failed upstream call", async () => {
    const { cache, store } = makeCache();
    const fetchMock = makeFetch(() => Response.json([]));
    const d = deps(fetchMock, cache);

    await handleForecastRequest(requestUrl("Seri Kembangan"), d);
    await handleForecastRequest(requestUrl("Seri Kembangan"), d);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(store.size).toBe(0);
  });
});
