import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3229";
const DATABASE_URL = "postgres://postgres:local@127.0.0.1:55433/recruitflow";
process.env.DATABASE_URL = DATABASE_URL;
export default defineConfig({
  workers: 1,
  use: { baseURL, channel: process.env.CHROME_CHANNEL || "chrome" },
});
