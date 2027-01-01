import { devices, expect, test } from "@playwright/test";

import { adminToken, api, signUp, uniq } from "./helpers";

// ไม่ใช้ defaultBrowserType ของอุปกรณ์ (เปลี่ยนเบราว์เซอร์กลางไฟล์ไม่ได้)
const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

test("หน้าร้านฟอนต์บนมือถือกว้างพอดีจอ แม้ป๊อปอัปประกาศเปิดอยู่", async ({ page, request }) => {
    test.setTimeout(120_000);
    const admin = await adminToken(request);
    const channels = "/admin/settings/channels";
    const original = await api<Record<string, unknown>>(request, admin, "GET", channels);
    const id = uniq();
    const email = `fm-${id}@e2e.local`;
    const password = `test-${id}-fm`;
    await signUp(request, email, password, `m_${id}`);
    const code = `fm_${id}`;
    const tier = await api<{ id: string }>(request, admin, "POST", "/admin/r/font_license_tiers", { name: `FM ${id}`, code, active: true });
    let notice = "";
    try {
        await api(request, admin, "PUT", channels, { ...original, shop: true, fonts: true });
        const family = await api<{ id: string }>(request, admin, "POST", "/admin/r/font_families", { name: `FM ${id}`, active: true });
        // มีราคาเดิมขีดฆ่า = การ์ดมีข้อความ sr-only "ลดจาก" ซึ่งเคยดันหน้าให้กว้างเกินจอ
        for (let n = 1; n <= 5; n++) {
            const font = await api<{ id: string }>(request, admin, "POST", "/admin/fonts", {
                name: `FM ${id} ${n}`, category_id: family.id, status: "active", custom_prices: true,
                prices: [{ tier_code: code, sale_price_satang: 2900, original_price_satang: 4900 }],
            });
            await api(request, admin, "PUT", `/admin/fonts/products/${font.id}`, { featured: true }); // = แถว "ฟอนต์แนะนำ"
        }
        notice = (await api<{ id: string }>(request, admin, "POST", "/admin/r/announcements", { message: `ประกาศ ${id}`, active: true })).id;
        // ไม่ใช้ loginUi: ประกาศเด้งตอนเข้าหน้าฟอนต์ครั้งแรก ต้องให้เปิดค้างไว้
        await page.goto(`/login?next=${encodeURIComponent("/fonts")}`);
        await page.getByLabel("อีเมลหรือชื่อผู้ใช้").fill(email);
        await page.getByLabel("รหัสผ่าน", { exact: true }).fill(password);
        await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
        await expect(page).toHaveURL(/\/fonts$/);
        // หน้าเว็บจำประกาศไว้ 30 วินาที (เทสต์สร้างผ่าน API ตรง ไม่ได้ผ่านหลังบ้านที่ล้างให้) → โหลดซ้ำจนเด้ง
        await expect(async () => {
            await page.evaluate(() => sessionStorage.clear()); // ประกาศเดิมเด้งครั้งเดียวต่อแท็บ
            await page.reload();
            await expect(page.getByRole("dialog")).toBeVisible({ timeout: 4000 });
        }).toPass({ timeout: 60_000 });
        await expect(page.getByText("ฟอนต์แนะนำ", { exact: true })).toBeAttached();
        const size = await page.evaluate(() => ({ screen: window.innerWidth, body: document.body.getBoundingClientRect().width }));
        expect(size).toEqual({ screen: viewport.width, body: viewport.width });
    } finally {
        if (notice) await api(request, admin, "PATCH", `/admin/r/announcements/${notice}/toggle`, { field: "active", value: false });
        await api(request, admin, "PATCH", `/admin/r/font_license_tiers/${tier.id}/toggle`, { field: "active", value: false });
        await api(request, admin, "PUT", channels, original);
    }
});
