import { expect, test } from "@playwright/test";

test("screenshot gallery moves through the screenshots and wraps around", async ({
  page,
}) => {
  await page.goto("/projects/battle490/");
  const picture = page.locator(".screenshots img");
  await expect(picture).toHaveAttribute("src", /ss1\.jpg$/);

  await page.locator(".w3-display-right").click();
  await expect(picture).toHaveAttribute("src", /ss2\.jpg$/);

  await page.locator(".w3-display-left").click();
  await page.locator(".w3-display-left").click();
  await expect(picture).toHaveAttribute("src", /ss7\.jpg$/);
});
