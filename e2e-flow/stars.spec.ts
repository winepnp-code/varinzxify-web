import { expect, test } from "@playwright/test";

import { addToCartAndCheckout, adminToken, api, createStockedProduct, loginUi, signUp, uniq } from "./helpers";

/**
 * ใช้ดาวเป็นส่วนลดที่ /checkout (สูตรกันกำไรอยู่ฝั่ง API: star_quote) · ยอดที่โชว์ต้องตรงกับยอดในคำสั่งซื้อจริง
 */
const PASSWORD = "E2ePass8";

test("ลูกค้าใช้ดาวลดตอนชำระเงิน ได้เท่าที่ร้านยังเหลือกำไร และดาวที่เหลือยังอยู่", async ({ page, request }, info) => {
    const admin = await adminToken(request);
    const id = uniq();
    // ขาย 100 ทุน 70 ต้องเหลือกำไร 10 → ใช้ได้ 20 ดาว จากที่มี 35
    const product = await createStockedProduct(request, admin, 10_000, 30, 7_000);
    const username = `s_${id}`.slice(0, 20);
    const user = await signUp(request, `stars-${id}@e2e.local`, PASSWORD, username);
    await api(request, admin, "POST", `/admin/customers/${user.id}/stars`, { delta: 35, note: "ทดสอบ" });
    await api(request, admin, "PUT", "/admin/settings/payment_info", {
        ...(await api<{ payment_info: Record<string, unknown> }>(request, admin, "GET", "/storefront/settings")).payment_info,
        bank_transfer: true,
        bank_name: "กสิกรไทย",
        account_name: "ร้านทดสอบ",
        account_number: "1234567890",
    });

    await loginUi(page, username, PASSWORD);
    await addToCartAndCheckout(page, product);
    const summary = page.getByRole("complementary").filter({ hasText: "สรุปคำสั่งซื้อ" });
    await page.getByRole("checkbox", { name: /ใช้ 20 ดาว ลด ฿20/ }).check();
    await expect(summary).toContainText("฿80");
    await expect(page.getByLabel("คูปองส่วนลด")).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: info.outputPath("checkout.png"), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: info.outputPath("checkout-mobile.png"), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.getByText("โอนผ่านธนาคาร").first().click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).not.toHaveURL(/\/checkout/);
    await expect(page.locator("main")).toContainText("฿80");

    await page.goto("/rewards");
    await expect(page.getByText("ใช้เป็นส่วนลด", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("-20", { exact: true })).toBeVisible();
    await expect(page.getByText("มี 15 ดาว")).toBeVisible();
    await page.screenshot({ path: info.outputPath("rewards.png"), fullPage: true });
    expect((await api<{ stars: number }>(request, user.token, "GET", "/rewards/card")).stars).toBe(15);

    await page.context().clearCookies();
    await loginUi(page, "admin@e2e.local", "e2e-admin-pass-1234", "/admin");
    await page.goto("/admin/settings/star_rules");
    await expect(page.getByLabel(/กำไรจริงหลัง VAT อย่างน้อย/)).toHaveValue("5");
    await page.screenshot({ path: info.outputPath("admin.png"), fullPage: true });
});
