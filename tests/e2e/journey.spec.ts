import { expect, test } from "@playwright/test";

test("public pages, 375px layout, unknown verify, and admin guard", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  // 1. Mobile 375px viewport on home page
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /get your session card/i }),
  ).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);

  // 2. Privacy page
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { name: /privacy and your data/i }),
  ).toBeVisible();

  // 3. Unknown certificate verification
  await page.goto("/verify/UNKNOWN12345");
  await expect(
    page.getByRole("heading", { name: /no certificate found/i }),
  ).toBeVisible();

  // 4. Unauthenticated admin access redirects to sign-in
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/sign-in/);

  // 5. Health endpoint returns { ok: true }
  const healthRes = await page.request.get("/api/health");
  expect(healthRes.ok()).toBe(true);
  expect(await healthRes.json()).toEqual({ ok: true });

  expect(consoleErrors).toEqual([]);
});
