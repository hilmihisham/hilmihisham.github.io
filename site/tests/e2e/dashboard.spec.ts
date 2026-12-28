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

test("carousel arrows are narrow and page markers sit below the cards", async ({
  page,
}) => {
  await page.goto("/home/");
  const arrow = await page.locator(".carousel-control-prev").boundingBox();
  const card = await page
    .locator(".carousel-item.active .card")
    .first()
    .boundingBox();
  const markers = await page.locator(".carousel-indicators").boundingBox();
  expect(arrow!.width).toBeLessThan(100);
  expect(markers!.y).toBeGreaterThan(card!.y + card!.height);
});
