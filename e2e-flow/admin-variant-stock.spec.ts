import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, loginUi, signUp, uniq } from "./helpers";

/**
 * ปุ่ม «จัดการสต๊อกสินค้า» และ «ลบ» ของตัวเลือกสินค้า (product-editor.tsx → admin/products/[id]/stock)
 *   ลงบัญชี 2 ฟอร์ม × 10 จอ = 20 ชิ้น → ลูกค้าซื้อได้จอ 1 ของบัญชีแรก พร้อมกฎที่เลือก
 */
const NETFLIX = "Netflix จอนอก / ธรรมดา 30 วัน";
const LINK = "YouTube Premium เมลลูกค้า";

// หาปุ่มไม่เจอใน 15 วิ = ตกเลย ไม่ต้องรอจนหมดเวลาทั้งเทสต์
test.use({ actionTimeout: 15_000 });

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

    // ของเดิมที่ลงไว้ก่อนใช้ระบบรายจอ (ตัวเลือก «แบบลิงก์») ต้องไม่บังฟอร์ม
    const link = (await api<{ variants: { id: string; name: string }[] }>(request, admin, "GET", `/products/${slug}`))
        .variants.find((v) => v.name === "แบบลิงก์")!;
    await api(request, admin, "POST", "/admin/inventory", { variant_id: link.id, rows: [{ secret: `old-${id}` }] });

    // เข้าหน้าจัดการสต๊อก → ฟอร์มขึ้นครบทุกช่องทันที ไม่ต้องเลือกชนิดข้อมูล
    await back.getByRole("button", { name: "จัดการสต๊อกสินค้า จอหาร" }).click();
    await expect(back).toHaveURL(/\/stock\?variant=/);
    // ตารางเห็นตั้งแต่ยังไม่เลือกชนิดข้อมูลและยังไม่มีของ
    const table = back.getByRole("region", { name: "ตารางสต๊อก" });
    await expect(table.getByRole("columnheader", { name: "รหัสอ้างอิง" })).toBeVisible();
    await expect(table).toContainText("ยังไม่มีสต๊อกของตัวเลือกนี้");
    await shot("empty");
    await table.getByRole("link", { name: "เพิ่มสต๊อก" }).click();
    await expect(back).toHaveURL(/\/stock\/add\?variant=/);
    const first = back.getByRole("region", { name: "ฟอร์มที่ 1" });
    await expect(first.getByLabel("แบบฟอร์ม").locator("option:checked")).toHaveText(NETFLIX);
    await shot("first-form");
    await first.getByLabel(/อีเมล/).fill(`acc1-${id}@e2e.local`);
    await first.getByLabel(/รหัสผ่าน/).fill(`pass1-${id}`);
    await first.getByLabel(/PIN/).fill("1234");
    await first.locator('input[type="date"]').fill("2030-01-31");

    // ยังไม่เลือกจอ = ไม่ให้บันทึก
    await back.getByRole("button", { name: "บันทึก 0 ชิ้น" }).click();
    await expect(back.getByText(/เลือกจอ\/ที่ อย่างน้อย 1 ช่อง/)).toBeVisible();
    // «-» กับเลขใช้พร้อมกันไม่ได้
    await first.getByRole("checkbox", { name: "ไม่ระบุจอ" }).check();
    await first.getByRole("button", { name: "เลือกทั้งหมด" }).click();
    await expect(first.getByRole("checkbox", { name: "ไม่ระบุจอ" })).not.toBeChecked();
    await first.getByLabel("กฎการใช้งาน").selectOption({ label: rule.title });
    await expect(first.getByLabel("ข้อความกฎ")).toHaveValue(rule.body);

    // «+» คัดลอกทุกช่อง → แก้แค่อีเมลกับรหัสผ่าน
    await back.getByRole("button", { name: /เพิ่มบัญชี/ }).click();
    const second = back.getByRole("region", { name: "ฟอร์มที่ 2" });
    await expect(second.getByLabel(/รหัสผ่าน/)).toHaveValue(`pass1-${id}`);
    await expect(second.locator('input[type="date"]')).toHaveValue("2030-01-31");
    await second.getByLabel(/อีเมล/).fill(`acc2-${id}@e2e.local`);
    await second.getByLabel(/รหัสผ่าน/).fill(`pass2-${id}`);
    await shot("forms");
    await back.getByRole("button", { name: "บันทึก 20 ชิ้น" }).click();
    // ข้อมูลครบ = บันทึกเลย ไม่ต้องกดยืนยันอีกรอบ
    await expect(back).toHaveURL(/\/stock\?variant=.*new=1/);
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 20" })).toBeVisible();
    // ตารางขึ้นของที่เพิ่งลง 20 แถว เรียงฟอร์ม 1 เลข 1–10 แล้วฟอร์ม 2
    const rows = table.locator("tbody tr");
    await expect(rows).toHaveCount(10);
    await expect(table).toBeInViewport();
    await table.getByLabel("จำนวนต่อหน้า").selectOption("20");
    await expect(rows).toHaveCount(20);
    await expect(rows.first()).toContainText(`acc1-${id}@e2e.local`);
    await expect(rows.first()).toContainText(`pass1-${id}`);
    await expect(rows.nth(10)).toContainText(`acc2-${id}@e2e.local`);
    const ref = await rows.first().locator("code").innerText();
    expect(ref).toMatch(/^[0-9a-f]{10}$/);
    await table.getByLabel("จำนวนต่อหน้า").selectOption("10");
    await expect(rows).toHaveCount(10);
    await shot("saved");

    // รอบหน้าจำวันหมดอายุกับจอให้ แม้เปิดหน้าใหม่ · ไม่จำอีเมล รหัสผ่าน พิน
    await table.getByRole("link", { name: "เพิ่มสต๊อก" }).click();
    await expect(first).toBeVisible();
    await back.reload();
    await expect(first.locator('input[type="date"]')).toHaveValue("2030-01-31");
    await expect(first.getByRole("checkbox", { name: "10", exact: true })).toBeChecked();
    for (const label of [/อีเมล/, /รหัสผ่าน/, /PIN/]) await expect(first.getByLabel(label)).toHaveValue("");
    const kept = await back.evaluate(() => JSON.stringify({ ...localStorage }));
    for (const secret of [`pass2-${id}`, `acc2-${id}`]) expect(kept).not.toContain(secret);
    await back.getByRole("button", { name: "บันทึก 10 ชิ้น" }).click();
    await expect(back.getByText("ฟอร์มที่ 1: ยังไม่ได้กรอกข้อมูล")).toBeVisible();

    // แบบลิงก์: มีช่องลิงก์ ไม่มีรหัสผ่านและเลขจอ
    await back.getByRole("link", { name: "← กลับไปตารางสต๊อก" }).click();
    await back.getByRole("link", { name: /แบบลิงก์/ }).click();
    await expect(table).toContainText("สต๊อกสินค้า · แบบลิงก์");
    await table.getByRole("link", { name: "เพิ่มสต๊อก" }).click();
    await expect(first.getByText("ของเดิม 1 ชิ้นยังขายต่อ ไม่หาย")).toBeVisible();
    await expect(first.getByLabel(/รหัสผ่าน/)).toBeVisible();
    await first.getByLabel("แบบฟอร์ม").selectOption({ label: LINK });
    await expect(first.getByLabel(/^ลิงก์เชิญ/)).toBeVisible();
    await expect(first.getByLabel(/รหัสผ่าน/)).toHaveCount(0);
    await expect(first.getByRole("checkbox", { name: "1", exact: true })).toHaveCount(0);
    // บันทึกแล้วของเดิมขึ้นในตารางเดียวกับของใหม่
    await first.getByLabel(/^ลิงก์เชิญ/).fill(`https://example.test/${id}`);
    await first.locator('input[type="date"]').fill("2030-01-31");
    await back.getByRole("button", { name: "บันทึก 1 ชิ้น" }).click();
    await expect(back.getByRole("link", { name: "แบบลิงก์ · เหลือ 2" })).toBeVisible();
    await expect(table).toContainText(`old-${id}`);
    await table.getByRole("link", { name: "เพิ่มสต๊อก" }).click();

    // ลูกค้าซื้อ → ได้จอ 1 ของบัญชีแรก + กฎที่เลือก
    await loginUi(page, email, "buyer-pass-1234");
    await page.goto(`/products/${slug}`);
    await page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" }).click();
    await expect(page).toHaveURL(/\/account\/orders\//);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    await page.getByText("ดูแยกทีละชิ้น").click();
    await expect(page.getByText(`acc1-${id}@e2e.local`, { exact: true })).toBeVisible();
    await expect(page.getByText(`pass1-${id}`, { exact: true })).toBeVisible();
    await expect(page.getByText("1234", { exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "ชิ้นที่ 1 · จอ 1" })).toBeVisible();
    await expect(page.getByText(rule.body, { exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("buyer.png"), fullPage: true });

    // ชิ้นที่ลูกค้าได้ = แถวแรกของตาราง → ค้นด้วยรหัสอ้างอิงแล้วขึ้น «ขายแล้ว»
    await back.getByRole("link", { name: "← กลับไปตารางสต๊อก" }).click();
    await back.getByRole("link", { name: /^จอหาร/ }).click();
    await expect(table).toContainText("สต๊อกสินค้า · จอหาร");
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 19" })).toBeVisible();
    await table.getByLabel("ค้นหาสต๊อก").fill(ref);
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("ขายแล้ว");
    await expect(rows.getByRole("checkbox")).toHaveCount(0);
    await table.getByLabel("ค้นหาสต๊อก").fill("");
    await expect(rows).toHaveCount(10);

    // ซ่อน 1 ชิ้น แล้วแก้อีเมลของทั้งบัญชี
    await rows.first().getByRole("checkbox").check();
    await table.getByRole("button", { name: "ซ่อน", exact: true }).click();
    await expect(back.getByText("ซ่อน 1 ชิ้น")).toBeVisible();
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 18" })).toBeVisible();
    await rows.first().getByRole("button", { name: /แก้ข้อมูล/ }).click();
    const sheet = back.getByRole("dialog", { name: "แก้ข้อมูลบัญชีนี้" });
    await sheet.getByLabel(/อีเมล/).fill(`new1-${id}@e2e.local`);
    await sheet.getByRole("button", { name: "บันทึก", exact: true }).click();
    await expect(rows.first()).toContainText(`new1-${id}@e2e.local`);

    // บัญชีเดียวกันขายไปแล้ว 1 จอ → ลูกค้าเปิดประวัติเห็นอีเมลใหม่ทันที · แถวที่ขายแล้วแก้ได้แต่ลบ/ซ่อนไม่ได้
    await page.reload();
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    await page.getByText("ดูแยกทีละชิ้น").click();
    await expect(page.getByText(`new1-${id}@e2e.local`, { exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("buyer-updated.png"), fullPage: true });
    await table.getByLabel("ค้นหาสต๊อก").fill(ref);
    await expect(rows).toHaveCount(1);
    await expect(rows.getByRole("switch")).toHaveCount(0);
    await expect(rows.getByRole("button", { name: /^ลบ/ })).toHaveCount(0);
    await rows.getByRole("button", { name: /แก้ข้อมูล/ }).click();
    await expect(sheet.getByText(/ขายไปแล้ว 1 จอ/)).toBeVisible();
    await shot("edit-sold");
    await back.keyboard.press("Escape");
    await table.getByLabel("ค้นหาสต๊อก").fill("");
    await expect(rows).toHaveCount(10);

    // สวิตช์รายแถว: ซ่อน → เปิดขาย
    const reloaded = () => expect(rows.first().getByRole("switch")).toBeEnabled();
    await rows.first().getByRole("switch").click();
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 17" })).toBeVisible();
    await expect(table.getByRole("switch", { name: "พร้อมขาย", exact: true }).first()).toBeVisible();
    await shot("row-actions");
    await table.getByLabel("กรองสถานะ").selectOption("paused");
    await expect(rows).toHaveCount(2);
    await reloaded();
    await rows.first().getByRole("switch", { name: "ซ่อน (ไม่พร้อมขาย)" }).click();
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 18" })).toBeVisible();
    // ลบรายแถว
    await expect(rows).toHaveCount(1);
    await rows.first().getByRole("button", { name: /^ลบ/ }).click();
    await back.getByRole("button", { name: "ลบ", exact: true }).click();
    await expect(table).toContainText("ไม่พบสต๊อกตามที่ค้นหา");
    await table.getByLabel("กรองสถานะ").selectOption("");
    await expect(rows).toHaveCount(10);

    // ดึงออก 2 ชิ้น = ได้ไฟล์ และหายจากตาราง
    await table.getByRole("button", { name: "ดึงสต๊อกออก" }).click();
    await back.getByLabel(/จำนวนชิ้น/).fill("2");
    const file = back.waitForEvent("download");
    await back.getByRole("button", { name: "ดึงออก 2 ชิ้น" }).click();
    const text = await readFile(await (await file).path(), "utf8");
    expect(text.match(/รหัสอ้างอิง: /g)).toHaveLength(2);
    expect(text).toContain(`pass1-${id}`);
    await expect(back.getByRole("link", { name: "จอหาร · เหลือ 16" })).toBeVisible();

    // ลบทั้งหมด ต้องพิมพ์ยืนยัน · เหลือเฉพาะชิ้นที่ขายแล้ว
    await table.getByRole("button", { name: "ลบสต๊อกทั้งหมด" }).click();
    const wipe = back.getByRole("dialog", { name: "ลบสต๊อกทั้งหมด 16 ชิ้น?" });
    await expect(wipe.getByRole("button", { name: "ลบ 16 ชิ้น" })).toBeDisabled();
    await wipe.getByLabel(/พิมพ์คำว่า/).fill("ลบทั้งหมด");
    await wipe.getByRole("button", { name: "ลบ 16 ชิ้น" }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("ขายแล้ว");
    await table.getByLabel("กรองสถานะ").selectOption("void");
    await expect(rows).toHaveCount(10);
    await expect(table.getByText("หน้า 1/2 · 19 รายการ")).toBeVisible();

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
