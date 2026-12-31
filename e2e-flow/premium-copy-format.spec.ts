import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

/**
 * ข้อความแอปพรีเมียมที่ลูกค้าได้ ต้องตรงแบบของร้านทุกบรรทัด (lib/delivery-text.ts)
 *   แอดมินตั้งกฎ → ลงสต๊อกผ่านหน้าจอ → ลูกค้าซื้อ → «สินค้าของฉัน» → ข้อความในกล่องและที่คัดลอก
 * บัญชีในไฟล์นี้เป็นข้อมูลสมมุติทั้งหมด
 */
test.use({ actionTimeout: 15_000, permissions: ["clipboard-read", "clipboard-write"], deviceScaleFactor: 2 });

const RULE = `꒰ ꒱ྀི 1 จอ = 1 เครื่อง (ใช้เฉพาะจอของตัวเองเท่านั้น)
⚠️ ห้ามเข้าจอผู้อื่น ปรับ 1,000฿
꒰ ꒱ྀི ลูกค้าสามารถเปลี่ยนชื่อ / โปรไฟล์ / ตั้ง PIN ได้
꒰ ꒱ྀི กรณีเมลมีปัญหา (พาสผิด / พักชำระ / บล็อกโซน / โดนปิด)
⟡ รอแก้ไข 24–48 ชม.
⟡ หากแก้ได้เร็ว จะจัดส่งให้ทันที
꒰ ꒱ྀི ห้ามทำจอเสริม / เปลี่ยนข้อมูล / เปลี่ยนรหัสร้าน
⚠️ ปรับ 2,000฿
꒰ ꒱ྀི เมื่อรับสินค้าแล้ว
⟡ ไม่รับเปลี่ยนหรือคืนเงินทุกกรณี

♡ྀི Netflix ใช้งานได้ถึงวันหมดอายุ (อาจสิ้นสุดระหว่างวัน)

°.♡┈┈ 🪗 รับเคลมทุกกรณี ┈┈♡.°

˚ 🍅 สำหรับเข้าทีวีเท่านั้น  𓈒֯`;

test("ลูกค้าได้ข้อความแอปพรีเมียมตรงแบบของร้าน", async ({ browser, page, request }, info) => {
    test.setTimeout(120_000);
    const admin = await adminToken(request);
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const slug = `format-${id}`;
    const product = await api<{ id: string }>(request, admin, "POST", "/admin/products", {
        category_id: category!.id,
        slug,
        name: "Netflix จอนอก (TV)",
        status: "active",
        variants: [
            {
                code: "tv",
                name: "30 วัน",
                delivery_mode: "inventory",
                sale_type: "instant",
                duration_days: 30,
                sale_price_satang: 4300,
            },
        ],
    });
    const ruleTitle = `Netflix จอนอก (TV) ${id}`;
    await api(request, admin, "POST", "/admin/r/rule_sets", {
        title: ruleTitle,
        body: RULE,
        phase: "after",
        active: true,
    });
    const buyer = `format-${id}@e2e.local`;
    const customer = await signUp(request, buyer, "buyer-pass-1234", `f_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
        set_satang: 20_000,
        expected_satang: 0,
        credit: true,
    });

    // แอดมินลงสต๊อกจอ 5 ไม่มี PIN
    const adminContext = await browser.newContext({ deviceScaleFactor: 2 });
    const back = await adminContext.newPage();
    await loginUi(back, FLOW.adminEmail, FLOW.adminPassword, `/admin/products/${product.id}/stock/add`);
    const form = back.getByRole("region", { name: "ฟอร์มที่ 1" });
    await form.getByLabel(/อีเมล/).fill(`demo-${id}@example.test`);
    await form.getByLabel(/รหัสผ่าน/).fill(`demo-${id}`);
    await form.getByRole("checkbox", { name: "5", exact: true }).check();
    await form.locator('input[type="date"]').fill("2030-01-25");
    await form.getByRole("combobox", { name: "กฎการใช้งาน" }).selectOption({ label: ruleTitle });
    await expect(form.getByLabel("ข้อความกฎ")).toHaveValue(RULE);
    await back.screenshot({ path: info.outputPath("stock.png"), fullPage: true });
    await back.getByRole("button", { name: "บันทึก 1 ชิ้น" }).click();
    await expect(back).toHaveURL(/new=1/);
    await adminContext.close();

    // ลูกค้าซื้อผ่านหน้าสินค้า
    await hideAnnouncement(page, request, admin);
    await loginUi(page, buyer, "buyer-pass-1234");
    await page.goto(`/products/${slug}`);
    await page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" }).click();
    await expect(page).toHaveURL(/\/account\/orders\//);

    // สินค้าของฉัน: ข้อความในกล่อง = ข้อความที่คัดลอก = แบบของร้าน
    const want = `⌇🍒 App : Netflix จอนอก (TV) • 30 วัน
Email : demo-${id}@example.test
Password : demo-${id}
screen / at : 5
PIN : -
Exp : 25/1/2030

🍉 𓈒 กฎการใช้งาน 𓈒֯ ♡
${RULE}`;
    const clip = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
    await page.goto("/account/packages");
    await page.getByRole("button", { name: "คัดลอกทั้งคำสั่งซื้อ" }).click();
    await expect(page.getByText("คัดลอกทั้งคำสั่งซื้อแล้ว 1 ชิ้น")).toBeVisible();
    expect(await clip()).toBe(want);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    const box = page.getByRole("dialog", { name: "ข้อมูลการสั่งซื้อ" });
    expect(await box.getByLabel("ข้อความที่จะคัดลอก").textContent()).toBe(want);
    await expect(page.getByText("คัดลอกทั้งคำสั่งซื้อแล้ว 1 ชิ้น")).toBeHidden();
    await page.waitForTimeout(600); // รอกล่องเปิดเสร็จก่อนถ่ายภาพ
    await page.screenshot({ path: info.outputPath("desktop.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: info.outputPath("mobile.png") });
    await box.getByRole("button", { name: "คัดลอกทั้งหมด" }).click();
    await expect(page.getByText("คัดลอก 1 ชิ้นแล้ว")).toBeVisible();
    expect(await clip()).toBe(want);
});
