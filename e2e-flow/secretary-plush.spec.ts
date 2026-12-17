import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { loginUi } from "./helpers";

test("แชร์ตัวละครทั้งเก้าระหว่าง FAQ แชตลอย และหน้าแจ้งปัญหา", async ({ page }) => {
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/faq");
    await page.getByRole("button", { name: "ไม่แสดงอีกวันนี้" }).click();
    const picker = page.getByLabel("เลือกอวาตาร์เลขา");
    await expect(picker).toHaveValue("duckscarf");
    await expect(picker.locator("option")).toHaveCount(9);
    await picker.selectOption("cow");
    await page.reload();
    await expect(picker).toHaveValue("cow");
    await expect(page.getByRole("heading", { name: "คุยกับคุณนายมอคค่า" })).toBeVisible();
    await page.getByRole("button", { name: "คุยกับคุณนายมอคค่า" }).click();
    await expect(page.getByLabel("ข้อความ", { exact: true })).toBeFocused();
    await page.getByLabel("ข้อความ", { exact: true }).fill("วิธีสั่งซื้อ");
    await page.getByRole("button", { name: "ส่งข้อความ" }).click();
    await expect(page.locator('main img[src="/assistant/chars/cow-small.webp"]')).toBeVisible();

    await expect(picker).toHaveValue("cow");
    await picker.selectOption("goose");
    const launcher = page.locator("#mj-launcher");
    await expect(launcher).toHaveAccessibleName("เปิดแชตกับมาดามลูซี่");
    await launcher.click();
    await page.locator("#mj-who-btn").click();
    const options = page.locator("#mj-who button");
    await expect(options).toHaveCount(9);
    for (const button of await options.all()) {
        await button.click();
        await expect(picker).toHaveValue((await button.getAttribute("data-c"))!);
        await expect(launcher.locator(".vz-doll")).toHaveAttribute("data-ready", "yes");
        await expect(launcher.locator(".vz-doll")).toHaveAttribute("data-wave", "yes");
        await page.locator("#mj-who-btn").click();
    }
    await page.goto("/support");
    await expect(picker).toHaveValue("pearl");
    await expect(launcher).toHaveAccessibleName("เปิดแชตกับคุณหนูเจสซิก้า");
});

test("แตะเพื่อคุย จิ้มรัวเพื่อเล่น และลากไปมุมล่างโดยไม่เปิดแชต", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/faq");
    await page.getByRole("button", { name: "ไม่แสดงอีกวันนี้" }).click();
    const launcher = page.locator("#mj-launcher");
    const pet = launcher.locator(".vz-doll");
    const chat = page.locator("#mj-box");
    await expect(launcher).toBeVisible();
    await launcher.click({ clickCount: 5, delay: 20 });
    await expect(pet).toHaveAttribute("data-pose", "dizzy");
    await expect(chat).toBeHidden();
    const rect = (await launcher.boundingBox())!;
    await page.mouse.move(rect.x + 30, rect.y + 30);
    await page.mouse.down();
    await page.mouse.move(12, 100, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator("#mj")).toHaveAttribute("data-side", "left");
    await expect(chat).toBeHidden();
    await page.reload();
    await expect(page.locator("#mj")).toHaveAttribute("data-side", "left");
    await expect(launcher).toBeInViewport({ ratio: 1 });
    await page.locator("#mj-fold").click();
    await expect(launcher).toBeHidden();
    await page.locator("#mj-fold").click();
    await launcher.click();
    await expect(chat).toBeVisible();
    await expect(chat).toBeInViewport({ ratio: 1 });
    await page.locator("#mj-close").click();
    await expect(chat).toBeHidden();
    await page.goto("/cart");
    await expect(launcher).toBeHidden();
});

test.describe("จอสัมผัส", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 760 } });
    test("หลบกล่องประกาศ งีบเมื่อว่าง และแยกการแตะซ้ำจากแชต", async ({ page }) => {
        await page.clock.install();
        await page.goto("/faq");
        const button = page.locator("#mj-launcher");
        const pet = button.locator(".vz-doll");
        const dismiss = page.getByRole("button", { name: "ไม่แสดงอีกวันนี้" });
        await expect(dismiss).toBeVisible();
        await expect(button).toBeHidden();
        await dismiss.tap();
        await expect(button).toBeVisible();
        await page.clock.fastForward(31000);
        await expect(pet).toHaveAttribute("data-pose", "sleep");
        await button.tap();
        await button.tap();
        await expect(pet).toHaveAttribute("data-pose", "hop");
        await expect(button.locator(".vz-flake")).toHaveCount(6);
        await page.clock.fastForward(1000);
        await expect(page.locator("#mj-box")).toBeHidden();
        await button.tap();
        await expect(page.locator("#mj-box")).toBeVisible();
        await expect(page.locator("#mj-box")).toBeInViewport({ ratio: 1 });
    });
});
