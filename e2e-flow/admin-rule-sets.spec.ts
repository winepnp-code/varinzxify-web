import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

/**
 * แท็บ «กฎการใช้งาน» (admin/premium/rule-editor.tsx) → เลือกตอนลงสต๊อก (rule-note.tsx)
 *   ตั้งกฎครั้งเดียว · รอบหน้าหน้าเว็บเลือกกฎเดิมให้พร้อมข้อความล่าสุด · ลูกค้าเห็นกฎที่เลือก
 */
test.use({ actionTimeout: 15_000 });

test("ตั้งชุดกฎแยก แล้วเลือกตอนลงสต๊อกโดยไม่ต้องพิมพ์ใหม่", async ({ browser, page, request }, info) => {
    test.setTimeout(120_000);
    const admin = await adminToken(request);
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const id = uniq();
    const slug = `rule-set-${id}`;
    const product = await api<{ id: string }>(request, admin, "POST", "/admin/products", {
        category_id: category!.id, slug, name: `Netflix ทดสอบ ${id}`, status: "active",
        variants: [{ code: "screen", name: "จอหาร", delivery_mode: "inventory", sale_type: "instant", duration_days: 30, sale_price_satang: 4300 }],
    });
    const email = `rule-${id}@e2e.local`;
    const customer = await signUp(request, email, "buyer-pass-1234", `r_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, { set_satang: 20000, expected_satang: 0, credit: true });

    const adminContext = await browser.newContext({ deviceScaleFactor: 2 });
    const back = await adminContext.newPage();
    const shot = async (name: string) => {
        for (const [size, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 844]] as const) {
            await back.setViewportSize({ width, height });
            expect(await back.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
            await back.screenshot({ path: info.outputPath(`${name}-${size}.png`) });
        }
        await back.setViewportSize({ width: 1440, height: 1000 });
    };

    // เพิ่มกฎใหม่จากแท็บ
    const title = `กฎ Netflix จอหาร ${id}`;
    const body = "1. ใช้ได้ 1 อุปกรณ์\n2. ห้ามเปลี่ยนรหัสผ่าน";
    await loginUi(back, FLOW.adminEmail, FLOW.adminPassword, "/admin/premium?tab=templates");
    await back.getByRole("link", { name: "กฎการใช้งาน", exact: true }).click();
    await back.getByRole("button", { name: "เพิ่มกฎใหม่" }).click();
    await expect(back.getByRole("button", { name: "บันทึกกฎ" })).toBeDisabled();
    await back.getByLabel(/^ชื่อกฎ/).fill(title);
    await back.getByLabel("ข้อความกฎ").fill(body);
    await shot("rule-form");
    await back.getByRole("button", { name: "บันทึกกฎ" }).click();
    const card = back.getByRole("listitem", { name: title, exact: true });
    await expect(card).toContainText("ห้ามเปลี่ยนรหัสผ่าน");
    await shot("rule-list");

    // ลงสต๊อก: เลือกชื่อกฎ → ข้อความขึ้นเอง
    const addUrl = `/admin/products/${product.id}/stock/add`;
    await back.goto(addUrl);
    const form = back.getByRole("region", { name: "ฟอร์มที่ 1" });
    const pick = form.getByRole("combobox", { name: "กฎการใช้งาน" });
    const text = form.getByLabel("ข้อความกฎ");
    await form.getByLabel(/อีเมล/).fill(`acc-${id}@e2e.local`);
    await form.getByLabel(/รหัสผ่าน/).fill(`pass-${id}`);
    await form.getByRole("checkbox", { name: "1", exact: true }).check();
    await form.locator('input[type="date"]').fill("2030-01-31");
    await pick.selectOption({ label: title });
    await expect(text).toHaveValue(body);
    await shot("stock-form");
    await back.getByRole("button", { name: "บันทึก 1 ชิ้น" }).click();
    await expect(back).toHaveURL(/new=1/);

    // แก้ข้อความกฎ → รอบหน้าเลือกกฎเดิมให้เองพร้อมข้อความล่าสุด
    const edited = `${body}\n3. ห้ามเพิ่มจอ`;
    await back.goto("/admin/premium?tab=rules");
    await card.getByRole("button", { name: "แก้ไข" }).click();
    await back.getByLabel("ข้อความกฎ").fill(edited);
    await back.getByRole("button", { name: "บันทึกกฎ" }).click();
    await expect(card).toContainText("ห้ามเพิ่มจอ");
    await back.goto(addUrl);
    await expect(text).toHaveValue(edited);
    await expect(pick.locator("option:checked")).toHaveText(title);

    // ลูกค้าซื้อของที่ลงไว้ก่อนแก้ → ได้ข้อความตอนลงสต๊อก
    await loginUi(page, email, "buyer-pass-1234");
    await page.goto(`/products/${slug}`);
    await page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" }).click();
    await expect(page).toHaveURL(/\/account\/orders\//);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    await expect(page.getByLabel("ข้อความที่จะคัดลอก")).toContainText("ห้ามเปลี่ยนรหัสผ่าน");
    await expect(page.getByText(/ห้ามเพิ่มจอ/)).toHaveCount(0);

    // ลบกฎ → หายจากรายการ และฟอร์มกลับไปใช้กฎของแพ็กเกจ
    await back.goto("/admin/premium?tab=rules");
    await card.getByRole("button", { name: "ลบ" }).click();
    await back.getByRole("dialog").or(back.getByRole("alertdialog")).getByRole("button", { name: "ลบ" }).click();
    await expect(card).toHaveCount(0);
    await back.goto(addUrl);
    await expect(form.locator('input[type="date"]')).toHaveValue("2030-01-31");
    await expect(text).toHaveValue("");
    await adminContext.close();
});
