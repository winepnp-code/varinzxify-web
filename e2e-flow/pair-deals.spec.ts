import { randomUUID } from "node:crypto";

import { expect, type APIRequestContext, test } from "@playwright/test";

import { adminToken, api, hideAnnouncement, loginUi, signUp } from "./helpers";
import { FLOW } from "../playwright.flow.config";

/**
 * ซื้อคู่ราคาพิเศษ: แอดมินกด + จับคู่ 2 แอปในหน้า /admin/pair-deals → ลูกค้าปลีกและตัวแทนเห็นราคาของตัวเองแล้วซื้อ
 *   ตรวจราคาที่หักจริง กำไรขั้นต่ำที่ระบบกันไว้ และหน้าจอมือถือไม่ล้น
 */
test.use({ actionTimeout: 15_000, deviceScaleFactor: 2 });

/** แอปพรีเมียมพร้อมส่ง 4 จอ มีต้นทุนและราคาตัวแทน (บาท) */
async function app(request: APIRequestContext, admin: string, o: { name: string; icon: string; price: number; agent: number; cost: number }) {
    const id = randomUUID().slice(0, 8);
    const slug = `pair-${id}`;
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    await api(request, admin, "POST", "/admin/products", {
        category_id: category!.id, slug, name: o.name, icon: `brand:${o.icon}`, status: "active",
        variants: [{
            code: "m1", name: "30 วัน", delivery_mode: "inventory", sale_type: "instant", duration_days: 30,
            sale_price_satang: o.price * 100, reseller_price_satang: o.agent * 100, cost_price_satang: o.cost * 100,
        }],
    });
    const { variants } = await api<{ variants: { id: string }[] }>(request, admin, "GET", `/products/${slug}`);
    const templates = await api<{ id: string; name: string }[]>(request, admin, "GET", "/admin/premium/templates");
    await api(request, admin, "POST", "/admin/premium/stock", {
        variant_id: variants[0]!.id,
        form_template_id: templates.find((t) => t.name === "Netflix จอนอก / ธรรมดา 30 วัน")!.id,
        receipt: { client_key: `receipt-${id}` },
        forms: [{
            client_key: `form-${id}`, slots: [1, 2, 3, 4], note: "1 จอ = 1 เครื่อง",
            values: { account_email: `${id}@example.test`, password: "demo-1", expires_at: "2030-01-25" },
        }],
    });
    return { slug, name: o.name };
}

