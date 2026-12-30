// Malaysian government weather API. Called straight from the browser, as the original page did.
export const FORECAST_API = "https://api.data.gov.my/weather/forecast";

// Wording is kept from the original cuaca.html so users see the same messages.
export const MESSAGES = {
  rateLimited: "Too Many Request. Please try again in a minute.",
  unavailable: "Unable to reach the weather service. Please try again.",
  noData:
    "No weather data found for chosen city. Please try again using nearby postcode.",
} as const;

export type ForecastDay = {
  date: string;
  morning_forecast: string;
  afternoon_forecast: string;
  night_forecast: string;
  max_temp: number;
  min_temp: number;
};

export type TimeOfDay = "Morning" | "Afternoon" | "Night";

export type ForecastResult =
  | { ok: true; days: ForecastDay[]; url: string }
  | { ok: false; message: string };

// The "contains" filter matches the city in the API's location field.
// Only the city name is encoded; the "@" separator must stay as it is.
export function buildForecastUrl(city: string): string {
  return `${FORECAST_API}?contains=${encodeURIComponent(city)}@location__location_name&limit=7&sort=date`;
}

// Never throws. Every failure becomes a ForecastResult with a message to show.
// fetchImpl is a parameter so unit tests can pass a fake fetch.
export async function fetchForecast(
  city: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ForecastResult> {
  const url = buildForecastUrl(city); // to show original API URL under weekly weather table
  try {
    // use our local API endpoint instead of calling the government API directly
    const response = await fetchImpl(
      `/api/cuaca/forecast?city=${encodeURIComponent(city)}`,
    );

    // 429 is the API's rate limit, so it gets its own message.
    if (response.status === 429) {
      return { ok: false, message: MESSAGES.rateLimited };
    }
    if (!response.ok) {
      return { ok: false, message: MESSAGES.unavailable };
    }
    // A successful response should be a list of days. Anything else is a failure.
    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
      return { ok: false, message: MESSAGES.unavailable };
    }
    if (data.length === 0) {
      return { ok: false, message: MESSAGES.noData };
    }
    return { ok: true, days: data as ForecastDay[], url };
  } catch {
    // Network errors and invalid JSON both end up here.
    return { ok: false, message: MESSAGES.unavailable };
  }
}

// Takes the local hour (0-23). The boundaries are 12:00 and 20:00, as on the original page.
export function getTimeOfDay(hour: number): TimeOfDay {
  if (hour < 12) return "Morning";
  if (hour < 20) return "Afternoon";
  return "Night";
}

// Keywords are checked in order and the first match wins. "tiada hujan" ("no rain")
// contains "hujan" ("rain"), so it must come before "hujan" or dry days get the rain icon.
const WEATHER_ICONS: { keyword: string; icon: string }[] = [
  { keyword: "berjerebu", icon: "bi-cloud-haze2" },
  { keyword: "tiada hujan", icon: "bi-sun" },
  { keyword: "hujan", icon: "bi-cloud-drizzle" },
  { keyword: "ribut", icon: "bi-cloud-lightning-rain" },
  { keyword: "mendung", icon: "bi-clouds" },
];

export function getWeatherIcon(forecast: string): string | null {
  const text = forecast.toLowerCase();
  return (
    WEATHER_ICONS.find(({ keyword }) => text.includes(keyword))?.icon ?? null
  );
}

// Month and weekday names follow the browser's default language, as on the original page.
export function formatForecastDate(isoDate: string): string {
  const date = new Date(Date.parse(isoDate));
  const dayOfMonth = date.getDate();
  const month = date.toLocaleString("default", { month: "long" });
  const weekday = date.toLocaleString("default", { weekday: "long" });
  return `${dayOfMonth} ${month}, ${weekday}`;
}
