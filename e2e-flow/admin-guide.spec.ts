import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { loginUi } from "./helpers";

test("opens the contextual admin guide on demand without an inline card", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    const trigger = page.getByRole("button", { name: "วิธีใช้หน้านี้" });
    const guide = page.getByRole("dialog", { name: "วิธีใช้หน้านี้" });

    await expect(trigger).toHaveCount(1);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(guide).toHaveAttribute("data-side", "right");
    await expect(guide.getByText(/ดูการ์ดบนสุดก่อน/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(guide).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.setViewportSize({ width: 320, height: 460 });
    await page.goto("/admin/products/new");
    await expect(trigger).toHaveCount(1);
    await expect(trigger).toBeInViewport({ ratio: 1 });
    await trigger.click();
    await expect(guide).toHaveAttribute("data-side", "bottom");
    await expect(guide.getByText("บันทึกสินค้า แล้วจึงอัปโหลดรูปจากหน้าแก้ไข")).toBeVisible();
    await guide.getByRole("button", { name: "ปิด", exact: true }).click();
    await expect(trigger).toBeFocused();

    await page.goto("/admin/settings/telegram");
    await trigger.click();
    await expect(guide.getByText(/คุยกับ @BotFather/)).toBeVisible();
    const scrollArea = guide.locator(".overflow-y-auto");
    await scrollArea.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
    });
    await expect.poll(() => scrollArea.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    // ลิงก์ท้ายแผง → บทความฉบับเต็มของหน้านั้น (src/content/guides)
    await guide.getByRole("link", { name: "อ่านฉบับเต็ม" }).click();
    await expect(page).toHaveURL(/\/admin\/help\/settings-telegram$/);
    await expect(guide).toBeHidden();
    await expect(page.getByRole("heading", { level: 1, name: "แจ้งร้านผ่าน Telegram" })).toBeVisible();
    await trigger.click();
    await expect(guide.getByText(/พิมพ์สิ่งที่อยากทำ/)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/admin\/settings\/telegram$/);
    await expect(guide).toBeHidden();
});
