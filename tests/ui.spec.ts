import { test, expect } from "@playwright/test";
import { setup } from "../scripts/setup";
import { sql } from "../lib/db";
import { spawn, type ChildProcess } from "node:child_process";
let server: ChildProcess;
test.beforeAll(async ({ baseURL }) => {
  if (
    process.env.DATABASE_URL !==
    "postgres://postgres:local@127.0.0.1:55433/recruitflow"
  )
    throw Error("Test DB required");
  await setup(true);
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      new URL(baseURL!).port,
    ],
    { stdio: "inherit" },
  );
  await expect
    .poll(
      async () => {
        try {
          return (await fetch(baseURL!)).status;
        } catch {
          return 0;
        }
      },
      { timeout: 15000 },
    )
    .toBe(200);
});
test.beforeEach(async ({ page }) => {
  await setup(true);
  await page.goto("/");
  await page.getByLabel("Username").fill("dana");
  await page.getByLabel("Password").fill("Dana123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".user")).toContainText("Dana");
});
test.afterAll(async () => {
  server?.kill();
  await sql.end();
});
test("Lucia in two clicks, persistent after reload", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("Search by name or role").fill("Lucia");
  await page.getByText("Lucia Ferro").click();
  await page.getByRole("button", { name: "Add to opening" }).click();
  await page
    .locator("article")
    .filter({ hasText: "Customer Support Agent" })
    .getByRole("button", { name: "Add", exact: true })
    .click();
  await expect(page.getByText("draft", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("draft", { exact: true })).toBeVisible();
});
test("Mobile summary recovery", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.getByText("Naledi Stone").click();
  await page.getByRole("button", { name: "Add to opening" }).click();
  await page
    .locator("article")
    .filter({ hasText: "Support Engineer" })
    .getByRole("button", { name: "Add", exact: true })
    .click();
  await expect(page.getByRole("button", { name: "Present" })).toBeDisabled();
  await page.getByText("Add summary", { exact: true }).click();
  await page.getByRole("textbox").fill("Works on customer issues.");
  await page.getByText("Save summary").click();
  await page.getByRole("button", { name: "Present" }).click();
  await expect(page.getByText("presented", { exact: true })).toBeVisible();
});

test("Logout, reject wrong credentials, sign in as Omar", async ({ page }) => {
  await page.getByText("Sign out").click();
  await page.goto("/candidates/k1");
  await expect(page).toHaveURL(/login/);
  for (const password of ["incorrect", "Omar123!"]) {
    await page.getByLabel("Username").fill("omar");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    if (password === "incorrect")
      await expect(
        page.getByText(/Incorrect username or password/),
      ).toBeVisible();
  }
  await expect(page.locator(".user")).toContainText("Omar");
});
