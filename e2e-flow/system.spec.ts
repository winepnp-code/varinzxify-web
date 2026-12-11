import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { loginUi } from "./helpers";

/**
 * สถานะระบบ (ROADMAP §10 ระยะใกล้ ข้อ 3) — API ตรวจตัวเอง + หน้า /admin/system
 *   /health/ready = ลิงก์ที่ให้ตัวเช็ก uptime ภายนอกใช้ (ไม่ต้องล็อกอิน)
 */
test("ตรวจความพร้อม API + แอดมินเห็นหน้าสถานะระบบ", async ({ page, request }) => {
    const ready = await request.get(`http://localhost:${FLOW.api}/api/v1/health/ready`);
    expect(ready.status()).toBe(200);
    expect((await ready.json()).data.checks).toMatchObject({ database: "ok", queue: "ok" });

    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    await page.goto("/admin/system");
    await expect(page.getByRole("heading", { name: "สถานะระบบ", level: 1 })).toBeVisible();
    await expect(page.getByText("ฐานข้อมูล", { exact: true })).toBeVisible();
    // ฐานข้อมูลจำลอง (PGlite) = ยังไม่พร้อมเปิดขาย → ต้องเตือน
    await expect(page.getByText(/ยังใช้ฐานข้อมูลจำลองในเครื่อง/)).toBeVisible();
    await expect(page.getByText(/\/api\/v1\/health\/ready/)).toBeVisible();

    await page.goto("/terms");
    const terms = page.locator("article");
    await expect(terms).toContainText("ประกาศสำคัญ — ชื่อและโลโก้แอป");
    await expect(terms).toContainText("ไม่ใช่เจ้าของหรือผู้แทนอย่างเป็นทางการ");
    await expect(terms).not.toContainText("[ใส่");

    await page.goto("/privacy");
    const privacy = page.locator("article");
    await expect(privacy).toContainText("สิทธิของเจ้าของข้อมูล");
    await expect(privacy).not.toContainText("[ใส่");
});
