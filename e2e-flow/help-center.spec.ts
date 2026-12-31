import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, hideAnnouncement, loginUi, uniq } from "./helpers";

/**
 * ศูนย์คู่มือ: ค้นหา → อ่านบทความ → "พาไปดู" ไฮไลต์ปุ่มจริง (components/features/help)
 * และบทความที่ร้านเขียนเอง (/admin/help/articles) ขึ้นที่หน้า /help ของลูกค้าเมื่อเผยแพร่
 */
test("admin finds a guide, the tour highlights the real control, and store articles reach /help", async ({ page, request }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/help");

    // ค้นหาด้วยคำที่คนพิมพ์ แล้วเปิดบทความ
    await page.getByRole("searchbox", { name: "ค้นหาคู่มือ" }).fill("ส่งของ");
    await page.getByRole("link", { name: /คำสั่งซื้อและการส่งมอบ/ }).click();
    await expect(page).toHaveURL(/\/admin\/help\/orders$/);
    await expect(page.getByRole("heading", { level: 1, name: "คำสั่งซื้อและการส่งมอบ" })).toBeVisible();

    // พาไปดู: เปิด /admin/orders แล้วไฮไลต์ช่องค้นหาจริง
    await page.getByRole("button", { name: "พาไปดู" }).first().click();
    await expect(page).toHaveURL(/\/admin\/orders$/);
    const card = page.getByRole("dialog", { name: /พาไปดู: คำสั่งซื้อและการส่งมอบ/ });
    await expect(card).toContainText("ขั้นที่ 1/5");
    await expect(page.locator(".vz-tour-ring")).toBeVisible();
    const ring = await page.locator(".vz-tour-ring").boundingBox();
    const target = await page.locator('[data-guide="orders.search"]').boundingBox();
    expect(ring && target && ring.x <= target.x && ring.x + ring.width >= target.x + target.width).toBe(true);

    // ถัดไป = ไฮไลต์ตัวกรองสถานะ · ขั้นที่ไม่มีปุ่ม = กล่องลอยด้านล่าง · Esc ปิด
    await card.getByRole("button", { name: /ถัดไป/ }).click();
    await expect(card).toContainText("ขั้นที่ 2/5");
    await card.getByRole("button", { name: /ถัดไป/ }).click();
    await expect(card).toContainText("ขั้นที่ 3/5");
    await page.keyboard.press("Escape");
    await expect(card).toBeHidden();

    // เขียนบทความลูกค้า → เผยแพร่ → เห็นที่ /help
    const slug = `e2e-${uniq()}`.toLowerCase();
    await page.goto("/admin/help/articles/new");
    await page.getByRole("textbox", { name: "ชื่อเรื่อง" }).fill("วิธีรับของหน้าร้าน e2e");
    await page.getByRole("textbox", { name: "สรุป 1 บรรทัด" }).fill("บทความทดสอบจาก e2e");
    await page.getByRole("textbox", { name: /ชื่อลิงก์/ }).fill(slug);
    await page.getByRole("textbox", { name: "ข้อความ" }).first().fill("มารับของที่หน้าร้านพร้อมเลขคำสั่งซื้อ");
    await page.getByRole("button", { name: "ข้อควรระวัง" }).click();
    await page.getByRole("textbox", { name: "ข้อความ" }).last().fill("นำบัตรประชาชนมาด้วย");
    await expect(page.getByText("นำบัตรประชาชนมาด้วย").last()).toBeVisible(); // ตัวอย่างสด
    await page.getByRole("checkbox", { name: /เผยแพร่/ }).check();
    await page.getByRole("button", { name: "บันทึก", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/help\/articles\/[0-9a-f-]{36}$/);

    // ป๊อปอัปประกาศของร้านเด้งมาบังตอนกดลิงก์ได้ → ซ่อนไว้ก่อน
    await hideAnnouncement(page, request, await adminToken(request));
    await page.goto("/help");
    await page.getByRole("searchbox", { name: "ค้นหาคู่มือ" }).fill("รับของหน้าร้าน");
    await page.getByRole("link", { name: /วิธีรับของหน้าร้าน e2e/ }).click();
    await expect(page).toHaveURL(new RegExp(`/help/${slug}$`));
    await expect(page.getByText("เขียนโดยร้าน")).toBeVisible();
    await expect(page.getByText("นำบัตรประชาชนมาด้วย")).toBeVisible();
});
