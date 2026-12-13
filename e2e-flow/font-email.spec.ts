import { expect, test } from "@playwright/test";
import { FLOW } from "../playwright.flow.config";
import { addToCartAndCheckout, adminToken, api, loginUi, signUp, uniq } from "./helpers";

test("buys a font by wallet and confirms delivery to the checkout email", async ({ page, browser, request }) => {
    const admin = await adminToken(request);
    const channelPath = "/admin/settings/channels";
    const original = await api<Record<string, unknown>>(request, admin, "GET", channelPath);
    const adminContext = await browser.newContext();
    try {
        await api(request, admin, "PUT", channelPath, { ...original, shop: true, fonts: true });
        const id = uniq();
        const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
        const product = { slug: `font-email-${id}`, name: `ฟอนต์ทดสอบ ${id}`, variant: `สิทธิ์ ${id}` };
        await api(request, admin, "POST", "/admin/products", {
            category_id: category!.id, slug: product.slug, name: product.name, kind: "font", status: "active",
            description: "ไฟล์ทดสอบ ใช้ประเมินขั้นตอนซื้อและส่งมอบ",
            variants: [{ name: product.variant, code: "font", sale_price_satang: 3900, delivery_mode: "manual" }],
        });
        const email = `font-${id}@e2e.local`;
        const deliveryEmail = `font-delivery-${id}@e2e.local`;
        const password = `test-${id}-email`;
        const customer = await signUp(request, email, password, `f_${id}`.slice(0, 20));
        await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
            set_satang: 10000, expected_satang: 0, credit: true,
        });
        await loginUi(page, email, password);
        await addToCartAndCheckout(page, product);
        await page.getByLabel("อีเมลสำหรับรับสินค้าและใบเสร็จ").fill(deliveryEmail);
        await page.getByText("ยอดเงินในกระเป๋า").click();
        await page.getByRole("checkbox").last().check();
        await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
        await expect(page).not.toHaveURL(/\/checkout/);
        const orderId = new URL(page.url()).searchParams.get("order") ?? page.url().split("/").pop()!;
        await page.goto(`/account/orders/${orderId}`);
        await expect(page.getByText(`ร้านจะส่งฟอนต์ไปที่ ${deliveryEmail} ภายใน 24 ชั่วโมงหลังชำระเงิน`)).toBeVisible();

        const staffPage = await adminContext.newPage();
        await loginUi(staffPage, FLOW.adminEmail, FLOW.adminPassword, `/admin/orders/${orderId}`);
        await expect(staffPage.getByRole("link", { name: deliveryEmail })).toBeVisible();
        await staffPage.getByRole("button", { name: "บันทึกว่าส่งอีเมลแล้ว" }).click();
        await staffPage.getByRole("dialog").getByRole("button", { name: "บันทึกว่าส่งอีเมลแล้ว" }).click();
        await expect(staffPage.getByText("ส่งฟอนต์ทางอีเมลแล้ว")).toBeVisible();
        await page.reload();
        await expect(page.getByText(`ส่งฟอนต์ไปที่ ${deliveryEmail} แล้ว`)).toBeVisible();
    } finally {
        await api(request, admin, "PUT", channelPath, original);
        await adminContext.close();
    }
});
