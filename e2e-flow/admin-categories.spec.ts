import { expect, type Page, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { loginUi } from "./helpers";

// หน้าต้นไม้หมวดหมู่หลังบ้าน (app/admin/categories · components/features/admin/category-tree.tsx)
async function addCategory(page: Page, name: string, slug: string) {
    await page.getByRole("button", { name: /^เพิ่มหมวด/ }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("ชื่อหมวด").fill(name);
    await dialog.getByLabel(/ชื่อลิงก์/).fill(slug);
    await dialog.getByRole("button", { name: "เพิ่มหมวด" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
}

test("admin builds a category tree: add, nest, move, discount, feature and reorder", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/categories");
    await expect(page.getByRole("heading", { level: 1, name: "หมวดหมู่" })).toBeVisible();

    // หมวดหลัก → เข้าไปข้างใน → หมวดย่อย (breadcrumb บอกตำแหน่ง)
    await addCategory(page, "E2E หมวดแม่", "e2e-parent");
    await page.getByRole("link", { name: "E2E หมวดแม่", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/categories\?in=/);
    await expect(page.getByRole("navigation", { name: "ตำแหน่งหมวด" }).getByText("E2E หมวดแม่")).toBeVisible();
    await addCategory(page, "E2E หมวดลูก", "e2e-child");

    // กลับหมวดหลัก → เพิ่มอีกหมวด แล้วย้ายเข้าไปใต้หมวดแม่
    await page.getByRole("link", { name: "หมวดทั้งหมด" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);
    await addCategory(page, "E2E ย้ายได้", "e2e-movable");
    await page.getByRole("button", { name: "ย้าย E2E ย้ายได้" }).click();
    const move = page.getByRole("dialog", { name: "ย้าย «E2E ย้ายได้»" });
    await move.getByRole("button", { name: /E2E หมวดแม่.*ย้ายมาที่นี่/ }).click();
    await expect(move).toBeHidden();
    await expect(page.getByRole("link", { name: "E2E ย้ายได้", exact: true })).toHaveCount(0);

    // ส่วนลดทั้งหมวด + หมวดแนะนำ → ป้ายบนการ์ด
    await page.getByRole("button", { name: "ส่วนลดหมวด E2E หมวดแม่" }).click();
    await page.getByLabel("ส่วนลดทั้งหมวด (%)").fill("15");
    await page.getByRole("button", { name: "บันทึก", exact: true }).click();
    await expect(page.getByText("-15%")).toBeVisible();
    await page.getByRole("button", { name: "แนะนำ E2E หมวดแม่" }).click();
    await expect(page.getByRole("button", { name: "เลิกแนะนำ E2E หมวดแม่" })).toHaveAttribute("aria-pressed", "true");

    // หมวดย่อยรับส่วนลดจากหมวดแม่ และมีหมวดที่ย้ายเข้ามา
    await page.getByRole("link", { name: "E2E หมวดแม่", exact: true }).click();
    await expect(page.getByRole("link", { name: "E2E ย้ายได้", exact: true })).toBeVisible();
    await expect(page.getByText("-15% (จากหมวดแม่)").first()).toBeVisible();

    // จัดลำดับในหมวดนี้: เลื่อนตัวแรกลง แล้วบันทึก
    // ลำดับเดิม: หมวดลูก (เพิ่มก่อน) → หมวดที่ย้ายเข้ามา (ต่อท้าย)
    const rows = page.locator("main ul > li");
    await expect(rows.nth(0)).toContainText("E2E หมวดลูก");
    const firstBefore = "E2E หมวดลูก";
    await page.getByRole("button", { name: "จัดลำดับ" }).click();
    const sheet = page.getByRole("dialog", { name: "จัดลำดับหมวด" });
    await sheet.getByRole("button", { name: `เลื่อน ${firstBefore} ลง` }).click();
    await sheet.getByRole("button", { name: "บันทึกลำดับ" }).click();
    await expect(sheet).toBeHidden();
    await expect(rows.nth(1)).toContainText(firstBefore);
    await expect(rows.nth(0)).toContainText("E2E ย้ายได้");

    // จอมือถือ: ปุ่มหลักยังกดได้
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(page.getByRole("button", { name: "จัดลำดับ" })).toBeInViewport();
    await expect(page.getByRole("button", { name: "ย้าย E2E ย้ายได้" })).toBeVisible();
});
