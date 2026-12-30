import { expect, test } from "@playwright/test";

import { enabledAuthProviders } from "../src/lib/auth-providers";
import { loginDestination } from "../src/lib/auth-redirect";

test("เปิดใช้เฉพาะช่องทางที่ร้านเลือกและ Supabase พร้อมให้บริการ", () => {
    expect(enabledAuthProviders({ discord: false }, ["google", "discord"])).toEqual([
        { id: "google", ready: true },
        { id: "facebook", ready: false },
    ]);
    expect(enabledAuthProviders({}, null).some((option) => option.ready)).toBe(false);
});

test("ปลายทางหลังล็อกอินต้องเป็นหน้าภายในร้าน", () => {
    for (const next of [
        "https://example.org",
        "//example.org",
        "/\\example.org",
        "/a/..//example.org",
        "/\t/example.org",
        ["/"],
    ]) {
        expect(loginDestination(next)).toBe("/account");
    }
    expect(loginDestination("/account/wallet?tab=topup#history")).toBe("/account/wallet?tab=topup#history");
});

test("ยกเลิก OAuth กลับหน้าร้านโดยไม่ส่งรายละเอียดผิดพลาดต่อ", async ({ request, baseURL }) => {
    const res = await request.get("/auth/callback?error=access_denied&error_description=private&fallback=register", {
        maxRedirects: 0,
    });
    expect(res.headers().location).toBe(`${baseURL}/register?error=oauth_failed#`);
    expect(res.headers()["cache-control"]).toContain("no-store");
});

test("โหมดตัวอย่างยังแสดงฟอร์ม และปิดปุ่มที่ไม่มีบัญชีผู้ให้บริการ", async ({ page }) => {
    for (const path of ["/login", "/register"]) {
        await page.goto(path);
        for (const name of ["Google", "Discord", "Facebook"]) {
            await expect(page.getByRole("button", { name, exact: true })).toBeDisabled();
        }
        await expect(page.locator("#password")).toBeVisible();
    }
});

// ชื่อร้านเหนือการ์ด = ชื่อจากข้อมูลร้าน (components/layout/auth-brand.tsx) โหมดตัวอย่างไม่มีโลโก้ จึงต้องไม่มีรูป
test("หน้าเข้าสู่ระบบแสดงชื่อร้านและกดกลับหน้าแรกได้", async ({ page }) => {
    await page.goto("/login");
    const brand = page.getByRole("link", { name: "varinzxify", exact: true });
    await expect(brand).toBeVisible();
    await expect(brand).toHaveAttribute("href", "/");
    await expect(brand.locator("img")).toHaveCount(0);
});

test("ร้านไม่มีโลโก้ หัวเว็บแสดงแค่ชื่อร้าน ไม่มีไอคอนแทน", async ({ page }) => {
    await page.goto("/");
    const brand = page.locator("[data-store-header]").getByRole("link", { name: "varinzxify หน้าแรก" });
    await expect(brand).toContainText("varinzxify");
    await expect(brand.locator("img, svg")).toHaveCount(0);
});
