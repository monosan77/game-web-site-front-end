import { expect, test, type Page } from "@playwright/test";
import { login, registerAndLogin } from "./helpers/auth";

// プロフィールの画面の、ログアウトと退会。
// ログインしていない（トークンの Cookie が消えた）ときの /me は 204 になる（src/proxy.ts）

async function openProfileAsNewUser(page: Page, prefix: string) {
  const user = await registerAndLogin(page.request, prefix);
  await page.goto("/profile");
  await expect(page.getByText(user.nickname).first()).toBeVisible();
  return user;
}

test("ログアウトすると、ホームに移ってログインしていない状態になる", async ({ page }) => {
  await openProfileAsNewUser(page, "logout");

  await page.getByRole("button", { name: "ログアウト" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("banner").getByRole("button", { name: "ログイン" })).toBeVisible();
  expect((await page.request.get("/api/v1/me")).status()).toBe(204);
});

test("退会すると、ホームに移ってログインしていない状態になり、同じアカウントではログインできなくなる", async ({
  page,
}) => {
  const { email } = await openProfileAsNewUser(page, "delete");

  // 「やめる」では何も消えない
  await page.getByRole("button", { name: "退会する" }).click();
  const dialog = page.getByRole("dialog", { name: "退会しますか？" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "やめる" }).click();
  await expect(dialog).toBeHidden();
  expect((await page.request.get("/api/v1/me")).status()).toBe(200);

  // 「退会する」で削除される
  await page.getByRole("button", { name: "退会する" }).click();
  await dialog.getByRole("button", { name: "退会する" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("banner").getByRole("button", { name: "ログイン" })).toBeVisible();
  expect((await page.request.get("/api/v1/me")).status()).toBe(204);
  expect((await login(page.request, email)).status()).toBe(401);
});
