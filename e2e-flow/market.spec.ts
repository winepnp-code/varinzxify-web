import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, uniq } from "./helpers";

/**
 * เทมเพลต market (ร้านแน่น) = หน้าแรกเริ่มต้น
 *   หน้าร้าน: components/features/home/store-showcase.tsx (data-variant="market")
 *   แถบล่าง: components/layout/mobile-bottom-nav.tsx (variant="market")
 *   หลังบ้าน: components/features/admin/home-market-fields.tsx
 */
test("ร้านแน่นเป็นหน้าแรกเริ่มต้น โชว์สินค้าเป็นตาราง และแถบล่างมี 4 ปุ่ม", async ({ page, request }) => {
    const token = await adminToken(request);
    const path = "/admin/settings/home_design";
    const previous = await api<Record<string, unknown>>(request, token, "GET", path);
    // migration 20270105002600_home_market_default.sql ตั้งค่าเริ่มต้นเป็น market
    expect(previous.template).toBe("market");
    const products: string[] = [];
    try {
        const [category] = await api<{ id: string }[]>(request, token, "GET", "/categories");
        for (let i = 0; i < 8; i++) {
            const product = await api<{ id: string }>(request, token, "POST", "/admin/products", {
                category_id: category!.id, slug: `market-${i}-${uniq()}`, name: `สินค้าทดสอบ ${i + 1}`, status: "active",
                short_description: "แพ็กเกจ 1 เดือน",
                variants: [{ code: "month", name: "1 เดือน", sale_price_satang: 5900 + i * 1000,
                    original_price_satang: 9900 + i * 1000, delivery_mode: "manual", stock_counter: 5 }],
            });
            products.push(product.id);
        }
        await api(request, token, "PUT", path, {
            template: "market", items: 12,
            signup_title: "รับโค้ดลดทันที", signup_text: "สมัครฟรี รับคูปองต้อนรับ",
            signup_image_path: "/secretary-avatars/03.webp",
        });

        // ซ่อนป๊อปอัปประกาศ (เหมือน showcase.spec.ts) ให้ภาพหน้าจอเห็นหน้าร้านชัด
        const { announcements } = await api<{ announcements: { id: string }[] }>(request, token, "GET", "/storefront/content");
        if (announcements[0]) {
            await page.addInitScript((id) => sessionStorage.setItem("vzx-ann-hide", id), announcements[0].id);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.setViewportSize({ width: 1280, height: 1400 });
        await page.goto("/");
        const home = page.locator('[data-home-template="market"]');
        await expect(home).toBeVisible();
        // ปุ่มหมวดแบบไอคอน
        await expect(home.getByRole("navigation", { name: "หมวดสินค้า" }).getByRole("link", { name: "ขายดี" })).toBeVisible();
        // สินค้าแนะนำเป็นตารางหลายแถว (ไม่ใช่แถวเดียวเลื่อนข้าง)
        const all = home.getByRole("tabpanel", { name: "ทั้งหมด" });
        const count = await all.getByRole("listitem").count();
        expect(count).toBeGreaterThan(6);
        expect(count).toBeLessThanOrEqual(12);
        const tops = await all.getByRole("listitem").evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
        expect(new Set(tops).size).toBeGreaterThan(1);
        await expect(home.getByRole("region", { name: "สินค้ามาใหม่" })).toBeVisible();
        // แถบสมัครสมาชิกใช้ค่าจากหลังบ้าน
        const signup = home.locator('a[href="/register"]').last();
        await expect(signup).toContainText("รับโค้ดลดทันที");
        await expect(signup.locator("img")).toHaveAttribute("src", "/secretary-avatars/03.webp");
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => window.scrollTo({ top: 0 }));
        await page.screenshot({ path: "../test-results/market-desktop.png" });
        await page.screenshot({ path: "../test-results/market-desktop-full.png", fullPage: true });

        // มือถือ: แถบล่าง 4 ปุ่มตามรูปอ้างอิง
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/");
        const nav = page.getByRole("navigation", { name: "เมนูมือถือ" });
        await expect(nav.getByRole("link", { name: "เข้าสู่ระบบ" })).toContainText("เมนูผู้ใช้งาน");
        await expect(nav.getByRole("link", { name: "แจกโค้ด" })).toHaveAttribute("href", /coupons/);
        await expect(nav.getByRole("button", { name: /การแจ้งเตือน/ })).toContainText("แจ้งเตือน");
        // ตะกร้าแสดงตัวเลขตลอดแม้ยังว่าง (ตามรูปอ้างอิง)
        await expect(nav.getByRole("button", { name: /ตะกร้าสินค้า/ })).toContainText("0");
        const columns = await all.getByRole("listitem").evaluateAll(items => new Set(items.map(item => item.getBoundingClientRect().left)).size);
        expect(columns).toBe(3);
        await page.evaluate(() => window.scrollTo({ top: 0 }));
        await page.screenshot({ path: "../test-results/market-mobile.png" });

        // ไม่ใช้รูป → แถบสมัครไม่มีรูป
        await api(request, token, "PUT", path, { template: "market", signup_image_path: null });
        await page.goto("/");
        await expect(home.locator('a[href="/register"]').last().locator("img")).toHaveCount(0);
    } finally {
        await api(request, token, "PUT", path, previous);
        for (const id of products) {
            await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/products/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
        }
    }
});
