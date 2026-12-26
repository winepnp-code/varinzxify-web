import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

const packs = [
    { template: "Netflix จอนอก / ธรรมดา 30 วัน", rule: "Netflix · จอนอก 30 วัน", slot: true, invite: false },
    { template: "GagaOOLala 30 วัน", rule: "GagaOOLala · จอหาร 30 วัน", slot: false, invite: false },
    { template: "YouTube Premium เมลลูกค้า", rule: "YouTube Premium · รับลิงก์เชิญ", slot: false, invite: true },
];

test("uses the saved stock defaults and delivers every premium template to the buyer", async ({ browser, page, request }) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const customerEmail = `premium-${id}@e2e.local`;
    const password = `test-${id}-password`;
    const customer = await signUp(request, customerEmail, password, `p_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, { set_satang: 20000, expected_satang: 0, credit: true });
    const adminContext = await browser.newContext();
    const stock = await adminContext.newPage();
    await loginUi(stock, FLOW.adminEmail, FLOW.adminPassword, "/admin/premium");
    await loginUi(page, customerEmail, password);

    try {
        for (const [index, pack] of packs.entries()) {
            const slug = `stock-preset-${id}-${index}`;
            const variantName = `สิทธิ์ทดสอบ ${index + 1}`;
            const sample = pack.invite ? `https://example.test/invites/${id}` : `fixture-${id}-${index}`;
            await api(request, admin, "POST", "/admin/products", {
                category_id: category!.id, slug, name: `${pack.template} (ทดสอบ ${id})`, status: "active",
                variants: [{ code: "preset", name: variantName, delivery_mode: "inventory", sale_type: "instant", duration_days: 30, sale_price_satang: 4300 }],
            });
            const product = await api<{ variants: { id: string }[] }>(request, admin, "GET", `/products/${slug}`);
            const variant = product.variants[0]!.id;
            const extraRuleTitle = `คู่มืออุปกรณ์ ${id}`;
            const extraRule = pack.invite ? await api<{ id: string }>(request, admin, "POST", "/admin/r/rule_sets", {
                title: extraRuleTitle, body: "เปิดแอปด้วยบัญชีที่ใช้รับคำเชิญ", phase: "after", active: true,
            }) : null;
            await stock.goto(`/admin/premium?tab=stock&variant=${variant}`);
            await stock.getByLabel("แม่แบบฟอร์ม").selectOption({ label: pack.template });
            await stock.getByRole("button", { name: "เลือกกฎที่มากับแม่แบบ" }).click();
            if (pack.invite) {
                await stock.getByLabel(/ระยะเคลม/).fill("7");
                await stock.getByRole("checkbox", { name: extraRuleTitle }).check();
            }
            await stock.getByRole("button", { name: "บันทึกเป็นค่าเริ่มต้นของแพ็กเกจ" }).click();
            await expect(stock.getByRole("heading", { name: "ฟอร์มที่ : 1" })).toBeVisible();
            await stock.reload();
            await expect(stock.getByLabel(pack.rule, { exact: true })).toBeChecked();

            if (pack.invite) {
                await stock.getByRole("textbox", { name: /^ลิงก์เชิญ/ }).fill(sample);
            } else {
                await stock.getByLabel(/อีเมลบัญชี/).fill(`stock-${id}-${index}@e2e.local`);
                await stock.getByLabel(/รหัสผ่าน/).fill(sample);
            }
            if (pack.slot) await stock.getByRole("checkbox", { name: "4", exact: true }).check();
            const form = stock.getByRole("region", { name: "ฟอร์มที่ 1" });
            await form.locator('input[type="date"]').fill("2030-01-31");
            if (pack.invite) await form.locator('input[type="datetime-local"]').fill("2030-01-31T20:00");
            await stock.getByRole("button", { name: "บันทึก 1 ชิ้น" }).click();
            await stock.getByRole("button", { name: "ยืนยันบันทึก" }).click();
            await expect(stock.getByRole("dialog", { name: "สรุปก่อนบันทึก" })).toBeHidden();
            await expect(stock.getByText("บันทึกแล้ว 1 ชิ้น (พร้อมขาย 1 · ข้อมูลไม่ครบ 0)")).toBeVisible();

            await page.goto(`/products/${slug}`);
            await expect(page.getByText(pack.rule, { exact: true })).toBeVisible();
            if (pack.invite) await page.getByLabel(/Gmail ที่จะรับสิทธิ์/).fill(customerEmail);
            await page.getByRole("checkbox", { name: "ยอมรับเงื่อนไข" }).check();
            await page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" }).click();
            await expect(page).toHaveURL(/\/account\/orders\//);
            await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
            await expect(page.getByText(sample, { exact: true })).toBeVisible();
            await expect(page.getByRole("button", { name: /คัดลอกช่องนี้/ }).first()).toBeVisible();
            if (pack.invite && extraRule) {
                await expect(page.getByText("รับคำเชิญภายใน", { exact: true })).toBeVisible();
                expect(await api<string[]>(request, admin, "GET", `/admin/premium/rules/${extraRule.id}/usage`)).toEqual([expect.stringContaining(variantName)]);
                const removed = await request.delete(`http://localhost:${FLOW.api}/api/v1/admin/r/rule_sets/${extraRule.id}`, {
                    headers: { Authorization: `Bearer ${admin}` },
                });
                expect(removed.ok()).toBeTruthy();
                await page.reload();
                await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
                await page.getByText("วิธีใช้งานและกฎ", { exact: true }).click();
                await expect(page.getByText(extraRuleTitle, { exact: true })).toBeVisible();
            }
        }
    } finally {
        await adminContext.close();
    }
});
