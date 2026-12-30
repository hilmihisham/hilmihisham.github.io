import { describe, expect, it } from "vitest";
import {
  MESSAGES,
  buildForecastUrl,
  fetchForecast,
  getTimeOfDay,
  getWeatherIcon,
} from "../../src/lib/cuaca";

const day = {
  date: "2026-12-30T00:00:00+08:00",
  morning_forecast: "Tiada hujan",
  afternoon_forecast: "Hujan lebat",
  night_forecast: "Mendung",
  max_temp: 33,
  min_temp: 24,
};

const respondWith = (body: unknown, status = 200): typeof fetch =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

describe("buildForecastUrl", () => {
  it("encodes the city name and keeps the API filter format", () => {
    expect(buildForecastUrl("Seri Kembangan")).toBe(
      "https://api.data.gov.my/weather/forecast?contains=Seri%20Kembangan@location__location_name&limit=7&sort=date",
    );
  });
});

describe("getTimeOfDay", () => {
  it("switches period at 12:00 and 20:00", () => {
    expect(getTimeOfDay(11)).toBe("Morning");
    expect(getTimeOfDay(12)).toBe("Afternoon");
    expect(getTimeOfDay(19)).toBe("Afternoon");
    expect(getTimeOfDay(20)).toBe("Night");
  });
});

describe("getWeatherIcon", () => {
  it("checks 'tiada hujan' before 'hujan' so dry weather gets the sun icon", () => {
    expect(getWeatherIcon("Tiada hujan")).toBe("bi-sun");
    expect(getWeatherIcon("Hujan lebat")).toBe("bi-cloud-drizzle");
  });

  it("checks 'berjerebu' first", () => {
    expect(getWeatherIcon("Berjerebu dan hujan")).toBe("bi-cloud-haze2");
  });

  it("returns null when no keyword matches", () => {
    expect(getWeatherIcon("Cerah")).toBeNull();
  });
});

describe("fetchForecast", () => {
  it("returns the days and the request URL on success", async () => {
    const result = await fetchForecast("Seri Kembangan", respondWith([day]));
    expect(result).toEqual({
      ok: true,
      days: [day],
      url: buildForecastUrl("Seri Kembangan"),
    });
  });

  it("reports rate limiting for HTTP 429", async () => {
    const result = await fetchForecast("Seri Kembangan", respondWith({}, 429));
    expect(result).toEqual({ ok: false, message: MESSAGES.rateLimited });
  });

  it("reports an unavailable service for other HTTP errors", async () => {
    const result = await fetchForecast("Seri Kembangan", respondWith({}, 500));
    expect(result).toEqual({ ok: false, message: MESSAGES.unavailable });
  });

  it("reports an unavailable service when the request fails", async () => {
    const failingFetch = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    const result = await fetchForecast("Seri Kembangan", failingFetch);
    expect(result).toEqual({ ok: false, message: MESSAGES.unavailable });
  });

  it("reports no data for an empty list", async () => {
    const result = await fetchForecast("Seri Kembangan", respondWith([]));
    expect(result).toEqual({ ok: false, message: MESSAGES.noData });
  });
});
