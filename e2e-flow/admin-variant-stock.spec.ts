import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

/**
 * ปุ่ม «จัดการสต๊อกสินค้า» และ «ลบ» ของตัวเลือกสินค้า (product-editor.tsx → admin/products/[id]/stock)
 *   ลงบัญชี 2 ฟอร์ม × 10 จอ = 20 ชิ้น → ลูกค้าซื้อได้จอ 1 ของบัญชีแรก พร้อมกฎที่เลือก
 */
const NETFLIX = "Netflix จอนอก / ธรรมดา 30 วัน";
const LINK = "YouTube Premium เมลลูกค้า";

test("ลงสต๊อก 20 ชิ้นจากปุ่มในหน้าสินค้า แล้วลูกค้าซื้อได้ของอัตโนมัติ", async ({ browser, page, request }, info) => {
    test.setTimeout(120_000);
    const admin = await adminToken(request);
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const slug = `variant-stock-${id}`;
    const pack = (code: string, name: string) => ({
        code, name, delivery_mode: "inventory", sale_type: "instant", duration_days: 30, sale_price_satang: 4300,
    });
    const product = await api<{ id: string }>(request, admin, "POST", "/admin/products", {
        category_id: category!.id, slug, name: `ลงสต๊อก ${id}`, status: "active",
        variants: [pack("screen", "จอหาร"), pack("link", "แบบลิงก์"), pack("spare", "ตัวเลือกไม่ใช้")],
    });
    const rule = { title: `กฎจอหาร ${id}`, body: `ห้ามเปลี่ยนชื่อจอ ${id}`, phase: "after", active: true };
    await api(request, admin, "POST", "/admin/r/rule_sets", rule);
    const email = `buyer-${id}@e2e.local`;
    const customer = await signUp(request, email, "buyer-pass-1234", `b_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, { set_satang: 20000, expected_satang: 0, credit: true });

    const adminContext = await browser.newContext();
    const back = await adminContext.newPage();
    const shot = async (name: string) => {
        await back.setViewportSize({ width: 1440, height: 1000 });
        await back.screenshot({ path: info.outputPath(`${name}-desktop.png`), fullPage: true });
        await back.setViewportSize({ width: 390, height: 844 });
        expect(await back.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
        await back.screenshot({ path: info.outputPath(`${name}-mobile.png`), fullPage: true });
        await back.setViewportSize({ width: 1440, height: 1000 });
    };
    await loginUi(back, FLOW.adminEmail, FLOW.adminPassword, `/admin/products/${product.id}`);

    // ลบตัวเลือกที่ไม่เคยใช้ = หายถาวร
    await back.getByRole("button", { name: "ลบ ตัวเลือกไม่ใช้" }).click();
    await back.getByRole("button", { name: "ยืนยัน" }).click();
    await expect(back.getByRole("button", { name: "ลบ ตัวเลือกไม่ใช้" })).toBeHidden();
    await expect(back.getByText("ที่ลบแล้ว")).toBeHidden();
    await shot("variants");

    // เพิ่มตัวเลือกใหม่ในสินค้าเดิม บันทึก 2 ครั้ง ต้องไม่เกิดตัวซ้ำ
    await back.getByRole("button", { name: "เพิ่มตัวเลือก" }).click();
    await back.getByLabel("ชื่อตัวเลือก *").fill("ตัวเลือกเพิ่ม");
    await back.getByLabel("ราคาขาย (บาท) *").fill("59");
    for (let n = 0; n < 2; n++) {
        const reload = back.waitForResponse((r) => r.request().method() === "GET" && r.url().includes(product.id) && r.ok());
        await back.getByRole("button", { name: "บันทึกข้อมูล" }).click();
        await reload;
        await expect(back.getByRole("button", { name: "บันทึกข้อมูล" })).toBeEnabled();
    }
    const after = await api<{ variants: { name: string }[] }>(request, admin, "GET", `/products/${slug}`);
    expect(after.variants.map((v) => v.name)).toEqual(["จอหาร", "แบบลิงก์", "ตัวเลือกเพิ่ม"]);

    // เข้าหน้าจัดการสต๊อก → เลือกชนิดข้อมูลครั้งแรก
    await back.getByRole("button", { name: "จัดการสต๊อกสินค้า จอหาร" }).click();
    await expect(back).toHaveURL(/\/stock\?variant=/);
    await back.getByRole("button", { name: NETFLIX }).click();
    const first = back.getByRole("region", { name: "ฟอร์มที่ 1" });
    await first.getByLabel(/อีเมล/).fill(`acc1-${id}@e2e.local`);
    await first.getByLabel(/รหัสผ่าน/).fill(`pass1-${id}`);
    await first.getByLabel(/PIN/).fill("1234");
    await first.locator('input[type="date"]').fill("2030-01-31");

    // ยังไม่เลือกจอ = ไม่ให้บันทึก
    await back.getByRole("button", { name: "บันทึก 0 ชิ้น" }).click();
    await expect(back.getByText(/เลือกจอ\/ที่ อย่างน้อย 1 ช่อง/)).toBeVisible();
    // «-» กับเลขใช้พร้อมกันไม่ได้
    await first.getByRole("button", { name: "ไม่ระบุจอ" }).click();
    await first.getByRole("button", { name: "เลือกทั้ง 1–10" }).click();
    await expect(first.getByRole("button", { name: "ไม่ระบุจอ" })).toHaveAttribute("aria-pressed", "false");
    await first.getByText("หมายเหตุถึงลูกค้า:").click();
    await first.getByLabel("หมายเหตุ (กฎการใช้งาน)").selectOption({ label: rule.title });
    await expect(first.getByLabel("ข้อความหมายเหตุ")).toHaveValue(rule.body);

    // «+» คัดลอกทุกช่อง → แก้แค่อีเมลกับรหัสผ่าน
    await back.getByRole("button", { name: /เพิ่มบัญชี/ }).click();
    const second = back.getByRole("region", { name: "ฟอร์มที่ 2" });
    await expect(second.getByLabel(/รหัสผ่าน/)).toHaveValue(`pass1-${id}`);
    await expect(second.locator('input[type="date"]')).toHaveValue("2030-01-31");
    await second.getByLabel(/อีเมล/).fill(`acc2-${id}@e2e.local`);
    await second.getByLabel(/รหัสผ่าน/).fill(`pass2-${id}`);
    await shot("forms");
    await back.getByRole("button", { name: "บันทึก 20 ชิ้น" }).click();
    const dialog = back.getByRole("dialog", { name: "สรุปก่อนบันทึก" });
    await expect(dialog).toContainText("20 ชิ้น");
    await dialog.getByRole("button", { name: "ยืนยันบันทึก" }).click();
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 20" })).toBeVisible();
    await shot("saved");

    // รอบหน้าจำวันหมดอายุกับจอให้ แม้เปิดหน้าใหม่ · ไม่จำอีเมล รหัสผ่าน พิน
    await back.reload();
    await expect(first.locator('input[type="date"]')).toHaveValue("2030-01-31");
    await expect(first.getByRole("button", { name: "10", exact: true })).toHaveAttribute("aria-pressed", "true");
    for (const label of [/อีเมล/, /รหัสผ่าน/, /PIN/]) await expect(first.getByLabel(label)).toHaveValue("");
    const kept = await back.evaluate(() => JSON.stringify({ ...localStorage }));
    for (const secret of [`pass2-${id}`, `acc2-${id}`]) expect(kept).not.toContain(secret);
    await back.getByRole("button", { name: "บันทึก 10 ชิ้น" }).click();
    await expect(back.getByText("ฟอร์มที่ 1: ยังไม่ได้กรอกข้อมูล")).toBeVisible();

    // แบบลิงก์: มีช่องลิงก์ ไม่มีรหัสผ่านและเลขจอ
    await back.getByRole("link", { name: /แบบลิงก์/ }).click();
    await back.getByRole("button", { name: LINK }).click();
    await expect(first.getByLabel(/^ลิงก์เชิญ/)).toBeVisible();
    await expect(first.getByLabel(/รหัสผ่าน/)).toHaveCount(0);
    await expect(first.getByRole("button", { name: "1", exact: true })).toHaveCount(0);

    // ลูกค้าซื้อ → ได้จอ 1 ของบัญชีแรก + กฎที่เลือก
    await loginUi(page, email, "buyer-pass-1234");
    await page.goto(`/products/${slug}`);
    await page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" }).click();
    await expect(page).toHaveURL(/\/account\/orders\//);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    await expect(page.getByText(`acc1-${id}@e2e.local`, { exact: true })).toBeVisible();
    await expect(page.getByText(`pass1-${id}`, { exact: true })).toBeVisible();
    await expect(page.getByText("1234", { exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "ชิ้นที่ 1 · จอ 1" })).toBeVisible();
    await expect(page.getByText(rule.body, { exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("buyer.png"), fullPage: true });

    // ลบตัวเลือกที่มีประวัติ = ซ่อนจากหน้าร้าน กู้คืนได้
    await back.goto(`/admin/products/${product.id}`);
    await back.getByRole("button", { name: "ลบ จอหาร" }).click();
    await back.getByRole("button", { name: "ยืนยัน" }).click();
    await back.getByText("ที่ลบแล้ว (1)").click();
    const hidden = await api<{ variants: { name: string }[] }>(request, admin, "GET", `/products/${slug}`);
    expect(hidden.variants.map((v) => v.name)).toEqual(["แบบลิงก์", "ตัวเลือกเพิ่ม"]);
    await back.getByRole("button", { name: "กู้คืน จอหาร" }).click();
    await expect(back.getByRole("button", { name: "จัดการสต๊อกสินค้า จอหาร" })).toBeVisible();
    await adminContext.close();
});
