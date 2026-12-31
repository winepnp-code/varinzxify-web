import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, uniq } from "./helpers";

/** ช่วยเหลือ / แจ้งเคลม: คำถามที่พบบ่อย + ฟอร์มแจ้งปัญหา อยู่หน้าเดียวกัน (app/(main)/support/page.tsx) */
test("ลิงก์เก่า /faq พามาหน้ารวม อ่านคำถามได้โดยไม่ล็อกอิน แล้วแจ้งเรื่องต่อได้", async ({ page }) => {
    await page.goto("/faq");
    await expect(page).toHaveURL(/\/support/);
    await page.getByRole("button", { name: "ไม่แสดงอีกวันนี้" }).click();
    await expect(page.getByRole("heading", { name: "คำถามที่พบบ่อย" })).toBeVisible();
    await expect(page.locator("main details").first()).toBeVisible();

    // ค้นไม่เจอ → มีทางไปแจ้งทีมงาน
    await page.getByLabel("ค้นหาคำถาม").fill("ไม่มีคำนี้แน่นอน");
    await expect(page.getByRole("link", { name: "แจ้งทีมงาน" })).toHaveAttribute("href", "#support-form");

    // ยังไม่ล็อกอิน → ปุ่มเข้าสู่ระบบพากลับมาหน้านี้
    await expect(page.getByRole("link", { name: "เข้าสู่ระบบเพื่อแจ้งเรื่อง" })).toHaveAttribute("href", "/login?next=%2Fsupport");

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/support");
    await page.getByText("สอบถาม / แจ้งปัญหา", { exact: true }).click();
    await page.getByLabel("หัวข้อ").fill(`ถามร้าน ${uniq()}`);
    await page.getByLabel("รายละเอียด").fill("ทดสอบส่งเรื่องจากหน้ารวม");
    await page.getByRole("button", { name: "ส่งเรื่อง" }).click();
    await expect(page.getByText("ส่งเรื่องเรียบร้อย")).toBeVisible();
});

test("ร้านปิดระบบแจ้งปัญหา → /faq ยังเปิดได้ · ปิด FAQ → เหลือฟอร์ม", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/settings/features";
    const previous = await api<Record<string, unknown>>(request, token, "GET", path);
    try {
        await api(request, token, "PUT", path, { ...previous, support: false });
        await expect(async () => {
            await page.goto("/faq");
            await expect(page.getByRole("heading", { level: 1, name: "คำถามที่พบบ่อย" })).toBeVisible({ timeout: 3000 });
        }).toPass();
        await expect(page).toHaveURL(/\/faq/);
        await api(request, token, "PUT", path, { ...previous, faq: false });
        await expect(async () => {
            await page.goto("/support");
            await expect(page.getByRole("heading", { level: 1, name: "แจ้งปัญหา / เคลม" })).toBeVisible({ timeout: 3000 });
        }).toPass();
        await expect(page.locator("main details")).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", path, previous);
    }
});
