import { expect, test } from "@playwright/test";

test("project carousel moves to the next and previous slide", async ({
  page,
}) => {
  await page.goto("/home/");
  const slides = page.locator(".carousel-item");
  await expect(slides.nth(0)).toHaveClass(/active/);

  await page.locator(".carousel-control-next").click();
  await expect(slides.nth(1)).toHaveClass(/active/);

  await page.locator(".carousel-control-prev").click();
  await expect(slides.nth(0)).toHaveClass(/active/);
});
