import { api, expect, login, test } from "./fixtures";
import type { Page } from "@playwright/test";

async function showFilters(page: Page) {
  const filters = page.locator("#filters");
  if (!(await filters.isVisible())) {
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    await expect(filters).toHaveClass(/\bshow\b/);
  }
}

test("demo search sends queries, renders results and handles empty results", async ({
  page,
}) => {
  await page.goto("/transcripts/search?calls_demo[query]=dispatch");
  await expect(page.locator(".transcript-result")).toContainText(
    "Michigan Avenue",
  );
  await expect(page.locator("[data-timeline]")).toBeHidden();
  const input = page.locator("#transcript-query input[type=search]");
  await expect(input).toHaveValue("dispatch");
  const query = page.waitForRequest(
    (request) =>
      request.url() === `${api}/multi-search` &&
      request
        .postDataJSON()
        .queries.some((q: { q?: string }) => q.q === "Michigan"),
  );
  await input.fill("Michigan");
  await query;
  await expect(page).toHaveURL(/Michigan/);
  await input.fill("nomatch");
  await expect(page.locator("#transcript-hits")).toContainText(
    "No transmissions match these filters.",
  );
});

test("transcript playback opens the real local audio and context link", async ({
  page,
  isMobile,
}) => {
  await page.goto("/transcripts/search?calls_demo[query]=dispatch");
  const result = page.locator(".transcript-result");
  await expect(result).toHaveCount(1);
  if (isMobile) {
    await result
      .getByRole("button", { name: "More Details", exact: true })
      .click();
    await expect(result.locator("#hit-e2e-call-1-metadata-col")).toHaveClass(
      /\bshow\b/,
    );
  }
  const audio = page.waitForResponse(`${api}/e2e/recording.mp3`);
  await result.getByRole("button", { name: "Play Audio", exact: true }).click();
  expect((await audio).ok()).toBeTruthy();
  await expect(result.locator("audio")).toBeVisible();
  await expect(
    result.getByRole("link", { name: "Download Audio" }),
  ).toHaveAttribute("href", `${api}/e2e/recording.mp3`);
  await result.getByRole("link", { name: "Show call context" }).click();
  await expect(page).toHaveURL(/#hit-e2e-call-1$/);
  await expect(page.locator("#hit-e2e-call-1")).toHaveClass(/selected/);
});

test("search provider errors display recovery guidance", async ({ page }) => {
  await page.goto("/transcripts/search?calls_demo[query]=dispatch");
  await expect(page.locator(".transcript-result")).toBeVisible();
  await page
    .locator("#transcript-query input[type=search]")
    .fill("provider-error");
  await expect(page.locator("[data-search-status]")).toContainText(
    "Could not load transcripts.",
  );
});

test("paid members can save, reopen, and delete a search", async ({
  page,
}, info) => {
  await login(page);
  const name = `Saved ${info.project.name} search`;
  await page.goto("/transcripts/search?calls_2026_10[query]=dispatch");
  await expect(page.locator("[data-transcript-search]")).toHaveAttribute(
    "data-demo",
    "false",
  );
  await expect(page.locator(".transcript-result")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept(name));
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await showFilters(page);
  const saved = page.locator("[data-saved-searches]");
  await expect(saved.getByRole("link", { name, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".transcript-result")).toBeVisible();
  await showFilters(page);
  await expect(saved.getByRole("link", { name, exact: true })).toBeVisible();
  await saved.getByRole("link", { name, exact: true }).click();
  await expect(
    page.locator("#transcript-query input[type=search]"),
  ).toHaveValue("dispatch");
  await showFilters(page);
  page.once("dialog", (dialog) => dialog.accept());
  await saved
    .getByRole("button", { name: `Delete ${name}`, exact: true })
    .click();
  await expect(saved.getByRole("link", { name, exact: true })).toHaveCount(0);
});

test("archive month selection retains the paid search query", async ({
  page,
}) => {
  await login(page);
  await page.goto("/transcripts/search?calls_2026_10[query]=dispatch");
  await expect(page.locator(".transcript-result")).toBeVisible();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Archive month", { exact: true }).fill("2025-10");
  await expect(page).toHaveURL(/calls_2025_10/);
  await expect(
    page.locator("#transcript-query input[type=search]"),
  ).toHaveValue("dispatch");
});

test("private timeline retains ordered citations and reopens the original call", async ({
  page,
}, info) => {
  await login(page);
  const name = "Timeline " + info.project.name;
  await page.goto("/transcripts/search?calls_2026_10[query]=timeline");
  await expect(page.locator(".transcript-result")).toHaveCount(2);
  page.once("dialog", (dialog) => dialog.accept(name));
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const panel = page.locator("[data-timeline]");
  const rows = panel.locator("li");
  await expect(panel.locator("option:checked")).toHaveText(name);
  await page.locator("#hit-e2e-call-1 [data-cite]").click();
  await expect(rows).toHaveCount(1);
  await page.locator("#hit-earlier [data-cite]").click();
  await expect(rows).toHaveCount(2);
  await page.reload();
  await expect(panel).toBeVisible();
  await showFilters(page);
  await page.getByRole("link", { name, exact: true }).click();
  await expect(rows.first()).toContainText("Call earlier");
  await expect(rows.last()).toContainText("chi_cpd / Chi PD Zone 7");
  await expect(panel).not.toContainText("Michigan Avenue");
  await rows.first().getByRole("button").click();
  await expect(rows).toHaveCount(1);
  await rows.last().getByRole("link").click();
  await expect(page).toHaveURL(/#hit-e2e-call-1$/);
  expect(
    new URL(page.url()).searchParams.get("calls_2026_10[range][start_time]"),
  ).toBe("1793422800:1793422800");
  const source = page.locator("#hit-e2e-call-1.selected");
  await expect(source).toContainText("Michigan Avenue");
  const audio = page.waitForResponse(api + "/e2e/recording.mp3");
  await source.getByRole("button", { name: "Play Audio" }).click();
  expect((await audio).ok()).toBeTruthy();
  await expect(panel.locator("option:checked")).toHaveText(name);
  await expect(rows).toHaveCount(1);
});
