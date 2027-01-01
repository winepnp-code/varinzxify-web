import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, uniq } from "./helpers";

/** ช่วยเหลือ / แจ้งเคลม: คำถามที่พบบ่อย + ฟอร์มแจ้งปัญหา อยู่หน้าเดียวกัน (app/(main)/support/page.tsx) */
test("ลิงก์เก่า /faq พามาหน้ารวม ค้นคำถาม แล้วแจ้งเรื่องต่อได้", async ({ page }) => {
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/faq");
    await expect(page).toHaveURL(/\/support/);
    await page.getByRole("button", { name: "ไม่แสดงอีกวันนี้" }).click();
    await expect(page.getByRole("heading", { name: "คำถามที่พบบ่อย" })).toBeVisible();
    await expect(page.locator("main details").first()).toBeVisible();

    // ค้นไม่เจอ → มีทางไปแจ้งทีมงาน
    await page.getByLabel("ค้นหาคำถาม").fill("ไม่มีคำนี้แน่นอน");
    await expect(page.getByRole("link", { name: "แจ้งทีมงาน" })).toHaveAttribute("href", "#support-form");

    // จอคอม: ผู้ช่วยอยู่บนสุด เหนือทั้งคำถามและฟอร์ม ไม่เบียดคอลัมน์เดียว
    const form = (await page.locator("#support-form").boundingBox())!;
    const chat = (await page.getByRole("region", { name: /^คุยกับ/ }).boundingBox())!;
    expect(chat.y + chat.height).toBeLessThan(form.y);
    expect(chat.width).toBeGreaterThan(form.width * 1.5);

    await page.getByText("สอบถาม / แจ้งปัญหา", { exact: true }).click();
    await page.getByLabel("หัวข้อ").fill(`ถามร้าน ${uniq()}`);
    await page.getByLabel("รายละเอียด").fill("ทดสอบส่งเรื่องจากหน้ารวม");
    await page.getByRole("button", { name: "ส่งเรื่อง" }).click();
    await expect(page.getByText("ส่งเรื่องเรียบร้อย")).toBeVisible();
});

test("ร้านปิดระบบแจ้งปัญหา → /faq ยังเปิดได้ · ปิด FAQ → เหลือฟอร์ม", async ({ page, request }) => {
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword);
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
