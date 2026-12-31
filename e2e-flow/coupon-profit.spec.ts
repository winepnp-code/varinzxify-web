import { expect, test } from "@playwright/test";

import { addToCartAndCheckout, adminToken, api, createStockedProduct, loginUi, signUp, uniq } from "./helpers";

/**
 * คูปองเฉพาะลูกค้าปลีก + กันกำไร: แอดมินสร้างในหน้า /admin/r/coupons → ลูกค้าใช้ที่ /checkout
 *   สูตรอยู่ฝั่ง API (coupon_quote) · เทสต์นี้ดูว่าฟอร์มมีช่องครบ และหน้าเช็คเอาต์แสดงส่วนลดที่กันกำไรแล้ว
 */
const PASSWORD = "E2ePass8";

test("แอดมินสร้างคูปองลูกค้าปลีก แล้วลูกค้าได้ส่วนลดเท่าที่ยังเหลือกำไร", async ({ page, request }, info) => {
    const admin = await adminToken(request);
    const id = uniq();
    const code = `RT${id}`.toUpperCase().slice(0, 20);
    // ขาย 100 ทุน 70 กันกำไร 10% (10 บาท) → ลดได้สูงสุด 20 แม้คูปองให้ 50%
    const product = await createStockedProduct(request, admin, 10_000, 30, 7_000);

    await loginUi(page, "admin@e2e.local", "e2e-admin-pass-1234", "/admin");
    await page.goto("/admin/r/coupons/new");
    await page.getByLabel("โค้ด").fill(code);
    await page.getByLabel("ลด %").fill("50");
    // คูปองใหม่ต้องไม่จำกัดเฉพาะ VIP เอง (เคยติ๊กให้อัตโนมัติ ลูกค้าทั่วไปใช้ไม่ได้)
    await expect(page.getByLabel("เฉพาะ VIP")).not.toBeChecked();
    await expect(page.getByLabel("เฉพาะลูกค้าปลีก")).toBeChecked();
    await page.getByLabel(/กำไรขั้นต่ำที่ต้องเหลือ/).fill("10");
    await page.screenshot({ path: info.outputPath("admin-form.png"), fullPage: true });
    await page.getByRole("button", { name: /บันทึก|สร้าง|เพิ่ม/ }).last().click();
    await expect(page).toHaveURL(/\/admin\/r\/coupons$/);
    await expect(page.getByText(code).first()).toBeVisible();
    await page.context().clearCookies();

    const username = `r_${id}`.slice(0, 20);
    await signUp(request, `retail-${id}@e2e.local`, PASSWORD, username);
    await loginUi(page, username, PASSWORD);
    await addToCartAndCheckout(page, product);
    await page.getByLabel("คูปองส่วนลด").fill(code);
    await page.getByRole("button", { name: "ใช้คูปอง" }).click();
    await expect(page.getByText(`ใช้คูปอง ${code} ลด ฿20`)).toBeVisible();
    await expect(page.getByRole("complementary").filter({ hasText: "สรุปคำสั่งซื้อ" })).toContainText("฿80");
    await page.screenshot({ path: info.outputPath("checkout.png"), fullPage: true });
    const coupons = await api<{ code: string; retail_only: boolean; min_profit_percent: number }[]>(
        request, admin, "GET", "/admin/r/coupons?pageSize=100");
    expect(coupons.find((c) => c.code === code)).toMatchObject({ retail_only: true, min_profit_percent: 10 });
});
