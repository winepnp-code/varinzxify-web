import { expect, test } from "@playwright/test";

import { adminToken, api, createStockedProduct, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";
import { FLOW } from "../playwright.flow.config";

/**
 * แท็บหมวดในรายการคำสั่งซื้อ (components/ui/order-group-tabs.tsx + lib/order-groups.ts)
 *   ลูกค้า: /account/orders และ /account · หลังบ้าน: /admin/orders · กติกาแยกหมวดเทสต์ครบทุกหมวดที่ API orders/order-groups.spec.ts
 */
test("ประวัติคำสั่งซื้อแยกหมวดได้ ทั้งหน้าลูกค้าและหลังบ้าน", async ({ page, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const product = await createStockedProduct(request, admin);
    const email = `groups-${id}@e2e.local`;
    const customer = await signUp(request, email, "buyer-pass-1234", `g_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
        set_satang: 50_000,
        expected_satang: 0,
        credit: true,
    });
    await hideAnnouncement(page, request, admin);
    await loginUi(page, email, "buyer-pass-1234");
    await page.goto(`/products/${product.slug}`);
    await page.getByRole("radio", { name: new RegExp(product.variant) }).check();
    await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
    await expect(page.getByText("ใส่ตะกร้าแล้ว")).toBeVisible();
    await page.goto("/checkout");
    await page.getByText("ยอดเงินในกระเป๋า").click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).not.toHaveURL(/\/checkout/);

    const main = page.getByRole("main");
    const tabs = page.getByRole("navigation", { name: "กรองประเภทสินค้า" });
    for (const path of ["/account/orders", "/account"]) {
        await page.goto(path);
        await expect(tabs.getByRole("link", { name: "ทั้งหมด" })).toHaveAttribute("aria-current", "page");
        await expect(main.getByText(product.name).first()).toBeVisible();
        await tabs.getByRole("link", { name: "แอปพรีเมียม" }).click();
        await expect(page).toHaveURL(/tab=app/);
        await expect(main.getByText(product.name).first()).toBeVisible();
        await tabs.getByRole("link", { name: "สติกเกอร์ LINE" }).click();
        await expect(page).toHaveURL(/tab=line/);
        await expect(main.getByText("ยังไม่มีคำสั่งซื้อในหมวดนี้")).toBeVisible();
        await expect(main.getByRole("link", { name: "เลือกซื้อสินค้า" })).toHaveAttribute("href", "/line-stickers");
        // ลูกค้าต้องไม่เห็นชื่อผู้ให้บริการ
        await expect(main.getByText(/wepay/i)).toHaveCount(0);
    }

    // หลังบ้าน: เปลี่ยนแท็บแล้วคำค้นยังอยู่ และค้นหาแล้วยังอยู่ในแท็บเดิม
    await page.context().clearCookies();
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/orders");
    await page.goto(`/admin/orders?q=${encodeURIComponent(email)}`);
    const row = page.getByRole("row").filter({ hasText: email });
    await expect(row).toContainText(product.name);
    await tabs.getByRole("link", { name: "สินค้า wePAY" }).click();
    await expect(page).toHaveURL(/group=topup/);
    await expect(row).toHaveCount(0);
    await tabs.getByRole("link", { name: "แอปพรีเมียม" }).click();
    await expect(row).toHaveCount(1);
    await page.getByRole("button", { name: "ค้นหา", exact: true }).click();
    await expect(page).toHaveURL(/group=app/);
    await expect(row).toHaveCount(1);
});
