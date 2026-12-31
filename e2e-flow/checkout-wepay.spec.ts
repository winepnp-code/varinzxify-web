import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { adminToken, api, createStockedProduct, loginUi, signUp, uniq } from "./helpers";

/**
 * หน้าเช็คเอาต์เมื่อมีสินค้า wePAY ในตะกร้า (checkout/page.tsx + checkout-form.tsx)
 *   คูปองไม่ลดสินค้า wePAY: ตะกร้าปน = ลดเฉพาะส่วนอื่น · มีแต่ wePAY = ไม่มีช่องคูปอง
 *   ยอดที่โชว์ต้องตรงกับที่ตัดเงินจริง (place_order) · wePAY เป็นของปลอม ต่อออกข้างนอกไม่ได้ (playwright.flow.config.ts)
 */
const PASSWORD = "E2ePass8";
const PHONE = "0812345678";
const NOTE = "คูปองไม่ลดเติมเกม เติมเงินมือถือ บัตร และจ่ายบิล";

/** เปิด/ปิดขาย wePAY */
const sellWepay = (request: APIRequestContext, admin: string, enabled: boolean) =>
    api(request, admin, "PUT", "/admin/settings/game_topup", { enabled, markup_percent: 5, review_after_minutes: 30 });

/** สินค้าเติมเงินมือถือ (wePAY) ราคา 102 บาท */
async function createWepayProduct(request: APIRequestContext, admin: string) {
    const id = uniq();
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const product = { slug: `e2e-wepay-${id}`, name: `เติมมือถือทดสอบ ${id}`, variant: "เติม 100 บาท" };
    await api(request, admin, "POST", "/admin/products", {
        category_id: category!.id,
        slug: product.slug,
        name: product.name,
        status: "active",
        variants: [
            {
                code: "e2e_wepay",
                name: product.variant,
                sale_price_satang: 10_200,
                cost_price_satang: 10_000,
                delivery_mode: "provider",
                provider_sku: "wepay.mtopup.12CALL.100",
            },
        ],
    });
    return product;
}

async function addToCart(page: Page, product: { slug: string; name: string; variant: string }, phone?: string) {
    await page.goto(`/products/${product.slug}`);
    await page.getByRole("radio", { name: new RegExp(product.variant) }).check();
    if (phone) await page.getByLabel(/UID/).fill(phone);
    await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
    await expect(page.getByText("ใส่ตะกร้าแล้ว")).toBeVisible();
}

test("เช็คเอาต์ที่มีสินค้า wePAY: คูปองลดเฉพาะส่วนอื่น และยอดที่โชว์ตรงกับที่ตัดเงิน", async ({ page, request }, info) => {
    const admin = await adminToken(request);
    await sellWepay(request, admin, true);
    try {
        const app = await createStockedProduct(request, admin, 5900, 30, 2000);
        const wepay = await createWepayProduct(request, admin);
        const id = uniq();
        const code = `E2E${id}`.toUpperCase().slice(0, 20);
        await api(request, admin, "POST", "/admin/r/coupons", { code, discount_percent: 10, max_uses_per_user: 5, active: true });
        const username = `c_${id}`.slice(0, 20);
        const customer = await signUp(request, `coupon-${id}@e2e.local`, PASSWORD, username);
        await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
            set_satang: 50_000,
            expected_satang: 0,
            credit: true,
        });
        await loginUi(page, username, PASSWORD);

        // 1) มีแต่ของ wePAY → ไม่มีช่องคูปอง จ่ายได้ด้วยยอดเงินเท่านั้น
        await addToCart(page, wepay, PHONE);
        await page.goto("/checkout");
        const summary = page.getByRole("complementary").filter({ hasText: "สรุปคำสั่งซื้อ" });
        await expect(summary).toContainText("฿102");
        await expect(summary).toContainText(`เบอร์ ${PHONE}`);
        await expect(summary).not.toContainText("UID");
        await expect(page.getByLabel("คูปองส่วนลด")).toHaveCount(0);
        await expect(page.getByRole("radio")).toHaveCount(1);
        await expect(page.getByRole("radio")).toBeChecked();
        await expect(page.getByText("จ่ายได้ด้วยยอดเงินในกระเป๋าเท่านั้น")).toBeVisible();
        await page.screenshot({ path: info.outputPath("wepay-only.png"), fullPage: true });

        // 2) ตะกร้าปน → มีหมายเหตุ · 10% ของ 59 บาท = 5.90 (ไม่ใช่ 16.10) · ยอด 161 − 5.90 = 155.10
        await addToCart(page, app);
        await page.goto("/checkout");
        await expect(page.getByText(NOTE)).toBeVisible();
        await page.getByLabel("คูปองส่วนลด").fill(code);
        await page.getByRole("button", { name: "ใช้คูปอง" }).click();
        await expect(page.getByText(`ใช้คูปอง ${code} ลด ฿5.9`)).toBeVisible();
        await expect(summary).toContainText("฿155.1");
        await page.screenshot({ path: info.outputPath("mixed-desktop.png"), fullPage: true });
        await page.setViewportSize({ width: 390, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        await page.screenshot({ path: info.outputPath("mixed-mobile.png"), fullPage: true });

        // 3) ยืนยัน → ตัดเงินจริงเท่ากับยอดที่โชว์
        await page.getByRole("checkbox").last().check();
        await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
        await expect(page).not.toHaveURL(/\/checkout/);
        const wallet = await api<{ balance_satang: number }>(request, customer.token, "GET", "/wallet");
        expect(wallet.balance_satang).toBe(50_000 - 15_510);
    } finally {
        await sellWepay(request, admin, false);
    }
});