test("แอดมินจับคู่ 2 แอป แล้วลูกค้าปลีกกับตัวแทนซื้อได้ราคาของตัวเอง", async ({ page, browser, request }, info) => {
    test.setTimeout(240_000);
    const shot = (name: string) => info.outputPath(`${name}.png`);
    const admin = await adminToken(request);
    const iq = await app(request, admin, { name: "iQIYI GOLD", icon: "iqiyi", price: 120, agent: 100, cost: 70 });
    const viu = await app(request, admin, { name: "VIU Premium", icon: "viu", price: 59, agent: 45, cost: 25 });
    await hideAnnouncement(page, request, admin);

    // ---- แอดมินกด + จับคู่ ----
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword);
    await page.goto("/admin/pair-deals");
    await page.getByRole("button", { name: "จับคู่แอป" }).click();
    const form = page.getByRole("dialog", { name: "จับคู่แอป" });
    await form.getByLabel("ค้นหาแอป").fill("iqiyi");
    await page.waitForTimeout(500);
    await page.screenshot({ path: shot("admin-pick") });
    await form.getByRole("button", { name: /iQIYI GOLD 30 วัน/ }).click();
    await form.getByLabel("ค้นหาแอป").fill("");
    await expect(form.getByRole("listitem").filter({ hasText: "iQIYI GOLD" })).toHaveCount(0); // เลือกซ้ำไม่ได้
    await form.getByRole("button", { name: /VIU Premium 30 วัน/ }).click();
    await form.getByLabel("ลดให้ลูกค้าปลีก (บาท)").fill("20");
    // ตัวแทน: ขาย 145 ทุน 95 กันกำไร 5 → ลดได้ไม่เกิน 45 แม้ตั้ง 60
    await form.getByLabel("ลดให้ตัวแทน (บาท)").fill("60");
    await expect(form.getByText(/แต่กำไรไม่พอ ระบบลดให้แค่/)).toBeVisible();
    await page.screenshot({ path: shot("admin-warn") });
    await form.getByRole("button", { name: "บันทึก" }).click();
    const warn = page.getByRole("alertdialog").or(page.getByRole("dialog", { name: "ส่วนลดมากกว่ากำไรที่มี" })).first();
    await warn.getByRole("button", { name: "ยกเลิก" }).click();
    await form.getByLabel("ลดให้ตัวแทน (บาท)").fill("15");
    await form.getByLabel("ชื่อโปร (ไม่บังคับ)").fill("โปรดูโอ้สายซีรีส์");
    await page.waitForTimeout(700); // รอกล่องยืนยันปิดเสร็จก่อนถ่ายภาพ
    await page.screenshot({ path: shot("admin-form") });
    await form.getByRole("button", { name: "บันทึก" }).click();
    await expect(form).toBeHidden();
    await expect(page.getByText("กำลังขาย", { exact: true })).toBeVisible();

    // ---- ลูกค้าปลีก (179 - 20 = 159) และตัวแทน (145 - 15 = 130) ----
    for (const who of [
        { key: "retail", price: 159, reseller: false, width: 1280 },
        { key: "agent", price: 130, reseller: true, width: 390 },
    ]) {
        const email = `pair-${who.key}-${randomUUID().slice(0, 6)}@e2e.local`;
        const user = await signUp(request, email, "buyer-pass-1234", `pair_${who.key}_${randomUUID().slice(0, 4)}`);
        await api(request, admin, "POST", `/admin/customers/${user.id}/balance`, { set_satang: 50_000, expected_satang: 0, credit: true });
        if (who.reseller) await api(request, admin, "POST", `/admin/customers/${user.id}/reseller`, { reseller: true });
        const context = await browser.newContext({ viewport: { width: who.width, height: 900 }, deviceScaleFactor: 2, locale: "th-TH", baseURL: `http://localhost:${FLOW.web}` });
        const p = await context.newPage();
        await loginUi(p, email, "buyer-pass-1234");
        for (const [name, path] of [["home", "/"], ["product", `/products/${viu.slug}`], ["promotions", "/promotions"]] as const) {
            await p.goto(path);
            const section = p.locator("#pairs");
            await expect(section).toContainText(`฿${who.price}`);
            await section.scrollIntoViewIfNeeded();
            await p.waitForTimeout(700);
            await p.screenshot({ path: shot(`${who.key}-${name}`) });
            expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        }
        await p.getByRole("button", { name: /^ซื้อคู่ / }).click();
        const dialog = p.getByRole("dialog", { name: "ซื้อคู่ถูกกว่า" });
        const rules = dialog.getByRole("checkbox", { name: "ยอมรับเงื่อนไข" });
        const pay = dialog.getByRole("button", { name: /ซื้อทั้งคู่ด้วยยอดเงิน/ });
        await expect(pay).toBeEnabled();
        if (await rules.count()) await rules.check();
        await p.waitForTimeout(500);
        await p.screenshot({ path: shot(`${who.key}-dialog`) });
        // กดรัว = ออเดอร์เดียว
        await pay.evaluate((b: HTMLButtonElement) => [1, 2, 3].forEach(() => b.click()));
        await expect(p).toHaveURL(/\/account\/orders\//);
        await expect(p.getByText(iq.name).first()).toBeVisible();
        await expect(p.getByText(viu.name).first()).toBeVisible();
        await p.waitForTimeout(1500);
        await p.screenshot({ path: shot(`${who.key}-order`), fullPage: true });
        const wallet = await api<{ balance_satang: number }>(request, user.token, "GET", "/wallet");
        expect(wallet.balance_satang).toBe(50_000 - who.price * 100);
        await context.close();
    }

    // ---- หลังบ้านเห็นยอดขายและกำไร (159-95) + (130-95) = 99 แล้วปิดโปร ----
    await page.goto("/admin/pair-deals");
    await expect(page.getByText(/ขายแล้ว 2 คำสั่งซื้อ/)).toContainText("กำไร ฿99");
    await page.screenshot({ path: shot("admin-list") });
    await page.getByRole("button", { name: "ปิดโปร" }).click();
    await expect(page.getByText("ปิดอยู่", { exact: true })).toBeVisible();
    await page.goto("/promotions");
    await expect(page.locator("#pairs")).toHaveCount(0);
});
