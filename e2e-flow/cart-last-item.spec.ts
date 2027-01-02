import { expect, test } from "@playwright/test";

import { adminToken, api, createStockedProduct, hideAnnouncement, loginUi, signUp, uniq } from "./helpers";

/**
 * ของชิ้นสุดท้ายอยู่ในตะกร้า 2 คน (ใส่ตะกร้าไม่กันของ → ใครกดจ่ายก่อนได้ก่อน)
 *   คนพลาด: เห็นชื่อสินค้าที่หมด ไม่เสียเงิน → กดเอาออกครั้งเดียว แล้วซื้อรายการที่เหลือได้
 */
const PASSWORD = "E2ePass8";

test("2 คนจ่ายตะกร้าที่มีชิ้นสุดท้ายพร้อมกัน: คนพลาดรู้ว่าอะไรหมด เอาออกแล้วซื้อที่เหลือได้", async ({ page, browser, request }, info) => {
    test.setTimeout(150_000);
    const admin = await adminToken(request);
    const [last, other] = [await createStockedProduct(request, admin), await createStockedProduct(request, admin)];
    const idOf = async (slug: string) =>
        (await api<{ variants: { id: string }[] }>(request, admin, "GET", `/products/${slug}`)).variants[0]!.id;
    const [lastId, otherId] = [await idOf(last.slug), await idOf(other.slug)];
    const id = uniq();

    // ตัวช่วยใส่ของ 2 ชิ้น → ให้คนแรกซื้อไป 1 จึงเหลือชิ้นเดียว
    const member = async (name: string, lines: string[]) => {
        const email = `${name}-${id}@e2e.local`;
        const user = await signUp(request, email, PASSWORD, `${name}_${id}`.slice(0, 20));
        await api(request, admin, "POST", `/admin/customers/${user.id}/balance`, { set_satang: 20000, expected_satang: 0 });
        for (const variant_id of lines) await api(request, user.token, "POST", "/cart", { variant_id, quantity: 1 });
        return { email, token: user.token };
    };
    const balance = async (token: string) => (await api<{ balance_satang: number }>(request, token, "GET", "/wallet")).balance_satang;
    const first = await member("first", [lastId]);
    await api(request, first.token, "POST", "/orders", {
        email: first.email, payment_method: "wallet", accept_terms: true, idempotency_key: crypto.randomUUID(),
    });

    const buyers = [await member("c1", [lastId, otherId]), await member("c2", [lastId, otherId])];
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "th-TH" });
    const other2 = await phone.newPage();
    const pages = [page, other2];
    for (const [n, one] of pages.entries()) {
        await hideAnnouncement(one, request, admin);
        await loginUi(one, buyers[n]!.email, PASSWORD);
        await one.goto("/checkout");
        await one.getByRole("radio", { name: /ยอดเงินในกระเป๋า/ }).check();
        await one.getByRole("checkbox").last().check();
    }
    const pay = (one: typeof page) => one.getByRole("button", { name: "ยืนยันและชำระเงิน" }).click();
    await Promise.all(pages.map(pay));
    const won = (i: number) => pages[i]!.waitForURL(/\/payment\?order=/).then(() => i);
    const winner = await Promise.any([won(0), won(1)]);
    const lost = pages[1 - winner]!;

    await expect(lost.getByText(`ขออภัย ${last.name} · ${last.variant} หมดชั่วคราว`).first()).toBeVisible();
    await expect(lost).toHaveURL(/\/cart$/);
    await expect(lost.getByText("ขออภัย สินค้ารายการนี้หมดชั่วคราว")).toHaveCount(1);
    expect(await balance(buyers[1 - winner]!.token)).toBe(20000);
    await lost.setViewportSize({ width: 390, height: 844 });
    await lost.waitForTimeout(500);
    await lost.screenshot({ path: info.outputPath("cart-soldout.png") });

    await lost.getByRole("button", { name: "นำรายการที่หมดออก แล้วซื้อที่เหลือ" }).click();
    await expect(lost).toHaveURL(/\/checkout/);
    await lost.getByRole("radio", { name: /ยอดเงินในกระเป๋า/ }).check();
    await lost.getByRole("checkbox").last().check();
    await pay(lost);
    await expect(lost).toHaveURL(/\/payment\?order=/);
    expect(await balance(buyers[winner]!.token)).toBe(20000 - 4900 * 2);
    expect(await balance(buyers[1 - winner]!.token)).toBe(20000 - 4900);
    await phone.close();
});
