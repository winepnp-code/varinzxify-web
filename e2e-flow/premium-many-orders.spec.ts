import { randomUUID } from "node:crypto";

import { expect, type APIRequestContext, test } from "@playwright/test";

import { FLOW } from "../playwright.flow.config";
import { adminToken, api, hideAnnouncement, loginUi, signUp } from "./helpers";

/**
 * ลูกค้าสั่งแอปพรีเมียมหลายออเดอร์ (premium-buy.tsx → API POST /premium/buy → «สินค้าของฉัน»)
 *   1) คนเดียวซื้อติดกันหลายออเดอร์ กดปุ่มรัว = ออเดอร์เดียว แล้วคัดลอกทุกออเดอร์รวดเดียว
 *   2) หลายคนซื้อพร้อมกันจนของหมด: ไม่ได้จอซ้ำ คนไม่ได้ของไม่เสียเงิน
 * บัญชีในไฟล์นี้เป็นข้อมูลสมมุติทั้งหมด
 */
test.use({ actionTimeout: 15_000, permissions: ["clipboard-read", "clipboard-write"], deviceScaleFactor: 2 });

const PRICE = 4300;

/** สินค้า Netflix ทดสอบ + สต๊อก 1 บัญชีต่อฟอร์ม ตามจอที่ให้ */
async function stocked(request: APIRequestContext, admin: string, slots: number[][], expires = "2030-01-25") {
    const id = randomUUID().slice(0, 8);
    const slug = `many-${id}`;
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    await api(request, admin, "POST", "/admin/products", {
        category_id: category!.id,
        slug,
        name: `Netflix จอนอก (TV) ${id}`,
        status: "active",
        variants: [
            {
                code: "tv",
                name: "30 วัน",
                delivery_mode: "inventory",
                sale_type: "instant",
                duration_days: 30,
                sale_price_satang: PRICE,
            },
        ],
    });
    const { variants } = await api<{ variants: { id: string }[] }>(request, admin, "GET", `/products/${slug}`);
    const variant = variants[0]!.id;
    const templates = await api<{ id: string; name: string }[]>(request, admin, "GET", "/admin/premium/templates");
    const template = templates.find((t) => t.name === "Netflix จอนอก / ธรรมดา 30 วัน")!.id;
    await api(request, admin, "POST", "/admin/premium/stock", {
        variant_id: variant,
        form_template_id: template,
        receipt: { client_key: `receipt-${id}` },
        forms: slots.map((s, n) => ({
            client_key: `form-${id}-${n}`,
            values: {
                account_email: `tv${n + 1}-${id}@example.test`,
                password: `demo-${n + 1}`,
                expires_at: expires,
            },
            slots: s,
            note: "1 จอ = 1 เครื่อง\nห้ามเข้าจอผู้อื่น",
        })),
    });
    return { id, slug, variant };
}

async function buyer(request: APIRequestContext, admin: string, name: string, satang: number) {
    const email = `${name}@e2e.local`;
    const user = await signUp(request, email, "buyer-pass-1234", name.replaceAll("-", "_").slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${user.id}/balance`, {
        set_satang: satang,
        expected_satang: 0,
        credit: true,
    });
    return { ...user, email };
}
const balance = async (request: APIRequestContext, token: string) =>
    (await api<{ balance_satang: number }>(request, token, "GET", "/wallet")).balance_satang;
const buy = (request: APIRequestContext, token: string, variant: string, key: string) =>
    request.post(`http://localhost:${FLOW.api}/api/v1/premium/buy`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { variant_id: variant, quantity: 1, inputs: {}, idempotency_key: key },
    });
/** "อีเมล จอ" ของทุกชิ้นในข้อความ ใช้หาจอซ้ำ */
const screens = (text: string) =>
    [...text.matchAll(/^Email : (\S+)\n.*\nscreen \/ at : (\d+)/gm)].map((m) => `${m[1]} ${m[2]}`);

