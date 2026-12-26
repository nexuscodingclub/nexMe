import { expect, test } from "@playwright/test";

test("home page renders cleanly with no console errors", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /shareable session cards/i }),
  ).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
