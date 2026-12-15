import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { addToCartAndCheckout, adminToken, api, createStockedProduct, loginUi, signUp, tinyPng, uniq } from "./helpers";

/**
 * ซื้อจริงครบวงจร (ROADMAP §10 ระยะใกล้ ข้อ 2) — รันด้วย npm run e2e:flow
 *   1) สมัคร → ใส่ตะกร้า → โอนธนาคาร + แนบสลิป → แอดมินอนุมัติในหลังบ้าน → ลูกค้าเปิดดูของได้
 *   2) จ่ายด้วยยอดเงินในกระเป๋า → ได้ของทันที → แจ้งเคลม → แอดมินเห็นเรื่องในหลังบ้าน
 */
const PASSWORD = "E2ePass8";

test("สมัคร → ใส่ตะกร้า → โอน+แนบสลิป → แอดมินอนุมัติ → ลูกค้าได้ของ", async ({ page, browser, request }) => {
    const admin = await adminToken(request);
    // สินค้าไม่มีประกัน → ซื้อได้ แต่ต้องไม่ขึ้นให้เลือกในหน้าแจ้งเคลม (ROADMAP §10 ข้อ 3.1)
    const product = await createStockedProduct(request, admin, 4900, 0);
    const id = uniq();
    const email = `buyer-${id}@e2e.local`;

    // 1) ลูกค้าสมัครสมาชิกที่หน้า /register → กดลิงก์ยืนยัน → เข้าระบบ
    await page.goto("/register");
    await expect(page.getByLabel("ชื่อที่แสดง")).toHaveCount(0);
    await page.locator("#username").fill(`b_${id}`.slice(0, 20));
    await page.getByLabel(/อีเมล/).fill(email);
    await page.getByLabel(/รหัสผ่าน \/ Password/).fill(PASSWORD);
    await page.getByRole("button", { name: "แสดงรหัสผ่าน" }).first().click();
    await expect(page.locator("#password")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "ซ่อนรหัสผ่าน" }).click();
    await page.getByLabel("ยืนยันรหัสผ่าน").fill(PASSWORD);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "สมัครสมาชิก" }).click();
    // API ส่งลิงก์ยืนยันของร้าน (โหมดพัฒนา: กดลิงก์จากหน้าเว็บแทนการเปิดอีเมล) → เข้าบัญชี
    await page.getByRole("link", { name: /เปิดลิงก์ยืนยัน/ }).click();
    await expect(page).toHaveURL(/\/account/);

    // 2) ใส่ตะกร้า → ลิ้นชักตะกร้า → หน้าสั่งซื้อ → โอนผ่านธนาคาร
    await addToCartAndCheckout(page, product);
    // ลูกค้าใหม่ยอดกระเป๋า 0 → ไม่เลือกกระเป๋าให้อัตโนมัติ + มีลิงก์เติมเงินในการ์ด (checkout-form.tsx short)
    const methods = page.getByRole("group", { name: "ช่องทางชำระเงิน" });
    await expect(methods.getByRole("radio", { name: /ยอดเงินในกระเป๋า/ })).not.toBeChecked();
    await expect(methods.getByRole("link", { name: "เติมเงิน" })).toBeVisible();
    await page.getByText("โอนผ่านธนาคาร").click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).toHaveURL(/\/payment\?order=/);
    const orderId = new URL(page.url()).searchParams.get("order")!;

    // 3) แนบสลิป → เข้าคิวรอแอดมินตรวจ
    await page.locator("#slip").setInputFiles({ name: "slip.png", mimeType: "image/png", buffer: tinyPng });
    await expect(page.getByRole("img", { name: "สลิปที่เลือก" })).toBeVisible(); // รูปตัวอย่างก่อนส่ง
    await page.getByRole("button", { name: "ส่งสลิป" }).click();
    await expect(page.getByText("ส่งสลิปแล้ว").first()).toBeVisible();

    // 4) แอดมินเข้าหลังบ้าน → ตรวจสลิป → อนุมัติ (มีกล่องยืนยัน)
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginUi(adminPage, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    await adminPage.goto("/admin/payments");
    const slip = adminPage.getByRole("listitem").filter({ hasText: email });
    await expect(slip).toBeVisible();
    await slip.getByRole("button", { name: "อนุมัติ" }).click();
    await adminPage.getByRole("dialog").getByRole("button", { name: "อนุมัติ" }).click();
    await expect(adminPage.getByText("ยืนยันชำระเงินและส่งของแล้ว")).toBeVisible();
    await adminContext.close();

    // 5) ลูกค้าเปิดคำสั่งซื้อ → ดูข้อมูลการใช้งาน = โค้ดจากสต๊อก
    await page.goto(`/account/orders/${orderId}`);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    await expect(page.getByText(/E2E-CODE-/)).toBeVisible();

    // 6) ไม่มีประกัน = ไม่มีรายการให้เคลม (ไม่ให้ลูกค้าเลือกแล้วโดน API ปฏิเสธทีหลัง)
    await page.goto("/support");
    await page.getByText("เคลมตามประกัน").click();
    await expect(page.getByText("ยังไม่มีรายการที่อยู่ในระยะประกัน")).toBeVisible();
    await expect(page.getByLabel("รายการที่ต้องการเคลม").getByRole("option")).toHaveCount(1); // เหลือแค่ "เลือกรายการ"
});

