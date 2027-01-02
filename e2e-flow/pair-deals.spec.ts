import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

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
    return { slug, name: o.name, variant: variants[0]!.id };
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
        // ยอดเงินบนแถบเมนูเปลี่ยนทันที ไม่ต้องโหลดหน้าใหม่
        await expect(p.getByRole("link", { name: `กระเป๋าเงิน ยอดคงเหลือ ฿${500 - who.price}` })).toBeVisible();
        await expect(p.getByText(iq.name).first()).toBeVisible();
        await expect(p.getByText(viu.name).first()).toBeVisible();
        await p.waitForTimeout(1500);
        await p.screenshot({ path: shot(`${who.key}-order`), fullPage: true });
        // ข้อมูลที่ลูกค้าได้: กฎอยู่ใต้แอปของตัวเองทันที แม้ 2 แอปใช้กฎเดียวกัน
        await p.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
        const text = (await p.getByLabel("ข้อความที่จะคัดลอก").textContent())!;
        expect([...text.matchAll(/App :|กฎการใช้งาน/g)].map((m) => m[0])).toEqual(["App :", "กฎการใช้งาน", "App :", "กฎการใช้งาน"]);
        await p.waitForTimeout(600);
        await p.screenshot({ path: shot(`${who.key}-delivery`) });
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

/** ธนาคารจำลอง (FluxGate) ← fake-bank.mjs ส่งคำขอของ API มาที่นี่ · pay() = ลูกค้าโอนครบ */
async function fakeBank() {
    const bills = new Map<string, Record<string, unknown>>();
    const server = createServer(async (req, res) => {
        const send = (status: number, body: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
        if (req.url === "/api/v1/me") return send(200, { ok: true });
        if (req.method === "POST" && req.url === "/api/v1/bills") {
            let raw = "";
            for await (const part of req) raw += part;
            const { amount } = JSON.parse(raw) as { amount: number };
            const code = `PP-E2E${String(bills.size).padStart(4, "0")}`;
            const bill = {
                id: `b${bills.size}`, code, reference: req.headers["idempotency-key"], amount, payableAmount: Math.round(amount * 100 + 37) / 100,
                promptpayPayload: "00020101021229370016A000000677010111", status: "PENDING", paidAt: null,
                expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
            };
            bills.set(code, bill);
            return send(201, bill);
        }
        const bill = bills.get(req.url?.split("/").at(-1) ?? "");
        return bill ? send(200, bill) : send(404, { errorCode: "not_found" });
    });
    await new Promise<void>((ready) => server.listen(3203, "127.0.0.1", ready));
    return {
        pay: () => Object.assign([...bills.values()].at(-1)!, { status: "PAID", paidAt: new Date().toISOString() }),
        close: () => server.close(),
    };
}

test("สแกนพร้อมเพย์ซื้อคู่: ยกเลิกแล้วของกลับครบ จ่ายแล้วได้ทั้ง 2 แอป", async ({ page, request }, info) => {
    test.setTimeout(150_000);
    const bank = await fakeBank();
    const admin = await adminToken(request);
    const before = await api<Record<string, unknown>>(request, admin, "GET", "/admin/settings/payment_info");
    let deal = "";
    try {
        const a = await app(request, admin, { name: "iQIYI GOLD", icon: "iqiyi", price: 120, agent: 100, cost: 70 });
        const b = await app(request, admin, { name: "VIU Premium", icon: "viu", price: 59, agent: 45, cost: 25 });
        deal = (await api<{ id: string }>(request, admin, "POST", "/admin/pair-deals", {
            name: "โปรดูโอ้", variant_a: a.variant, variant_b: b.variant, retail_off_satang: 2000, agent_off_satang: 1500,
            min_profit_satang: 500, active: true, ends_at: null,
        })).id;
        await api(request, admin, "PUT", "/admin/robux/connection", { api_key: "fg_live_testkey123456" });
        await api(request, admin, "PUT", "/admin/settings/payment_info", {
            ...before, promptpay: true, wallet_credit: { ...(before.wallet_credit as object), qr_provider: "fluxgate", receiver_name: "ร้านทดสอบ" },
        });
        await hideAnnouncement(page, request, admin);
        const email = `pair-scan-${randomUUID().slice(0, 6)}@e2e.local`;
        const user = await signUp(request, email, "buyer-pass-1234", `pair_scan_${randomUUID().slice(0, 4)}`);
        const left = async () => (await api<{ id: string; available: number }[]>(request, user.token, "GET", "/pair-deals")).find((d) => d.id === deal)?.available;
        await loginUi(page, email, "buyer-pass-1234");

        const scan = async () => {
            await page.goto(`/products/${a.slug}`);
            await page.getByRole("button", { name: /^ซื้อคู่ / }).click();
            const button = page.getByRole("dialog", { name: "ซื้อคู่ถูกกว่า" }).getByRole("button", { name: /สร้าง QR ชำระเงิน/ });
            await expect(button).toBeEnabled();
            await page.screenshot({ path: info.outputPath("scan-dialog.png") });
            await button.click();
            await expect(page).toHaveURL(/\/pay\//);
            await expect(page.getByText("฿159.37").first()).toBeVisible();
        };
        await scan();
        expect(await left()).toBe(3); // กันของไว้ทั้ง 2 แอป
        await page.screenshot({ path: info.outputPath("scan-qr.png") });
        await page.getByRole("button", { name: "ยกเลิกรายการ" }).click();
        await page.getByRole("button", { name: "ยกเลิกรายการ" }).last().click();
        await expect(page.getByText("ยกเลิกรายการแล้ว")).toBeVisible();
        expect(await left()).toBe(4); // ของกลับมาขายต่อครบ

        await scan();
        bank.pay();
        await expect(page).toHaveURL(/\/account\/orders\//, { timeout: 30_000 });
        for (const name of [a.name, b.name]) await expect(page.getByText(name).first()).toBeVisible();
        // เศษ 37 สตางค์ของ QR อยู่ในกระเป๋า และแถบเมนูแสดงทันที
        await expect(page.getByRole("link", { name: "กระเป๋าเงิน ยอดคงเหลือ ฿0.37" })).toBeVisible();
        expect(await left()).toBe(3);
        await page.screenshot({ path: info.outputPath("scan-order.png") });
    } finally {
        await api(request, admin, "PUT", "/admin/settings/payment_info", before);
        if (deal) await api(request, admin, "DELETE", `/admin/pair-deals/${deal}`);
        bank.close();
    }
});
