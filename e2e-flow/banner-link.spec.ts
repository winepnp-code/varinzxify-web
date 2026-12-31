import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, uniq } from "./helpers";

/** ลิงก์ของแบนเนอร์หน้าแรก: ใส่ = กดแล้วไปหน้านั้น · ไม่ใส่ = บันทึกได้ และแสดงเป็นป้ายเฉยๆ (home/hero-carousel.tsx, home/sections.tsx) */
test("แบนเนอร์หน้าแรกใส่ลิงก์หรือไม่ใส่ก็ได้", async ({ page, request }) => {
    const token = await adminToken(request);
    const design = "/admin/settings/home_design";
    const text = "/admin/settings/home_text";
    const oldDesign = await api<Record<string, unknown>>(request, token, "GET", design);
    const oldText = await api<Record<string, unknown>>(request, token, "GET", text);
    const created: string[] = [];
    const linked = `มีลิงก์ ${uniq()}`;
    const plain = `ไม่มีลิงก์ ${uniq()}`;
    try {
        await api(request, token, "PUT", design, { template: "original" });
        await api(request, token, "PUT", text, { ...oldText, hero_style: "fullwidth", hero_autoplay: false });
        for (const [sort, title, link] of [[-2, linked, "/categories"], [-1, plain, null]] as const) {
            const row = await api<{ id: string }>(request, token, "POST", "/admin/r/banners", {
                placement: "hero", title, link, sort, image_path: null,
            });
            created.push(row.id);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/");
        const carousel = page.getByRole("region", { name: "แบนเนอร์หลัก" });
        await expect(carousel.getByText(plain)).toBeAttached();
        await expect(carousel.getByRole("link", { name: plain })).toHaveCount(0);
        await carousel.getByRole("link", { name: linked }).click();
        await expect(page).toHaveURL(/\/categories$/);

        // ป้ายโปรที่ไม่ใส่ลิงก์: เห็นข้อความแต่กดไม่ได้ ทั้งหน้าแรกแบบเดิมและแบบ showcase (store-showcase.tsx StorePromo)
        const promo = `โปรไม่มีลิงก์ ${uniq()}`;
        const row = await api<{ id: string }>(request, token, "POST", "/admin/r/banners", {
            placement: "promo", title: promo, link: null, sort: -5, image_path: null,
        });
        created.push(row.id);
        for (const template of ["original", "showcase"]) {
            await api(request, token, "PUT", design, { template });
            await page.goto("/");
            await expect(page.locator("#main").getByText(promo)).toBeVisible();
            await expect(page.getByRole("link", { name: promo })).toHaveCount(0);
        }
        await api(request, token, "PUT", design, { template: "original" });

        // หลังบ้าน: หน้าแบนเนอร์หลักบอกลิงก์ของแต่ละอัน กดไปใส่ลิงก์แล้วบันทึกได้
        await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/settings/home_text");
        const add = page.getByRole("link", { name: `ใส่ลิงก์ ${plain}` });
        await add.scrollIntoViewIfNeeded();
        await page.screenshot({ path: "../test-results/banner-link-settings.png" });
        await add.click();
        const field = page.getByLabel("ลิงก์เมื่อกดแบนเนอร์ (ไม่บังคับ)");
        await expect(field).toHaveValue("");
        await field.fill("/promotions");
        await field.scrollIntoViewIfNeeded();
        await page.screenshot({ path: "../test-results/banner-link-form.png" });
        await page.getByRole("button", { name: "บันทึก", exact: true }).click();
        await expect(page).toHaveURL(/\/admin\/r\/banners$/);
        await page.goto("/");
        await expect(carousel.getByRole("link", { name: plain, includeHidden: true })).toHaveAttribute("href", "/promotions");
    } finally {
        for (const id of created)
            await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/r/banners/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
        await api(request, token, "PUT", text, oldText);
        await api(request, token, "PUT", design, oldDesign.template ? oldDesign : { template: "original" });
    }
});
