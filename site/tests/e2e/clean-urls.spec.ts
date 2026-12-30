import { expect, test } from "@playwright/test";

// Old .html addresses must return 404 with no redirect, so the request is not followed.
test("old .html addresses return 404 without redirecting", async ({
  request,
}) => {
  for (const path of [
    "/cuaca.html",
    "/blog/001-blog-build.html",
    "/index.html",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
  }
});

test("clean URLs load, and unknown pages show the custom 404 page", async ({
  page,
  request,
}) => {
  const cuaca = await request.get("/cuaca", { maxRedirects: 0 });
  expect(cuaca.status()).toBe(200);

  const missing = await request.get("/does-not-exist", { maxRedirects: 0 });
  expect(missing.status()).toBe(404);
  await page.goto("/does-not-exist");
  await expect(page.locator("h2.sectiontext")).toHaveText("Page not found");
});
