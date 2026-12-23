import { expect, test } from "@playwright/test";

import { adminToken, api, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

test("ปิดสิทธิ์ฟอนต์หลังใส่ตะกร้าแล้วต้องแก้ตะกร้าก่อนจ่าย และเปิดสิทธิ์เดิมกลับได้", async ({ page, request }) => {
    const admin = await adminToken(request);
    const channels = "/admin/settings/channels";
    const original = await api<Record<string, unknown>>(request, admin, "GET", channels);
    const id = uniq();
    const email = `tier-${id}@e2e.local`;
    const password = `test-${id}-tier`;
    const buyer = await signUp(request, email, password, `t_${id}`);
    const tierPath = "/admin/r/font_license_tiers";
    const code = `test_${id}`;
    const tier = await api<{ id: string }>(request, admin, "POST", tierPath, { name: `Test ${id}`, code, active: true });
    const toggle = (value: boolean) => api(request, admin, "PATCH", `${tierPath}/${tier.id}/toggle`, { field: "active", value });
    try {
        await api(request, admin, "PUT", channels, { ...original, shop: true, fonts: true });
        const family = await api<{ id: string }>(request, admin, "POST", "/admin/r/font_families", { name: `Family ${id}`, active: true });
        const font = await api<{ slug: string }>(request, admin, "POST", "/admin/fonts", {
            name: `Font ${id}`, category_id: family.id, status: "active", custom_prices: true,
            prices: [{ tier_code: code, sale_price_satang: 2900 }],
        });
        await hideAnnouncement(page, request, buyer.token);
        const path = `/fonts/${font.slug}`;
        await loginUi(page, email, password, path);
        await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
        await expect(page.getByText("ใส่ตะกร้าแล้ว")).toBeVisible();
        await toggle(false);
        await page.goto("/checkout");
        await expect(page).toHaveURL(/\/cart$/);
        await expect(page.getByText("แพ็กเกจนี้ปิดขายแล้ว กรุณาลบออก")).toBeVisible();
        await expect(page.getByRole("link", { name: "ดำเนินการสั่งซื้อ" })).toHaveCount(0);
        await page.goto(path);
        await expect(page.getByText(/ฟอนต์นี้ยังไม่เปิดขายใบอนุญาต/)).toBeVisible();
        await expect(page.getByRole("button", { name: "ใส่ตะกร้า" })).toHaveCount(0);
        await toggle(true);
        await page.goto("/cart");
        await expect(page.getByRole("link", { name: "ดำเนินการสั่งซื้อ" })).toHaveAttribute("href", "/checkout");
        await expect.poll(() => api(request, buyer.token, "GET", "/cart")).toMatchObject({ count: 1, subtotal_satang: 2900 });
    } finally {
        await toggle(false);
        await api(request, admin, "PUT", channels, original);
    }
});
