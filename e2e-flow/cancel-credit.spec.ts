import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, addToCartAndCheckout, api, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

/**
 * ร้านไม่พร้อมส่ง → แอดมินยกเลิก → ลูกค้าได้เครดิตคืน + แจ้งว่าไม่โอนคืน
 *   API: POST /admin/orders/:id/cancel-refund (migration 20270207000000_cancel_order_credit.sql)
 *   ตั้ง SHOTS=<โฟลเดอร์> เพื่อเก็บภาพหน้าจอ
 */
const shots = process.env.SHOTS;

test("ลูกค้าจ่ายก่อน → ร้านส่งไม่ได้ กดยกเลิก → ได้เครดิตคืนครบและได้รับแจ้ง", async ({ page, browser, request }) => {
    const admin = await adminToken(request);
    const id = uniq();
    const product = { slug: `cancel-${id}`, name: `แอปแอดมินส่งเอง ${id}`, variant: "แพ็กเกจแอดมินส่งเอง" };
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    await api(request, admin, "POST", "/admin/products", {
        category_id: category!.id,
        slug: product.slug,
        name: product.name,
        status: "active",
        variants: [{ code: "m", name: product.variant, sale_price_satang: 12900, delivery_mode: "manual" }],
    });
    const email = `cancel-${id}@e2e.local`;
    const customer = await signUp(request, email, "E2ePass8", `cc${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, { delta_satang: 20000, note: "e2e" });

    // 1) ลูกค้าเห็นเงื่อนไขก่อนจ่าย แล้วจ่ายด้วยกระเป๋า
    await hideAnnouncement(page, request, admin);
    await loginUi(page, email, "E2ePass8");
    await addToCartAndCheckout(page, product);
    await expect(page.getByText("ไม่สามารถโอนคืนเข้าบัญชีธนาคารได้")).toBeVisible();
    if (shots) await page.screenshot({ path: `${shots}/1-checkout.png`, fullPage: true });
    await page.getByRole("radio", { name: /ยอดเงินในกระเป๋า/ }).check();
    await page.getByRole("checkbox", { name: /ยอมรับ/ }).check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).not.toHaveURL(/\/checkout/);
    const [order] = await api<{ id: string; status: string }[]>(request, customer.token, "GET", "/orders");
    expect(order!.status).toBe("processing");

    // 2) แอดมินกดยกเลิกและคืนเครดิต
    const back = await browser.newContext({ locale: "th-TH" });
    const staff = await back.newPage();
    await loginUi(staff, FLOW.adminEmail, FLOW.adminPassword, `/admin/orders/${order!.id}`);
    await staff.getByLabel("เหตุผลที่ลูกค้าจะเห็น").fill("ของหมดจากผู้ผลิต");
    if (shots) await staff.screenshot({ path: `${shots}/2-admin.png`, fullPage: true });
    await staff.getByRole("button", { name: "ยกเลิกและคืนเครดิต" }).click();
    await staff.getByRole("dialog").or(staff.getByRole("alertdialog")).getByRole("button", { name: "ยกเลิกและคืนเครดิต" }).click();
    await expect(staff.getByText(/คืนเครดิต \(บาท\): 129/)).toBeVisible();
    await expect(staff.getByRole("heading", { name: "ไม่พร้อมส่ง" })).toHaveCount(0);
    await back.close();

    // 3) ลูกค้าได้เงินครบ เห็นป้ายในออเดอร์ และได้รับแจ้งเตือน
    expect((await api<{ balance_satang: number }>(request, customer.token, "GET", "/wallet")).balance_satang).toBe(20000);
    await page.goto(`/account/orders/${order!.id}`);
    await expect(page.getByText(/คืนเครดิต .*129.* เข้ากระเป๋าให้แล้ว/)).toBeVisible();
    await expect(page.getByText(/ไม่สามารถโอนคืนเข้าบัญชีธนาคารได้/)).toBeVisible();
    await expect(page.getByText("คืนเครดิตแล้ว", { exact: true })).toBeVisible(); // ตราบนใบสรุป (receipt-printer.tsx)
    if (shots) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.screenshot({ path: `${shots}/3-order-mobile.png` });
        await page.goto("/account/notifications");
        await page.screenshot({ path: `${shots}/4-notification-mobile.png` });
    }
    const notes = await api<{ title: string; body: string }[]>(request, customer.token, "GET", "/me/notifications");
    expect(notes.some((n) => n.body?.includes("ของหมดจากผู้ผลิต") && n.body.includes("ไม่สามารถโอนคืน"))).toBe(true);
});