test("ลูกค้าคนเดียวซื้อหลายออเดอร์ติดกัน", async ({ page, request }, info) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const p = await stocked(request, admin, [
        [1, 2, 3],
        [1, 2, 3],
    ]);
    const me = await buyer(request, admin, `many-${p.id}`, PRICE * 10);
    await hideAnnouncement(page, request, admin);
    await loginUi(page, me.email, "buyer-pass-1234");
    for (let n = 0; n < 4; n++) {
        await page.goto(`/products/${p.slug}`);
        const button = page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" });
        // ออเดอร์แรกกดรัว 3 ครั้ง ต้องได้ออเดอร์เดียว
        if (n === 0) await button.evaluate((b: HTMLButtonElement) => [1, 2, 3].forEach(() => b.click()));
        else await button.click();
        await expect(page).toHaveURL(/\/account\/orders\//);
    }
    expect(await balance(request, me.token)).toBe(PRICE * 6);

    await page.goto("/account/packages");
    await expect(page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" })).toHaveCount(4);
    await expect(page.getByText("ซื้อสำเร็จ รับข้อมูลได้ทันที")).toBeHidden();
    await page.screenshot({ path: info.outputPath("list-desktop.png"), fullPage: true });
    await page.getByRole("button", { name: "คัดลอกหลายรายการ" }).click();
    const sheet = page.getByRole("dialog", { name: "คัดลอกหลายรายการ" });
    await sheet.getByRole("checkbox", { name: "เลือกทั้งหมด (4 คำสั่งซื้อ)" }).check();
    await page.waitForTimeout(600); // รอแผงเลื่อนเข้าเสร็จก่อนถ่ายภาพ
    await page.screenshot({ path: info.outputPath("pick-desktop.png") });
    await sheet.getByRole("button", { name: "คัดลอก (4)" }).click();
    await expect(page.getByText("คัดลอก 4 ชิ้น จาก 4 คำสั่งซื้อแล้ว")).toBeVisible();
    const text = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
    expect(text.match(/^คำสั่งซื้อ /gm)).toHaveLength(4);
    expect(screens(text)).toHaveLength(4);
    // ทุกออเดอร์มีกฎของตัวเอง
    const perOrder = text.split("────────────");
    expect(perOrder).toHaveLength(4);
    for (const one of perOrder) expect(one.split("ห้ามเข้าจอผู้อื่น")).toHaveLength(2);
    expect(new Set(screens(text)).size).toBe(4);
    await sheet.getByRole("button", { name: "ดูข้อความ" }).click();
    await expect(page.getByText("รวม 4 ชิ้น จาก 4 คำสั่งซื้อ")).toBeVisible();
    await expect(page.getByText("คัดลอก 4 ชิ้น จาก 4 คำสั่งซื้อแล้ว")).toBeHidden();
    await page.screenshot({ path: info.outputPath("text-desktop.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page
        .getByLabel("ข้อความที่จะคัดลอก", { exact: true })
        .last()
        .evaluate((el) => el.scrollIntoView({ block: "end" }));
    await page.screenshot({ path: info.outputPath("text-mobile.png") });
});

test("ลูกค้าหลายคนซื้อพร้อมกันจนของหมด", async ({ page, request }, info) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const p = await stocked(request, admin, [
        [1, 2, 3],
        [1, 2],
    ]);
    const buyers = [];
    for (let n = 0; n < 8; n++) buyers.push(await buyer(request, admin, `b${n}-${p.id}`, PRICE * 2));

    // 8 คนกดพร้อมกัน มีของ 5 จอ
    const res = await Promise.all(buyers.map((b) => buy(request, b.token, p.variant, `many-${p.id}-first`)));
    expect(res.map((r) => r.status()).filter((s) => s === 409)).toHaveLength(3);
    const got: string[] = [];
    for (const [n, r] of res.entries()) {
        const body = await r.json();
        expect(await balance(request, buyers[n]!.token)).toBe(r.ok() ? PRICE : PRICE * 2);
        if (!r.ok()) {
            expect(body.error.code).toBe("out_of_stock");
            continue;
        }
        const d = await api<{ items: { units: { fields: { kind: string; value: string }[] }[] }[] }>(
            request,
            buyers[n]!.token,
            "GET",
            `/premium/orders/${body.data.order_id}/delivery`,
        );
        const [unit, ...rest] = d.items.flatMap((i) => i.units);
        expect(rest).toHaveLength(0);
        got.push(["email", "slot"].map((k) => unit!.fields.find((f) => f.kind === k)!.value).join(" "));
    }
    expect(got).toHaveLength(5);
    expect(new Set(got).size).toBe(5);

    // คนที่ไม่ได้ของเปิดหน้าสินค้า: ซื้อไม่ได้แล้ว
    const missed = buyers[res.findIndex((r) => !r.ok())]!;
    await hideAnnouncement(page, request, admin);
    await loginUi(page, missed.email, "buyer-pass-1234");
    await page.goto(`/products/${p.slug}`);
    await expect(page.getByRole("radio", { name: /สินค้าหมด/ })).toBeDisabled();
    await page.screenshot({ path: info.outputPath("soldout-desktop.png") });
});

test("2 คนกดซื้อชิ้นสุดท้ายพร้อมกันบนหน้าจอ: คนพลาดเห็นว่าของหมด ไม่เสียเงิน", async ({ page, browser, request }, info) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const p = await stocked(request, admin, [[1]]);
    await hideAnnouncement(page, request, admin);
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "th-TH" });
    const screensOpen = [page, await phone.newPage()];
    const buyers = [];
    for (const [n, one] of screensOpen.entries()) {
        const b = await buyer(request, admin, `last${n}-${p.id}`, PRICE * 2);
        buyers.push(b);
        await loginUi(one, b.email, "buyer-pass-1234");
        await one.goto(`/products/${p.slug}`);
        await expect(one.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" })).toBeEnabled();
    }
    await Promise.all(screensOpen.map((one) => one.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" }).click()));

    const won = (i: number) => screensOpen[i]!.waitForURL(/\/account\/orders\//).then(() => i);
    const winner = await Promise.any([won(0), won(1)]);
    const lost = screensOpen[1 - winner]!;
    await expect(lost.getByText("ขออภัย สินค้ารายการนี้หมดชั่วคราว").first()).toBeVisible();
    await lost.waitForTimeout(500); // รอแจ้งเตือนเลื่อนเข้าเสร็จก่อนถ่ายภาพ
    await lost.screenshot({ path: info.outputPath("lost.png") });
    expect(await balance(request, buyers[winner]!.token)).toBe(PRICE);
    expect(await balance(request, buyers[1 - winner]!.token)).toBe(PRICE * 2);
    await phone.close();
});

test("บัญชีเหลือวันไม่ครบ: ขายตามคิว ลูกค้าเห็นวันเต็ม เจ้าของเห็นในงานค้างแล้วกดจัดการแล้ว", async ({ page, request }, info) => {
    const admin = await adminToken(request);
    const soon = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
    const p = await stocked(request, admin, [[1]], soon);
    const me = await buyer(request, admin, `short-${p.id}`, PRICE);
    const res = await buy(request, me.token, p.variant, `short-${p.id}`);
    expect(res.ok()).toBe(true);
    const { order_id } = ((await res.json()) as { data: { order_id: string } }).data;
    const delivery = await api<{ items: { units: { account_expires_at: string }[] }[] }>(request, me.token, "GET", `/premium/orders/${order_id}/delivery`);
    const until = Date.parse(delivery.items[0]!.units[0]!.account_expires_at);
    expect(Math.round((until - Date.now()) / 86_400_000)).toBe(30);

    await page.setViewportSize({ width: 390, height: 844 });
    await hideAnnouncement(page, request, admin);
    await loginUi(page, FLOW.adminEmail, FLOW.adminPassword, "/admin/premium");
    await page.goto("/admin/premium");
    const row = page.getByRole("listitem").filter({ hasText: p.id }).filter({ hasText: "ลูกค้าต้องใช้ได้ถึง" });
    await expect(row).toContainText(/บัญชีเหลือ (9|10) วัน/);
    await row.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("short-sale.png") });
    await row.getByRole("button", { name: "จัดการแล้ว" }).click();
    await expect(row).toHaveCount(0);
});

test("เน็ตหลุดหลังกดซื้อ แล้วกดใหม่: ได้ออเดอร์เดิม หักเงินครั้งเดียว", async ({ page, request }) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const p = await stocked(request, admin, [[1, 2, 3]]);
    const me = await buyer(request, admin, `drop-${p.id}`, PRICE * 3);
    await hideAnnouncement(page, request, admin);
    await loginUi(page, me.email, "buyer-pass-1234");
    await page.goto(`/products/${p.slug}`);
    const button = page.getByRole("button", { name: "ซื้อทันทีด้วยยอดเงิน" });
    await expect(button).toBeEnabled();
    // คำสั่งซื้อถึงร้านและสำเร็จแล้ว แต่คำตอบหายระหว่างทาง
    await page.route(`**/products/${p.slug}`, async (route) => {
        if (route.request().method() !== "POST") return route.fallback();
        await route.fetch();
        await route.abort("connectionreset");
    });
    await button.click();
    await expect.poll(() => balance(request, me.token)).toBe(PRICE * 2);
    await page.unroute(`**/products/${p.slug}`);
    await expect(button).toBeEnabled();
    await button.click();
    await expect(page).toHaveURL(/\/account\/orders\//);
    expect(await balance(request, me.token)).toBe(PRICE * 2);
});
