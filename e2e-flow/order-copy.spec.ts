import { expect, test } from "@playwright/test";

import { adminToken, api, createStockedProduct, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

/**
 * คัดลอกข้อมูลที่ซื้อ (components/features/account/order-copy.tsx + premium-delivery.tsx)
 *   1) กล่อง «ข้อมูลการสั่งซื้อ» คัดลอกทั้งหมดพร้อมกฎ  2) คัดลอกทั้งคำสั่งซื้อจากประวัติ
 *   3) เลือกหลายคำสั่งซื้อแล้วคัดลอกครั้งเดียว  4) คนอื่นดึงข้อมูลของเราไม่ได้
 */
test.use({ actionTimeout: 15_000, permissions: ["clipboard-read", "clipboard-write"] });

test("คัดลอกข้อมูลสั่งซื้อทีละคำสั่งซื้อและหลายคำสั่งซื้อพร้อมกฎการใช้งาน", async ({ page, request }, info) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const id = uniq();
    const [category] = await api<{ id: string }[]>(request, admin, "GET", "/categories");
    const slug = `copy-${id}`;
    const { id: productId } = await api<{ id: string }>(request, admin, "POST", "/admin/products", {
        category_id: category!.id,
        slug,
        name: "Netflix ทดสอบคัดลอก",
        status: "active",
        variants: [
            {
                code: "tv",
                name: "จอนอก 30 วัน",
                delivery_mode: "inventory",
                sale_type: "instant",
                duration_days: 30,
                sale_price_satang: 4300,
            },
        ],
    });
    expect(productId).toBeTruthy();
    const variant = (await api<{ variants: { id: string }[] }>(request, admin, "GET", `/products/${slug}`)).variants[0]!
        .id;
    const templates = await api<
        { id: string; name: string; fields: { key: string; kind: string; audience: string }[] }[]
    >(request, admin, "GET", "/admin/premium/templates");
    const template = templates.find((t) => t.name === "Netflix จอนอก / ธรรมดา 30 วัน")!;
    const keyOf = (kind: string) => template.fields.find((f) => f.kind === kind && f.audience === "stock")!.key;
    const rule = "1 จอ = 1 เครื่อง\nห้ามเปลี่ยนรหัสผ่าน";
    await api(request, admin, "PUT", `/admin/premium/variants/${variant}/setup`, {
        form_template_id: template.id,
        claim_days: 7,
    });
    await api(request, admin, "POST", "/admin/premium/stock", {
        variant_id: variant,
        form_template_id: template.id,
        receipt: { client_key: `receipt-${id}` },
        forms: [
            {
                client_key: `form-${id}-1`,
                values: {
                    [keyOf("email")]: `demo-${id}@example.test`,
                    [keyOf("password")]: `Demo-${id}`,
                    [keyOf("expires_at")]: "2030-01-31",
                },
                slots: [1, 2, 3],
                note: rule,
            },
        ],
    });

    const customer = await signUp(request, `copy-${id}@e2e.local`, "buyer-pass-1234", `c_${id}`.slice(0, 20));
    await api(request, admin, "POST", `/admin/customers/${customer.id}/balance`, {
        set_satang: 50_000,
        expected_satang: 0,
        credit: true,
    });
    const buy = (quantity: number, n: number) =>
        api<{ order_id: string }>(request, customer.token, "POST", "/premium/buy", {
            variant_id: variant,
            quantity,
            inputs: {},
            idempotency_key: `copy-key-${id}-${n}`,
        });
    const first = await buy(2, 1);
    await buy(1, 2);

    // ซื้อ 2 อย่างพร้อมกันผ่านตะกร้า
    const a = await createStockedProduct(request, admin);
    const b = await createStockedProduct(request, admin);
    await hideAnnouncement(page, request, admin);
    await loginUi(page, `copy-${id}@e2e.local`, "buyer-pass-1234");
    for (const p of [a, b]) {
        await page.goto(`/products/${p.slug}`);
        await page.getByRole("radio", { name: new RegExp(p.variant) }).check();
        await page.getByRole("button", { name: "ใส่ตะกร้า" }).click();
        await expect(page.getByText("ใส่ตะกร้าแล้ว")).toBeVisible();
    }
    await page.goto("/checkout");
    await page.getByText("ยอดเงินในกระเป๋า").click();
    await page.getByRole("checkbox").last().check();
    await page.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await expect(page).not.toHaveURL(/\/checkout/);

    const clip = async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
    const count = (text: string, part: string) => text.split(part).length - 1;
    const mobile = async (name: string) => {
        await page.setViewportSize({ width: 390, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(
            0,
        );
        await page.screenshot({ path: info.outputPath(`${name}-mobile.png`) });
        await page.setViewportSize({ width: 1280, height: 860 });
    };
    await page.setViewportSize({ width: 1280, height: 860 });

    // 1) กล่องข้อมูลการสั่งซื้อ: 2 ชิ้น + กฎ 1 ครั้ง (กฎเดียวกันไม่พิมพ์ซ้ำ)
    await page.goto(`/account/orders/${first.order_id}`);
    await page.getByRole("button", { name: "ดูข้อมูลการใช้งาน" }).click();
    const box = page.getByRole("dialog", { name: "ข้อมูลการสั่งซื้อ" });
    await expect(box.getByLabel("ข้อความที่จะคัดลอก")).toContainText(`demo-${id}@example.test`);
    await page.waitForTimeout(600); // รอกล่องเปิดเสร็จก่อนถ่ายภาพ
    await page.screenshot({ path: info.outputPath("detail-desktop.png") });
    await mobile("detail");
    await box.getByRole("button", { name: "คัดลอกทั้งหมด (2 ชิ้น)" }).click();
    await expect(page.getByText("คัดลอก 2 ชิ้นแล้ว")).toBeVisible();
    let text = await clip();
    expect(count(text, `Demo-${id}`)).toBe(2);
    expect(count(text, rule)).toBe(1);
    // ไม่รวมกฎ / เลือกบางชิ้น
    await box.getByRole("checkbox", { name: "รวมกฎการใช้งาน" }).uncheck();
    await box.getByText("ดูแยกทีละชิ้น").click();
    await box.getByRole("checkbox", { name: /^ชิ้นที่ 1/ }).check();
    await box.getByRole("button", { name: "คัดลอกที่เลือก (1 ชิ้น)" }).click();
    await expect(page.getByText("คัดลอก 1 ชิ้นแล้ว")).toBeVisible();
    text = await clip();
    expect(count(text, `Demo-${id}`)).toBe(1);
    expect(text).not.toContain("ห้ามเปลี่ยนรหัสผ่าน");

    // แจ้งเคลมจากในกล่อง → ชิ้นที่แจ้งเคลมไม่อยู่ในข้อความคัดลอกอีก
    await box.getByRole("button", { name: "ใช้งานไม่ได้? แจ้งเคลม" }).last().click();
    const claim = page.getByRole("dialog", { name: /^แจ้งเคลมชิ้นที่ 2/ });
    await claim.getByLabel("อาการที่พบ").fill("เข้าสู่ระบบไม่ได้");
    await claim.getByRole("button", { name: "ส่งแจ้งเคลม" }).click();
    await expect(box.getByText("แจ้งเคลมแล้ว · รอทีมงานตรวจสอบ")).toBeVisible();
    await box.getByRole("button", { name: "คัดลอกทั้งหมด", exact: true }).click();
    await expect.poll(async () => count(await clip(), `Demo-${id}`)).toBe(1);

    // 2) ประวัติคำสั่งซื้อ: กดครั้งเดียวได้ทั้ง 2 อย่างที่ซื้อพร้อมกัน
    await page.goto("/account/orders");
    const cartOrder = page.getByRole("listitem").filter({ hasText: a.name }).filter({ hasText: b.name });
    await page.screenshot({ path: info.outputPath("history-desktop.png") });
    await mobile("history");
    await cartOrder.getByRole("button", { name: "คัดลอกทั้งคำสั่งซื้อ" }).click();
    await expect(page.getByText("คัดลอกทั้งคำสั่งซื้อแล้ว 2 ชิ้น")).toBeVisible();
    text = await clip();
    expect(text).toContain(a.name);
    expect(text).toContain(b.name);
    expect(count(text, "E2E-CODE-")).toBe(2);

    // 3) เลือกหลายคำสั่งซื้อ
    await page.getByRole("button", { name: "คัดลอกหลายรายการ" }).click();
    const sheet = page.getByRole("dialog", { name: "คัดลอกหลายรายการ" });
    await expect(sheet.getByRole("button", { name: "คัดลอก (0)" })).toBeDisabled();
    await sheet.getByRole("checkbox", { name: "เลือกทั้งหมด (3 คำสั่งซื้อ)" }).check();
    // เอา 1 ใน 2 อย่างที่ซื้อพร้อมกันออก
    await sheet.getByRole("checkbox", { name: new RegExp(`^เลือก ${b.name}`) }).uncheck();
    await expect(page.getByText("คัดลอกทั้งคำสั่งซื้อแล้ว 2 ชิ้น")).toBeHidden();
    await page.waitForTimeout(600); // รอแผงเลื่อนเข้าเสร็จก่อนถ่ายภาพ
    await page.screenshot({ path: info.outputPath("bulk-pick-desktop.png") });
    await mobile("bulk-pick");
    await sheet.getByRole("button", { name: "คัดลอก (3)" }).click();
    await expect(page.getByText("คัดลอก 3 ชิ้น จาก 3 คำสั่งซื้อแล้ว")).toBeVisible();
    text = await clip();
    expect(count(text, `Demo-${id}`)).toBe(2); // ไม่รวมชิ้นที่แจ้งเคลม
    expect(count(text, rule)).toBe(1); // กฎเดียวกันขึ้นครั้งเดียวท้ายข้อความ
    // สินค้าในตะกร้าไม่มีกฎ → บอกว่ากฎเป็นของ 2 คำสั่งซื้อไหน
    expect(text.split("กฎนี้ใช้กับคำสั่งซื้อ\n")[1]).toMatch(/^• \S+\n• \S+\n\n🍉/);
    expect(text).toContain(a.name);
    expect(text).not.toContain(b.name);
    await sheet.getByRole("button", { name: "ดูข้อความ" }).click();
    const summary = page.getByRole("dialog", { name: "ข้อความที่จะคัดลอก" });
    await expect(summary.getByText("รวม 3 ชิ้น จาก 3 คำสั่งซื้อ")).toBeVisible();
    await expect(page.getByText("คัดลอก 3 ชิ้น จาก 3 คำสั่งซื้อแล้ว")).toBeHidden();
    await page.screenshot({ path: info.outputPath("bulk-text-desktop.png") });
    await mobile("bulk-text");
    await summary.getByRole("button", { name: "คัดลอกทั้งหมด" }).click();
    expect(await clip()).toBe(text);

    // สินค้าของฉันมีปุ่มเดียวกัน
    await page.goto("/account/packages");
    await expect(page.getByRole("button", { name: "คัดลอกหลายรายการ" })).toBeVisible();

    // 4) ลูกค้าคนอื่นเปิดข้อมูลของคำสั่งซื้อนี้ไม่ได้
    const other = await signUp(request, `other-${id}@e2e.local`, "buyer-pass-1234", `o_${id}`.slice(0, 20));
    const denied = await request.get(
        `http://localhost:${process.env.VARINZXIFY_TEMPLATE_QA_API ?? 3201}/api/v1/premium/orders/${first.order_id}/delivery`,
        {
            headers: { Authorization: `Bearer ${other.token}` },
        },
    );
    expect(denied.status()).toBe(404);
});
