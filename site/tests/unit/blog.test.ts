import { expect, test } from "vitest";
import { formatBlogDate } from "../../src/lib/blog";

test("formats blog dates the way the posts show them", () => {
  expect(formatBlogDate(new Date("2020-04-17"))).toBe("17 April 2020");
  expect(formatBlogDate(new Date("2025-01-31"))).toBe("31 January 2025");
});
