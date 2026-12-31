import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, createStockedProduct, loginUi } from "./helpers";

type Section = { key: string; enabled: boolean; sort: number };

/** /admin/sections: พรีวิวเป็นหน้าร้านจริง เปลี่ยนตามก่อนบันทึก และลูกค้ายังเห็นแบบเดิม */
test("section order preview shows the real storefront before saving", async ({ page, request, browser }) => {
    const token = await adminToken(request);
    await createStockedProduct(request, token);
    const design = await api<Record<string, unknown>>(request, token, "GET", "/admin/settings/home_design");
    const saved = await api<Section[]>(request, token, "GET", "/storefront/sections");
    const customer = await (await browser.newContext()).newPage();
    try {
        await api(request, token, "PUT", "/admin/settings/home_design", { template: "original" });
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/sections");
        const frame = page.frameLocator('iframe[title="พรีวิวหน้าแรก"]');
        const faq = frame.getByRole("heading", { name: /คำถามที่พบบ่อย/ });
        const menu = frame.getByRole("navigation", { name: "เมนูมือถือ" });
        await expect(frame.locator("[data-store-header]")).toBeVisible();
        await expect(frame.locator('main a[href^="/products/"]').first()).toBeAttached();
        await expect(menu).toBeVisible();
        await expect(faq).toBeAttached();

        // เลื่อนลง แล้วปิด FAQ → หายจากพรีวิว และยังอยู่ตำแหน่งเดิม
        await frame.locator("html").evaluate((html) => html.ownerDocument.defaultView!.scrollTo({ top: 500, behavior: "instant" }));
        await page.getByRole("checkbox", { name: /FAQ/ }).uncheck();
        await expect(faq).toHaveCount(0);
        expect(await frame.locator("html").evaluate((html) => html.ownerDocument.defaultView!.scrollY)).toBeGreaterThan(300);
        await customer.goto("/");
        await expect(customer.getByRole("heading", { name: /คำถามที่พบบ่อย/ })).toBeAttached();

        // เปิดกลับและเลื่อนขึ้นบนสุด → FAQ อยู่ก่อนสินค้า
        await page.getByRole("checkbox", { name: /FAQ/ }).check();
        const row = page.getByRole("listitem").filter({ hasText: "FAQ" });
        const up = row.getByRole("button", { name: "เลื่อนขึ้น" });
        while (await up.isEnabled()) await up.click();
        await expect
            .poll(() =>
                frame.locator("main").evaluate((main) => {
                    const heading = [...main.querySelectorAll("h2")].find((h) => h.textContent?.includes("คำถามที่พบบ่อย"));
                    const product = main.querySelector('a[href^="/products/"]');
                    return Boolean(heading && product && heading.compareDocumentPosition(product) & Node.DOCUMENT_POSITION_FOLLOWING);
                }),
            )
            .toBe(true);

        // จอคอม → เมนูล่างมือถือหายไป · จอใหญ่เปิดได้
        await page.getByRole("button", { name: "คอม", exact: true }).click();
        await expect(menu).toBeHidden();
        await page.getByRole("button", { name: "ดูจอใหญ่" }).click();
        await expect(page.getByRole("dialog").frameLocator('iframe[title="พรีวิวหน้าแรก"]').locator("[data-store-header]")).toBeVisible();
        await page.keyboard.press("Escape");

        // ปิดส่วนหัว → เหลือปุ่มค้นหาเหมือนหน้าร้านจริง
        await page.getByRole("checkbox", { name: /Header \/ Logo/ }).uncheck();
        await expect(frame.locator("[data-store-header]")).toHaveCount(0);
        await expect(frame.locator('[data-search-shortcut]').first()).toBeVisible();

        await page.setViewportSize({ width: 390, height: 844 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        expect(await api<Section[]>(request, token, "GET", "/storefront/sections")).toEqual(saved);
    } finally {
        await api(request, token, "PUT", "/admin/settings/home_design", design.template ? design : { template: "original" });
        await customer.context().close();
    }
});
