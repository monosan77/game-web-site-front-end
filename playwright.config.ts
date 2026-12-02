import { defineConfig, devices } from "@playwright/test";

// E2E テストの設定（docs/e2e.md 参照）
// back-end（../back-end の docker compose）と front-end の開発サーバーを立ち上げ、実際のブラウザで画面を操作する。
// どちらもすでに動いていればそれを使う。
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // CI では失敗したときに見られるよう HTML レポートも出す（check.yml でアップロードする）
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // フォアグラウンドで起動し、テストが終わったら止める（すでに動いていればそれを使い、止めない）
      command: "cd ../back-end && docker compose up app",
      url: "http://localhost:8080/actuator/health",
      reuseExistingServer: true,
      // 初回は Gradle のビルドがあるため時間がかかる
      timeout: 300_000,
      gracefulShutdown: { signal: "SIGINT", timeout: 30_000 },
    },
    {
      // CI では本番に近い状態で確かめるため、ビルド済みのもの（npm run build）を動かす
      command: process.env.CI ? "sh scripts/start-standalone.sh" : "npm run dev",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
