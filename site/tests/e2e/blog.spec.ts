import { expect, test } from "@playwright/test";

test("blog lists posts newest first and opens a post with its Markdown body", async ({
  page,
}) => {
  await page.goto("/blog/");
  const titles = page.locator("h1.textblog");
  await expect(titles.nth(0)).toContainText("#003");
  await expect(titles.nth(2)).toContainText("#001");

  await titles.nth(1).click();
  await expect(page).toHaveURL(/\/blog\/002-import-html\/?$/);
  await expect(page.locator(".markdown-host h1")).toContainText(
    "Import HTML from other HTML file",
  );
});
