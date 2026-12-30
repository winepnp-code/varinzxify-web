import { expect, test } from "@playwright/test";

import { adminToken, api, createStockedProduct, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

/**
 * หน้าบัญชียืดตามความกว้างจอ (data-wide-page ใน account/layout.tsx + styles/globals.css)
 *   ขอบซ้าย-ขวาต้องเท่ากันและไม่เกิน 40px จนถึงจอ 1920 · จอกว้างกว่านั้นหยุดที่ 120rem · มือถือไม่ล้นจอ
 */
test("หน้าบัญชียืดตามจอทุกขนาด และปุ่มย้อนกลับตรงกับขอบเนื้อหา", async ({ page, request }) => {
    const id = uniq();
    const email = `wide-${id}@e2e.local`;
    const admin = await adminToken(request);
    const product = await createStockedProduct(request, admin);
    const customer = await signUp(request, email, "buyer-pass-1234", `w_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
        set_satang: 50_000,
        expected_satang: 0,
        credit: true,
    });
    await hideAnnouncement(page, request, admin);
    await loginUi(page, email, "buyer-pass-1234");

    // ต้องมีออเดอร์อย่างน้อย 1 รายการ: ตารางประวัติสั่งซื้อเคยดันหน้าให้ล้นจอมือถือ (order-history-card.tsx)
    await page.goto(`/products/${product.slug}`);
    await page.getByRole("radio", { name: new RegExp(product.variant) }).check();
    await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
    await expect(page.getByText("ใส่ตะกร้าแล้ว")).toBeVisible();
    await page.goto("/checkout");
    await page.getByText("ยอดเงินในกระเป๋า").click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).not.toHaveURL(/\/checkout/);

    for (const path of ["/account", "/account/wallet", "/account/orders"]) {
        await page.goto(path);
        await expect(page.locator("[data-wide-page]")).toBeVisible();
        for (const width of [390, 1024, 1280, 1700, 1920, 2560]) {
            await page.setViewportSize({ width, height: 900 });
            const box = await page.evaluate(() => {
                // ขอบด้านในของกล่อง (หัก padding) = ขอบที่ลูกค้าเห็นจริง
                const inner = (el: Element) => {
                    const r = el.getBoundingClientRect();
                    const s = getComputedStyle(el);
                    return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
                };
                const wide = document.querySelector("[data-wide-page]")!;
                const back = document.querySelector("main > .container-page:not([data-wide-page])");
                const view = document.documentElement;
                return {
                    ...inner(wide),
                    back: back ? inner(back).left : null,
                    view: view.clientWidth,
                    scroll: view.scrollWidth,
                    rem: parseFloat(getComputedStyle(view).fontSize),
                };
            });
            const at = `${path} ที่ ${width}px`;
            expect(box.scroll, `${at} ล้นจอ`).toBeLessThanOrEqual(box.view);
            expect(Math.abs(box.left - (box.view - box.right)), `${at} ขอบสองข้างไม่เท่ากัน`).toBeLessThanOrEqual(1);
            const extra = Math.max(0, (box.view - 120 * box.rem) / 2); // ที่ว่างเมื่อจอกว้างกว่า 120rem
            expect(box.left - extra, `${at} ขอบว่างเกินไป`).toBeLessThanOrEqual(2.5 * box.rem + 1);
            if (box.back !== null) expect(Math.abs(box.back - box.left), `${at} ปุ่มย้อนกลับไม่ตรง`).toBeLessThanOrEqual(1);
        }
    }
});
