import { expect, test, type Page } from "@playwright/test";

const days = [
  {
    date: "2026-12-30T00:00:00+08:00",
    morning_forecast: "Tiada hujan",
    afternoon_forecast: "Hujan petir",
    night_forecast: "Mendung",
    max_temp: 33,
    min_temp: 24,
  },
  {
    date: "2026-12-31T00:00:00+08:00",
    morning_forecast: "Berjerebu",
    afternoon_forecast: "Hujan lebat",
    night_forecast: "Cerah",
    max_temp: 32,
    min_temp: 23,
  },
];

const API = /api\.data\.gov\.my\/weather\/forecast/;

// Set per test to decide how the mocked API responds.
let apiMode: "ok" | "abort" | "rate-limited" = "ok";

async function mockApi(page: Page) {
  await page.route(API, (route) => {
    if (apiMode === "abort") return route.abort();
    if (apiMode === "rate-limited") {
      return route.fulfill({ status: 429, body: "" });
    }
    return route.fulfill({ json: days });
  });
}

async function search(page: Page, postcode: string) {
  await page.getByPlaceholder("Poskod").fill(postcode);
  await page.getByRole("button", { name: "Cari" }).click();
}

const heading = (page: Page) => page.locator("section.section2 h2");
const subtitle = (page: Page) => page.locator("#intro-cuaca h2");
const panels = (page: Page) => page.locator(".accordion-item");

test.beforeEach(async ({ page }) => {
  apiMode = "ok";
  await mockApi(page);
  await page.goto("/cuaca/");
});

test("a valid postcode shows the city, current weather, and forecast", async ({
  page,
}) => {
  await search(page, "50000");

  await expect(heading(page)).toHaveText("Kuala Lumpur");
  await expect(subtitle(page)).toContainText(
    "It's always sunny in Kuala Lumpur",
  );
  await expect(panels(page)).toHaveCount(2);
  await expect(page.locator("section.section2")).toContainText(
    /Morning|Afternoon|Night/,
  );
  await expect(page.locator("section.section3 p").first()).toContainText(
    "Cuaca API Endpoint: https://api.data.gov.my/weather/forecast?contains=Kuala%20Lumpur@location__location_name",
  );
});

test("HTTP 429 shows the rate-limit message and no forecast", async ({
  page,
}) => {
  apiMode = "rate-limited";
  await search(page, "50000");

  await expect(page.getByText("Too Many Request.")).toBeVisible();
  await expect(panels(page)).toHaveCount(0);
});

test("a failed search clears the previous forecast", async ({ page }) => {
  await search(page, "50000");
  await expect(panels(page)).toHaveCount(2);

  apiMode = "abort";
  await search(page, "43300");

  await expect(heading(page)).toHaveText("Seri Kembangan");
  await expect(
    page.getByText("Unable to reach the weather service. Please try again."),
  ).toBeVisible();
  await expect(panels(page)).toHaveCount(0);
  await expect(page.getByText("Cuaca API Endpoint")).toHaveCount(0);
});

test("an unknown postcode shows 'Poskod not found.' and no results", async ({
  page,
}) => {
  await search(page, "00000");

  await expect(heading(page)).toHaveText("Poskod not found.");
  await expect(panels(page)).toHaveCount(0);
  await expect(subtitle(page)).toContainText("It's always sunny in Malaysia");
});

test("Enter searches, and Padam resets the page", async ({ page }) => {
  await page.getByPlaceholder("Poskod").fill("50000");
  await page.getByPlaceholder("Poskod").press("Enter");
  await expect(heading(page)).toHaveText("Kuala Lumpur");

  await page.getByRole("button", { name: "Padam" }).click();

  await expect(page.getByPlaceholder("Poskod")).toHaveValue("");
  await expect(heading(page)).toHaveCount(0);
  await expect(panels(page)).toHaveCount(0);
  await expect(subtitle(page)).toContainText("It's always sunny in Malaysia");
});

test("the first day is open by default and panels toggle independently", async ({
  page,
}) => {
  await search(page, "50000");
  const buttons = page.locator(".accordion-button");

  await expect(buttons.nth(0)).toHaveAttribute("aria-expanded", "true");
  await expect(buttons.nth(1)).toHaveAttribute("aria-expanded", "false");

  await buttons.nth(1).click();

  await expect(buttons.nth(0)).toHaveAttribute("aria-expanded", "true");
  await expect(buttons.nth(1)).toHaveAttribute("aria-expanded", "true");
});