test("จ่ายด้วยกระเป๋าเงิน → ได้ของทันที → แจ้งเคลม → แอดมินเห็นเรื่อง", async ({ page, browser, request }) => {
    const admin = await adminToken(request);
    const product = await createStockedProduct(request, admin, 3900);
    const id = uniq();
    const username = `w_${id}`.slice(0, 20);
    const email = `wallet-${id}@e2e.local`;
    const customer = await signUp(request, email, PASSWORD, username);

    // เติมยอดให้ลูกค้าจากหลังบ้าน (API เดียวกับปุ่ม "ตั้งยอดเงิน" ในหน้าลูกค้า)
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
        set_satang: 10_000,
        expected_satang: 0,
        credit: true,
    });

    // ลูกค้าเข้าสู่ระบบด้วยชื่อผู้ใช้ → ซื้อ → จ่ายด้วยกระเป๋า
    await loginUi(page, username, PASSWORD);
    await addToCartAndCheckout(page, product);
    await page.getByText("ยอดเงินในกระเป๋า").click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).not.toHaveURL(/\/checkout/);
    const orderId = new URL(page.url()).searchParams.get("order") ?? page.url().split("/").pop()!;

    // ตัดเงินทันที → ของถูกส่งจากสต๊อกอัตโนมัติ
    await expect
        .poll(async () => (await api<{ status: string }>(request, customer.token, "GET", `/orders/${orderId}`)).status)
        .toBe("delivered");
    await page.goto(`/account/orders/${orderId}`);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    await expect(page.getByText(/E2E-CODE-/)).toBeVisible();

    // แจ้งเคลมที่ /support (ประเภท "เคลมตามประกัน" เลือกรายการที่ซื้อไว้)
    const subject = `เคลมทดสอบ ${id}`;
    await page.goto("/support");
    await page.getByText("เคลมตามประกัน").click();
    // มีประกัน 30 วัน → ขึ้นให้เลือกพร้อมวันสุดท้ายที่เคลมได้ และถูกเลือกให้อัตโนมัติ (มีรายการเดียว)
    const claimable = page.getByLabel("รายการที่ต้องการเคลม");
    await expect(claimable.getByRole("option", { name: /เคลมได้ถึง/ })).toHaveCount(1);
    await expect(claimable).not.toHaveValue("");
    await page.getByLabel("หัวข้อ").fill(subject);
    await page.getByLabel("รายละเอียด").fill("ทดสอบระบบเคลมอัตโนมัติ ใช้งานไม่ได้");
    await page.getByRole("button", { name: "ส่งเรื่อง" }).click();
    await expect(page.getByText("ส่งเรื่องเรียบร้อย")).toBeVisible();

    // แอดมินเห็นเรื่องเคลมในหลังบ้าน
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginUi(adminPage, FLOW.adminEmail, FLOW.adminPassword, "/admin");
    await adminPage.goto("/admin/support?type=warranty");
    await expect(adminPage.getByText(subject)).toBeVisible();
    await adminContext.close();
});
