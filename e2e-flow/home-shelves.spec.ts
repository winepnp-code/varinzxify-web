import { expect, test } from "@playwright/test";

import { adminToken, api, hideAnnouncement, uniq } from "./helpers";

test("combines featured and bestseller shelves without duplicate cards", async ({ page, request }) => {
    const admin = await adminToken(request);
    const settings = await api<Record<string, unknown>>(request, admin, "GET", "/admin/settings/product_display");
    // ชั้นสินค้าตาม home_shelves มีเฉพาะเทมเพลต original (home-content.tsx) · ค่าเริ่มต้นตอนนี้คือ market → สลับชั่วคราว
    const design = await api<Record<string, unknown>>(request, admin, "GET", "/admin/settings/home_design");
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const slug = `featured-${id}`;
    const name = `สินค้าแนะนำ ${id}`;
    await api(request, admin, "POST", "/admin/products", {
        category_id: category!.id, slug, name, status: "active", is_featured: true,
        variants: [{ code: "featured", name: "แพ็กเกจทดสอบ", sale_price_satang: 3000, delivery_mode: "manual" }],
    });
    try {
        await api(request, admin, "PUT", "/admin/settings/home_design", { template: "original" });
        await api(request, admin, "PUT", "/admin/settings/product_display", { ...settings, home_shelves: "combined" });
        // ป๊อปอัปประกาศบังหน้าแรก (สินค้าถูกซ่อนจาก role) → ปิดก่อน
        await hideAnnouncement(page, request, admin);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/");
        const combined = page.locator("section").filter({ has: page.getByRole("heading", { name: "สินค้าน่าเลือก", exact: true }) });
        await expect(combined.getByRole("link", { name: new RegExp(name) })).toHaveCount(1);
        await expect(page.getByRole("heading", { name: "สินค้าขายดี", exact: true })).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);

        await api(request, admin, "PUT", "/admin/settings/product_display", { ...settings, home_shelves: "featured" });
        await page.reload();
        await expect(page.getByRole("heading", { name: "สินค้าแนะนำ", exact: true })).toBeVisible();
        await expect(page.getByRole("heading", { name: "สินค้าน่าเลือก", exact: true })).toHaveCount(0);
    } finally {
        await api(request, admin, "PUT", "/admin/settings/product_display", { ...settings, home_shelves: settings.home_shelves ?? "separate" });
        await api(request, admin, "PUT", "/admin/settings/home_design", design.template ? design : { template: "original" });
    }
});
